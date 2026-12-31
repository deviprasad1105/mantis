import { db } from './db';

/** Dates are whole days in India: a coupon works from the start of `starts` to the end of `ends`. Money is in paise. */
export type Coupon = { code: string; kind: 'percent' | 'flat'; value: number; min: number; starts: string; ends: string; max_uses: number; once: number; active: number };
export const today = () => new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10);
export const isDate = (s: string) => /^\d{4}-\d\d-\d\d$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s);
export const cleanCode = (v: unknown) => String(v ?? '').toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 20);
const nice = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const rupees = (p: number) => `₹${(p / 100).toLocaleString('en-IN')}`;

export const coupons = () => db.prepare('SELECT * FROM coupons ORDER BY ends DESC, code').all() as Coupon[];
/** Counted from the orders themselves, so a cancelled order gives its use back. */
export const usesOf = (code: string, userId?: number) =>
  (db.prepare(`SELECT count(*) n FROM orders WHERE coupon=? AND status<>'cancelled' ${userId ? 'AND user_id=?' : ''}`).get(...(userId ? [code, userId] : [code])) as { n: number }).n;
export const stateOf = (c: Coupon) => !c.active ? 'Switched off' : c.starts > today() ? 'Scheduled' : c.ends < today() ? 'Expired' : c.max_uses && usesOf(c.code) >= c.max_uses ? 'Used up' : 'Live';

export function applyCoupon(code: string, subtotal: number, userId?: number): { code: string; discount: number; problem: string } {
  const no = (problem: string) => ({ code, discount: 0, problem });
  if (!code || !subtotal) return no('');
  const c = db.prepare('SELECT * FROM coupons WHERE code=?').get(code) as Coupon | undefined;
  if (!c || !c.active) return no(`${code} is not a valid coupon.`);
  if (c.starts > today()) return no(`${code} starts on ${nice(c.starts)}.`);
  if (c.ends < today()) return no(`${code} expired on ${nice(c.ends)}.`);
  if (c.max_uses && usesOf(code) >= c.max_uses) return no(`${code} has been fully used.`);
  if (c.once && userId && usesOf(code, userId)) return no(`You have already used ${code}.`);
  if (subtotal < c.min) return no(`Add ${rupees(c.min - subtotal)} more to use ${code}.`);
  return { code, discount: Math.min(subtotal, c.kind === 'percent' ? Math.round((subtotal * c.value) / 100) : c.value), problem: '' };
}
