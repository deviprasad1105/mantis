// Runs the summoning scene: awakening, gathering, arrival, then the finished presentation. Always skippable.
import { backdrop, type Look } from './backdrop';
const box = document.querySelector<HTMLElement>('.summon')!;
const dialog = box instanceof HTMLDialogElement ? box : null; // null when the scene is the top of a fragrance page
let inView = true;
const arts = [...box.querySelectorAll<HTMLElement>('article')], skip = box.querySelector<HTMLElement>('[data-skip]')!, say = box.querySelector('[data-say]')!;
const air = box.querySelector<HTMLCanvasElement>('.air')!, halo = box.querySelector<HTMLCanvasElement>('.halo')!;
const a = air.getContext('2d')!, h = halo.getContext('2d')!;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TINT: Record<string, string[]> = { gold: ['#ffd98a', '#ffb84d', '#fff3d6'], petal: ['#ffc2d6', '#ff9ec0', '#ffe3ee'], snow: ['#ffffff', '#d9d2ff', '#a99cff'], bubble: ['#bfeaff', '#5fb8ff', '#ffffff'], rose: ['#ff8c9c', '#d4364f', '#ffd0d6'], leaf: ['#c8f07a', '#86c23a', '#f2ffd9'], ember: ['#ffb35c', '#ff6a2c', '#ffe0b0'], star: ['#fff0c4', '#d8bd78', '#aab0ff'] };
const SPRITE: Record<string, string> = { petal: 'sakura-petal', rose: 'rose-petal', leaf: 'leaf' };
const rnd = (x: number, y: number) => x + Math.random() * (y - x);

let doneAt = 0, phase = 0, cur = arts[0], kind = 'gold', W = 0, H = 0, raf = 0, last = 0, timers: number[] = [], sky: ReturnType<typeof backdrop> | undefined, sprite: HTMLImageElement | null = null;
type Mote = { x: number; y: number; r: number; v: number; w: number; c: string; plain: boolean; a: number; d: number };
type Streak = { a: number; o: number; v: number; l: number; c: string; s: number };
type Shard = { x: number; y: number; vx: number; vy: number; r: number; life: number; c: string };
let motes: Mote[] = [], ring: Streak[] = [], shards: Shard[] = [], bloom = 0;

function size() {
  W = box.clientWidth; H = box.clientHeight; const d = Math.min(devicePixelRatio, 1.5);
  for (const [c, g] of [[air, a], [halo, h]] as const) { c.width = W * d; c.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); }
}
function seed() {
  const c = TINT[kind], small = W < 700;
  motes = Array.from({ length: small ? 55 : 110 }, (_, i) => ({ x: rnd(0, W), y: rnd(0, H), r: rnd(.4, 1) ** 1.6, v: rnd(.4, 1.2), w: rnd(0, 6.28), c: c[i % 3], plain: i % 5 > 2, a: rnd(0, 6.28), d: rnd(90, Math.min(W, H) * .6) }));
  ring = Array.from({ length: small ? 130 : 260 }, (_, i) => ({ a: rnd(0, 6.28), o: (Math.random() + Math.random() - 1) * .2, v: rnd(.5, 1.5), l: rnd(.05, .34), c: c[i % 3], s: rnd(.5, 2.4) }));
  shards = []; bloom = 0;
}
let figure: HTMLElement;
const figures = [...box.querySelectorAll<HTMLElement>('[data-of]')];
let hands = { x: 0, y: 0 };
/** Where the guardian holds the light. The circle, pulses and spiral all centre on it. */
function aim() {
  const g = figure.parentElement!, c = getComputedStyle(figure);
  hands = { x: W / 2 + g.offsetWidth * (parseFloat(c.getPropertyValue('--ox')) / 100 - .5), y: g.offsetHeight * parseFloat(c.getPropertyValue('--oy')) / 100 };
  box.style.setProperty('--gx', `${hands.x}px`); box.style.setProperty('--gy', `${hands.y}px`);
}
const spot = () => { const r = cur.querySelector('.stand')!.getBoundingClientRect(), b = box.getBoundingClientRect(); return { x: r.left - b.left, y: r.top - b.top }; };

function mote(m: Mote, x: number, y: number) {
  const t = Math.sin(m.w * 3);
  if ((m.plain && kind !== 'snow') || kind === 'gold' || kind === 'ember') { // sparks and dust
    const r = (kind === 'ember' || kind === 'gold' ? 2.6 : 1.7) * m.r; a.fillStyle = m.c;
    a.globalAlpha = .16 + .1 * t; a.beginPath(); a.arc(x, y, r * 3.2, 0, 6.29); a.fill(); a.globalAlpha = .65 + .3 * t; a.beginPath(); a.arc(x, y, r, 0, 6.29); a.fill();
  } else if (kind === 'bubble') {
    const r = 3 + 8 * m.r; a.globalAlpha = .75; a.strokeStyle = '#bfe8ff'; a.lineWidth = 1.1; a.beginPath(); a.arc(x, y, r, 0, 6.29); a.stroke();
    a.globalAlpha = .13; a.fillStyle = '#8fd0ff'; a.fill(); a.globalAlpha = .95; a.strokeStyle = '#fff'; a.beginPath(); a.arc(x, y, r * .64, 3.4, 4.6); a.stroke();
  } else if (sprite) {
    if (!sprite.complete || !sprite.naturalWidth) return;
    const w = 14 + 24 * m.r; a.save(); a.globalAlpha = .55 + .4 * m.r; a.translate(x, y); a.rotate(m.w); a.scale(1, .35 + .65 * Math.abs(Math.cos(m.w * 1.3))); a.drawImage(sprite, -w / 2, -w / 2, w, w * sprite.naturalHeight / sprite.naturalWidth); a.restore();
  } else if (kind === 'snow') { // soft round flakes, the nearest ones out of focus
    const r = 2 + 9 * m.r ** 2.2; const g = a.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, '#fff'); g.addColorStop(.45, 'rgb(240 244 255 / .75)'); g.addColorStop(1, 'rgb(225 232 255 / 0)');
    a.globalAlpha = m.r > .8 ? .5 : .9; a.fillStyle = g; a.beginPath(); a.arc(x, y, r, 0, 6.29); a.fill();
  } else { // four-point star
    const r = (4 + 9 * m.r) * (.55 + .45 * t); a.globalAlpha = .85; a.fillStyle = m.c; a.beginPath();
    for (let i = 0; i < 8; i++) { const q = i * .7854, k = i % 2 ? r * .16 : r; a.lineTo(x + Math.sin(q) * k, y - Math.cos(q) * k); } a.fill();
  }
}
const falls = () => ['petal', 'rose', 'leaf', 'snow'].includes(kind);
function draw(now: number) {
  raf = 0; const dt = Math.min(50, now - last) / 16.7; last = now;
  a.clearRect(0, 0, W, H); h.clearRect(0, 0, W, H);
  const pull = phase === 2 || phase === 3, { x: cx, y: cy } = hands;
  for (const m of motes) {
    m.w += .014 * m.v * dt;
    if (pull) { // spiral into the guardian's hands
      m.a += (phase === 3 ? .09 : .045) * dt; m.d *= (phase === 3 ? .95 : .986) ** dt; if (m.d < 24) m.d = rnd(.3, .65) * Math.max(W, H);
      const q = .07 * dt; m.x += (cx + Math.cos(m.a) * m.d - m.x) * q * 2; m.y += (cy + Math.sin(m.a) * m.d * .8 - m.y) * q * 2;
    } else {
      m.y += (falls() ? 1 : -1) * m.v * (.4 + m.r) * dt * (kind === 'star' ? .15 : 1); m.x += Math.sin(m.w * 2) * .5 * dt + (falls() ? -.25 * dt : 0);
      if (m.y > H + 30) { m.y = -25; m.x = rnd(0, W); } if (m.y < -30) { m.y = H + 25; m.x = rnd(0, W); } if (m.x < -30) m.x = W + 25; if (m.x > W + 30) m.x = -25;
    }
    mote(m, m.x, m.y);
  }
  a.globalCompositeOperation = 'lighter'; shards = shards.filter((s) => s.life > 0);
  for (const s of shards) { s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= .97 ** dt; s.vy = s.vy * .97 ** dt + .06 * dt; s.life -= .017 * dt; a.globalAlpha = Math.max(0, s.life); a.strokeStyle = s.c; a.lineWidth = s.r; a.beginPath(); a.moveTo(s.x - s.vx * 2.5, s.y - s.vy * 2.5); a.lineTo(s.x, s.y); a.stroke(); }
  a.globalCompositeOperation = 'source-over'; a.globalAlpha = 1;

  if (phase === 4) { // the elemental ring turning behind the bottle
    bloom = Math.min(1, bloom + .016 * dt); const e = 1 - (1 - bloom) ** 3, p = spot(), R = cur.querySelector<HTMLElement>('.glass')!.offsetHeight * .5 * e, y = p.y - R * .02;
    h.globalCompositeOperation = 'lighter'; h.lineCap = 'round';
    const g = h.createRadialGradient(p.x, y, R * .7, p.x, y, R * 1.3); g.addColorStop(0, 'transparent'); g.addColorStop(.5, TINT[kind][1]); g.addColorStop(1, 'transparent');
    h.globalAlpha = .26; h.fillStyle = g; h.beginPath(); h.arc(p.x, y, R * 1.3, 0, 6.29); h.fill();
    for (const s of ring) {
      s.a += .011 * s.v * dt; const wob = Math.sin(s.a * 3 + now * .0011) * .035 + Math.sin(s.a * 7 - now * .0017) * .02, r = R * (1 + s.o + wob);
      h.globalAlpha = e * (.75 - Math.abs(s.o) * 2.6); h.strokeStyle = s.c; h.lineWidth = s.s;
      h.beginPath(); h.arc(p.x, y, Math.max(1, r), s.a - (Math.abs(s.o) > .12 ? .015 : s.l), s.a); h.stroke();
    }
    h.globalCompositeOperation = 'source-over'; h.globalAlpha = 1;
  }
  if (!still) kick();
}
const kick = () => { if (!raf && (dialog ? dialog.open : inView) && !document.hidden) raf = requestAnimationFrame(draw); };
document.addEventListener('visibilitychange', kick);
addEventListener('resize', () => { if (!dialog || dialog.open) { size(); aim(); kick(); } });

function set(n: number) {
  phase = n; box.dataset.phase = String(n);
  skip.textContent = n === 4 ? 'Close' : 'Skip';
  say.textContent = ['', 'The guardian appears', cur.dataset.gather!, 'The summoning', `${cur.dataset.name}, summoned`][n];
  if (n !== 4) return;
  doneAt = performance.now(); motes.forEach((m) => { m.x = rnd(0, W); m.y = rnd(0, H); }); // back across the room, hidden by the flash
  timers.forEach(clearTimeout); timers = [];
  if (still) { bloom = 1; kick(); return; }
  box.classList.remove('boom'); void box.offsetWidth; box.classList.add('boom');
  const p = spot(), c = TINT[kind];
  shards = Array.from({ length: W < 700 ? 50 : 110 }, (_, i) => { const q = rnd(0, 6.28), v = rnd(3, 15); return { x: p.x, y: p.y, vx: Math.cos(q) * v, vy: Math.sin(q) * v, r: rnd(.8, 2.6), life: rnd(.6, 1.2), c: c[i % 3] }; });
}
function summon(slug: string) {
  const next = arts.find((x) => x.dataset.slug === slug); if (!next) return;
  timers.forEach(clearTimeout); timers = [];
  cur = next; arts.forEach((x) => (x.hidden = x !== cur)); figures.forEach((x) => (x.hidden = x.dataset.of !== slug)); figure = figures.find((x) => !x.hidden)!; kind = cur.dataset.air!;
  [cur, figure].forEach((n) => n.querySelectorAll<HTMLImageElement>('img[data-src]').forEach((im) => { im.src = im.dataset.src!; im.removeAttribute('data-src'); }));
  sprite = SPRITE[kind] ? Object.assign(new Image(), { src: `/elements/${SPRITE[kind]}.webp` }) : null;
  const look: Look = JSON.parse(cur.dataset.look!);
  box.style.setProperty('--juice', look.juice); box.style.setProperty('--glow', look.glow); if (dialog) dialog.setAttribute('aria-label', `${cur.dataset.name}, the summoning`);
  box.dataset.phase = '0'; box.scrollTop = 0; box.classList.remove('boom');
  if (dialog && !dialog.open) dialog.showModal();
  size(); aim(); seed(); if (sky) sky.go(look); else sky = backdrop(box.querySelector('.sky')!, look);
  last = performance.now(); kick(); dialog?.focus({ preventScroll: true });
  if (still) return set(4);
  void box.offsetWidth; set(1);
  timers = [window.setTimeout(set, 1000, 2), window.setTimeout(set, 2900, 3), window.setTimeout(set, 3600, 4)];
}
skip.addEventListener('click', () => { /* a click meant for Skip must not land on Close */ if (phase < 4) set(4); else if (performance.now() - doneAt > 600) dialog?.close(); });
dialog?.addEventListener('close', () => { timers.forEach(clearTimeout); timers = []; cancelAnimationFrame(raf); raf = 0; });
box.addEventListener('pointermove', (e) => { if (still || e.pointerType !== 'mouse') return; const x = (e.clientX / W) * 2 - 1, y = (e.clientY / H) * 2 - 1; box.style.setProperty('--px', x.toFixed(3)); box.style.setProperty('--py', y.toFixed(3)); sky?.look(x, -y); });
document.addEventListener('click', (e) => {
  const t = e.target as HTMLElement, s = t.closest<HTMLElement>('[data-summon]');
  if (s) { summon(s.dataset.summon!); document.dispatchEvent(new CustomEvent('summoned', { detail: s.dataset.summon })); }
});

// On a fragrance's own page the scene is the top of the page: it plays on arrival and rests when scrolled away.
if (!dialog) {
  new IntersectionObserver(([e]) => { inView = e.isIntersecting; last = performance.now(); kick(); }).observe(box);
  new ResizeObserver(() => { if (box.clientWidth !== W || box.clientHeight !== H) { size(); aim(); kick(); } }).observe(box);
  summon(cur.dataset.slug!);
}
export {};
