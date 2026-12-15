// Skill scene 3 · Good judgement · 2024 · Dublin  (global 0.360–0.525, words left)
// Contract: src/skills/scenes/README.md
//
// Most ideas don't survive a close look. One did.
// Six of Saransh's painted sticky notes (i-skills/note-cream; the pushpin is in the painting)
// slap onto the wall, each with an idea in Instrument Serif. The brass magnifying glass
// examines them, and it really magnifies: under the glass is a second copy of the set, scaled
// MAG× about the lens centre and clipped to a circle. Each note carries a line of fine print
// too small to read on the wall; under the glass it becomes the verdict. Once the glass moves
// on, the note is struck through in orange, tips off the wall (pin and all) and flutters down
// onto the floor. The last note survives: under the glass it turns into the orange painting,
// flies to the middle carrying its verdict, and is stamped envo · 2024.
//
// Beat map (local p):
//   0.015–0.145  six notes slap onto the wall from the camera side, each landing as a solid card
//   0.105–0.160  the glass glides in from the right
//   0.160–0.469  three looks, the glass parked dead-centre for 0.085 each: nobody asked ·
//                no one would pay · users said "meh"; each struck note tips off and falls
//   0.469–0.553  one quick sweep across two more; struck as the glass passes, they fall
//   0.553–0.620  the glass rests on the survivor: "people want this"; it turns orange
//   0.620–0.670  the glass lifts away
//   0.630–0.715  the survivor tips off the wall and flies to the middle (2.2×), its verdict growing with it
//   0.730–0.760  the rubber stamp slams: envo · 2024
//   0.760–0.890  hold: the finished note, drifting
//   0.890–0.985  exit: the heap on the floor skids off right, the survivor flies after it
//
// Layout is in px (showBox + the same maths as --u), written on mount, on 'film:resize'
// and once the fonts are in. update() never reads layout; everything is a pure function of p.
// Performance: every note is its own small layer (3D transform), and shadows are blurred once
// into bitmaps at mount, so nothing re-blurs while the scene plays.
import './3-judge.css';
import { skillText, showBox, el } from '../shared.js';
import { clamp, lerp, seg, spring, easeOut, easeInOut, rng } from '../../core/utils.js';

// In the order the glass visits them. Slots are [row, col]: d on desktop (3 × 2), m on phones (2 × 3).
// Generic ideas only: nothing in the categories his own products are in.
const NOTES = [
  { idea: 'a social network for plant people', verdict: 'nobody asked', d: [0, 2], m: [0, 1] },
  { idea: 'a newsletter about newsletters', verdict: 'no one would pay', d: [0, 1], m: [0, 0] },
  { idea: 'split the bill, again', verdict: 'users said "meh"', d: [0, 0], m: [1, 0] },
  { idea: 'a smarter to-do list', verdict: 'already exists', d: [1, 0], m: [1, 1] },
  { idea: 'a blockchain for birthdays', verdict: 'no.', d: [1, 1], m: [2, 1] },
  { idea: 'climate action, rewarded', verdict: 'people want this', d: [1, 2], m: [2, 0] },
];
const WIN = 5;
const ART = { cream: 'i-skills/note-cream', orange: 'i-skills/note-orange' };
// measured on the paintings (fractions of the trimmed image): the pin head's centre
const PIN = { x: 0.496, y: 0.036 };

// ---------- beats (local p)
const SLAP_SEQ = [1, 3, 0, 5, 2, 4];                    // scattered, not reading order
const SLAP = { a: 0.015, step: 0.016, d: 0.05 };
// the glass: three looks [note, arrive, leave] parked dead-centre, then a sweep [note, crossing]
const LOOKS = [[0, 0.16, 0.245], [1, 0.272, 0.357], [2, 0.384, 0.469]];
const SWEEP = [[3, 0.497], [4, 0.526]];
const PASS = 0.01;                                      // a swept note is struck this long after the glass crosses it
const GLASS_IN = 0.105, ON_WIN = 0.553, OFF_WIN = 0.62, GLASS_OUT = 0.67;
const STRIKE = 0.02, FALL_AT = 0.02;                    // after the glass leaves: the strike, then the fall
const W_ = {
  turn: [0.568, 0.602], peel: [0.63, 0.645], fly: [0.64, 0.715],
  stamp: [0.73, 0.76], hold: [0.745, 0.895], off: [0.9, 0.985],
};
const HEAP_OUT = { a: 0.89, step: 0.006, d: 0.06 };

// ---------- small maths
const f2 = (n) => n.toFixed(2);
const easeIn = (t) => t * t * t;
const bump = (t) => (t <= 0 || t >= 1 ? 0 : Math.sin(Math.PI * t) * (1 - t));

// Cubic Hermite through timed keys (Catmull-Rom tangents, zero velocity at both ends and at
// keys marked `still`, so the glass parks exactly and never swings backwards before a move).
function hermite(keys, t) {
  const n = keys.length;
  if (t <= keys[0].t) return [keys[0].x, keys[0].y];
  if (t >= keys[n - 1].t) return [keys[n - 1].x, keys[n - 1].y];
  let i = 0;
  while (t > keys[i + 1].t) i++;
  const k0 = keys[i], k1 = keys[i + 1], h = k1.t - k0.t, s = (t - k0.t) / h;
  const tan = (j, c) => (j <= 0 || j >= n - 1 || keys[j].still ? 0 : (keys[j + 1][c] - keys[j - 1][c]) / (keys[j + 1].t - keys[j - 1].t));
  const s2 = s * s, s3 = s2 * s;
  const h00 = 2 * s3 - 3 * s2 + 1, h10 = s3 - 2 * s2 + s, h01 = -2 * s3 + 3 * s2, h11 = s3 - s2;
  const f = (c) => h00 * k0[c] + h10 * h * tan(i, c) + h01 * k1[c] + h11 * h * tan(i + 1, c);
  return [f('x'), f('y')];
}

// write a style only when it changes (values are pure functions of p, so this is safe)
const put = (node, k, v) => {
  const c = node.__jd || (node.__jd = {});
  if (c[k] !== v) { c[k] = v; node.style[k] = v; }
};

// A soft silhouette of a painting, blurred once into a small bitmap (canvas shadow trick:
// the image is drawn off-canvas and only its blurred shadow lands inside). PAD is the margin
// each side, as a share of the image width.
const PAD = 0.16;
function bakeShadow(src, blurShare) {
  return new Promise((done) => {
    const im = new Image();
    im.onload = () => {
      const w = 220, h = Math.round((w * im.naturalHeight) / im.naturalWidth), pad = Math.round(w * PAD);
      const cv = document.createElement('canvas');
      cv.width = w + pad * 2; cv.height = h + pad * 2;
      const g = cv.getContext('2d');
      const off = cv.width + 40;
      g.shadowColor = 'rgb(4, 18, 12)';
      g.shadowBlur = w * blurShare;
      g.shadowOffsetX = off;
      g.drawImage(im, pad - off, pad, w, h);
      cv.toBlob((b) => done(b ? URL.createObjectURL(b) : ''));
    };
    im.onerror = () => done('');
    im.src = src;
  });
}

export default {
  id: 'judge',
  crumb: '## judgement',

  mount(ctx) {
    const S = (ctx.s = {
      text: skillText(ctx, { n: '03', when: '2024', where: 'dublin', title: 'Good judgement', line: 'Talk to users first. Build second.', proof: 'quit to build in 2024 · envo · beVisioneers fellow', side: 'left' }),
      p: 0, L: null,
    });
    const root = ctx.root;
    const mag = ctx.asset('g-curious/magnifier');
    S.lensFx = mag.lens?.cx ?? 0.3438;
    S.lensFy = mag.lens?.cy ?? 0.3149;
    S.lensR = mag.lens?.r ?? 0.2557;
    S.magAspect = mag.w && mag.h ? mag.w / mag.h : 1;
    const art = { cream: ctx.asset(ART.cream), orange: ctx.asset(ART.orange) };
    S.ar = art.cream.w && art.cream.h ? art.cream.h / art.cream.w : 1.0243;

    const img = (src, cls) => {
      const i = document.createElement('img');
      if (src) i.src = src;
      i.alt = ''; i.className = cls; i.decoding = 'async'; i.draggable = false;
      return i;
    };

    // ---------- one copy of the set. Built twice: the stage copy and the lens copy.
    const build = (clone) => {
      const world = el('div', `jd-world${clone ? ' jd-world--clone' : ''}`);
      if (clone) world.append(el('div', 'jd-bd jd-bd--wall'), el('div', 'jd-bd jd-bd--floor'));
      const notes = NOTES.map((n, i) => {
        const wrap = el('div', `jd-note${i === WIN ? ' jd-note--win' : ''}`);
        const sh = img('', 'jd-note__sh');          // cast shadow (src baked below)
        const ct = img('', 'jd-note__ct');          // contact shadow
        const paper = img(art.cream.src, 'jd-note__img');
        wrap.append(sh, ct, paper);
        let alt = null, stamp = null, ring = null, strike = null;
        if (i === WIN) { alt = img(art.orange.src, 'jd-note__img jd-note__img--alt'); wrap.appendChild(alt); }
        const idea = el('p', 'jd-note__idea');
        idea.textContent = n.idea;
        const fine = el('p', 'jd-note__fine');
        fine.textContent = n.verdict;
        wrap.append(idea, fine);
        if (i !== WIN) {
          const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
          svg.setAttribute('class', 'jd-note__strike');
          strike = document.createElementNS('http://www.w3.org/2000/svg', 'path');
          strike.setAttribute('pathLength', '1');
          svg.appendChild(strike);
          wrap.appendChild(svg);
        } else {
          // the stamp is inked only where there is paper: clipped to the painting's own shape
          const clip = el('div', 'jd-stampclip');
          clip.style.webkitMaskImage = clip.style.maskImage = `url("${art.orange.src}")`;
          stamp = el('div', 'jd-stamp');
          const id = `jd-ink-${clone ? 'b' : 'a'}`;
          stamp.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true">
            <defs><filter id="${id}" x="-5%" y="-5%" width="110%" height="110%">
              <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="11" result="n"/>
              <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -2.4 0 0 0 1.95" result="m"/>
              <feComposite in="SourceGraphic" in2="m" operator="in"/>
            </filter></defs>
            <g filter="url(#${id})" fill="currentColor" stroke="currentColor">
              <circle cx="50" cy="50" r="46.5" fill="none" stroke-width="4.6"/>
              <circle cx="50" cy="50" r="39.5" fill="none" stroke-width="1.5"/>
              <text x="50" y="56" text-anchor="middle" stroke="none" class="jd-stamp__big">envo</text>
              <text x="50" y="73.5" text-anchor="middle" stroke="none" class="jd-stamp__small">· 2024 ·</text>
            </g></svg>`;
          clip.appendChild(stamp);
          ring = el('i', 'jd-stamp__ring');
          wrap.append(clip, ring);
        }
        world.appendChild(wrap);
        return { wrap, sh, ct, paper, alt, idea, fine, strike, stamp, ring };
      });
      // a warm light on the wall behind the chosen one: its own layer, so fading it costs nothing
      const glow = el('i', 'jd-glow');
      world.insertBefore(glow, notes[0].wrap);   // over the lens copy's backdrop, under every note
      return { world, notes, glow };
    };

    const A = build(false);
    const B = build(true);
    const lens = el('div', 'jd-lens');
    lens.append(B.world, el('i', 'jd-lens__glass'));
    const magEl = el('div', 'jd-mag');
    magEl.append(img(mag.src, 'jd-mag__shadow'), img(mag.src, 'jd-mag__img'));
    root.append(A.world, lens, magEl);
    Object.assign(S, { A, B, copies: [A, B], lens, mag: magEl });

    // shadows: baked once from the painting (both paintings share the silhouette), shared by every note
    Promise.all([bakeShadow(art.cream.src, 0.09), bakeShadow(art.cream.src, 0.025)]).then(([soft, hard]) => {
      for (const C of S.copies) for (const c of C.notes) {
        if (soft) c.sh.src = soft;
        if (hard) c.ct.src = hard;
      }
    });

    this.layout(ctx);
    addEventListener('film:resize', () => { this.layout(ctx); this.update(S.p, ctx); });
    // the idea text wraps differently once the serif is in: measure again
    document.fonts?.ready?.then(() => { this.layout(ctx); this.update(S.p, ctx); });
  },

  // ---------- px layout for the current viewport
  layout(ctx) {
    const S = ctx.s;
    const bx = showBox(ctx, 'left');
    const { u, vw: W, vh: H, horizon: hz, mobile: mob } = bx;
    const ar = S.ar;
    const cols = mob ? 2 : 3, rows = mob ? 3 : 2;
    let N, gap, rgap, gx, gy, tb = 0;
    if (mob) {
      // the words end high on phones: use the wall between them and the horizon
      tb = S.text.box.offsetTop + S.text.box.offsetHeight;
      const top = Math.max(tb + 26, H * 0.25), bottom = hz - 16;
      gap = 14; rgap = 14;
      N = Math.min((W - 40 - gap) / 2, (bottom - top - 2 * rgap) / (3 * ar), 150);
      gx = (W - (2 * N + gap)) / 2;
      gy = top + Math.max(0, (bottom - top - (3 * N * ar + 2 * rgap)) / 2);
    } else {
      N = 12.5 * u; gap = 2.6 * u; rgap = 3.2 * u;
      gx = bx.x + (bx.w - (3 * N + 2 * gap)) / 2;
      gy = bx.y + Math.max(0, (hz - 4 * u - bx.y - (2 * N * ar + rgap)) / 2);
    }
    const Hn = N * ar, oy = PIN.y * Hn;               // note height; the pin, where it hangs from
    const gw = cols * N + (cols - 1) * gap, gh = rows * Hn + (rows - 1) * rgap;
    const L = { W, H, u, hz, mob, N, Hn, oy, gap, gx, gy, gw, gh, P: N * 9 };
    const R = rng(2024);
    const floorBottom = H * (mob ? 0.9 : 0.88) - 6;
    const band = Math.max(0, floorBottom - 0.64 * Hn - (hz + 6));

    L.notes = NOTES.map((n, i) => {
      const [row, col] = mob ? n.m : n.d;
      const x0 = gx + col * (N + gap) + (R() - 0.5) * 0.12 * N;
      const y0 = gy + row * (Hn + rgap) + (R() - 0.5) * 0.1 * N;
      const r0 = (R() - 0.5) * 8;
      // slap-in: from the camera side, thrown outward from the middle of the grid
      const dxs = (col - (cols - 1) / 2) * 0.55 * N + (R() - 0.5) * 0.3 * N;
      // (never so low that the big, near-camera card dips into the timeline strip)
      const bottomAt16 = y0 - 0.6 * (Hn / 2 - oy) + oy + 1.6 * (Hn - oy);
      const dys = Math.min((row - (rows - 1) / 2) * 0.4 * N + 0.55 * N, floorBottom - 14 - bottomAt16);
      const sr = (R() < 0.5 ? -1 : 1) * (10 + R() * 8);
      const dir = col === 0 ? -1 : col === cols - 1 ? 1 : (R() < 0.5 ? -1 : 1);
      // landing on the floor (the pin end, since the note hangs from it)
      const minX = mob ? 4 : bx.x, maxX = mob ? W - N - 4 : bx.x + bx.w - N;
      const xL = clamp(x0 + (R() - 0.5) * 0.5 * N + dir * 0.15 * N, minX, maxX);
      const yL = hz + 6 + R() * band;
      const rL = r0 + dir * (18 + R() * 40);
      const drop = yL - y0;
      return {
        x0, y0, r0, dxs, dys, sr, dir, xL, yL, rL,
        flut: 0.18 + R() * 0.14, tw: dir * (4 + R() * 5),
        df: 0.055 + 0.04 * Math.sqrt(clamp(drop / Math.max(1, hz - gy))),
        slap: SLAP.a + SLAP_SEQ.indexOf(i) * SLAP.step,
      };
    });
    // when each loser goes: [leave, fall order]
    const leaves = [...LOOKS.map(([i, , l]) => [i, l]), ...SWEEP.map(([i, t]) => [i, t + PASS])];
    leaves.forEach(([i, l], k) => { L.notes[i].leave = l; L.notes[i].k = k; });
    // the heap skids off right to left
    const order = leaves.map(([i]) => i).sort((a, b) => L.notes[b].xL - L.notes[a].xL);
    order.forEach((i, k) => { L.notes[i].out = HEAP_OUT.a + k * HEAP_OUT.step; });

    // survivor: flies to the middle of the grid and grows
    L.WS = 2.2;
    L.wc = { x: gx + gw / 2, y: gy + gh / 2 };

    // sizes first, so the text below can be measured at its real width
    for (const C of S.copies) {
      C.world.style.setProperty('--jd-N', `${f2(N)}px`);
      C.world.style.setProperty('--jd-H', `${f2(Hn)}px`);
      C.world.style.width = `${f2(W)}px`;
      C.world.style.height = `${f2(H)}px`;
    }
    const FINE = mob ? 0.062 : 0.058;                  // the verdict's size in the lens copy (× N)
    S.B.world.style.setProperty('--jd-fine', String(FINE));

    // the verdict sits right under each idea, however many lines it took
    const fineTop = S.A.notes.map((c) => c.idea.offsetTop + (c.idea.offsetHeight || 0.3 * N) + 0.06 * N);
    L.strikes = S.A.notes.map((c, i) => {
      if (i === WIN) return null;
      const top = c.idea.offsetTop, h = c.idea.offsetHeight || 0.3 * N;
      const mid = top + h * 0.5, a = Math.min(0.3 * h, 0.13 * N);
      return `M ${f2(0.07 * N)} ${f2(mid + a)} Q ${f2(N * 0.48)} ${f2(mid - 0.06 * N)} ${f2(0.93 * N)} ${f2(mid - a)}`;
    });
    for (const C of S.copies) {
      C.notes.forEach((c, i) => {
        c.fine.style.top = `${f2(fineTop[i])}px`;
        if (c.strike) {
          c.strike.setAttribute('d', L.strikes[i]);
          c.strike.parentNode.setAttribute('viewBox', `0 0 ${f2(N)} ${f2(Hn)}`);
        }
      });
    }

    // lens
    L.MAG = 1.7;
    L.r = (mob ? 0.74 : 0.72) * N;
    L.magW = L.r / S.lensR;
    L.magH = L.magW / S.magAspect;
    // where the glass parks on a note: the verdict a little below the centre, the idea above it,
    // in screen px (the note is turned r0 about its pin), never closer than 1.15r to a side
    const F = L.notes.map((o, i) => {
      const fy = fineTop[i] + FINE * 0.6 * N - 0.1 * N;   // the verdict's middle, minus a little
      const d = fy - oy, a = (o.r0 * Math.PI) / 180;
      const x = o.x0 + N / 2 - d * Math.sin(a);
      return { x: clamp(x, 1.15 * L.r, W - 1.15 * L.r), y: o.y0 + oy + d * Math.cos(a) };
    });
    // phones: the glass (brass rim included) never rides up over the words above the grid
    const minY = mob ? tb + 1.15 * L.r + 8 : -Infinity;
    for (const q of F) q.y = Math.max(q.y, minY);
    const f = (i) => ({ x: F[i].x, y: F[i].y });
    // the hand turns the glass as it goes down the grid, so the handle stays off the floor
    const ys = F.map((q) => q.y);
    L.ang = { y0: Math.min(...ys), y1: Math.max(...ys) };
    L.keys = [
      { t: GLASS_IN, x: W + L.r * 1.5, y: mob ? F[0].y : F[0].y - 0.4 * N },
      ...LOOKS.flatMap(([i, a, l]) => [{ t: a, ...f(i), still: true }, { t: l, ...f(i), still: true }]),
      ...SWEEP.map(([i, t]) => ({ t, ...f(i) })),
      { t: ON_WIN, ...f(WIN), still: true },
      { t: OFF_WIN, ...f(WIN), still: true },
      { t: GLASS_OUT, x: W + L.r * 2.6, y: mob ? F[WIN].y : gy - 0.5 * N },
    ];

    S.lens.style.width = S.lens.style.height = `${f2(L.r * 2)}px`;
    Object.assign(S.mag.style, {
      width: `${f2(L.magW)}px`, height: `${f2(L.magH)}px`,
      transformOrigin: `${f2(S.lensFx * 100)}% ${f2(S.lensFy * 100)}%`,
    });
    S.mag.style.setProperty('--mx', `${f2(S.lensFx * 100)}%`);
    S.mag.style.setProperty('--my', `${f2(S.lensFy * 100)}%`);
    S.mag.style.setProperty('--mr', `${f2(L.r * 1.13)}px`);
    ctx.root.classList.toggle('is-mobile', mob);
    S.L = L;
  },

  // ---------- one note's pose at p. (x, y) is the top-left of the note box; it turns and
  // scales about its pin. sh*: cast shadow offset / size / opacity (in N); ct: contact shadow.
  pose(i, p, L) {
    const o = L.notes[i], N = L.N, below = L.Hn / 2 - L.oy;
    const P = { x: o.x0, y: o.y0, rz: o.r0, rx: 0, ry: 0, s: 1, o: 1, z: 1 + i, shx: 0.035, shy: 0.06, shs: 1, sho: 0.34, ct: 1, gone: false };

    // slap onto the wall: lands as a solid card
    const t = seg(p, o.slap, o.slap + SLAP.d);
    if (t < 1) {
      const e1 = easeOut(seg(t, 0, 0.62));
      P.s = lerp(1.6, 1, e1) - 0.05 * bump(seg(t, 0.56, 1));
      P.x = o.x0 + o.dxs * (1 - e1);
      P.y = o.y0 + o.dys * (1 - e1) - (P.s - 1) * below;   // grow about the middle, not the pin
      P.rz = o.r0 + o.sr * (1 - spring(t, 5, 12));
      P.o = clamp(t * 15);
      const k = clamp((P.s - 1) / 0.6);
      P.shx = 0.035 + 0.3 * k; P.shy = 0.06 + 0.32 * k; P.shs = 1 + 0.25 * k; P.sho = 0.34 * (1 - 0.6 * k); P.ct = 1 - k;
      return P;
    }
    if (i === WIN) return this.winPose(p, L, P);

    // tip off the wall, flutter down, land on the floor
    const fa = o.leave + FALL_AT;
    const u = seg(p, fa, fa + o.df);
    if (u <= 0) return P;
    P.z = 20 + o.k;
    if (u < 0.16) {
      const k = easeOut(u / 0.16);
      P.rx = 24 * k; P.rz = o.r0 + o.tw * k;
      P.shy = 0.06 + 0.12 * k; P.shx = 0.035 + 0.04 * k; P.sho = 0.34 - 0.08 * k; P.ct = 1 - k;
    } else if (u < 0.86) {
      const s = (u - 0.16) / 0.7;
      P.y = o.y0 + (o.yL - o.y0) * s * s;
      P.x = o.x0 + (o.xL - o.x0) * s + o.dir * o.flut * N * Math.sin(2 * Math.PI * 0.9 * s) * (1 - s);
      P.rz = o.r0 + o.tw + (o.rL - o.r0 - o.tw) * s + o.dir * 24 * Math.sin(2 * Math.PI * 1.2 * s) * (1 - s);
      P.rx = 24 + 48 * Math.pow(s, 1.6);
      P.ry = 38 * Math.sin(2 * Math.PI * 1.1 * s) * (1 - s);
      P.s = 1 + 0.03 * s;
      // the shadow holds still while it falls: a changing shadow would re-raster the layer every frame
      P.shx = 0.075; P.shy = 0.18; P.sho = 0.26; P.ct = 0;
    } else {
      const l = easeOut((u - 0.86) / 0.14);
      P.x = o.xL + o.dir * 0.03 * N * l;
      P.y = o.yL + 0.035 * N * l;
      P.rz = o.rL + o.dir * 3 * l;
      P.rx = 72; P.s = 1.03;
      P.shx = 0.015; P.shy = 0.03; P.shs = 0.96; P.sho = 0.5;
    }
    // exit: the heap skids off to the right
    const e = seg(p, o.out, o.out + HEAP_OUT.d);
    if (e > 0) {
      const k = e * e;
      P.x += (L.W + 1.4 * N - P.x) * k;
      P.y -= 0.04 * N * Math.sin(Math.PI * e);
      P.rz += o.dir * 70 * k;
      P.gone = e >= 1;
    }
    return P;
  },

  // the survivor after it has landed on the wall
  winPose(p, L, P) {
    const o = L.notes[WIN], N = L.N, WS = L.WS, below = L.Hn / 2 - L.oy;
    P.z = 40;
    const pe = seg(p, W_.peel[0], W_.peel[1]);
    const fl = seg(p, W_.fly[0], W_.fly[1]);
    if (pe > 0 && fl <= 0) {
      const k = easeOut(pe);
      P.rx = 16 * k; P.shy = 0.06 + 0.1 * k; P.sho = 0.34 - 0.06 * k; P.ct = 1 - k;
    }
    // where it hangs in the middle: its centre on the middle of the grid
    const cx = L.wc.x - N / 2;
    const cy = L.wc.y - L.oy - WS * below;
    if (fl > 0) {
      const e = easeInOut(fl);
      // an arc: up and toward the camera, then into place
      const mx = (o.x0 + cx) / 2 + (o.x0 > cx ? 0.3 : -0.3) * N, my = Math.min(o.y0, cy) - 0.25 * N;
      const q = 1 - e;
      P.x = q * q * o.x0 + 2 * q * e * mx + e * e * cx;
      P.y = q * q * o.y0 + 2 * q * e * my + e * e * cy;
      P.s = lerp(1, WS, easeInOut(seg(fl, 0.12, 0.92))) + 0.07 * WS * bump(seg(fl, 0.8, 1));
      P.rz = lerp(o.r0, -2.5, easeInOut(seg(fl, 0, 0.8))) + 6 * Math.sin(Math.PI * fl) * (1 - fl);
      P.rx = 16 * (1 - easeOut(seg(fl, 0, 0.7)));
      P.ry = (o.x0 > cx ? 22 : -22) * Math.sin(Math.PI * fl);
      P.shy = 0.16; P.sho = 0.28; P.ct = 0;   // lifted off the wall; held still (see the fall)
    }
    if (fl >= 1) {
      // the stamp's knock, a slow drift while it holds (turn and float: no re-raster), then away right
      const st = seg(p, W_.stamp[0], W_.stamp[1]);
      const knock = 0.035 * bump(seg(st, 0.36, 1));
      const h = easeInOut(seg(p, W_.hold[0], W_.hold[1]));
      P.s = WS * (1 - knock);
      P.x = cx + 0.03 * N * h; P.y = L.wc.y - L.oy - P.s * below - 0.05 * N * h;
      P.rz = -2.5 + 1.8 * h;
      const of = seg(p, W_.off[0], W_.off[1]);
      if (of > 0) {
        const k = Math.pow(of, 2.2);
        P.x += (L.W + 1.6 * WS * N - cx) * k + 0.15 * N * Math.sin(Math.PI * of);
        P.y += -0.35 * N * Math.sin(Math.PI * of * 0.8) + 0.4 * N * k;
        P.rz += 26 * k;
        P.ry = 28 * easeOut(of);
        P.shx = 0.08; P.shy = 0.16; P.sho = 0.26; P.ct = 0;
        P.gone = of >= 1;
      }
    }
    return P;
  },

  update(p, ctx) {
    const S = ctx.s;
    S.text.update(p);
    S.p = p;
    const L = S.L;
    if (!L) return;
    const N = L.N;

    // ---------- the glass
    const keys = L.keys;
    const lensOn = p > keys[0].t && p < keys[keys.length - 1].t;
    const [lx, ly] = hermite(keys, p);

    // ---------- notes
    const poses = NOTES.map((_, i) => this.pose(i, p, L));
    // survivor: crossfades to the orange painting under the glass; its verdict grows with it in flight
    const turn = easeInOut(seg(p, W_.turn[0], W_.turn[1])).toFixed(3);
    const carry = easeInOut(seg(p, W_.fly[0], W_.fly[1]));
    const fineT = `scale(${(1 + 0.75 * carry).toFixed(4)})`;
    const fineReal = (0.5 + 0.5 * carry).toFixed(3);
    const st = seg(p, W_.stamp[0], W_.stamp[1]);
    const hit = 0.36, before = seg(st, 0, hit);
    const stampT = `rotate(${f2(st < hit ? lerp(-30, -12, easeOut(before)) : -12)}deg) scale(${(st < hit ? lerp(2.1, 0.94, easeIn(before)) : lerp(0.94, 1, spring(seg(st, hit, 1), 6, 14))).toFixed(4)})`;
    const stampO = (st <= 0 ? 0 : st < hit ? clamp(before * 1.8) * 0.6 : 1).toFixed(3);
    const rg = seg(p, W_.stamp[0] + (W_.stamp[1] - W_.stamp[0]) * hit, W_.stamp[1] + 0.01);
    const ringT = `scale(${(1 + 0.45 * easeOut(rg)).toFixed(4)})`;
    const ringO = (rg > 0 && rg < 1 ? 0.75 * (1 - rg) * (1 - rg) : 0).toFixed(3);
    const glowO = (easeOut(seg(p, W_.turn[0], W_.turn[1] + 0.02)) * (1 - seg(p, W_.off[0], W_.off[0] + 0.03))).toFixed(3);
    const WP = poses[WIN];
    const glowT = `translate3d(${f2(WP.x + N / 2)}px, ${f2(WP.y + L.oy + WP.s * (L.Hn / 2 - L.oy))}px, 0) scale(${(WP.s * (1 + 0.08 * easeInOut(seg(p, W_.hold[0], W_.hold[1])))).toFixed(3)})`;

    const copies = lensOn ? S.copies : [S.A];
    for (const C of copies) {
      // (no inline `visibility` on anything in the lens copy: a visible child would show through its hidden lens)
      put(C.glow, 'transform', glowT);
      put(C.glow, 'opacity', glowO);
      C.notes.forEach((c, i) => {
        const P = poses[i], o = L.notes[i];
        // always 3D: each note is its own small layer, so a moving note never re-rasters the full-screen scene layer
        put(c.wrap, 'transform', `translate3d(${f2(P.x)}px, ${f2(P.y)}px, 0) perspective(${f2(L.P)}px) rotateX(${f2(P.rx)}deg) rotateY(${f2(P.ry)}deg) rotateZ(${f2(P.rz)}deg) scale(${P.s.toFixed(4)})`);
        put(c.wrap, 'opacity', P.gone ? '0' : P.o.toFixed(3));
        put(c.wrap, 'zIndex', String(P.z));
        put(c.sh, 'transform', `translate(${f2(P.shx * N)}px, ${f2(P.shy * N)}px) scale(${P.shs.toFixed(3)})`);
        put(c.sh, 'opacity', P.sho.toFixed(3));
        put(c.ct, 'opacity', (P.sho * 1.3 * P.ct).toFixed(3));

        if (c.strike) {
          put(c.strike, 'strokeDashoffset', (1 - easeOut(seg(p, o.leave, o.leave + STRIKE))).toFixed(4));
        } else {
          put(c.alt, 'opacity', turn);
          put(c.fine, 'transform', C === S.B ? 'none' : fineT);
          put(c.fine, 'opacity', C === S.B ? '1' : fineReal);
          put(c.stamp, 'transform', stampT);
          put(c.stamp, 'opacity', stampO);
          put(c.ring, 'transform', ringT);
          put(c.ring, 'opacity', ringO);
        }
      });
    }

    // ---------- lens + magnified copy + brass frame
    put(S.lens, 'visibility', lensOn ? 'visible' : 'hidden');
    put(S.mag, 'visibility', lensOn ? 'visible' : 'hidden');
    if (lensOn) {
      const r = L.r, MAG = L.MAG;
      const [ax] = hermite(keys, p - 0.004), [bx] = hermite(keys, p + 0.004);
      const vx = (bx - ax) / (L.W * 0.008);
      const tilt = clamp(vx * 0.05, -1, 1) * 13;
      put(S.lens, 'transform', `translate3d(${f2(lx - r)}px, ${f2(ly - r)}px, 0)`);
      // 2D on purpose: painted into the small lens layer instead of a 1.7× layer the size of the screen
      put(S.B.world, 'transform', `translate(${f2(r - MAG * lx)}px, ${f2(r - MAG * ly)}px) scale(${MAG})`);
      put(S.mag, 'transform', `translate3d(${f2(lx - S.lensFx * L.magW)}px, ${f2(ly - S.lensFy * L.magH)}px, 0) rotate(${f2(lerp(-4, -30, seg(ly, L.ang.y0, L.ang.y1)) + tilt)}deg)`);
    }
  },
};
