import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import type { AstroCookies } from 'astro';
import { db, hashPassword } from './db';

export type User = { id: number; email: string; name: string; role: 'customer' | 'admin' };
const DAY = 86400, COOKIE = 'mantis_session';
const sha = (t: string) => createHash('sha256').update(t).digest('hex');
const DUMMY = hashPassword('not-a-real-password');

function verify(pw: string, stored: string) {
  const [salt, hash] = stored.split(':');
  return timingSafeEqual(scryptSync(pw, Buffer.from(salt, 'hex'), 64), Buffer.from(hash, 'hex'));
}
export function login(email: string, pw: string): User | null {
  const row = db.prepare('SELECT * FROM users WHERE email=?').get(email) as (User & { hash: string }) | undefined;
  const ok = verify(pw, row?.hash ?? DUMMY); // always hash, so timing doesn't reveal which emails exist
  return row && ok ? row : null;
}
export function register(name: string, email: string, pw: string): User | null {
  const r = db.prepare('INSERT OR IGNORE INTO users(name,email,hash) VALUES(?,?,?)').run(name, email, hashPassword(pw));
  return r.changes ? { id: Number(r.lastInsertRowid), name, email, role: 'customer' } : null;
}
export function startSession(cookies: AstroCookies, user: User, secure: boolean) {
  const token = randomBytes(32).toString('base64url');
  db.prepare('DELETE FROM sessions WHERE expires < ?').run(Date.now());
  db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(sha(token), user.id, Date.now() + 30 * DAY * 1000);
  cookies.set(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure, path: '/', maxAge: 30 * DAY });
}
export function endSession(cookies: AstroCookies) {
  const t = cookies.get(COOKIE)?.value;
  if (t) db.prepare('DELETE FROM sessions WHERE token=?').run(sha(t));
  cookies.delete(COOKIE, { path: '/' });
}
export function currentUser(cookies: AstroCookies): User | null {
  const t = cookies.get(COOKIE)?.value;
  if (!t) return null;
  return (db.prepare('SELECT u.id,u.email,u.name,u.role FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND s.expires>?')
    .get(sha(t), Date.now()) as User | undefined) ?? null;
}

// Simple per-process limiter: 10 attempts per key every 15 minutes.
const hits = new Map<string, { n: number; until: number }>();
export function limited(key: string, max = 10) {
  const now = Date.now();
  if (hits.size > 5000) for (const [k, v] of hits) if (v.until < now) hits.delete(k);
  const h = hits.get(key);
  if (!h || h.until < now) { hits.set(key, { n: 1, until: now + 15 * 60_000 }); return false; }
  return ++h.n > max;
}
/** Only ever redirect to a path on this site. */
export const safeNext = (v: unknown, d = '/account') => (typeof v === 'string' && /^\/(?![/\\])[^\s\\]*$/.test(v) ? v : d);
