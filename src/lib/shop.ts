import type { AstroCookies } from 'astro';
import { randomInt } from 'node:crypto';
import { db, getSetting } from './db';

export type Product = { slug: string; sort: number; name: string; family: string; tagline: string; story: string; top: string; heart: string; base: string; price: number; stock: number; visible: number };
export type Order = { id: number; number: string; user_id: number; status: Status; payment: string; subtotal: number; shipping: number; total: number; name: string; phone: string; address: string; city: string; state: string; pincode: string; created: string };
export type Item = { slug: string; name: string; price: number; qty: number };
export const STATUSES = ['placed', 'packed', 'shipped', 'delivered', 'cancelled'] as const;
export type Status = (typeof STATUSES)[number];
export const MAX_QTY = 10;

export const inr = (paise: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: paise % 100 ? 2 : 0, maximumFractionDigits: 2 }).format(paise / 100);
export const day = (utc: string) => new Date(utc.replace(' ', 'T') + 'Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });

export const products = (all = false) => db.prepare(`SELECT * FROM products ${all ? '' : 'WHERE visible=1'} ORDER BY sort`).all() as Product[];
export const product = (slug: string) => db.prepare('SELECT * FROM products WHERE slug=? AND visible=1').get(slug) as Product | undefined;
export const shippingFee = () => Number(getSetting('shipping', '0')) || 0;

export function readCart(cookies: AstroCookies): Record<string, number> {
  try {
    const raw = JSON.parse(cookies.get('mantis_bag')?.value ?? '{}');
    return Object.fromEntries(Object.entries(raw).filter(([k, v]) => /^[a-z0-9-]{1,40}$/.test(k) && Number.isInteger(v) && (v as number) > 0 && (v as number) <= MAX_QTY).slice(0, 50)) as Record<string, number>;
  } catch { return {}; }
}
export const writeCart = (cookies: AstroCookies, cart: Record<string, number>) =>
  cookies.set('mantis_bag', JSON.stringify(cart), { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 60 * 86400 });

/** The bag as it can really be bought now: hidden or sold-out lines drop out, quantities fit the stock. */
export function priced(cart: Record<string, number>) {
  const lines = Object.entries(cart).flatMap(([slug, want]) => {
    const p = product(slug);
    const qty = p ? Math.min(want, p.stock, MAX_QTY) : 0;
    return p && qty > 0 ? [{ p, qty, sum: p.price * qty }] : [];
  });
  const subtotal = lines.reduce((s, l) => s + l.sum, 0);
  const shipping = lines.length ? shippingFee() : 0;
  return { lines, subtotal, shipping, total: subtotal + shipping, count: lines.reduce((s, l) => s + l.qty, 0) };
}

export type Address = Pick<Order, 'name' | 'phone' | 'address' | 'city' | 'state' | 'pincode'>;
export const placeOrder = db.transaction((userId: number, nonce: string, cart: Record<string, number>, a: Address, seenTotal: number) => {
  const again = db.prepare('SELECT number FROM orders WHERE nonce=? AND user_id=?').get(nonce, userId) as { number: string } | undefined;
  if (again) return again.number; // double click or refresh: same order, not a second one
  const bag = priced(cart);
  if (!bag.lines.length) throw new Error('Your bag is empty.');
  if (bag.total !== seenTotal) throw new Error('A price or stock level changed while you were checking out. Please review the new total and place the order again.');
  const number = `MP-${Date.now().toString(36).toUpperCase()}${randomInt(1000, 9999)}`;
  const { lastInsertRowid } = db.prepare(`INSERT INTO orders(number,nonce,user_id,subtotal,shipping,total,name,phone,address,city,state,pincode)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`).run(number, nonce, userId, bag.subtotal, bag.shipping, bag.total, a.name, a.phone, a.address, a.city, a.state, a.pincode);
  for (const { p, qty } of bag.lines) {
    db.prepare('UPDATE products SET stock=stock-? WHERE slug=?').run(qty, p.slug);
    db.prepare('INSERT INTO order_items VALUES(?,?,?,?,?)').run(lastInsertRowid, p.slug, p.name, p.price, qty);
  }
  return number;
}).immediate;

export const itemsOf = (orderId: number) => db.prepare('SELECT * FROM order_items WHERE order_id=?').all(orderId) as Item[];

/** Cancelling returns the bottles to stock and is final. */
export const setStatus = db.transaction((id: number, status: Status) => {
  const o = db.prepare('SELECT status FROM orders WHERE id=?').get(id) as { status: Status } | undefined;
  if (!o || o.status === 'cancelled') return false;
  db.prepare('UPDATE orders SET status=? WHERE id=?').run(status, id);
  if (status === 'cancelled') for (const i of itemsOf(id)) db.prepare('UPDATE products SET stock=stock+? WHERE slug=?').run(i.qty, i.slug);
  return true;
});
