import type { APIRoute } from 'astro';
import { db } from '../../lib/db';
import { itemsOf, MAX_QTY, product, writeCart } from '../../lib/shop';

export const POST: APIRoute = async (ctx) => {
  const f = await ctx.request.formData();
  const p = product(String(f.get('slug') ?? ''));
  const cart = { ...ctx.locals.cart };
  const slug = String(f.get('slug') ?? '');
  const qty = Math.trunc(Number(f.get('qty') ?? 1));
  if (f.get('again')) {
    // Refill the bag from one of the customer's own past orders, skipping anything no longer sold.
    const o = db.prepare('SELECT id FROM orders WHERE number=? AND user_id=?').get(String(f.get('again')), ctx.locals.user?.id ?? -1) as { id: number } | undefined;
    if (!o) return new Response('That order was not found.', { status: 404 });
    for (const i of itemsOf(o.id)) { const q = product(i.slug); if (q && q.stock > 0) cart[i.slug] = Math.min((cart[i.slug] ?? 0) + i.qty, q.stock, MAX_QTY); }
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
