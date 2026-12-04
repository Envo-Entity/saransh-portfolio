// The "index" pill: a small jump menu.
// On a film page (the film, the skills workshop) it lists that film's scenes, each one
// scrolling smoothly (through Lenis) to a moment where the scene reads well, plus the
// plain-text toggle. Every page also lists the site's pages, so the visitor can move
// between the film, the skills and the CV.

import { el } from './utils.js';

export const PAGES = [
  { href: '/', label: 'the film' },
  { href: '/skills/', label: 'skills' },
  { href: '/cv/', label: 'cv' },
];

const norm = (p) => p.replace(/index\.html$/, '').replace(/\/?$/, '/');

/**
 * @param film     the film engine (createFilm), or null on a page without a film
 * @param entries  [{ id, n, label, at } | { id, n, label, local }]: scene jumps
 *                 (at = global progress; local = progress inside that scene's range)
 * @param head     the mono line at the top of the card
 */
export function createMenu(film, { entries = [], head = '$ ls ./saransh' } = {}) {
  const btn = document.querySelector('[data-index-btn]');
  if (!btn) return;
  const here = norm(location.pathname);
  const panel = el('div', 'menu', `
    <div class="menu__card" role="dialog" aria-modal="true" aria-label="Index">
      <div class="menu__head mono"></div>
      <ol class="menu__list"></ol>
      <button class="menu__text mono" type="button">read it as plain text →</button>
      <nav class="menu__pages mono" aria-label="Pages"></nav>
    </div>`);
  panel.querySelector('.menu__head').textContent = head;
  const list = panel.querySelector('.menu__list');
  const textBtn = panel.querySelector('.menu__text');
  const pages = panel.querySelector('.menu__pages');

  const ranges = film ? Object.fromEntries(film.scenes.map((s) => [s.id, s.range])) : {};
  for (const e of film ? entries : []) {
    const r = ranges[e.id];
    if (!r && e.at == null) continue;
    const target = e.at ?? (r[0] + (r[1] - r[0]) * e.local);
    const li = el('li', '', `<button type="button"><span class="mono">${e.n}</span>${e.label}</button>`);
    li.querySelector('button').addEventListener('click', () => { close(); film.setText(false); go(target); });
    list.appendChild(li);
  }
  if (!list.children.length) list.remove();

  // toggles: the same button takes the visitor back to the film
  if (film) textBtn.addEventListener('click', () => { close(); film.setText(!film.text); });
  else textBtn.remove();

  for (const p of PAGES) {
    const current = norm(p.href) === here;
    const a = el(current ? 'span' : 'a', `menu__page${current ? ' is-here' : ''}`);
    a.textContent = current ? `· ${p.label}` : `→ ${p.label}`;
    if (current) a.setAttribute('aria-current', 'page');
    else a.href = p.href;
    pages.appendChild(a);
  }

  document.body.appendChild(panel);
  btn.setAttribute('aria-expanded', 'false');

  function go(target) {
    film.lenis.scrollTo(target * film.maxScroll(), { duration: 1.6 });
  }
  function open() {
    if (film) textBtn.textContent = film.text ? '← back to the film' : 'read it as plain text →';
    panel.classList.add('is-open');
    btn.setAttribute('aria-expanded', 'true');
    film?.lenis.stop();
    panel.querySelector('.menu__list button, .menu__text, .menu__page[href]')?.focus();
  }
  function close() {
    panel.classList.remove('is-open');
    btn.setAttribute('aria-expanded', 'false');
    film?.lenis.start();
  }
  btn.addEventListener('click', () => (panel.classList.contains('is-open') ? close() : open()));
  panel.addEventListener('click', (ev) => { if (ev.target === panel) close(); });
  addEventListener('keydown', (ev) => {
    if (!panel.classList.contains('is-open')) return;
    if (ev.key === 'Escape') { close(); btn.focus(); return; }
    if (ev.key !== 'Tab') return;
    // aria-modal: keep Tab inside the card
    const f = [...panel.querySelectorAll('button, a[href]')].filter((n) => n.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (!panel.contains(document.activeElement)) { ev.preventDefault(); (ev.shiftKey ? last : first).focus(); }
    else if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
    else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
  });
}
