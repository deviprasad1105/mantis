import { defineMiddleware } from 'astro:middleware';
import { currentUser } from './lib/auth';
import { getSetting } from './lib/db';
import { readCart, readCoupon } from './lib/shop';
import { themeOf, THEMES } from './lib/themes';

export const onRequest = defineMiddleware(async (ctx, next) => {
  const { locals, cookies, url } = ctx;
  if (!['GET', 'HEAD', 'OPTIONS'].includes(ctx.request.method)) {
    // Forms may only be posted from this site's own pages.
    let from = '';
    try { from = new URL(ctx.request.headers.get('origin') ?? '').host; } catch { /* missing or "null" */ }
    if (!from || from !== ctx.request.headers.get('host')) return new Response('This form was sent from another site.', { status: 403 });
  }
  locals.user = currentUser(cookies);
  locals.cart = readCart(cookies);
  locals.coupon = readCoupon(cookies);
  const admin = locals.user?.role === 'admin';
  const preview = admin ? themeOf(url.searchParams.get('preview')) : undefined;
  locals.previewing = !!preview;
  locals.theme = preview ?? themeOf(getSetting('theme')) ?? THEMES[0];
  locals.announcement = getSetting(`announcement:${locals.theme.id}`, locals.theme.announcement);

  // ctx.routePattern is the route that will actually run, however the URL was spelled.
  if (/^\/admin(\/|$)/.test(ctx.routePattern)) {
    if (!locals.user) return ctx.redirect(`/login?next=${encodeURIComponent(url.pathname)}`);
    if (!admin) return new Response('This page is for the store admin.', { status: 403 });
  }
  const res = await next();
  res.headers.set('X-Content-Type-Options', 'nosniff');
  res.headers.set('X-Frame-Options', 'SAMEORIGIN');
  res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (res.headers.get('content-type')?.includes('text/html')) res.headers.set('Cache-Control', 'private, no-cache');
  return res;
});
