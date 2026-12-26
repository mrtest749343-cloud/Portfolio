// Mobile menu: the section links collapse behind a labeled button below 760px.
const btn = document.querySelector('.menu-btn');
const list = document.getElementById('nav-list');

const set = (open) => {
  btn.setAttribute('aria-expanded', String(open));
  btn.textContent = open ? btn.dataset.close : btn.dataset.open;
  list.classList.toggle('open', open);
};

if (btn && list) {
  btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
  list.addEventListener('click', (e) => e.target.closest('a') && set(false));
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { set(false); btn.focus(); }
  });
}
