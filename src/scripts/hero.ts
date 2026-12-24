import { backdrop } from './backdrop';
const hero = document.querySelector<HTMLElement>('.hero')!;
const slides = [...hero.querySelectorAll<HTMLElement>('.slide')], vials = [...hero.querySelectorAll<HTMLElement>('[data-to]')];
const looks = slides.map((s) => JSON.parse(s.dataset.look!));
const bg = backdrop(hero.querySelector('canvas')!, looks[0]);
const journey = hero.parentElement!;
const live = document.querySelector('[data-live]')!;
let at = 0, liveT = 0, shownAt = -1e4, waitT = 0;

const load = (i: number) => slides[(i + slides.length) % slides.length].querySelectorAll<HTMLImageElement>('img[data-src]').forEach((im) => { im.src = im.dataset.src!; im.removeAttribute('data-src'); });
const settle = () => { clearTimeout(liveT); liveT = window.setTimeout(() => slides[at].classList.add('live'), 1000); };

function show(to: number, dir: number) {
  to = (to + slides.length) % slides.length;
  if (to === at) return;
  load(to); load(to + 1); load(to - 1);
  const a = slides[at], b = slides[to];
  slides.forEach((s) => s.classList.remove('live'));
  b.style.transition = 'none';
  b.querySelectorAll<HTMLElement>('.bottle,.piece,.ghost span').forEach((e) => (e.style.transition = 'none'));
  b.style.setProperty('--go', String(dir)); void b.offsetWidth;
  b.style.transition = ''; b.querySelectorAll<HTMLElement>('.bottle,.piece,.ghost span').forEach((e) => (e.style.transition = ''));
  a.classList.remove('on'); a.inert = true; a.style.setProperty('--go', String(-dir));
  b.classList.add('on'); b.inert = false; b.style.setProperty('--go', '0');
  vials.forEach((v, i) => (i === to ? v.setAttribute('aria-current', 'true') : v.removeAttribute('aria-current')));
  hero.querySelector('.count b')!.textContent = String(to + 1).padStart(2, '0');
  hero.style.setProperty('--glow', looks[to].glow); hero.style.setProperty('--juice', looks[to].juice);
  bg.go(looks[to]); at = to; shownAt = performance.now(); live.textContent = b.dataset.name!; settle();
}

// Scrolling through the pinned hero steps through the fragrances. Clicks and swipes move the scroll position to match.
const room = () => journey.offsetHeight - hero.offsetHeight;
const fit = () => { journey.classList.remove('free'); if (hero.offsetHeight > innerHeight + 4) journey.classList.add('free'); };
const top0 = () => journey.getBoundingClientRect().top + scrollY;
function follow() {
  clearTimeout(waitT);
  if (journey.classList.contains('free') || room() < 10) return;
  const f = Math.max(0, Math.min(1, (scrollY - top0()) / room())), to = Math.round(f * (slides.length - 1));
  if (to === at) return;
  const wait = 420 - (performance.now() - shownAt); // let each change be seen, even on a fast scroll
  if (wait > 0) waitT = window.setTimeout(follow, wait); else show(to, to > at ? 1 : -1);
}
function go(to: number, dir: number) {
  show(to, dir);
  if (!journey.classList.contains('free') && room() > 10) scrollTo({ top: top0() + (room() * at) / (slides.length - 1), behavior: 'instant' });
}
fit(); addEventListener('resize', fit); addEventListener('scroll', follow, { passive: true });
let dragged = false;
hero.addEventListener('click', (e) => {
  if ((e.target as HTMLElement).closest('.bottle')) { if (!dragged) go(at + 1, 1); return; }
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-go],[data-to]');
  if (!b) return;
  if (b.dataset.go) go(at + +b.dataset.go, +b.dataset.go); else go(+b.dataset.to!, +b.dataset.to! > at ? 1 : -1);
});
hero.addEventListener('keydown', (e) => {
  if ((e.target as HTMLElement).matches('input')) return;
  if (e.key === 'ArrowRight') go(at + 1, 1); if (e.key === 'ArrowLeft') go(at - 1, -1);
});

// Drag or swipe anywhere that isn't a control.
let x0: number | null = null;
hero.addEventListener('pointerdown', (e) => { if (!(e.target as HTMLElement).closest('a,button,input,p,dl,h1,h2')) { dragged = false; x0 = e.clientX; if (e.pointerType === 'mouse') hero.classList.add('drag'); } });
addEventListener('pointerup', (e) => { if (x0 !== null) { const dx = e.clientX - x0; if (Math.abs(dx) > 50) { dragged = true; go(at + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1); } } x0 = null; hero.classList.remove('drag'); });
addEventListener('pointercancel', () => { x0 = null; hero.classList.remove('drag'); });

if (matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches)
  hero.addEventListener('pointermove', (e) => {
    const x = (e.clientX / innerWidth) * 2 - 1, y = (e.clientY / innerHeight) * 2 - 1;
    hero.style.setProperty('--px', x.toFixed(3)); hero.style.setProperty('--py', y.toFixed(3)); bg.look(x, -y);
  });
const idle = () => { load(1); load(-1); };
'requestIdleCallback' in window ? requestIdleCallback(idle) : setTimeout(idle, 800);
settle(); follow();
