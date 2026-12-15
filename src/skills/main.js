// The skills page: twelve years, several acquired skills. The same film engine as the home page;
// five skill scenes that play themselves as you scroll. Nothing to click.
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/600.css';
import '../styles/base.css';

import { loadManifest } from '../core/assets.js';
import { createFilm } from '../core/film.js';
import { createNav } from '../core/nav.js';
import { SCENES, LENGTH_VH } from './scenes/index.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  && !new URLSearchParams(location.search).has('film');

if (reduced) {
  document.documentElement.classList.add('no-film');
  createNav();
} else {
  await loadManifest();
  const film = createFilm({ scenes: SCENES, lengthVh: LENGTH_VH });
  createNav(film);
}
