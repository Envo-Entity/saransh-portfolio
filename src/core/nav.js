// The site nav, shared by every page.
//
// Desktop: a glass pill in the middle of the nav (Home · Skills · CV). A cream thumb sits
// under the current page; clicking another page glides it there before the page changes.
//
// Phone: a menu button. Opening it slides the whole site down, like an iPhone's one-handed
// "reachability" mode, and uncovers the menu in the space it leaves at the top. Tap the
// lowered page, the button, a link or press Escape to put it back.

import { el } from './utils.js';

export const PAGES = [
  { href: '/', label: 'Home' },
  { href: '/skills/', label: 'Skills' },
  { href: '/cv/', label: 'CV' },
];

const norm = (p) => p.replace(/index\.html$/, '').replace(/\/?$/, '/');

/** @param film  the film engine (createFilm) on a film page, so its smooth scroll pauses while the menu is open */
export function createNav(film = null) {
  const here = norm(location.pathname);
  pill(here);
  reach(here, film);
}

/* ---------- desktop pill ---------- */
function pill(here) {
  const tabs = document.querySelector('[data-tabs]');
  if (!tabs) return;
  const thumb = tabs.querySelector('.tabs__thumb');
  const links = [...tabs.querySelectorAll('.tabs__link')];
  const current = links.find((a) => norm(a.getAttribute('href')) === here) || links[0];
  let lit = current;

  function place(a) {
    if (!a || !a.offsetWidth) return;   // hidden (phone layout)
    lit = a;
    thumb.style.width = `${a.offsetWidth}px`;
    thumb.style.translate = `${a.offsetLeft}px 0`;
    for (const l of links) l.classList.toggle('is-lit', l === a);
  }

  // The thumb stays on the current page while you hover (hover only lifts the label). It moves
  // only on a click: it glides to the page you picked, then the browser goes there.
  for (const a of links) {
    a.addEventListener('click', (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      if (a === current) return;
      place(a);
      setTimeout(() => { location.href = a.href; }, 340);
    });
  }
  // coming back with the browser's back button (page restored from cache): thumb home again
  addEventListener('pageshow', (e) => { if (e.persisted) place(current); });

  const settle = () => place(lit);
  place(current);
  document.fonts?.ready.then(settle);
  new ResizeObserver(settle).observe(tabs);
  // first placement without the glide; after that it moves
  requestAnimationFrame(() => requestAnimationFrame(() => tabs.classList.add('is-ready')));
}

/* ---------- phone: reachability menu ---------- */
function reach(here, film) {
  const btn = document.querySelector('[data-burger]');
  if (!btn) return;
  const html = document.documentElement;

  const panel = el('div', 'reach', `
    <div class="reach__inner">
      <p class="reach__head mono">$ cd ~/saransh</p>
      <ol class="reach__list"></ol>
    </div>`);
  panel.id = 'reach';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-label', 'Menu');
  panel.setAttribute('data-nosnippet', '');   // its terminal line stays out of search snippets
  const list = panel.querySelector('.reach__list');
  PAGES.forEach((p, i) => {
    const isHere = norm(p.href) === here;
    const li = el('li', '', `<a class="reach__link" href="${p.href}"><span class="reach__n mono">0${i + 1}</span><span class="reach__label">${p.label}</span></a>`);
    const a = li.querySelector('a');
    li.style.setProperty('--i', i);
    if (isHere) {
      a.setAttribute('aria-current', 'page');
      a.addEventListener('click', (e) => { e.preventDefault(); close(); });
    }
    list.appendChild(li);
  });

  // the lowered page: tapping it puts the site back
  const catcher = el('button', 'reach__catch');
  catcher.type = 'button';
  catcher.tabIndex = -1;
  catcher.setAttribute('aria-label', 'Close menu');

  document.body.prepend(panel, catcher);

  const isOpen = () => html.classList.contains('is-reach');
  function open() {
    if (isOpen()) return;
    html.classList.add('is-reach');
    btn.setAttribute('aria-expanded', 'true');
    btn.setAttribute('aria-label', 'Close menu');
    film?.lenis.stop();
    setTimeout(() => panel.querySelector('.reach__link')?.focus({ preventScroll: true }), 120);
  }
  function close() {
    if (!isOpen()) return;
    html.classList.remove('is-reach');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', 'Open menu');
    film?.lenis.start();
  }

  btn.addEventListener('click', () => (isOpen() ? close() : open()));
  catcher.addEventListener('click', close);
  catcher.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
  // back to the desktop layout with the menu open: put the page back
  matchMedia('(min-width: 768px)').addEventListener('change', (m) => { if (m.matches) close(); });

  addEventListener('keydown', (e) => {
    if (!isOpen()) return;
    if (e.key === 'Escape') { close(); btn.focus(); return; }
    if (e.key !== 'Tab') return;
    // aria-modal: Tab cycles through the menu links and the button that closes it
    const f = [...panel.querySelectorAll('a'), btn];
    const i = f.indexOf(document.activeElement);
    e.preventDefault();
    f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus({ preventScroll: true });
  });
}
