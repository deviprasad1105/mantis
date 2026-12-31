// Scroll opens the bottle, the name row changes it, and dragging turns it. Without this script it simply stands open.
const sec = document.querySelector<HTMLElement>('.opening')!;
const worlds = [...sec.querySelectorAll<HTMLElement>('.world')], names = [...sec.querySelectorAll<HTMLElement>('[data-pick]')], phases = [...sec.querySelectorAll<HTMLElement>('[data-phase]')];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let at = Math.max(0, worlds.findIndex((w) => w.classList.contains('on')));

const room = () => sec.offsetHeight - innerHeight;
const top0 = () => sec.getBoundingClientRect().top + scrollY;
const FULL = .86; // fully open a little before the stage lets go
let queued = false;
function scroll() {
  queued = false;
  const open = still ? 1 : Math.max(0, Math.min(1, -sec.getBoundingClientRect().top / (room() * FULL)));
  sec.style.setProperty('--open', open.toFixed(4));
  const now = phases.findLastIndex((p) => open >= +p.dataset.t!);
  phases.forEach((p, i) => p.classList.toggle('now', still || i === now));
}
const ask = () => { if (!queued) { queued = true; requestAnimationFrame(scroll); } };
addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); scroll();
const toOpen = (o: number, now = still) => scrollTo({ top: top0() + (still ? 0 : room() * FULL * o), behavior: now ? 'instant' : 'smooth' });

// Gold and scent-coloured sparks spiral into the glass when a fragrance arrives.
const cv = sec.querySelector('canvas')!, g = cv.getContext('2d')!;
let raf = 0;
function gather() {
  if (still) return;
  cancelAnimationFrame(raf);
  const d = Math.min(devicePixelRatio, 1.5), W = cv.clientWidth, H = cv.clientHeight;
  cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
  const cs = getComputedStyle(sec), tint = [cs.getPropertyValue('--hi'), cs.getPropertyValue('--gold'), cs.getPropertyValue('--juice')];
  const ps = Array.from({ length: W < 700 ? 70 : 130 }, (_, i) => ({ a: Math.random() * 6.28, r: (.3 + Math.random() * .4) * Math.max(W * .8, H), w: Math.random() * .35, s: 1 + Math.random() * 2, c: tint[i % 3] }));
  const from = performance.now();
  const step = (t: number) => {
    const k = Math.max(0, t - from) / 1300; g.clearRect(0, 0, W, H);
    if (k >= 1) return;
    for (const p of ps) {
      const q = Math.max(0, Math.min(1, (k - p.w) / .65)), r = p.r * (1 - q) ** 2, a = p.a + q * 3.6;
      g.globalAlpha = Math.sin(q * Math.PI) * .9; g.fillStyle = p.c; g.beginPath(); g.arc(W / 2 + Math.cos(a) * r, H * .54 + Math.sin(a) * r * .62, p.s, 0, 6.29); g.fill();
    }
    raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
  worlds[at].querySelector('.turn')!.animate([{ opacity: 0, scale: '.9', filter: 'brightness(2.2) blur(6px)' }, { opacity: 1, scale: '1', filter: 'brightness(1) blur(0)' }], { duration: 1100, easing: 'cubic-bezier(.2,.8,.2,1)' });
}
const centre = (i: number, behavior: ScrollBehavior) => { const n = names[i], row = n?.parentElement; row?.scrollTo({ left: n.offsetLeft - row.offsetLeft - row.clientWidth / 2 + n.offsetWidth / 2, behavior }); };
centre(at, 'instant');
function pick(i: number) {
  if (i === at) return;
  at = i; const w = worlds[i];
  worlds.forEach((x, j) => { x.classList.toggle('on', j === i); x.inert = j !== i; });
  names.forEach((n, j) => n.setAttribute('aria-pressed', String(j === i)));
  centre(i, 'smooth');
  sec.style.setProperty('--glow', w.dataset.glow!); sec.style.setProperty('--juice', w.dataset.juice!);
  document.querySelector('[data-live]')!.textContent = w.dataset.name!;
  gather();
}
names.forEach((n, i) => n.addEventListener('click', () => pick(i)));
phases.forEach((p) => p.addEventListener('click', () => toOpen(+p.dataset.t! + .24)));
new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); gather(); } }, { threshold: .3 }).observe(sec.querySelector('.pin')!);

let x0: number | null = null;
sec.addEventListener('pointerdown', (e) => { const t = (e.target as HTMLElement).closest<HTMLElement>('.turn'); if (t && !still) { x0 = e.clientX; t.classList.remove('back'); t.setPointerCapture(e.pointerId); } });
sec.addEventListener('pointermove', (e) => { if (x0 !== null) sec.style.setProperty('--turn', String(Math.max(-38, Math.min(38, (e.clientX - x0) * .3)))); });
const drop = () => { if (x0 === null) return; x0 = null; worlds[at].querySelector('.turn')!.classList.add('back'); sec.style.setProperty('--turn', '0'); };
sec.addEventListener('pointerup', drop); sec.addEventListener('pointercancel', drop);
export {};
