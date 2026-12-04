// Shared chrome for every skills station, so the six read as one set:
//   - the text block (kicker, headline, aside, proof line, try-it hint) and its timing
//   - the "live" window: the toy takes input only while the station holds the stage,
//     and the station is inert (no focus, no clicks) the rest of the time
//   - layout helpers: where the text sits and where the toy has room
// A station owns its toy. It must not restyle .st-* classes; it can add its own.
//
// Local progress p (0..1) for every station:
//   0.00–0.20  enter: props pop in, the text steps in line by line
//   0.20–0.80  hold: the toy is live (HOLD)
//   0.80–1.00  exit: everything clears the stage
import { clamp, seg, spring, easeInOut, el } from '../core/utils.js';

export const HOLD = [0.2, 0.8];
export const isLive = (p) => p > HOLD[0] && p < HOLD[1];

/**
 * Build the station's text block inside ctx.root.
 * @param side  'left' | 'right': which side of the wall the text sits on (desktop).
 *              The toy gets the other side. On phones the text is always on top.
 * Copy: title may contain <br> and <em> (orange); everything else is plain text.
 * Returns { box, update(p), done(), setHint(text) }.
 */
export function createText(ctx, { n, kicker, title, aside, proof, hint, side = 'left' }) {
  const box = el('div', `st-text st-text--${side}`);
  const k = el('p', 'st-kicker mono');
  k.append(Object.assign(document.createElement('span'), { textContent: `## ${n}` }), ` ${kicker}`);
  const h = el('h2', 'st-title', title);
  const a = el('p', 'st-aside'); a.textContent = aside;
  const pr = el('p', 'st-proof mono'); pr.textContent = proof ? `> ${proof}` : '';
  const hi = el('p', 'st-hint mono');
  hi.setAttribute('aria-hidden', 'true');
  const hiTxt = el('span'); hiTxt.textContent = hint ? `> ${hint}` : '';
  hi.append(hiTxt, el('i', 'st-hint__cur'));
  box.append(k, h, a, pr, hi);
  ctx.root.appendChild(box);
  ctx.root.classList.add('st', `st--text-${side}`);

  const lines = [k, h, a, pr];
  let used = false;
  let last = -1;
  const api = {
    box,
    /** Call from the station's update(p). Also toggles is-live / inert on the station. */
    update(p) {
      const live = isLive(p);
      ctx.root.classList.toggle('is-live', live);
      if (ctx.root.inert === live) ctx.root.inert = !live;
      if (p === last) return;
      last = p;
      const out = easeInOut(seg(p, 0.82, 0.96));
      lines.forEach((l, i) => {
        const t = spring(seg(p, 0.02 + i * 0.035, 0.12 + i * 0.035));
        const y = (1 - t) * 1.4 - out * 1.8;   // in u
        l.style.opacity = String(clamp(t * 1.4) * (1 - out));
        l.style.transform = `translate3d(0, calc(var(--u) * ${y.toFixed(3)}), 0)`;
      });
      const hv = used ? 0 : seg(p, 0.2, 0.26) * (1 - seg(p, 0.74, 0.8));
      hi.style.opacity = String(hv);
    },
    /** Call on the visitor's first real interaction: the hint goes away for good. */
    done() { used = true; hi.style.opacity = '0'; },
    setHint(text) { hiTxt.textContent = `> ${text}`; },
  };
  return api;
}

/**
 * The toy's box in px, from the viewport only (call on mount and on 'film:resize').
 * Desktop: the half of the frame opposite the text, from below the nav to the floor.
 * Phone: the lower part of the screen, below the text.
 * Returns { x, y, w, h, cx, floorY, u, mobile, vw, vh } where floorY is the horizon line.
 */
export function toyBox(ctx, side = 'left') {
  const vw = innerWidth;
  const vh = ctx.viewH ? ctx.viewH() : innerHeight;
  const u = Math.min(vw / 100, vh * 0.016);
  const mobile = ctx.isMobile();
  const fl = (vw - 100 * u) / 2;
  const floorY = 0.78 * vh;
  if (mobile) {
    const y = vh * 0.43;
    return { x: 16, y, w: vw - 32, h: vh * 0.95 - y, cx: vw / 2, floorY, u, mobile, vw, vh };
  }
  const x = side === 'left' ? fl + 50 * u : fl + 4 * u;
  const w = 46 * u;
  const y = Math.max(80, 7 * u);
  return { x, y, w, h: vh * 0.95 - y, cx: x + w / 2, floorY, u, mobile, vw, vh };
}

export { el };
