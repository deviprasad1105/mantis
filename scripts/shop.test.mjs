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
    const r = await fetch(U + path, { redirect: 'manual', method: form ? 'POST' : 'GET', body: form && new URLSearchParams(form),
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
  assert.equal(f.total, String(149900 * 2));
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
test('signing out ends the session', async () => {
  const old = { ...a.jar }; await a.req('/api/logout', { x: 1 }); a.jar = old;
  assert.match((await a.req('/account')).to, /^\/login/);
});
test('repeated wrong passwords are locked out', async () => {
  const c = new Client(); let last; for (let i = 0; i < 12; i++) last = await c.req('/login', { email: 'z@test.local', password: 'x' });
  assert.equal(last.status, 429);
});
