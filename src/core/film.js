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

  // Stable viewport height. On phones the address bar slides in when you scroll UP,
  // which changes innerHeight and fires resize mid-scroll; reading innerHeight then made
  // progress and layouts jump ("glitchy when scrolling back up"). 100lvh never changes
  // with the toolbar, so measure that instead, and only tell scenes about real resizes.
  const probe = document.createElement('div');
  probe.style.cssText = 'position:absolute;left:-9999px;top:0;width:1px;height:100vh;height:100lvh;visibility:hidden;pointer-events:none';
  document.body.appendChild(probe);
  let viewH = probe.offsetHeight || innerHeight;
  let viewW = innerWidth;
  addEventListener('resize', () => {
    const h = probe.offsetHeight || innerHeight;
    if (innerWidth === viewW && Math.abs(h - viewH) < 1) return;   // toolbar show/hide: ignore
    viewW = innerWidth; viewH = h;
    dispatchEvent(new Event('film:resize'));
  });
  const maxScroll = () => Math.max(1, document.documentElement.scrollHeight - viewH);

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
      viewH: () => viewH,   // stable viewport height (ignores the mobile toolbar); listen for 'film:resize'
    };
    mod.mount?.(ctx);
    mod.timeline?.(tl, ctx);
    return { mod, node, ctx, tl, range, pad, active: false, last: -1 };
  });
  // Where each scene takes over the nav crumb. When a scene's range overlaps the one before
  // it (a handoff), the crumb switches halfway through the overlap rather than at its start,
  // when the incoming scene is actually on screen. Full-length layers (the skills ball) are
  // ignored as "the one before".
  entries.forEach((e, i) => {
    e.cs = e.range[0];
    for (let j = i - 1; j >= 0; j--) {
      const [pa, pb] = entries[j].range;
      if (pa <= 0 && pb >= 1) continue;
      if (pb > e.range[0]) e.cs = (e.range[0] + pb) / 2;
      break;
    }
  });

  const lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
  let g = 0;
  let textMode = false;   // plain-text version showing instead of the film (see setText)

  function frame(time) {
    lenis.raf(time * 1000);
    if (textMode) return;   // Lenis still smooths the article's scroll; the film holds its place
    g = clamp(lenis.scroll / maxScroll());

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
      if (g >= e.cs && (g < b || b >= 1)) current = e;
    }
    const next = current?.mod.crumb || '';
    if (crumb && crumb.textContent !== next) crumb.textContent = next;
    if (hud) hud.textContent = `g ${g.toFixed(3)} · ${current ? `${current.mod.id} p ${clamp((g - current.range[0]) / (current.range[1] - current.range[0])).toFixed(3)}` : '—'}`;
  }

  gsap.ticker.add(frame);
  gsap.ticker.lagSmoothing(0);

  // per-frame hooks that need real time (blinking cursors, idle twinkles)
  for (const e of entries) if (e.mod.tick) gsap.ticker.add((t) => e.active && e.mod.tick(t, e.ctx));

  // ?p=0.42 jumps straight to that global progress (for screenshots and reviews)
  const jump = (v) => {
    lenis.resize();
    lenis.scrollTo(clamp(v) * maxScroll(), { immediate: true, force: true });
  };
  if (params.has('p')) {
    const v = parseFloat(params.get('p'));
    requestAnimationFrame(() => jump(v));
    addEventListener('load', () => jump(v), { once: true });
  }

  // Swap between the film and the plain-text article (#read). The page height changes
  // both ways, so Lenis must re-measure before scrolling. Going back to the film returns
  // to the moment the visitor left (g is frozen while textMode is on).
  function setText(on) {
    if (on === textMode) return;
    textMode = on;
    document.documentElement.classList.toggle('no-film', on);
    if (on) {
      lenis.resize();
      lenis.scrollTo(0, { immediate: true, force: true });
    } else {
      jump(g);
    }
  }

  // index pill → simple jump menu across scenes (phase 3 will design it properly)
  window.__film = { lenis, jump, maxScroll, setText, get text() { return textMode; }, get viewH() { return viewH; }, get progress() { return g; }, scenes: entries.map((e) => ({ id: e.mod.id, range: e.range })) };
  return window.__film;
}
