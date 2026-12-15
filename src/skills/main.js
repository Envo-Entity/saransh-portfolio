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
import { createMenu } from '../core/menu.js';
import { createWatch } from '../core/watch.js';
import { SCENES, LENGTH_VH, ENTRIES } from './scenes/index.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  && !new URLSearchParams(location.search).has('film');
const HEAD = '$ ./skills.sh';

if (reduced) {
  document.documentElement.classList.add('no-film');
  document.querySelector('[data-watch-btn]')?.remove();
  createMenu(null, { head: HEAD });
} else {
  await loadManifest();
  const film = createFilm({ scenes: SCENES, lengthVh: LENGTH_VH });
  createMenu(film, { entries: ENTRIES, head: HEAD });
  createWatch(film, { secPerScreen: 1.3 });   // the whole page in ~14 s
}
