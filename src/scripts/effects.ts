// Page-wide touches: the gold progress line, the floating bag, and sections easing in as they are reached.
const line = document.querySelector<HTMLElement>('#progress')!, fab = document.querySelector<HTMLElement>('.fab');
const hero = document.querySelector<HTMLElement>('.journey, .summon.here');
const stage = document.querySelector<HTMLElement>('.opening');
// On a phone the pinned stage has its own buttons along the bottom, so the floating bag steps aside.
const crowded = () => { if (!stage || innerWidth > 860) return false; const r = stage.getBoundingClientRect(); return r.top < innerHeight * .3 && r.bottom > innerHeight * .8; };
let queued = false;
const paint = () => {
  queued = false;
  const max = document.documentElement.scrollHeight - innerHeight;
  line.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
  fab?.classList.toggle('on', !crowded() && (hero ? hero.getBoundingClientRect().bottom < innerHeight * .4 : scrollY > 320));
};
const ask = () => { if (!queued) { queued = true; requestAnimationFrame(paint); } };
addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); paint();

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const seen = new WeakSet<Element>();
  const io = new IntersectionObserver((es) => {
    let n = 0;
    for (const e of es) {
      const el = e.target as HTMLElement;
      if (!e.isIntersecting) { // below the fold waits; anything already passed or on screen is left alone
        if (!seen.has(el) && e.boundingClientRect.top > 0) el.classList.add('rv'); else if (e.boundingClientRect.top <= 0) { el.classList.remove('rv'); io.unobserve(el); }
        seen.add(el); continue;
      }
      io.unobserve(el);
      if (!el.classList.contains('rv')) continue;
      el.classList.remove('rv');
      el.animate([{ opacity: 0, translate: '0 28px' }, { opacity: 1, translate: '0 0' }], { duration: 850, delay: n++ * 80, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
    }
  }, { rootMargin: '0px 0px -7% 0px' });
  document.querySelectorAll('[data-rv], .all > header, .shelf > li, .bottle-story .txt > *, .about .words > *, .more > *').forEach((el) => io.observe(el));
}
export {};
