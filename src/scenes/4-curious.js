// Scene 4 · Off the clock  (global 0.672–0.840)
// Owner: scene agent. Only edit this file and 4-curious.css.
// Contract: see src/scenes/README.md
//
// A cabinet of curiosities: a floating oak shelf on the green wall. Four things
// arrive one at a time, each with a gallery placard hanging under the shelf edge.
// The last one is a brass magnifying glass that sweeps along the shelf and REALLY
// magnifies: under the glass is a second copy of the whole set (wall included),
// scaled MAG× about the lens centre and clipped to a circle.
//
// Beat map (local p):
//   0.012–0.085  shelf is flown in from above, settles on its ropes
//   0.035–0.12   headline rises in, word by word
//   0.085–0.15   terrarium drops onto the shelf  · 0.13 placard · 0.15–0.24 glass glint
//   0.205–0.27   notebooks drop                   · 0.25 placard · 0.28–0.36 it types itself
//   0.33–0.395   The Kiss on its easel drops      · 0.375 placard · 0.40–0.45 picture light on
//   0.50–0.765   magnifier enters from the left, lingers over each object, rests on the dot
//   0.70–0.765   the orange dot drops onto the end of the shelf
//   0.745–0.80   placard 4
//   0.79–0.875   hold (desktop: the lens drifts toward the pointer)
//   0.872–0.915  placards + headline fade
//   0.885–0.955  shelf, objects and lens step down off-stage together
// Mobile: one object at a time (each slides off left as the next drops in); for beat 4
// the three come back as a small row and the lens sweeps over them.
//
// Layout is computed in px from the same formula as --u (on mount and resize) so the
// lens maths is exact. update() never reads layout. Everything is a pure function of p,
// except the pointer drift, which is multiplied by a weight that is a pure function of p.
import './4-curious.css';

const MAG = 1.8;
// the magnifier is held turned so its handle runs along the shelf, not across the placards
const MAG_ANGLE = -27;

// ---------- art. `real` is decided from the manifest at mount; otherwise a stand-in.
// base: transparent share at the bottom of the image under the object's feet.
// focus: where the lens looks (fractions of the image box).
const ART = {
  // shelf.top: the line objects stand on (middle of the top face); plank: underside of the plank (brackets hang below)
  shelf: { id: 'g-curious/shelf', fallback: 'd-machine/bench', aspect: 10.32, top: 0.115, plank: 0.4 },
  terrarium: { id: 'g-curious/terrarium', aspect: 0.6129, base: 0.004, focus: [0.52, 0.42] },
  notebooks: { id: 'g-curious/notebooks', aspect: 1.4316, base: 0.03, focus: [0.52, 0.27] },
  kiss: { id: 'g-curious/kiss', aspect: 0.5693, base: 0.004, focus: [0.5, 0.33] },
  magnifier: { id: 'g-curious/magnifier', aspect: 0.5, lens: { cx: 0.5, cy: 0.25, r: 0.42 } },
};
const OBJ = ['terrarium', 'notebooks', 'kiss'];

const HEAD = [["Things", "I", "can't", "stop"], ["thinking", "about."]];
const CARDS = [
  { b: 'Climate.', t: ' The problem I keep coming back to.' },
  { b: 'Writing books.', t: ' Finishing them is still in beta.', typed: true },
  { b: 'Art and design', t: ' taught me taste before software did.', sub: 'the\u00a0kiss · francesco\u00a0hayez\u00a0·\u00a01859' },
  { b: 'Hyper-curious', t: ' about how the world works.' },
];

// ---------- beats (local p)
const SHELF_IN = [0.012, 0.085];
const HEAD_IN = [0.035, 0.12];
const DROP = [[0.085, 0.15], [0.205, 0.27], [0.33, 0.395]];
const CARD_IN = [[0.13, 0.2], [0.25, 0.3], [0.375, 0.43], [0.745, 0.8]];
const GLINT = [0.15, 0.24];
const TYPE = [0.28, 0.36];
const LIGHT = [0.4, 0.45];
const SUB = [0.43, 0.48];
const DOT = [0.7, 0.765];
const HOLD = [0.79, 0.875];
const CARDS_OUT = [0.872, 0.9];
const HEAD_OUT = [0.875, 0.915];
const EXIT = [0.885, 0.955];
// mobile only
const M_ROW = [0.455, 0.525];
const M_TYPE = [0.258, 0.318];   // typing ends before placard 2 leaves

// ---------- small maths
const expo = (t) => Math.exp(-t);

// Cubic Hermite through timed keys, tangents from neighbours (non-uniform Catmull-Rom),
// zero velocity at both ends. C1-continuous: no jerks between waypoints.
function hermite(keys, t) {
  const n = keys.length;
  if (t <= keys[0].t) return [keys[0].x, keys[0].y];
  if (t >= keys[n - 1].t) return [keys[n - 1].x, keys[n - 1].y];
  let i = 0;
  while (t > keys[i + 1].t) i++;
  const k0 = keys[i], k1 = keys[i + 1], h = k1.t - k0.t, s = (t - k0.t) / h;
  const tan = (j, c) => (j <= 0 || j >= n - 1 ? 0 : (keys[j + 1][c] - keys[j - 1][c]) / (keys[j + 1].t - keys[j - 1].t));
  const s2 = s * s, s3 = s2 * s;
  const h00 = 2 * s3 - 3 * s2 + 1, h10 = s3 - 2 * s2 + s, h01 = -2 * s3 + 3 * s2, h11 = s3 - s2;
  const f = (c) => h00 * k0[c] + h10 * h * tan(i, c) + h01 * k1[c] + h11 * h * tan(i + 1, c);
  return [f('x'), f('y')];
}

// Drop onto the shelf: accelerating fall, a small hop, settle. Returns [dy (≤0), squash].
function drop(t, D, hop) {
  if (t <= 0) return [-D, 0];
  if (t < 0.45) { const f = t / 0.45; return [-D * (1 - f * f), 0]; }
  const tau = (t - 0.45) / 0.55;
  const y = -hop * expo(3 * tau) * Math.abs(Math.sin(2 * Math.PI * tau)) * (1 - tau);
  const sq = 0.07 * expo(5 * tau) * Math.sin(14 * tau) * (1 - tau);
  return [y, sq];
}

export default {
  id: 'curious',
  crumb: '## off the clock',

  mount(ctx) {
    const { el } = ctx.utils;
    const root = ctx.root;

    // which art is real
    const real = {};
    for (const [k, a] of Object.entries(ART)) {
      const m = ctx.asset(a.id);
      real[k] = !!(m.notes || m.trim || m.lens);
      if (real[k]) {
        a.aspect = m.w / m.h;
        a.src = m.src;
        if (m.lens) a.lens = m.lens;
      }
    }
    if (!real.shelf) { const b = ctx.asset(ART.shelf.fallback); ART.shelf.src = b.src; }

    const img = (src, cls) => {
      const i = document.createElement('img');
      i.src = src; i.alt = ''; i.className = cls; i.decoding = 'async'; i.draggable = false;
      return i;
    };

    // ---------- one copy of the set. Built twice: the stage copy and the lens copy.
    const build = (clone) => {
      const world = el('div', `cu-world${clone ? ' cu-world--clone' : ''}`);
      if (clone) world.append(el('div', 'cu-bd cu-bd--wall'), el('div', 'cu-bd cu-bd--floor'));

      const shelfShadow = el('div', 'cu-shelfshadow');
      const shelf = el('div', 'cu-shelf');
      const sImg = img(ART.shelf.src, 'cu-shelf__img');
      shelf.appendChild(sImg);
      if (!real.shelf) shelf.classList.add('is-fallback');

      const objs = OBJ.map((k) => {
        const wrap = el('div', `cu-obj cu-obj--${k}`);
        const contact = el('i', 'cu-contact');
        wrap.appendChild(contact);
        if (real[k]) {
          wrap.append(img(ART[k].src, 'cu-wallshadow'), img(ART[k].src, 'cu-art'));
        } else {
          wrap.appendChild(el('div', `cu-art cu-stand cu-stand--${k}`));
        }
        return { wrap, k };
      });

      // terrarium glint: a soft band sweeping across the dome, masked to the glass
      const glint = el('div', 'cu-glint');
      const glintBand = el('i', 'cu-glint__band');
      glint.appendChild(glintBand);
      objs[0].wrap.appendChild(glint);

      // picture light: a warm pool on the wall behind + a wash on the canvas
      const lightWall = el('div', 'cu-light cu-light--wall');
      const lightWash = el('div', 'cu-light cu-light--wash');
      const lamp = el('div', 'cu-lamp');
      objs[2].wrap.prepend(lightWall);
      objs[2].wrap.append(lightWash, lamp);

      const dot = el('i', 'cu-dot');
      const dotShadow = el('i', 'cu-dotshadow');

      const cards = CARDS.map((c) => {
        const card = el('div', 'cu-card');
        const cord = el('i', 'cu-card__cord');
        const body = el('div', 'cu-card__body');
        const txt = el('p', 'cu-card__txt');
        const ghost = el('span', 'cu-card__ghost');
        ghost.innerHTML = `<b>${c.b}</b>${c.t}`;
        const live = el('span', 'cu-card__live');
        const lb = el('b');
        const lt = el('span');
        const cursor = el('i', 'cu-card__cursor');
        live.append(lb, lt);
        if (c.typed) live.appendChild(cursor);
        else { lb.textContent = c.b; lt.textContent = c.t; }
        txt.append(ghost, live);
        body.appendChild(txt);
        let sub = null;
        if (c.sub) { sub = el('p', 'cu-card__sub'); sub.textContent = c.sub; body.appendChild(sub); }
        card.append(cord, body);
        return { card, body, lb, lt, cursor, sub, typed: -1 };
      });

      world.append(shelfShadow, ...objs.map((o) => o.wrap), dotShadow, shelf, dot, ...cards.map((c) => c.card));
      // objects stand on the shelf's top face: draw the shelf first, then objects on top
      world.insertBefore(shelf, objs[0].wrap);
      world.insertBefore(shelfShadow, shelf);
      return { world, shelf, shelfShadow, objs, glint, glintBand, lightWall, lightWash, lamp, dot, dotShadow, cards };
    };

    // ---------- headline
    const head = el('h2', 'cu-head');
    const words = [];
    HEAD.forEach((line, li) => {
      const ln = el('span', `cu-head__line cu-head__line--${li}`);
      line.forEach((w, wi) => {
        const s = el('span', 'cu-head__w');
        s.textContent = w;
        ln.appendChild(s);
        if (wi < line.length - 1) ln.appendChild(document.createTextNode(' '));
        words.push({ s, li });
      });
      head.appendChild(ln);
    });

    const A = build(false);
    const B = build(true);

    // ---------- lens: a circle that clips the magnified copy
    const lens = el('div', 'cu-lens');
    lens.appendChild(B.world);
    const lensGlass = el('i', 'cu-lens__glass');
    lens.appendChild(lensGlass);

    // ---------- magnifier (the brass frame + handle drawn over the lens)
    const mag = el('div', 'cu-mag');
    if (real.magnifier) {
      mag.append(img(ART.magnifier.src, 'cu-mag__shadow'), img(ART.magnifier.src, 'cu-mag__img'));
    } else {
      const s = el('div', 'cu-mag__stand');
      s.append(el('i', 'cu-mag__handle'), el('i', 'cu-mag__ring'));
      const sh = s.cloneNode(true); sh.className = 'cu-mag__stand cu-mag__stand--shadow';
      mag.append(sh, s);
    }
    root.append(head, A.world, lens, mag);

    const S = (ctx.cu = {
      A, B, copies: [A, B], head, words, lens, mag, real,
      L: null, p: 0, lx: 0, ly: 0, ty: 0, tilt: 0, magOn: false, lensOn: false,
      pw: 0, ptr: null, off: { x: 0, y: 0 }, lastT: 0, cursorOn: true, typedDone: false,
    });

    this.layout(ctx);
    addEventListener('film:resize', () => { this.layout(ctx); this.update(S.p, ctx); });
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
      addEventListener('pointermove', (e) => { S.ptr = { x: e.clientX, y: e.clientY }; }, { passive: true });
    }
  },

  // px layout for the current viewport (same maths as --u in tokens.css)
  layout(ctx) {
    const S = ctx.cu;
    const W = innerWidth, H = ctx.viewH ? ctx.viewH() : innerHeight;   // stable: ignores the mobile toolbar
    const mob = W < 768;
    const u = Math.min(W / 100, H * 0.016);
    const fl = (W - 100 * u) / 2;
    const hz = H * 0.78;
    const L = { W, H, u, fl, hz, mob };

    // shelf
    if (mob) {
      L.shelfW = W * 0.92; L.shelfX = (W - L.shelfW) / 2;
      L.Y = hz - 104;                 // top face, where objects stand
    } else {
      L.shelfW = 88 * u; L.shelfX = fl + 6 * u;
      // placards have a 12px minimum font, so on small frames they grow taller: lift the shelf to match
      L.Y = hz - 13.1 * u - Math.max(0, 12 / (0.9 * u) - 1) * 9 * u;
    }
    L.shelfH = L.shelfW / ART.shelf.aspect;
    if (!S.real.shelf) L.shelfH = mob ? 22 : 2.7 * u;     // the bench, flattened to a shelf
    L.shelfTop = L.Y - L.shelfH * ART.shelf.top;            // image top
    L.shelfBottom = L.shelfTop + L.shelfH;

    // objects: size + resting base point (x, y) + (mobile) row pose
    const H_D = { terrarium: 15.5, notebooks: 8.6, kiss: 19.5 };
    const X_D = { terrarium: 25.5, notebooks: 44, kiss: 61.5 };
    const H_M = { terrarium: 330, notebooks: 175, kiss: 350 };
    L.obj = OBJ.map((k, i) => {
      const a = ART[k];
      const h = mob ? Math.min(H_M[k], L.Y - 205) * (k === 'notebooks' ? 0.6 : 1) : H_D[k] * u;
      const w = h * a.aspect;
      const o = { k, w, h, base: a.base * h, x: mob ? W / 2 : fl + X_D[k] * u, y: L.Y };
      if (mob) {
        const cx = [0.19, 0.5, 0.81][i] * W;
        o.rowS = Math.min((W * 0.29) / w, 150 / h);
        o.rowX = cx;
      }
      return o;
    });
    L.dotX = fl + 76 * u; L.dotR = Math.max(6, 0.75 * u);

    // labels
    L.cardW = mob ? Math.min(W * 0.8, 320) : 14.2 * u;
    L.cardY = L.shelfTop + L.shelfH * (S.real.shelf ? ART.shelf.plank : 1) - 2;
    L.cardX = mob ? [W / 2, W / 2, W / 2, W / 2] : [...L.obj.map((o) => o.x), L.dotX];

    // lens
    L.r = mob ? W * 0.15 : 5.8 * u;
    const ma = ART.magnifier;
    L.magW = L.r / ma.lens.r;
    if (!S.real.magnifier) L.magW = L.r * 2.6;
    L.magH = L.magW / ma.aspect;
    if (!S.real.magnifier) L.magH = L.magW * 1.9;
    L.lensFx = S.real.magnifier ? ma.lens.cx : 0.5;
    L.lensFy = S.real.magnifier ? ma.lens.cy : L.r / L.magH;

    // lens path (screen px, before the exit drop)
    const focus = (i, row) => {
      const o = L.obj[i], f = ART[o.k].focus, s = row ? o.rowS : 1;
      const x = row ? o.rowX : o.x;
      return { x: x + (f[0] - 0.5) * o.w * s, y: L.Y + o.base * s - (1 - f[1]) * o.h * s };
    };
    if (mob) {
      const T1 = focus(0, true), N = focus(1, true), K = focus(2, true);
      L.keys = [
        { t: 0.525, x: -L.r * 2.2, y: T1.y - 30 },
        { t: 0.585, ...T1 }, { t: 0.61, x: T1.x + 8, y: T1.y + 4 },
        { t: 0.665, ...N }, { t: 0.69, x: N.x + 8, y: N.y - 4 },
        { t: 0.75, ...K }, { t: 0.8, x: K.x, y: K.y + 6 },
      ];
    } else {
      const T1 = focus(0), N = focus(1), K = focus(2);
      const D = { x: L.dotX + 0.3 * u, y: L.Y - 3.3 * u };
      L.keys = [
        { t: 0.5, x: fl - L.r * 2.5, y: T1.y + 3 * u },
        { t: 0.565, ...T1 }, { t: 0.595, x: T1.x + 1.2 * u, y: T1.y + 1.5 * u },
        { t: 0.64, ...N }, { t: 0.665, x: N.x + 1.5 * u, y: N.y + 0.4 * u },
        { t: 0.705, ...K }, { t: 0.73, x: K.x + 0.6 * u, y: K.y + 2.4 * u },
        { t: 0.775, ...D },
      ];
    }
    // pointer-follow bounds (desktop)
    L.pb = { x0: L.shelfX + L.r * 0.6, x1: L.shelfX + L.shelfW - L.r * 0.6, y0: L.Y - 20 * u, y1: L.Y + 0.5 * u };
    S.L = L;

    // ---------- write sizes (both copies)
    const px = (n) => `${n.toFixed(2)}px`;
    for (const C of S.copies) {
      C.world.style.width = px(W); C.world.style.height = px(H);
      Object.assign(C.shelf.style, { left: px(L.shelfX), top: px(L.shelfTop), width: px(L.shelfW), height: px(L.shelfH) });
      Object.assign(C.shelfShadow.style, { left: px(L.shelfX + 0.6 * u), top: px(L.shelfBottom - L.shelfH * 0.4), width: px(L.shelfW), height: px(Math.max(L.shelfH * 2.2, 30)) });
      C.objs.forEach((O, i) => {
        const o = L.obj[i];
        Object.assign(O.wrap.style, { width: px(o.w), height: px(o.h) });
      });
      Object.assign(C.dot.style, { width: px(L.dotR * 2), height: px(L.dotR * 2) });
      Object.assign(C.dotShadow.style, { width: px(L.dotR * 3.2), height: px(L.dotR * 0.9) });
      C.cards.forEach((c) => { c.card.style.width = px(L.cardW); });
    }
    S.lens.style.width = S.lens.style.height = px(L.r * 2);
    Object.assign(S.mag.style, { width: px(L.magW), height: px(L.magH), transformOrigin: `${(L.lensFx * 100).toFixed(2)}% ${(L.lensFy * 100).toFixed(2)}%` });
    // the magnifier image has a faint white haze above the ring: keep only ring + handle
    S.mag.style.setProperty('--mx', `${(L.lensFx * 100).toFixed(2)}%`);
    S.mag.style.setProperty('--my', `${(L.lensFy * 100).toFixed(2)}%`);
    S.mag.style.setProperty('--mr', px(L.r * 1.13));
    S.root = ctx.root;
    ctx.root.classList.toggle('is-mobile', mob);
  },

  update(p, ctx) {
    const { seg, clamp, lerp, easeOut, easeInOut, spring } = ctx.utils;
    const S = ctx.cu, L = S.L, u = L.u;
    S.p = p;
    const mob = L.mob;
    const f2 = (n) => n.toFixed(2);

    // ---------- exit: a little lift of anticipation, then the whole set drops away
    const e = seg(p, EXIT[0], EXIT[1]);
    const ty = e <= 0 ? 0 : L.H * 1.05 * Math.pow(e, 3) - 1.6 * u * Math.sin(Math.PI * e) * (1 - e) * (1 - e) * 2.2;
    S.ty = ty;
    const gone = p <= 0.004 || e >= 1;
    S.A.world.style.transform = `translate3d(0, ${f2(ty)}px, 0)`;
    S.A.world.style.visibility = gone ? 'hidden' : 'visible';

    // ---------- shelf: flown in from above, settles on its ropes
    const sIn = seg(p, SHELF_IN[0], SHELF_IN[1]);
    const shelfY = (1 - spring(sIn, 9, 10)) * -(L.shelfBottom + 40);
    const shelfT = `translate3d(0, ${f2(shelfY)}px, 0)`;
    const shelfO = sIn > 0 ? '1' : '0';

    // ---------- objects
    const poses = L.obj.map((o, i) => {
      const t = seg(p, DROP[i][0], DROP[i][1]);
      const [dy, sq] = drop(t, mob ? 150 : 11 * u, (mob ? 18 : 1.1 * u) * (i === 1 ? 0.6 : 1));
      let x = o.x, y = L.Y + o.base + dy, s = 1;
      let op = clamp(t * 3.5);
      if (mob) {
        // slide off to the left as the next one drops in
        if (i < 2) {
          const n = DROP[i + 1][0];
          const out = easeInOut(seg(p, n - 0.02, n + 0.045));
          x = lerp(o.x, -o.w * 0.7, out);
        }
        // beat 4: all three come back as a small row
        const r = easeInOut(seg(p, M_ROW[0] + i * 0.012, M_ROW[1] - (2 - i) * 0.012));
        if (r > 0) {
          const from = i < 2 ? -o.w * 0.7 : o.x;
          x = lerp(from, o.rowX, r);
          s = lerp(1, o.rowS, r);
          y = L.Y + o.base * s;
        }
      }
      return { x, y, s, sq, op };
    });

    // ---------- the orange dot (desktop): drops onto the end of the shelf
    const dt = seg(p, DOT[0], DOT[1]);
    const [ddy, dsq] = drop(dt, 22 * u, 2.2 * u);
    const dotT = `translate3d(${f2(L.dotX - L.dotR)}px, ${f2(L.Y - 2 * L.dotR + ddy)}px, 0) scale(${(1 + dsq * 1.4).toFixed(3)}, ${(1 - dsq * 2).toFixed(3)})`;
    const dotO = !mob && dt > 0 ? clamp(dt * 8).toFixed(3) : '0';
    const dsh = clamp(1 + ddy / (6 * u));
    const dotShT = `translate3d(${f2(L.dotX - L.dotR * 1.4)}px, ${f2(L.Y - L.dotR * 0.45)}px, 0) scale(${(0.5 + 0.5 * dsh).toFixed(3)})`;
    const dotShO = !mob && dt > 0 ? (dsh * 0.9).toFixed(3) : '0';

    // ---------- glint, picture light
    const g = seg(p, GLINT[0], GLINT[1]);
    const glintO = g > 0 && g < 1 ? Math.sin(Math.PI * g).toFixed(3) : '0';
    const glintT = `translate3d(${f2(lerp(-160, 420, easeInOut(g)))}%, 0, 0) rotate(18deg)`;
    const lt = seg(p, LIGHT[0], LIGHT[1]);
    // switches on with one soft flicker (a smooth dip, not a step)
    const lightO = clamp(easeOut(lt) * (1 - 0.55 * Math.sin(Math.PI * seg(lt, 0.18, 0.42)))) * (mob ? 1 - seg(p, M_ROW[0], M_ROW[1]) * 0.6 : 1);
    const lightS = lightO.toFixed(3);

    // ---------- placards
    const cardsOut = easeInOut(seg(p, CARDS_OUT[0], CARDS_OUT[1]));
    const cardPose = CARD_IN.map((w, i) => {
      const t = seg(p, w[0], w[1]);
      const drp = easeOut(seg(t, 0, 0.45));
      const sw = t > 0 ? 7 * expo(4 * t) * Math.sin(11 * t) * (1 - t) : 0;   // hangs, swings, settles
      let o = clamp(t * 4);
      if (mob && i < 3) {
        // stays until the next object has fallen into view
        const n = i < 2 ? DROP[i + 1][0] : M_ROW[0];
        o *= 1 - easeInOut(seg(p, n + 0.012, n + 0.042));
      }
      o *= 1 - cardsOut;
      const y = L.cardY + (drp - 1) * (mob ? 14 : 1.2 * u) + cardsOut * (mob ? 8 : 0.6 * u);
      return { T: `translate3d(${f2(L.cardX[i] - L.cardW / 2)}px, ${f2(y)}px, 0) rotate(${sw.toFixed(2)}deg)`, o: o.toFixed(3) };
    });
    const typeT = mob ? seg(p, M_TYPE[0], M_TYPE[1]) : seg(p, TYPE[0], TYPE[1]);
    const subO = (easeOut(seg(p, SUB[0], SUB[1]))).toFixed(3);
    S.typedDone = typeT >= 1;

    // ---------- write both copies (the lens copy must match exactly)
    for (const C of S.copies) {
      C.shelf.style.transform = shelfT;
      C.shelf.style.opacity = shelfO;
      C.shelfShadow.style.transform = shelfT;
      C.shelfShadow.style.opacity = shelfO;
      C.objs.forEach((O, i) => {
        const o = L.obj[i], q = poses[i];
        O.wrap.style.transform = `translate3d(${f2(q.x - o.w / 2)}px, ${f2(q.y - o.h)}px, 0) scale(${(q.s * (1 + q.sq * 0.6)).toFixed(4)}, ${(q.s * (1 - q.sq)).toFixed(4)})`;
        O.wrap.style.opacity = q.op.toFixed(3);
      });
      C.glint.style.opacity = glintO;
      C.glintBand.style.transform = glintT;
      C.lightWall.style.opacity = lightS;
      C.lightWash.style.opacity = lightS;
      C.lamp.style.opacity = clamp(seg(p, LIGHT[0] - 0.03, LIGHT[0])).toFixed(3);
      C.dot.style.transform = dotT; C.dot.style.opacity = dotO;
      C.dotShadow.style.transform = dotShT; C.dotShadow.style.opacity = dotShO;
      C.cards.forEach((c, i) => {
        c.card.style.transform = cardPose[i].T;
        c.card.style.opacity = cardPose[i].o;
        if (c.sub) c.sub.style.opacity = subO;
      });
      // placard 2 types itself
      const c2 = C.cards[1], cfg = CARDS[1];
      const total = cfg.b.length + cfg.t.length;
      const n = Math.round(typeT * total);
      if (c2.typed !== n) {
        c2.lb.textContent = cfg.b.slice(0, n);
        c2.lt.textContent = cfg.t.slice(0, Math.max(0, n - cfg.b.length));
        c2.typed = n;
      }
    }
    this.blink(ctx);

    // ---------- headline
    const ho = 1 - easeInOut(seg(p, HEAD_OUT[0], HEAD_OUT[1]));
    const n = S.words.length;
    S.words.forEach(({ s }, i) => {
      const a = HEAD_IN[0] + (i / n) * (HEAD_IN[1] - HEAD_IN[0]) * 0.55;
      const t = seg(p, a, a + (HEAD_IN[1] - HEAD_IN[0]) * 0.45);
      const k = easeOut(t);
      s.style.transform = `translate3d(0, ${((1 - k) * 0.55 - (1 - ho) * 0.25).toFixed(3)}em, 0)`;
      s.style.opacity = (clamp(t * 1.6) * ho).toFixed(3);
    });

    // ---------- magnifier: path, tilt from its own velocity
    const keys = L.keys;
    const [lx, ly] = hermite(keys, p);
    const [ax] = hermite(keys, p - 0.004), [bx] = hermite(keys, p + 0.004);
    const vx = (bx - ax) / (L.W * 0.008);                    // screen-widths per unit p
    S.tilt = clamp(vx * 0.05, -1, 1) * 14;
    S.lx = lx; S.ly = ly;
    S.magOn = p > keys[0].t && e < 1;
    // pointer drift weight: a pure function of p
    S.pw = mob ? 0 : easeInOut(seg(p, HOLD[0], HOLD[0] + 0.02)) * (1 - easeInOut(seg(p, HOLD[1] - 0.02, HOLD[1])));
    this.placeLens(ctx);
  },

  // lens + magnified copy + brass frame, from (scroll path + weighted pointer drift)
  placeLens(ctx) {
    const S = ctx.cu, L = S.L;
    const vis = S.magOn ? 'visible' : 'hidden';
    S.lens.style.visibility = S.mag.style.visibility = vis;
    const x = S.lx + S.off.x * S.pw;
    const y = S.ly + S.off.y * S.pw + S.ty;
    const r = L.r;
    S.lens.style.transform = `translate3d(${(x - r).toFixed(2)}px, ${(y - r).toFixed(2)}px, 0)`;
    // screen point P shows at lens-local r + MAG*(P - lensCentre); world q has P = q + (0, ty)
    S.B.world.style.transform = `translate3d(${(r - MAG * x).toFixed(2)}px, ${(r + MAG * (S.ty - y)).toFixed(2)}px, 0) scale(${MAG})`;
    const tilt = MAG_ANGLE + S.tilt + S.off.x * S.pw * 0.004;
    S.mag.style.transform = `translate3d(${(x - L.lensFx * L.magW).toFixed(2)}px, ${(y - L.lensFy * L.magH).toFixed(2)}px, 0) rotate(${tilt.toFixed(2)}deg)`;
  },

  blink(ctx) {
    const S = ctx.cu;
    const typing = S.p >= (S.L.mob ? M_TYPE : TYPE)[0];
    const on = typing && (!S.typedDone || S.cursorOn);
    for (const C of S.copies) C.cards[1].cursor.style.opacity = on ? '1' : '0';
  },

  tick(time, ctx) {
    const S = ctx.cu;
    if (!S) return;
    const dt = Math.min(0.1, Math.max(0, time - (S.lastT || time)));
    S.lastT = time;
    // cursor blink (real time; never a story beat)
    const on = (time % 1.05) < 0.6;
    if (on !== S.cursorOn) { S.cursorOn = on; this.blink(ctx); }
    // pointer drift: eased toward the pointer, only applied through the p-driven weight
    const L = S.L;
    let tx = 0, ty = 0;
    if (S.ptr && S.pw > 0) {
      tx = Math.min(L.pb.x1, Math.max(L.pb.x0, S.ptr.x)) - S.lx;
      ty = Math.min(L.pb.y1, Math.max(L.pb.y0, S.ptr.y)) - S.ly;
    }
    const k = 1 - Math.exp(-dt * 3.2);
    const nx = S.off.x + (tx - S.off.x) * k, ny = S.off.y + (ty - S.off.y) * k;
    const moved = Math.abs(nx - S.off.x) + Math.abs(ny - S.off.y) > 0.01;
    S.off.x = nx; S.off.y = ny;
    if (moved && S.pw > 0) this.placeLens(ctx);
  },

  leave(ctx) { if (ctx.cu) ctx.cu.lastT = 0; },
};
