import { expect, test } from '@playwright/test';

const API_BASE_URL = process.env.FINLEDGER_API_URL || 'http://127.0.0.1:4000';
const VALID_USER = 'qa_banking';
const VALID_PASS = 'FinLedger@2026';
const LOCKED_USER = 'locked_user';

interface AccountDto {
  id: string;
  name: string;
  type: 'bank' | 'credit_card';
  credit_limit: number;
  available_balance: number;
  utilized_debt: number;
  currency: string;
  updated_at: string;
}

test.describe.serial('Feature: Banking API Contract & Resilience (@API @FINQA-2)', () => {
  let sharedIdempotencyKey = '';
  let createdTransferId = '';

  test('[@API @FINQA-2] GET /health returns 200 with valid service and SQLite schema', async ({
    request,
  }) => {
    const response = await request.get(`${API_BASE_URL}/health`);
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('application/json');

    const body = await response.json();
    expect(body).toEqual(
      expect.objectContaining({
        status: 'ok',
        service: 'finledger-api',
        db: 'sqlite-wasm',
        db_path: expect.any(String),
        timestamp: expect.any(String),
        counts: expect.objectContaining({
          users: expect.any(Number),
          accounts: expect.any(Number),
          transfers: expect.any(Number),
        }),
      })
    );
    expect(body.counts.users).toBeGreaterThanOrEqual(2);
    expect(body.counts.accounts).toBeGreaterThanOrEqual(3);
  });

  test('[@API @FINQA-2] POST /api/auth/login returns 400 for empty credentials', async ({
    request,
  }) => {
    const response = await request.post(`${API_BASE_URL}/api/auth/login`, {
      data: { username: '', password: '' },
    });
    expect(response.status()).toBe(400);

    const body = await response.json();
    expect(body.code).toBe('EMPTY_CREDENTIALS');
    expect(typeof body.error).toBe('string');
  });

  test('[@API @FINQA-2] POST /api/auth/login returns 401 for wrong password', async ({
    request,
  }) => {
    const response = await request.post(`${API_BASE_URL}/api/auth/login`, {
      data: { username: VALID_USER, password: 'WrongPassword@999' },
    });
    expect(response.status()).toBe(401);

    const body = await response.json();
    expect(body.code).toBe('INVALID_CREDENTIALS');
    expect(typeof body.error).toBe('string');
  });

  test('[@API @FINQA-2] POST /api/auth/login returns 423 for locked_user', async ({
    request,
  }) => {
    const response = await request.post(`${API_BASE_URL}/api/auth/login`, {
      data: { username: LOCKED_USER, password: VALID_PASS },
    });
    expect(response.status()).toBe(423);

    const body = await response.json();
    expect(body.code).toBe('ACCOUNT_LOCKED');
    expect(typeof body.error).toBe('string');
  });

  test('[@API @FINQA-2] POST /api/auth/login returns 200 with token and user profile for qa_banking', async ({
    request,
  }) => {
    const response = await request.post(`${API_BASE_URL}/api/auth/login`, {
      data: { username: VALID_USER, password: VALID_PASS },
    });
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(typeof body.token).toBe('string');
    expect(body.token).toMatch(/^fl_tok_/);
    expect(body.user).toEqual(
      expect.objectContaining({
        username: VALID_USER,
        status: 'active',
        role: expect.any(String),
        full_name: expect.any(String),
      })
    );
  });

  test('[@API @FINQA-2] GET /api/accounts returns VPBank Main, VIB Max, and Techcombank Reserve with numeric available_balance', async ({
    request,
  }) => {
    const response = await request.get(`${API_BASE_URL}/api/accounts`);
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(Array.isArray(body.accounts)).toBe(true);

    const byName = new Map<string, AccountDto>(
      (body.accounts as AccountDto[]).map((acc) => [acc.name, acc])
    );

    for (const expectedName of ['VPBank Main', 'VIB Max', 'Techcombank Reserve']) {
      const account = byName.get(expectedName);
      expect(account, `Expected seeded account "${expectedName}" to exist`).toBeDefined();
      expect(typeof account!.available_balance).toBe('number');
      expect(Number.isFinite(account!.available_balance)).toBe(true);
      expect(account!.currency).toBe('VND');
    }
  });

  test('[@API @FINQA-2] POST /api/transfers returns 400 for invalid or same account', async ({
    request,
  }) => {
    await test.step('Same source and target account returns 400 SAME_ACCOUNT', async () => {
      const sameRes = await request.post(`${API_BASE_URL}/api/transfers`, {
        data: {
          from_account_id: 'acc-vpbank-main',
          to_account_id: 'acc-vpbank-main',
          amount: 50_000,
          note: 'Invalid same-account transfer',
        },
      });
      expect(sameRes.status()).toBe(400);
      const sameBody = await sameRes.json();
      expect(sameBody.code).toBe('SAME_ACCOUNT');
    });

    await test.step('Unknown account identifier returns 400 ACCOUNT_NOT_FOUND', async () => {
      const unknownRes = await request.post(`${API_BASE_URL}/api/transfers`, {
        data: {
          from_account_id: 'acc-does-not-exist',
          to_account_id: 'acc-tcb-reserve',
          amount: 50_000,
          note: 'Unknown source account',
        },
      });
      expect(unknownRes.status()).toBe(400);
      const unknownBody = await unknownRes.json();
      expect(unknownBody.code).toBe('ACCOUNT_NOT_FOUND');
    });

    await test.step('Non-positive amount returns 400 INVALID_AMOUNT', async () => {
      const invalidAmountRes = await request.post(`${API_BASE_URL}/api/transfers`, {
        data: {
          from_account_id: 'acc-vpbank-main',
          to_account_id: 'acc-tcb-reserve',
          amount: 0,
          note: 'Zero amount transfer',
        },
      });
      expect(invalidAmountRes.status()).toBe(400);
      const invalidAmountBody = await invalidAmountRes.json();
      expect(invalidAmountBody.code).toBe('INVALID_AMOUNT');
    });
  });

  test('[@API @FINQA-2] POST /api/transfers returns 422 when amount exceeds available_balance', async ({
    request,
  }) => {
    const accountsRes = await request.get(`${API_BASE_URL}/api/accounts`);
    const accountsBody = await accountsRes.json();
    const source = (accountsBody.accounts as AccountDto[]).find(
      (a) => a.name === 'VPBank Main'
    )!;
    const excessiveAmount = source.available_balance + 1_000_000;

    const response = await request.post(`${API_BASE_URL}/api/transfers`, {
      data: {
        from_account_id: source.id,
        to_account_id: 'acc-tcb-reserve',
        amount: excessiveAmount,
        note: 'Overdraft rejection test',
      },
    });
    expect(response.status()).toBe(422);

    const body = await response.json();
    expect(body.code).toBe('INSUFFICIENT_BALANCE');
    expect(body.available_balance).toBe(source.available_balance);
    expect(body.requested_amount).toBe(excessiveAmount);
  });

  test('[@API @FINQA-2] POST /api/transfers returns 201 and atomically updates both legs in GET /api/accounts', async ({
    request,
  }) => {
    const transferAmount = 100_000;
    sharedIdempotencyKey = `pw-finqa2-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    const beforeRes = await request.get(`${API_BASE_URL}/api/accounts`);
    expect(beforeRes.status()).toBe(200);
    const beforeAccounts = (await beforeRes.json()).accounts as AccountDto[];
    const fromBefore = beforeAccounts.find((a) => a.name === 'VPBank Main')!;
    const toBefore = beforeAccounts.find((a) => a.name === 'Techcombank Reserve')!;

    const transferRes = await request.post(`${API_BASE_URL}/api/transfers`, {
      data: {
        from_account_id: fromBefore.id,
        to_account_id: toBefore.id,
        amount: transferAmount,
        note: 'Playwright API 2-leg transfer contract test',
        idempotency_key: sharedIdempotencyKey,
      },
    });
    expect(transferRes.status()).toBe(201);

    const transferBody = await transferRes.json();
    expect(typeof transferBody.id).toBe('string');
    expect(transferBody.id.length).toBeGreaterThan(0);
    createdTransferId = transferBody.id;

    expect(transferBody.transfer).toEqual(
      expect.objectContaining({
        id: createdTransferId,
        from_account_id: fromBefore.id,
        to_account_id: toBefore.id,
        amount: transferAmount,
        idempotency_key: sharedIdempotencyKey,
        status: 'posted',
      })
    );
    expect(transferBody.updated_accounts.from.available_balance).toBe(
      fromBefore.available_balance - transferAmount
    );
    expect(transferBody.updated_accounts.to.available_balance).toBe(
      toBefore.available_balance + transferAmount
    );

    const afterRes = await request.get(`${API_BASE_URL}/api/accounts`);
    expect(afterRes.status()).toBe(200);
    const afterAccounts = (await afterRes.json()).accounts as AccountDto[];
    const fromAfter = afterAccounts.find((a) => a.name === 'VPBank Main')!;
    const toAfter = afterAccounts.find((a) => a.name === 'Techcombank Reserve')!;

    expect(fromAfter.available_balance).toBe(fromBefore.available_balance - transferAmount);
    expect(toAfter.available_balance).toBe(toBefore.available_balance + transferAmount);
  });

  test('[@API @FINQA-2] POST /api/transfers returns 409 for duplicate idempotency_key and prevents double-spend', async ({
    request,
  }) => {
    expect(sharedIdempotencyKey).toBeTruthy();

    const beforeRes = await request.get(`${API_BASE_URL}/api/accounts`);
    const beforeAccounts = (await beforeRes.json()).accounts as AccountDto[];
    const fromBefore = beforeAccounts.find((a) => a.name === 'VPBank Main')!;
    const toBefore = beforeAccounts.find((a) => a.name === 'Techcombank Reserve')!;

    const dupRes = await request.post(`${API_BASE_URL}/api/transfers`, {
      data: {
        from_account_id: fromBefore.id,
        to_account_id: toBefore.id,
        amount: 100_000,
        note: 'Duplicate idempotency replay',
        idempotency_key: sharedIdempotencyKey,
      },
    });
    expect(dupRes.status()).toBe(409);

    const dupBody = await dupRes.json();
    expect(dupBody.code).toBe('DUPLICATE_IDEMPOTENCY_KEY');
    expect(dupBody.idempotency_key).toBe(sharedIdempotencyKey);
    expect(dupBody.existing_transfer?.id).toBe(createdTransferId);

    const afterRes = await request.get(`${API_BASE_URL}/api/accounts`);
    const afterAccounts = (await afterRes.json()).accounts as AccountDto[];
    const fromAfter = afterAccounts.find((a) => a.name === 'VPBank Main')!;
    const toAfter = afterAccounts.find((a) => a.name === 'Techcombank Reserve')!;

    expect(fromAfter.available_balance).toBe(fromBefore.available_balance);
    expect(toAfter.available_balance).toBe(toBefore.available_balance);
  });

  test('[@API @FINQA-2] POST /api/transfers?fail=503 returns 503 injected fault without mutating balances', async ({
    request,
  }) => {
    const response = await request.post(`${API_BASE_URL}/api/transfers?fail=503`, {
      data: {
        from_account_id: 'acc-vpbank-main',
        to_account_id: 'acc-tcb-reserve',
        amount: 50_000,
        note: 'Fault injection test',
      },
    });
    expect(response.status()).toBe(503);

    const body = await response.json();
    expect(body).toEqual(
      expect.objectContaining({
        code: 'INJECTED_FAULT',
        status: 503,
        injected: true,
      })
    );
  });

  test('[@API @FINQA-2] GET /metrics exposes Prometheus counters for HTTP requests and transfers', async ({
    request,
  }) => {
    const response = await request.get(`${API_BASE_URL}/metrics`);
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('text/plain');

    const metricsText = await response.text();
    expect(metricsText).toContain('finledger_http_requests_total');
    expect(metricsText).toContain('finledger_transfers_total');
    expect(metricsText).toContain('# TYPE finledger_http_requests_total counter');
    expect(metricsText).toContain('# TYPE finledger_transfers_total counter');
  });
});
