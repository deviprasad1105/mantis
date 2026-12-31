import type { AstroCookies } from 'astro';
import { randomInt } from 'node:crypto';
import { applyCoupon, cleanCode } from './coupons';
import { db, getSetting } from './db';
import { offerOn } from './offer';

export type Product = { slug: string; sort: number; name: string; family: string; tagline: string; story: string; top: string; heart: string; base: string; price: number; stock: number; visible: number };
export type Order = { id: number; number: string; user_id: number; status: Status; payment: string; subtotal: number; shipping: number; total: number; name: string; phone: string; address: string; city: string; state: string; pincode: string; created: string; coupon: string; discount: number; offer: number; channel: 'site' | 'whatsapp' };
export type Item = { slug: string; name: string; price: number; qty: number; ml: number };
export const STATUSES = ['placed', 'packed', 'shipped', 'delivered', 'cancelled'] as const;
export type Status = (typeof STATUSES)[number];
export const MAX_QTY = 10;
export const STATES = ['Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat','Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal','Andaman and Nicobar Islands','Chandigarh','Dadra and Nagar Haveli and Daman and Diu','Delhi','Jammu and Kashmir','Ladakh','Lakshadweep','Puducherry'];

export const inr = (paise: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: paise % 100 ? 2 : 0, maximumFractionDigits: 2 }).format(paise / 100);
export const day = (utc: string) => new Date(utc.replace(' ', 'T') + 'Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });

export const products = (all = false) => db.prepare(`SELECT * FROM products ${all ? '' : 'WHERE visible=1'} ORDER BY sort`).all() as Product[];
export const product = (slug: string) => db.prepare('SELECT * FROM products WHERE slug=? AND visible=1').get(slug) as Product | undefined;

/** Every fragrance has a 50 ml bottle (the product itself); the admin can add more sizes to it. */
export const MAIN_ML = 50;
export type Size = { ml: number; price: number; stock: number; visible: number };
export const extraSizes = (slug: string, all = false) => db.prepare(`SELECT ml,price,stock,visible FROM sizes WHERE slug=? ${all ? '' : 'AND visible=1'} ORDER BY ml`).all(slug) as Size[];
export const sizesOf = (p: Product): Size[] => [...extraSizes(p.slug), { ml: MAIN_ML, price: p.price, stock: p.stock, visible: 1 }].sort((a, b) => a.ml - b.ml);
/** The size a page starts on: 50 ml, or the first one still in stock. */
export const firstSize = (p: Product) => { const s = sizesOf(p), main = s.find((x) => x.ml === MAIN_ML)!; return main.stock > 0 ? main : s.find((x) => x.stock > 0) ?? main; };
export const available = (p: Product) => sizesOf(p).some((s) => s.stock > 0);
/** "₹1,499", or "From ₹499" when there is a choice. */
export const priceLabel = (p: Product) => { const s = sizesOf(p); return `${s.length > 1 ? 'From ' : ''}${inr(Math.min(...s.map((x) => x.price)))}`; };
export const otherSizes = () => (db.prepare('SELECT DISTINCT s.ml FROM sizes s JOIN products p ON p.slug=s.slug WHERE s.visible=1 AND p.visible=1 ORDER BY s.ml').all() as { ml: number }[]).map((x) => x.ml);
/** Bag keys: "sakura" is the 50 ml bottle, "sakura_10" the 10 ml one. */
export const bagKey = (slug: string, ml: number) => (ml === MAIN_ML ? slug : `${slug}_${ml}`);
export function pick(key: string) {
  const [slug, ml] = key.split('_'), p = product(slug), size = p && sizesOf(p).find((s) => s.ml === (ml ? Number(ml) : MAIN_ML));
  return p && size ? { p, size } : undefined;
}
const moveStock = (slug: string, ml: number, by: number) => ml === MAIN_ML
  ? db.prepare('UPDATE products SET stock=stock+? WHERE slug=?').run(by, slug)
  : db.prepare('UPDATE sizes SET stock=stock+? WHERE slug=? AND ml=?').run(by, slug, ml);
export const shippingFee = () => Number(getSetting('shipping', '0')) || 0;

export function readCart(cookies: AstroCookies): Record<string, number> {
  try {
    const raw = JSON.parse(cookies.get('mantis_bag')?.value ?? '{}');
    return Object.fromEntries(Object.entries(raw).filter(([k, v]) => /^[a-z0-9-]{1,40}(_\d{1,4})?$/.test(k) && Number.isInteger(v) && (v as number) > 0 && (v as number) <= MAX_QTY).slice(0, 50)) as Record<string, number>;
  } catch { return {}; }
}
export const writeCart = (cookies: AstroCookies, cart: Record<string, number>) =>
  cookies.set('mantis_bag', JSON.stringify(cart), { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 60 * 86400 });

export const readCoupon = (cookies: AstroCookies) => cleanCode(cookies.get('mantis_coupon')?.value);
export const writeCoupon = (cookies: AstroCookies, code: string) =>
  code ? cookies.set('mantis_coupon', code, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 60 * 86400 }) : cookies.delete('mantis_coupon', { path: '/' });

/** The bag as it can really be bought now: hidden or sold-out lines drop out, quantities fit the stock.
 *  A coupon that does not apply gives no discount and says why in `coupon.problem`. */
export function priced(cart: Record<string, number>, code = '', userId?: number) {
  const lines = Object.entries(cart).flatMap(([key, want]) => {
    const it = pick(key);
    const qty = it ? Math.min(want, it.size.stock, MAX_QTY) : 0;
    return it && qty > 0 ? [{ key, p: it.p, size: it.size, qty, sum: it.size.price * qty }] : [];
  });
  const subtotal = lines.reduce((s, l) => s + l.sum, 0);
  const shipping = lines.length ? shippingFee() : 0;
  const coupon = applyCoupon(code, subtotal, userId);
  const offer = offerOn(subtotal - coupon.discount); // checked after the coupon, on what is left
  return { lines, subtotal, shipping, coupon, discount: coupon.discount, offer, total: subtotal - coupon.discount - offer + shipping, count: lines.reduce((s, l) => s + l.qty, 0) };
}

export type Address = Pick<Order, 'name' | 'phone' | 'address' | 'city' | 'state' | 'pincode'>;
export const placeOrder = db.transaction((userId: number, nonce: string, cart: Record<string, number>, a: Address, seenTotal: number, code = '', channel: Order['channel'] = 'site') => {
  const again = db.prepare('SELECT number FROM orders WHERE nonce=? AND user_id=?').get(nonce, userId) as { number: string } | undefined;
  if (again) return again.number; // double click or refresh: same order, not a second one
  const bag = priced(cart, code, userId);
  if (!bag.lines.length) throw new Error('Your bag is empty.');
  if (bag.total !== seenTotal) throw new Error('A price or stock level changed, or an offer ended, while you were checking out. Please review the new total and place the order again.');
  const number = `MP-${Date.now().toString(36).toUpperCase()}${randomInt(1000, 9999)}`;
  const { lastInsertRowid } = db.prepare(`INSERT INTO orders(number,nonce,user_id,subtotal,shipping,total,name,phone,address,city,state,pincode,coupon,discount,offer,channel)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(number, nonce, userId, bag.subtotal, bag.shipping, bag.total, a.name, a.phone, a.address, a.city, a.state, a.pincode, bag.discount ? bag.coupon.code : '', bag.discount, bag.offer, channel);
  for (const { p, size, qty } of bag.lines) {
    moveStock(p.slug, size.ml, -qty);
    db.prepare('INSERT INTO order_items(order_id,slug,name,price,qty,ml) VALUES(?,?,?,?,?,?)').run(lastInsertRowid, p.slug, p.name, size.price, qty, size.ml);
  }
  return number;
}).immediate;

export const itemsOf = (orderId: number) => db.prepare('SELECT * FROM order_items WHERE order_id=?').all(orderId) as Item[];

/** Cancelling returns the bottles to stock and is final. */
export const setStatus = db.transaction((id: number, status: Status) => {
  const o = db.prepare('SELECT status FROM orders WHERE id=?').get(id) as { status: Status } | undefined;
  if (!o || o.status === 'cancelled') return false;
  db.prepare('UPDATE orders SET status=? WHERE id=?').run(status, id);
  if (status === 'cancelled') for (const i of itemsOf(id)) moveStock(i.slug, i.ml, i.qty);
  return true;
});
