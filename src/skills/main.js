// The skills workshop: the same film engine as the home page, with one interactive
// station per skill. Scroll moves between stations; each station's toy is live while it
// holds the stage.
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/600.css';
import '../styles/base.css';
import './station.css';

import { loadManifest } from '../core/assets.js';
import { createFilm } from '../core/film.js';
import { createMenu } from '../core/menu.js';
import { createWatch } from '../core/watch.js';
import { createSoundToggle } from '../core/sound.js';
import { SCENES, LENGTH_VH, ENTRIES } from './scenes/index.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  && !new URLSearchParams(location.search).has('film');

if (reduced) {
  document.documentElement.classList.add('no-film');
  document.querySelector('[data-watch-btn]')?.remove();
  createMenu(null, { head: '$ ./skills.sh --try' });
} else {
  await loadManifest();
  const film = createFilm({ scenes: SCENES, lengthVh: LENGTH_VH });
  createMenu(film, { entries: ENTRIES, head: '$ ./skills.sh --try' });
  createWatch(film);
  createSoundToggle();
  // The stations are the accessible version here, so the plain-text copy stays out of
  // the Tab order (and out of reach) until the visitor switches to text mode.
  const read = document.getElementById('read');
  const html = document.documentElement;
  const sync = () => { if (read) read.inert = !html.classList.contains('no-film'); };
  sync();
  new MutationObserver(sync).observe(html, { attributes: true, attributeFilter: ['class'] });
}
