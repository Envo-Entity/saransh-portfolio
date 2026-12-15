// Intro (global 0–0.065, lead-owned): the promise. Fully on screen at load (p 0): the title,
// and the five keepsakes standing on the year timeline, one at each year: a preview of the
// page. A scroll icon says what to do. The first scroll puts the keepsakes away one by one ("now" first) and lifts the words.
import './0-intro.css';
import { el } from '../shared.js';
import { keepsakes } from '../keepsakes.js';

export default {
  id: 'intro',
  crumb: '## skills',

  mount(ctx) {
    const box = el('div', 'in-box');
    box.innerHTML = `
      <p class="in-kicker mono"><b>##</b> skills</p>
      <h1 class="in-title"><span>Twelve years.</span> <em>Several acquired skills.</em></h1>
      <p class="in-line">Five things I’m good at, and when I picked them up.</p>
      <p class="in-hint" aria-hidden="true"><span class="in-mouse"><i></i></span><span class="in-arrow"><i></i><i></i></span></p>`;
    // the keepsakes stand on the timeline's year marks (same box as timeline.css .tl)
    const row = el('div', 'in-ks');
    const ks = keepsakes();
    ks.forEach((k, i) => { k.style.left = `${(i / (ks.length - 1)) * 100}%`; row.appendChild(k); });
    ctx.root.append(row, box);
    ctx.s = { parts: [...box.children], ks };
  },

  update(p, ctx) {
    const { seg, easeInOut, clamp, steppedSpring } = ctx.utils;
    const s = ctx.s;
    // words lift away line by line, the hint first; kicker and title go together
    const order = [1, 1, 2, 3];   // kicker, title, line, hint → how late each one leaves
    s.parts.forEach((l, i) => {
      // gone by p 0.84, so no ghost of the title sits behind the storytelling title
      const d = (3 - order[i]) * 0.06;
      const out = easeInOut(seg(p, 0.3 + d, 0.72 + d));
      l.style.opacity = String(clamp(1 - out));
      l.style.transform = `translate3d(0, calc(var(--u) * ${(-out * 5).toFixed(3)}), 0)`;
    });
    // keepsakes: a little hop, then shrink away into the floor, "now" first
    s.ks.forEach((k, i) => {
      const j = s.ks.length - 1 - i;
      const t = seg(p, 0.08 + j * 0.09, 0.3 + j * 0.09);
      const hop = Math.sin(Math.min(1, t * 2.2) * Math.PI) * 1.6;
      const shrink = steppedSpring(seg(t, 0.35, 1), 8);
      k.style.opacity = String(clamp(1 - seg(t, 0.75, 1)));
      k.style.transform = `translate3d(0, calc(var(--u) * ${(-hop).toFixed(3)}), 0) scale(${(1 - 0.85 * shrink).toFixed(3)})`;
    });
  },
};
