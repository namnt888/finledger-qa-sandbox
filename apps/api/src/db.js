import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import initSqlJs from 'sql.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const DEFAULT_DB_PATH = path.resolve(__dirname, '../data/banking.sqlite');

let SQL = null;
let db = null;
let dbFilePath = DEFAULT_DB_PATH;

function ensureDirFor(filePath) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export function persistDatabase() {
  if (!db) return;
  ensureDirFor(dbFilePath);
  const data = db.export();
  const buffer = Buffer.from(data);
  const tmpPath = `${dbFilePath}.tmp`;
  fs.writeFileSync(tmpPath, buffer);
  fs.renameSync(tmpPath, dbFilePath);
}

export function queryAll(sql, params = []) {
  const stmt = db.prepare(sql);
  try {
    stmt.bind(params);
    const rows = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject());
    }
    return rows;
  } finally {
    stmt.free();
  }
}

export function queryOne(sql, params = []) {
  const rows = queryAll(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

export function runStatement(sql, params = []) {
  const stmt = db.prepare(sql);
  try {
    stmt.run(params);
  } finally {
    stmt.free();
  }
}

export function getDbPath() {
  return dbFilePath;
}

export function getDb() {
  if (!db) {
    throw new Error('Database not initialized. Call initDatabase() first.');
  }
  return db;
}

export async function initDatabase(customPath = process.env.DB_PATH || DEFAULT_DB_PATH) {
  dbFilePath = path.resolve(customPath);
  ensureDirFor(dbFilePath);

  if (!SQL) {
    SQL = await initSqlJs();
  }

  if (fs.existsSync(dbFilePath)) {
    const fileBuffer = fs.readFileSync(dbFilePath);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  db.run(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('active', 'locked')),
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY,
      name TEXT UNIQUE NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('bank', 'credit_card')),
      credit_limit INTEGER NOT NULL DEFAULT 0,
      available_balance INTEGER NOT NULL,
      currency TEXT NOT NULL DEFAULT 'VND',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS transfers (
      id TEXT PRIMARY KEY,
      from_account_id TEXT NOT NULL REFERENCES accounts(id),
      from_account_name TEXT NOT NULL,
      to_account_id TEXT NOT NULL REFERENCES accounts(id),
      to_account_name TEXT NOT NULL,
      amount INTEGER NOT NULL CHECK (amount > 0),
      note TEXT NOT NULL DEFAULT '',
      idempotency_key TEXT UNIQUE,
      status TEXT NOT NULL DEFAULT 'posted',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id),
      created_at TEXT NOT NULL
    );
  `);

  const now = new Date().toISOString();

  const userCount = queryOne('SELECT COUNT(*) AS count FROM users')?.count ?? 0;
  if (Number(userCount) === 0) {
    runStatement(
      `INSERT INTO users (id, username, password, full_name, role, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      ['usr-qa-banking', 'qa_banking', 'FinLedger@2026', 'QA Banking Engineer', 'qa_engineer', 'active', now]
    );
    runStatement(
      `INSERT INTO users (id, username, password, full_name, role, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      ['usr-locked-user', 'locked_user', 'FinLedger@2026', 'Locked QA User', 'qa_engineer', 'locked', now]
    );
  }

  const accountCount = queryOne('SELECT COUNT(*) AS count FROM accounts')?.count ?? 0;
  if (Number(accountCount) === 0) {
    runStatement(
      `INSERT INTO accounts (id, name, type, credit_limit, available_balance, currency, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      ['acc-vpbank-main', 'VPBank Main', 'bank', 0, 45000000, 'VND', now]
    );
    runStatement(
      `INSERT INTO accounts (id, name, type, credit_limit, available_balance, currency, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      ['acc-tcb-reserve', 'Techcombank Reserve', 'bank', 0, 82000000, 'VND', now]
    );
    runStatement(
      `INSERT INTO accounts (id, name, type, credit_limit, available_balance, currency, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      ['acc-vib-max', 'VIB Max', 'credit_card', 400000000, 176414646, 'VND', now]
    );
  }

  persistDatabase();
  return db;
}

export function formatAccount(row) {
  if (!row) return null;
  const creditLimit = Number(row.credit_limit || 0);
  const availableBalance = Number(row.available_balance || 0);
  const utilizedDebt =
    row.type === 'credit_card' ? Math.max(0, creditLimit - availableBalance) : 0;

  return {
    id: row.id,
    name: row.name,
    type: row.type,
    credit_limit: creditLimit,
    available_balance: availableBalance,
    utilized_debt: utilizedDebt,
    currency: row.currency || 'VND',
    updated_at: row.updated_at,
  };
}
