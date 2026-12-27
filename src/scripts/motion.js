// Scroll choreography. CSS does the drawing; this file only sets classes and CSS variables.
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(pointer: fine)').matches;

// Reveal once when an element enters the viewport.
const reveal = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); reveal.unobserve(e.target); }
}, { rootMargin: '0px 0px -12% 0px' });
document.querySelectorAll('[data-reveal]').forEach((el) => reveal.observe(el));

// Current section: highlights the nav link and tells the guide where we are.
const links = new Map([...document.querySelectorAll('.nav-link')].map((a) => [a.dataset.section, a]));
let current = '';
const sectionObserver = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting || e.target.id === current) continue;
    current = e.target.id;
    links.forEach((a, id) => (id === current ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    document.dispatchEvent(new CustomEvent('section-change', { detail: current }));
  }
}, { rootMargin: '-45% 0px -45% 0px' });
document.querySelectorAll('main section[id]').forEach((s) => sectionObserver.observe(s));

if (!still) {
  const parallax = [...document.querySelectorAll('[data-parallax]')];
  const timelines = [...document.querySelectorAll('.timeline')];
  let queued = false;

  const onScroll = () => {
    queued = false;
    const vh = innerHeight;
    // --out: 0 at the top, 1 once the hero has scrolled away. Dims the background scene and fades the hero text.
    document.documentElement.style.setProperty('--out', Math.min(1, scrollY / vh).toFixed(3));
    for (const el of parallax) {
      const r = el.getBoundingClientRect();
      if (r.bottom < -vh || r.top > 2 * vh) continue;
      el.style.setProperty('--py', `${((r.top + r.height / 2 - vh / 2) * -el.dataset.parallax).toFixed(1)}px`);
    }
    // Timeline line grows with the reading position; each item lights up when the line reaches it.
    for (const tl of timelines) {
      const r = tl.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (vh * 0.6 - r.top) / r.height));
      tl.style.setProperty('--p', p.toFixed(3));
      for (const li of tl.children) li.classList.toggle('reached', li.offsetTop <= p * r.height);
    }
  };
  addEventListener('scroll', () => queued || (queued = requestAnimationFrame(onScroll)), { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  // Cards lean toward the cursor.
  if (finePointer) {
    for (const el of document.querySelectorAll('[data-tilt]')) {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--rx', `${(((e.clientY - r.top) / r.height) - 0.5) * -8}deg`);
        el.style.setProperty('--ry', `${(((e.clientX - r.left) / r.width) - 0.5) * 10}deg`);
      });
      el.addEventListener('pointerleave', () => { el.style.removeProperty('--rx'); el.style.removeProperty('--ry'); });
    }
  }
}
