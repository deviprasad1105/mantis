// End-to-end checks against the built site, on a throwaway database. Run: npm run build && npm test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PORT = 4399, U = `http://127.0.0.1:${PORT}`, dir = mkdtempSync(join(tmpdir(), 'mantis-'));
let srv;
class Client {
  jar = {};
  async req(path, form, headers = {}) {
    const r = await fetch(U + path, { redirect: 'manual', method: form ? 'POST' : 'GET', body: form && new URLSearchParams(Object.entries(form).filter(([, v]) => v !== undefined)),
      headers: { ...(form ? { origin: U } : {}), cookie: Object.entries(this.jar).map(([k, v]) => `${k}=${v}`).join('; '), ...headers } });
    for (const c of r.headers.getSetCookie()) { const [k, v] = c.split(';')[0].split(/=(.*)/s); if (/max-age=0|1970/i.test(c)) delete this.jar[k]; else this.jar[k] = v; }
    return { status: r.status, to: r.headers.get('location'), text: await r.text() };
  }
}
const admin = new Client(), a = new Client(), b = new Client();
const ship = { name: 'Asha Rao', phone: '98765 43210', address: '1 Test Road', city: 'Pune', state: 'Maharashtra', pincode: '411001' };
const stock = async (slug) => +(await admin.req('/admin/products')).text.match(new RegExp(`id="${slug}-stock"[^>]*value="(\\d+)"`))[1];
const form = (html) => ({ nonce: html.match(/name="nonce" value="([^"]+)"/)[1], total: html.match(/name="total" value="(\d+)"/)[1] });
let order;

before(async () => {
  srv = spawn(process.execPath, ['dist/server/entry.mjs'], { env: { ...process.env, HOST: '127.0.0.1', PORT, MANTIS_DB: join(dir, 't.db'), ADMIN_EMAIL: 'boss@test.local', ADMIN_PASSWORD: 'correct-horse' }, stdio: 'ignore' });
  for (let i = 0; i < 60; i++) { try { await fetch(U); return; } catch { await new Promise((r) => setTimeout(r, 100)); } }
  throw new Error('server did not start');
});
after(() => { srv.kill(); rmSync(dir, { recursive: true, force: true }); });

test('pages render, unknown ones 404', async () => {
  for (const p of ['/', '/fragrances', '/fragrance/sakura', '/bag', '/login', '/login?new']) assert.equal((await a.req(p)).status, 200, p);
  for (const p of ['/fragrance/nope', '/nope']) assert.equal((await a.req(p)).status, 404, p);
});
test('admin is closed to visitors and customers', async () => {
  assert.match((await a.req('/admin')).to, /^\/login/);
  assert.equal((await a.req('/login?new', { name: 'Asha', email: 'a@test.local', password: 'password1' })).status, 303);
  assert.equal((await b.req('/login?new', { name: 'Bo', email: 'b@test.local', password: 'password1' })).status, 303);
  for (const p of ['/admin', '/admin/', '//admin', '/%61dmin', '/admin/products', '/admin/orders']) { const r = await a.req(p); assert.ok(r.status !== 200, `${p} ${r.status}`); }
  assert.equal((await a.req('/admin', { theme: 'eid' })).status, 403);
  assert.match((await a.req('/')).text, /data-theme="signature"/);
});
test('sign-in: wrong password, duplicate email, off-site redirect, cross-site post', async () => {
  const c = new Client();
  assert.equal((await c.req('/login', { email: 'a@test.local', password: 'wrong' })).status, 400);
  assert.equal((await c.req('/login?new', { name: 'X', email: 'A@TEST.local', password: 'password1' })).status, 400);
  for (const n of ['//evil.com', '/\\evil.com', 'https://evil.com']) assert.equal((await new Client().req(`/login?next=${encodeURIComponent(n)}`, { email: 'a@test.local', password: 'password1' })).to, '/account');
  assert.equal((await a.req('/api/cart', { slug: 'sakura', qty: 1 }, { origin: 'https://evil.com' })).status, 403);
});
test('admin changes the theme for everyone; preview stays private', async () => {
  assert.equal((await admin.req('/login', { email: 'boss@test.local', password: 'correct-horse' })).to, '/admin');
  for (const id of ['sakura', 'christmas', 'new-year', 'diwali', 'valentine', 'eid', 'signature']) {
    assert.equal((await admin.req('/admin', { theme: id })).status, 303);
    assert.match((await new Client().req('/')).text, new RegExp(`data-theme="${id}"`));
  }
  assert.match((await admin.req('/?preview=sakura')).text, /data-theme="sakura"/);
  assert.match((await b.req('/?preview=sakura')).text, /data-theme="signature"/);
  assert.equal((await admin.req('/admin', { theme: 'x' })).status, 400);
});
test('announcement text is escaped', async () => {
  await admin.req('/admin', { theme: 'signature', 'announcement:signature': '<script>x</script>' });
  assert.ok(!(await b.req('/')).text.includes('<script>x</script>'));
  await admin.req('/admin', { theme: 'signature', 'announcement:signature': '' });
});
test('bag: add, cap at 10, set, remove, reject bad input', async () => {
  await a.req('/api/cart', { slug: 'sakura', qty: 2 }); await a.req('/api/cart', { slug: 'sakura', qty: 3 });
  assert.match((await a.req('/bag')).text, /data-count="5"/);
  await a.req('/api/cart', { slug: 'sakura', qty: 9 }); assert.match((await a.req('/bag')).text, /data-count="10"/);
  assert.match((await a.req('/api/cart', { slug: 'sakura', qty: 2, mode: 'set' }, { 'x-partial': '1' })).text, /data-count="2"/);
  assert.equal((await a.req('/api/cart', { slug: 'sakura', qty: -4 })).status, 400);
  assert.equal((await a.req('/api/cart', { slug: 'nope', qty: 1 })).status, 404);
  assert.equal((await a.req('/api/cart', { slug: 'smoke', qty: 1, then: 'buy' })).to, '/checkout');
  await a.req('/api/cart', { slug: 'smoke', remove: 1 }); assert.match((await a.req('/bag')).text, /data-count="2"/);
});
test('checkout places one order, takes stock, and is private', async () => {
  assert.match((await new Client().req('/checkout')).to, /^\/login/);
  const before = await stock('sakura'), f = form((await a.req('/checkout')).text);
  assert.equal(f.total, String(149900 * 2 * .9), '10% comes off by itself from ₹2,500');
  assert.equal((await a.req('/checkout', { ...ship, ...f, phone: '123' })).status, 400);
  assert.equal((await a.req('/checkout', { ...ship, ...f, total: '1' })).status, 400);
  const bag = { ...a.jar }, r = await a.req('/checkout', { ...ship, ...f });
  assert.equal(r.status, 303); order = r.to.split('?')[0];
  a.jar = bag; assert.equal((await a.req('/checkout', { ...ship, ...f })).to.split('?')[0], order, 'a repeat submit returns the same order');
  assert.equal(await stock('sakura'), before - 2);
  assert.equal((await a.req(order)).status, 200);
  assert.equal((await b.req(order)).status, 404);
  assert.match((await a.req('/account')).text, new RegExp(order.split('/')[2]));
});
test('purchase history lists the order and buy again refills the bag', async () => {
  const no = order.split('/')[2], h = (await a.req('/account')).text;
  assert.match(h, /1 order, 2 bottles/); assert.ok(h.includes('Sakura'));
  assert.ok(!(await b.req('/account')).text.includes(no));
  assert.equal((await b.req('/api/cart', { again: no })).status, 404);
  delete a.jar.mantis_bag;
  assert.match((await a.req('/api/cart', { again: no }, { 'x-partial': '1' })).text, /data-count="2"/);
});
test('price change during checkout is caught, never charged silently', async () => {
  await b.req('/api/cart', { slug: 'glacier', qty: 1 }); const f = form((await b.req('/checkout')).text);
  const p = { slug: 'glacier', name: 'Glacier', family: 'Cool', tagline: 't', story: 's', top: 't', heart: 'h', base: 'b', stock: '1', visible: 'on' };
  assert.equal((await admin.req('/admin/products', { ...p, price: 'abc' })).status, 400);
  assert.equal((await admin.req('/admin/products', { ...p, price: '1999.50' })).status, 303);
  const r = await b.req('/checkout', { ...ship, ...f }); assert.equal(r.status, 400); assert.match(r.text, /price or stock level changed/);
  assert.equal((await b.req('/checkout', { ...ship, ...form(r.text) })).status, 303);
  assert.equal(await stock('glacier'), 0);
  assert.equal((await a.req('/api/cart', { slug: 'glacier', qty: 1 })).status, 404, 'sold out');
});
test('cancelling returns stock once', async () => {
  const id = (await admin.req('/admin/orders')).text.split('<article').find((x) => x.includes(order.split('/')[2])).match(/name="id" value="(\d+)"/)[1];
  const s = await stock('sakura');
  assert.equal((await b.req('/admin/orders', { id, status: 'cancelled' })).status, 403);
  assert.equal((await admin.req('/admin/orders', { id, status: 'cancelled' })).status, 303);
  assert.equal((await admin.req('/admin/orders', { id, status: 'cancelled' })).status, 400);
  assert.equal(await stock('sakura'), s + 2);
});
const ist = (d = 0) => new Date(Date.now() + 330 * 6e4 + d * 864e5).toISOString().slice(0, 10);
const cpn = { new: 1, kind: 'percent', value: 10, min: '', starts: ist(), ends: ist(), max_uses: '', active: 'on' };
test('coupons: admin only, dates checked, start and expiry respected', async () => {
  assert.equal((await b.req('/admin/coupons', { ...cpn, code: 'HACK' })).status, 403);
  assert.equal((await b.req('/admin/settings', { whatsapp: '9876543210' })).status, 403);
  for (const bad of [{ code: 'A' }, { code: 'BAD1', value: 101 }, { code: 'BAD2', value: 0 }, { code: 'BAD3', ends: ist(-1) }, { code: 'BAD4', ends: '2026-02-31' }, { code: 'BAD5', kind: 'flat', value: 'x' }])
    assert.equal((await admin.req('/admin/coupons', { ...cpn, ...bad })).status, 400, JSON.stringify(bad));
  const mk = (x) => admin.req('/admin/coupons', { ...cpn, ...x });
  for (const x of [{ code: 'today10' }, { code: 'OLD', starts: ist(-9), ends: ist(-1) }, { code: 'SOON', starts: ist(1), ends: ist(9) }, { code: 'BIG', min: 5000 }, { code: 'FLAT200', kind: 'flat', value: 200, once: 'on' }, { code: 'ONE', max_uses: 1 }]) assert.equal((await mk(x)).status, 303, x.code);
  assert.equal((await mk({ code: 'TODAY10' })).status, 400, 'no silent overwrite');
  await b.req('/api/cart', { slug: 'hydrox', qty: 2, mode: 'set' });
  const t = async (code) => (await b.req('/api/cart', { coupon: code }, { 'x-partial': '1' })).text;
  assert.match(await t('today10'), /₹299\.80/); assert.match(await t('OLD'), /expired on/); assert.match(await t('SOON'), /starts on/);
  assert.match(await t('BIG'), /Add ₹2,002 more/); assert.match(await t('NOPE'), /not a valid coupon/);
  assert.match(await t("X' OR 1=1"), /not a valid coupon/);
});
test('coupon at checkout: shown before ordering, saved on the order, limits hold', async () => {
  await b.req('/api/cart', { coupon: '', drop: 1 });
  const f0 = form((await b.req('/checkout')).text);
  const typed = await b.req('/checkout', { ...ship, ...f0, coupon: 'flat200' });
  assert.equal(typed.status, 200, 'typing a code never places the order'); assert.match(typed.text, /value="1 Test Road|1 Test Road/);
  const f1 = form(typed.text); assert.equal(f1.total, String((149900 * 2 - 20000) * .9), 'coupon first, then the offer');
  const r = await b.req('/checkout', { ...ship, ...f1, coupon: 'FLAT200', city: 'Mysuru', state: 'Karnataka' });
  assert.equal(r.status, 303); assert.match((await b.req(r.to)).text, /Coupon FLAT200/);
  await b.req('/api/cart', { slug: 'hydrox', qty: 1, mode: 'set' });
  assert.match((await b.req('/api/cart', { coupon: 'FLAT200' }, { 'x-partial': '1' })).text, /already used/);
  // expires between opening checkout and paying: caught, not charged differently
  await b.req('/api/cart', { coupon: 'ONE' }); const f2 = form((await b.req('/checkout')).text);
  await admin.req('/admin/coupons', { ...cpn, new: undefined, code: 'ONE', starts: ist(-3), ends: ist(-1) });
  assert.equal((await b.req('/checkout', { ...ship, ...f2, coupon: 'ONE' })).status, 400);
  await b.req('/api/cart', { coupon: '', drop: 1 });
});
test('whatsapp: number can be changed, order is saved and message is ready', async () => {
  assert.ok(!(await b.req('/checkout')).text.includes('Order on WhatsApp'), 'off until a number is set');
  assert.equal((await admin.req('/admin/settings', { whatsapp: '12ab' })).status, 400);
  assert.equal((await admin.req('/admin/settings', { whatsapp: '98765 43210' })).status, 303);
  const pg = await b.req('/checkout'); assert.ok(pg.text.includes('Order on WhatsApp'));
  const r = await b.req('/checkout', { ...ship, ...form(pg.text), via: 'whatsapp' }); assert.equal(r.status, 303);
  const o = (await b.req(r.to)).text, no = r.to.match(/MP-[A-Z0-9]+/)[0];
  assert.match(o, /https:\/\/wa\.me\/919876543210\?text=/); assert.ok(o.includes(no) && o.includes(encodeURIComponent('1 x Hydrox 50 ml')));
  await admin.req('/admin/settings', { whatsapp: '+91 91234 56789' });
  assert.match((await b.req(r.to)).text, /wa\.me\/919123456789/);
  assert.match((await admin.req('/admin/orders')).text, /WhatsApp order/);
});
test('orders filter by date, region, customer and status', async () => {
  const n = async (q) => (await admin.req(`/admin/orders?${q}`)).text.split('<article').length - 1;
  const all = await n(''); assert.ok(all >= 4);
  assert.equal(await n(`from=${ist()}&to=${ist()}`), all); assert.equal(await n(`from=${ist(1)}`), 0); assert.equal(await n(`to=${ist(-1)}`), 0);
  assert.equal(await n('state=Karnataka'), 1); assert.equal(await n('state=Maharashtra'), all - 1); assert.equal(await n('state=Goa'), 0);
  assert.equal(await n('place=mysu'), 1); assert.equal(await n('place=4110'), all); assert.equal(await n('place=%25'), 0);
  const byA = await n('who=a@test.local'), byB = await n('who=b@test.local'); assert.ok(byA > 0 && byB > 0); assert.equal(byA + byB, all);
  assert.equal(await n('status=cancelled'), 1); assert.equal(await n("state=x'%20OR%201=1--"), 0);
  assert.equal((await b.req('/admin/orders?state=Goa')).status, 403);
});
test('sizes: admin adds one to an existing fragrance, customers choose it, stock is kept per size', async () => {
  const P = '/admin/products', z = { slug: 'nightfall', new: 1, ml: 10, price: 499, stock: 3, visible: 'on' };
  assert.equal((await b.req(P, z)).status, 403);
  assert.ok(!(await b.req('/fragrance/nightfall')).text.includes('data-cost'), 'no choice shown while there is one size');
  for (const bad of [{ ml: 50 }, { ml: 0 }, { ml: 'x' }, { price: 'x' }, { stock: -1 }, { slug: 'nope' }]) assert.equal((await admin.req(P, { ...z, ...bad })).status, 400, JSON.stringify(bad));
  assert.equal((await admin.req(P, z)).status, 303); assert.equal((await admin.req(P, z)).status, 400, 'same size twice');
  const pg = (await b.req('/fragrance/nightfall')).text; assert.match(pg, /10 ml<\/b>/); assert.match(pg, /₹499/); assert.match((await b.req('/fragrances')).text, /From ₹499/);
  await b.req('/api/cart', { slug: 'hydrox', remove: 1 });
  await b.req('/api/cart', { slug: 'nightfall', qty: 1 }); await b.req('/api/cart', { slug: 'nightfall', size: 10, qty: 9 });
  assert.match((await b.req('/bag')).text, /data-count="4"/, 'one 50 ml, and only the three 10 ml in stock');
  assert.equal((await b.req('/api/cart', { slug: 'nightfall', size: 30, qty: 1 })).status, 404);
  await b.req('/api/cart', { slug: 'nightfall', size: 10, qty: 2, mode: 'set' });
  const main = await stock('nightfall'), small = () => stock('nightfall-10'), f = form((await b.req('/checkout')).text);
  assert.equal(f.total, String(149900 + 2 * 49900));
  const r = await b.req('/checkout', { ...ship, ...f }); assert.equal(r.status, 303);
  assert.equal(await stock('nightfall'), main - 1); assert.equal(await small(), 1);
  assert.match((await b.req(r.to)).text, /10 ml, 2 × ₹499/);
  const no = r.to.match(/MP-[A-Z0-9]+/)[0];
  assert.match((await b.req('/api/cart', { again: no }, { 'x-partial': '1' })).text, /data-count="2"/, 'buy again respects each size and its stock');
  const id = (await admin.req('/admin/orders')).text.split('<article').find((x) => x.includes(no)).match(/name="id" value="(\d+)"/)[1];
  await admin.req('/admin/orders', { id, status: 'cancelled' }); assert.equal(await stock('nightfall'), main); assert.equal(await small(), 3);
  assert.equal((await admin.req(P, { ...z, new: undefined, visible: undefined })).status, 303);
  assert.match((await b.req('/bag')).text, /data-count="1"/, 'a hidden size leaves the bag');
  assert.equal((await admin.req(P, { ...z, new: undefined, delete: 1 })).status, 303); assert.ok(!(await b.req('/fragrance/nightfall')).text.includes('data-cost'));
});
test('offer: admin sets the percentage and the minimum, and 0 switches it off', async () => {
  const P = '/admin/settings', set = (offer_percent, offer_min) => admin.req(P, { offer_percent, offer_min, discovery_price: 499 });
  assert.equal((await b.req(P, { offer_percent: 50, offer_min: 0 })).status, 403);
  for (const [p, m] of [[91, 0], ['x', 0], [-5, 0], [10, 'x']]) assert.equal((await set(p, m)).status, 400, `${p} ${m}`);
  await b.req('/api/cart', { slug: 'nightfall', remove: 1 }); await b.req('/api/cart', { slug: 'sakura', qty: 1 });
  assert.match((await b.req('/bag')).text, /Add ₹1,001 more to get 10% off/);
  assert.equal((await set(20, 1499)).status, 303); assert.match((await b.req('/bag')).text, /₹1,199\.20/); assert.match((await b.req('/')).text, /20% off orders/);
  const seen = form((await b.req('/checkout')).text); assert.equal(seen.total, '119920');
  await set(0, 2500); assert.ok(!(await b.req('/bag')).text.includes('automatic')); assert.ok(!(await b.req('/')).text.includes('% off orders'));
  assert.equal((await b.req('/checkout', { ...ship, ...seen })).status, 400, 'an ended offer is shown before anything is ordered');
  await set(10, 2500); await b.req('/api/cart', { slug: 'sakura', remove: 1 });
});

test('every note of every fragrance has a photo and a description', async () => {
  const home = (await b.req('/fragrances')).text, slugs = [...new Set([...home.matchAll(/href="\/fragrance\/([a-z-]+)"/g)].map((m) => m[1]))];
  assert.equal(slugs.length, 8);
  for (const s of slugs) { if (s === 'glacier') continue; /* given dummy notes by the price test above */ const t = (await b.req(`/fragrance/${s}`)).text.split('id="notes"')[1].split('<dialog')[0]; const cards = t.split('<li').length - 1; assert.ok(cards >= 4, s); assert.equal(t.split('/notes/').length - 1, cards, `${s} photos`); for (const m of t.matchAll(/src="(\/notes\/[^"]+)"/g)) assert.equal((await b.req(m[1])).status, 200, m[1]); }
});

test('signing out ends the session', async () => {
  const old = { ...a.jar }; await a.req('/api/logout', { x: 1 }); a.jar = old;
  assert.match((await a.req('/account')).to, /^\/login/);
});
test('repeated wrong passwords are locked out', async () => {
  const c = new Client(); let last; for (let i = 0; i < 12; i++) last = await c.req('/login', { email: 'z@test.local', password: 'x' });
  assert.equal(last.status, 429);
});
