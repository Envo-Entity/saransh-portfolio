// Outro (global 0.886–1.000): the way out. Rather read it? → the CV; or back to the film.
// Lead-owned. The basketball rolls in and settles on the floor below (see ball.js).
import './7-outro.css';

export default {
  id: 'outro',
  crumb: '## next',

  mount(ctx) {
    const { el } = ctx.utils;
    const box = el('div', 'ou-box');
    box.innerHTML = `
      <p class="ou-kicker mono"><span>## 07</span> next</p>
      <h2 class="ou-title">Rather read it?</h2>
      <p class="ou-aside">Here’s the boring version. It’s on paper.</p>
      <p class="ou-actions">
        <a class="st-btn st-btn--go interactive" href="/cv/">read the cv →</a>
        <a class="st-btn interactive" href="/">watch the film</a>
      </p>
      <p class="ou-line mono"><b>&gt;</b> next: whatever’s worth building.</p>`;
    ctx.root.appendChild(box);
    ctx.s = { box, lines: [...box.children], links: [...box.querySelectorAll('a')], live: null };
  },

  update(p, ctx) {
    const { seg, spring, clamp } = ctx.utils;
    const s = ctx.s;
    s.lines.forEach((l, i) => {
      // steps in from local 0, as taste's text drops below ~0.1 opacity (its local 0.93)
      const t = spring(seg(p, i * 0.04, 0.18 + i * 0.04));
      l.style.opacity = String(clamp(t * 1.4));
      l.style.transform = `translate3d(0, calc(var(--u) * ${((1 - t) * 1.6).toFixed(3)}), 0)`;
    });
    const live = p > 0.3;
    if (live !== s.live) {
      s.live = live;
      s.links.forEach((a) => { a.tabIndex = live ? 0 : -1; a.style.pointerEvents = live ? '' : 'none'; });
    }
  },
};
