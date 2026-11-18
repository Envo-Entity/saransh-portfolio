// "Props": positioned cut-out images with optional code-drawn shadows.
// All sizes/positions are in stage units (u). 1u = var(--u). See tokens.css.

import { asset } from './assets.js';
import { el } from './utils.js';

const U = (n) => `calc(var(--u) * ${n})`;

/**
 * Create a prop inside `parent`.
 *
 * opts:
 *   x        left edge in u, OR use cx for the centre in u (0..100 across the frame)
 *   cx       horizontal centre in u
 *   bottom   distance from the viewport bottom in u, OR
 *   floor    true = stand on the horizon line (wall/floor seam) + `lift` u
 *   y        top in u (alternative to bottom/floor)
 *   w        width in u (height follows the image aspect) — or h for height in u
 *   shadow   false | 'wall' | 'floor' | 'both'   (default false)
 *   shadowOpts { dx, dy, blur, opacity }  (u for dx/dy, px for blur)
 *   cls      extra class on the wrapper
 *   z        z-index
 *
 * Returns { wrap, img, shadows[] }. Animate `wrap` (transform/opacity) to move the
 * whole prop, shadow included. Animate `img` for squash/rotate that the shadow
 * should not copy.
 */
export function prop(parent, id, opts = {}) {
  const a = asset(id);
  const wrap = el('div', `prop ${opts.cls || ''}`.trim());
  wrap.style.position = 'absolute';
  if (opts.z != null) wrap.style.zIndex = opts.z;

  // size
  if (opts.w != null) { wrap.style.width = U(opts.w); wrap.style.aspectRatio = `${a.w} / ${a.h}`; }
  else if (opts.h != null) { wrap.style.height = U(opts.h); wrap.style.aspectRatio = `${a.w} / ${a.h}`; }

  // horizontal position: the frame is centred in the viewport
  const frameLeft = 'calc((100vw - var(--frame-w)) / 2)';
  if (opts.cx != null) {
    wrap.style.left = `calc(${frameLeft} + ${U(opts.cx)})`;
    wrap.style.translate = '-50% 0';
  } else {
    wrap.style.left = `calc(${frameLeft} + ${U(opts.x ?? 0)})`;
  }

  // vertical position
  if (opts.floor) wrap.style.bottom = `calc(100vh - var(--horizon) - ${U(opts.lift ?? 0)})`;
  else if (opts.bottom != null) wrap.style.bottom = U(opts.bottom);
  else if (opts.y != null) wrap.style.top = U(opts.y);

  const shadows = [];
  const kinds = opts.shadow === 'both' ? ['wall', 'floor'] : opts.shadow ? [opts.shadow] : [];
  for (const k of kinds) {
    const s = document.createElement('img');
    s.src = a.src; s.alt = ''; s.className = `cut-shadow cut-shadow--${k}`;
    s.style.inset = '0'; s.style.width = '100%'; s.style.height = '100%';
    const o = opts.shadowOpts || {};
    if (k === 'wall') {
      s.style.transform = `translate(${U(o.dx ?? 2.2)}, ${U(o.dy ?? -0.6)})`;
      s.style.setProperty('--so', o.opacity ?? 0.22);
      s.style.setProperty('--sb', `${o.blur ?? 16}px`);
    } else {
      // flattened, skewed contact shadow on the floor
      // flatten first (rightmost), then skew: keeps tall props from casting a long streak
      s.style.transformOrigin = '50% 100%';
      s.style.transform = `translate(${U(o.dx ?? 3)}, 0) skewX(-48deg) scaleY(${o.flat ?? 0.12})`;
      s.style.setProperty('--so', o.opacity ?? 0.35);
      s.style.setProperty('--sb', `${o.blur ?? 10}px`);
    }
    wrap.appendChild(s);
    shadows.push(s);
  }

  const img = document.createElement('img');
  img.src = a.src; img.alt = ''; img.className = 'cut';
  img.decoding = 'async';
  img.style.inset = '0'; img.style.width = '100%'; img.style.height = '100%';
  if (a.w) { img.width = a.w; img.height = a.h; }
  wrap.appendChild(img);

  parent.appendChild(wrap);
  return { wrap, img, shadows };
}

/** Absolutely place any element in stage units. Same position options as prop(). */
export function place(node, opts = {}) {
  const frameLeft = 'calc((100vw - var(--frame-w)) / 2)';
  node.style.position = 'absolute';
  if (opts.cx != null) { node.style.left = `calc(${frameLeft} + ${U(opts.cx)})`; node.style.translate = '-50% 0'; }
  else if (opts.x != null) node.style.left = `calc(${frameLeft} + ${U(opts.x)})`;
  if (opts.y != null) node.style.top = U(opts.y);
  if (opts.bottom != null) node.style.bottom = U(opts.bottom);
  if (opts.floor) node.style.bottom = `calc(100vh - var(--horizon) - ${U(opts.lift ?? 0)})`;
  if (opts.w != null) node.style.width = U(opts.w);
  if (opts.z != null) node.style.zIndex = opts.z;
  return node;
}

export { U };
