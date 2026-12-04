// The basketball (the site's recurring dot) rolls along the floor from station to station
// and rests under each station's text column while its toy is live. Spans the whole
// workshop (range 0–1) as the top layer; it never takes input.
// Lead-owned. Rest spots must match the `side` each station passes to createText.
import './ball.css';
import { SCENES } from './index.js';

// rest spot per scene id, in stage u across the frame (desktop)
const SPOT = { intro: 37, sell: 10, signal: 90, ship: 10, tune: 90, listen: 10, taste: 90, outro: 50 };
// phone: fraction of the viewport width
const SPOT_M = { intro: 0.62, sell: 0.07, signal: 0.93, ship: 0.07, tune: 0.93, listen: 0.07, taste: 0.93, outro: 0.5 };

export default {
  id: 'ball',
  crumb: '',

  mount(ctx) {
    const { el } = ctx.utils;
    const s = (ctx.s = { p: 0 });
    ctx.root.style.zIndex = 30;   // above every station (they're 10 + their index)
    s.wrap = el('div', 'bl');
    s.shadow = el('i', 'bl-shadow');
    s.ball = el('i', 'bl-ball');
    s.wrap.append(s.shadow, s.ball);
    ctx.root.appendChild(s.wrap);
    // keyframes in global progress: rest through each scene's hold, roll in between
    s.keys = [];
    for (const { module: m, range: [a, b] } of SCENES) {
      if (!(m.id in SPOT)) continue;
      const L = b - a;
      const rest = m.id === 'intro' ? [0, a + 0.45 * L] : m.id === 'outro' ? [a + 0.45 * L, 1] : [a + 0.2 * L, a + 0.8 * L];
      s.keys.push({ id: m.id, from: rest[0], to: rest[1] });
    }
    const relayout = () => { layout(ctx); this.update(s.p, ctx); };
    relayout();
    addEventListener('film:resize', relayout);
  },

  update(p, ctx) {
    const s = ctx.s;
    s.p = p;
    const G = s.G;
    if (!G) return;
    const { easeInOut, seg } = ctx.utils;
    const K = s.keys;
    let x = G.x[K[0].id];
    let hop = 0;
    for (let i = 0; i < K.length; i++) {
      const k = K[i];
      if (p <= k.to) {
        if (p >= k.from || i === 0) { x = G.x[k.id]; break; }
        const prev = K[i - 1];
        const t = seg(p, prev.to, k.from);
        x = G.x[prev.id] + (G.x[k.id] - G.x[prev.id]) * easeInOut(t);
        // a small bounce as it sets off, a smaller one as it lands
        if (t < 0.16) hop = Math.sin((t / 0.16) * Math.PI);
        else if (t > 0.88) hop = 0.5 * Math.sin(((t - 0.88) / 0.12) * Math.PI);
        break;
      }
      x = G.x[k.id];
    }
    const y = -hop * G.d * 0.55;
    const roll = (x / (Math.PI * G.d)) * 360;
    s.wrap.style.transform = `translate3d(${(x - G.d / 2).toFixed(1)}px, 0, 0)`;
    s.ball.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0) rotate(${roll.toFixed(1)}deg)`;
    s.shadow.style.transform = `scale(${(1 - hop * 0.35).toFixed(3)})`;
    s.shadow.style.opacity = (0.55 - hop * 0.25).toFixed(3);
  },
};

function layout(ctx) {
  const s = ctx.s;
  const vw = innerWidth, vh = ctx.viewH ? ctx.viewH() : innerHeight;
  const mobile = ctx.isMobile();
  const u = Math.min(vw / 100, vh * 0.016);
  const fl = (vw - 100 * u) / 2;
  const d = mobile ? 26 : 3.4 * u;
  const contact = mobile ? vh - 14 : 0.78 * vh + 6 * u;
  const x = {};
  for (const id in SPOT) x[id] = mobile ? Math.min(vw - d, Math.max(d, SPOT_M[id] * vw)) : fl + SPOT[id] * u;
  Object.assign(s.wrap.style, { top: `${contact - d}px`, width: `${d}px`, height: `${d}px` });
  s.G = { d, x };
}
