// Skill scene 5 · taste: Good taste · now (global 0.614–0.904, words left). The payoff.
// Contract: src/skills/scenes/README.md
//
// A late-90s home page slams in over the whole stage (it covers the timeline too, the only
// scene that does) and gets fixed one decision at a time. Each decision is typed into a small
// terminal log in the corner first, held long enough to read, then happens. The last one peels
// the flat page off like a sheet. The words are printed on that sheet, exactly where the shared
// skillText block sits on the real wall underneath, so as the sheet comes away they never move.
//
// Two clocks. The 90s page and The Kiss run on p = P × QK (P is the scene's local progress),
// so they keep the pace they were tuned at; the products and the exit run on P.
//
// Beat map (p; on desktop 0.01 ≈ 22px of scroll). Each caption is fully typed, then
// stays the live line for 0.09–0.15 (≈200–330px) while its fix plays.
//   0.004–0.042  the 90s page falls in and slams down over gtm's last frames (bounces to 0.08)
//   0.06–0.115   its "images" load top-down in chunks (the NEW! starburst, the construction sign)
//   0.095–0.115  the log slides up
//   0.105–0.22   > fix the type: each line is selected, then snaps into the house type
//   0.22–0.332   > three colours, no more: the period turns orange, green floods out from it
//   0.332–0.495  > align to a grid: a column grid drops in (the <hr>s retract), the words snap on
//   0.495–0.63   > cut the clutter: the junk unpins and falls off the bottom
//   0.63–0.746   > add texture: the corner lifts, the flat page peels away (the shared words are under it)
//   0.745–0.875  The Kiss drops onto the floor, its label types (done by 0.812) and holds
// Then on P (p = 0.875 is P 0.622):
//   0.622–0.665  The Kiss, its light and its label sink away ("…before software did")
//   0.648–0.77   the software slides in from the right, one piece at a time: the No Stress
//                Agents site in a browser, its app, then the two Gud for us phones
//   0.70–0.785   a wall label under the words: "I show my taste and love for good user experience
//                in the products I build." types in
//   0.70–0.79    the site scrolls itself down to its second section; everything drifts a little
//                (nearer pieces further) and the phones bob. The index menu lands at 0.8
//   0.85–0.95    exit with the shared words: stage empty before the outro's words
//
// Layout is measured in px on mount, on 'film:resize' and once the fonts are in (never in
// update). The words are one DOM whose resting layout is the final one; the 90s layouts are
// per-word offsets measured from the browser's own layout of each state (FLIP), so every
// in-between frame is a pure function of p.
import './5-taste.css';
import { skillText, stage, el } from '../shared.js';

// ---------- beats (local p)
const SLAM = [0.004, 0.042];
const BOUNCE = [0.042, 0.08];
const LOAD_BURST = [0.06, 0.1];
const LOAD_UC = [0.075, 0.115];
const LOG_IN = [0.095, 0.115];
const CMDS = [
  { txt: 'fix the type', type: [0.105, 0.122], ok: 0.21 },
  { txt: 'three colours, no more', type: [0.22, 0.24], ok: 0.322 },
  { txt: 'align to a grid', type: [0.332, 0.348], ok: 0.485 },
  { txt: 'cut the clutter', type: [0.495, 0.51], ok: 0.625 },
  { txt: 'add texture', type: [0.63, 0.645], ok: 2 },
];
const TYPE_AT = [0.14, 0.152, 0.164, 0.176];   // kicker, title, line, proof take the house type
const SEL = 0.012;                             // each line is "selected" this long before
const POP = 0.03;
const DOT_AT = 0.255;                          // the period turns orange
const FLOOD = [0.262, 0.31];                   // green floods out from it
const GRID_IN = [0.358, 0.382];
const SNAP0 = 0.378, SNAP_LINE = 0.011, SNAP_WORD = 0.002, SNAP_DUR = 0.04;   // word stagger: proof only
const GRID_OUT = [0.458, 0.478];
const CUT0 = 0.52, CUT_STEP = 0.011, CUT_DUR = 0.044;
const DOG = [0.662, 0.684];                    // the corner lifts
const PEEL = [0.684, 0.746];                   // the page peels off
const KISS = [0.746, 0.79];
const LABEL = [0.768, 0.79];
const LABEL_TYPE = [0.776, 0.812];             // then held, fully on, until the exit
const LIGHT = 0.787;                           // the picture light flickers on
const QK = 1.406;                              // p per P: (0.290 × 12 screens) / (0.225 × 11), the old pace
const P_END = 0.875;                           // p stops here; the rest runs on P
const KOUT = [0.622, 0.665];                   // (P) The Kiss sinks away
// the products (P): enter window, and how far each drifts (depth)
const PROD = [
  { k: 'site', in: [0.648, 0.705], d: 0.6 },
  { k: 'app', in: [0.668, 0.725], d: 0.8 },
  { k: 'b', in: [0.688, 0.745], d: 1.0 },
  { k: 'a', in: [0.703, 0.76], d: 1.25 },
  { k: 'chip', in: [0.728, 0.77], d: 1.25 },
];
const NOTE_IN = [0.70, 0.74], NOTE_TYPE = [0.715, 0.785], NOTE_OUT = [0.85, 0.915];
const SCROLL = [0.70, 0.79];                   // (P) the site scrolls to its second section, then holds
const DRIFT = [0.64, 0.95];
const POUT = 0.855, POUT_STEP = 0.008, POUT_DUR = 0.065;
// the collage, in its own units (100 wide): windows [x, y, w], phones [x, y, h]
const COMP = { site: [0, 0, 62], app: [9, 40, 56], b: [60, 9, 56], a: [70.4, 19, 60] };
const COMP_H = 86;
const BAR = [0.055, 0.075];                    // a window's title bar, × its width (desktop, phones)

// the words (lead's copy). The proof only breaks after a "·": names and the last phrase hold together
const PROOF = 'envo · gud for us · no stress agents · product design & ux';
const CAPTION = 'art and design taught me taste before software\u00a0did';   // (no lone "did")
const NOTE = 'I show my taste and love for good user experience in the products I\u00a0build.';
const FOOT = [1.09, 1.6];   // the sheet's navy footer, in viewport heights from its top
const RAINBOW = ['#ff0000', '#ff8a00', '#e3b800', '#10a536', '#0047ff', '#7a00ff', '#ff00c8'];

// The words, one inline-block per word so each can travel on its own. Rendered exactly like
// the shared block (same text, same breaks) once every fix is in.
// (the 90s version links the three product names)
const proofLinks = [
  ['&gt;', 'tst-gt'],
  '<span class="tst-lk">envo</span>\u00a0·',
  '<span class="tst-lk">gud\u00a0for\u00a0us</span>\u00a0·',
  '<span class="tst-lk">no\u00a0stress\u00a0agents</span>\u00a0·',
  'product\u00a0design\u00a0&amp;\u00a0ux',
];
const rainbow = (w, k0) => [...w].map((c, i) => `<span class="tst-c" style="--c:${RAINBOW[(k0 + i) % RAINBOW.length]}">${c}</span>`).join('');
const LINES = [
  { cls: 'tst-k', words: [['05', 'tst-n'], 'now', '·', 'london'] },
  { cls: 'tst-t', words: ['Good', 'taste<i class="tst-dot">.</i>'] },
  { cls: 'tst-i', words: ['You’re', 'looking', 'at', 'it.'].map((w, i, a) => rainbow(w, a.slice(0, i).join('').length)) },
  { cls: 'tst-p', words: proofLinks },
];

// clutter on the 90s page, in the order it falls (dir: which way it tips)
const CLUTTER = ['burst', 'count', 'best', 'uc', 'marq', 'btn', 'hr1', 'hr2'];   // the two <hr>s don't fall:
const DIR = { burst: 1, count: -1, best: 1, uc: -1, marq: 1, btn: -1, hr1: 0, hr2: 0 };   // they retract with the grid

// ---------- small maths
const snapE = (t, spring) => spring(t, 10, 11);   // quick, ~6% overshoot, settles
// a jagged clip-art star
function star(n, r1, r2, seed) {
  let x = seed;
  const rnd = () => { x = (x * 9301 + 49297) % 233280; return x / 233280; };
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (Math.PI * i) / n - Math.PI / 2;
    const r = (i % 2 ? r2 : r1) * (0.94 + rnd() * 0.08);
    pts.push(`${(50 + r * Math.cos(a)).toFixed(2)}% ${(50 + r * Math.sin(a)).toFixed(2)}%`);
  }
  return `polygon(${pts.join(',')})`;
}
// keep the part of a polygon where X·n >= c
function clipHalf(poly, n, c) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const da = a[0] * n[0] + a[1] * n[1] - c, db = b[0] * n[0] + b[1] * n[1] - c;
    if (da >= 0) out.push(a);
    if ((da >= 0) !== (db >= 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out;
}
// types text with its line breaks final from the first letter: the untyped rest is laid out, unseen
function typeSet(node, text, t) {
  const n = Math.round(Math.min(1, Math.max(0, t)) * text.length);
  if (node.__typed === n) return;
  if (!node.__rest) {
    node.textContent = '';
    node.__shown = document.createTextNode('');
    node.__rest = document.createElement('span');
    node.__rest.style.visibility = 'hidden';
    node.append(node.__shown, node.__rest);
  }
  node.__shown.data = text.slice(0, n);
  node.__rest.textContent = text.slice(n);
  node.__typed = n;
}
const poly = (pts) => (pts.length > 2 ? `polygon(${pts.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')})` : 'polygon(0 0,0 0,0 0)');
// drop onto the floor: accelerating fall, a small hop, settle. Returns [dy (<= 0), squash]
function drop(t, D, hop) {
  if (t <= 0) return [-D, 0];
  if (t < 0.45) { const f = t / 0.45; return [-D * (1 - f * f), 0]; }
  const tau = (t - 0.45) / 0.55;
  const y = -hop * Math.exp(-3 * tau) * Math.abs(Math.sin(2 * Math.PI * tau)) * (1 - tau);
  const sq = 0.06 * Math.exp(-5 * tau) * Math.sin(14 * tau) * (1 - tau);
  return [y, sq];
}
// a piece of clutter coming unstuck: tips about its top corner, then falls. [dx, dy, deg]
function fall(t, dir, H) {
  if (t <= 0) return [0, 0, 0];
  const a = 0.24;
  if (t < a) { const k = t / a; return [0, -4 * Math.sin(Math.PI * k), dir * 7 * (1 - (1 - k) * (1 - k))]; }
  const f = (t - a) / (1 - a);
  return [dir * 40 * f, H * f * f, dir * (7 + 38 * f)];
}

const mod = {
  id: 'taste',
  crumb: '## taste',

  mount(ctx) {
    const root = ctx.root;
    const text = skillText(ctx, { n: '05', when: 'now', where: 'london', title: 'Good taste', line: 'You’re looking at it.', proof: PROOF, side: 'left' });
    text.box.style.opacity = '0';

    // ---- the picture that's left at the end: The Kiss on the floor, a light, a label
    const glow = el('div', 'tst-glow');
    const kiss = ctx.prop('i-skills/kiss-klimt', { x: 0, y: 0, shadow: 'floor', z: 2, cls: 'tst-kiss' });
    kiss.wrap.style.translate = 'none';
    const label = el('div', 'tst-label', `
      <p class="tst-label__t">The Kiss</p>
      <p class="tst-label__m mono">gustav klimt · 1908</p>
      <p class="tst-label__c mono"><b>&gt;</b> <span></span></p>`);
    root.append(glow, label);

    // ---- after The Kiss: the products, a small collage on the wall
    const prod = el('div', 'tst-prod');
    const win = (cls, url, id) => {
      const w = el('div', `tst-win ${cls}`, `<div class="tst-win__bar"><i></i><i></i><i></i><span class="mono">${url}</span></div><div class="tst-win__view"><img alt="" src="${ctx.asset(id).src}"></div>`);
      prod.appendChild(w);
      return w;
    };
    const phone = (cls, id) => { const im = el('img', `tst-phone ${cls}`); im.alt = ''; im.src = ctx.asset(id).src; prod.appendChild(im); return im; };
    const pieces = {
      site: win('tst-win--site', 'nostressagents.com', 'i-skills/nsa-site'),
      app: win('tst-win--app', 'no stress agents · app', 'i-skills/nsa-app'),
      b: phone('tst-phone--b', 'i-skills/gud-profile'),
      a: phone('tst-phone--a', 'i-skills/gud-home'),
      chip: el('p', 'tst-chip mono', '<b>&gt;</b> gud for us · ios app'),
    };
    prod.appendChild(pieces.chip);
    root.appendChild(prod);
    // its wall label, like The Kiss's (typeSet lays out the whole caption from the start, so the
    // label has its final size before it types: layout measures it)
    const note = el('div', 'tst-label tst-note', `
      <p class="tst-label__t">Recent work</p>
      <p class="tst-label__m mono">no stress agents · gud for us</p>
      <p class="tst-label__c mono"><b>&gt;</b> <span></span></p>`);
    root.appendChild(note);

    // ---- the 90s page
    const panel = el('div', 'tst-panel');
    const band = el('div', 'tst-band');
    const foot = el('div', 'tst-band tst-foot');
    const flood = el('div', 'tst-flood');
    const mk = (cls, html = '') => { const n = el('div', `tst-cl ${cls}`, html); panel.appendChild(n); return n; };
    panel.append(band, foot, flood);
    const cl = {
      hr1: mk('tst-hr'),
      hr2: mk('tst-hr'),
      btn: mk('tst-btn', '<span>Click here!</span>'),
      marq: mk('tst-marq', `<div class="tst-marq__in">${'<span>*** WELCOME TO MY HOME PAGE!!! *** SIGN MY GUESTBOOK *** UPDATED DAILY *** THANKS FOR VISITING&nbsp;</span>'.repeat(2)}</div>`),
      uc: mk('tst-uc', '<div class="tst-load"><i></i><b>UNDER CONSTRUCTION</b></div>'),
      best: mk('tst-best', 'best viewed at 800 × 600'),
      count: mk('tst-count', `<span>you are visitor no.</span> <b>${[...'000001'].map((d) => `<i>${d}</i>`).join('')}</b>`),
      burst: mk('tst-burst', '<div class="tst-load"><div class="tst-burst__gif"><i class="tst-burst__out"></i><i class="tst-burst__in"></i><b>NEW!</b></div></div>'),
    };
    cl.burst.querySelector('.tst-burst__out').style.clipPath = star(14, 50, 37, 7);
    cl.burst.querySelector('.tst-burst__in').style.clipPath = star(14, 45, 33, 11);

    // (the grid and the words go on the sheet too, below)
    // the log: one line per decision
    const log = el('div', 'tst-log mono');
    const cmd = CMDS.map(() => {
      const line = el('p', '', '<b>&gt;</b> <span></span><i class="tst-cur"></i><em> ✓</em>');
      log.appendChild(line);
      return { el: line, txt: line.querySelector('span'), cur: line.querySelector('.tst-cur'), ok: line.querySelector('em') };
    });
    root.appendChild(panel);

    // the back of the sheet as it peels
    const flapWrap = el('div', 'tst-flapwrap');
    const flap = el('div', 'tst-flap');
    flapWrap.appendChild(flap);
    root.appendChild(flapWrap);

    // ---- the layout grid
    const grid = el('div', 'tst-grid');
    const cols = Array.from({ length: 12 }, () => { const c = el('i', 'tst-col'); grid.appendChild(c); return c; });
    const vguide = el('b', 'tst-vguide');
    const hguide = el('b', 'tst-hguide');
    grid.append(vguide, hguide);
    panel.appendChild(grid);

    // ---- the words
    const copy = el('div', 'tst-copy');
    const words = [];
    const lines = LINES.map((L, li) => {
      const line = el('p', `tst-l ${L.cls}`);
      const lw = L.words.map((w, wi) => {
        const [html, extra] = Array.isArray(w) ? w : [w, ''];
        const span = el('span', `tst-w ${extra}`.trim(), html);
        if (wi) line.appendChild(document.createTextNode(' '));
        line.appendChild(span);
        const o = { el: span, li, wi, u: [0, 0], a: [0, 0], dist: 0, pal: null };
        words.push(o);
        return o;
      });
      copy.appendChild(line);
      const sel = el('i', 'tst-sel');
      copy.appendChild(sel);
      return { el: line, words: lw, sel, selU: [0, 0, 1, 1], selA: [0, 0, 1, 1], ugly: null };
    });
    const ping = el('i', 'tst-ping');
    copy.appendChild(ping);
    panel.append(copy, log);

    ctx.s = {
      text, panel, band, foot, flood, cl, log, cmd, flapWrap, flap, grid, cols, vguide, hguide,
      copy, words, lines, ping, dot: copy.querySelector('.tst-dot'),
      kiss, glow, label, caption: label.querySelector('.tst-label__c span'),
      prod, pieces, siteImg: pieces.site.querySelector('img'), siteShift: 0, pos: {},
      note, noteText: note.querySelector('.tst-label__c span'),
      S: stage(ctx), lastP: 0, origin: [0, 0], rmax: 1, items: [],
    };

    const relayout = () => { layout(ctx); measure(ctx); mod.update(ctx.s.lastP, ctx); };
    relayout();
    addEventListener('film:resize', relayout);
    // measure again once the house fonts are in (they change every word's width)
    const f = document.fonts;
    if (f) {
      Promise.all([
        f.load('800 40px "Bricolage Grotesque Variable"'),
        f.load('italic 400 20px "Instrument Serif"'),
        f.load('500 12px "JetBrains Mono"'), f.load('400 12px "JetBrains Mono"'), f.load('600 12px "JetBrains Mono"'),
      ]).catch(() => {}).then(() => f.ready).then(relayout);
    }
  },

  update(P, ctx) {
    const s = ctx.s;
    s.lastP = P;
    const { clamp, seg, spring, easeOut, easeInOut, typeInto } = ctx.utils;
    const { vh, vw, u } = s.S;
    const p = Math.min(P * QK, P_END);   // the 90s page and The Kiss

    // the shared words wait on the real wall under the sheet (fully in), then the standard exit
    s.text.update(Math.max(P, 0.3));
    s.text.box.style.opacity = p >= SLAM[1] ? '1' : '0';

    // ---- 1 · the page slams in
    let py;
    const ph = s.panelH;
    if (p < SLAM[0]) py = -ph;
    // a little speed from the start (its navy edge shows at once), accelerating into a hard landing
    else if (p < SLAM[1]) { const f = seg(p, SLAM[0], SLAM[1]); py = -ph * (1 - (0.4 * f + 0.6 * f * f * f)); }
    else { const b = seg(p, BOUNCE[0], BOUNCE[1]); py = -0.06 * vh * Math.abs(Math.sin(2 * Math.PI * b)) * (1 - b) * (1 - b); }
    const panelOn = p >= SLAM[0] && p < PEEL[1];
    // 'inherit', never 'visible': an explicit visible child would outlive the scene going hidden
    s.panel.style.visibility = panelOn ? 'inherit' : 'hidden';
    s.panel.style.transform = `translate3d(0, ${py.toFixed(1)}px, 0)`;

    // images arrive top-down in chunks, like a 56k modem
    const chunks = (t) => Math.min(4, Math.floor(t * 5)) / 4;
    s.cl.burst.firstChild.style.clipPath = `inset(0 0 ${((1 - chunks(seg(p, LOAD_BURST[0], LOAD_BURST[1]))) * 100).toFixed(0)}% 0)`;
    s.cl.uc.firstChild.style.clipPath = `inset(0 0 ${((1 - chunks(seg(p, LOAD_UC[0], LOAD_UC[1]))) * 100).toFixed(0)}% 0)`;

    // ---- the log
    const lt = spring(seg(p, LOG_IN[0], LOG_IN[1]));
    s.log.style.opacity = clamp(lt * 2).toFixed(3);
    s.log.style.transform = `translate3d(0, ${((1 - lt) * 26).toFixed(1)}px, 0)`;
    CMDS.forEach((c, i) => {
      const L = s.cmd[i];
      const on = p >= c.type[0] || (i === 0 && p >= LOG_IN[0]);
      typeInto(L.txt, c.txt, seg(p, c.type[0], c.type[1]));
      if (L.on !== on) { L.on = on; L.el.style.display = on ? '' : 'none'; }   // the log grows upward
      L.el.style.opacity = p >= c.ok ? '0.5' : '1';
      L.ok.style.opacity = p >= c.ok ? '1' : '0';
      const next = i < CMDS.length - 1 ? CMDS[i + 1].type[0] : 2;
      L.cur.style.opacity = on && p < next ? '1' : '0';   // (not visibility: a visible child would outlive the hidden sheet)
    });

    // ---- 2 · type, 3 · colour, 4 · grid: every word
    const ft = seg(p, FLOOD[0], FLOOD[1]);
    const r = p < FLOOD[0] ? -1 : s.rmax * (1 - Math.pow(1 - ft, 2.2));
    s.lines.forEach((L, li) => {
      const at = TYPE_AT[li];
      const ugly = p < at;
      if (L.ugly !== ugly) { L.ugly = ugly; L.el.classList.toggle('is-ugly', ugly); }
      const sp = ugly ? 1 : spring(seg(p, at, at + POP), 8, 13);
      const sx = 1 - 0.035 * (1 - sp), sy = 1 - 0.22 * (1 - sp);   // max ~1.004 wide: spaces stay put
      L.words.forEach((w) => {
        let dx, dy;
        if (ugly) { [dx, dy] = w.u; }
        else {
          const a = SNAP0 + li * SNAP_LINE + (li === 3 ? w.wi * SNAP_WORD : 0);
          const g = snapE(seg(p, a, a + SNAP_DUR), spring);
          dx = w.a[0] * (1 - g); dy = w.a[1] * (1 - g);
        }
        w.el.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
        const pal = r >= w.dist;
        if (w.pal !== pal) { w.pal = pal; w.el.classList.toggle('is-pal', pal); }
      });
      // the selection that says "this line next"
      const sel = ugly ? L.selU : L.selA;
      const so = p < at - SEL ? 0 : ugly ? 1 : 1 - seg(p, at + 0.004, at + 0.016);
      L.sel.style.opacity = so.toFixed(3);
      L.sel.style.transform = `translate3d(${sel[0].toFixed(1)}px, ${sel[1].toFixed(1)}px, 0) scale(${sel[2].toFixed(1)}, ${sel[3].toFixed(1)})`;
    });
    const hot = p >= DOT_AT;
    if (s.dotHot !== hot) { s.dotHot = hot; s.dot.classList.toggle('is-hot', hot); }
    const pt = seg(p, DOT_AT, DOT_AT + 0.03);
    s.ping.style.opacity = pt > 0 && pt < 1 ? (1 - pt).toFixed(3) : '0';
    s.ping.style.transform = `translate3d(${s.pingAt[0].toFixed(1)}px, ${s.pingAt[1].toFixed(1)}px, 0) scale(${(0.3 + 3.2 * easeOut(pt)).toFixed(3)})`;
    s.flood.style.clipPath = ft >= 1 ? 'none' : `circle(${Math.max(0, r).toFixed(1)}px at ${s.origin[0].toFixed(1)}px ${s.origin[1].toFixed(1)}px)`;

    // ---- the grid
    const gi = seg(p, GRID_IN[0], GRID_IN[1]);
    const go = 1 - easeInOut(seg(p, GRID_OUT[0], GRID_OUT[1]));
    s.cols.forEach((c, i) => {
      const t = easeOut(seg(gi, i * 0.035, i * 0.035 + 0.6));
      c.style.transform = `scaleY(${t.toFixed(4)})`;
      c.style.opacity = go.toFixed(3);
    });
    const gv = easeOut(seg(gi, 0, 0.7));
    s.vguide.style.transform = `scaleY(${gv.toFixed(4)})`;
    s.hguide.style.transform = `scaleX(${easeOut(seg(gi, 0.25, 1)).toFixed(4)})`;
    s.vguide.style.opacity = s.hguide.style.opacity = go.toFixed(3);

    // ---- clutter: recoloured by the flood, then cut
    s.items.forEach((it) => {
      const pal = r >= it.dist;
      if (it.pal !== pal) { it.pal = pal; it.el.classList.toggle('is-pal', pal); }
      if (!it.dir) {   // an <hr>: the grid replaces it, so it draws itself back in to its centre
        const k = 1 - easeInOut(seg(gi, 0, 0.75));
        it.el.style.transform = `scaleX(${k.toFixed(4)})`;
        it.el.style.opacity = k.toFixed(3);
        return;
      }
      const a = CUT0 + it.order * CUT_STEP;
      const [dx, dy, rot] = fall(seg(p, a, a + CUT_DUR), it.dir, vh * 1.25);
      it.el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg)`;
    });

    // ---- 6 · texture: the flat page peels off from the bottom-right corner
    const dog = spring(seg(p, DOG[0], DOG[1]), 7, 12) * s.dogS;
    const run = seg(p, PEEL[0], PEEL[1]);
    const sp = dog + (s.smax * 1.03 - dog) * Math.pow(run, 1.6);
    if (sp < 0.5 || !panelOn) {
      s.panel.style.clipPath = 'none';
      s.flapWrap.style.visibility = 'hidden';
      s.flap.style.clipPath = 'none';
      s.flap.style.background = '';
    } else {
      const { W, H, d } = s.peel;
      const k = sp + W * d[0] + H * d[1];            // the fold: X·d = k
      const rect = [[0, 0], [W, 0], [W, H], [0, H]];
      const keep = clipHalf(rect, d, k);
      const gone = clipHalf(rect, [-d[0], -d[1]], -k);
      const back = gone.map(([x, y]) => { const m = 2 * (k - (x * d[0] + y * d[1])); return [x + m * d[0], y + m * d[1]]; });
      s.panel.style.clipPath = poly(keep);
      s.flapWrap.style.visibility = 'inherit';
      s.flap.style.clipPath = poly(back);
      const f = k - s.peel.cg + s.peel.L / 2;          // the fold, along the gradient line
      const st = (o, c) => `${c} ${(f + o * sp).toFixed(1)}px`;
      // (the radial shade keeps the cream logo readable as the paper passes under it)
      s.flap.style.background = `linear-gradient(180deg, rgb(27 29 28 / .4), rgb(27 29 28 / .26) ${s.peel.nav}px, transparent ${s.peel.nav * 1.7}px), radial-gradient(${s.peel.shade} at 0 0, rgb(27 29 28 / .5), rgb(27 29 28 / .18) 55%, transparent), linear-gradient(${s.peel.deg.toFixed(2)}deg, ${st(0, '#cbc3b2')}, ${st(0.05, '#fffdf7')}, ${st(0.45, '#efe9dc')}, ${st(1, '#d9d0bd')})`;
    }

    // ---- after: The Kiss
    const out = easeInOut(seg(P, KOUT[0], KOUT[1]));
    const kt = seg(p, KISS[0], KISS[1]);
    const [ky, sq] = drop(kt, s.kissD, 0.03 * vh);
    s.kiss.wrap.style.opacity = kt > 0 ? (clamp(kt * (s.S.mobile ? 6 : 40)) * (1 - out)).toFixed(3) : '0';
    s.kiss.wrap.style.transform = `translate3d(0, ${(out * 2.5 * u).toFixed(1)}px, 0) scale(${(1 - 0.05 * out).toFixed(4)})`;
    s.kiss.img.style.transform = `translate3d(0, ${ky.toFixed(1)}px, 0) scale(${(1 + sq).toFixed(4)}, ${(1 - sq).toFixed(4)})`;
    const near = clamp(1 + ky / s.kissD);
    s.kiss.shadows[0].style.opacity = (0.35 * near * near).toFixed(3);
    // a picture light flickers on, then glows a touch brighter while you look
    const L0 = LIGHT;
    const fl = p < L0 ? 0 : p < L0 + 0.004 ? 0.75 : p < L0 + 0.008 ? 0.15 : p < L0 + 0.013 ? 0.9 : 1;
    s.glow.style.opacity = (fl * (0.7 + 0.3 * seg(p, L0 + 0.013, 0.85)) * (1 - out)).toFixed(3);
    // the gallery label
    const lb = spring(seg(p, LABEL[0], LABEL[1]));
    s.label.style.opacity = (clamp(lb * 2) * (1 - out)).toFixed(3);
    s.label.style.transform = `translate3d(0, ${((1 - lb) * 0.8 * u + out * 2 * u).toFixed(1)}px, 0)`;
    typeSet(s.caption, CAPTION, seg(p, LABEL_TYPE[0], LABEL_TYPE[1]));

    // ---- then the software
    // the products' label, under the words
    const nt = spring(seg(P, NOTE_IN[0], NOTE_IN[1]));
    const no = easeInOut(seg(P, NOTE_OUT[0], NOTE_OUT[1]));
    s.note.style.opacity = (clamp(nt * 2) * (1 - no)).toFixed(3);
    s.note.style.transform = `translate3d(0, ${((1 - nt) * 0.8 * u + no * 2 * u).toFixed(1)}px, 0)`;
    typeSet(s.noteText, NOTE, seg(P, NOTE_TYPE[0], NOTE_TYPE[1]));

    const on = P > PROD[0].in[0];
    if (s.prodOn !== on) { s.prodOn = on; s.prod.style.visibility = on ? 'inherit' : 'hidden'; }
    if (!on) return;
    const drift = 0.5 - easeInOut(seg(P, DRIFT[0], DRIFT[1]));
    PROD.forEach((it, i) => {
      const n = s.pieces[it.k];
      const at = s.pos[it.k];
      const t = spring(seg(P, it.in[0], it.in[1]), 11, 9);   // ~2% overshoot: lands, never flies past
      const o = easeInOut(seg(P, POUT + i * POUT_STEP, POUT + i * POUT_STEP + POUT_DUR));
      // slides in from past the right edge, turning square as it lands
      const dx = Math.max(1 - t, -0.01) * (vw - at[0] + 4 * u) + drift * 2 * u * it.d;   // (a hair of overshoot, no more)
      const bob = it.k === 'a' || it.k === 'b' ? Math.sin(P * 70 + i) * 0.22 * u : 0;
      const dy = bob + o * 2.5 * u;
      const rot = (1 - t) * 9;
      n.style.opacity = (clamp(seg(P, it.in[0], it.in[0] + 0.006)) * (1 - o)).toFixed(3);
      n.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg)`;
    });
    // the site scrolls itself from the hero down to its second section
    const sc = easeInOut(seg(P, SCROLL[0], SCROLL[1]));
    s.siteImg.style.transform = `translate3d(0, ${(-sc * s.siteShift).toFixed(1)}px, 0)`;
  },
};
export default mod;

// ---------- layout (mount / resize): everything that depends on the viewport, in px
function layout(ctx) {
  const s = ctx.s;
  const S = (s.S = stage(ctx));
  const { vw, vh, u, fl, mobile, horizon } = S;
  const px = (n) => `${n.toFixed(1)}px`;

  // the sheet runs on below the screen into a navy footer: that's its leading edge as it falls,
  // so the cream nav never sits on bare white for long (and the bounce never shows the stage)
  s.panelH = vh * FOOT[1];
  s.panel.style.height = px(s.panelH);
  s.foot.style.top = px(vh * FOOT[0]);
  s.band.style.height = px(mobile ? 92 : 98);   // under the nav, with room for the bounce

  // the 90s layout: everything centred, spaced by feel
  const ct = mobile ? [0.132, 0.16, 0.25, 0.33] : [0.14, 0.168, 0.305, 0.428];
  s.lines.forEach((L, i) => L.el.style.setProperty('--ct', px(ct[i] * vh)));
  s.copy.style.setProperty('--pw', px(mobile ? vw - 40 : Math.min(vw * 0.5, 54 * u)));
  const C = s.cl;
  const put = (n, x, y, w, h) => {
    n.style.left = px(x); n.style.top = px(y);
    if (w != null) n.style.width = px(w);
    if (h != null) n.style.height = px(h);
  };
  const bs = mobile ? 74 : 11.5 * u;
  // phones: stuck on the button's corner, well below where the words end up after the grid
  put(C.burst, mobile ? vw / 2 + 52 : vw / 2 + 22 * u - bs / 2, mobile ? 0.432 * vh - 22 : 0.196 * vh - bs / 2, bs, bs);
  C.burst.style.fontSize = px(bs * 0.2);
  const hr1 = mobile ? vw * 0.7 : vw * 0.46, hr2 = mobile ? vw * 0.42 : vw * 0.27;
  put(C.hr1, (vw - hr1) / 2, (mobile ? 0.31 : 0.395) * vh, hr1);
  put(C.hr2, (vw - hr2) / 2 + (mobile ? 0 : 1.5 * u), (mobile ? 0.505 : 0.604) * vh, hr2);
  const bw = mobile ? 132 : 11.5 * u, bh = mobile ? 38 : Math.max(38, 3.2 * u);
  put(C.btn, (vw - bw) / 2, (mobile ? 0.432 : 0.528) * vh, bw, bh);
  C.btn.style.fontSize = px(mobile ? 14 : Math.max(14, 1.15 * u));
  const mw = mobile ? vw - 24 : vw * 0.62, mh = mobile ? 30 : Math.max(30, 2.5 * u);
  put(C.marq, (vw - mw) / 2, (mobile ? 0.54 : 0.636) * vh, mw, mh);
  C.marq.style.fontSize = px(mobile ? 13 : Math.max(13, 1.3 * u));
  const uw = mobile ? 250 : 27 * u, uh = mobile ? 40 : 3.6 * u;
  put(C.uc, (vw - uw) / 2, (mobile ? 0.612 : 0.703) * vh, uw, uh);
  C.uc.style.fontSize = px(mobile ? 11 : Math.max(11, 1.05 * u));
  const bw2 = mobile ? 240 : 26 * u;
  put(C.best, (vw - bw2) / 2, (mobile ? 0.69 : 0.782) * vh, bw2);
  C.best.style.fontSize = px(mobile ? 13 : Math.max(13, 1.2 * u));
  const cw2 = mobile ? 250 : 26 * u;
  put(C.count, (vw - cw2) / 2, (mobile ? 0.728 : 0.822) * vh, cw2);
  C.count.style.fontSize = px(mobile ? 12 : Math.max(12, 1.05 * u));

  // the log, bottom-left on the grid's first column
  s.log.style.fontSize = px(mobile ? 12 : Math.max(13, 1.0 * u));
  s.log.style.left = px(mobile ? 16 : fl + 6 * u);
  s.log.style.bottom = px(s.panelH - vh + (mobile ? 18 : 0.05 * vh));   // the sheet runs on below the screen

  // the grid: 12 columns on the frame (4 on phones), first column = the words' left edge
  const g0 = mobile ? 20 : fl + 6 * u, g1 = mobile ? vw - 20 : fl + 94 * u;
  const n = mobile ? 4 : 12, gut = mobile ? 12 : 2 * u;
  const cw = (g1 - g0 - gut * (n - 1)) / n;
  s.cols.forEach((c, i) => {
    c.style.display = i < n ? '' : 'none';
    c.style.left = px(g0 + i * (cw + gut));
    c.style.width = px(cw);
  });

  // The Kiss on the floor, right of the words; its label on the wall beside it
  const upright = !mobile && vh > vw * 1.15;   // (tablets held upright: u is small there, the wall is tall)
  const kh = mobile ? Math.min(0.46 * vh, 1.1 * vw) : upright ? Math.min(0.46 * vh, 60 * u) : Math.min(0.6 * vh, 41 * u);
  const kw = kh * (ctx.asset('i-skills/kiss-klimt').aspect || 0.567);
  const kcx = mobile ? vw - kw / 2 - 14 : fl + 75 * u;
  const base = horizon + (mobile ? 0.03 : 0.035) * vh;
  const k = s.kiss.wrap.style;
  k.left = px(kcx - kw / 2); k.top = px(base - kh); k.width = px(kw); k.height = px(kh); k.bottom = 'auto';
  // desktop: falls in from above the top of the screen; phones: a short hop, clear of the words
  s.kissD = mobile ? kh * 0.4 : base - kh + kh * 0.2;
  const g = s.glow.style;
  g.left = px(kcx - kh * 0.95); g.top = px(base - kh * 1.25); g.width = px(kh * 1.9); g.height = px(kh * 1.3);
  const lw = mobile ? Math.min(150, kcx - kw / 2 - 28) : upright ? 20 * u : 13 * u;
  const l = s.label.style;
  l.width = px(lw);
  l.left = px(mobile ? Math.max(16, kcx - kw / 2 - 16 - lw) : kcx - kw / 2 - 2.4 * u - lw);
  l.top = px(base - kh * (mobile ? 0.7 : 0.62));
  s.label.style.fontSize = px(mobile ? 9.5 : Math.max(10, 0.76 * u));

  // the products: the collage fitted to the wall right of the words (phones: under them)
  // (portrait screens, phones and tablets: across the frame, under the words, never on them)
  const tall = mobile || vh > vw * 1.15;
  const wordsEnd = s.text.box.getBoundingClientRect().bottom;
  // (phones: the caption alone, so the collage keeps its room)
  const ns = s.note.style;
  s.note.classList.toggle('tst-note--compact', mobile);
  ns.fontSize = px(mobile ? 10.5 : Math.max(12, 0.95 * u));
  ns.width = px(mobile ? vw - 40 : tall ? 44 * u : 26 * u);
  ns.left = px(mobile ? 20 : fl + 6 * u);
  ns.top = px(wordsEnd + (mobile ? 14 : 3.2 * u));
  const noteEnd = wordsEnd + (mobile ? 14 : 3.2 * u) + s.note.offsetHeight;
  const cbx = mobile ? 16 : tall ? fl + 6 * u : fl + 49 * u;
  const cby = tall ? noteEnd + (mobile ? 16 : 3 * u) : Math.max(84, 6 * u);
  const cbw = mobile ? vw - 32 : tall ? 88 * u : 47 * u;
  const cbh = horizon - (mobile ? 0.012 * vh : 1.5 * u) - cby;
  const ck = Math.min(cbw / 100, cbh / COMP_H);
  const cox = cbx + (cbw - 100 * ck) / 2, coy = cby + (cbh - COMP_H * ck) / 2;
  const P = s.pieces;
  const place = (key, n, x, y, w, h) => {
    Object.assign(n.style, { left: px(x), top: px(y), width: px(w), height: px(h) });
    s.pos[key] = [x, y, w, h];
  };
  ['site', 'app'].forEach((key) => {
    const [cx, cy, cw] = COMP[key];
    const w = cw * ck, bar = BAR[mobile ? 1 : 0] * w;
    // the site's view is its hero (the top 746px of the 1200px-wide strip); the app's is all of it
    const a = key === 'site' ? 1200 / 746 : ctx.asset('i-skills/nsa-app').aspect;
    const vhh = w / a;
    place(key, P[key], cox + cx * ck, coy + cy * ck, w, bar + vhh);
    P[key].style.setProperty('--bar', px(bar));
    // (the strip ends in extra navy, so its last line sits clear of the app window's corner)
    if (key === 'site') s.siteShift = w / ctx.asset('i-skills/nsa-site').aspect - vhh;
  });
  ['b', 'a'].forEach((key) => {
    const [cx, cy, ch] = COMP[key];
    const h = ch * ck, w = h * ctx.asset(key === 'a' ? 'i-skills/gud-home' : 'i-skills/gud-profile').aspect;
    place(key, P[key], cox + cx * ck, coy + cy * ck, w, h);
  });
  const [pax, pay, paw, pah] = s.pos.a;
  P.chip.style.fontSize = px(mobile ? 10.5 : Math.max(11, 0.95 * u));
  P.chip.style.left = 'auto';
  P.chip.style.right = px(vw - (pax + paw * 0.94));
  P.chip.style.top = px(pay + pah + ck * 1.2);
  s.pos.chip = [pax, pay + pah, paw, 0];

  // the peel: from the bottom-right corner toward the top-left
  const W = vw, H = vh;
  // (phones: more diagonal, so the fold doesn't sweep straight up through the log at the bottom)
  const [ax, ay] = mobile ? [W * 1.7, H] : [W, H * 1.15];
  const dl = Math.hypot(ax, ay);
  const d = [-ax / dl, -ay / dl];
  const deg = Math.atan2(d[0], -d[1]) * 180 / Math.PI;
  const th = deg * Math.PI / 180;
  s.peel = { nav: 84, shade: mobile ? '320px 170px' : '520px 220px', W, H, d, deg, L: Math.abs(W * Math.sin(th)) + Math.abs(H * Math.cos(th)), cg: (W / 2) * d[0] + (H / 2) * d[1] };
  s.smax = -(W * d[0] + H * d[1]);
  s.dogS = mobile ? 54 : 7 * u;
  s.flapWrap.style.setProperty('--sx', px(-d[0] * 0.5 * u));
  s.flapWrap.style.setProperty('--sy', px(-d[1] * 0.5 * u));
}

// ---------- measure (mount / resize / fonts): the browser lays out each state, we keep offsets
function measure(ctx) {
  const s = ctx.s;
  const C = s.copy;
  s.panel.style.transform = 'none';
  s.words.forEach((w) => { w.el.style.transform = 'none'; });
  s.lines.forEach((L) => { L.el.style.height = ''; L.el.classList.remove('is-ugly'); L.ugly = null; });
  C.classList.remove('is-center');
  const rects = () => s.words.map((w) => w.el.getBoundingClientRect());

  // the final layout: identical to the shared block
  const cr = C.getBoundingClientRect();
  const B = rects();
  // lock each line's height so a line in the 90s font can't push the others around
  const hs = s.lines.map((L) => L.el.getBoundingClientRect().height);
  s.lines.forEach((L, i) => { L.el.style.height = `${hs[i]}px`; });
  s.lines.forEach((L) => L.el.classList.add('is-ugly'));
  const BU = rects();
  C.classList.add('is-center');
  const U = rects();
  s.lines.forEach((L) => L.el.classList.remove('is-ugly'));
  const A = rects();
  const dr = s.dot.getBoundingClientRect();
  C.classList.remove('is-center');

  // the flood starts at the period and must reach every corner
  const o = [dr.left + dr.width / 2, dr.top + dr.height * 0.72];
  s.origin = o;
  const { vw, vh } = s.S;
  s.rmax = Math.max(...[[0, 0], [vw, 0], [0, vh], [vw, vh]].map(([x, y]) => Math.hypot(x - o[0], y - o[1]))) + 2;
  s.pingAt = [o[0] - cr.left, o[1] - cr.top];

  s.words.forEach((w, i) => {
    w.u = [U[i].left - BU[i].left, U[i].top - BU[i].top];
    w.a = [A[i].left - B[i].left, A[i].top - B[i].top];
    w.dist = Math.hypot(A[i].left + A[i].width / 2 - o[0], A[i].top + A[i].height / 2 - o[1]);
    w.pal = null;
  });
  const union = (R, ids, pad) => {
    const x0 = Math.min(...ids.map((i) => R[i].left)) - pad, x1 = Math.max(...ids.map((i) => R[i].right)) + pad;
    const y0 = Math.min(...ids.map((i) => R[i].top)) - pad * 0.4, y1 = Math.max(...ids.map((i) => R[i].bottom)) + pad * 0.4;
    return [x0 - cr.left, y0 - cr.top, x1 - x0, y1 - y0];
  };
  s.lines.forEach((L) => {
    const ids = L.words.map((w) => s.words.indexOf(w));
    L.selU = union(U, ids, 6);
    L.selA = union(A, ids, 6);
  });

  // guides: the words' left edge and the kicker's top
  s.vguide.style.left = `${cr.left}px`;
  s.hguide.style.top = `${cr.top - 5}px`;   // just above the kicker, not through it

  // clutter: where each piece is, for the flood and the fall
  s.items = CLUTTER.map((id, order) => {
    const n = s.cl[id];
    const x = parseFloat(n.style.left) + n.offsetWidth / 2, y = parseFloat(n.style.top) + n.offsetHeight / 2;
    n.style.transformOrigin = DIR[id] > 0 ? '0 0' : DIR[id] < 0 ? '100% 0' : '50% 50%';
    return { el: n, order, dir: DIR[id], dist: Math.hypot(x - o[0], y - o[1]), pal: null };
  });
  s.dotHot = null;
}
