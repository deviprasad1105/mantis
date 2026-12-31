import type { APIRoute } from 'astro';
import { db } from '../../lib/db';
import { limited } from '../../lib/auth';
import { cleanCode } from '../../lib/coupons';
import { bagKey, itemsOf, MAIN_ML, MAX_QTY, pick, writeCart, writeCoupon } from '../../lib/shop';

export const POST: APIRoute = async (ctx) => {
  const f = await ctx.request.formData();
  const cart = { ...ctx.locals.cart };
  const slug = bagKey(String(f.get('slug') ?? ''), Math.trunc(Number(f.get('size') || MAIN_ML)));
  const p = pick(slug)?.size;
  const qty = Math.trunc(Number(f.get('qty') ?? 1));
  if (f.has('coupon')) {
    if (limited(`coupon:${ctx.clientAddress}`, 40)) return new Response('Too many coupon attempts. Try again in 15 minutes.', { status: 429 });
    ctx.locals.coupon = f.has('drop') ? '' : cleanCode(f.get('coupon'));
    writeCoupon(ctx.cookies, ctx.locals.coupon);
  } else if (f.get('again')) {
    // Refill the bag from one of the customer's own past orders, skipping anything no longer sold.
    const o = db.prepare('SELECT id FROM orders WHERE number=? AND user_id=?').get(String(f.get('again')), ctx.locals.user?.id ?? -1) as { id: number } | undefined;
    if (!o) return new Response('That order was not found.', { status: 404 });
    for (const i of itemsOf(o.id)) { const k = bagKey(i.slug, i.ml), q = pick(k)?.size; if (q && q.stock > 0) cart[k] = Math.min((cart[k] ?? 0) + i.qty, q.stock, MAX_QTY); }
  } else if (f.get('remove')) delete cart[slug];
  else {
    if (!p || p.stock < 1) return new Response('That fragrance is not available.', { status: 404 });
    if (!Number.isFinite(qty) || qty < 1) return new Response('Choose a quantity of 1 or more.', { status: 400 });
    // "Buy now" and the bag set the amount; "Add to bag" adds to what is there.
    const want = f.get('mode') === 'set' || f.get('then') === 'buy' ? qty : (cart[slug] ?? 0) + qty;
    cart[slug] = Math.min(want, p.stock, MAX_QTY);
  }
  writeCart(ctx.cookies, cart);
  ctx.locals.cart = cart;
  if (ctx.request.headers.has('X-Partial')) return ctx.rewrite(new Request(new URL('/bag-partial', ctx.url), { headers: ctx.request.headers }));
  return ctx.redirect(f.get('then') === 'buy' ? '/checkout' : '/bag', 303);
};
