// Shared pieces for every skill scene, so the five read as one set:
//   - the words (kicker "01 2014 · indore", title, one line, a proof line) and their timing
//   - stage(): viewport facts in px for layouts (call on mount and on 'film:resize')
//   - showBox(): where the scene's picture has room, opposite the words
// Nothing on this page takes input: no buttons, no hovers, no drag. The scroll plays it.
//
// Local progress p (0..1) for every skill scene:
//   0.00–0.15  enter: the words step in, the picture starts building
//   0.15–0.85  the show: something is always moving; it scrubs both ways
//   0.85–1.00  exit: everything clears the stage, which ends empty
import './shared.css';
import { clamp, seg, spring, easeInOut, el } from '../core/utils.js';

/**
 * The scene's words, inside ctx.root.
 * @param side 'left' | 'right': which side of the wall the words sit on (desktop).
 *             The picture gets the other side. On phones the words are always on top.
 * title may contain <em> (orange) and <br>. line and proof are plain text.
 * Returns { box, update(p) }. Call update(p) from the scene's update.
 */
export function skillText(ctx, { n, when, where, title, line, proof, side = 'left' }) {
  const box = el('div', `sk-text sk-text--${side}`);
  const k = el('p', 'sk-kicker mono');
  k.append(Object.assign(document.createElement('b'), { textContent: n }), ` ${when} · ${where}`);
  const h = el('h2', 'sk-title', `${title}<i>.</i>`);
  const l = el('p', 'sk-line'); l.textContent = line;
  const pr = el('p', 'sk-proof mono');
  pr.append(Object.assign(document.createElement('b'), { textContent: '>' }), ` ${proof}`);
  box.append(k, h, l, pr);
  ctx.root.appendChild(box);
  ctx.root.classList.add('sk', `sk--text-${side}`);

  const lines = [k, h, l, pr];
  let last = -1;
  return {
    box,
    update(p) {
      if (p === last) return;
      last = p;
      lines.forEach((ln, i) => {
        const t = spring(seg(p, 0.02 + i * 0.03, 0.12 + i * 0.03));
        const out = easeInOut(seg(p, 0.85 + i * 0.012, 0.95 + i * 0.012));
        const y = (1 - t) * 1.4 - out * 1.8;   // in u
        ln.style.opacity = String(clamp(t * 1.4) * (1 - out));
        ln.style.transform = `translate3d(0, calc(var(--u) * ${y.toFixed(3)}), 0)`;
      });
    },
  };
}

/** Viewport facts in px: { vw, vh, u, fl (frame left), horizon, mobile }. */
export function stage(ctx) {
  const vw = innerWidth;
  const vh = ctx.viewH ? ctx.viewH() : innerHeight;
  const u = Math.min(vw / 100, vh * 0.016);
  return { vw, vh, u, fl: (vw - 100 * u) / 2, horizon: 0.78 * vh, mobile: ctx.isMobile() };
}

/**
 * The picture's box in px, opposite the words. The bottom strip (the year timeline) is
 * never part of it: desktop keeps the bottom 12% of the screen clear, phones the bottom 10%.
 * Returns { x, y, w, h, cx, cy, horizon, u, mobile, vw, vh, fl }.
 */
export function showBox(ctx, side = 'left') {
  const s = stage(ctx);
  if (s.mobile) {
    const y = s.vh * 0.42;
    const h = s.vh * 0.9 - y;
    return { ...s, x: 16, y, w: s.vw - 32, h, cx: s.vw / 2, cy: y + h / 2 };
  }
  const x = side === 'left' ? s.fl + 50 * s.u : s.fl + 4 * s.u;
  const w = 46 * s.u;
  const y = Math.max(80, 7 * s.u);
  const h = s.vh * 0.88 - y;
  return { ...s, x, y, w, h, cx: x + w / 2, cy: y + h / 2 };
}

export { el };
