// The film engine: Lenis smooth scroll → one global progress (0..1) → each scene's
// local progress. Scenes never read scroll themselves; they only receive p.

import Lenis from 'lenis';
import { gsap } from 'gsap';
import { clamp } from './utils.js';
import { asset } from './assets.js';
import * as props from './props.js';
import * as utils from './utils.js';

/**
 * @param {object} cfg
 *   scenes:   [{ module, range:[start,end], pad:[before,after] }]  (fractions of total scroll)
 *   lengthVh: total scroll length in viewport heights
 */
export function createFilm({ scenes, lengthVh = 12 }) {
  const root = document.querySelector('[data-scenes]');
  const scroller = document.querySelector('[data-scroller]');
  const crumb = document.querySelector('[data-crumb]');
  scroller.style.height = `${lengthVh * 100}vh`;

  const params = new URLSearchParams(location.search);
  const debug = params.has('debug');
  const hud = debug ? Object.assign(document.createElement('div'), { className: 'debug' }) : null;
  if (hud) document.body.appendChild(hud);

  const entries = scenes.map(({ module: mod, range, pad = [0, 0] }, i) => {
    const node = document.createElement('section');
    node.className = `scene scene--${mod.id}`;
    node.dataset.scene = mod.id;
    node.style.zIndex = 10 + i;
    root.appendChild(node);
    const tl = gsap.timeline({ paused: true });
    const ctx = {
      id: mod.id,
      root: node,           // the scene's own layer: put ALL your DOM in here
      asset,                // asset('d-machine/gear-big') → { src, w, h, aspect }
      prop: (id, o) => props.prop(node, id, o),
      place: props.place,
      U: props.U,
      utils,
      tl,                   // optional paused GSAP timeline (duration you choose; scrubbed 0..1)
      gsap,
      isMobile: () => innerWidth < 768,
    };
    mod.mount?.(ctx);
    mod.timeline?.(tl, ctx);
    return { mod, node, ctx, tl, range, pad, active: false, last: -1 };
  });

  const lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
  let g = 0;

  function frame(time) {
    lenis.raf(time * 1000);
    const max = document.documentElement.scrollHeight - innerHeight;
    g = max > 0 ? clamp(lenis.scroll / max) : 0;

    let current = null;
    for (const e of entries) {
      const [a, b] = e.range;
      const raw = (g - a) / (b - a);         // may be <0 or >1 inside the pads
      const p = clamp(raw);
      const on = g >= a - e.pad[0] && g <= b + e.pad[1];
      if (on !== e.active) {
        e.active = on;
        e.node.classList.toggle('is-active', on);
        e.mod[on ? 'enter' : 'leave']?.(e.ctx);
      }
      if (on && raw !== e.last) {
        e.last = raw;
        e.node.style.setProperty('--p', p.toFixed(4));
        if (e.tl.duration() > 0) e.tl.progress(p);
        e.mod.update?.(p, e.ctx, raw);
      }
      if (g >= a && (g < b || b >= 1)) current = e;
    }
    if (crumb) crumb.textContent = current?.mod.crumb || '';
    if (hud) hud.textContent = `g ${g.toFixed(3)} · ${current ? `${current.mod.id} p ${clamp((g - current.range[0]) / (current.range[1] - current.range[0])).toFixed(3)}` : '—'}`;
  }

  gsap.ticker.add(frame);
  gsap.ticker.lagSmoothing(0);

  // per-frame hooks that need real time (blinking cursors, idle twinkles)
  for (const e of entries) if (e.mod.tick) gsap.ticker.add((t) => e.active && e.mod.tick(t, e.ctx));

  // ?p=0.42 jumps straight to that global progress (for screenshots and reviews)
  const jump = (v) => {
    lenis.resize();
    const max = document.documentElement.scrollHeight - innerHeight;
    lenis.scrollTo(clamp(v) * max, { immediate: true, force: true });
  };
  if (params.has('p')) {
    const v = parseFloat(params.get('p'));
    requestAnimationFrame(() => jump(v));
    addEventListener('load', () => jump(v), { once: true });
  }

  // index pill → simple jump menu across scenes (phase 3 will design it properly)
  window.__film = { lenis, jump, get progress() { return g; }, scenes: entries.map((e) => ({ id: e.mod.id, range: e.range })) };
  return window.__film;
}
