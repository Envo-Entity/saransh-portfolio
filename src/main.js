import '@fontsource-variable/bricolage-grotesque';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import './styles/base.css';

import { loadManifest } from './core/assets.js';
import { createFilm } from './core/film.js';
import { createMenu } from './core/menu.js';
import { createWatch } from './core/watch.js';
import { SCENES, LENGTH_VH } from './scenes/index.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  && !new URLSearchParams(location.search).has('film');

// index menu: each entry scrolls to a moment where that scene reads well
const ENTRIES = [
  { id: 'room',    n: '01', label: 'hello',         at: 0 },
  { id: 'route',   n: '02', label: 'the route',     local: 0.12 },
  { id: 'machine', n: '03', label: 'what i make',   local: 0.24 },
  { id: 'cook',    n: '04', label: 'how i work',    local: 0.3 },
  { id: 'curious', n: '05', label: 'off the clock', local: 0.25 },
  { id: 'flip',    n: '06', label: 'next',          at: 1 },
];

if (reduced) {
  document.documentElement.classList.add('no-film');
  document.querySelector('[data-watch-btn]')?.remove();   // nothing to play without the film
  createMenu(null);
} else {
  await loadManifest();
  const film = createFilm({ scenes: SCENES, lengthVh: LENGTH_VH });
  createMenu(film, { entries: ENTRIES });
  createWatch(film);
}
