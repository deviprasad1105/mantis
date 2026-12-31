import { getSetting } from './db';
import { inr, type Item, type Order } from './shop';

/** Digits with country code, or null if it is not a phone number. A bare 10-digit number is taken as Indian. */
export function phoneDigits(v: string): string | null {
  const d = v.replace(/[\s()+.-]/g, '').replace(/^0+/, '');
  if (!/^\d+$/.test(d)) return null;
  if (/^[6-9]\d{9}$/.test(d)) return `91${d}`;
  return d.length >= 11 && d.length <= 15 ? d : null;
}
/** The store's number, changed in Admin → Settings. Empty means WhatsApp ordering is off. */
export const storeWhatsApp = () => getSetting('whatsapp');
export const waLink = (digits: string, text = '') => `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
export const orderText = (o: Order, items: Item[]) => [
  `Hello Mantis Parfum, I would like to confirm my order ${o.number}.`, '',
  ...items.map((i) => `${i.qty} x ${i.name} ${i.ml} ml, ${inr(i.price * i.qty)}`),
  ...(o.discount ? [`Coupon ${o.coupon}: -${inr(o.discount)}`] : []),
  ...(o.offer ? [`Automatic offer: -${inr(o.offer)}`] : []),
  `Shipping: ${o.shipping ? inr(o.shipping) : 'Free'}`, `Total: ${inr(o.total)}`, '',
  'Deliver to:', o.name, o.address, `${o.city}, ${o.state} ${o.pincode}`, o.phone,
].join('\n');
