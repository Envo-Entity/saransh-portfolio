// Skill scene 2: selling. Turning "no" into "yes", on an airport split-flap board.
// Contract: src/skills/scenes/README.md
//
// Beat map (local p; global 0.225–0.395, about two screens of scroll):
//   0.000–0.100  the board drops in on two cables and bounces; screws twist in
//   0.045–0.080  his opener types under it: "> got a minute?"
//   0.050–0.078  the headset falls onto the hook on the board's corner (under it on phones) and swings
//   0.110–0.700  five cascades, every 0.13: NO. → NOT NOW. → SAY MORE. → LET’S TALK → YES.
//                word cells rattle through 2–4 letters on the drum, left to right, and the last flap
//                bounces; blank cells fall once. At T+0.045 his next question types into a 3-line
//                transcript: the newest line bright, older ones dimmed and scrolling up like a terminal.
//                The header clock runs DEC 2019 → MAY 2024 the whole time.
//   0.700–0.860  YES. lands in orange: the board thunks on its cables, every flap rattles, the headset
//                swings hard, the well glows; "> thanks. now i stop talking." types slowly.
//   0.850–0.995  exit: the transcript goes, the board flips to blank and the cables haul it away
//                (phones: 0.945–1, so the board stays on the wall while the next scene's first note pins).
// ("TELL ME MORE" from the brief is 12 characters; the board has 10 cells, so it says SAY MORE.)
//
// Everything in update() is a pure function of p (scrubbing up exactly undoes scrubbing down).
// The cursor's blink is a CSS animation; nothing runs on real time.
import './2-sell.css';
import { skillText, showBox, el } from '../shared.js';
import { clamp, seg, rng, easeOut, easeInOut } from '../../core/utils.js';

const N = 10;                                    // flap cells in the row
const WORDS = ['NO.', 'NOT NOW.', 'SAY MORE.', 'LET’S TALK', 'YES.'];
const LINES = [                                  // his side of the call: questions, not pitches
  'got a minute?',                               // the opener, before the board says anything
  'fair. what would change your mind?',          // after NO.
  'sure. what has to happen first?',             // after NOT NOW.
  'first, what’s broken today?',                 // after SAY MORE.
  'who else should be in the room?',             // after LET’S TALK
  'thanks. now i stop talking.',                 // after YES.
];
const RING = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';       // letters on the drum, in order
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

// ---- timing (local p) ----
const T = [0.11, 0.24, 0.37, 0.5, 0.63];          // cascade starts
const STAG = 0.0035, PER = 0.0082;                // cell stagger, time per flip
const T_EXIT = 0.862;                             // flip to blank
const DROP = [0, 0.05, 0.1];                      // fall, then cable bounce until
const CATCH = [0.05, 0.078];                      // headset falls onto the hook
const LIFT = [0.9, 0.995];
const LIFT_PHONE = [0.945, 1];                   // phones: it stays on the wall through the handoff
const MONTHS_RUN = 53;                            // DEC 2019 → MAY 2024
const TYPE_AT = 0.045;                            // after a cascade starts, his line types…
const TYPE_PER_CH = 0.0007;                       // …this fast (the last line slower)
const BOUNCE = 0.018;                             // a landed flap's bounce
const RATTLE = 0.03;                              // YES.: every flap kicks up

const pad = (w) => { const l = Math.floor((N - w.length) / 2); return (' '.repeat(l) + w).padEnd(N, ' '); };
const dateStr = (k) => { const m = 11 + k; return MONTHS[m % 12] + String(2019 + Math.floor(m / 12)); };
// a landed flap kicking back up off its stop (0 at both ends)
const kickUp = (b, amp) => (b > 0 && b < 1 ? amp * Math.exp(-2.6 * b) * Math.abs(Math.sin(2 * Math.PI * b)) : 0);

// One transition of a row of cells: each cell runs through a chain of characters, staggered.
// Letters rattle through the 2–4 letters before them on the drum; anything going to blank,
// or staying blank, falls once.
function buildTransition(from, to, t0, { stag, nMin, nMax, per, seed, hotTo = false, hotFrom = false }) {
  const r = rng(seed);
  return [...to].map((c, i) => {
    const n = nMin + Math.floor(r() * (nMax - nMin + 1));
    const chain = [from[i]];
    if (c !== ' ') {
      const ti = RING.includes(c) ? RING.indexOf(c) : RING.length;   // punctuation sits after Z
      for (let j = n; j >= 1; j--) chain.push(RING[(ti - j + RING.length * 4) % RING.length]);
    }
    chain.push(c);
    const last = chain.length - 1;
    const hot = chain.map((ch, j) => (j === 0 ? hotFrom && ch !== ' ' : j === last ? hotTo && ch !== ' ' : false));
    // flips speed up at the start and slow into the last one (convex schedule)
    const g = Array.from({ length: last + 1 }, (_, j) => Math.pow(j / last, 1.55));
    return { start: t0 + i * stag, D: per * last, chain, hot, g };
  });
}

export default {
  id: 'sell',
  crumb: '## selling',

  mount(ctx) {
    const text = skillText(ctx, { n: '02', when: '2019–2024', where: 'dublin', title: 'Selling &amp;<br>persuasion', line: 'Turning “no” into “yes”, for a living.', proof: 'selling spotify & channel 4 ads · sales excellence at abbvie', side: 'right' });

    // ---- DOM ----
    const rig = el('div', 'sl-rig');
    const cables = [el('i', 'sl-cable'), el('i', 'sl-cable')];
    const board = el('div', 'sl-board');
    const head = el('div', 'sl-head');
    const label = el('p', 'sl-label', 'the prospect says:');
    const clock = el('div', 'sl-clock');
    const well = el('div', 'sl-well');
    const row = el('div', 'sl-row');
    const glow = el('i', 'sl-glow');
    const screws = [0, 1, 2, 3].map(() => el('i', 'sl-screw'));
    const hook = el('div', 'sl-hook', '<i class="sl-hook__plate"></i><i class="sl-hook__arm"></i>');
    const knob = el('i', 'sl-knob');
    const hang = el('div', 'sl-hang');

    head.append(label, clock);
    well.append(row, glow);
    board.append(head, well, ...screws);
    rig.append(...cables, board, hook, hang, knob);
    ctx.root.appendChild(rig);

    const makeCell = (parent) => {
      const c = el('div', 'sf');
      const half = (k) => {
        const h = el('div', `sf-h sf-${k}`);
        const s = el('span');
        const sh = el('i', 'sf-sh');
        h.append(s, sh);
        return { h, s, sh, ch: null, hot: null };
      };
      const top = half('top'), bot = half('bot'), ft = half('ft'), fb = half('fb');
      c.append(top.h, bot.h, el('b', 'sf-split'), ft.h, fb.h);
      parent.appendChild(c);
      return { c, top, bot, ft, fb };
    };
    const cells = Array.from({ length: N }, () => makeCell(row));
    const dcells = Array.from({ length: 7 }, () => makeCell(clock));

    // the headset hangs from the hook (its headband's apex sits on the arm)
    const hs = ctx.prop('c-route/headset', { shadow: 'wall', shadowOpts: { dx: 1.1, dy: 1.3, blur: 12, opacity: 0.32 } });
    hs.wrap.style.left = '0'; hs.wrap.style.bottom = ''; hs.wrap.style.translate = '';
    hang.appendChild(hs.wrap);

    // his side of the call: a small terminal under the board
    const term = el('div', 'sl-term');
    const lines = LINES.map(() => {
      const ln = el('p', 'sl-say', '<b>&gt;</b> <span class="sl-say__t"></span><i class="sl-cur"></i>');
      term.appendChild(ln);
      return { el: ln, t: ln.querySelector('.sl-say__t'), cur: ln.querySelector('.sl-cur') };
    });
    ctx.root.appendChild(term);

    // ---- the script: every row state and every transition, built once ----
    const frames = [' '.repeat(N), ...WORDS.map(pad), ' '.repeat(N)];
    const trans = [];
    for (let k = 0; k < WORDS.length; k++) {
      trans.push(buildTransition(frames[k], frames[k + 1], T[k], { stag: STAG, nMin: 2, nMax: 4, per: PER, seed: 11 + k * 31, hotTo: k === WORDS.length - 1 }));
    }
    // YES. thunks home when its last flap lands
    const yes = trans[WORDS.length - 1];
    const tThunk = Math.max(...yes.map((c) => c.start + c.D));
    trans.push(buildTransition(frames[WORDS.length], frames[WORDS.length + 1], T_EXIT, { stag: 0.0026, nMin: 0, nMax: 0, per: 0.011, seed: 97, hotFrom: true }));
    const dExit = buildTransition(dateStr(MONTHS_RUN), ' '.repeat(7), T_EXIT + 0.008, { stag: 0.0022, nMin: 0, nMax: 0, per: 0.01, seed: 5 });
    // when each line starts typing (the opener right after the board lands, the last after the thunk)
    const typeAt = [0.058, ...T.slice(0, -1).map((t) => t + TYPE_AT), tThunk + 0.006];
    const typePer = LINES.map((_, i) => (i === LINES.length - 1 ? 0.0015 : TYPE_PER_CH));

    ctx.s = {
      text, rig, cables, board, head, clock, well, row, glow, screws, hook, knob, hang, hs, term, lines,
      cells, dcells, trans, dExit, typeAt, typePer, tThunk, L: null, typing: null, curOn: -2,
    };
    this.layout(ctx);
    addEventListener('film:resize', () => { this.layout(ctx); ctx.s.last = null; this.update(ctx.s.p ?? 0, ctx); });
  },

  // all measuring happens here (mount + film:resize), never in update
  layout(ctx) {
    const s = ctx.s;
    const B = showBox(ctx, 'right');
    const m = B.mobile;
    const u = B.u;
    const px = (n) => `${n.toFixed(2)}px`;

    // board size: k is the board's own unit (1k = 1u on desktop)
    let W, bx, k, Hh;
    if (!m) {
      k = u;
      W = 40 * k;
      bx = B.x - 1.2 * u;                          // a little left, so the swinging headset keeps off the words
      Hh = 12 * k;
    } else {
      W = Math.min(B.w, 430);                      // wider phones: keep the headset above the floor
      bx = B.x;
      k = W / 41;
      Hh = 13.5 * k;
    }
    const a = ctx.asset('c-route/headset');
    const Hw = Hh * (a.aspect || a.w / a.h);
    const side = 1.2 * k, headH = 2.7 * k, wellPad = 0.55 * k, gap = 0.3 * k;
    const cw = (W - 2 * (side + wellPad) - (N - 1) * gap) / N;
    const ch = Math.round(cw * 1.75 / 2) * 2;      // even, so the split is a crisp pixel line
    const wellH = ch + 2 * wellPad;
    const H = headH + wellH + side;
    const by = m ? B.y + 4 : Math.round(B.y + B.h * 0.42 - H / 2);

    Object.assign(s.rig.style, { left: px(bx), top: px(by), width: px(W), height: px(H) });
    s.rig.style.setProperty('--k', px(k));
    Object.assign(s.board.style, { width: px(W), height: px(H) });
    Object.assign(s.head.style, { height: px(headH), left: px(side + wellPad), right: px(side + wellPad) });
    Object.assign(s.well.style, { left: px(side), top: px(headH), width: px(W - 2 * side), height: px(wellH) });
    s.row.style.setProperty('--w', px(cw));
    s.row.style.setProperty('--h', px(ch));
    s.cells.forEach((c, i) => { c.c.style.left = px(wellPad + i * (cw + gap)); c.c.style.top = px(wellPad); });

    // the header clock: MMM YYYY in small flaps, right-aligned
    const mh = Math.round(1.62 * k / 2) * 2, mw = mh * 0.7, mg = 0.1 * k;
    s.clock.style.setProperty('--w', px(mw));
    s.clock.style.setProperty('--h', px(mh));
    s.clock.style.height = px(mh);
    s.clock.style.top = px((headH - mh) / 2 + 0.15 * k);
    let x = 0;
    s.dcells.forEach((c, i) => { if (i === 3) x += 0.55 * k; c.c.style.left = px(x); c.c.style.top = '0px'; x += mw + mg; });
    s.clock.style.width = px(x - mg);

    // screws in the four corners
    const sr = 0.62 * k, si = 0.62 * k;
    s.screws.forEach((sc, i) => {
      Object.assign(sc.style, { width: px(sr), height: px(sr), left: px(i % 2 ? W - si - sr / 2 : si - sr / 2), top: px(i < 2 ? si - sr / 2 + 0.1 * k : H - si - sr / 2) });
    });

    // cables: from above the top of the screen down to the board
    // they fade out on the way up, clear of the nav (and on phones, clear of the words above)
    const cabH = by + 60;
    const solid = m ? 56 : Math.max(40, by - 120), fade = 70;
    const mask = `linear-gradient(to top, #000 0, #000 ${px(solid)}, transparent ${px(solid + fade)})`;
    s.cables.forEach((c, i) => Object.assign(c.style, { left: px(i ? W * 0.86 : W * 0.14), top: px(-cabH), height: px(cabH + 2), maskImage: mask, webkitMaskImage: mask }));

    // the hook and the hang point (relative to the board's top-left)
    let hx, hy;
    s.hook.classList.toggle('is-down', m);
    if (!m) {
      const arm = 2.6 * k, ty = 1.15 * k;
      Object.assign(s.hook.style, { left: px(W - 0.15 * k), top: px(ty - 0.5 * k), width: px(arm), height: px(1 * k) });
      hx = W + arm - 0.62 * k; hy = ty - 0.16 * k;
    } else {
      hx = W - Hw * 0.55; const drop = 1.1 * k;
      Object.assign(s.hook.style, { left: px(hx - 0.5 * k), top: px(H - 0.15 * k), width: px(1 * k), height: px(drop) });
      hy = H + drop - 0.25 * k;
    }
    const kr = 0.78 * k;
    Object.assign(s.knob.style, { width: px(kr), height: px(kr), left: px(hx - kr / 2 + (m ? 0 : 0.18 * k)), top: px(hy - kr / 2 + 0.12 * k) });
    Object.assign(s.hang.style, { left: px(hx), top: px(hy) });
    // apex of the headband at (0.49, 0.03) of the image
    Object.assign(s.hs.wrap.style, { width: px(Hw), height: px(Hh), left: px(-0.49 * Hw), top: px(-0.03 * Hh) });

    // the transcript under the board: one line per row, never wrapping (sized to fit on phones)
    const sayX = bx + side + 0.1 * k;
    const sayY = by + H + (m ? 14 : 1.8 * k);
    const longest = Math.max(...LINES.map((l) => l.length)) + 3;   // "> " + the cursor
    const room = m ? (bx + hx - Hw * 0.52) - sayX - 6 : W * 0.95;
    const fs = Math.min(m ? 12 : Math.max(13, 1.38 * u), room / (longest * 0.6));
    Object.assign(s.term.style, { left: px(sayX), top: px(sayY), fontSize: px(fs) });

    // the board fades as it passes the top of the screen (the nav; on phones, the words above it)
    const fadeFrom = m ? by - 110 : 18;
    s.L = {
      mobile: m, W, H, by, Hh, k, hy, fadeFrom, fadeLen: 100,
      fall: m ? 210 : by + hy + Hh + 80,
      lift: by + Math.max(H, hy + Hh) + 120,
      drop: m ? 150 : by + 10,                   // starts just above the screen, fading in under the nav
    };
  },

  update(p, ctx) {
    const s = ctx.s;
    s.p = p;
    s.text.update(p);
    if (p === s.last) return;
    s.last = p;
    const L = s.L;

    // ---- the rig: drop on the cables, bounce, the headset's weight, YES. thunk, lift away ----
    const tf = seg(p, DROP[0], DROP[1]);
    const tb = seg(p, DROP[1], DROP[2]);
    let y = -L.drop * (1 - tf * tf);                                       // gravity
    y += L.k * 1.1 * Math.exp(-3.2 * tb) * Math.sin(tb * 3 * Math.PI) * (1 - tb);   // cables stretch and settle
    const tw = seg(p, CATCH[1], CATCH[1] + 0.03);
    y += L.k * 0.35 * Math.sin(tw * Math.PI) * (1 - tw);                    // the headset lands: a small dip
    const ty = seg(p, s.tThunk, s.tThunk + 0.045);
    y += L.k * 1.8 * Math.exp(-2.2 * ty) * Math.sin(ty * 2.5 * Math.PI) * (1 - ty);    // YES. thunks home
    const lift = L.mobile ? LIFT_PHONE : LIFT;
    const tl = seg(p, lift[0], lift[1]);
    y -= L.lift * Math.pow(tl, L.mobile ? 2 : 2.3);                        // hauled up, accelerating
    S(s.rig, 'transform', `translate3d(0, ${y.toFixed(2)}px, 0)`);
    // fading in on the way down (under the nav; on phones, below the words); on the way up it
    // stays solid until it reaches the nav
    const ff = tl > 0 ? 18 : L.fadeFrom;
    const fade = clamp((L.by + y - ff) / L.fadeLen);
    S(s.rig, 'opacity', tl < 1 ? fade.toFixed(3) : '0');

    // screws twist in as it lands
    const sw = easeOut(seg(p, 0.04, 0.09));
    s.screws.forEach((sc, i) => S(sc, 'transform', `rotate(${(i * 47 + 20 - (1 - sw) * 300).toFixed(1)}deg)`));

    // ---- the headset: falls onto the hook, swings with every cascade, swings hard on YES. ----
    const tc = seg(p, CATCH[0], CATCH[1]);
    const fallY = -L.fall * (1 - tc * tc);
    let ang = -2 + 20 * (1 - tc);
    const kick = (t0, A) => { const d = p - t0; if (d > 0) ang += A * Math.exp(-20 * d) * Math.sin(d * 2 * Math.PI / 0.052); };
    kick(CATCH[1], 13);
    T.slice(0, -1).forEach((t) => kick(t + 0.03, 2.8));
    kick(s.tThunk, 12);
    kick(T_EXIT + 0.01, -3);
    kick(lift[0], -9);
    S(s.hang, 'transform', `translate3d(0, ${fallY.toFixed(2)}px, 0) rotate(${ang.toFixed(2)}deg)`);
    // it fades in on its way past the top of the screen too (the rig's opacity covers the lift)
    const hangY = L.by + y + L.hy + fallY;
    S(s.hang, 'opacity', tc > 0 ? easeInOut(clamp((hangY - ff) / L.fadeLen)).toFixed(3) : '0');

    // ---- the row ----
    for (let i = 0; i < N; i++) {
      let tr = null, k = s.trans.length - 1;
      for (; k >= 0; k--) if (p >= s.trans[k][i].start) { tr = s.trans[k][i]; break; }
      // YES.: every flap on the board kicks up once it thunks home
      const rat = kickUp((p - s.tThunk - i * 0.0016) / RATTLE, 72);
      if (!tr) { flap(s.cells[i], ' ', false, ' ', false, 0, 0); continue; }
      runCell(s.cells[i], tr, p, k >= WORDS.length - 1 ? rat : 0);
    }

    // YES. warms the well, and keeps warming while it holds
    const yesOff = 1 - easeInOut(seg(p, T_EXIT, T_EXIT + 0.03));
    const gl = (0.55 * easeOut(seg(p, s.tThunk - 0.02, s.tThunk + 0.03)) + 0.45 * seg(p, s.tThunk + 0.03, T_EXIT)) * yesOff;
    S(s.glow, 'opacity', gl.toFixed(3));

    // ---- the header clock: DEC 2019 → MAY 2024, landing with YES. ----
    if (p >= s.dExit[0].start) {
      for (let i = 0; i < 7; i++) {
        if (p >= s.dExit[i].start) runCell(s.dcells[i], s.dExit[i], p, 0);
        else flap(s.dcells[i], s.dExit[i].chain[0], false, ' ', false, 0, 0);
      }
    } else {
      const v = MONTHS_RUN * seg(p, T[0], s.tThunk);
      const km = Math.min(MONTHS_RUN, Math.floor(v));
      const f = v - km;
      const a = dateStr(km), b = dateStr(Math.min(MONTHS_RUN, km + 1));
      for (let i = 0; i < 7; i++) {
        const t = a[i] !== b[i] ? clamp(f / 0.8) : 0;
        if (t > 0 && t < 1) flap(s.dcells[i], a[i], false, b[i], false, t, 0);
        else flap(s.dcells[i], t >= 1 ? b[i] : a[i], false, ' ', false, 0, 0);
      }
    }

    // ---- his side of the call: a 3-line terminal ----
    // nn: which line is newest (continuous); each new line scrolls in just before it types.
    // Lines fill from the top; once there are three, everything scrolls up one row per line.
    let nn = 0;
    for (let i = 1; i < s.typeAt.length; i++) nn += easeInOut(seg(p, s.typeAt[i] - 0.018, s.typeAt[i] - 0.002));
    const sc = Math.max(0, nn - 2);
    const termIn = easeOut(seg(p, 0.045, 0.06));
    const termOut = easeInOut(seg(p, 0.85, 0.875));
    S(s.term, 'opacity', (termIn * (1 - termOut)).toFixed(3));
    S(s.term, 'transform', `translate3d(0, ${((1 - termIn) * 0.4 - termOut * 0.6).toFixed(3)}em, 0)`);
    const curOn = Math.ceil(nn - 1e-6);
    let typing = false;
    for (let i = 0; i < s.lines.length; i++) {
      const ln = s.lines[i];
      const age = nn - i;
      // brightness by age: entering 0 → 1, then 1 → .42 → .2 → gone as it scrolls off the top
      const o = age < 0 ? Math.max(0, 1 + age) : age < 1 ? 1 - 0.58 * age : age < 2 ? 0.42 - 0.22 * (age - 1) : Math.max(0, 0.2 * (3 - age));
      S(ln.el, 'opacity', o.toFixed(3));
      if (o <= 0) continue;
      S(ln.el, 'transform', `translate3d(0, ${((i - sc) * 1.5).toFixed(3)}em, 0)`);
      const full = LINES[i];
      const n = Math.round(clamp((p - s.typeAt[i]) / (s.typePer[i] * full.length)) * full.length);
      setText(ln.t, full.slice(0, n));
      if (i === curOn && n > 0 && n < full.length) typing = true;
    }
    if (s.curOn !== curOn) {
      s.lines.forEach((ln, i) => { ln.cur.style.opacity = i === curOn ? '1' : '0'; });
      s.curOn = curOn;
    }
    // the cursor is solid while typing and blinks (a CSS animation) while it waits
    if (s.typing !== typing) { s.typing = typing; s.lines.forEach((ln) => ln.cur.classList.toggle('is-solid', typing)); }
  },
};

// ---- the split-flap cell ----

// run one cell through its chain at p; `extra` adds a kick to the flap once it has landed
function runCell(cell, tr, p, extra) {
  const sN = (p - tr.start) / tr.D;
  const last = tr.chain.length - 1;
  if (sN >= 1) {
    const lift = kickUp((p - tr.start - tr.D) / BOUNCE, 16) + extra;
    flap(cell, tr.chain[last], tr.hot[last], ' ', false, 0, lift);
    return;
  }
  const sc = Math.max(0, sN);
  let j = 0;
  while (j < last - 1 && tr.g[j + 1] <= sc) j++;
  const t = (sc - tr.g[j]) / (tr.g[j + 1] - tr.g[j]);
  if (t <= 0) flap(cell, tr.chain[j], tr.hot[j], ' ', false, 0, 0);
  else flap(cell, tr.chain[j], tr.hot[j], tr.chain[j + 1], tr.hot[j + 1], t, 0);
}

// draw a cell: showing `cur`, folding over to `nxt` (t in 0..1), or with its lower flap lifted `lift` degrees
function flap(cell, cur, curHot, nxt, nxtHot, t, lift) {
  if (t > 0 && t < 1) {
    const th = 180 * Math.pow(t, 1.35);        // the flap falls, gathering speed
    setChar(cell.top, nxt, nxtHot);
    setChar(cell.bot, cur, curHot);
    if (th < 90) {
      setChar(cell.ft, cur, curHot);
      S(cell.ft.h, 'opacity', '1');
      S(cell.ft.h, 'transform', `rotateX(${(-th).toFixed(1)}deg)`);
      S(cell.ft.sh, 'opacity', (th / 90 * 0.5).toFixed(3));
      S(cell.fb.h, 'opacity', '0');
      S(cell.top.sh, 'opacity', (0.5 * (1 - th / 90)).toFixed(3));
      S(cell.bot.sh, 'opacity', '0');
    } else {
      const a = 180 - th;                      // 90 → 0
      setChar(cell.fb, nxt, nxtHot);
      S(cell.ft.h, 'opacity', '0');
      S(cell.fb.h, 'opacity', '1');
      S(cell.fb.h, 'transform', `rotateX(${a.toFixed(1)}deg)`);
      S(cell.fb.sh, 'opacity', (a / 90 * 0.55).toFixed(3));
      S(cell.top.sh, 'opacity', '0');
      S(cell.bot.sh, 'opacity', ((1 - a / 90) * 0.3).toFixed(3));
    }
    return;
  }
  setChar(cell.top, cur, curHot);
  setChar(cell.bot, cur, curHot);
  S(cell.ft.h, 'opacity', '0');
  S(cell.top.sh, 'opacity', '0');
  if (lift > 0.05) {
    setChar(cell.fb, cur, curHot);
    S(cell.fb.h, 'opacity', '1');
    S(cell.fb.h, 'transform', `rotateX(${lift.toFixed(1)}deg)`);
    S(cell.fb.sh, 'opacity', (lift / 90 * 0.55).toFixed(3));
    S(cell.bot.sh, 'opacity', (lift / 90 * 0.6).toFixed(3));
  } else {
    S(cell.fb.h, 'opacity', '0');
    S(cell.bot.sh, 'opacity', '0');
  }
}

// M and W are wider than a flap: they get condensed, the way a real flap font would draw them
const WIDE = { M: 'wd', W: 'wd2' };
function setChar(half, ch, hot) {
  if (half.ch === ch && half.hot === hot) return;
  half.ch = ch; half.hot = hot;
  half.s.textContent = ch === ' ' ? '' : ch;
  // the whole attribute is set every time, so it reads the same whichever way you scrolled in
  half.s.className = `${hot ? 'hot' : ''} ${WIDE[ch] || ''}`.trim();
}

function setText(node, v) {
  if (node.__t !== v) { node.__t = v; node.textContent = v; }
}

// write a style only when its value changed (the cache is exactly what the DOM holds, so it stays pure)
function S(node, prop, v) {
  const c = node.__sl || (node.__sl = {});
  if (c[prop] !== v) { c[prop] = v; node.style[prop] = v; }
}
