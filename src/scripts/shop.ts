// Quantity steppers, add to bag, and the bag drawer. Every form also works as a plain POST without this script.
const dlg = document.querySelector<HTMLDialogElement>('#bag')!;
const live = document.querySelector('[data-live]')!;

function sync(step: Element) {
  const i = step.querySelector('input')!, v = +i.value;
  step.querySelector<HTMLButtonElement>('[data-by="-1"]')!.disabled = v <= +i.min;
  step.querySelector<HTMLButtonElement>('[data-by="1"]')!.disabled = v >= +i.max;
}
const syncAll = (r: ParentNode = document) => r.querySelectorAll('[data-step]').forEach(sync);
syncAll();

// Choosing a size updates the price, the most you can order, and the bottle on show.
function resize(r: HTMLInputElement) {
  const buy = r.closest('[data-buy]'); if (!buy) return;
  buy.querySelector('[data-price]')!.textContent = r.dataset.cost!; buy.querySelector('[data-ml]')!.textContent = r.value;
  r.closest('article')?.classList.toggle('small', +r.value < 50);
  const step = buy.querySelector('[data-step]'), i = step?.querySelector('input');
  if (step && i) { i.max = r.dataset.max!; i.value = String(Math.min(+i.value || 1, +i.max)); sync(step); }
}
const sizes = () => document.querySelectorAll<HTMLInputElement>('.sizes input:checked').forEach(resize);
sizes(); addEventListener('pageshow', sizes); // the browser may restore an earlier choice

function paint(html: string) {
  document.querySelectorAll('[data-bag]').forEach((b) => { b.innerHTML = html; syncAll(b); });
  const n = document.querySelector<HTMLElement>('[data-bag] .bag')?.dataset.count ?? '0';
  document.querySelectorAll('header [data-count], .fab [data-count]').forEach((c) => (c.textContent = n));
}
async function send(form: HTMLFormElement, by?: HTMLElement | null) {
  const fd = new FormData(form, by as HTMLButtonElement | undefined);
  document.querySelectorAll('.bag').forEach((b) => b.classList.add('busy'));
  try {
    const r = await fetch('/api/cart', { method: 'POST', body: fd, headers: { 'X-Partial': '1' } });
    if (!r.ok) throw new Error();
    paint(await r.text());
    live.textContent = 'Bag updated';
    return true;
  } catch {
    live.textContent = 'Could not update the bag';
    document.querySelectorAll('.bag').forEach((b) => b.classList.remove('busy'));
    alert('We could not update your bag. Check your connection and try again.');
    return false;
  }
}
document.addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  const by = t.closest<HTMLElement>('[data-by]');
  if (by) {
    const step = by.closest('[data-step]')!, i = step.querySelector('input')!;
    i.value = String(Math.max(+i.min, Math.min(+i.max, (+i.value || 1) + +by.dataset.by!)));
    sync(step); i.dispatchEvent(new Event('change', { bubbles: true }));
  }
  if (t.closest('[data-open-bag]') && location.pathname !== '/bag') { e.preventDefault(); dlg.showModal(); }
  if (t.closest('[data-close-bag]') || t === dlg) dlg.close();
});
document.addEventListener('change', (e) => {
  const i = e.target as HTMLInputElement, step = i.closest<HTMLElement>('[data-step]');
  if (i.matches('.sizes input')) resize(i);
  if (!step) return;
  i.value = String(Math.max(+i.min, Math.min(+i.max, Math.round(+i.value) || 1)));
  sync(step);
  if ('auto' in step.dataset) send(i.form!);
});
document.addEventListener('submit', async (e) => {
  const f = e.target as HTMLFormElement, by = (e as SubmitEvent).submitter;
  if (!f.matches('[data-cart]') || by?.getAttribute('value') === 'buy') return;
  e.preventDefault();
  if ((await send(f, by)) && f.dataset.cart === 'add' && !dlg.open) dlg.showModal();
});
