// Station 02 · finding the signal (global 0.190–0.346). Text on the right, toy on the left.
// Owner: signal station agent. Only this file and 2-signal.css.
// Contract: src/skills/scenes/README.md
//
// The toy, "find the signal": twenty paper lead cards drift on the wall (eighteen on short
// desktop screens, twelve on phones, eight on the shortest). Drag the orange horseshoe magnet
// over them: the five with a real buying signal (three of the eight) strain towards it, then
// leap to the pole tips and stick in a little ladder (each one's name showing); the noise only
// wobbles. With three or more stuck, "write the emails" glides the magnet over the envelope on
// the floor and drops the cards in,
// a slim letter rises out, opens up to full size and types an opener in a human voice, and
// "send from your own mailbox" folds the envelope into the film's paper plane
// (d-machine/plane-1 → plane-2), which flies off up and to the right; a fresh envelope pops
// back onto the floor. "sweep" (or Enter on the magnet) runs the magnet across the field for
// keyboard and phone visitors.
//
// p drives only the enter (props pop in) and the exit (everything clears the stage).
// The toy's state (who is stuck, where the magnet is, what was sent) lives in ctx.s and
// changes only on input; tick() runs the springs. Layout is px from toyBox(), computed on
// mount / film:resize / fonts ready, never in update or tick.
//
// Sound cues (silent until /audio/manifest.json lists them):
//   signal-lift     the magnet is pulled off the wall: a soft metal clunk
//   signal-hum      (loop) a low magnetic hum while the magnet moves; volume follows speed
//   signal-clack    a signal card snaps onto the pole tips: a crisp paper-on-metal clack
//   signal-stick    the magnet is let go and sticks back to the wall: a dull thunk
//   signal-slip     a card slides into the envelope: a short paper swish
//   signal-type     (loop) soft typewriter keys while the letter types itself
//   signal-fold     the envelope folds into a paper plane: two quick paper creases
//   signal-whoosh   the plane flies off: an airy whoosh that rises
//   signal-pop      a fresh envelope pops back onto the floor after the send: a soft paper pop
//   signal-shuffle  ↺ again: the cards fly back out of the envelope: a paper shuffle
import './2-signal.css';
import { createText, toyBox, isLive } from '../station.js';
import { sound } from '../../core/sound.js';

// The leads. Five carry a real buying signal.
// Companies are invented and obviously generic (the five with a signal are described, not
// named, so no real business is implied); so are the first names in the emails.
// Signal names stay within 14 characters so each fits one line of a card, even on a 375px
// phone: the caught stack shows each card's name row.
const LEADS = [
  { co: 'Acme Ltd.', line: 'has a website' },                                  // 0
  { co: 'Widget & Sons', line: 'is a company' },                               // 1
  { co: 'a Cork fintech', line: 'just raised a seed round', to: 'Maya', mail: 'Congrats on the seed round. Guessing the next job is turning it into pipeline. Worth ten minutes this week?' },
  { co: 'a bakery in Rathmines', line: 'nice logo' },                          // 3
  { co: 'a payroll app', line: 'hiring 3 SDRs', to: 'Tom', mail: "Saw you're hiring three SDRs. Want them to start on warm leads instead of a spreadsheet?" },
  { co: 'Big Chair Inc.', line: 'followed you once' },                         // 5
  { co: 'Teapot Labs', line: 'liked a post in 2019' },                         // 6
  { co: 'Moss & Pine', line: 'has an office plant' },                          // 7
  { co: 'Halfmoon Ltd', line: 'has a LinkedIn page' },                         // 8
  { co: 'Plain Toast Inc.', line: 'nice font' },                               // 9
  { co: 'Sunny Side Co.', line: 'uses email' },                                // 10
  { co: 'a Leith studio', line: 'opened a London office', to: 'Priya', mail: "Congrats on the London office. Who's filling the diary over there? Happy to help with the first few meetings." },
  { co: 'Blue Door Studio', line: 'exists' },                                  // 12
  { co: 'a Bath brewery', line: 'switched CRM last week', to: 'Sam', mail: "Saw you've just switched CRM. Brave week. Want the new one full of people who actually reply?" },
  { co: 'Cheerful Box', line: 'opened your email (a bot)' },                   // 14
  { co: 'Grey Owl Co.', line: '11–50 employees' },                             // 15
  { co: 'Tin Roof Ltd', line: '“in the tech space”' },                         // 16
  { co: 'a café in Dalston', line: 'on a list you bought' },                   // 17
  { co: 'a wee roastery', line: 'founder posting about outbound', to: 'Jo', mail: "Liked your post on outbound. Agree with most of it. Can I show you how we'd do the boring half?" },
  { co: 'Little Fern', line: 'downloaded a pdf' },                             // 19
];
// Where they sit, row by row (indices into LEADS; null = empty). The bottom of the last column
// is left free as the magnet's bay: after a sweep it parks there with its stack.
const GRIDS = {
  tall: { cols: 4, rows: 6, slots: [                                        // desktop: 20 leads
    0, 1, 2, 3,
    4, 5, 6, 7,
    8, 9, 10, 11,
    12, 13, 14, null,
    15, 17, 16, null,
    19, null, 18, null] },
  desk: { cols: 4, rows: 5, slots: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, null, 19, 17, 18, null] },   // short desktop: 18
  phone: { cols: 3, rows: 5, slots: [0, 2, 3, 4, 1, null, 13, 10, 11, 12, 14, null, 17, 18, null] },              // 12 leads
  short: { cols: 3, rows: 4, slots: [0, 2, 3, 4, 5, 11, 13, 14, null, 17, 18, null] },                           // short phones: 10
  // the shortest phones (375 × 667): eight leads, three of them signal (most leads are still
  // noise), each column stacked by the cards' real heights so none hides another's line. The
  // envelope moves right a little, so the left column can run on down past its top (to just above
  // ↺ again); the right column keeps its foot free as the bay.
  tiny: { cols: 3, rows: 3, stacked: true, slots: [
    0, 4, 11,
    3, 1, 18,
    5, 10, null] },
  // narrow desktop boxes (tablet portrait): three wider columns, so a card's line fits two rows
  narrow: { cols: 3, rows: 6, slots: [
    0, 2, 3,
    4, 5, 6,
    8, 1, 11,
    13, 10, 14,
    16, 18, null,
    19, 17, null] },
};

// magnet image (i-skills/magnet, 817 × 1101): legs centred at 12.9% / 86.9% of the width,
// silver from 75% of the height, tips at the bottom edge. It swings about the arch.
const MAG = { tipL: 0.129, tipR: 0.869, silver: 0.75, pivot: 0.28 };
// stuck stack: offsets in k (≈ desktop u) and degrees, per slot. Small angles, so the tilt
// never hides the name row of the card behind.
const SLOT_X = [0, 0.25, -0.2, 0.28, -0.22];
const SLOT_A = [-1.1, 1.3, -1.5, 1.1, 1.6];
// the envelope stands turned a touch clockwise (it levels the image's own tilt)
const ENV_ROT = 3.9;

const ein = (t) => t * t * t;
// Land on a surface: accelerating fall from D above, a small hop, settle. Returns [dy (≤ 0), squash].
function land(t, D, hop) {
  if (t <= 0) return [-D, 0];
  if (t < 0.45) { const f = t / 0.45; return [-D * (1 - f * f), 0]; }
  const tau = (t - 0.45) / 0.55;
  const y = -hop * Math.exp(-3 * tau) * Math.abs(Math.sin(2 * Math.PI * tau)) * (1 - tau);
  const sq = 0.08 * Math.exp(-5 * tau) * Math.sin(14 * tau) * (1 - tau);
  return [y, sq];
}
const set = (n, k, v) => {           // write a style only when it changed
  const c = n.__sg || (n.__sg = {});
  if (c[k] !== v) { c[k] = v; n.style[k] = v; }
};
const px = (v) => `${v.toFixed(1)}px`;

export default {
  id: 'signal',
  crumb: '## finding the signal',

  mount(ctx) {
    const { el } = ctx.utils;
    const r = ctx.root;
    const s = (ctx.s = {
      p: 0, time: 0, lastT: null, hopT: -1, phase: 'idle', seqT: 0, stack: [], used: false,
      G: null, gridName: null, dim: 0, fieldA: 0, hover: false, kbdUntil: -1, wiggleAt: 2.2,
      drag: null, sweep: null, dragMoved: 0, hum: null, typeH: null, below: 0,
    });

    s.text = createText(ctx, {
      n: '02',
      kicker: 'finding the signal',
      title: 'Most leads are noise.',
      aside: 'so we built an agent that only listens for the signal.',
      // no-break spaces glue each '·' to the words after it, and the date into one piece: a
      // wrapped line never ends on a dot, and '2026' never sits alone
      proof: 'no stress agents ·\u00a0an agentic sdr ·\u00a0launched\u00a0nov\u00a02026',
      hint: 'drag the magnet over the leads',
      side: 'right',
    });

    const img = (src, cls) => { const i = el('img', cls); i.src = src; i.alt = ''; i.decoding = 'async'; i.draggable = false; return i; };
    const layer = (cls, z) => { const n = el('div', `sg-layer ${cls}`); n.style.zIndex = z; r.appendChild(n); return n; };

    // ---- layers (each full-stage, origin at the viewport's top-left)
    s.field = layer('sg-field', 2);
    s.magShLayer = layer('sg-magsh-layer', 3);
    s.slot = el('div', 'sg-slot'); s.slot.style.zIndex = 4; r.appendChild(s.slot);   // clipped at the envelope's mouth
    s.trailLayer = layer('sg-trail-layer', 5);
    s.mailLayer = layer('sg-mail-layer', 6);
    s.magLayer = layer('sg-mag-layer', 7);
    s.stackLayer = layer('sg-stack', 8);
    [s.field, s.magShLayer, s.trailLayer, s.mailLayer, s.stackLayer].forEach((n) => n.setAttribute('aria-hidden', 'true'));

    // ---- lead cards
    s.cards = LEADS.map((L, i) => {
      const node = el('div', `sg-card${L.mail ? ' is-signal' : ''}`);
      const co = el('b', 'sg-card__co'); co.textContent = L.co;
      const ln = el('span', 'sg-card__line'); ln.textContent = L.line;
      node.append(co, ln);
      s.field.appendChild(node);
      return { i, node, co, L, signal: !!L.mail, on: true, state: 'free', slot: -1,
        x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0, hx: 0, hy: 0, ha: 0, w: 100, h: 50, nameH: 26,
        arrived: false, ps: 1, dsc: 1, y0: 0 };
    });

    // ---- the magnet: a real <button> (drag handle, Enter sweeps, arrows nudge)
    const magSrc = ctx.asset('i-skills/magnet').src;
    s.magSh = el('div', 'sg-magsh');
    s.magShTight = img(magSrc, 'sg-magsh__img sg-magsh__img--tight');
    s.magShSoft = img(magSrc, 'sg-magsh__img sg-magsh__img--soft');
    s.magSh.append(s.magShTight, s.magShSoft);
    s.magFloor = el('div', 'sg-magfloor');                 // cast on the floor while it stands there
    s.magFloorImg = img(magSrc, 'cut-shadow sg-magfloor__img');
    s.magFloor.appendChild(s.magFloorImg);
    s.magShLayer.append(s.magFloor, s.magSh);

    s.magBtn = el('button', 'sg-magnet interactive');
    s.magBtn.type = 'button';
    s.magBtn.setAttribute('aria-label', 'Magnet. Drag it over the leads, move it with the arrow keys, or press Enter to sweep the field.');
    s.fieldSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.fieldSvg.setAttribute('class', 'sg-lines');
    s.fieldSvg.setAttribute('aria-hidden', 'true');
    s.magImg = img(magSrc, 'sg-magnet__img');
    s.magBtn.append(s.fieldSvg, s.magImg);
    s.magLayer.appendChild(s.magBtn);
    s.mag = { x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0, hx: 0, hy: 0, baseA: 0, lift: 0, lv: 0 };

    // ---- envelope (standing at the foot of the wall) + its shadows
    const envSrc = ctx.asset('d-machine/envelope').src;
    s.env = el('div', 'sg-env');
    s.envShFloor = img(envSrc, 'cut-shadow sg-env__sh sg-env__sh--floor');
    s.envShWall = img(envSrc, 'cut-shadow sg-env__sh sg-env__sh--wall');
    s.envImg = img(envSrc, 'sg-env__img');
    s.env.append(s.envShWall, s.envShFloor, s.envImg);
    s.mailLayer.appendChild(s.env);
    s.envS = { sq: 0, sv: 0, pop: 1, pv: 0, gone: false };

    // ---- the plane (film motif), its floor shadow, and a dotted flight trail
    s.planeSh = el('i', 'sg-plane-sh');
    s.plane = el('div', 'sg-plane');
    s.plane1 = img(ctx.asset('d-machine/plane-1').src, 'sg-plane__img sg-plane__img--1');
    s.plane2 = img(ctx.asset('d-machine/plane-2').src, 'sg-plane__img sg-plane__img--2');
    s.plane.append(s.plane1, s.plane2);
    // decode now, so the fold doesn't flash an empty frame the first time a plane shows
    [s.plane1, s.plane2].forEach((i) => i.decode?.().catch(() => {}));
    s.mailLayer.append(s.planeSh, s.plane);
    s.pl = { stage: 0, fly: -1, pop: 1, pv: 0 };
    s.trail = Array.from({ length: 22 }, () => { const d = el('i', 'sg-trail'); s.trailLayer.appendChild(d); return d; });

    // ---- the letter that rises out of the envelope and types the opener
    s.letter = el('div', 'sg-letter');
    s.letter.setAttribute('aria-hidden', 'true');
    s.letter.innerHTML = `
      <p class="sg-letter__meta"><span>&gt;</span> draft <b data-n>1</b> of <b data-of>3</b> · in your voice</p>
      <p class="sg-letter__to">to: <span data-to></span></p>
      <p class="sg-letter__body"><span class="sg-letter__ghost" data-ghost></span><span class="sg-letter__live"><span data-live></span><i class="sg-letter__cur"></i></span></p>`;
    s.slot.appendChild(s.letter);
    s.lt = { rise: 0, rv: 0, target: 0, typed: 0, typeT: -1, text: '', times: [] };
    s.ltOf = s.letter.querySelector('[data-of]');
    s.ltTo = s.letter.querySelector('[data-to]');
    s.ltGhost = s.letter.querySelector('[data-ghost]');
    s.ltLive = s.letter.querySelector('[data-live]');

    // ---- controls (on the floor) + status line
    s.ctrl = el('div', 'sg-ctrl');
    s.btnRow = el('div', 'sg-ctrl__row');
    const btn = (cls, label) => { const b = el('button', `${cls} interactive`); b.type = 'button'; b.textContent = label; b.hidden = true; s.btnRow.appendChild(b); return b; };
    s.btnSweep = btn('st-btn sg-btn', 'sweep');
    s.btnSweep.setAttribute('aria-label', 'Sweep the magnet across the leads for me');
    s.btnWrite = btn('st-btn st-btn--go sg-btn', 'write the emails');
    s.btnSend = btn('st-btn st-btn--go sg-btn', 'send from your own mailbox');
    s.btnAgain = btn('st-again sg-btn', '↺ again');
    s.againBox = el('div', 'sg-again');
    s.againBox.appendChild(s.btnAgain);
    r.appendChild(s.againBox);
    s.againBox.style.zIndex = 9;
    // the status line: a short visible line, plus the details a screen reader needs (which
    // leads were caught, the drafted email), since the field and the letter are pictures
    s.status = el('p', 'sg-status mono');
    s.status.setAttribute('aria-live', 'polite');
    s.status.setAttribute('aria-atomic', 'true');
    s.status.tabIndex = -1;
    s.statusVis = el('span');
    s.statusSr = el('span', 'sg-sr');
    s.status.append(s.statusVis, s.statusSr);
    s.ctrl.append(s.btnRow, s.status);
    r.appendChild(s.ctrl);
    s.ctrl.style.zIndex = 9;

    this.wire(ctx);
    const relayout = () => { this.layout(ctx); this.render(ctx); };
    relayout();
    addEventListener('film:resize', relayout);
    document.fonts?.ready.then(relayout);
  },

  // -------------------------------------------------------------------------------------
  // input
  // -------------------------------------------------------------------------------------
  wire(ctx) {
    const s = ctx.s;
    const b = s.magBtn;
    const first = () => { if (!s.used) { s.used = true; s.text.done(); } };

    b.addEventListener('pointerdown', (e) => {
      if (!s.live || s.phase !== 'idle' || (e.pointerType === 'mouse' && e.button !== 0)) return;
      try { b.setPointerCapture(e.pointerId); } catch { /* already gone */ }
      const M = s.mag;
      s.drag = { id: e.pointerId, ox: e.clientX - M.x, oy: e.clientY - M.y, sx: e.clientX, sy: e.clientY, tx: M.x, ty: M.y };
      s.dragMoved = 0;
      s.sweep = null;
      M.baseA = 0;
      ctx.root.classList.add('is-dragging');
      sound.play('signal-lift');
      first();
    });
    b.addEventListener('pointermove', (e) => {
      const d = s.drag;
      if (!d || e.pointerId !== d.id) return;
      s.dragMoved = Math.max(s.dragMoved, Math.hypot(e.clientX - d.sx, e.clientY - d.sy));
      const [tx, ty] = this.clampMag(ctx, e.clientX - d.ox, e.clientY - d.oy);
      d.tx = tx; d.ty = ty;
    });
    const end = (e) => { if (s.drag && (!e || e.pointerId === s.drag.id)) this.endDrag(ctx); };
    b.addEventListener('pointerup', end);
    b.addEventListener('pointercancel', end);
    b.addEventListener('lostpointercapture', end);
    b.addEventListener('pointerenter', () => { s.hover = true; });
    b.addEventListener('pointerleave', () => { s.hover = false; });
    // a click without a drag (a tap, or Enter / Space) sweeps the field
    b.addEventListener('click', () => {
      const moved = s.dragMoved; s.dragMoved = 0;
      if (moved > 6 || !s.live || s.phase !== 'idle') return;
      first();
      this.startSweep(ctx);
    });
    b.addEventListener('keydown', (e) => {
      const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!dir || !s.live || s.phase !== 'idle') return;
      e.preventDefault();
      first();
      s.sweep = null;
      const M = s.mag, step = (e.shiftKey ? 6 : 2.2) * s.G.k;
      const [hx, hy] = this.clampMag(ctx, M.hx + dir[0] * step, M.hy + dir[1] * step);
      M.hx = hx; M.hy = hy; M.baseA = 0;
      s.kbdUntil = s.time + 0.9;
    });

    s.btnSweep.addEventListener('click', () => { if (s.live && s.phase === 'idle') { first(); this.startSweep(ctx); } });
    s.btnWrite.addEventListener('click', () => { if (s.live && s.phase === 'idle' && s.stack.length >= 3) this.startWrite(ctx); });
    s.btnSend.addEventListener('click', () => { if (s.live && s.phase === 'ready') this.startSend(ctx); });
    s.btnAgain.addEventListener('click', () => { if (s.live && s.phase === 'sent') this.reset(ctx); });
  },

  endDrag(ctx) {
    const s = ctx.s;
    if (!s.drag) return;
    const M = s.mag;
    // it sticks to the wall where it was let go (the spring settles it there)
    M.hx = s.drag.tx; M.hy = s.drag.ty;
    s.drag = null;
    ctx.root.classList.remove('is-dragging');
    sound.play('signal-stick');
  },

  humOn(ctx) { const s = ctx.s; if (!s.hum) s.hum = sound.loop('signal-hum', { volume: 0.2 }); },
  humOff(ctx) { const s = ctx.s; if (s.hum) { s.hum.stop(); s.hum = null; } },

  clampMag(ctx, x, y) {
    const s = ctx.s, G = s.G, T = G.T;
    const n = s.stack.length;
    // with cards on it, keep the (wider) stack inside the toy's box too
    const half = Math.max(G.mw / 2, n ? G.cw / 2 + 0.6 * G.k : 0);
    const x0 = G.mobile ? T.x + half : T.x + half - G.k;
    const x1 = T.x + T.w - half;
    const y0 = G.magTop + G.mh / 2;
    // bare, it can stand on the floor; with a stack, the cards stay on the wall, clear of the sand
    const y1 = n ? Math.max(y0, G.floorY - 1.2 * G.k - G.mh / 2 - s.below) : G.magBase - G.mh / 2;
    return [Math.min(x1, Math.max(x0, x)), Math.min(y1, Math.max(y0, y))];
  },

  // how far the stuck stack hangs below the pole tips (px); call whenever the stack changes
  restack(ctx) {
    const s = ctx.s, G = s.G, n = s.stack.length;
    s.below = n ? -G.overlap + (n - 1) * G.step + Math.max(...s.stack.map((c) => c.h)) : 0;
  },

  // a longer stack can push the magnet up off the floor: re-clamp wherever it's headed
  reclamp(ctx) {
    const s = ctx.s, M = s.mag;
    if (s.drag) [s.drag.tx, s.drag.ty] = this.clampMag(ctx, s.drag.tx, s.drag.ty);
    else if (s.phase === 'idle' && !s.sweep) [M.hx, M.hy] = this.clampMag(ctx, M.hx, M.hy);
  },

  // -------------------------------------------------------------------------------------
  // the toy's beats (all started by input)
  // -------------------------------------------------------------------------------------
  startSweep(ctx) {
    const s = ctx.s, G = s.G, M = s.mag;
    // a serpentine pass over the field, starting from the side the magnet is on
    const tip = [M.x, M.y + G.mh / 2];
    const { fx0, fx1, fy0, fy1, cw } = G;
    const xa = fx0 + cw * 0.45, xb = fx1 - cw * 0.45;
    const ya = fy0 + (fy1 - fy0) * 0.24, yb = fy0 + (fy1 - fy0) * 0.74;
    const fromRight = tip[0] > (fx0 + fx1) / 2;
    const [x1, x2] = fromRight ? [xb, xa] : [xa, xb];
    const end = this.parkTip(ctx, 5);
    const pts = [tip, [x1, ya], [x2, ya], [x2, yb], [x1, yb], end];
    let len = 0;
    const cum = [0];
    for (let i = 1; i < pts.length; i++) { len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); cum.push(len); }
    s.sweep = { pts, cum, len, t0: s.time, dur: Math.min(4.2, Math.max(2.4, len / (G.mobile ? 210 : 36 * G.k))) };
    M.baseA = 0;
    sound.play('signal-lift');
  },

  // where the sweep leaves the magnet (as its tip point): with cards on it, stuck to the wall at
  // the right with the stack clear of the floor; with none, back on the floor
  parkTip(ctx, n) {
    const s = ctx.s, G = s.G;
    if (!n) return [G.magRest[0], G.magBase];
    const chMax = Math.max(...s.cards.filter((c) => c.on && c.signal).map((c) => c.h));
    const below = -G.overlap + (n - 1) * G.step + chMax;
    const x = Math.min(G.magRest[0], G.T.x + G.T.w - G.cw / 2 - 0.6 * G.k);
    return [x, Math.min(G.magBase, G.floorY - 1.6 * G.k - below)];
  },

  sweepPoint(sw, time) {
    const t = Math.min(1, (time - sw.t0) / sw.dur);
    const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;   // easeInOut (quad)
    const d = e * sw.len;
    const { pts, cum } = sw;
    let i = 1;
    while (i < cum.length - 1 && cum[i] < d) i++;
    const u = (d - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]);
    // Catmull-Rom through the waypoints: rounded corners, no stops
    const P = (j) => pts[Math.max(0, Math.min(pts.length - 1, j))];
    const p0 = P(i - 2), p1 = P(i - 1), p2 = P(i), p3 = P(i + 1);
    const u2 = u * u, u3 = u2 * u;
    const f = (k) => 0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * u3);
    return { x: f(0), y: f(1), done: t >= 1 };
  },

  // over the envelope, so the stack's bottom card hangs just above its mouth
  glideTarget(ctx) {
    const s = ctx.s, G = s.G;
    const below = G.mh / 2 + Math.max(0, s.below);      // from the magnet's centre to the stack's foot
    return [G.envCx, Math.max(G.magTop + G.mh / 2, G.envTop - 1.4 * G.k - below)];
  },

  startWrite(ctx) {
    const s = ctx.s, M = s.mag;
    s.phase = 'glide';
    s.seqT = 0;
    s.sweep = null;
    this.endDrag(ctx);
    const n = s.stack.length;
    [M.hx, M.hy] = this.glideTarget(ctx);
    M.baseA = 0;
    // the first card that stuck gets its email typed
    const lead = s.stack[0].L;
    s.lt.text = `Hi ${lead.to},\n${lead.mail}`;
    s.ltTo.textContent = `${lead.to}, ${lead.co}`;
    s.ltOf.textContent = String(n);
    s.ltGhost.textContent = s.lt.text;
    s.ltLive.textContent = '';
    s.lt.typed = 0;
    // a human typing rhythm: quick keys, small pauses after punctuation
    let t = 0;
    s.lt.times = [...s.lt.text].map((ch) => { t += /[.,?]/.test(ch) ? 0.2 : ch === '\n' ? 0.28 : 0.021 + 0.012 * ((ch.charCodeAt(0) * 7) % 5) / 4; return t; });
    this.layoutLetter(ctx);
    this.setStatus(ctx, '> writing in your voice…');
    this.controls(ctx);
  },

  startSend(ctx) {
    const s = ctx.s;
    s.phase = 'send';
    s.seqT = 0;
    s.lt.target = 0;
    this.setStatus(ctx, '> sending from your own mailbox…');
    this.controls(ctx);
  },

  reset(ctx) {
    const s = ctx.s, G = s.G;
    s.phase = 'idle';
    s.seqT = 0;
    s.stack = [];
    this.restack(ctx);
    s.sweep = null;
    s.lt.target = 0; s.lt.rise = 0; s.lt.rv = 0; s.lt.typeT = -1;
    s.pl.stage = 0; s.pl.fly = -1;
    // the fresh envelope is already on the floor: it gives a little heave as the cards burst out
    s.envS.gone = false; s.envS.sv = -2.6;
    s.trail.forEach((d) => { set(d, 'opacity', '0'); });
    s.mag.hx = G.magRest[0]; s.mag.hy = G.magRest[1]; s.mag.baseA = G.magRestA;
    // the cards come back out of the envelope's mouth (small, as if from inside) and spring home
    let k = 0;
    const inGrid = new Set(G.ids);
    s.cards.forEach((c) => {
      if (!c.on) return;
      if (!inGrid.has(c.i)) {
        // caught on a bigger grid before a resize: it isn't on this one, so it stays in the envelope
        c.state = 'free'; c.slot = -1; c.arrived = false; c.on = false;
        c.node.classList.remove('is-stuck', 'is-in');
        c.node.style.zIndex = '';
        c.node.style.display = 'none';
        s.field.appendChild(c.node);
        return;
      }
      if (c.state !== 'free') {
        c.state = 'free'; c.slot = -1; c.arrived = false;
        c.node.classList.remove('is-stuck', 'is-in');
        c.node.style.zIndex = '';
        s.field.appendChild(c.node);
        c.x = G.envCx + (k % 2 ? 1 : -1) * 0.5 * G.k; c.y = G.envTop + 0.5 * G.k;
        c.vx = (c.hx - c.x) * 0.5; c.vy = -10 * G.k - k * 1.5 * G.k; c.va = (k % 2 ? 1 : -1) * 160; c.ret = true;
        c.ps = G.sFit * 0.85; c.dsc = 1;
        k++;
      }
    });
    sound.play('signal-shuffle');
    this.setStatus(ctx, this.countLine(ctx));
    this.controls(ctx);
  },

  countLine(ctx) {
    // N: the leads on the wall (plus any caught on a bigger grid before a resize); every signal
    // among them caught → the punchline
    const s = ctx.s, n = s.stack.length;
    const on = s.cards.filter((c) => c.on), N = on.length, all = on.filter((c) => c.signal).length;
    if (n >= 3 && n >= all) return `> ${n} worth a hello. the other ${N - n} can wait.`;
    if (n >= 3) return `> ${n} worth a hello. enough to write.`;
    if (n) return `> ${N} leads. ${n} worth a hello.`;
    return `> ${N} leads. which ones are worth a hello?`;
  },

  // for screen readers: which leads are on the magnet
  caughtLine(ctx) {
    const st = ctx.s.stack;
    return st.length ? ` caught: ${st.map((c) => `${c.L.co}, ${c.L.line}`).join('; ')}.` : '';
  },

  setStatus(ctx, vis, sr = '') {
    const s = ctx.s;
    if (s.statusVis.textContent !== vis) s.statusVis.textContent = vis;
    if (s.statusSr.textContent !== sr) s.statusSr.textContent = sr;
  },

  // which buttons show; keeps keyboard focus on the toy when one button replaces another
  controls(ctx) {
    const s = ctx.s;
    const n = s.stack.length;
    const want = {
      sweep: s.phase === 'idle' && n < 3 && !s.sweep,
      write: s.phase === 'idle' && n >= 3 && !s.sweep,
      send: s.phase === 'ready',
      again: s.phase === 'sent',
    };
    const map = { sweep: s.btnSweep, write: s.btnWrite, send: s.btnSend, again: s.btnAgain };
    const act = document.activeElement;
    const had = Object.values(map).includes(act) || act === s.status;
    let shown = null;
    for (const [k, b] of Object.entries(map)) {
      if (b.hidden === want[k]) b.hidden = !want[k];
      if (want[k]) shown = b;
    }
    // keyboard focus follows the toy: from a button that went away to the next one that
    // appears, parked on the status line while the toy is busy
    if (had && (act.hidden || act === s.status)) {
      if (shown) shown.focus({ preventScroll: true });
      else if (act !== s.status) s.status.focus({ preventScroll: true });
    }
  },

  // -------------------------------------------------------------------------------------
  // layout (px from the viewport; on mount, film:resize, fonts ready)
  // -------------------------------------------------------------------------------------
  layout(ctx) {
    const s = ctx.s;
    const { rng, clamp } = ctx.utils;
    const T = toyBox(ctx, 'right');   // arg = the text's side; the toy gets the other half
    const { u, mobile, vw, vh, floorY } = T;
    const k = mobile ? 11 : u;
    const prevGrid = s.gridName;
    const G = (s.G = { T, u, k, mobile, vw, vh, floorY });
    const fs = mobile ? 11 : Math.max(11, 0.8 * u);     // never under 11px, like the film's smallest mono
    G.fs = fs;
    ctx.root.style.setProperty('--sg-fs', `${fs.toFixed(2)}px`);
    ctx.root.style.setProperty('--sg-k', `${k.toFixed(2)}px`);

    // ---- field box
    let fy0 = T.y + 0.8 * k;
    if (mobile) {
      const tb = s.text.box;
      G.textBottom = tb.offsetTop + tb.offsetHeight;
      fy0 = Math.max(G.textBottom + 20, 0.26 * vh);
    }
    // a narrow desktop box (tablet portrait) gets the phones' three wider columns: at 10.2u its
    // cards would wrap to four or five rows each
    const narrow = !mobile && T.w < 420;
    G.cw = mobile ? Math.floor((T.w - 12) / 3) : narrow ? Math.floor((T.w - 24) / 3) : 10.2 * u;
    const fx0 = T.x, fx1 = T.x + T.w;
    const fy1 = mobile ? floorY - 80 : floorY - 9.6 * k;
    Object.assign(G, { fx0, fx1, fy0, fy1 });

    // ---- measure every card at this width (the grid then picks which ones show)
    s.cards.forEach((c) => { c.node.style.display = ''; c.node.style.width = `${G.cw}px`; });
    s.cards.forEach((c) => {
      c.w = G.cw;
      c.h = c.node.offsetHeight || 3 * k;
      c.nameH = c.co.offsetTop + c.co.offsetHeight || 2.3 * fs;   // the name row and its rule
    });
    s.needsLayout = s.cards.some((c) => !c.node.offsetHeight);   // measured before it could be laid out
    // desktop: six rows of twenty when there's height for them, else five rows of eighteen.
    // Three columns (phones, narrow desktop): the most rows whose pitch still clears an average
    // card, so no card hides the line of the one above
    const fits = (g, extra = 0) => {
      const hs = GRIDS[g].slots.filter((v) => v != null).map((i) => s.cards[i].h);
      const hAvg = hs.reduce((a, b) => a + b, 0) / hs.length;
      return (fy1 - fy0 - Math.max(...hs)) / (GRIDS[g].rows - 1) >= hAvg + extra;
    };
    let name;
    if (mobile) name = ['phone', 'short'].find((g) => fits(g)) || 'tiny';
    else if (narrow) name = ['narrow', 'phone'].find((g) => fits(g)) || 'short';
    else {
      name = fits('tall', 0.6 * k) ? 'tall' : 'desk';
      if (s.needsLayout && (prevGrid === 'tall' || prevGrid === 'desk')) name = prevGrid;
    }
    s.gridName = name;
    G.bob = GRIDS[name].stacked ? 0.16 : 0.34;   // the drift's height (packed close: less)
    const grid = GRIDS[name];
    const modeChanged = prevGrid != null && prevGrid !== name;   // a different set of cards
    G.ids = grid.slots.filter((v) => v != null);
    const on = new Set(G.ids);
    // a card caught on another grid stays on (stuck, or in the envelope) until ↺ again
    s.cards.forEach((c) => {
      c.on = on.has(c.i) || c.state !== 'free';
      c.node.style.display = c.on ? '' : 'none';
    });
    const onCards = s.cards.filter((c) => c.on);
    const chMax = Math.max(...onCards.map((c) => c.h));
    // the stuck ladder steps one name row per card, so every caught lead's name reads
    G.step = Math.max(...onCards.filter((c) => c.signal).map((c) => c.nameH)) + 0.22 * fs;
    const cols = grid.cols, rows = grid.rows;
    const pX = (fx1 - fx0 - G.cw) / (cols - 1), pY = (fy1 - fy0 - chMax) / (rows - 1);
    // the envelope's size and where ↺ again sits beside it (its x comes later, with the grid)
    const ea = ctx.asset('d-machine/envelope').aspect || 1.3835;
    G.ew = mobile ? 124 : 13 * u;
    G.eh = G.ew / ea;
    G.envBottom = floorY + (mobile ? 12 : 1.8 * k);
    G.envTop = G.envBottom - G.eh;
    G.againY = Math.min(floorY - 24, G.envTop + 0.42 * G.eh);
    // stacked grid: each column top-down by the cards' real heights, with even gaps (at most 2k),
    // down to its own foot: the left one runs on past the envelope's top (which stands clear of
    // it) to just above ↺ again (44px tall, centred on againY)
    const colY = {};
    if (grid.stacked) {
      for (let col = 0; col < cols; col++) {
        const ids = [];
        for (let row = 0; row < rows; row++) { const id = grid.slots[row * cols + col]; if (id != null) ids.push(id); }
        const foot = col === 0 ? G.againY - 22 - 0.4 * k : fy1 - 0.4 * k;
        const sum = ids.reduce((a, id) => a + s.cards[id].h, 0);
        const gap = ids.length > 1 ? Math.min(2 * k, (foot - fy0 - sum) / (ids.length - 1)) : 0;
        let y = fy0;
        ids.forEach((id) => { colY[id] = [y + s.cards[id].h / 2, gap]; y += s.cards[id].h + gap; });
      }
    }
    const rnd = rng(mobile ? 11 : 5);
    grid.slots.forEach((id, slot) => {
      if (id == null) return;
      const c = s.cards[id];
      const row = Math.floor(slot / cols), col = slot % cols;
      if (grid.stacked) {
        // a little play, never enough to reach the next card's line (or the next column)
        const [y, gap] = colY[id];
        c.hx = fx0 + G.cw / 2 + col * pX + (rnd() - 0.5) * Math.min(6, pX - G.cw);
        c.hy = y + (rnd() - 0.5) * Math.max(0, Math.min(4, gap - 2));
      } else {
        const jx = (rnd() - 0.5) * pX * (narrow ? 0.1 : cols === 3 ? 0.16 : name === 'tall' ? 0.26 : 0.18) + (row % 2 ? 0.07 : -0.05) * pX;
        const jy = (rnd() - 0.5) * pY * (mobile ? 0.16 : 0.2);
        c.hx = clamp(fx0 + G.cw / 2 + col * pX + jx, fx0 + G.cw / 2, fx1 - G.cw / 2);
        c.hy = clamp(fy0 + chMax / 2 + row * pY + jy, fy0 + c.h / 2, fy1 - c.h / 2);
      }
      c.ha = (rnd() - 0.5) * (grid.stacked ? 4 : 7);   // packed close: a smaller tilt
      c.ph = [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28];
      c.fr = [0.45 + rnd() * 0.3, 0.55 + rnd() * 0.3, 0.35 + rnd() * 0.25];
      c.spin = (rnd() - 0.5) * 36;
      // enter: a flurry in a scattered order; exit: they drop, left to right-ish
      c.inA = 0.04 + rnd() * 0.085;
      c.outA = 0.8 + (col / cols) * 0.04 + rnd() * 0.03;
      c.node.style.zIndex = c.state === 'free' ? String(1 + slot) : c.node.style.zIndex;
    });

    // ---- magnet
    const ma = ctx.asset('i-skills/magnet').aspect || 0.7421;
    G.mw = mobile ? 54 : 7.2 * u;
    G.mh = G.mw / ma;
    G.magTop = mobile ? fy0 : T.y;
    // it starts standing on its pole tips on the floor, at the foot of the wall
    G.magBase = floorY + (mobile ? 16 : 2.5 * k);
    G.magRest = [T.x + T.w - G.mw / 2 - (mobile ? 8 : 1.6 * k), G.magBase - G.mh / 2];
    G.magRestA = 0;
    G.overlap = 0.11 * G.mh;               // the first card covers the lower half of the tips
    G.capR = mobile ? 66 : 8.6 * k;
    G.pullR = mobile ? 118 : 15.5 * k;
    G.wobR = mobile ? 96 : 12.5 * k;
    const b = s.magBtn;
    b.style.width = px(G.mw); b.style.height = px(G.mh);
    s.magSh.style.width = px(G.mw); s.magSh.style.height = px(G.mh);
    Object.assign(s.magFloor.style, { width: px(G.mw), height: px(G.mh) });
    s.magFloorImg.style.transform = `translate(${px(0.9 * k)}, 0) skewX(-52deg) scaleY(0.11)`;
    this.drawLines(ctx);

    // ---- envelope, planes, letter
    // (the stacked grid's left column runs on down past the envelope's top: it stands clear of it)
    G.envX = mobile ? T.x + T.w * (GRIDS[name].stacked ? 0.52 : 0.42) : T.x + T.w * 0.56;
    G.mouth = G.envTop + 0.42 * G.eh;        // cards and the letter are hidden below this line
    // the paper's sides around the mouth (it stands turned ENV_ROT about its foot, so the top
    // half sits a little right of envX); anything crossing the mouth stays between these
    const rotDx = Math.sin(ENV_ROT * Math.PI / 180) * 0.62 * G.eh;
    G.envL = G.envX - 0.485 * G.ew + rotDx;
    G.envR = G.envX + 0.465 * G.ew + rotDx;
    G.envCx = (G.envL + G.envR) / 2;
    G.sFit = Math.min(0.92, 0.72 * G.ew / G.cw);   // a card's scale as it slips in
    Object.assign(s.env.style, { width: px(G.ew), height: px(G.eh) });
    s.envShFloor.style.transform = `translate(${px(1.6 * k)}, 0) skewX(-50deg) scaleY(0.13)`;
    s.envShWall.style.transform = `translate(${px(1.4 * k)}, ${px(-0.5 * k)})`;
    s.slot.style.height = px(G.mouth);
    G.p1 = { w: G.ew * 1.08, h: G.ew * 1.08 * 838 / 981 };
    G.p2 = { w: G.ew * 1.18, h: G.ew * 1.18 * 848 / 980 };
    Object.assign(s.plane1.style, { width: px(G.p1.w), height: px(G.p1.h), left: px(-G.p1.w / 2), top: px(-G.p1.h) });
    Object.assign(s.plane2.style, { width: px(G.p2.w), height: px(G.p2.h), left: px(-G.p2.w / 2), top: px(-G.p2.h) });
    Object.assign(s.planeSh.style, { width: px(G.ew * 1.1), height: px(G.ew * 0.16), left: px(-G.ew * 0.55), top: px(-G.ew * 0.08) });
    // flight: up and to the right, out past the top (desktop) or the right edge (phone)
    G.fly = mobile
      ? [[G.envX, G.envBottom], [vw * 0.72, floorY - 150], [vw + 90, fy0 - 10]]
      : [[G.envX, G.envBottom], [G.envX + 5 * k, floorY - 26 * k], [T.x + T.w + 1.5 * k, -14 * k]];
    G.lw = mobile ? Math.min(232, T.w - 40) : 17.5 * u;
    s.letter.style.width = px(G.lw);
    this.layoutLetter(ctx);
    // The slot shows what's above the mouth. Below the letter's resting foot it is also cut to
    // the envelope's width, so nothing can ever show as a strip beside the envelope.
    const yb = G.ltY + 3;
    s.slot.style.clipPath = `polygon(0 0, 100% 0, 100% ${px(yb)}, ${px(G.envR)} ${px(yb)}, ${px(G.envR)} 100%, ${px(G.envL)} 100%, ${px(G.envL)} ${px(yb)}, 0 ${px(yb)})`;

    // ---- controls on the floor, left; status under them
    G.ctrlX = T.x;
    G.ctrlY = mobile ? floorY + 26 : floorY + 3.2 * k;
    s.ctrl.style.left = px(G.ctrlX);
    s.ctrl.style.top = px(G.ctrlY);
    s.ctrl.style.width = px(mobile ? T.w - 40 : 36 * k);
    // ↺ again: on the wall, just left of the envelope the cards come back out of
    s.againBox.style.left = px(G.envL - (mobile ? 6 : 0.8 * k));
    s.againBox.style.top = px(G.againY);

    // ---- toy state onto the new layout. A change of grid (a resize across sizes) shows or hides
    // free cards only: a caught card stays caught whatever the grid, so the toy's state carries over.
    const M = s.mag;
    if (!s.placed) {
      s.placed = true;
      this.hardReset(ctx);
    } else {
      s.cards.forEach((c) => {
        if (c.on && c.state === 'free') { c.x = c.hx; c.y = c.hy; c.vx = c.vy = 0; if (modeChanged) { c.a = c.ha; c.va = 0; } }
      });
      this.restack(ctx);
      let x = M.hx, y = M.hy;
      if (s.drag) [x, y] = this.clampMag(ctx, s.drag.tx, s.drag.ty);
      else if (s.phase === 'idle') {
        // a resize mid-sweep, or with a stack on it: park it in the bay, stack clear of the floor
        if (s.sweep || s.stack.length) {
          s.sweep = null;
          const [tx, ty] = this.parkTip(ctx, s.stack.length);
          x = tx; y = ty - G.mh / 2;
        } else [x, y] = this.clampMag(ctx, M.hx, M.hy);
      } else if (s.phase === 'glide' || s.phase === 'drop') [x, y] = this.glideTarget(ctx);
      else if (s.phase !== 'idle') [x, y] = G.magRest;
      M.hx = x; M.hy = y; M.x = x; M.y = y; M.vx = M.vy = 0;
      if (s.drag) [s.drag.tx, s.drag.ty] = [x, y];
      this.snapStack(ctx);
    }
    this.restack(ctx);
    if (s.phase === 'idle') this.setStatus(ctx, this.countLine(ctx), this.caughtLine(ctx));
    this.controls(ctx);
  },

  // the letter's geometry (its height changes with the text): it rises out of the envelope slim
  // (scale s0, narrower than the envelope's mouth), then opens up to full size with its foot
  // tucked just behind the envelope's top edge
  layoutLetter(ctx) {
    const s = ctx.s, G = s.G;
    if (!G) return;
    G.lh = s.letter.offsetHeight || 10 * G.k;
    G.s0 = Math.min(1, 0.8 * (G.envR - G.envL) / G.lw);
    G.ltY = G.envTop + 0.2 * G.eh;              // foot, once it's out
    G.ltHid = G.mouth + G.s0 * G.lh + 6;         // foot while it's all inside
    G.ltTop = G.ltY - G.lh;
  },

  hardReset(ctx) {
    const s = ctx.s, G = s.G, M = s.mag;
    s.phase = 'idle'; s.stack = []; s.sweep = null; s.drag = null;
    s.lt.target = 0; s.lt.rise = 0; s.lt.rv = 0; s.lt.typeT = -1;
    s.pl.stage = 0; s.pl.fly = -1;
    s.envS.gone = false; s.envS.pop = 1; s.envS.pv = 0; s.envS.sq = 0; s.envS.sv = 0;
    s.cards.forEach((c) => {
      c.state = 'free'; c.slot = -1; c.arrived = false; c.ret = false; c.ps = 1; c.dsc = 1;
      c.node.classList.remove('is-stuck', 'is-in');
      if (c.node.parentNode !== s.field) s.field.appendChild(c.node);
      c.x = c.hx; c.y = c.hy; c.a = c.ha; c.vx = c.vy = c.va = 0;
    });
    this.restack(ctx);
    M.hx = M.x = G.magRest[0]; M.hy = M.y = G.magRest[1];
    M.a = M.baseA = G.magRestA; M.vx = M.vy = M.va = 0; M.lift = 0; M.lv = 0;
  },

  snapStack(ctx) {
    const s = ctx.s;
    s.stack.forEach((c) => { const [x, y, a] = this.slotPos(ctx, c.slot, c.h); c.x = x; c.y = y; c.a = a; c.vx = c.vy = c.va = 0; });
  },

  // field lines: loops from pole tip to pole tip, drawn once per layout in the magnet's box
  drawLines(ctx) {
    const s = ctx.s, G = s.G, w = G.mw, h = G.mh;
    const L = [MAG.tipL * w, h * 0.985], R = [MAG.tipR * w, h * 0.985];
    const loops = [[0.06, 0.5], [0.32, 1.0], [0.7, 1.6], [1.2, 2.3], [1.85, 3.05]];
    s.fieldSvg.setAttribute('width', String(Math.round(w)));
    s.fieldSvg.setAttribute('height', String(Math.round(h)));
    s.fieldSvg.setAttribute('viewBox', `0 0 ${w.toFixed(1)} ${h.toFixed(1)}`);
    s.fieldSvg.innerHTML = loops.map(([sp, dp], i) => {
      const d = `M${L[0].toFixed(1)} ${L[1].toFixed(1)} C${(L[0] - sp * w).toFixed(1)} ${(L[1] + dp * w).toFixed(1)} ${(R[0] + sp * w).toFixed(1)} ${(R[1] + dp * w).toFixed(1)} ${R[0].toFixed(1)} ${R[1].toFixed(1)}`;
      return `<path class="sg-lines__p" style="animation-delay:${(i * 0.16).toFixed(2)}s" d="${d}"/>`;
    }).join('') + `<ellipse class="sg-lines__glow" cx="${L[0].toFixed(1)}" cy="${L[1].toFixed(1)}" rx="${(0.16 * w).toFixed(1)}" ry="${(0.1 * w).toFixed(1)}"/><ellipse class="sg-lines__glow" cx="${R[0].toFixed(1)}" cy="${R[1].toFixed(1)}" rx="${(0.16 * w).toFixed(1)}" ry="${(0.1 * w).toFixed(1)}"/>`;
  },

  // where stack slot `k` hangs, in world px, for the magnet's current physics state
  slotPos(ctx, k, ch) {
    const s = ctx.s, G = s.G, M = s.mag;
    const th = M.a * Math.PI / 180, cs = Math.cos(th), sn = Math.sin(th);
    const ox = M.x, oy = M.y - G.mh / 2 + MAG.pivot * G.mh;
    const lx = (SLOT_X[k % 5] || 0) * G.k;
    const ly = (1 - MAG.pivot) * G.mh - G.overlap + ch / 2 + k * G.step;
    return [ox + lx * cs - ly * sn, oy + lx * sn + ly * cs, M.a + (SLOT_A[k % 5] || 0)];
  },

  tipPos(ctx) {
    const s = ctx.s, G = s.G, M = s.mag;
    const th = M.a * Math.PI / 180;
    const ly = (1 - MAG.pivot) * G.mh;
    return [M.x - ly * Math.sin(th), M.y - G.mh / 2 + MAG.pivot * G.mh + ly * Math.cos(th)];
  },

  enter(ctx) {
    const s = ctx.s;
    if (s.needsLayout) { this.layout(ctx); this.render(ctx); }
  },

  // sounds stop when the station leaves the stage (the toy's state stays as it is)
  leave(ctx) {
    const s = ctx.s;
    this.endDrag(ctx);
    this.humOff(ctx);
    if (s.typeH) { s.typeH.stop(); s.typeH = null; }
  },

  // -------------------------------------------------------------------------------------
  // scroll: enter / exit only
  // -------------------------------------------------------------------------------------
  update(p, ctx) {
    const s = ctx.s;
    s.p = p;
    s.text.update(p);
    const live = isLive(p);
    if (live !== s.live) {
      s.live = live;
      if (!live) { this.endDrag(ctx); if (s.sweep) { s.sweep = null; this.controls(ctx); } this.humOff(ctx); }
    }
    this.render(ctx);
  },

  // -------------------------------------------------------------------------------------
  // real time: springs and the toy's sequences
  // -------------------------------------------------------------------------------------
  tick(t, ctx) {
    const s = ctx.s;
    if (!s.G) return;
    let dt = s.lastT == null ? 1 / 60 : t - s.lastT;
    s.lastT = t;
    dt = Math.min(Math.max(dt, 0), 1 / 30);
    s.time += dt;
    this.sequence(ctx, dt);
    const n = 2;
    for (let i = 0; i < n; i++) this.physics(ctx, dt / n);
    this.render(ctx);
  },

  sequence(ctx, dt) {
    const s = ctx.s, G = s.G, M = s.mag;
    s.seqT += dt;
    // the sweep
    if (s.sweep) {
      const q = this.sweepPoint(s.sweep, s.time);
      // the path, kept so a growing stack never trails through the floor
      [M.hx, M.hy] = q.done ? [q.x, q.y - G.mh / 2] : this.clampMag(ctx, q.x, q.y - G.mh / 2);
      if (q.done) {
        s.sweep = null; sound.play('signal-stick');
        const [px2, py2] = this.parkTip(ctx, s.stack.length); M.hx = px2; M.hy = py2 - G.mh / 2;
        this.controls(ctx);
      }
    }
    // an idle wiggle that says "pick me up", until someone does
    if (!s.used && s.live && s.phase === 'idle' && s.time > s.wiggleAt) { s.hopT = s.time; s.wiggleAt = s.time + 3.8; }

    if (s.phase === 'glide') {
      // wait for the magnet to settle over the envelope, then let go of the cards one by one
      const near = Math.hypot(M.x - M.hx, M.y - M.hy) < 0.6 * G.k && Math.hypot(M.vx, M.vy) < 4 * G.k;
      if (near || s.seqT > 1.4) { s.phase = 'drop'; s.seqT = 0; s.dropI = 0; }
    } else if (s.phase === 'drop') {
      const order = [...s.stack].reverse();   // the outermost card lets go first
      while (s.dropI < order.length && s.seqT > s.dropI * 0.17) {
        const c = order[s.dropI++];
        c.state = 'drop';
        c.node.classList.remove('is-stuck');
        c.node.style.zIndex = String(10 + s.dropI);
        s.slot.appendChild(c.node);
        c.vx = 0; c.vy = -6 * G.k;
        c.y0 = c.y; c.dsc = 1;
      }
      if (s.dropI >= order.length && s.stack.every((c) => c.state === 'in') && s.seqT > order.length * 0.17 + 0.2) {
        s.phase = 'letter'; s.seqT = 0;
        M.hx = G.magRest[0]; M.hy = G.magRest[1]; M.baseA = G.magRestA;
        s.lt.target = 1;
      }
    } else if (s.phase === 'letter') {
      if (s.seqT > 0.62 && s.lt.typeT < 0) s.lt.typeT = 0;
      if (s.lt.typeT >= 0 && !s.typeH) s.typeH = sound.loop('signal-type', { volume: 0.5 });
      if (s.lt.typeT >= 0) {
        s.lt.typeT += dt;
        const tm = s.lt.times;
        let nC = s.lt.typed;
        while (nC < tm.length && tm[nC] <= s.lt.typeT) nC++;
        if (nC !== s.lt.typed) { s.lt.typed = nC; s.ltLive.textContent = s.lt.text.slice(0, nC); }
        if (nC >= tm.length && s.lt.typeT > tm[tm.length - 1] + 0.35) {
          s.phase = 'ready'; s.seqT = 0;
          s.typeH?.stop(); s.typeH = null;
          s.letter.classList.add('is-done');
          const n = s.stack.length, lead = s.stack[0].L;
          this.setStatus(ctx, `> ${n} draft${n > 1 ? 's' : ''}. no “hope this finds you well”.`,
            ` draft 1 of ${n}, to ${lead.to}, ${lead.co}: ${s.lt.text.replace('\n', ' ')}`);
          this.controls(ctx);
        }
      }
    } else if (s.phase === 'send') {
      const T = s.seqT;
      if (T > 0.38 && s.envS.sq === 0 && s.pl.stage === 0) { s.envS.sv = -2.4; }
      if (T > 0.52 && s.pl.stage === 0) { s.pl.stage = 1; s.pl.pop = 0.82; s.pl.pv = 0; s.envS.gone = true; s.letter.classList.remove('is-done'); sound.play('signal-fold'); }
      if (T > 0.8 && s.pl.stage === 1) { s.pl.stage = 2; s.pl.pop = 0.9; s.pl.pv = 0; }
      if (T > 1.08 && s.pl.fly < 0) { s.pl.fly = 0; sound.play('signal-whoosh'); }
      if (s.pl.fly >= 0 && s.pl.fly < 1) s.pl.fly = Math.min(1, s.pl.fly + dt / 1.15);
      // with the plane high and away, a fresh envelope pops back onto the floor
      if (s.pl.fly >= 0.8 && s.envS.gone) {
        s.envS.gone = false; s.envS.pop = 0.3; s.envS.pv = 0; s.envS.sq = 0; s.envS.sv = 0;
        sound.play('signal-pop');
      }
      if (s.pl.fly >= 1 && T > 2.5) {
        s.phase = 'sent'; s.seqT = 0;
        const n = s.stack.length;
        this.setStatus(ctx, `> ${n} sent from your own mailbox. done before your coffee’s cold.`);
        this.controls(ctx);
      }
    }
  },

  physics(ctx, dt) {
    const s = ctx.s, G = s.G, M = s.mag, k = G.k;

    // ---- magnet: spring to its target (pointer, sweep path or where it sticks)
    let tx = M.hx, ty = M.hy, K = 150, C = 22;
    if (s.drag) { tx = s.drag.tx; ty = s.drag.ty; K = 900; C = 52; }
    else if (s.sweep) { K = 260; C = 30; }
    else if (s.phase === 'glide' || s.phase === 'drop') { K = 120; C = 19; }
    M.vx += (K * (tx - M.x) - C * M.vx) * dt;
    M.vy += (K * (ty - M.y) - C * M.vy) * dt;
    M.x += M.vx * dt; M.y += M.vy * dt;
    // it swings about the arch: moving right lets the tips trail left (clockwise)
    const swing = Math.max(-24, Math.min(24, M.vx * 0.026 / (k / 14)));
    M.va += (170 * (M.baseA + swing - M.a) - 9 * M.va) * dt;
    M.a += M.va * dt;
    const active = !!(s.drag || s.sweep || s.time < s.kbdUntil || s.phase === 'glide' || s.phase === 'drop');
    const liftT = active ? 1 : s.hover && s.phase === 'idle' && s.live ? 0.3 : 0;
    M.lv += (300 * (liftT - M.lift) - 26 * M.lv) * dt;
    M.lift += M.lv * dt;
    const fieldT = active && s.phase === 'idle' ? 1 : 0;
    s.fieldA += (fieldT - s.fieldA) * Math.min(1, dt * (fieldT ? 6 : 3));
    // the field steps back while the mail is written and sent, and comes back once it's gone
    s.dim += ((s.phase === 'idle' || s.phase === 'sent' ? 0 : 1) - s.dim) * Math.min(1, dt * 2.5);
    const speed = Math.hypot(M.vx, M.vy);
    const humT = active && s.live;
    if (humT && !s.hum) this.humOn(ctx);
    else if (!humT && s.hum) this.humOff(ctx);
    if (s.hum) s.hum.volume(Math.min(1, 0.15 + speed / (90 * k)));

    // ---- cards
    const [tpx, tpy] = this.tipPos(ctx);
    const catchable = active && s.phase === 'idle';
    for (const c of s.cards) {
      if (!c.on) continue;
      if (c.state === 'free') {
        const tt = s.time;
        let gx = c.hx + Math.sin(tt * c.fr[0] + c.ph[0]) * 0.22 * k;
        let gy = c.hy + Math.sin(tt * c.fr[1] + c.ph[1]) * G.bob * k;
        let ga = c.ha + Math.sin(tt * c.fr[2] + c.ph[2]) * 0.9;
        const dx = tpx - c.x, dy = tpy + 0.3 * c.h - c.y;
        const d = Math.hypot(dx, dy) || 1;
        if (c.signal && catchable) {
          if (d < G.capR) {
            // caught: it leaps to the next slot of the stack
            c.state = 'stuck'; c.slot = s.stack.length; c.arrived = false;
            s.stack.push(c);
            c.node.classList.add('is-stuck');
            c.node.style.zIndex = String(1 + c.slot);
            s.stackLayer.appendChild(c.node);
            c.vx += dx * 4; c.vy += dy * 4;
            this.restack(ctx);
            this.reclamp(ctx);
            this.setStatus(ctx, this.countLine(ctx), this.caughtLine(ctx));
            this.controls(ctx);
            continue;
          }
          if (d < G.pullR) {
            // straining towards the magnet, trembling a little
            const f = Math.pow(1 - d / G.pullR, 1.4);
            gx += (dx / d) * f * 2.4 * k;
            gy += (dy / d) * f * 2.4 * k;
            ga += Math.sin(tt * 47 + c.i) * 3.2 * f + (dx > 0 ? 1 : -1) * 6 * f;
          }
        } else if (!c.signal && catchable && d < G.wobR) {
          // noise: the magnet passing only stirs it
          const f = Math.pow(1 - d / G.wobR, 2);
          const sp = Math.hypot(M.vx, M.vy) || 1, gain = Math.min(1, sp / (60 * k)) * f;
          c.vx += (M.vx / sp) * 26 * k * gain * dt;
          c.vy += (M.vy / sp) * 18 * k * gain * dt;
          const cross = dx * M.vy - dy * M.vx;
          c.va += (cross > 0 ? 1 : -1) * 320 * gain * dt;
        }
        // a wobbly spring home; firmer and better damped while flying back after ↺ again
        if (c.ret && Math.hypot(gx - c.x, gy - c.y) < 0.6 * k) c.ret = false;
        if (c.ps < 1) c.ps = Math.min(1, c.ps + (1 - c.ps) * Math.min(1, dt * 7) + dt * 0.05);
        const K = c.ret ? 48 : 70, C = c.ret ? 10 : 7.5;
        c.vx += (K * (gx - c.x) - C * c.vx) * dt;
        c.vy += (K * (gy - c.y) - C * c.vy) * dt;
        c.va += (60 * (ga - c.a) - 5 * c.va) * dt;
        if (!c.signal && Math.abs(c.a - c.ha) > 12) c.va *= 0.8;
      } else if (c.state === 'stuck') {
        const [sx, sy, sa] = this.slotPos(ctx, c.slot, c.h);
        c.vx += (620 * (sx - c.x) - 30 * c.vx) * dt;
        c.vy += (620 * (sy - c.y) - 30 * c.vy) * dt;
        c.va += (420 * (sa - c.a) - 20 * c.va) * dt;
        if (!c.arrived && Math.hypot(sx - c.x, sy - c.y) < 0.7 * k) {
          c.arrived = true;
          sound.play('signal-clack');
          // the hit rocks the magnet
          M.va += (c.slot % 2 ? -1 : 1) * 70;
          M.vy += 1.5 * k;
        }
      } else if (c.state === 'drop') {
        c.vy += 150 * k * dt;                            // gravity
        c.vx += (60 * (G.envCx + (c.slot % 2 ? 0.35 : -0.35) * k - c.x) - 10 * c.vx) * dt;
        c.va += (80 * ((c.slot % 2 ? 3 : -3) - c.a) - 8 * c.va) * dt;
        // it narrows as it falls, so it's slimmer than the envelope by the time it reaches the mouth
        const yIn = G.mouth - G.sFit * c.h / 2;            // centre height where its foot meets the mouth
        const f = Math.min(1, Math.max(0, (c.y - c.y0) / Math.max(1, yIn - c.y0)));
        c.dsc = 1 - (1 - G.sFit) * (1 - (1 - f) * (1 - f));
        if (c.y - c.dsc * c.h / 2 > G.mouth + 2) {
          c.state = 'in';
          c.node.classList.add('is-in');
          s.envS.sv -= 1.6;
          sound.play('signal-slip');
        }
      }
      if (c.state !== 'in') {
        c.x += c.vx * dt; c.y += c.vy * dt; c.a += c.va * dt;
      }
    }

    // ---- envelope squash, pops, the letter
    const E = s.envS;
    E.sv += (-260 * E.sq - 14 * E.sv) * dt; E.sq += E.sv * dt;
    if (Math.abs(E.sq) < 1e-4 && Math.abs(E.sv) < 1e-3) { E.sq = 0; E.sv = 0; }
    E.pv += (220 * (1 - E.pop) - 15 * E.pv) * dt; E.pop += E.pv * dt;
    const P = s.pl;
    P.pv += (380 * (1 - P.pop) - 16 * P.pv) * dt; P.pop += P.pv * dt;
    // the letter: out with a little overshoot (it opens up past full size and settles),
    // back in briskly with none
    const Lt = s.lt;
    const lk = Lt.target ? 85 : 170;
    Lt.rv += (lk * (Lt.target - Lt.rise) - (Lt.target ? 12.5 : 26) * Lt.rv) * dt;
    Lt.rise += Lt.rv * dt;
    if (!Lt.target && Lt.rise < 0) { Lt.rise = 0; Lt.rv = 0; }
  },

  // -------------------------------------------------------------------------------------
  // draw: toy state + the enter / exit offsets from p (pure functions of p)
  // -------------------------------------------------------------------------------------
  render(ctx) {
    const s = ctx.s, G = s.G;
    if (!G) return;
    const { seg, spring, clamp } = ctx.utils;
    const p = s.p, k = G.k, M = s.mag;
    const shown = p > 0.005 && p < 0.985;

    // ---- magnet: it drops in bare from above (any stack it holds springs out of its tips once
    // it has landed) and lifts out at the end with the stack hanging off it, far enough to take
    // the stack's foot off stage too. On phones the text sits above the field, so a drop from
    // above the screen would pass behind the nav and the text: there it fades in just under the
    // text and drops from there, and on the way out it (and its stack) fades before its top
    // reaches the text's foot.
    const fall = G.mobile
      ? Math.max(1.5 * k, M.y - G.mh / 2 - (G.textBottom + 0.4 * k))
      : M.y + G.mh / 2 + 3 * k;
    const [mIn, mSq] = land(seg(p, 0.115, 0.2), fall, 1.6 * k);
    const mOut = ein(seg(p, 0.81, 0.9));
    // the idle "pick me up" hop (real time, only before the first touch)
    const ht = s.hopT >= 0 ? (s.time - s.hopT) / 0.42 : 1;
    const hop = ht < 1 ? Math.sin(Math.PI * ht) * (1 - 0.3 * ht) : 0;
    const mDy = mIn - mOut * Math.max(M.y + G.mh * 1.5 + 12 * k, fall + Math.max(0, s.below) + 2 * k);
    const mVis = p > 0.115 && shown;
    const sc = 1 + 0.05 * clamp(M.lift, -0.2, 1.2);
    const mx = M.x - G.mw / 2, my = M.y - G.mh / 2 + mDy - hop * 1.1 * k;
    const mFade = G.mobile && (p < 0.2 || mOut > 0)
      ? Math.min(clamp(seg(p, 0.115, 0.119)), clamp((M.y - G.mh / 2 + mDy - G.textBottom) / (1.5 * k)))
      : 1;
    const hopA = ht < 1 ? Math.sin(2 * Math.PI * ht) * 3 : 0;
    set(s.magBtn, 'transform', `translate3d(${px(mx)}, ${px(my)}, 0) rotate(${(M.a + hopA).toFixed(2)}deg) scale(${(sc * (1 + mSq * 0.5)).toFixed(3)}, ${(sc * (1 - mSq)).toFixed(3)})`);
    set(s.magBtn, 'opacity', mVis ? mFade.toFixed(3) : '0');
    const L = clamp(M.lift, 0, 1.2);
    const sdx = (0.3 + 1.6 * L) * k, sdy = (0.28 + 1.4 * L) * k;
    set(s.magSh, 'transform', `translate3d(${px(mx + sdx)}, ${px(my + sdy)}, 0) rotate(${M.a.toFixed(2)}deg) scale(${(sc + 0.03 * L).toFixed(3)})`);
    set(s.magSh, 'opacity', mVis ? mFade.toFixed(3) : '0');
    set(s.magShTight, 'opacity', (clamp(1 - L * 1.6) * 0.5).toFixed(3));
    // floor cast shadow: only while it stands on the floor; it shrinks while it hops
    const base = M.y + G.mh / 2 + mDy;
    const onFloor = clamp((base - (G.floorY + 0.4 * k)) / (1.4 * k)) * clamp(1 - L * 1.5);
    set(s.magFloor, 'transform', `translate3d(${px(mx)}, ${px(G.magBase - G.mh)}, 0) scale(${(1 - 0.25 * hop).toFixed(3)}, 1)`);
    set(s.magFloor, 'opacity', mVis ? (onFloor * (1 - 0.45 * hop)).toFixed(3) : '0');
    set(s.magShSoft, 'opacity', (clamp(L) * 0.32).toFixed(3));
    set(s.fieldSvg, 'opacity', s.fieldA.toFixed(3));
    const humming = s.fieldA > 0.02;
    if (humming !== s.humming) { s.humming = humming; ctx.root.classList.toggle('is-humming', humming); }

    // ---- envelope + the slot (letter, falling cards) ride together
    const eIn = spring(seg(p, 0.03, 0.095));
    const eOut = ein(seg(p, 0.84, 0.95));
    // the mail group sinks out far enough to take the letter (which stands taller) with it
    const envDy = (1 - eIn) * 3 * k + eOut * (G.vh - Math.min(G.envTop, G.ltTop) + 40);
    const E = s.envS;
    const eSc = (0.55 + 0.45 * eIn) * E.pop;
    set(s.env, 'transform', `translate3d(${px(G.envX - G.ew / 2)}, ${px(G.envBottom - G.eh + envDy + 0.045 * G.eh)}, 0) rotate(${ENV_ROT}deg) scale(${(eSc * (1 - E.sq * 0.25)).toFixed(4)}, ${(eSc * (1 + E.sq)).toFixed(4)})`);
    set(s.env, 'opacity', p > 0.03 && shown && !E.gone ? String(clamp(seg(p, 0.03, 0.05))) : '0');
    set(s.slot, 'transform', `translate3d(0, ${px(envDy)}, 0)`);

    // ---- letter: slim while it slides out of the envelope (r 0 → 0.6), then it opens up to
    // full size about its foot (r 0.45 → 1, overshooting with the spring). Its foot is above
    // the mouth before it's any wider than the envelope.
    // Scrolling back in with the letter out, it slides back out of the envelope once the envelope
    // has popped in (pure in p), so it is never see-through over the field
    const r = s.lt.rise * (p < 0.2 ? spring(seg(p, 0.065, 0.11), 7, 9) : 1);
    const lOut = 1 - Math.pow(1 - clamp(r / 0.6), 3);
    const lOpen = Math.max(0, (r - 0.45) / 0.55);
    const lsc = G.s0 + (1 - G.s0) * lOpen;
    const lyb = G.ltHid + (G.ltY - G.ltHid) * lOut;
    set(s.letter, 'transform', `translate3d(${px(G.envCx - G.lw / 2)}, ${px(lyb - G.lh)}, 0) rotate(${((1 - Math.min(1, r)) * -1.6 + 0.6).toFixed(2)}deg) scale(${lsc.toFixed(4)})`);
    // it comes and goes with the envelope (it's never on stage without it), always opaque: below
    // the mouth the slot hides it
    set(s.letter, 'opacity', r > 0.004 && shown && !E.gone ? '1' : '0');

    // ---- plane (after the fold) and its floor shadow
    const P = s.pl;
    if (P.stage > 0 && P.fly < 1) {
      const f = Math.max(0, P.fly);
      const q = f * f * (1.6 - 0.6 * f);                     // eases in, keeps speed
      const [a, b, c] = G.fly;
      const bx = (1 - q) * (1 - q) * a[0] + 2 * (1 - q) * q * b[0] + q * q * c[0];
      const by = (1 - q) * (1 - q) * a[1] + 2 * (1 - q) * q * b[1] + q * q * c[1];
      const rot = P.stage === 1 ? 0 : -3 - 9 * q;
      const psc = P.pop * (1 + 0.55 * q);
      set(s.plane, 'transform', `translate3d(${px(bx)}, ${px(by + envDy)}, 0) rotate(${rot.toFixed(2)}deg) scale(${psc.toFixed(3)})`);
      set(s.plane, 'opacity', shown ? '1' : '0');
      set(s.plane1, 'opacity', P.stage === 1 ? '1' : '0');
      set(s.plane2, 'opacity', P.stage === 2 ? '1' : '0');
      const hgt = clamp((G.envBottom - by) / (14 * k));
      set(s.planeSh, 'transform', `translate3d(${px(bx + hgt * 3 * k)}, ${px(G.envBottom + envDy)}, 0) scale(${(1 - 0.6 * hgt).toFixed(3)}, ${(1 - 0.4 * hgt).toFixed(3)})`);
      set(s.planeSh, 'opacity', shown ? (0.55 * (1 - hgt)).toFixed(3) : '0');
      // the dotted trail behind it
      s.trail.forEach((d, i) => {
        const qi = (i + 1) / (s.trail.length + 2);
        if (P.fly < 0 || q < qi) { set(d, 'opacity', '0'); return; }
        const tx = (1 - qi) * (1 - qi) * a[0] + 2 * (1 - qi) * qi * b[0] + qi * qi * c[0];
        const ty = (1 - qi) * (1 - qi) * (a[1] - G.eh * 0.45) + 2 * (1 - qi) * qi * b[1] + qi * qi * c[1];
        set(d, 'transform', `translate3d(${px(tx)}, ${px(ty + envDy)}, 0)`);
        set(d, 'opacity', (0.8 * clamp(1 - (q - qi) * 1.3)).toFixed(3));
      });
    } else {
      set(s.plane, 'opacity', '0');
      set(s.planeSh, 'opacity', '0');
      if (P.fly >= 1) s.trail.forEach((d) => set(d, 'opacity', '0'));
    }

    // ---- cards
    const dimK = 1 - 0.5 * clamp(s.dim);
    const tip = p < 0.2 && s.stack.length ? this.tipPos(ctx) : null;
    for (const c of s.cards) {
      if (!c.on) continue;
      let x = c.x, y = c.y, a = c.a, csc = 1, op = 1;
      if (c.state === 'free') {
        const t = spring(seg(p, c.inA, c.inA + 0.055));
        const o = ein(seg(p, c.outA, c.outA + 0.09));
        y += -(1 - t) * 3.2 * k + o * (G.vh - c.hy + c.h + 30);
        a += (1 - t) * c.spin + o * c.spin * 2.2;
        csc = (0.72 + 0.28 * t) * c.ps;
        op = clamp(seg(p, c.inA, c.inA + 0.018)) * dimK;
      } else if (c.state === 'stuck') {
        y += mDy;
        op = mVis ? mFade : 0;   // never without the magnet it hangs from
        if (tip) {
          // scrolling in: once the bare magnet has landed, the caught cards spring back out of its
          // pole tips to their places, one at a time (a small echo of the clack)
          const a0 = 0.152 + c.slot * 0.007;
          const e = spring(seg(p, a0, a0 + 0.02));
          x = tip[0] + (x - tip[0]) * e;
          y = tip[1] + mDy + (c.y - tip[1]) * e;
          a = M.a + (a - M.a) * e;
          csc = Math.max(0, e);
          if (p <= a0) op = 0;
        }
      } else if (c.state === 'drop') {
        csc = c.dsc;
      } else if (c.state === 'in') {
        op = 0;   // drop / in live inside the slot, which already carries the envelope's offset
      }
      if (!shown) op = 0;
      set(c.node, 'transform', `translate3d(${px(x - c.w / 2)}, ${px(y - c.h / 2)}, 0) rotate(${a.toFixed(2)}deg) scale(${csc.toFixed(3)})`);
      set(c.node, 'opacity', op.toFixed(3));
    }

    // ---- controls
    const kIn = seg(p, 0.16, 0.2), kOut = seg(p, 0.8, 0.835);
    const kOp = clamp(kIn * (1 - kOut));
    set(s.ctrl, 'opacity', kOp.toFixed(3));
    set(s.ctrl, 'transform', `translate3d(0, ${px((1 - spring(kIn)) * 1.2 * k + kOut * 1.2 * k)}, 0)`);
    set(s.againBox, 'opacity', kOp.toFixed(3));
  },
};
