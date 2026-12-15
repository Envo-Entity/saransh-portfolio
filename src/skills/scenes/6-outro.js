// Outro (global 0.885–1, lead-owned): the five keepsakes back together on one shelf, each
// standing straight above its year on the timeline. It builds from the first frame of its
// range (while taste is still leaving) and is settled well before the end. The two links are
// the only things on the page you can click, and nothing needs them.
import './6-outro.css';
import { el } from '../shared.js';
import { keepsakes } from '../keepsakes.js';

export default {
  id: 'outro',
  crumb: '## next',

  mount(ctx) {
    const box = el('div', 'ou-box');
    box.innerHTML = `
      <p class="ou-kicker mono"><b>##</b> 2014 → now</p>
      <h2 class="ou-title">Still adding to the shelf<i>.</i></h2>
      <p class="ou-line">The long version is on paper.</p>
      <p class="ou-actions">
        <a class="ou-btn ou-btn--go sk-link" href="/cv/">read the cv →</a>
        <a class="ou-btn sk-link" href="/">watch the film</a>
      </p>`;
    const board = el('img', 'ou-board');
    board.src = ctx.asset('g-curious/shelf').src; board.alt = '';
    const row = el('div', 'ou-row');
    const ks = keepsakes();
    ks.forEach((k, i) => { k.style.left = `${(i / (ks.length - 1)) * 100}%`; row.appendChild(k); });
    ctx.root.append(board, row, box);
    ctx.s = { lines: [...box.children], links: [...box.querySelectorAll('a')], board, ks, live: null };
  },

  update(p, ctx) {
    const { seg, spring, steppedSpring, clamp } = ctx.utils;
    const s = ctx.s;
    // the shelf leads; the words wait until taste's words have left (local ~0.08)
    s.lines.forEach((l, i) => {
      const t = spring(seg(p, 0.08 + i * 0.04, 0.2 + i * 0.04));
      l.style.opacity = String(clamp(t * 1.4));
      l.style.transform = `translate3d(0, calc(var(--u) * ${((1 - t) * 1.6).toFixed(3)}), 0)`;
    });
    // the shelf slides up into place, then the keepsakes drop onto it one at a time, 2014 first
    const sh = spring(seg(p, 0, 0.14));
    s.board.style.opacity = String(clamp(sh * 2));
    s.board.style.transform = `translate3d(0, calc(var(--u) * ${((1 - sh) * 3).toFixed(3)}), 0)`;
    s.ks.forEach((k, i) => {
      const t = steppedSpring(seg(p, 0.06 + i * 0.05, 0.2 + i * 0.05), 8);
      k.style.opacity = String(clamp(t * 3));
      k.style.transform = `translate3d(0, calc(var(--u) * ${((1 - t) * -6).toFixed(3)}), 0) scale(${(0.6 + 0.4 * t).toFixed(3)})`;
    });
    const live = p > 0.3;
    if (live !== s.live) {
      s.live = live;
      // the stage is aria-hidden (the #read article is the accessible copy, links included),
      // so these stay out of the Tab order and are only a shortcut for the mouse
      s.links.forEach((a) => { a.tabIndex = -1; a.style.visibility = live ? '' : 'hidden'; });
    }
  },
};
