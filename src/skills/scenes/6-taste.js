// Station 06 · taste  (global 0.748–0.900 · hold = local 0.2–0.8 = global 0.778–0.870)
// Owner: taste station agent. Only this file and 6-taste.css. Contract: ./README.md
//
// Toy, "wear your wits": a plain tee hangs on a brass peg. Pick a line, a typeface, the
// shirt colour and the ink, then print it: a squeegee pulls the ink into the chest, the
// shirt swings on its hanger and a swing tag pops out. Pick an ugly combination and a
// note says '…no.' and puts a better ink on.
//
// Beats (local p, pure functions of p):
//   0.02–0.08  the brass peg pops onto the wall
//   0.05–0.17  the tee drops in from above, catches on the peg, swings and settles
//   0.09–0.19  the palette steps in, one group at a time
//   0.20–0.80  hold: the toy is live
//   0.80–0.87  the palette steps out (last group first)
//   0.83–0.95  the tee is lifted off the peg and out of frame
//   0.92–0.98  the peg pops off the wall
// Toy time (only from the visitor's input, survives scrolling): slogan flip, dye crossfade,
// print (squeegee in, pull, lift, release swing, swing tag), swap (the printed tee is lifted
// away and a fresh one drops on), the '…no.' note.
//
// Sound cues (silent no-ops until /audio has them):
//   taste-flip      a quick paper flick as the slogan or the typeface flips over on the chest
//   taste-squeegee  a rubber squeegee dragged through ink across a mesh, ~0.7 s, wet, a little squeak at the end
//   taste-swing     a wooden hanger rocking on a brass peg: one soft wooden knock and a faint creak
//   taste-no        a dry "tsk" (or a pencil tapped twice on paper) as the '…no.' note pops up
import './6-taste.css';
import { createText, toyBox } from '../station.js';
import { sound } from '../../core/sound.js';

const TEE_ID = 'i-skills/tshirt-hanger';
// fractions of the tee image, measured from its alpha:
const PIVOT = { x: 0.4995, y: 0.0075 };   // inside top of the hook: where it rests on the peg
// left sleeve hem, near the underarm: where the swing tag's string is tied. The left side
// faces the palette, away from the text column, and the tag hangs mostly over the body.
const SLEEVE = { x: 0.15, y: 0.566 };
const PRINT_FALLBACK = { x: 0.33, y: 0.31, w: 0.34, h: 0.25 };
// the swing: impulses saturate (no hard wall); the shown angle is soft-limited too
const OM_MAX = 32;        // deg/s, ≈ ±6° of swing
const TH_SOFT = 7;        // deg, tanh limit on the shown tee angle
const TAG_OUT = 8;        // deg, soft limit on the tag swinging out (toward the palette)

const SLOGANS = [
  ['wear your', 'wits'],
  ['ship it.', 'then fix it.'],
  ['talk to', 'users'],
  ['rm -rf', 'doubts'],
  ['prospecting', 'sucks'],
  ['made in', 'indore'],
];
// ls = letter-spacing in em (canvas measureText ignores it, so it's added back by hand)
const TYPES = [
  { id: 'grot', name: 'grotesque', font: (s) => `800 ${s}px "Bricolage Grotesque Variable", "Bricolage Grotesque"`, lh: 0.9, ls: -0.035 },
  { id: 'serif', name: 'serif italic', font: (s) => `italic 400 ${s}px "Instrument Serif"`, lh: 0.92, ls: 0 },
  { id: 'mono', name: 'mono', font: (s) => `500 ${s}px "JetBrains Mono"`, lh: 1.12, ls: -0.02 },
];
const TEES = [
  { id: 'white', name: 'white', v: null },
  { id: 'sand', name: 'sand', v: '--floor' },
  { id: 'mint', name: 'mint', v: '--mint' },
  { id: 'orange', name: 'orange', v: '--orange' },
  { id: 'ink', name: 'charcoal', v: '--ink' },
];
const INKS = [
  { id: 'ink', name: 'charcoal', v: '--ink' },
  { id: 'green', name: 'green', v: '--wall' },
  { id: 'orange', name: 'orange', v: '--orange' },
  { id: 'mint', name: 'mint', v: '--mint' },
  { id: 'cream', name: 'cream', v: '--cream' },
];
// taste: inks that don't belong on a shirt, and what goes on instead
const NO = { white: ['cream', 'mint'], sand: ['cream', 'mint'], mint: ['mint', 'cream', 'orange'], orange: ['orange', 'mint'], ink: ['ink', 'green'] };
const BEST = { white: 'ink', sand: 'green', mint: 'ink', orange: 'cream', ink: 'orange' };

// toy timings, seconds
const T_FLIP = 0.5;
const T_DYE = 0.55;
const PR = { in: 0.26, pull: [0.26, 0.98], out: [0.98, 1.42], release: 0.98, tag: 1.2, done: 1.5 };
const SW = { lift: 0.42, reset: 0.46, drop: [0.5, 1.32], done: 1.32 };
const NOTE = { pop: 0.36, nudge: 0.85, out: [2.1, 2.45] };

const clock = () => performance.now() / 1000;
const hexRGB = (h) => { h = h.trim().replace('#', ''); if (h.length === 3) h = [...h].map((c) => c + c).join(''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); };

// A drop onto the peg: an accelerating fall, the hook catches (a small dip and bounce),
// the shirt swings and settles. t 0..1 → { y (px, ≤ 0 above), r (deg) }.
function dropPose(t, D, u) {
  if (t <= 0) return { y: -D, r: -4 };
  if (t >= 1) return { y: 0, r: 0 };
  if (t < 0.38) { const f = t / 0.38; return { y: -D * (1 - f * f), r: -4 }; }
  const k = (t - 0.38) / 0.62;
  const fade = 1 - k;
  return {
    y: 0.9 * u * Math.exp(-4.2 * k) * Math.sin(9.5 * k) * fade,
    r: -4 * Math.exp(-2.6 * k) * Math.cos(10.5 * k) * fade,
  };
}

export default {
  id: 'taste',
  crumb: '## taste',

  mount(ctx) {
    const { el } = ctx.utils;
    const root = ctx.root;
    const A = ctx.asset(TEE_ID);
    const S = (ctx.s = {
      p: 0, L: null, A, print: A.print || PRINT_FALLBACK,
      d: { s: 0, t: 0, tee: 'white', ink: 'orange' },
      shown: null,                 // design currently on the chest (ghost)
      printed: false, busy: false, used: false,
      a: { flip: -99, dye: -99, print: -99, swap: -99, note: -99, tag: -99 },
      dye: { from: null, to: null },
      ph: { th: 0, om: 0, ph: 0, pom: 0 },  // tee angle/velocity, tag angle/velocity (deg, deg/s)
      lastT: 0, timers: [], pendingNudge: null, brush: null, lastBrushPush: -1e9, lastSwingSound: 0,
      pBack: null, mask: false,
    });

    S.text = createText(ctx, {
      n: '06', kicker: 'taste', title: 'Good taste really matters to me.',
      // no-break spaces keep "jokes on them." together (no lone "them." on its own line)
      aside: 'it started with t-shirts that had jokes\u00a0on\u00a0them.',
      // '500+ sold in 7 months' is one fact: it wraps as a whole (no lone 'months'), and each
      // '·' is glued to the word after it, so a break never leaves a dot at a line's end
      proof: 'witty vogue ·\u00a0indore ·\u00a02014 ·\u00a0500+\u00a0sold\u00a0in\u00a07\u00a0months',
      hint: 'design a tee, then print it', side: 'right',
    });

    // colours from the tokens (for the taste maths); white is the tee's own off-white
    const cs = getComputedStyle(document.documentElement);
    const rgb = (v) => (v ? hexRGB(cs.getPropertyValue(v) || '#888') : [244, 244, 242]);
    S.rgb = { tee: {}, ink: {} };
    TEES.forEach((t) => { S.rgb.tee[t.id] = rgb(t.v); });
    INKS.forEach((t) => { S.rgb.ink[t.id] = rgb(t.v); });

    const img = (cls) => {
      const i = document.createElement('img');
      i.src = A.src; i.alt = ''; i.className = cls; i.decoding = 'async'; i.draggable = false;
      return i;
    };

    // ---------- the peg: a brass rosette on the wall (behind) and its knob (in front of the hook)
    S.plate = el('i', 'tt-plate');
    S.knob = el('i', 'tt-knob');

    // ---------- the hanging rig: everything that swings about the peg
    S.srig = el('div', 'tt-rig tt-rig--shadow');
    S.shadow = img('tt-shadow');
    S.srig.appendChild(S.shadow);

    S.rig = el('div', 'tt-rig');
    S.tee = el('div', 'tt-tee interactive');
    S.tee.setAttribute('aria-hidden', 'true');
    S.teeImg = img('tt-tee__img');
    S.tintA = el('i', 'tt-tint');
    S.tintB = el('i', 'tt-tint');
    S.sheen = img('tt-sheen');

    // the print box on the chest: layout marks, the floating design (ghost), the printed ink
    S.marks = el('div', 'tt-marks', '<i></i><i></i><i></i><i></i>');
    S.ghost = el('div', 'tt-box tt-ghost');
    S.gWin = el('div', 'tt-win');
    S.gIn = el('div', 'tt-in');
    S.gLines = el('p', 'tt-lines');
    S.gIn.appendChild(S.gLines); S.gWin.appendChild(S.gIn); S.ghost.appendChild(S.gWin);
    S.ink = el('div', 'tt-box tt-ink');
    S.iWin = el('div', 'tt-win');
    S.iIn = el('div', 'tt-in');
    S.iLines = el('p', 'tt-lines');
    S.iIn.appendChild(S.iLines); S.iWin.appendChild(S.iIn); S.ink.appendChild(S.iWin);

    // squeegee: oak handle, rubber blade, a bead of ink in front of the blade
    S.sq = el('div', 'tt-sq', '<i class="tt-sq__handle"></i><i class="tt-sq__blade"></i><i class="tt-sq__bead"></i>');
    S.bead = S.sq.querySelector('.tt-sq__bead');

    // swing tag on the left sleeve
    S.tag = el('div', 'tt-tag');
    S.tag.innerHTML = `<i class="tt-tag__str"></i><div class="tt-tag__card"><b class="tt-tag__n">1 of 1</b><span class="tt-tag__l mono">witty vogue</span><span class="tt-tag__l mono">'14 · indore</span></div>`;

    // the cloth: the photo, its dye and the printed ink, trimmed to the photo's own silhouette
    // (so the dye can cover the soft edge pixels without spilling past them)
    S.cloth = el('div', 'tt-cloth');
    S.cloth.append(S.teeImg, S.tintA, S.tintB, S.sheen, S.ink);
    S.tee.append(S.cloth, S.marks, S.ghost, S.sq, S.tag);
    S.rig.appendChild(S.tee);

    // ---------- the '…no.' note (two lines under it from the start, so layout() can measure it)
    S.note = el('div', 'tt-note');
    S.note.setAttribute('aria-hidden', 'true');
    S.note.innerHTML = '<p class="tt-note__no">…no.</p><p class="tt-note__sub mono">&gt; charcoal ink.<br>&gt; trust me.</p>';
    S.noteSub = S.note.querySelector('.tt-note__sub');

    // screen-reader status
    S.sr = el('p', 'tt-sr');
    S.sr.setAttribute('aria-live', 'polite');

    // ---------- the palette
    S.pal = el('div', 'tt-pal');
    const group = (cls, label) => {
      const g = el('div', `tt-g tt-g--${cls}`);
      // only the labelled sets are groups (type, tee, ink); the lone buttons are just buttons
      if (label) {
        g.setAttribute('role', 'group');
        const id = `tt-l-${cls}`;
        const l = el('p', 'tt-g__label mono');
        l.id = id; l.textContent = label;
        g.setAttribute('aria-labelledby', id);
        g.appendChild(l);
      }
      const row = el('div', 'tt-g__row');
      g.appendChild(row);
      S.pal.appendChild(g);
      return { g, row };
    };
    const btn = (cls, html, label) => {
      const b = el('button', `${cls} interactive`, html);
      b.type = 'button';
      if (label) b.setAttribute('aria-label', label);
      return b;
    };

    S.G = {};
    S.G.line = group('line', '');
    // accessible names start with the visible label (voice control: "click next line")
    S.lineBtn = btn('st-btn', '<span aria-hidden="true">↻</span> next line');
    S.G.line.row.appendChild(S.lineBtn);

    S.G.type = group('type', 'type');
    S.typeBtns = TYPES.map((t, i) => {
      const b = btn('st-chip tt-chip', `<span class="tt-chip__aa tt-f--${t.id}">Aa</span>`, `Aa ${t.name}`);
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => this.change(ctx, { t: i }));
      S.G.type.row.appendChild(b);
      return b;
    });

    S.G.tee = group('tee', 'tee');
    S.teeBtns = TEES.map((t) => {
      const b = btn('tt-sw tt-sw--tee', `<i class="tt-mini" style="--c:${t.v ? `var(${t.v})` : '#fbfaf6'}"></i>`, `${t.name} tee`);
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => this.change(ctx, { tee: t.id }));
      S.G.tee.row.appendChild(b);
      return b;
    });

    S.G.ink = group('ink', 'ink');
    S.inkBtns = INKS.map((t) => {
      const b = btn('tt-sw tt-sw--ink', `<i class="tt-tin" style="--c:var(${t.v})"></i>`, `${t.name} ink`);
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => this.change(ctx, { ink: t.id }));
      S.G.ink.row.appendChild(b);
      return b;
    });

    S.G.go = group('go', '');
    S.printBtn = btn('st-btn st-btn--go tt-print', 'print it');
    S.G.go.row.appendChild(S.printBtn);
    S.G.again = group('again', '');
    S.againBtn = btn('st-again tt-again', '↺ again', 'again: print another one');
    S.againBtn.hidden = true;
    S.G.again.row.appendChild(S.againBtn);
    S.groups = [S.G.line, S.G.type, S.G.tee, S.G.ink, S.G.go, S.G.again];

    root.append(S.plate, S.srig, S.rig, S.knob, S.note, S.pal, S.sr);
    root.style.setProperty('--tee', `url("${A.src}")`);

    // ---------- input
    S.lineBtn.addEventListener('click', () => this.change(ctx, { s: (S.d.s + 1) % SLOGANS.length }));
    S.printBtn.addEventListener('click', () => this.print(ctx));
    S.againBtn.addEventListener('click', () => this.again(ctx));
    S.tee.addEventListener('pointerdown', (e) => {
      const r = S.tee.getBoundingClientRect();
      const side = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);   // -1 left … 1 right
      this.push(ctx, side >= 0 ? 1 : -1, 0.6 + 0.4 * Math.min(1, Math.abs(side)));
      this.used(ctx);
    });
    // a mouse brushing across the shirt sets it swaying in the direction it moved
    // (at most one push per 120ms, so a fast pass is one nudge, not a pile of them)
    S.tee.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const t = e.timeStamp;
      if (S.brush && t - S.brush.t < 80 && t - S.lastBrushPush > 120) {
        const vx = (e.clientX - S.brush.x) / Math.max(8, t - S.brush.t);   // px/ms
        if (Math.abs(vx) > 0.7) {
          S.lastBrushPush = t;
          this.push(ctx, vx > 0 ? -1 : 1, Math.min(1, (Math.abs(vx) - 0.7) * 0.5 + 0.25));
        }
      }
      S.brush = { x: e.clientX, t };
    });
    S.tee.addEventListener('pointerleave', () => { S.brush = null; });

    // ---------- fabric mask: only the shirt takes the dye, never the hanger. It's made
    // when the page is idle (or on the station's first enter, whichever comes first).
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 1500));
    idle(() => this.startMask(ctx), { timeout: 5000 });

    this.layout(ctx);
    this.setDesign(ctx, true);
    addEventListener('film:resize', () => { this.layout(ctx); this.setDesign(ctx, true); this.render(ctx); });
    // the slogan is fitted with canvas metrics, so re-fit once the three faces are in
    const relayout = () => { this.layout(ctx); this.setDesign(ctx, true); this.render(ctx); };
    document.fonts?.ready.then(relayout);
    if (document.fonts?.load) Promise.all(TYPES.map((t) => document.fonts.load(t.font(24), 'Aa'))).then(relayout, () => {});
  },

  startMask(ctx) {
    const S = ctx.s;
    if (S.mask) return;
    S.mask = true;
    this.fabricMask(S.A.src).then((url) => {
      if (!url) return;   // no mask, no dye: better a white tee than a dyed hanger
      S.tee.style.setProperty('--fab', `url("${url}")`);
      S.tee.classList.add('has-fab');
    });
  },

  // The tee image's fabric as an alpha mask (low-saturation pixels: the cotton, not the oak
  // hanger or the brass hook). Most of the shirt is plain cotton, so it's worked out on a
  // half-size canvas (a quarter of the pixels) and stretched back up; the outer edge is
  // trimmed by the photo's own alpha (.tt-cloth). Only where the oak hanger meets the cloth
  // does the edge show (a stretched half-size mask leaves a pale saw-tooth of undyed cotton
  // at the hanger tips on a dark tee), so that small box is redone at full size.
  async fabricMask(src) {
    try {
      const im = new Image();
      im.src = src;
      await im.decode();
      const W = im.naturalWidth, H = im.naturalHeight;
      const e0 = 0.16, e1 = 0.3;
      const canvas = (w, h) => {
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        return [c, c.getContext('2d', { willReadFrequently: true })];
      };
      // pixels → mask alpha, in place. `cut`: the row (in this canvas) above which nothing is
      // fabric. Returns the box of non-cotton pixels below the cut, or null.
      const pass = (g, w, h, cut) => {
        const data = g.getImageData(0, 0, w, h);
        const a = data.data;
        let x0 = w, y0 = h, x1 = -1, y1 = -1;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const j = (y * w + x) * 4;
            const mx = Math.max(a[j], a[j + 1], a[j + 2]), mn = Math.min(a[j], a[j + 1], a[j + 2]);
            const sat = mx ? (mx - mn) / mx : 0;
            let m = 0;
            if (y >= cut && a[j + 3] >= 3) {
              let t = Math.min(1, Math.max(0, (sat - e0) / (e1 - e0)));
              t = t * t * (3 - 2 * t);
              m = 1 - t;
              if (sat > e0) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
            }
            a[j] = a[j + 1] = a[j + 2] = 255;
            a[j + 3] = Math.round(255 * m);
          }
        }
        g.putImageData(data, 0, 0);
        return x1 < 0 ? null : { x0, y0, x1, y1 };
      };
      const cutAt = 0.14;   // nothing above the shoulders is fabric
      const w = Math.round(W / 2), h = Math.round(H / 2);
      const [hc, hg] = canvas(w, h);
      hg.drawImage(im, 0, 0, w, h);
      const box = pass(hg, w, h, Math.round(h * cutAt));
      const [c, g] = canvas(W, H);
      g.imageSmoothingQuality = 'high';
      g.drawImage(hc, 0, 0, W, H);
      if (box) {
        const X0 = Math.max(0, box.x0 * 2 - 8), Y0 = Math.max(0, box.y0 * 2 - 8);
        const X1 = Math.min(W, box.x1 * 2 + 10), Y1 = Math.min(H, box.y1 * 2 + 10);
        const [rc, rg] = canvas(X1 - X0, Y1 - Y0);
        rg.drawImage(im, X0, Y0, X1 - X0, Y1 - Y0, 0, 0, X1 - X0, Y1 - Y0);
        pass(rg, X1 - X0, Y1 - Y0, Math.round(H * cutAt) - Y0);
        g.clearRect(X0, Y0, X1 - X0, Y1 - Y0);
        g.drawImage(rc, X0, Y0);
      }
      const blob = await new Promise((res) => c.toBlob(res));
      return blob ? URL.createObjectURL(blob) : null;
    } catch {
      return null;
    }
  },

  // ---------- px layout from the viewport only (mount, resize, fonts ready)
  layout(ctx) {
    const S = ctx.s;
    const B = toyBox(ctx, 'right');
    const { u, mobile: mob, vw, vh, floorY: hz } = B;
    const fl = (vw - 100 * u) / 2;
    const asp = S.A.aspect || S.A.w / S.A.h;
    const L = { u, mob, vw, vh, hz, fl };
    const px = (n) => `${n.toFixed(1)}px`;
    const tw0 = Math.max(88, 6.1 * u);           // the swing tag's width on desktop

    if (!mob) {
      L.sw = Math.max(44, 3.2 * u);              // swatch button
      L.gap = Math.max(3, 0.45 * u);
      L.palX = B.x;
      L.palW = 5 * L.sw + 4 * L.gap;
      // the tee stays clear of the text column (54u), swinging included: at the most it
      // swings ≈6.5°, which moves the right sleeve tip ≈0.075·Wt (≈1.8u) toward the text
      const lim = fl + 49.5 * u;
      const top = Math.max(B.y, 92);
      // the swing tag hangs off the left sleeve, toward the palette: its outer foot stays
      // right of L.wall, 8px past the end of the ink shelf (render() soft-limits its swing
      // against it). On a narrow desktop the tee moves right, shrinking a little, until the
      // tag hangs at least 10px clear of that line at rest
      L.wall = L.palX + L.palW + L.gap + 7 + 8;
      const fit = (x0) => {
        L.Ht = Math.min(36 * u, (lim - x0) / asp, hz - 3.2 * u - top);
        L.Wt = L.Ht * asp;
        L.teeX = (x0 + lim) / 2 - L.Wt / 2;
        return L.teeX + SLEEVE.x * L.Wt - tw0 / 2 - (L.wall + 10);
      };
      let x0 = L.palX + L.palW + 2.6 * u;
      for (let i = 0, d = fit(x0); i < 6 && d < -0.5; i++, d = fit(x0)) x0 -= d / (1 - SLEEVE.x);
      L.teeY = hz - 3.2 * u - L.Ht;
    } else {
      // centred stack under the text: tee, then [line + type], tee colours (both on the wall),
      // ink tins and print (on the floor)
      L.sw = 44; L.gap = 4;
      const tb = S.text.box;
      const textBottom = tb.offsetTop + tb.offsetHeight;
      L.top = Math.min(B.y, Math.max(textBottom + 26, vh * 0.27));
      // fits [line + type] and the tee colours above the horizon, and the whole stack on screen
      L.Ht = Math.max(140, Math.min(300, hz - 10 - (44 + 8 + 44 + 4) - L.top, vh * 0.95 - L.top - 214));
      L.Wt = L.Ht * asp;
      L.teeX = vw / 2 - L.Wt / 2;
      L.teeY = L.top;
    }
    L.pvx = PIVOT.x * L.Wt; L.pvy = PIVOT.y * L.Ht;
    L.pivX = L.teeX + L.pvx; L.pivY = L.teeY + L.pvy;
    // desktop: dropped in from above the frame. Phone: the text sits right above the shirt,
    // so it drops (and is lifted) only from just above the peg: into the room under the
    // proof line (the hint below it is hidden while the shirt moves), popping in with a
    // small spring scale. It stays solid; only the first/last fifth of the fall fades.
    if (mob) {
      const pr = S.text.box.querySelector('.st-proof');
      const tb = S.text.box;
      const proofBottom = pr ? tb.offsetTop + pr.offsetTop + pr.offsetHeight : L.top - 40;
      L.fall = Math.max(28, Math.min(L.Ht * 0.18, L.top - proofBottom - 4));
    } else {
      L.fall = L.pivY + L.Ht + 60;
    }

    // rig + tee
    Object.assign(S.rig.style, { left: px(L.pivX), top: px(L.pivY) });
    const sdx = mob ? 7 : 1.5 * u, sdy = mob ? 5 : 1.1 * u;
    Object.assign(S.srig.style, { left: px(L.pivX + sdx), top: px(L.pivY + sdy) });
    for (const n of [S.tee, S.shadow]) Object.assign(n.style, { left: px(-L.pvx), top: px(-L.pvy), width: px(L.Wt), height: px(L.Ht) });
    S.shadow.style.setProperty('--sb', `${mob ? 7 : Math.max(8, 1.1 * u)}px`);

    // peg
    const pr = mob ? 11 : Math.max(10, 1.15 * u);  // rosette radius
    const kr = mob ? 6.5 : Math.max(6, 0.66 * u);  // knob radius
    L.kr = kr;
    Object.assign(S.plate.style, { left: px(L.pivX - pr), top: px(L.pivY + kr * 0.55 - pr), width: px(pr * 2), height: px(pr * 2) });
    Object.assign(S.knob.style, { left: px(L.pivX - kr), top: px(L.pivY + kr * 0.55 - kr), width: px(kr * 2), height: px(kr * 2) });

    // print box on the chest (tee px)
    const P = S.print;
    L.bw = P.w * 1.2 * L.Wt; L.bh = P.h * 1.04 * L.Ht;
    L.bx = (P.x + P.w / 2) * L.Wt - L.bw / 2; L.by = P.y * L.Ht;
    for (const n of [S.ghost, S.ink, S.marks]) Object.assign(n.style, { left: px(L.bx), top: px(L.by), width: px(L.bw), height: px(L.bh) });
    S.marks.style.setProperty('--m', px(Math.max(6, L.bw * 0.09)));
    // the reveal windows are a little larger than the box so glyph overhangs aren't clipped
    L.winPadX = L.bw * 0.08; L.winPadY = L.bh * 0.12;
    L.winH = L.bh + 2 * L.winPadY;
    for (const n of [S.gWin, S.iWin]) Object.assign(n.style, { left: px(-L.winPadX), top: px(-L.winPadY), width: px(L.bw + 2 * L.winPadX), height: px(L.winH) });

    // squeegee
    L.sqW = L.bw * 1.32; L.sqH = Math.max(11, L.bw * 0.17);
    Object.assign(S.sq.style, { left: px(L.bx - (L.sqW - L.bw) / 2), top: px(L.by), width: px(L.sqW), height: px(L.sqH) });
    L.sqY0 = -L.sqH - 0.15 * u;                 // blade on the top edge of the print
    L.sqY1 = L.bh - L.sqH + 0.35 * u;           // blade past the bottom edge

    // swing tag (left sleeve). Phone: sized to the shirt, and short enough to stay clear of
    // the first palette row just under the hem (those buttons sit above the shirt, so a long
    // tag would slide under them). On a small phone the card goes compact: tighter padding,
    // its mono lines down to 7px, never narrower than 'witty vogue' needs.
    let tw = tw0, str = Math.max(12, 1.3 * u), tfs = Math.max(11, 0.118 * tw), compact = false;
    if (mob) {
      str = Math.max(7, Math.min(12, 0.06 * L.Ht));
      // from the knot to 9px above the first row (the swing and the print's stretch are ≤ ~5px)
      const room = L.Ht + 8 - 9 - SLEEVE.y * L.Ht - str;
      // the card's height (see .tt-tag__card): padding, '1 of 1' and its rule, two mono lines
      const full = (w, fs) => 0.75 * w + 1 + 2.6 * fs;
      const tight = (w, fs) => 0.64 * w + 1 + 2.4 * fs;
      const fsOf = (w) => Math.max(7, Math.min(11, 0.131 * w));
      tw = Math.min(84, 0.5 * L.Wt); tfs = 11;
      if (full(tw, tfs) > room) {
        compact = true;
        tw = Math.max(48, tw);
        while (tw > 48 && tight(tw, fsOf(tw)) > room) tw -= 1;
        tfs = fsOf(tw);
      }
    }
    Object.assign(S.tag.style, { left: px(SLEEVE.x * L.Wt - tw / 2), top: px(SLEEVE.y * L.Ht), width: px(tw) });
    S.tag.style.setProperty('--tw', px(tw));
    S.tag.style.setProperty('--str', px(str));
    S.tag.style.setProperty('--tfs', px(tfs));
    S.tag.classList.toggle('is-compact', compact);
    // desktop: the card's outer (lower-left) corner, from the knot: for render()'s limit
    L.tag = null;
    if (!mob) {
      const h = S.tag.offsetHeight || str + 0.75 * tw + 1 + 2.6 * tfs;   // string + card
      L.tag = { kx: SLEEVE.x * L.Wt - L.pvx, ky: SLEEVE.y * L.Ht - L.pvy, R: Math.hypot(tw / 2, h), b: Math.atan2(tw / 2, h) };
    }

    // note: pinned on the shirt's lower right, clear of the print
    let nx = L.teeX + L.Wt * (mob ? 0.5 : 0.56);
    let ny = L.teeY + L.Ht * (mob ? 0.6 : 0.62);
    S.note.classList.remove('is-compact');
    if (mob) {
      // phone: its foot stays 6px above the first palette row under the hem (+2px for its
      // tilt). On a small phone that lifts it level with the print: there it goes compact
      // and steps right of the print, as far as the screen allows
      const foot = L.teeY + L.Ht + 8 - 6 - 2;
      const printB = L.teeY + L.by + L.bh;
      if (foot - (S.note.offsetHeight || 84) < printB - 2) S.note.classList.add('is-compact');
      ny = Math.min(ny, foot - (S.note.offsetHeight || 70));
      if (ny < printB) nx = Math.max(nx, Math.min(vw - 12 - (S.note.offsetWidth || 112), L.teeX + L.bx + L.bw + 4));
    }
    S.note.style.setProperty('--nmax', px(Math.max(120, (mob ? vw - 16 : fl + 53 * u) - nx)));
    Object.assign(S.note.style, { left: px(nx), top: px(ny) });

    // ---------- palette groups
    const ctl = S.pal.style;
    ctl.setProperty('--sw', px(L.sw));
    ctl.setProperty('--gap', px(L.gap));
    ctx.root.classList.toggle('tt--mob', mob);
    const at = (g, x, y, w) => { Object.assign(g.g.style, { left: px(x), top: px(y), width: w ? px(w) : '' }); };
    if (!mob) {
      // a column left of the tee, centred on the shirt's body: the mini tees hang from a
      // brass rail, the ink tins stand on an oak shelf
      const lab = Math.max(18, 1.5 * u), gp = Math.max(14, 1.5 * u);
      const shelf = Math.max(13, 1.05 * u);   // shelf height below the tins' row
      const H = 44 + (lab + 44) + (lab + L.sw) * 2 + shelf + 44 + 4 * gp;
      let y = Math.max(Math.max(B.y, 96), Math.min(L.teeY + L.Ht * 0.56 - H / 2, hz - 1.5 * u - H));
      L.gy = [];
      at(S.G.line, L.palX, y, L.palW); L.gy.push(y); y += 44 + gp;
      at(S.G.type, L.palX, y, L.palW); L.gy.push(y); y += lab + 44 + gp;
      at(S.G.tee, L.palX, y, L.palW); L.gy.push(y); y += lab + L.sw + gp;
      at(S.G.ink, L.palX, y, L.palW); L.gy.push(y); y += lab + L.sw + shelf + gp;
      at(S.G.go, L.palX, y); L.gy.push(y);
      at(S.G.again, L.palX + 6, y);
      S.pal.style.setProperty('--lab', px(lab));
      S.pal.style.setProperty('--shelf', px(shelf));
    } else {
      const rw = 5 * L.sw + 4 * L.gap;
      const lw = S.lineBtn.offsetWidth || 110, cw = S.typeBtns[0].offsetWidth || 52;
      const aw = lw + 10 + 3 * cw + 2 * 6;
      let y = L.teeY + L.Ht + 8;
      at(S.G.line, vw / 2 - aw / 2, y);
      at(S.G.type, vw / 2 - aw / 2 + lw + 10, y); y += 44 + 6;
      at(S.G.tee, vw / 2 - rw / 2, y, rw); y += L.sw + 8;
      at(S.G.ink, vw / 2 - rw / 2, Math.max(y, hz + 4), rw); y = Math.max(y, hz + 4) + L.sw + 12;
      const pw = S.printBtn.offsetWidth || 96;
      at(S.G.go, vw / 2 - pw / 2, y);
      // "again" is cream text: keep it on the wall, right of the shirt's hem (the swing
      // tag hangs on the left)
      const gw = S.againBtn.offsetWidth || 70;
      at(S.G.again, Math.min(vw - 16 - gw, L.teeX + 0.84 * L.Wt + 8), L.teeY + L.Ht - 44);
    }
    S.L = L;
  },

  // ---------- the design → DOM (text, type, colours, sizes, pressed states)
  setDesign(ctx, instant = false) {
    const S = ctx.s, L = S.L, d = S.d;
    if (!L) return;
    const T = TYPES[d.t];
    const lines = SLOGANS[d.s];
    // fit the two lines into the chest box
    const m = (S.mctx ||= document.createElement('canvas').getContext('2d'));
    m.font = T.font(100);
    let w = 0;
    for (const l of lines) w = Math.max(w, m.measureText(l).width + T.ls * 100 * (l.length - 1));
    // mono runs wide, so it may spread a little past the crop marks; on phones the print
    // never drops below 13px (it still always fits inside the reveal window)
    const bw = L.bw * (T.id === 'mono' ? 1.15 : 1);
    const fit = Math.min((bw * 0.92) / w * 100, (L.bh * 0.86) / (lines.length * T.lh));
    const fs = Math.min(((L.bw + 2 * L.winPadX) * 0.97) / w * 100, Math.max(L.mob ? 13 : 0, fit));
    const html = lines.map((l) => `<span>${l.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</span>`).join('');
    for (const n of [S.gLines, S.iLines]) {
      if (n.__html !== html) { n.innerHTML = html; n.__html = html; }
      n.className = `tt-lines tt-f--${T.id}`;
      n.style.fontSize = `${fs.toFixed(2)}px`;
    }
    // ink + blend: translucent ink (multiply, the fabric shows through) when it's darker
    // than the shirt in every channel; otherwise an opaque ink, like plastisol on a dark tee
    const ink = INKS.find((i) => i.id === d.ink), tee = TEES.find((t) => t.id === d.tee);
    const ir = S.rgb.ink[d.ink], tr = S.rgb.tee[d.tee];
    const mult = ir.every((c, i) => c <= tr[i] + 8);
    S.tee.style.setProperty('--inkc', `var(${ink.v})`);
    S.tee.classList.toggle('is-opaque', !mult);
    S.tee.classList.toggle('is-dark', d.tee === 'ink');
    // the shirt colour: crossfade between two multiply layers
    if (S.dye.to !== d.tee) {
      S.dye.from = instant ? d.tee : S.dye.to ?? d.tee;
      S.dye.to = d.tee;
      const c = (id) => { const t = TEES.find((x) => x.id === id); return t.v ? `var(${t.v})` : 'transparent'; };
      S.tintA.style.background = c(S.dye.from);
      S.tintB.style.background = c(S.dye.to);
      S.a.dye = instant ? -99 : clock();
    }
    S.typeBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(i === d.t)));
    S.teeBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(TEES[i].id === d.tee)));
    S.inkBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(INKS[i].id === d.ink)));
    S.chest = `${lines.join(' ')}, ${T.name}, ${ink.name} ink on ${/^[aeiou]/.test(tee.name) ? 'an' : 'a'} ${tee.name} tee`;
  },

  used(ctx) {
    const S = ctx.s;
    if (!S.used) { S.used = true; S.text.done(); }
  },

  later(ctx, sec, fn) {
    const S = ctx.s;
    const id = setTimeout(() => { S.timers = S.timers.filter((x) => x !== id); fn(); }, sec * 1000);
    S.timers.push(id);
    return id;
  },

  // a cue from a timer: only while the station is on stage (no creak over another station)
  cue(ctx, name) {
    if (ctx.root.classList.contains('is-active')) sound.play(name);
  },

  // a push on the hanging shirt: dir +1 swings the hem left, -1 right. Pushes saturate:
  // pushing further the way it already leans does less and less, and the speed is capped,
  // so a brisk pass gives a fuller swing, never a slam into a stop
  push(ctx, dir, k = 1) {
    const S = ctx.s, ph = S.ph;
    if (S.a.swap > 0 && clock() - S.a.swap < SW.done) return;
    const along = Math.sign(ph.th) === dir ? Math.max(0, 1 - Math.abs(ph.th) / 6.5) : 1;
    ph.om = Math.max(-OM_MAX, Math.min(OM_MAX, ph.om + dir * 30 * k * along));
    ph.pom -= dir * 26 * k;
    const now = clock();
    if (k > 0.45 && now - S.lastSwingSound > 0.7) { S.lastSwingSound = now; sound.play('taste-swing'); }
  },

  // ---------- a design change from the palette
  change(ctx, patch) {
    const S = ctx.s;
    this.used(ctx);
    if (S.busy) return;
    if (S.printed) {
      // a new design needs a fresh shirt: swap it, then apply the change
      this.swap(ctx, () => this.apply(ctx, patch));
      return;
    }
    this.apply(ctx, patch);
  },

  apply(ctx, patch) {
    const S = ctx.s, d = S.d;
    const flip = ('s' in patch && patch.s !== d.s) || ('t' in patch && patch.t !== d.t);
    Object.assign(d, patch);
    if (flip) { S.a.flip = clock(); this.cue(ctx, 'taste-flip'); }
    if (S.pendingNudge) { clearTimeout(S.pendingNudge); S.timers = S.timers.filter((x) => x !== S.pendingNudge); S.pendingNudge = null; }
    this.setDesign(ctx);
    this.render(ctx);
    if (NO[d.tee].includes(d.ink)) this.no(ctx);
    else S.sr.textContent = `on the chest: ${S.chest}.`;
  },

  // taste: '…no.', then a better ink
  no(ctx, then) {
    const S = ctx.s;
    if (S.pendingNudge) { clearTimeout(S.pendingNudge); S.timers = S.timers.filter((x) => x !== S.pendingNudge); S.pendingNudge = null; }
    const best = INKS.find((i) => i.id === BEST[S.d.tee]);
    S.noteSub.innerHTML = `&gt; ${best.name} ink.<br>&gt; trust me.`;
    S.a.note = clock();
    this.cue(ctx, 'taste-no');
    S.sr.textContent = `…no. ${best.name} ink, trust me.`;
    const nudge = () => {
      S.pendingNudge = null;
      if (S.printed) return;
      if (NO[S.d.tee].includes(S.d.ink)) { S.d.ink = best.id; this.setDesign(ctx); this.render(ctx); }
      then?.();
    };
    S.pendingNudge = this.later(ctx, then ? NOTE.nudge * 0.75 : NOTE.nudge, nudge);
  },

  // ---------- print it
  print(ctx) {
    const S = ctx.s;
    this.used(ctx);
    if (S.busy || S.printed) return;
    if (NO[S.d.tee].includes(S.d.ink)) {
      S.busy = true;
      this.no(ctx, () => { S.busy = false; this.print(ctx); });
      return;
    }
    if (S.pendingNudge) return;
    S.busy = true;
    S.a.print = clock();
    S.printBtn.setAttribute('aria-disabled', 'true');
    this.later(ctx, PR.pull[0], () => this.cue(ctx, 'taste-squeegee'));
    // released, the shirt swings away from the text first (hem left), then settles
    this.later(ctx, PR.release, () => {
      S.ph.om = Math.min(OM_MAX, S.ph.om + 30); S.ph.pom -= 26;
      S.lastSwingSound = clock();
      this.cue(ctx, 'taste-swing');
    });
    // the tag pops out of the left sleeve and swings in over the shirt's side
    // (phone: a softer kick, the room under the hem is only a few px more than the tag)
    this.later(ctx, PR.tag, () => { S.a.tag = clock(); S.ph.ph = S.L.mob ? -10 : -20; S.ph.pom = 0; });
    this.later(ctx, PR.done, () => {
      S.printed = true;
      S.busy = false;
      const focus = document.activeElement === S.printBtn;
      S.printBtn.hidden = true;
      S.printBtn.removeAttribute('aria-disabled');
      S.againBtn.hidden = false;
      if (focus) S.againBtn.focus({ preventScroll: true });
      S.sr.textContent = `printed: ${S.chest}. 1 of 1, witty vogue '14.`;
    });
    this.render(ctx);
  },

  // ---------- another one: lift the printed tee away, drop a fresh one on the peg
  again(ctx) {
    const S = ctx.s;
    if (S.busy || !S.printed) return;
    this.swap(ctx);
  },

  swap(ctx, mid) {
    const S = ctx.s;
    S.busy = true;
    S.a.swap = clock();
    const focus = document.activeElement === S.againBtn;
    this.later(ctx, SW.reset, () => {
      S.printed = false;
      S.a.print = -99; S.a.tag = -99;
      S.ph.th = 0; S.ph.om = 0; S.ph.ph = 0; S.ph.pom = 0;
      S.printBtn.hidden = false;
      S.againBtn.hidden = true;
      if (focus) S.printBtn.focus({ preventScroll: true });
      S.sr.textContent = 'a fresh tee on the peg.';
      if (mid) mid(); else this.render(ctx);
    });
    this.later(ctx, SW.drop[0] + (SW.drop[1] - SW.drop[0]) * 0.4, () => this.cue(ctx, 'taste-swing'));
    this.later(ctx, SW.done, () => { S.busy = false; });
  },

  update(p, ctx) {
    const S = ctx.s;
    S.p = p;
    S.pBack = null;
    S.text.update(p);
    this.render(ctx);
  },

  enter(ctx) {
    const S = ctx.s;
    if (!S) return;
    this.startMask(ctx);
    // back on stage at the moment we left (update() follows when p has moved since)
    if (S.pBack != null) { S.p = S.pBack; S.pBack = null; S.text.update(S.p); this.render(ctx); }
  },

  // The engine can skip the pads in one frame (Home/End, a focus jump, the index menu), so
  // the last update may have been mid-hold. Settle at the nearer end: nothing is live or
  // focusable off stage, the note is dropped, and the layer is hidden (render() only ever
  // writes 'hidden' or 'inherit' for visibility, so the scene layer's hidden always wins).
  leave(ctx) {
    const S = ctx.s;
    if (!S) return;
    S.lastT = 0;
    S.a.note = -99;
    if (S.p > 0 && S.p < 1) {
      S.pBack = S.p;
      S.p = S.p > 0.5 ? 1 : 0;
      S.text.update(S.p);
    }
    this.render(ctx);
  },

  tick(time, ctx) {
    const S = ctx.s;
    if (!S?.L) return;
    const now = clock();
    const dt = Math.min(1 / 30, Math.max(0, now - (S.lastT || now)));
    S.lastT = now;
    // the shirt on its peg: a damped pendulum; the tag hangs off it, a little behind
    const ph = S.ph;
    if (dt > 0 && (Math.abs(ph.th) > 0.002 || Math.abs(ph.om) > 0.002 || Math.abs(ph.ph) > 0.002 || Math.abs(ph.pom) > 0.002)) {
      // no hard clamp: the pushes saturate (push()) and the shown angle is soft-limited (render())
      const acc = -26 * ph.th - 2.1 * ph.om;
      ph.om += acc * dt;
      ph.th += ph.om * dt;
      const pacc = -42 * ph.ph - 2.6 * ph.pom - 0.9 * acc;
      ph.pom += pacc * dt;
      ph.ph = Math.max(-60, Math.min(60, ph.ph + ph.pom * dt));
    }
    this.render(ctx, now);
  },

  // ---------- one place that writes every style: p-driven poses + toy time
  render(ctx, now = clock()) {
    const S = ctx.s, L = S.L;
    if (!L) return;
    const { seg, clamp, lerp, spring, easeOut, easeInOut } = ctx.utils;
    const p = S.p, u = L.u;
    const f2 = (n) => n.toFixed(2);
    const put = (node, prop, v) => { const k = `__${prop}`; if (node[k] !== v) { node[k] = v; node.style[prop] = v; } };
    // shown = 'inherit', never 'visible': off stage the scene layer is hidden and must win
    const vis = (on) => (on ? 'inherit' : 'hidden');

    // ---- peg
    const pegIn = spring(seg(p, 0.02, 0.08), 7, 12);
    const pegOut = easeInOut(seg(p, 0.92, 0.98));
    const pegS = Math.max(0, pegIn * (1 - pegOut));
    const pegT = `scale(${pegS.toFixed(3)})`;
    put(S.plate, 'transform', pegT); put(S.knob, 'transform', pegT);
    const pegV = vis(pegS > 0.001);
    put(S.plate, 'visibility', pegV); put(S.knob, 'visibility', pegV);

    // ---- the hanging rig: enter drop, exit lift (p) + swap (toy)
    const din = dropPose(seg(p, 0.05, 0.17), L.fall, u);
    const e = seg(p, 0.83, 0.95);
    const yOut = e <= 0 ? 0 : -L.fall * Math.pow(e, 2.4) + 0.7 * u * Math.sin(Math.PI * Math.min(1, e / 0.28)) * (1 - e);
    const rOut = 5 * easeInOut(e);
    let yS = 0, rS = 0;
    const ws = now - S.a.swap;
    if (ws >= 0 && ws < SW.done) {
      if (ws < SW.lift) {
        const k = ws / SW.lift;
        yS = -L.fall * Math.pow(k, 2.2) + 0.6 * u * Math.sin(Math.PI * Math.min(1, k / 0.3)) * (1 - k);
        rS = -6 * k;
      } else if (ws < SW.drop[0]) { yS = -L.fall; rS = -4; }
      else { const dd = dropPose(seg(ws, SW.drop[0], SW.drop[1]), L.fall, u); yS = dd.y; rS = dd.r; }
    }

    // ---- print (toy time)
    const s = now - S.a.print;
    const printing = s >= 0 && s < PR.out[1];
    // the print has landed once the squeegee is off (S.printed only flips at PR.done, a few
    // frames later): from then on it's ink in the fabric, never the floating design again.
    // A swap resets a.print, so a fresh tee starts blank.
    const landed = S.printed || (S.a.print > S.a.swap && s >= PR.out[1]);
    let reveal = landed ? 1 : 0, sqT = '', sqO = 0, beadS = 1, stretch = 0, push = 0, marksO = landed ? 0 : 1;
    if (printing) {
      const kin = seg(s, 0, PR.in);
      const kp = easeInOut(seg(s, PR.pull[0], PR.pull[1]));
      const ko = seg(s, PR.out[0], PR.out[1]);
      const sIn = spring(kin, 6, 11);
      const y = lerp(L.sqY0, L.sqY1, kp) - (1 - sIn) * 2.4 * u - easeInOut(ko) * 5 * u;
      const x = easeInOut(ko) * 4 * u;
      const r = (1 - sIn) * -9 + easeInOut(ko) * 12;
      sqT = `translate3d(${f2(x)}px, ${f2(y)}px, 0) rotate(${f2(r)}deg)`;
      sqO = clamp(kin * 3) * (1 - easeInOut(seg(ko, 0.35, 1)));
      beadS = 1 - 0.75 * kp;
      const blade = lerp(L.sqY0, L.sqY1, kp) + L.sqH;
      reveal = clamp(blade / L.bh);
      if (s >= PR.pull[1]) reveal = 1;
      stretch = 0.32 * u * Math.sin(Math.PI * seg(s, PR.pull[0], PR.pull[1]));
      push = 0.9 * Math.sin(Math.PI * seg(s, PR.pull[0], PR.pull[1]));
      marksO = 1 - clamp(kin * 2);
    }
    put(S.sq, 'transform', sqT || 'translate3d(0, -9999px, 0)');
    put(S.sq, 'opacity', sqO.toFixed(3));
    put(S.bead, 'transform', `scaleY(${beadS.toFixed(3)})`);
    put(S.marks, 'opacity', marksO.toFixed(3));

    // reveal windows: the ink appears behind the blade, the floating design goes into the shirt
    const H = L.winH, rv = reveal;
    put(S.iWin, 'transform', `translate3d(0, ${f2(-(1 - rv) * H)}px, 0)`);
    put(S.iIn, 'transform', `translate3d(0, ${f2((1 - rv) * H)}px, 0)`);
    put(S.ink, 'visibility', vis(rv > 0));
    put(S.gWin, 'transform', `translate3d(0, ${f2(rv * H)}px, 0)`);
    // the flip (slogan or typeface change) lives on the ghost's content
    const fk = seg(now - S.a.flip, 0, T_FLIP);
    const flipA = fk < 1 ? (1 - spring(fk, 5.5, 12)) * 90 : 0;
    put(S.gIn, 'transform', `translate3d(0, ${f2(-rv * H)}px, 0) perspective(${f2(L.bw * 3)}px) rotateX(${flipA.toFixed(2)}deg)`);
    put(S.ghost, 'visibility', vis(rv < 1));

    // ---- dye crossfade
    const dk = easeOut(seg(now - S.a.dye, 0, T_DYE));
    put(S.tintA, 'opacity', (1 - dk).toFixed(3));
    put(S.tintB, 'opacity', dk.toFixed(3));
    const dark = (id) => (id === 'ink' ? 1 : 0);
    put(S.sheen, 'opacity', (lerp(dark(S.dye.from), dark(S.dye.to), dk) * 0.12).toFixed(3));

    // ---- the rig's angle (the tag's limit needs it)
    const idle = 0.22 * Math.sin(now * 1.3) * Math.sin(now * 0.47);
    const sw = TH_SOFT * Math.tanh(S.ph.th / TH_SOFT);
    const th = din.r + rOut + rS + sw + push + idle;

    // ---- swing tag
    const tg = now - S.a.tag;
    const tagOn = S.printed || (tg >= 0 && S.a.tag > S.a.swap);
    const tk = seg(tg, 0, 0.5);
    // phone: less overshoot, so the popping card never dips under the first palette row
    const tagS = tagOn ? 0.25 + 0.75 * (L.mob ? spring(tk, 8, 10) : spring(tk, 6, 13)) : 0;
    // swinging out (positive: the card's foot goes left, toward the palette) is soft-limited
    let ph = S.ph.ph > 0 ? TAG_OUT * Math.tanh(S.ph.ph / TAG_OUT) : S.ph.ph;
    // desktop: and the card's outer foot never swings past L.wall into the palette. Its limit
    // follows the shirt's angle and the pop's scale; past a 3° knee the swing eases into it
    // (when the shirt swings hard toward the palette, the tag lags behind and leans in)
    const G = L.tag;
    if (G && tagOn) {
      const r = (th * Math.PI) / 180;
      const q = (L.pivX + G.kx * Math.cos(r) - G.ky * Math.sin(r) - L.wall) / (Math.max(0.25, tagS) * G.R);
      if (q < 1) {
        const lim = Math.max(-25, ((Math.asin(Math.max(-1, q)) - G.b) * 180) / Math.PI - th);
        if (ph > lim - 3) ph = lim - 3 + 3 * Math.tanh((ph - lim + 3) / 3);
      }
    }
    put(S.tag, 'transform', `rotate(${ph.toFixed(2)}deg) scale(${tagS.toFixed(3)})`);
    put(S.tag, 'opacity', tagOn ? clamp(tk * 5).toFixed(3) : '0');

    // ---- compose the rig
    const ty = din.y + yOut + yS + stretch;
    // phone: a short drop with a little spring scale about the peg; solid except for the
    // top fifth of the fall (so the shirt never shows as a ghost over the text or the peg)
    let sc = 1, rigO = 1;
    if (L.mob) {
      const k = clamp(1 + ty / L.fall);              // 0 at the top of the fall, 1 on the peg
      rigO = clamp(k / 0.2);
      sc = 0.86 + 0.14 * spring(k, 5, 10);
    }
    const rigT = `translate3d(0, ${f2(ty)}px, 0) rotate(${th.toFixed(3)}deg)${sc !== 1 ? ` scale(${sc.toFixed(3)})` : ''}`;
    const rigV = vis(ty >= -L.fall + 2);
    put(S.rig, 'transform', rigT); put(S.srig, 'transform', rigT);
    put(S.rig, 'visibility', rigV); put(S.srig, 'visibility', rigV);
    put(S.rig, 'opacity', rigO.toFixed(3)); put(S.srig, 'opacity', rigO.toFixed(3));
    // the peg's knob is in front of the hook only while the shirt hangs on it; lifted off
    // (or falling in), the shirt passes in front of the peg
    put(S.knob, 'zIndex', ty > -1.4 * u ? '3' : '1');
    // the wall shadow is sharpest when the shirt is hanging on the peg
    const near = clamp(1 + ty / (8 * u));
    put(S.shadow, 'opacity', (0.34 * near).toFixed(3));

    // ---- '…no.' note
    // toy time, but it only shows while the station holds the stage (it fades with the exit)
    const nt = now - S.a.note;
    const noteP = seg(p, 0.14, 0.2) * (1 - seg(p, 0.8, 0.86));
    if (nt >= 0 && nt < NOTE.out[1] && noteP > 0) {
      const k = spring(seg(nt, 0, NOTE.pop), 6, 12);
      const o = easeInOut(seg(nt, NOTE.out[0], NOTE.out[1]));
      put(S.note, 'transform', `translate3d(0, ${f2(-o * u)}px, 0) rotate(${(-11 + 7.5 * k).toFixed(2)}deg) scale(${(0.5 + 0.5 * k).toFixed(3)})`);
      put(S.note, 'opacity', (clamp(seg(nt, 0, NOTE.pop) * 4) * (1 - o) * noteP).toFixed(3));
      put(S.note, 'visibility', 'inherit');
    } else {
      put(S.note, 'visibility', 'hidden');
      put(S.note, 'opacity', '0');
    }

    // ---- palette: one group at a time in, last group first out
    const n = S.groups.length;
    S.groups.forEach((g, i) => {
      const t = seg(p, 0.09 + i * 0.02, 0.15 + i * 0.02);
      const k = spring(t, 6, 11);
      const x = seg(p, 0.8 + (n - 1 - i) * 0.009, 0.84 + (n - 1 - i) * 0.009);
      const ex = easeInOut(x);
      const y = (1 - k) * 1.6 * u + ex * 1.4 * u;
      put(g.g, 'transform', `translate3d(0, ${f2(y)}px, 0)`);
      const o = clamp(t * 2.5) * (1 - ex);
      put(g.g, 'opacity', o.toFixed(3));
      put(g.g, 'visibility', vis(o > 0.001));
    });
  },
};
