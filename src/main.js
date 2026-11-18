import '@fontsource-variable/bricolage-grotesque';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import './styles/base.css';
import './styles/placeholder.css';

import { loadManifest } from './core/assets.js';
import { createFilm } from './core/film.js';
import { SCENES, LENGTH_VH } from './scenes/index.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  && !new URLSearchParams(location.search).has('film');

if (reduced) {
  document.documentElement.classList.add('no-film');
} else {
  await loadManifest();
  createFilm({ scenes: SCENES, lengthVh: LENGTH_VH });
}
