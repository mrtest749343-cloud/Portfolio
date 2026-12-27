// Volt: follows the cursor with a spring, comments on the current section, opens a small chat.
const volt = document.querySelector('.volt');
const chat = document.getElementById('volt-chat');
const openBtn = document.querySelector('.volt-open');
const toggle = document.querySelector('.volt-toggle');

if (volt && chat && openBtn && toggle) {
  const follow = matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)').matches;
  const bubble = volt.querySelector('.volt-bubble');
  const lines = JSON.parse(volt.dataset.lines);
  const log = chat.querySelector('.volt-log');
  const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const put = (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage blocked: preference lasts for this visit */ } };

  // Hide / show the follower; remembered per browser.
  const setHidden = (hidden) => {
    document.body.classList.toggle('volt-hidden', hidden);
    toggle.setAttribute('aria-pressed', String(hidden));
    toggle.textContent = hidden ? toggle.dataset.show : toggle.dataset.hide;
  };
  setHidden(get('volt-hidden') === '1' || !follow);
  if (!follow) toggle.hidden = true;
  toggle.addEventListener('click', () => {
    const hidden = toggle.getAttribute('aria-pressed') !== 'true';
    put('volt-hidden', hidden ? '1' : '0');
    setHidden(hidden);
  });

  // Speech bubble: one line per section change, gone after a few seconds.
  let bubbleTimer;
  const say = (text) => {
    if (!text) return;
    bubble.textContent = text;
    volt.classList.add('talking');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => volt.classList.remove('talking'), 3200);
  };
  document.addEventListener('section-change', (e) => say(lines[e.detail]));

  // Spring follow, offset so the cursor stays visible.
  if (follow) {
    const target = { x: innerWidth - 80, y: innerHeight - 140 };
    const pos = { ...target };
    const vel = { x: 0, y: 0 };
    let seen = false;
    let running = false;
    const wake = () => { if (!running) { running = true; requestAnimationFrame(tick); } };
    addEventListener('pointermove', (e) => {
      target.x = e.clientX + 26;
      target.y = e.clientY + 22;
      if (!seen) { seen = true; volt.classList.add('on'); say(lines.hero); }
      wake();
    }, { passive: true });
    addEventListener('resize', wake);
    chat.addEventListener('toggle-volt', wake);
    document.addEventListener('pointerleave', () => volt.classList.remove('on'));
    document.addEventListener('pointerenter', () => seen && volt.classList.add('on'));

    const tick = () => {
      if (!chat.hidden) {
        const r = openBtn.getBoundingClientRect();
        target.x = r.left - 58; target.y = r.top + 2;
      }
      vel.x = (vel.x + (target.x - pos.x) * 0.09) * 0.72;
      vel.y = (vel.y + (target.y - pos.y) * 0.09) * 0.72;
      pos.x += vel.x; pos.y += vel.y;
      const speed = Math.min(1, Math.hypot(vel.x, vel.y) / 30);
      volt.style.transform = `translate3d(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px, 0)`;
      volt.style.setProperty('--tilt', `${Math.max(-25, Math.min(25, vel.x * 1.2)).toFixed(1)}deg`);
      volt.style.setProperty('--stretch', (1 + speed * 0.18).toFixed(3));
      volt.style.setProperty('--ex', `${Math.max(-3, Math.min(3, vel.x * 0.3)).toFixed(1)}px`);
      volt.style.setProperty('--ey', `${Math.max(-3, Math.min(3, vel.y * 0.3)).toFixed(1)}px`);
      // Sleep once settled; the next pointer move wakes it.
      const settled = Math.abs(vel.x) + Math.abs(vel.y) < 0.05 && Math.abs(target.x - pos.x) + Math.abs(target.y - pos.y) < 0.5;
      if (settled && chat.hidden) running = false;
      else requestAnimationFrame(tick);
    };
    wake();
  }

  // Chat
  const setOpen = (open) => {
    chat.hidden = !open;
    openBtn.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('volt-chatting', open);
    chat.dispatchEvent(new Event('toggle-volt'));
    if (open) chat.querySelector('.volt-questions button')?.focus();
    else openBtn.focus();
  };
  openBtn.addEventListener('click', () => setOpen(chat.hidden));
  chat.querySelector('.volt-close').addEventListener('click', () => setOpen(false));
  chat.addEventListener('keydown', (e) => e.key === 'Escape' && setOpen(false));

  chat.querySelector('.volt-questions').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-q]');
    if (!b) return;
    const q = document.createElement('li');
    q.className = 'me';
    q.textContent = b.textContent;
    const a = document.createElement('li');
    a.className = 'bot';
    a.append(chat.querySelector(`template[data-a="${b.dataset.q}"]`).content.cloneNode(true));
    log.append(q, a);
    log.scrollTop = log.scrollHeight;
    if (b.dataset.q === 'projects') setTimeout(() => { setOpen(false); document.getElementById('projects')?.scrollIntoView({ behavior: follow ? 'smooth' : 'auto' }); }, 700);
  });
}
