// The seasonal layer: a light 2D canvas over the page. Off for reduced motion, paused in background tabs.
const cv = document.querySelector<HTMLCanvasElement>('#ambient');
if (cv && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const g = cv.getContext('2d')!, kind = cv.dataset.kind!, css = getComputedStyle(document.documentElement);
  const gold = css.getPropertyValue('--hi').trim(), accent = css.getPropertyValue('--accent').trim();
  const rnd = (a: number, b: number) => a + Math.random() * (b - a);
  let W = 0, H = 0;
  const size = () => { const d = Math.min(devicePixelRatio, 1.5); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); };
  size(); addEventListener('resize', size);
  const sprite = kind === 'petal' ? 'sakura-petal' : kind === 'rose' ? 'rose-petal' : '';
  const img = sprite ? Object.assign(new Image(), { src: `/elements/${sprite}.webp` }) : null;
  type P = { x: number; y: number; z: number; a: number; s: number; vx: number; vy: number; life: number; c: string };
  const density = Math.min(1, innerWidth / 1300) * .6 + .4;
  const n = Math.round(({ dust: 34, petal: 24, rose: 16, snow: 90, firework: 26, spark: 46, star: 46 }[kind] ?? 30) * density);
  const make = (): P => ({ x: rnd(0, W), y: rnd(0, H), z: rnd(.35, 1), a: rnd(0, 6.28), s: rnd(-1, 1), vx: 0, vy: 0, life: 1, c: gold });
  const ps = Array.from({ length: n }, make);
  let burst: P[] = [], nextBurst = 700;
  const dot = (x: number, y: number, r: number, c: string, o: number) => { g.globalAlpha = o; g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 6.29); g.fill(); };
  let last = performance.now(), raf = 0;
  const tick = (t: number) => {
    const dt = Math.min(50, t - last) / 16.7; last = t; g.clearRect(0, 0, W, H);
    for (const p of ps) {
      p.a += .012 * dt * (p.s + .2);
      if (img) {
        p.y += (kind === 'rose' ? .75 : .6) * p.z * dt * 1.3; p.x -= (.35 * p.z + Math.sin(p.a * 2) * .5) * dt;
        if (img.complete && img.naturalWidth) { const w = 26 * p.z; g.save(); g.globalAlpha = .35 + .5 * p.z; g.translate(p.x, p.y); g.rotate(p.a * 2); g.scale(1, .35 + .65 * Math.abs(Math.cos(p.a * 1.7))); g.drawImage(img, -w / 2, -w * .7, w, w * 1.38); g.restore(); }
      } else if (kind === 'snow') { p.y += (.4 + p.z) * dt * .8; p.x += Math.sin(p.a * 2 + p.z * 9) * .35 * dt; dot(p.x, p.y, 2.4 * p.z, '#fff', .2 + .5 * p.z); }
      else if (kind === 'spark') { p.y -= (.35 + p.z * .8) * dt; p.x += Math.sin(p.a * 3) * .4 * dt; const o = Math.max(0, Math.min(1, p.y / H)) * (.5 + .5 * Math.sin(p.a * 14)); dot(p.x, p.y, 5 * p.z, accent, o * .14); dot(p.x, p.y, 1.5 * p.z, gold, o); }
      else if (kind === 'star') { const o = .5 + .5 * Math.sin(p.a * 6 + p.s * 9), r = 5 * p.z * o; g.globalAlpha = o * .8; g.strokeStyle = gold; g.lineWidth = .8; g.beginPath(); g.moveTo(p.x - r, p.y); g.lineTo(p.x + r, p.y); g.moveTo(p.x, p.y - r * 1.5); g.lineTo(p.x, p.y + r * 1.5); g.stroke(); dot(p.x, p.y, .9 * p.z, gold, o); }
      else { p.y -= .12 * p.z * dt; p.x += Math.sin(p.a) * .16 * dt; dot(p.x, p.y, 1.3 * p.z, gold, (.18 + .45 * p.z) * (.5 + .5 * Math.sin(p.a * 4))); }
      if (p.y > H + 40) { p.y = -40; p.x = rnd(0, W * 1.15); } if (p.y < -45) { p.y = H + 30; p.x = rnd(0, W); }
      if (p.x < -40) p.x = W + 30; if (p.x > W * 1.16) p.x = -30;
    }
    if (kind === 'firework') {
      if (t > nextBurst) {
        nextBurst = t + rnd(1500, 3000); const x = Math.random() < .5 ? rnd(.04, .3) * W : rnd(.7, .96) * W, y = rnd(.06, .18) * H, k = rnd(2.2, 4), c = Math.random() < .7 ? gold : accent;
        for (let i = 0; i < 64; i++) { const a = (i / 64) * 6.283, v = k * (i % 2 ? 1 : .62) * rnd(.92, 1.05); burst.push({ x, y, z: rnd(.6, 1), a, s: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, c }); }
      }
      burst = burst.filter((p) => p.life > 0);
      for (const p of burst) { const ox = p.x, oy = p.y; p.vx *= .972 ** dt; p.vy = p.vy * .972 ** dt + .022 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= .011 * dt; g.globalAlpha = Math.max(0, p.life) * .9; g.strokeStyle = p.c; g.lineWidth = 1.3 * p.z; g.beginPath(); g.moveTo(ox - p.vx * 3, oy - p.vy * 3); g.lineTo(p.x, p.y); g.stroke(); }
    }
    g.globalAlpha = 1; raf = requestAnimationFrame(tick);
  };
  const run = () => { cancelAnimationFrame(raf); if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  document.addEventListener('visibilitychange', run); run();
}
export {};
