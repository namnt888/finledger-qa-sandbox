import crypto from 'node:crypto';
import express from 'express';
import cors from 'cors';
import {
  initDatabase,
  getDb,
  getDbPath,
  persistDatabase,
  queryAll,
  queryOne,
  runStatement,
  formatAccount,
} from './db.js';
import {
  recordHttpRequest,
  recordTransfer,
  recordAuthFailure,
  renderPrometheusMetrics,
} from './metrics.js';

const PORT = Number(process.env.PORT || 4000);
const HOST = process.env.HOST || '0.0.0.0';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractBearerToken(req) {
  const auth = req.get('Authorization') || '';
  if (auth.toLowerCase().startsWith('bearer ')) {
    return auth.slice(7).trim();
  }
  if (typeof req.body?.token === 'string' && req.body.token.trim()) {
    return req.body.token.trim();
  }
  return '';
}

function resolveAccount(identifier) {
  if (!identifier) return null;
  const trimmed = String(identifier).trim();
  if (!trimmed) return null;
  return queryOne(
    'SELECT * FROM accounts WHERE id = ? OR LOWER(name) = LOWER(?) LIMIT 1',
    [trimmed, trimmed]
  );
}

export async function createApp() {
  await initDatabase();

  const app = express();
  app.use(cors());
  app.use(express.json());

  // Prometheus HTTP request counter middleware
  app.use((req, res, next) => {
    res.on('finish', () => {
      const route = req.route?.path
        ? `${req.baseUrl || ''}${req.route.path}`
        : `${req.baseUrl || ''}${req.path}`;
      recordHttpRequest(req.method, route, res.statusCode);
    });
    next();
  });

  // Fault injection middleware (?delay=<ms> and ?fail=<status>) for QA / resilience testing
  app.use('/api', async (req, res, next) => {
    const rawDelay = req.query.delay;
    if (rawDelay !== undefined) {
      const delayMs = Number(rawDelay);
      if (Number.isFinite(delayMs) && delayMs > 0) {
        const clamped = Math.min(delayMs, 30000);
        await sleep(clamped);
      }
    }

    const rawFail = req.query.fail;
    if (rawFail !== undefined && rawFail !== '') {
      const failStatus = Number(rawFail);
      const status = Number.isInteger(failStatus) && failStatus >= 400 && failStatus <= 599
        ? failStatus
        : 503;
      if (req.path === '/transfers' && req.method === 'POST') {
        recordTransfer(`fault_${status}`);
      }
      return res.status(status).json({
        error: `Service temporarily unavailable (injected fault HTTP ${status})`,
        code: 'INJECTED_FAULT',
        status,
        injected: true,
      });
    }

    return next();
  });

  // GET /health
  app.get('/health', (_req, res) => {
    const accountsCount = Number(queryOne('SELECT COUNT(*) AS count FROM accounts')?.count ?? 0);
    const transfersCount = Number(queryOne('SELECT COUNT(*) AS count FROM transfers')?.count ?? 0);
    const usersCount = Number(queryOne('SELECT COUNT(*) AS count FROM users')?.count ?? 0);

    res.status(200).json({
      status: 'ok',
      service: 'finledger-api',
      db: 'sqlite-wasm',
      db_path: getDbPath(),
      counts: {
        users: usersCount,
        accounts: accountsCount,
        transfers: transfersCount,
      },
      timestamp: new Date().toISOString(),
    });
  });

  // GET /metrics (Prometheus text exposition format)
  app.get('/metrics', (_req, res) => {
    res.set('Content-Type', 'text/plain; version=0.0.4; charset=utf-8');
    res.status(200).send(renderPrometheusMetrics());
  });

  // POST /api/auth/login
  app.post('/api/auth/login', (req, res) => {
    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!username || !password) {
      recordAuthFailure('empty_credentials');
      return res.status(400).json({
        error: 'Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu',
        code: 'EMPTY_CREDENTIALS',
      });
    }

    const user = queryOne('SELECT * FROM users WHERE username = ? LIMIT 1', [username]);

    if (user && user.status === 'locked') {
      recordAuthFailure('account_locked');
      return res.status(423).json({
        error: 'Tài khoản đang bị tạm khóa',
        code: 'ACCOUNT_LOCKED',
      });
    }

    if (!user || user.password !== password) {
      recordAuthFailure('invalid_credentials');
      return res.status(401).json({
        error: 'Sai tên đăng nhập hoặc mật khẩu',
        code: 'INVALID_CREDENTIALS',
      });
    }

    const token = `fl_tok_${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    runStatement(
      'INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)',
      [token, user.id, now]
    );
    persistDatabase();

    return res.status(200).json({
      token,
      user: {
        id: user.id,
        username: user.username,
        full_name: user.full_name,
        role: user.role,
        status: user.status,
      },
    });
  });

  // POST /api/auth/logout
  app.post('/api/auth/logout', (req, res) => {
    const token = extractBearerToken(req);
    if (token) {
      runStatement('DELETE FROM sessions WHERE token = ?', [token]);
      persistDatabase();
    }
    return res.status(200).json({
      ok: true,
      message: 'Đăng xuất thành công',
    });
  });

  // GET /api/accounts
  app.get('/api/accounts', (_req, res) => {
    const rows = queryAll('SELECT * FROM accounts ORDER BY type ASC, name ASC');
    return res.status(200).json({
      accounts: rows.map(formatAccount),
    });
  });

  // GET /api/transfers
  app.get('/api/transfers', (_req, res) => {
    const rows = queryAll('SELECT * FROM transfers ORDER BY created_at DESC');
    return res.status(200).json({
      transfers: rows.map((row) => ({
        ...row,
        amount: Number(row.amount),
      })),
    });
  });

  // POST /api/transfers (strict 2-leg atomic transfer with idempotency guard)
  app.post('/api/transfers', (req, res) => {
    const body = req.body || {};
    const fromIdentifier =
      body.from_account_id ??
      body.fromAccountId ??
      body.from_account ??
      body.fromAccount ??
      '';
    const toIdentifier =
      body.to_account_id ??
      body.toAccountId ??
      body.to_account ??
      body.toAccount ??
      '';
    const rawAmount = body.amount;
    const amount = typeof rawAmount === 'string' ? Number(rawAmount.replace(/[,.\s]/g, '')) : Number(rawAmount);
    const note = typeof body.note === 'string' ? body.note.trim() : '';
    const rawKey =
      body.idempotency_key ??
      body.idempotencyKey ??
      req.get('Idempotency-Key') ??
      '';
    const idempotencyKey = typeof rawKey === 'string' && rawKey.trim() ? rawKey.trim() : null;

    if (!fromIdentifier || !toIdentifier) {
      recordTransfer('rejected_400');
      return res.status(400).json({
        error: 'Vui lòng chọn đầy đủ tài khoản nguồn và tài khoản đích',
        code: 'MISSING_ACCOUNTS',
      });
    }

    if (!Number.isFinite(amount) || !Number.isInteger(amount) || amount <= 0) {
      recordTransfer('rejected_400');
      return res.status(400).json({
        error: 'Số tiền chuyển phải là số nguyên dương lớn hơn 0',
        code: 'INVALID_AMOUNT',
      });
    }

    const fromAccount = resolveAccount(fromIdentifier);
    const toAccount = resolveAccount(toIdentifier);

    if (!fromAccount || !toAccount) {
      recordTransfer('rejected_400');
      return res.status(400).json({
        error: 'Không tìm thấy tài khoản nguồn hoặc tài khoản đích',
        code: 'ACCOUNT_NOT_FOUND',
      });
    }

    if (fromAccount.id === toAccount.id) {
      recordTransfer('rejected_400');
      return res.status(400).json({
        error: 'Tài khoản nguồn và tài khoản đích không được trùng nhau',
        code: 'SAME_ACCOUNT',
      });
    }

    if (idempotencyKey) {
      const existing = queryOne(
        'SELECT * FROM transfers WHERE idempotency_key = ? LIMIT 1',
        [idempotencyKey]
      );
      if (existing) {
        recordTransfer('conflict_409');
        return res.status(409).json({
          error: 'Giao dịch trùng lặp (409 Conflict)',
          code: 'DUPLICATE_IDEMPOTENCY_KEY',
          idempotency_key: idempotencyKey,
          existing_transfer: {
            ...existing,
            amount: Number(existing.amount),
          },
        });
      }
    }

    const fromAvailable = Number(fromAccount.available_balance);
    if (amount > fromAvailable) {
      recordTransfer('rejected_422');
      return res.status(422).json({
        error: 'Số dư khả dụng không đủ',
        code: 'INSUFFICIENT_BALANCE',
        available_balance: fromAvailable,
        requested_amount: amount,
      });
    }

    const txnId = crypto.randomUUID();
    const now = new Date().toISOString();
    const sqlite = getDb();

    try {
      sqlite.run('BEGIN TRANSACTION');

      runStatement(
        'UPDATE accounts SET available_balance = available_balance - ?, updated_at = ? WHERE id = ?',
        [amount, now, fromAccount.id]
      );
      runStatement(
        'UPDATE accounts SET available_balance = available_balance + ?, updated_at = ? WHERE id = ?',
        [amount, now, toAccount.id]
      );
      runStatement(
        `INSERT INTO transfers (
          id, from_account_id, from_account_name, to_account_id, to_account_name,
          amount, note, idempotency_key, status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'posted', ?)`,
        [
          txnId,
          fromAccount.id,
          fromAccount.name,
          toAccount.id,
          toAccount.name,
          amount,
          note,
          idempotencyKey,
          now,
        ]
      );

      sqlite.run('COMMIT');
      persistDatabase();
    } catch (err) {
      try {
        sqlite.run('ROLLBACK');
      } catch {
        // ignore rollback error if transaction already closed
      }
      if (String(err?.message || '').includes('UNIQUE constraint failed: transfers.idempotency_key')) {
        recordTransfer('conflict_409');
        return res.status(409).json({
          error: 'Giao dịch trùng lặp (409 Conflict)',
          code: 'DUPLICATE_IDEMPOTENCY_KEY',
          idempotency_key: idempotencyKey,
        });
      }
      recordTransfer('error_500');
      return res.status(500).json({
        error: 'Lỗi hệ thống khi thực hiện chuyển khoản',
        code: 'TRANSFER_FAILED',
      });
    }

    const updatedFrom = formatAccount(
      queryOne('SELECT * FROM accounts WHERE id = ?', [fromAccount.id])
    );
    const updatedTo = formatAccount(
      queryOne('SELECT * FROM accounts WHERE id = ?', [toAccount.id])
    );
    const transfer = queryOne('SELECT * FROM transfers WHERE id = ?', [txnId]);
    const allAccounts = queryAll('SELECT * FROM accounts ORDER BY type ASC, name ASC').map(
      formatAccount
    );

    recordTransfer('success');

    return res.status(201).json({
      id: txnId,
      transfer: {
        ...transfer,
        amount: Number(transfer.amount),
      },
      updated_accounts: {
        from: updatedFrom,
        to: updatedTo,
      },
      accounts: allAccounts,
    });
  });

  return app;
}

const isMain = process.argv[1] && new URL(`file://${process.argv[1]}`).href === import.meta.url;

if (isMain) {
  const app = await createApp();
  const server = app.listen(PORT, HOST, () => {
    console.log(`[finledger-api] listening on http://${HOST}:${PORT} (db=${getDbPath()})`);
  });

  const shutdown = (signal) => {
    console.log(`[finledger-api] received ${signal}, shutting down cleanly...`);
    persistDatabase();
    server.close(() => {
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}
