// The year timeline (lead-owned): a ruler along the bottom of the floor with a mark under
// each skill (2014 · 2019 · 2024 · 2026 · now). It's there from the first frame, the
// basketball (the site's recurring dot) waiting at its start; then the ball rolls from year to
// year, resting under the skill on screen, and the mark it lands on pops. Full length [0, 1];
// scenes keep the bottom strip of the screen clear for it.
import './timeline.css';
import { easeInOut, el } from '../../core/utils.js';

const YEARS = ['2014', '2019', '2024', '2026', 'now'];

const mod = {
  id: 'timeline',
  crumb: '',
  stops: [],          // set by scenes/index.js: [{ id, label, range }] one per skill

  mount(ctx) {
    const wrap = el('div', 'tl');
    wrap.appendChild(el('div', 'tl-rail'));
    const marks = YEARS.map((y, i) => {
      const m = el('div', 'tl-mark', `<i></i><b class="mono">${y}</b><span class="mono">${mod.stops[i]?.label || ''}</span>`);
      m.style.left = `${(i / (YEARS.length - 1)) * 100}%`;
      wrap.appendChild(m);
      return m;
    });
    const ball = el('div', 'tl-ball', '<div class="tl-ball__shadow"></div><div class="tl-ball__spin"></div>');
    wrap.appendChild(ball);
    ctx.root.appendChild(wrap);

    // ball keyframes [g, x in rail fractions]: waiting before 2014, then resting under each
    // skill from its local 0.15 to 0.85 and rolling on during the handoffs
    const keys = [[0, -0.06]];   // (clear of the 2014 keepsake in the intro)
    mod.stops.forEach((s, i) => {
      const [a, b] = s.range;
      const x = i / (YEARS.length - 1);
      keys.push([a + (b - a) * 0.15, x], [a + (b - a) * 0.85, x]);
    });
    ctx.s = { rail: wrap.firstChild, marks, ball, spin: ball.lastElementChild, keys, w: 1, r: 12, on: -2 };
    const measure = () => { ctx.s.w = ctx.s.rail.offsetWidth || 1; ctx.s.r = ball.offsetWidth / 2 || 12; ctx.s.last = null; };
    measure();
    addEventListener('film:resize', () => { measure(); mod.update(ctx.s.g ?? 0, ctx); });
  },

  update(g, ctx) {
    const s = ctx.s;
    s.g = g;
    if (g === s.last) return;
    s.last = g;

    const k = s.keys;
    let x = k[0][1];
    if (g >= k[k.length - 1][0]) x = k[k.length - 1][1];
    else for (let i = 0; i < k.length - 1; i++) {
      if (g >= k[i][0] && g < k[i + 1][0]) {
        x = k[i][1] + (k[i + 1][1] - k[i][1]) * easeInOut((g - k[i][0]) / (k[i + 1][0] - k[i][0]));
        break;
      }
    }
    const px = x * s.w;
    s.ball.style.transform = `translate3d(${px.toFixed(2)}px,0,0)`;
    s.spin.style.transform = `rotate(${(px / s.r * 57.2958).toFixed(2)}deg)`;

    // the mark the ball is sitting on lights up (a small pop, see timeline.css)
    const on = s.marks.findIndex((_, i) => Math.abs(x - i / (s.marks.length - 1)) < 0.02);
    if (on !== s.on) {
      s.marks.forEach((m, i) => m.classList.toggle('is-on', i === on));
      s.on = on;
    }
  },
};

export default mod;
