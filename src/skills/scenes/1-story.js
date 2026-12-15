// Skill scene 1: storytelling (global 0.065–0.235, words left). Contract: src/skills/scenes/README.md
//
// A typesetter's tray tips over. Loose letters drift in; the right ones fly into place, flip
// over to the set face and make the line "wear / your / wits."; the spares drop away; a kraft
// swing tag drops in on a jute string, hooks onto the orange period and swings to rest.
//
// Beat map (local p):
//   0.000–0.170  30 loose letters drift in from off-stage (top right) at three depths; the first
//                are on screen by ~0.01
//   0.150–0.452  the 13 letters of the line fly into place one after another, each flipping
//                over as it leaves (spares in the way get shoved clear); the period comes last
//   0.300–0.420  as "wits" begins, the spares fall away, nearest the line first: the line
//                stands alone the moment it completes
//   0.396–0.470  the period lands: a thump ripples back through the line
//   0.505–0.560  the swing tag drops in from above and hooks onto the period
//   0.560–0.830  it swings and settles; 4000 rolls up on its counter (0.575–0.74), lands with a
//                bump, the + pops (0.735–0.77) and bounces (to 0.83). The index jumps to 0.78.
//   0.830–0.955  exit: the tag swings out to the right, then flies off through the right edge,
//                below the nav, with its period
//   0.885–0.990  the line breaks from the end back; each letter is kicked up and falls, fading
//                as it passes the horizon
//
// Everything in update() is a pure function of p: scrolling up exactly undoes scrolling down.
import './1-story.css';
import { skillText, showBox } from '../shared.js';
import { clamp, lerp, seg, easeOut, easeInOut, rng, el } from '../../core/utils.js';

const LINES = ['wear', 'your', 'wits.'];
const SPARE = 'aeirostuwy?!,ewsr';    // the tray holds more letters than the line needs
const LH = 0.86;                       // line height of the set line, in em

// timing (local p)
const ENTER = 0.12;                                    // each letter's drift-in
const FLY0 = 0.15, FLY_STEP = 0.0172, FLY = 0.088;     // the line's letters, in reading order
const DOT_FLY = [0.372, 0.452];                        // the period: last, tossed higher
const THUMP = DOT_FLY[0] + 0.3 * (DOT_FLY[1] - DOT_FLY[0]);   // the moment the period lands
const DROP0 = 0.30, DROP_SPREAD = 0.045, DROP = 0.07;  // the spares fall away as "wits" begins
const FALL = [0.505, 0.56];                            // the tag drops in and hooks on
const SWING_END = 0.83;
const COUNT = [0.575, 0.74], PLUS = [0.735, 0.77], BUMP = [0.737, 0.79], HOP = [0.765, 0.83];   // 4000+ reads in full by 0.77
const OUT = [0.83, 0.885];                             // exit: the tag swings out to the right…
const FLING = [0.87, 0.955];                           // …then flies off, taking its period
const EXIT0 = 0.885, EXIT_STEP = 0.0036, EXIT = 0.064; // then the line breaks, from the end back
const TH0 = -30;                                       // the tag's tilt as it drops in (deg)

// loose looks: Bricolage at several weights, a few in Instrument Serif italic
const LOOKS = [
  { fw: 800 }, { fw: 300 }, { fw: 600 }, { fw: 200 }, { fw: 500 }, { fw: 700 },
  { serif: true }, { serif: true },
];
const COLORS = ['var(--cream)', 'var(--cream)', 'var(--cream)', 'var(--mint)', 'var(--mint)', 'var(--orange)'];

/** Damped spring 0 → 1 with overshoot that lands exactly on 1 at t = 1 (no end jump). */
function arrive(t, k, f) {
  t = clamp(t);
  const raw = (x) => 1 - Math.exp(-k * x) * Math.cos(f * x);
  return raw(t) + t * (1 - raw(1));
}
/** A damped wobble that is 0 at both ends of t (n whole). */
const wob = (t, n = 3, k = 4) => (t <= 0 || t >= 1 ? 0 : Math.exp(-k * t) * Math.sin(n * Math.PI * t));

const scene = {
  id: 'story',
  crumb: '## storytelling',

  mount(ctx) {
    const text = skillText(ctx, { n: '01', when: '2014', where: 'indore', title: 'Storytelling', line: 'My first company sold jokes on t‑shirts.', proof: 'witty vogue · “wear your wits” · started at 18', side: 'left' });
    const art = el('div', 'st-art');
    ctx.root.appendChild(art);

    // a hidden copy of the set line, measured on layout for the letters' final places
    const meas = el('div', 'st-measure');
    const mLines = LINES.map((w) => {
      const d = el('div', 'st-mline');
      d.appendChild(document.createTextNode(w));
      const bl = el('i', 'st-bl');          // zero-size inline-block: its top is the baseline
      d.appendChild(bl);
      meas.appendChild(d);
      return { d, tn: d.firstChild, bl };
    });
    art.appendChild(meas);

    const R = rng(2014);
    const tiles = [];
    const mkTile = (ch, hero) => {
      const node = el('div', `st-tile${hero ? ' st-tile--hero' : ''}`);
      const front = el('span', 'st-face st-face--loose');
      front.textContent = ch;
      let flip = null, back = null;
      if (hero) {
        flip = el('div', 'st-flip');
        back = el('span', `st-face st-face--set${ch === '.' ? ' is-dot' : ''}`);
        back.textContent = ch;
        flip.append(front, back);
        node.appendChild(flip);
      } else node.appendChild(front);
      art.appendChild(node);
      // per-letter randoms, drawn once so every layout is identical on every visit
      const r = Array.from({ length: 16 }, () => R());
      const t = { node, flip, front, back, hero, ch, r, w: 0, h: 0, c: {} };
      tiles.push(t);
      return t;
    };
    let k = 0;
    LINES.forEach((w, li) => [...w].forEach((ch, ci) => Object.assign(mkTile(ch, true), { k: k++, li, ci })));
    [...SPARE].forEach((ch) => mkTile(ch, false));

    // depth and look per tile: 0 far (small, soft), 1 mid, 2 near (big)
    const depths = tiles.map((_, i) => [0, 1, 2, 1, 0, 1, 2, 1, 0, 1][i % 10]);
    for (let i = depths.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [depths[i], depths[j]] = [depths[j], depths[i]]; }
    tiles.forEach((t, i) => {
      t.depth = depths[i];
      const look = LOOKS[Math.floor(t.r[0] * LOOKS.length)];
      t.color = COLORS[Math.floor(t.r[1] * COLORS.length)];
      if (t.ch === '.') { t.color = 'var(--orange)'; t.depth = 2; }
      const f = t.front.style;
      if (look.serif) { f.fontFamily = 'var(--f-serif)'; f.fontStyle = 'italic'; f.fontWeight = '400'; }
      else f.fontWeight = String(look.fw);
      f.color = t.color;
      t.front.classList.add(`st-d${t.depth}`);
      t.op0 = [0.72, 0.96, 1][t.depth];
      t.blur = t.depth === 0 ? 2 + t.r[3] * 1.2 : (t.depth === 2 && !t.hero ? 1.1 : 0);
      t.z = 1 + t.depth;
    });

    // the swing tag, drawn in code: kraft paper, a brass eyelet, a jute cord looped over the period
    const rig = el('div', 'st-rig');
    const digits = '0123456789'.split('').concat('0').map((d) => `<i>${d}</i>`).join('');
    const col = `<span class="st-col"><span class="st-strip">${digits}</span></span>`;
    rig.innerHTML = `
      <div class="st-swing">
        <i class="st-cord st-cord--back"></i>
        <div class="st-tag">
          <i class="st-eyelet"></i>
          <p class="st-tag-k">witty vogue</p>
          <p class="st-tag-k2">2014 · indore</p>
          <p class="st-num"><span class="st-digits">${col}${col}${col}${col}</span><b class="st-plus">+</b></p>
          <p class="st-tag-s">sold online in<br>the first 6 months</p>
        </div>
        <i class="st-cord st-cord--front"></i>
        <i class="st-loop"></i>
      </div>`;
    art.appendChild(rig);
    const q = (sel) => rig.querySelector(sel);

    ctx.s = {
      text, art, meas, mLines, tiles,
      heroes: tiles.filter((t) => t.hero),
      spares: tiles.filter((t) => !t.hero),
      rig, swing: q('.st-swing'), tag: q('.st-tag'),
      cords: [q('.st-cord--back'), q('.st-cord--front')], loop: q('.st-loop'),
      cols: [...rig.querySelectorAll('.st-col')], strips: [...rig.querySelectorAll('.st-strip')],
      digits: q('.st-digits'), plus: q('.st-plus'),
      c: {}, L: null, p: 0, last: -1,
    };

    const relayout = () => { layout(ctx); ctx.s.last = -1; scene.update(ctx.s.p, ctx); };
    layout(ctx);
    addEventListener('film:resize', relayout);
    if (document.fonts) {
      Promise.all([
        document.fonts.load('800 100px "Bricolage Grotesque Variable"'),
        document.fonts.load('italic 400 100px "Instrument Serif"'),
        document.fonts.load('600 40px "JetBrains Mono"'),
      ]).catch(() => {}).then(relayout);
      document.fonts.ready.then(relayout);
    }
  },

  update(p, ctx) {
    const s = ctx.s;
    s.p = p;
    s.text.update(p);
    if (p === s.last || !s.L) return;
    s.last = p;
    const L = s.L;
    const F = L.F;
    // things falling out of frame fade as they pass the horizon, so they never cross the timeline
    const sink = (y) => 1 - seg(y, L.hz - 0.1 * F, L.hz + 0.45 * F);

    // exit, part 1: the tag swings out to the right; part 2: it flies off, pulling the period out
    const so = seg(p, OUT[0], OUT[1]);
    const fl = seg(p, FLING[0], FLING[1]);

    // ---------- letters ----------
    let dotOff = [0, 0, 0, 1];   // the period's offset from its slot (dx, dy, rot, opacity), for the tag
    for (const t of s.tiles) {
      // loose: drift in from the top right, then float (slow drift + a little bob)
      const e = easeOut(seg(p, t.d, t.d + t.en));
      let x = lerp(t.x0, t.sx, e) + t.vx * p;
      let y = lerp(t.y0, t.sy, e) + Math.sin(Math.PI * e) * t.dip + t.vy * p + t.bobA * Math.sin(6.283 * (p * t.bobF + t.r[9]));
      let r = t.r0 + t.spin * (1 - e) + t.vr * p;
      let sc = t.s0, sx = 1, sy = 1, op = t.op0 * seg(p, t.d, t.d + 0.01), blur = t.blur, z = t.z, flipA = 0;
      // shoved clear of the line as it sets
      if (t.px || t.py) {
        const sh = arrive(seg(p, t.pp, t.pp + 0.06), 5, 7);
        x += t.px * sh; y += t.py * sh;
        r += 14 * Math.sign(t.px || t.py) * wob(seg(p, t.pp, t.pp + 0.08), 1, 2);
      }

      if (t.hero) {
        const ft = seg(p, t.f0, t.f0 + t.fd);
        if (ft > 0) {
          const a = arrive(ft, 4.5, 5.2);                  // reaches its slot at ft ≈ 0.3, overshoots, settles
          const arc = Math.sin(Math.PI * seg(ft, 0, 0.32));
          x = lerp(x, t.tx, a);
          y = lerp(y, t.ty, a) - t.arc * arc;
          r *= 1 - arrive(ft, 4.5, 6);
          sc = lerp(t.s0, 1, arrive(ft, 5, 6));
          flipA = 180 * easeInOut(seg(ft, 0, 0.18)) * t.fdir;   // set face (cream) before it nears the line
          blur = t.blur * (1 - seg(ft, 0, 0.25));
          op = lerp(op, 1, seg(ft, 0, 0.2));
          z = 6;
          const q = (t.ch === '.' ? 0.3 : 0.14) * wob(seg(ft, 0.26, 0.8), 1, 3);   // set: a squash as it lands
          sx = 1 + q * 0.7; sy = 1 - q;
        }
        // the period's landing thumps back through the line; the tag's catch tugs the period
        if (t.ch !== '.') y += 0.045 * F * wob(seg(p, THUMP + t.dd, THUMP + t.dd + 0.06));
        y += t.tug * 0.7 * L.tu * wob(seg(p, FALL[1], FALL[1] + 0.07));
        if (t.ch === '.') {
          // exit: the cord goes taut as the tag swings out (the period leans after it), then
          // the tag flies off up and to the right and pulls the period out of the line
          const lean = easeInOut(seg(so, 0.3, 1));
          x += 0.05 * F * lean + L.flingX * fl ** L.flingK;
          y -= 0.03 * F * lean + L.flingY * fl ** 2.2;
          r += 18 * lean + 260 * fl * fl;
          sc *= 1 + 0.25 * wob(seg(fl, 0, 0.3), 1, 2);
          op *= 1 - seg(fl, 0.9, 1);
          dotOff = [x - t.tx, y - t.ty, r, op];
        } else {
          // exit: the line breaks from the end back; each letter is kicked up and falls
          const xt = seg(p, t.e0, t.e0 + EXIT);
          if (xt > 0) {
            x += t.kvx * xt;
            y += -t.kup * xt + 0.5 * t.kg * xt * xt;
            r += t.kspin * xt;
            op *= sink(y) * (1 - seg(xt, 0.85, 1));
          }
        }
      } else {
        // the spares fall away as the line's last word begins
        const dt = seg(p, t.dp, t.dp + DROP);
        if (dt > 0) {
          x += t.kvx * dt;
          y += -t.kup * dt + 0.5 * t.kg * dt * dt;
          r += t.kspin * dt;
          op *= sink(y) * (1 - seg(dt, 0.8, 1));
        }
      }

      const c = t.c;
      const tr = `translate3d(${(x - t.w / 2).toFixed(1)}px,${(y - t.h / 2).toFixed(1)}px,0) rotate(${r.toFixed(2)}deg) scale(${(sc * sx).toFixed(3)},${(sc * sy).toFixed(3)})`;
      if (tr !== c.tr) { t.node.style.transform = tr; c.tr = tr; }
      const o = op.toFixed(3);
      if (o !== c.op) { t.node.style.opacity = o; c.op = o; }
      const f = blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : 'none';
      if (f !== c.f) { t.node.style.filter = f; c.f = f; }
      if (z !== c.z) { t.node.style.zIndex = String(z); c.z = z; }
      if (t.hero) {
        const fa = `${L.persp} rotateY(${flipA.toFixed(1)}deg)`;
        if (fa !== c.fa) { t.flip.style.transform = fa; c.fa = fa; }
        const set = Math.abs(flipA) >= 90 ? 1 : 0;
        if (set !== c.set) { t.front.style.opacity = String(1 - set); t.back.style.opacity = String(set); c.set = set; }
      }
    }

    // ---------- the swing tag ----------
    const c = s.c;
    // shown (parked above the frame) from the start, so the card is painted before it drops in
    const on = p < FLING[0] || dotOff[3] > 0.001;
    const vis = on ? '1' : '0';
    if (vis !== c.vis) { s.rig.style.opacity = vis; c.vis = vis; }
    if (on) {
      const tf = seg(p, FALL[0], FALL[1]);
      const away = 1 - tf * tf;                        // falls in under gravity
      const ts = seg(p, FALL[1], SWING_END);
      // nearly upright while it falls past the nav, tilting into the catch; then a damped swing
      let th = ts > 0 ? TH0 * Math.exp(-3.3 * ts) * Math.cos(6.283 * 2.6 * ts) : lerp(-6, TH0, tf * tf);
      const phi = 0.45 * TH0 * wob(ts, 5, 3);         // the card lags its cord a little
      // exit: a small back-swing, then out to the right (card level with its period), then it
      // keeps turning as it flies off
      th += 14 * Math.sin(Math.PI * seg(so, 0, 0.35)) - 82 * easeInOut(seg(so, 0.15, 1)) - L.flingSpin * fl * fl;
      const px = L.dot.x + away * L.tagDX + dotOff[0];
      const py = L.dot.y - away * L.tagDY + dotOff[1];
      const tr = `translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0)`;
      if (tr !== c.tr) { s.rig.style.transform = tr; c.tr = tr; }
      const sw = `rotate(${th.toFixed(2)}deg)`;
      if (sw !== c.sw) { s.swing.style.transform = sw; c.sw = sw; }
      const tg = `rotate(${phi.toFixed(2)}deg)`;
      if (tg !== c.tg) { s.tag.style.transform = tg; c.tg = tg; }

      // the counter rolls up like an odometer: 0000 → 4000, then lands with a bump
      const v = 4000 * easeOut(seg(p, COUNT[0], COUNT[1]));
      for (let i = 0; i < 4; i++) {
        const pow = 10 ** (3 - i);                     // thousands, hundreds, tens, ones
        // a real odometer: a wheel turns only while every wheel below it turns 9 → 0
        const pos = pow === 1 ? v % 10 : (Math.floor(v / pow) % 10) + clamp((v % pow) - (pow - 1));
        const st = `translate3d(0,${(-pos).toFixed(3)}em,0)`;
        if (st !== c[`st${i}`]) { s.strips[i].style.transform = st; c[`st${i}`] = st; }
        const lit = pow === 1 ? 1 : 0.24 + 0.76 * seg(v, pow * 0.9, pow);
        const lo = lit.toFixed(3);
        if (lo !== c[`lo${i}`]) { s.cols[i].style.opacity = lo; c[`lo${i}`] = lo; }
      }
      const bump = `scale(${(1 + 0.12 * wob(seg(p, BUMP[0], BUMP[1]), 2, 3)).toFixed(3)})`;
      if (bump !== c.bump) { s.digits.style.transform = bump; c.bump = bump; }
      // the + pops in, then bounces twice
      const pt = seg(p, PLUS[0], PLUS[1]);
      const pk = arrive(pt, 5, 10);
      const hop = 0.22 * Math.abs(wob(seg(p, HOP[0], HOP[1]), 2, 2.2));
      const pl = `translate3d(0,${(-hop).toFixed(3)}em,0) scale(${pk.toFixed(3)}) rotate(${((1 - pk) * -40 + hop * 60).toFixed(1)}deg)`;
      if (pl !== c.pl) { s.plus.style.transform = pl; c.pl = pl; }
      const po = clamp(pt * 4).toFixed(3);
      if (po !== c.po) { s.plus.style.opacity = po; c.po = po; }
    }
  },
};

/** Lay out in px from showBox: the set line, the tag under its period, and the loose scatter. */
function layout(ctx) {
  const s = ctx.s;
  const b = showBox(ctx, 'left');
  const { u, vw, vh, mobile } = b;
  const hz = b.horizon;

  // room for the set line + the tag hanging under it
  let top, bottomMin, bottomMax, cx, minX, maxX, textBottom = 0;
  let F, tu;
  if (mobile) {
    const tb = s.text.box;
    textBottom = tb.offsetTop + tb.offsetHeight;
    top = Math.max(textBottom + 30, vh * 0.27);
    // the tag stays above the horizon when there's room; on short phones it may hang in front
    // of the floor, down to the picture box's bottom (the timeline strip stays clear)
    bottomMin = hz - 16; bottomMax = b.y + b.h - 6;
    cx = vw / 2; minX = 14; maxX = vw - 14;
    F = Math.min(vw * 0.235, 96);
    tu = Math.max(10.5, Math.min(vw * 0.028, 11.5));    // the tag keeps a readable size; the line gives
  } else {
    top = b.y + 1.6 * u;
    bottomMin = bottomMax = hz - 1.1 * u;
    cx = b.cx; minX = b.x; maxX = b.x + b.w;
    F = 8.2 * u;
    tu = 1.08 * u;
  }
  const TAG = 19.4;                                      // hang 2.4tu + card 17tu, in tu
  let M, bottom;
  for (let pass = 0; pass < 4; pass++) {
    M = measure(s, F);
    M.inkTop = M.base[0] - M.ascWear;
    const lineH = M.dot.y - M.inkTop;
    M.total = lineH + TAG * tu;
    bottom = clamp(top + M.total, bottomMin, bottomMax);
    const wide = Math.max(M.W, M.dot.x + 6.6 * tu) - Math.min(0, M.dot.x - 6.6 * tu);
    const kW = (maxX - minX) / wide;
    if (mobile) {
      const kF = Math.min((bottom - top - TAG * tu) / lineH, kW);
      if (kF >= 0.995 || pass === 3) break;
      F *= Math.max(0.3, kF);
    } else {
      const k = Math.min((bottom - top) / M.total, kW);
      if (k >= 0.995 || pass === 3) break;
      F *= k; tu *= k;
    }
  }
  const unionL = Math.min(0, M.dot.x - 6.6 * tu);
  const unionR = Math.max(M.W, M.dot.x + 6.6 * tu);
  const L0 = cx - (unionL + unionR) / 2;
  const T0 = top + Math.max(0, bottom - top - M.total) * 0.42 - M.inkTop;

  s.art.style.setProperty('--F', `${F.toFixed(2)}px`);
  s.art.style.setProperty('--tu', `${tu.toFixed(3)}px`);
  const dotX = L0 + M.dot.x, dotY = T0 + M.dot.y;
  const L = s.L = {
    F, tu, mobile, hz,
    persp: `perspective(${(F * 5).toFixed(0)}px)`,
    dot: { x: dotX, y: dotY },
    tagDX: -0.01 * vw,                                   // drops in almost straight down (clear of the index pill)
    tagDY: dotY + 20 * tu + 0.1 * vh,
    // exit: out through the right edge, rising only a little and turning only a little, so the
    // card never reaches the nav (or sweeps back over the words)
    flingX: vw - dotX + 9 * tu,
    flingY: Math.min(0.1 * vh, Math.max(0, dotY - 22 * tu - 96)),
    flingK: 1.15,
    flingSpin: 30,
  };

  // the line's letters: final slots
  const lineCx = L0 + M.W / 2;
  s.heroes.forEach((t) => {
    const m = M.chars[t.k];
    t.w = m.w; t.h = F * LH;
    t.tx = L0 + m.x + m.w / 2;
    t.ty = T0 + m.top + t.h / 2;
    t.node.style.width = `${t.w.toFixed(2)}px`;
    t.node.style.height = `${t.h.toFixed(2)}px`;
  });
  s.spares.forEach((t) => {
    t.w = F * 0.62; t.h = F * LH;
    t.node.style.width = `${t.w.toFixed(2)}px`;
    t.node.style.height = `${t.h.toFixed(2)}px`;
  });

  // the loose scatter: a jittered grid across the picture's side, cells shuffled
  const sx0 = mobile ? 18 : b.x + 1.5 * u, sx1 = mobile ? vw - 18 : vw - 3 * u;
  const sy0 = mobile ? top - 14 : b.y + 2 * u, sy1 = mobile ? hz - 30 : hz - 4 * u;
  const cols = mobile ? 5 : 6, rows = Math.ceil(s.tiles.length / cols);
  const cells = Array.from({ length: cols * rows }, (_, i) => i);
  const R = rng(7);
  for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; }
  const cw = (sx1 - sx0) / cols, ch = (sy1 - sy0) / rows;
  const mScale = mobile ? 0.8 : 1;
  s.tiles.forEach((t, i) => {
    const r = t.r;
    const cell = cells[i];
    t.sx = sx0 + (cell % cols + 0.5 + (r[4] - 0.5) * 0.7) * cw;
    t.sy = sy0 + (Math.floor(cell / cols) + 0.5 + (r[5] - 0.5) * 0.7) * ch;
    t.s0 = [0.3 + r[2] * 0.16, 0.56 + r[2] * 0.3, 1.0 + r[2] * 0.36][t.depth] * mScale;
    const far = [0.55, 0.8, 1.1][t.depth];
    t.x0 = vw + t.w * t.s0 * 0.6 + (0.02 + r[6] * 0.22) * vw * far;   // off-stage right…
    t.y0 = mobile                                          // …and above: a spill from the top right
      ? Math.max(t.sy - (0.03 + r[7] * 0.12) * vh * far, top + t.h * 0.3)   // (phones: below the words)
      : t.sy - (0.1 + r[7] * 0.36) * vh * far;
    t.dip = (0.03 + r[8] * 0.05) * vh;
    t.d = t.hero ? r[10] * 0.03 : 0.004 + r[10] * 0.05;
    t.en = ENTER;
    t.r0 = (r[11] - 0.5) * 50;
    t.spin = (r[12] - 0.5) * 320;
    t.vx = -(20 + 60 * t.depth) * (0.6 + r[13] * 0.8) * (mobile ? 0.5 : 1);
    if (mobile) {
      // phones: every loose letter stays inside the screen, drifting toward the middle
      const hw = t.w * t.s0 * 0.5 + 6;
      t.sx = clamp(t.sx, hw, vw - hw);
      if (t.sx < vw / 2) t.vx = -t.vx;
    }
    t.vy = (r[14] - 0.5) * 40;
    t.vr = (r[15] - 0.5) * 40;
    t.bobA = (2 + 3 * t.depth) * (mobile ? 0.6 : 1);
    t.bobF = 1.5 + r[3] * 2;
  });
  // the four nearest the right edge lead the spill, quicker: on screen by p ≈ 0.01
  [...s.tiles].sort((a, c) => c.sx - a.sx).slice(0, 4).forEach((t) => {
    t.d = 0; t.en = 0.045;
    t.x0 = vw + t.w * t.s0 * 0.55 + 0.02 * vw;
    t.y0 = mobile ? t.y0 : t.sy - 0.05 * vh;
  });

  // keep-out zones: each word's own box, wide on its right so a stray letter can't read as part
  // of the word. Letters resting in one get shoved clear when that word starts to set.
  const zones = M.lines.map((ln, i) => ({
    x0: L0 + ln.left - 0.22 * F, x1: L0 + ln.right + 0.65 * F,
    y0: T0 + (i === 0 ? M.inkTop - 0.12 * F : ln.top), y1: T0 + ln.top + F * LH + 0.05 * F,
    land: s.heroes.find((h) => h.li === i),               // first letter of the word
  }));
  const blockL = Math.min(...zones.map((z) => z.x0)), blockT = zones[0].y0, blockB = zones[2].y1;
  const lim = mobile
    ? { x0: 6, x1: vw - 6, y0: textBottom + 6, y1: hz - 0.14 * F }
    : { x0: b.x - 2 * u, x1: vw - 6, y0: 86, y1: hz - 0.14 * F };
  const hits = (x, y, hw, hh) => zones.filter((z) => x + hw > z.x0 && x - hw < z.x1 && y + hh > z.y0 && y - hh < z.y1);
  const inLim = (x, y, hw, hh) => x - hw >= lim.x0 && x + hw <= lim.x1 && y - hh >= lim.y0 && y + hh <= lim.y1;

  // the line's letters: flight, thump ripple, tug, exit kick
  const lineW = Math.max(1, M.W);
  s.heroes.forEach((t) => {
    const r = t.r;
    const isDot = t.ch === '.';
    t.f0 = isDot ? DOT_FLY[0] : FLY0 + t.k * FLY_STEP;
    t.fd = isDot ? DOT_FLY[1] - DOT_FLY[0] : FLY;
    t.arc = (isDot ? 0.22 : 0.05 + r[8] * 0.08) * vh;
    t.fdir = r[9] < 0.5 ? -1 : 1;
    t.dd = 0.035 * clamp((dotX - t.tx) / lineW) + 0.01 * (2 - t.li);
    t.tug = isDot ? 1 : (t.k === 11 ? 0.35 : 0);       // the 's' next to the period feels the catch
    t.e0 = EXIT0 + (11 - t.k) * EXIT_STEP;               // 's' first, 'w' last (the period goes with the tag)
    t.kvx = (t.tx - lineCx) * 0.7 + (r[11] - 0.4) * 0.12 * vw;
    t.kup = (0.1 + r[12] * 0.16) * vh;
    t.kg = 2 * (hz + 0.5 * F - t.ty + t.kup);          // reaches the horizon (and has faded) as its window ends
    t.kspin = (r[13] - 0.5) * 520;
  });

  // shove: for each letter resting in a zone, the cheapest way out that stays on screen. Near a
  // word's end, up or down is preferred over sideways.
  // (judged where the letter will have drifted to by then, not where it first lands)
  const at = (t) => [t.sx + t.vx * DROP0, t.sy + t.vy * DROP0];
  s.tiles.forEach((t) => {
    t.px = 0; t.py = 0; t.pp = 1;
    const hw = t.w * t.s0 * 0.5, hh = t.h * t.s0 * 0.42;
    const [ex, ey] = at(t);
    const zs = hits(ex, ey, hw, hh);
    if (!zs.length) return;
    const when = Math.min(...zs.map((z) => z.land.f0 + z.land.fd * 0.18));
    if (t.hero && when >= t.f0) return;                 // it leaves for its own slot first
    const rowR = (y) => Math.max(-Infinity, ...zones.filter((z) => y + hh > z.y0 && y - hh < z.y1).map((z) => z.x1));
    const nearEnd = zs.some((z) => ex > z.x1 - 0.95 * F);
    const cands = [
      [rowR(ey) + hw + 2 - ex, 0, nearEnd ? 2.2 : 1],
      [blockL - hw - 2 - ex, 0, nearEnd ? 2.2 : 1],
      [0, blockT - hh - 2 - ey, 1],
      [0, blockB + hh + 2 - ey, 1],
    ];
    let best = null;
    for (const [dx, dy, w] of cands) {
      const nx = ex + dx, ny = ey + dy;
      if (!inLim(nx, ny, hw, hh) || hits(nx, ny, hw, hh).length) continue;
      const cost = Math.hypot(dx, dy) * w;
      if (!best || cost < best[2]) best = [dx, dy, cost];
    }
    t.pp = when;
    if (best) { t.px = best[0]; t.py = best[1]; }
    else t.pp = -1;                                     // nowhere to go: it falls away instead
  });

  // the spares: no orange near the line; they fall away nearest-first as "wits" begins
  const distToBlock = (x, y) => Math.hypot(Math.max(0, blockL - x, x - zones[0].x1), Math.max(0, blockT - y, y - blockB));
  const ds = s.spares.map((t) => { const [ex, ey] = at(t); return distToBlock(ex + t.px, ey + t.py); });
  const maxD = Math.max(1, ...ds);
  s.spares.forEach((t, i) => {
    const r = t.r;
    t.near = ds[i] < 1.2 * F;
    t.dp = DROP0 + DROP_SPREAD * clamp(ds[i] / maxD);
    if (t.pp < 0) { t.dp = Math.min(t.dp, FLY0 + 0.02); t.pp = 1; }
    t.kvx = (r[11] - 0.5) * 0.14 * vw;
    t.kup = (0.02 + r[12] * 0.05) * vh;
    t.kg = 2 * (hz + 0.5 * F - (t.sy + t.py) + t.kup);
    t.kspin = (r[13] - 0.5) * 360;
  });

  // orange only where it reads as an accent: never on a spare near the line, never on a letter
  // resting against another one (an orange glyph under a cream one looks like a smudge)
  const rest = s.tiles.map((t) => { const [ex, ey] = at(t); return [ex + t.px, ey + t.py, Math.max(t.w, t.h) * t.s0 * 0.45]; });
  s.tiles.forEach((t, i) => {
    let color = t.color;
    if (color === 'var(--orange)' && t.ch !== '.') {
      const [x, y, rr] = rest[i];
      const crowded = rest.some(([x2, y2, r2], j) => j !== i && Math.hypot(x - x2, y - y2) < (rr + r2) * 0.85);
      if (crowded || t.near) color = t.near ? 'var(--cream)' : 'var(--mint)';
    }
    if (t.front.style.color !== color) t.front.style.color = color;
  });

  // the tag rig: cords from the loop round the period down to the eyelet (in the swing's frame)
  const hang = 2.4 * tu, holeY = 1.9 * tu;
  const loopR = M.dotR + 0.38 * tu;
  s.loop.style.cssText = `left:${(-loopR).toFixed(2)}px;top:${(-loopR).toFixed(2)}px;width:${(2 * loopR).toFixed(2)}px;height:${(2 * loopR).toFixed(2)}px`;
  const cord = (node, xt, xb) => {
    const yt = loopR * 0.8, yb = hang + holeY;
    const len = Math.hypot(xb - xt, yb - yt);
    const ang = Math.atan2(-(xb - xt), yb - yt) * 180 / Math.PI;
    node.style.cssText = `left:${(xt - 0.13 * tu).toFixed(2)}px;top:${yt.toFixed(2)}px;height:${len.toFixed(2)}px;transform:rotate(${ang.toFixed(2)}deg)`;
  };
  cord(s.cords[0], -0.3 * tu, -0.08 * tu);
  cord(s.cords[1], 0.3 * tu, 0.08 * tu);
}

/** Measure the set line at font size F: char slots (kerned), each word's box, baselines, the period's dot. */
function measure(s, F) {
  const meas = s.meas;
  meas.style.fontSize = `${F}px`;
  const base = meas.getBoundingClientRect();
  const chars = [];
  let W = 0;
  const range = document.createRange();
  const lines = s.mLines.map(({ d, tn, bl }) => {
    const top = d.offsetTop;
    const baseline = bl.offsetTop;
    let left = Infinity, right = 0;
    for (let i = 0; i < tn.length; i++) {
      range.setStart(tn, i); range.setEnd(tn, i + 1);
      const rc = range.getBoundingClientRect();
      chars.push({ x: rc.left - base.left, w: rc.width, top });
      left = Math.min(left, rc.left - base.left);
      right = Math.max(right, rc.right - base.left);
    }
    W = Math.max(W, right);
    return { top, baseline, left, right };
  });
  // ink metrics from a canvas in the same face (fallbacks if the font isn't ready yet)
  const cv = measure.cv || (measure.cv = document.createElement('canvas').getContext('2d'));
  cv.font = `800 ${F}px "Bricolage Grotesque Variable", "Bricolage Grotesque", sans-serif`;
  const mw = cv.measureText('wear');
  const md = cv.measureText('.');
  const ascWear = mw.actualBoundingBoxAscent > 0 ? mw.actualBoundingBoxAscent : 0.52 * F;
  const last = chars[chars.length - 1];
  const b3 = lines[2].baseline;
  let dot;
  if (md.actualBoundingBoxAscent > 0) {
    dot = {
      x: last.x + (md.actualBoundingBoxRight - md.actualBoundingBoxLeft) / 2,
      y: b3 - (md.actualBoundingBoxAscent - md.actualBoundingBoxDescent) / 2,
      r: (md.actualBoundingBoxRight + md.actualBoundingBoxLeft) / 2,
    };
  } else dot = { x: last.x + last.w * 0.45, y: b3 - 0.1 * F, r: 0.1 * F };
  return { chars, W, lines, base: lines.map((l) => l.baseline), ascWear, dot, dotR: dot.r };
}

export default scene;
