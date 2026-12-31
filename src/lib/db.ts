import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { randomBytes, scryptSync } from 'node:crypto';
import { SEED } from './seed';

try { process.loadEnvFile('.env'); } catch { /* no .env file: use real environment variables */ }

// Vercel only lets a function write to /tmp, and clears it often. Fine for a trial, not for real orders.
const file = resolve(process.env.MANTIS_DB ?? (process.env.VERCEL ? '/tmp/mantis.db' : './data/mantis.db'));
mkdirSync(dirname(file), { recursive: true });

export const db = new Database(file);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.exec(`
CREATE TABLE IF NOT EXISTS users(
  id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE COLLATE NOCASE, name TEXT NOT NULL,
  hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'customer', created TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS sessions(
  token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS products(
  slug TEXT PRIMARY KEY, sort INTEGER NOT NULL, name TEXT NOT NULL, family TEXT NOT NULL, tagline TEXT NOT NULL,
  story TEXT NOT NULL, top TEXT NOT NULL, heart TEXT NOT NULL, base TEXT NOT NULL,
  price INTEGER NOT NULL CHECK(price >= 0), stock INTEGER NOT NULL CHECK(stock >= 0), visible INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS orders(
  id INTEGER PRIMARY KEY, number TEXT NOT NULL UNIQUE, nonce TEXT NOT NULL UNIQUE, user_id INTEGER NOT NULL REFERENCES users(id),
  status TEXT NOT NULL DEFAULT 'placed', payment TEXT NOT NULL DEFAULT 'cod', subtotal INTEGER NOT NULL, shipping INTEGER NOT NULL, total INTEGER NOT NULL,
  name TEXT NOT NULL, phone TEXT NOT NULL, address TEXT NOT NULL, city TEXT NOT NULL, state TEXT NOT NULL, pincode TEXT NOT NULL,
  created TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS order_items(
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE, slug TEXT NOT NULL, name TEXT NOT NULL, price INTEGER NOT NULL, qty INTEGER NOT NULL);
`);

db.exec(`CREATE TABLE IF NOT EXISTS coupons(
  code TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK(kind IN ('percent','flat')), value INTEGER NOT NULL CHECK(value > 0), min INTEGER NOT NULL DEFAULT 0,
  starts TEXT NOT NULL, ends TEXT NOT NULL, max_uses INTEGER NOT NULL DEFAULT 0, once INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1)`);
// Extra sizes of a fragrance. The 50 ml bottle is the product row itself.
db.exec(`CREATE TABLE IF NOT EXISTS sizes(
  slug TEXT NOT NULL REFERENCES products(slug) ON DELETE CASCADE, ml INTEGER NOT NULL CHECK(ml > 0 AND ml <> 50),
  price INTEGER NOT NULL CHECK(price >= 0), stock INTEGER NOT NULL CHECK(stock >= 0), visible INTEGER NOT NULL DEFAULT 1, PRIMARY KEY(slug, ml))`);
// Columns added after the first release. Existing orders keep the defaults.
db.transaction(() => {
  const has = new Set((db.prepare('PRAGMA table_info(orders)').all() as { name: string }[]).map((c) => c.name));
  if (!has.has('coupon')) db.exec("ALTER TABLE orders ADD COLUMN coupon TEXT NOT NULL DEFAULT ''");
  if (!has.has('discount')) db.exec('ALTER TABLE orders ADD COLUMN discount INTEGER NOT NULL DEFAULT 0');
  if (!has.has('offer')) db.exec('ALTER TABLE orders ADD COLUMN offer INTEGER NOT NULL DEFAULT 0');
  if (!has.has('channel')) db.exec("ALTER TABLE orders ADD COLUMN channel TEXT NOT NULL DEFAULT 'site'");
  if (!(db.prepare('PRAGMA table_info(order_items)').all() as { name: string }[]).some((c) => c.name === 'ml')) db.exec('ALTER TABLE order_items ADD COLUMN ml INTEGER NOT NULL DEFAULT 50');
}).immediate();

export function hashPassword(pw: string) {
  const salt = randomBytes(16);
  return `${salt.toString('hex')}:${scryptSync(pw, salt, 64).toString('hex')}`;
}

const ins = db.prepare(`INSERT OR IGNORE INTO products(slug,sort,name,family,tagline,story,top,heart,base,price,stock)
  VALUES(@slug,@sort,@name,@family,@tagline,@story,@top,@heart,@base,@price,@stock)`);
if (!(db.prepare('SELECT count(*) n FROM products').get() as { n: number }).n) SEED.forEach((p, sort) => ins.run({ ...p, sort }));

const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (ADMIN_EMAIL && ADMIN_PASSWORD) {
  if (!db.prepare('SELECT 1 FROM users WHERE email=?').get(ADMIN_EMAIL))
    db.prepare("INSERT INTO users(email,name,hash,role) VALUES(?,?,?,'admin')").run(ADMIN_EMAIL, 'Admin', hashPassword(ADMIN_PASSWORD));
} else if (!db.prepare("SELECT 1 FROM users WHERE role='admin'").get()) {
  console.warn('[mantis] No admin account: set ADMIN_EMAIL and ADMIN_PASSWORD in .env');
}

export const getSetting = (k: string, d = '') =>
  (db.prepare('SELECT value FROM settings WHERE key=?').get(k) as { value: string } | undefined)?.value ?? d;
export const setSetting = (k: string, v: string) =>
  db.prepare('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(k, v);
