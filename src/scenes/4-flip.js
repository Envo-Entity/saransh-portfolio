// Scene 4 · Upside down: the ending.
// Owner: scene agent. Only edit this file and 4-flip.css.
// Contract: see src/scenes/README.md
//
// Beats (local p):
//   0.00–0.05  empty green stage (clean hand-off from the previous scene)
//   0.05       HARD CUT to night: panel, night floor, seeded stars
//   0.07–0.20  the bar + Saransh drop in from the flies (4 falling frames, stepped bounce)
//   0.13–0.34  pendulum swing around the bar (rotateX: the bar stays level), settling
//   0.17–0.22  headline pops in, every letter upside down (line by line)
//   0.22–0.46  letters flip right-way-up, one by one, left to right
//   0.47–0.53  aside "so flip them." springs up
//   0.60–0.66  text steps away
//   0.63–0.72  the rig is hauled back up into the flies
//   0.70–0.83  SARAN sh rises letter by letter
//   0.83–0.88  the orange dot lands last, with a hop
//   0.88–0.94  `> next: whatever's worth building.` types, then the cursor blinks (tick)
//   0.94–0.98  links pop in.  ≥0.98 final frame holds.
import './4-flip.css';

const HEAD_LINES = ['Most good ideas', 'look wrong', 'at first.'];
const TYPED = "> next: whatever's worth building.";
const LINKS = [
  ['linkedin', 'https://www.linkedin.com/in/saransh-hasija-23011996/'],
  // TODO: replace with Saransh's real X handle
  ['x', 'https://x.com/'],
  // TODO: replace with Saransh's real email address
  ['email', 'mailto:hello@example.com'],
];

// keyframes for t in 0..1, smoothly interpolated between frames (60fps, no stepping)
const kf = (arr, t) => {
  const x = Math.min(1, Math.max(0, t)) * (arr.length - 1);
  const i = Math.min(arr.length - 2, Math.floor(x));
  const f = x - i, e = f * f * (3 - 2 * f);
  const a = arr[i], b = arr[i + 1];
  return Array.isArray(a) ? a.map((v, k) => v + (b[k] - v) * e) : a + (b - a) * e;
};

// per-letter flip: 180° (upside down) → a few drawn frames → upright, with a small hop
const FLIP_A = [180, 180, 132, 70, -16, 7, 0];
const FLIP_Y = [0, 0, -0.1, -0.18, -0.08, 0, 0];
// swing around the bar after the drop (degrees of rotateX)
const SWING = [0, 0, 22, -15, 9, -5, 2.5, -1, 0];
// drop bounce once the bar hits its mark (vh)
const BOUNCE = [3.2, -1.6, 0.7, 0];
// hauled back up (vh): a dip of anticipation, then up and out
const HAUL = [0, 1.6, -6, -26, -60, -115];
// dot landing: [x em, y em, scaleX, scaleY]
const HOP = [
  [1.6, -2.3, 1, 1], [1.15, -1.9, 1, 1], [0.7, -1.2, 1, 1], [0.3, -0.45, 0.9, 1.1],
  [0, 0, 1.35, 0.65], [0, -0.5, 0.92, 1.08], [0, 0, 1.15, 0.85], [0, 0, 1, 1],
];

export default {
  id: 'flip',
  crumb: '## next',

  mount(ctx) {
    const { el, rng, splitChars } = ctx.utils;
    const root = ctx.root;
    const S = (ctx.s = { cursorOn: true, typed: false, settled: false, twk: [] });

    // ---------- night world (hard cut) ----------
    const night = el('div', 'fl-night');
    const stars = el('div', 'fl-stars');
    const r = rng(1857);
    const mob = ctx.isMobile();
    const inZone = (x, y) => (mob ? y > 30 && y < 56 : x > 17 && x < 83 && y > 22 && y < 65);
    for (let i = 0; i < 52; i++) {
      const big = r() < (mob ? 0.06 : 0.12);
      // keep the finale's text block clear, so no star reads as a stray dot or colon
      let x, y, tries = 0;
      do { x = r() * 100; y = 1 + r() * 72; } while (inZone(x, y) && ++tries < 12);
      const s = el('i', big ? 'fl-star fl-star--big' : 'fl-star');
      const size = big ? 7 + r() * 5 : 1.4 + r() * 2.2;
      s.style.left = `${x.toFixed(2)}vw`;
      s.style.top = `${y.toFixed(2)}vh`;
      s.style.width = s.style.height = `${size.toFixed(1)}px`;
      const base = big ? 0.9 : 0.35 + r() * 0.55;
      s.style.opacity = base.toFixed(2);
      stars.appendChild(s);
      if (big || i % 6 === 0) S.twk.push({ el: s, base, w: 1.3 + r() * 2.2, ph: r() * 6.28, q: -1 });
    }
    const floor = el('div', 'fl-floor');
    const pool = el('div', 'fl-pool');
    const spot = el('div', 'fl-pool fl-pool--end'); // the finale's own pool of light, centre stage
    night.append(stars, floor, pool, spot);

    // ---------- the rig: full-width bar + Saransh hanging from it ----------
    const rig = el('div', 'fl-rig');
    const bar = el('div', 'fl-bar');
    const man = el('div', 'fl-man');
    const swing = el('div', 'fl-swing');
    const sway = el('div', 'fl-sway');
    const a = ctx.asset('a-people/upside-down');
    const img = document.createElement('img');
    img.src = a.src; img.alt = ''; img.width = a.w; img.height = a.h; img.decoding = 'async';
    img.className = 'fl-img';
    sway.appendChild(img); swing.appendChild(sway); man.appendChild(swing);
    // a second copy of the bar drawn IN FRONT of him, with gaps where his legs hook
    // over it: hides the photo's own (slightly different) bar so the seam disappears
    const barFront = el('div', 'fl-bar fl-bar--front');
    rig.append(bar, man, barFront);

    // ---------- headline: every letter starts upside down ----------
    const head = el('div', 'fl-head');
    const lines = [];
    const chars = [];
    for (const line of HEAD_LINES) {
      const ln = el('div', 'fl-line');
      line.split(' ').forEach((w, wi, arr) => {
        const word = el('span', 'fl-word');
        word.textContent = w;
        for (const c of splitChars(word)) chars.push(c);
        ln.appendChild(word);
        if (wi < arr.length - 1) ln.appendChild(document.createTextNode(' '));
      });
      head.appendChild(ln);
      lines.push(ln);
    }
    const aside = el('div', 'fl-aside', 'so flip them.');

    // ---------- finale ----------
    const end = el('div', 'fl-end');
    const wm = el('div', 'wordmark fl-wm');
    const wa = el('span', 'fl-wm__a'); wa.textContent = 'SARAN';
    const dot = el('i', 'dot fl-wm__dot');
    const wb = el('em', 'fl-wm__b'); wb.textContent = 'sh';
    wm.append(wa, dot, wb);
    const wmChars = [...splitChars(wa), ...splitChars(wb)];
    const term = el('div', 'fl-term');
    const typed = el('span', 'fl-typed');
    const cursor = el('i', 'fl-cursor');
    term.append(typed, cursor);
    const links = el('nav', 'fl-links');
    links.setAttribute('aria-label', 'Elsewhere');
    const linkBits = [];
    LINKS.forEach(([label, href], i) => {
      if (i) { const sep = el('span', 'fl-sep', '·'); links.appendChild(sep); linkBits.push(sep); }
      const aEl = el('a', 'fl-link interactive');
      aEl.href = href; aEl.textContent = label;
      if (!href.startsWith('mailto:')) { aEl.target = '_blank'; aEl.rel = 'noopener'; }
      links.appendChild(aEl); linkBits.push(aEl);
    });
    end.append(wm, term, links);

    root.append(night, rig, head, aside, end);
    Object.assign(S, { night, pool, spot, rig, swing, sway, head, lines, chars, aside, end, wm, wmChars, dot, typed, cursor, links, linkBits, linksOn: null });
  },

  update(p, ctx) {
    const { seg, steps, steppedSpring, clamp } = ctx.utils;
    const S = ctx.s;

    // 1) hard cut: no fade
    const isNight = p >= 0.05;
    S.night.style.opacity = isNight ? 1 : 0;

    // 2) the rig drops: 4 falling frames, then a stepped bounce; later it's hauled away
    const tD = seg(p, 0.07, 0.2);
    let y;
    if (tD <= 0) y = -120;
    else if (tD < 0.5) { const f = steps(tD / 0.5, 4); y = -110 * (1 - f * f); }
    else y = kf(BOUNCE, seg(tD, 0.5, 1));
    const tH = seg(p, 0.63, 0.72);
    if (tH > 0) y += kf(HAUL, tH);
    S.rig.style.opacity = tD > 0 && tH < 1 ? 1 : 0;
    S.rig.style.transform = `translate3d(0, ${y}vh, 0)`;
    S.swing.style.transform = `perspective(1600px) rotateX(${kf(SWING, seg(p, 0.13, 0.34))}deg)`;
    S.settled = p > 0.34 && p < 0.63;
    // pool of light under him, only while he hangs there
    S.pool.style.opacity = tD >= 0.5 && tH < 0.4 ? 1 : 0;

    // 3) headline: lines pop in upside down, then letters flip one by one
    S.lines.forEach((ln, i) => { ln.style.opacity = p >= 0.17 + i * 0.02 ? 1 : 0; });
    const tF = seg(p, 0.22, 0.46);
    const n = S.chars.length, st = 0.32, span = n * st + 1;
    for (let i = 0; i < n; i++) {
      const t = clamp(tF * span - i * st);
      S.chars[i].style.transform = `translateY(${kf(FLIP_Y, t)}em) rotate(${kf(FLIP_A, t)}deg)`;
    }
    // 4) aside
    const tA = seg(p, 0.47, 0.53);
    S.aside.style.opacity = tA > 0 ? 1 : 0;
    const sa = steppedSpring(tA, 6);
    // 5) both step away
    const tO = seg(p, 0.6, 0.66);
    const outO = 1 - steps(tO, 3);
    const outY = -steps(tO, 3) * 2.5;
    S.head.style.opacity = outO;
    S.head.style.transform = `translateY(${outY}vh)`;
    S.aside.style.transform = `translateY(calc(${(1 - sa) * 0.9}em + ${outY}vh)) rotate(-4deg)`;
    if (tO > 0) S.aside.style.opacity = outO;

    // 6) wordmark rises letter by letter
    const tW = seg(p, 0.7, 0.83);
    S.end.style.opacity = tW > 0 ? 1 : 0;
    S.spot.style.opacity = steps(seg(p, 0.7, 0.76), 3);
    const m = S.wmChars.length, ws = 0.55, wspan = m * ws + 1;
    for (let i = 0; i < m; i++) {
      const t = clamp(tW * wspan - i * ws);
      S.wmChars[i].style.transform = `translateY(${((1 - steppedSpring(t, 6)) * 118).toFixed(1)}%)`;
    }
    // 7) the dot lands last, with a hop
    const tDot = seg(p, 0.83, 0.88);
    const [dx, dy, sx, sy] = kf(HOP, tDot);
    S.dot.style.opacity = tDot > 0 ? 1 : 0;
    S.dot.style.transform = `translate(${dx}em, ${dy}em) scale(${sx}, ${sy})`;

    // 8) terminal line + cursor
    const tT = seg(p, 0.88, 0.94);
    ctx.utils.typeInto(S.typed, TYPED, tT);
    S.typedDone = tT >= 1;
    S.cursorVis = tT > 0;
    S.cursor.style.opacity = S.cursorVis && (!S.typedDone || S.cursorOn) ? 1 : 0;

    // 9) links
    const tL = seg(p, 0.94, 0.98);
    const on = tL > 0;
    if (on !== S.linksOn) { S.linksOn = on; S.links.style.visibility = on ? 'visible' : 'hidden'; }
    S.linkBits.forEach((b, i) => {
      const t = clamp(tL * 2.2 - i * 0.3);
      b.style.opacity = t > 0 ? 1 : 0;
      b.style.transform = `translateY(${((1 - steppedSpring(t, 5)) * 0.6).toFixed(3)}em)`;
    });
  },

  tick(time, ctx) {
    const S = ctx.s;
    if (!S) return;
    // smooth twinkle, every frame
    for (const s of S.twk) {
      const v = 0.5 + 0.5 * Math.sin(time * s.w + s.ph);
      s.el.style.opacity = (s.base * (0.25 + 0.75 * v * v)).toFixed(3);
    }
    // a very slight idle sway once settled (continuous)
    const sw = S.settled ? Math.sin(time * 1.9) * 1.6 : 0;
    if (sw !== S.lastSway) { S.lastSway = sw; S.sway.style.transform = `perspective(1600px) rotateX(${sw.toFixed(3)}deg)`; }
    // block cursor blinks once the line is typed
    const on = Math.floor(time / 0.53) % 2 === 0;
    if (on !== S.cursorOn) {
      S.cursorOn = on;
      if (S.cursorVis && S.typedDone) S.cursor.style.opacity = on ? 1 : 0;
    }
  },
};
