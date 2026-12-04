// Station 01 · selling: "make the call".
// Owner: sell station agent. Only this file and 1-sell.css. Contract: src/skills/scenes/README.md
//
// A 1970s desk phone stands on the floor and rings (UK double ring). Pick up the handset: it
// springs off the cradle on a coiled cord drawn in SVG. Choose who to call, the dial spins,
// the prospect throws an objection, you pick the reply. A curious question books the meeting
// (the service bell dings); a pitch or a feature dump gets a polite brush-off and a *click*,
// with a one-line coaching note. The handset goes back on the cradle; "↺ again" calls someone else.
//
// Local p map (pure functions of p, so scrolling up undoes scrolling down):
//   0.02–0.10  the phone pops up onto the floor      0.075–0.15  the handset drops onto the cradle
//   0.115–0.175 the bell, if a meeting was booked     0.13–0.17   the cord
//   0.16–0.20  the call panel + "pick up" tag
//   0.20–0.80  live: the toy takes input              0.80–0.86   panel out
//   0.82–0.96  phone, handset and bell step down off-stage together
// Toy state (handset spring, dial, the call) lives in ctx.s.toy, changes only on input and the
// timers that input starts, and survives scrolling away and back.
//
// Sound cues (silent no-ops until /audio exists):
//   sell-ring      1970s bell phone, one UK double ring "brring-brring" (each 3 s ring cycle while
//                  idle and live, at most 5 times per visit to the hold)
//   sell-pickup    handset lifted off the cradle: plastic clunk, hook-switch click, a breath of dial tone
//   sell-dial      rotary dial pulled round and whirring back with soft clicks (once per digit)
//   sell-ringback  UK ringback in the earpiece, "brr-brr" twice (~1s), before they answer
//   sell-hangup    the prospect hangs up: one hard "*click*", then a dead line
//   sell-ding      brass service bell, one bright ding (meeting booked)
//   sell-cradle    handset set back on the cradle: plastic clack, faint tinkle of the bell inside
import './1-sell.css';
import { createText, toyBox, isLive, el } from '../station.js';
import { sound } from '../../core/sound.js';

// ---------------------------------------------------------------------------------------------
// Copy. Generic prospects; replies are a pitch, a feature dump and one curious question.
// ---------------------------------------------------------------------------------------------
const CALLS = [
  {
    who: 'café · ranelagh',
    pick: ['selling local audio ads', 'A café owner in Ranelagh'],
    dial: 'a café in ranelagh',
    says: "If it's advertising, we tried radio. Nobody came in.",
    replies: [
      ['pitch', "Spotify's nothing like radio. Can I book you in this week?"],
      ['ask', 'Fair. What did you want the radio ad to do?'],
      ['dump', 'We do geo-targeting, dayparting, companion banners, 30-second spots…'],
    ],
    yes: [
      ['them', 'Get people in after lunch. Afternoons are dead.'],
      ['you', 'Then 2 to 5pm, only to people nearby. Fifteen minutes on Thursday?'],
      ['them', 'Come by after the morning rush. Half ten.'],
    ],
    booked: 'thu 10:30',
    no: { pitch: "I've a queue out the door. Thanks, but no.", dump: 'You lost me at dayparting. Bye now.' },
  },
  {
    who: 'founder · shoreditch',
    pick: ["selling outbound that isn't spam", 'A SaaS founder in Shoreditch'],
    dial: 'a founder in shoreditch',
    says: "We don't do outbound. It's all spam.",
    replies: [
      ['dump', 'It finds buying signals, verifies emails, writes in your voice, sends from your inbox…'],
      ['pitch', "Ours isn't spam. Thirty minutes this week?"],
      ['ask', 'Fair. So how do new customers find you right now?'],
    ],
    yes: [
      ['them', "My network, mostly. And it's running dry."],
      ['you', "Then let's find more people like them. Twenty minutes on Tuesday? If it's not a fit, I'll say so."],
      ['them', 'Tuesday at ten. Bring something real.'],
    ],
    booked: 'tue 10:00',
    no: { pitch: "Send me an email. I won't read it.", dump: "That's a lot of features. Not today." },
  },
  {
    who: 'recruiter',
    pick: ['selling just a coffee', 'A recruiter who hates cold calls'],
    dial: 'a recruiter',
    says: 'Is this a cold call? I hate cold calls.',
    replies: [
      ['ask', 'It is. What makes most of them so bad?'],
      ['dump', "It's more of a warm call: AI-scored, intent-led, fully personalised…"],
      ['pitch', "I'll be quick. So, what we do is…"],
    ],
    yes: [
      ['them', 'They pitch before they ask me a single thing.'],
      ['you', "So I'll ask first. Coffee on Friday, and you tell me what you're hiring for?"],
      ['them', '…Fine. Friday, nine.'],
    ],
    booked: 'fri 09:00',
    no: { pitch: "And that's why I hate cold calls.", dump: 'Still a cold call. Bye.' },
  },
];
const COACH = {
  pitch: 'never pitch at an objection. ask about it.',
  dump: 'features answer questions nobody has asked yet.',
  ask: 'ask. listen. earn the next step.',
};

// ---------------------------------------------------------------------------------------------
// Image facts (fractions of the trimmed images, measured in shots/sell/measure*.py)
// ---------------------------------------------------------------------------------------------
const RCV = {
  hornAt: [0.30, 0.70],   // where the cradle horns sit under the handset (just inside the cups)
  sit: 0.39,              // handle underside at the horns, as a share of the handset height
  cord: [0.857, 0.97],    // mouthpiece bottom: the cord starts here; the handset pivots about it
};
const DIAL = { cx: 0.503, cy: 0.507, rIn: 0.131, rOut: 0.241 };   // finger wheel (face only)
const CORD_BASE = [0.86, 0.86];                                       // cord enters behind the base
const DIGITS = [150, 225, 95];                                        // finger-wheel pulls, degrees
const LIFT_KICK = 1.2;   // extra upward velocity on pick-up, in handset widths per second
const RINGS = 5;         // ring cycles before it gives up ("missed call"); again on re-entering the hold
// Phone: panel height the call needs at its tallest (objection + three replies), measured at
// 360–390 px wide: everything / without the caption / without caption, status and bubble labels.
const NEED = [292, 270, 226];

// ---------------------------------------------------------------------------------------------
// Small maths
// ---------------------------------------------------------------------------------------------
const springEase = (() => {
  const f = (t) => (t >= 1 ? 1 : 1 - Math.exp(-7 * t) * Math.cos(12 * t));
  const pts = Array.from({ length: 41 }, (_, i) => f(i / 40).toFixed(4));
  const lin = `linear(${pts.join(', ')})`;
  return typeof CSS !== 'undefined' && CSS.supports?.('transition-timing-function', 'linear(0, 1)')
    ? lin : 'cubic-bezier(.2, 1.35, .4, 1)';
})();
const OUT = 'cubic-bezier(.2, .8, .2, 1)';

// fall onto a surface: accelerating fall, a small hop, settle. → [dy (≤ 0), squash]
function drop(t, D, hop) {
  if (t <= 0) return [-D, 0];
  if (t < 0.5) { const f = t / 0.5; return [-D * (1 - f * f), 0]; }
  const tau = (t - 0.5) / 0.5;
  const y = -hop * Math.exp(-3 * tau) * Math.abs(Math.sin(2 * Math.PI * tau)) * (1 - tau);
  const sq = 0.09 * Math.exp(-4 * tau) * Math.cos(11 * tau) * (1 - tau);
  return [y, sq];
}

// rotary dial angle at time x (s) after the dial started: pull clockwise, whirr back, next digit
function dialAngle(x) {
  for (const a of DIGITS) {
    const pull = a / 560, back = a / 430, gap = 0.12;
    if (x < pull) { const f = x / pull; return a * (1 - (1 - f) * (1 - f)); }
    x -= pull;
    if (x < 0.07) return a;
    x -= 0.07;
    if (x < back) { const f = x / back; return a * (1 - f * f * (3 - 2 * f)); }
    x -= back;
    if (x < gap) return 0;
    x -= gap;
  }
  return 0;
}
const DIAL_LEN = DIGITS.reduce((s, a) => s + a / 560 + 0.07 + a / 430 + 0.12, 0);
const digitAt = (x) => {
  let i = 0;
  for (const a of DIGITS) { const d = a / 560 + 0.07 + a / 430 + 0.12; if (x < d) return i; x -= d; i++; }
  return -1;
};

// the coiled cord: a helix wound round a cubic centre-line, seen from the side
function coil(P0, P1, P2, P3, loops, r) {
  const N = Math.round(loops * 14);
  let d = '';
  for (let i = 0; i <= N; i++) {
    const t = i / N, mt = 1 - t;
    const x = mt * mt * mt * P0[0] + 3 * mt * mt * t * P1[0] + 3 * mt * t * t * P2[0] + t * t * t * P3[0];
    const y = mt * mt * mt * P0[1] + 3 * mt * mt * t * P1[1] + 3 * mt * t * t * P2[1] + t * t * t * P3[1];
    let tx = 3 * mt * mt * (P1[0] - P0[0]) + 6 * mt * t * (P2[0] - P1[0]) + 3 * t * t * (P3[0] - P2[0]);
    let ty = 3 * mt * mt * (P1[1] - P0[1]) + 6 * mt * t * (P2[1] - P1[1]) + 3 * t * t * (P3[1] - P2[1]);
    const l = Math.hypot(tx, ty) || 1;
    tx /= l; ty /= l;
    const taper = Math.min(1, t / 0.05, (1 - t) / 0.05);
    const ph = 2 * Math.PI * loops * t;
    const a = r * taper;
    const px = x - ty * a * Math.sin(ph) + tx * a * 0.85 * Math.cos(ph);
    const py = y + tx * a * Math.sin(ph) + ty * a * 0.85 * Math.cos(ph);
    d += `${i ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`;
  }
  return d;
}

const SVG = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs = {}) => {
  const n = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
};

// ---------------------------------------------------------------------------------------------
export default {
  id: 'sell',
  crumb: '## selling',

  mount(ctx) {
    const s = (ctx.s = {});
    s.text = createText(ctx, {
      n: '01',
      kicker: 'selling',
      title: 'Five years on the <em>phones.</em>',
      aside: '…so I know a good call when I hear one.',
      // no-break spaces inside each half, so a narrow screen wraps at the dot and nowhere else
      proof: 'spotify & channel 4 ads ·\u00a0sales excellence at abbvie',
      hint: 'pick up the phone',
      side: 'left',
    });
    const root = ctx.root;

    // ---------- the rig: p moves .se-rig, the toy shakes .se-shake ----------
    s.rig = el('div', 'se-rig');
    s.shake = el('div', 'se-shake');
    s.rig.appendChild(s.shake);
    root.appendChild(s.rig);

    // cord (behind everything): floor shadow, outline, body
    s.cordSvg = svgEl('svg', { class: 'se-cord', 'aria-hidden': 'true' });
    s.cordShadow = svgEl('path', { class: 'se-cord__shadow' });
    s.cordBack = svgEl('path', { class: 'se-cord__back' });
    s.cordFront = svgEl('path', { class: 'se-cord__front' });
    s.cordSvg.append(s.cordShadow, s.cordBack, s.cordFront);
    s.shake.appendChild(s.cordSvg);

    // base: contact shadow + cut-out with a floor shadow + the finger wheel as a rotating copy
    s.contact = el('div', 'se-contact');
    s.shake.appendChild(s.contact);
    s.base = ctx.prop('i-skills/phone-base', { x: 0, y: 0, shadow: 'floor', shadowOpts: { dx: 1.6, flat: 0.13, opacity: 0.3, blur: 9 }, cls: 'se-base' });
    s.dial = document.createElement('img');
    s.dial.src = ctx.asset('i-skills/phone-base').src;
    s.dial.alt = ''; s.dial.className = 'se-dial'; s.dial.decoding = 'async'; s.dial.draggable = false;
    s.base.wrap.appendChild(s.dial);
    s.shake.appendChild(s.base.wrap);

    // handset: p wrapper (drop onto the cradle) > toy wrapper (lift spring) > shadow, img, button
    s.hsPop = el('div', 'se-hs-pop');
    s.hs = ctx.prop('i-skills/phone-receiver', { x: 0, y: 0, shadow: 'wall', shadowOpts: { dx: 0.5, dy: 0.6, blur: 7, opacity: 0.3 }, cls: 'se-hs' });
    s.hsShadow = s.hs.shadows[0];
    s.hsBtn = el('button', 'se-hs__btn interactive');
    s.hsBtn.type = 'button';
    s.hsBtn.setAttribute('aria-label', 'Pick up the phone');
    s.hs.wrap.appendChild(s.hsBtn);
    s.hsPop.appendChild(s.hs.wrap);
    s.shake.appendChild(s.hsPop);

    // ring lines around both ends of the handset
    s.ringSvg = svgEl('svg', { class: 'se-rings', 'aria-hidden': 'true' });
    s.rings = [];
    for (let side = 0; side < 2; side++) {
      for (let i = 0; i < 3; i++) {
        const pth = svgEl('path', { class: 'se-rings__arc' });
        s.ringSvg.appendChild(pth);
        s.rings.push({ el: pth, side, i, op: -1 });
      }
    }
    s.shake.appendChild(s.ringSvg);

    // the service bell (pops in when a meeting is booked) + its ding lines
    s.bellPos = el('div', 'se-bell-pos');
    s.bell = ctx.prop('d-machine/bell', { x: 0, y: 0, shadow: 'floor', shadowOpts: { dx: 0.9, flat: 0.14, opacity: 0.32, blur: 7 }, cls: 'se-bell' });
    s.bellContact = el('div', 'se-bell__contact');
    s.bellCPos = el('div', 'se-bell__cpos');   // p fades the contact shadow in as the bell lands
    s.bellCPos.appendChild(s.bellContact);
    s.dingSvg = svgEl('svg', { class: 'se-ding', 'aria-hidden': 'true' });
    s.dings = [0, 1, 2].map(() => { const pth = svgEl('path', { class: 'se-ding__arc' }); s.dingSvg.appendChild(pth); return pth; });
    s.bellPos.append(s.bellCPos, s.bell.wrap, s.dingSvg);
    s.shake.appendChild(s.bellPos);

    // "pick up" tag above the ringing handset (the handset itself is the main button)
    s.pick = el('button', 'st-btn se-pick interactive', 'pick up');
    s.pick.type = 'button';
    s.shake.appendChild(s.pick);

    // ---------- the call panel ----------
    s.dlg = el('div', 'se-dlg');
    // keyboard focus waits here while the call plays (the button that started it is gone)
    s.dlg.tabIndex = -1;
    s.dlg.setAttribute('role', 'group');
    s.dlg.setAttribute('aria-label', 'The call');
    s.status = el('p', 'se-status mono');
    s.status.setAttribute('aria-hidden', 'true');
    s.log = el('div', 'se-log');
    s.log.setAttribute('aria-live', 'polite');
    s.acts = el('div', 'se-acts');
    // the ringing, written out: one word per ring of the double ring, then "missed call."
    s.brr = el('p', 'se-brr');
    s.brr.setAttribute('aria-hidden', 'true');
    s.brrW = ['brring', 'brring.', 'missed call.'].map((t, i) => {
      const w = el('span', `se-brr__w${i === 2 ? ' se-brr__miss' : ''}`);
      w.textContent = t;
      s.brr.appendChild(w);
      return w;
    });
    s.dlg.append(s.status, s.log, s.acts, s.brr);
    root.appendChild(s.dlg);

    // ---------- toy state ----------
    s.toy = {
      phase: 'idle',      // idle · choose · dialling · reply · talking · ended
      held: false, hover: false,
      x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0,
      call: -1, booked: {}, token: 0,
      dialT0: -1, digit: -1,
      callT0: -1, callEnd: -1, statusPre: '', secs: -1,
      bellOn: false,
    };
    s.live = false;
    s.popBase = 0; s.popHs = 0;
    s.cache = new Map();
    s.lastCord = null;
    s.ringT0 = -1; s.ringCyc = -1;

    const act = (fn) => (e) => { s.kb = e.detail === 0; fn(); };
    s.hsBtn.addEventListener('click', act(() => this.pickUp(ctx)));
    s.pick.addEventListener('click', act(() => this.pickUp(ctx)));
    s.hsBtn.addEventListener('pointerenter', () => { s.toy.hover = true; });
    s.hsBtn.addEventListener('pointerleave', () => { s.toy.hover = false; });
    s.hsBtn.addEventListener('focus', () => { s.toy.hover = true; });
    s.hsBtn.addEventListener('blur', () => { s.toy.hover = false; });

    this.layout(ctx);
    this.syncButtons(ctx);
    addEventListener('film:resize', () => { this.layout(ctx); s.cache.clear(); this.update(s.p ?? 0, ctx); });
    document.fonts?.ready.then(() => this.layout(ctx));
  },

  // ------------------------------------------------------------------------------------------
  // Geometry in px from the viewport only (mount, resize, fonts). Never called from update/tick.
  // ------------------------------------------------------------------------------------------
  layout(ctx) {
    const s = ctx.s;
    const B = toyBox(ctx, 'left');
    const { u, vw, vh, mobile, floorY } = B;
    const fl = (vw - 100 * u) / 2;
    const A = ctx.asset('i-skills/phone-base');
    const R = ctx.asset('i-skills/phone-receiver');
    const horns = A.horns || { left: 0.284, right: 0.728, top: 0.001 };

    // the phone for a given base width: base box, handset on the horns, the cord pivot
    const geo = (wb, bcx, feet) => {
      const hb = wb / A.aspect;
      const bx = bcx - wb / 2, by = feet - hb;
      const wr = (horns.right - horns.left) * wb / (RCV.hornAt[1] - RCV.hornAt[0]);
      const hr = wr / R.aspect;
      const rx = bx + horns.left * wb - RCV.hornAt[0] * wr;
      const ry = by + horns.top * hb - RCV.sit * hr;
      return { wb, hb, bx, by, wr, hr, rx, ry, pivot: [RCV.cord[0] * wr, RCV.cord[1] * hr] };
    };
    // top of the held handset (earpiece end up, including the idle sway)
    const heldTop = (g, l) => g.ry + l.y - Math.sin((l.r + 1.4) * Math.PI / 180) * g.pivot[0] - 4;

    let g, lift, bell, dlg, tight = 0, hintB = 0;
    if (!mobile) {
      g = geo(17 * u, fl + 60 * u, floorY + 4 * u);
      lift = { x: -2.4 * u, y: -13.5 * u, r: 19 };
      bell = { w: 6.8 * u, cx: fl + 48.2 * u, feet: floorY + 7.4 * u };
      const top = Math.max(9 * u, 96);
      dlg = { x: fl + 71.5 * u, y: top, w: 24.5 * u, h: floorY - 1.5 * u - top };
    } else {
      // The panel starts under the proof line: the hint has gone by the time a call is on
      // (while the phone rings the status line is empty, so nothing meets the hint).
      const tb = s.text.box;
      const pr = tb.querySelector('.st-proof'), hi = tb.querySelector('.st-hint');
      const proofB = tb.offsetTop + pr.offsetTop + pr.offsetHeight;
      hintB = tb.offsetTop + hi.offsetTop + hi.offsetHeight;
      const top = proofB > 0 ? proofB + 12 : B.y;
      const bcx = vw * 0.57, feet = Math.min(vh * 0.95, floorY + 0.168 * vh);
      // Room for the call between the panel top and the held handset. On short screens the
      // phone gets smaller and is held lower, then the panel drops its caption, then its
      // status line and bubble labels while someone is talking.
      lift = { x: -0.03 * vw, y: -0.05 * vh, r: 14 };
      g = geo(Math.min(vw * 0.36, 150), bcx, feet);
      let room = heldTop(g, lift) - 8 - top;
      if (room < NEED[0]) {
        lift = { x: -0.02 * vw, y: -0.025 * vh, r: 10 };
        g = geo(Math.min(vw * 0.36, 150, vh * 0.165), bcx, feet);
        room = heldTop(g, lift) - 8 - top;
        tight = 1;
        if (room < NEED[1]) {
          tight = 2;
          lift = { x: -0.015 * vw, y: -0.012 * vh, r: 8 };
          g = geo(Math.min(vw * 0.36, 150, vh * 0.155), bcx, feet);
          room = heldTop(g, lift) - 8 - top;
        }
      }
      bell = { w: Math.min(vw * 0.13, 54), cx: vw * 0.24, feet: feet + 0.01 * vh };
      dlg = { x: B.x, y: top, w: B.w, h: room };
    }
    const { wb, hb, bx, by, wr, hr, rx, ry, pivot } = g;
    const feet = by + hb;
    const bellH = bell.w / ctx.asset('d-machine/bell').aspect;

    const box = (n, x, y, w, h) => {
      n.style.left = `${x}px`; n.style.top = `${y}px`;
      n.style.width = `${w}px`; n.style.height = `${h}px`;
      n.style.bottom = 'auto'; n.style.translate = 'none';
    };
    box(s.base.wrap, bx, by, wb, hb);
    box(s.contact, bx - wb * 0.04, feet - wb * 0.05, wb * 1.08, wb * 0.1);
    box(s.hsPop, rx, ry, wr, hr);
    box(s.hs.wrap, 0, 0, wr, hr);
    s.hs.wrap.style.transformOrigin = `${pivot[0]}px ${pivot[1]}px`;
    s.hsPop.style.transformOrigin = `50% 100%`;

    // finger wheel: same image, masked to the ring face, rotates about the dial centre
    const dcx = DIAL.cx * wb, dcy = DIAL.cy * hb;
    const r1 = DIAL.rIn * wb, r2 = DIAL.rOut * wb;
    const mask = `radial-gradient(circle at ${dcx.toFixed(1)}px ${dcy.toFixed(1)}px, transparent ${(r1 - 1).toFixed(1)}px, #000 ${r1.toFixed(1)}px, #000 ${(r2 - 1.2).toFixed(1)}px, transparent ${r2.toFixed(1)}px)`;
    s.dial.style.webkitMaskImage = mask;
    s.dial.style.maskImage = mask;
    s.dial.style.transformOrigin = `${dcx.toFixed(1)}px ${dcy.toFixed(1)}px`;

    // bell
    box(s.bellPos, bell.cx - bell.w / 2, bell.feet - bellH, bell.w, bellH);
    box(s.bell.wrap, 0, 0, bell.w, bellH);
    box(s.bellContact, -bell.w * 0.06, bellH - bell.w * 0.07, bell.w * 1.12, bell.w * 0.13);
    const dw = bell.w * 1.6;
    box(s.dingSvg, (bell.w - dw) / 2, -dw * 0.55, dw, dw * 0.6);
    s.dingSvg.setAttribute('viewBox', `0 0 ${dw} ${dw * 0.6}`);
    s.dings.forEach((pth, i) => {
      const cx = dw / 2, cy = dw * 0.62, rr = dw * (0.22 + i * 0.12);
      const a0 = (-90 - 34) * Math.PI / 180, a1 = (-90 + 34) * Math.PI / 180;
      pth.setAttribute('d', `M${(cx + rr * Math.cos(a0)).toFixed(1)} ${(cy + rr * Math.sin(a0)).toFixed(1)} A${rr.toFixed(1)} ${rr.toFixed(1)} 0 0 1 ${(cx + rr * Math.cos(a1)).toFixed(1)} ${(cy + rr * Math.sin(a1)).toFixed(1)}`);
    });

    // ring lines: arcs off both ends of the resting handset
    s.ringSvg.setAttribute('viewBox', `0 0 ${vw} ${vh}`);
    box(s.ringSvg, 0, 0, vw, vh);
    const ends = [[rx - wr * 0.01, ry + hr * 0.55], [rx + wr * 1.01, ry + hr * 0.55]];
    s.rings.forEach((g) => {
      const [cx, cy] = ends[g.side];
      const rr = wr * (0.07 + g.i * 0.055);
      const mid = g.side === 0 ? 180 : 0;
      const a0 = (mid - 32) * Math.PI / 180, a1 = (mid + 32) * Math.PI / 180;
      const x0 = cx + rr * Math.cos(a0), y0 = cy + rr * Math.sin(a0);
      const x1 = cx + rr * Math.cos(a1), y1 = cy + rr * Math.sin(a1);
      g.el.setAttribute('d', `M${x0.toFixed(1)} ${y0.toFixed(1)} A${rr.toFixed(1)} ${rr.toFixed(1)} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`);
    });
    s.ringSvg.style.setProperty('--sw', `${Math.max(2, wr * 0.011).toFixed(2)}px`);

    // cord canvas covers the viewport (px coordinates)
    s.cordSvg.setAttribute('viewBox', `0 0 ${vw} ${vh}`);
    box(s.cordSvg, 0, 0, vw, vh);
    s.cordSvg.style.setProperty('--cw', `${Math.max(3, wb * 0.024).toFixed(2)}px`);

    // "pick up" tag: centred above the ringing handset
    s.pick.style.left = `${rx + wr * 0.5}px`;
    s.pick.style.top = `${ry - (mobile ? 10 : 1.4 * u)}px`;

    // call panel
    box(s.dlg, dlg.x, dlg.y, dlg.w, dlg.h);
    s.dlg.classList.toggle('se-dlg--m', mobile);
    s.dlg.classList.toggle('se-dlg--t1', tight >= 1);
    s.dlg.classList.toggle('se-dlg--t2', tight >= 2);

    // the ringing words: desktop, just right of and above the resting handset; phone, in the
    // middle of the open wall between the hint and the "pick up" tag (2 lines ≈ 2 × 0.95 em)
    const fs = mobile ? 34 : 4 * u;
    const brrY = mobile
      ? (hintB + ry - 10 - 44) / 2 - fs * 0.95
      : ry - 1.6 * u - fs * 1.9;
    s.brr.style.top = `${(brrY - dlg.y).toFixed(1)}px`;

    // ring lines on the sand (phones) are drawn dark, on the wall cream
    s.ringSvg.classList.toggle('se-rings--floor', ry + hr * 0.55 > floorY);

    s.G = {
      u, vw, vh, mobile, floorY, wb, hb, bx, by, wr, hr, rx, ry, pivot, lift, fs,
      popD: mobile ? 0.3 * vh : 30 * u,
      dropD: mobile ? 0.16 * vh : 20 * u,
      exitD: vh * 0.85,
      ax: bx + CORD_BASE[0] * wb, ay: by + CORD_BASE[1] * hb,
      bx0: rx + pivot[0], by0: ry + pivot[1],
    };
    s.lastCord = null;
  },

  // ------------------------------------------------------------------------------------------
  update(p, ctx) {
    const s = ctx.s;
    s.p = p;
    s.text.update(p);
    s.live = isLive(p);
    const { seg, spring, clamp } = ctx.utils;
    const G = s.G;
    const set = (n, k, v) => {
      let c = s.cache.get(n);
      if (!c) s.cache.set(n, (c = {}));
      if (c[k] !== v) { c[k] = v; n.style[k] = v; }
    };

    // the phone pops up onto the floor
    const tb = seg(p, 0.02, 0.10);
    s.popBase = (1 - spring(tb, 6.5, 10)) * G.popD;
    set(s.base.wrap, 'transform', `translate3d(0, ${s.popBase.toFixed(2)}px, 0)`);
    set(s.base.wrap, 'opacity', tb > 0 ? '1' : '0');
    set(s.contact, 'opacity', (clamp(1 - s.popBase / (G.popD * 0.25)) * (tb > 0 ? 1 : 0)).toFixed(3));

    // the handset drops onto the cradle
    const th = seg(p, 0.075, 0.15);
    const [dy, sq] = drop(th, G.dropD, G.wr * 0.05);
    s.popHs = dy;
    set(s.hsPop, 'transform', `translate3d(0, ${dy.toFixed(2)}px, 0) scale(${(1 + sq * 0.5).toFixed(4)}, ${(1 - sq).toFixed(4)})`);
    set(s.hsPop, 'opacity', th > 0 ? '1' : '0');

    // cord, rings, panel, tag, bell
    set(s.cordSvg, 'opacity', seg(p, 0.13, 0.17).toFixed(3));
    const panel = seg(p, 0.16, 0.2) * (1 - seg(p, 0.8, 0.86));
    set(s.dlg, 'opacity', panel.toFixed(3));
    set(s.dlg, 'transform', `translate3d(0, ${((1 - seg(p, 0.16, 0.2)) * 10 - seg(p, 0.8, 0.86) * 12).toFixed(2)}px, 0)`);
    set(s.pick, 'opacity', (panel * (s.toy.phase === 'idle' ? 1 : 0)).toFixed(3));
    s.panel = panel;
    // the bell (only there once a meeting is booked) springs up after the phone has landed
    const tl = seg(p, 0.115, 0.175);
    const bellY = (1 - spring(tl, 6.5, 10)) * G.popD;
    set(s.bellPos, 'transform', `translate3d(0, ${bellY.toFixed(2)}px, 0)`);
    set(s.bellPos, 'opacity', tl > 0 ? '1' : '0');
    set(s.bellCPos, 'opacity', clamp(1 - Math.abs(bellY) / (G.popD * 0.2)).toFixed(3));

    // exit: everything steps down off-stage together
    const e = seg(p, 0.82, 0.96);
    const ey = e * e * G.exitD;
    set(s.rig, 'transform', `translate3d(0, ${ey.toFixed(2)}px, 0)`);
    set(s.rig, 'opacity', (1 - seg(p, 0.95, 0.99)).toFixed(3));
  },

  // ------------------------------------------------------------------------------------------
  // Real-time: ringing, the handset spring, the dial, the call clock. Transforms/opacity only,
  // plus the cord's path while the handset is actually moving.
  // ------------------------------------------------------------------------------------------
  tick(_t, ctx) {
    const s = ctx.s, T = s.toy, G = s.G;
    const now = performance.now() / 1000;
    const dt = Math.min(1 / 30, Math.max(0, now - (s.lastT ?? now)));
    s.lastT = now;

    // ---- ringing (idle, on the cradle, station live): UK double ring every 3 s, RINGS times,
    //      then "missed call" until the station leaves the hold and comes back ----
    let burst = false, brr = null;   // brr: [word 1, word 2, "missed call."] as [opacity, pop 0..1]
    if (T.phase === 'idle') {
      if (s.live) {
        if (s.ringT0 < 0) s.ringT0 = now + 0.35;
        const x = now - s.ringT0;
        brr = [[0, 0], [0, 0], [0, 0]];
        if (x >= 0) {
          const cyc = Math.floor(x / 3);
          if (cyc < RINGS) {
            if (cyc !== s.ringCyc) { s.ringCyc = cyc; sound.play('sell-ring'); }
            const c = x - cyc * 3;
            burst = c < 0.42 || (c > 0.62 && c < 1.04);
            const out = 1 - ctx.utils.seg(c, 1.75, 2.45);
            brr[0] = [Math.min(1, c / 0.08) * out, c / 0.5];
            brr[1] = [ctx.utils.clamp((c - 0.62) / 0.08) * out, (c - 0.62) / 0.5];
          } else {
            const m = (x - RINGS * 3) / 0.6;
            brr[2] = [ctx.utils.clamp(m) * 0.8, m];
          }
        }
      } else {
        this.resetRing(ctx);
        if (!(s.panel > 0.001)) brr = [[0, 0], [0, 0], [0, 0]];   // else they fade out with the panel
      }
    }
    const w = now * 2 * Math.PI;
    const jr = burst ? 2.4 * Math.abs(Math.sin(w * 15)) : 0;
    const jy = burst ? -0.0045 * G.wr * Math.abs(Math.sin(w * 15 + 1.2)) : 0;
    const shake = burst ? 0.0025 * G.wb * Math.sin(w * 21) : 0;
    if (brr) {
      // each word pops on its ring (spring overshoot), trembles while the bell rings, then fades
      brr.forEach(([o, t], i) => {
        const k = ctx.utils.spring(t, 6, 13);
        const sc = 0.72 + 0.28 * k;
        const tx = burst && i < 2 ? shake * 1.6 : 0;
        const ty = (1 - k) * 0.3 * G.fs;
        this.css(s, s.brrW[i], 'opacity', o.toFixed(3));
        this.css(s, s.brrW[i], 'transform', o > 0 ? `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${sc.toFixed(4)})` : 'none');
      });
    }
    this.css(s, s.shake, 'transform', shake ? `translate3d(${shake.toFixed(2)}px, 0, 0)` : 'none');
    s.rings.forEach((g) => {
      const o = burst ? (0.35 + 0.65 * Math.abs(Math.sin(w * 7 + g.i * 0.9 + g.side * 1.7))) : 0;
      const ov = o.toFixed(2);
      if (g.op !== ov) { g.op = ov; g.el.style.opacity = ov; }
    });

    // ---- handset spring ----
    const held = T.held;
    const tx = held ? G.lift.x : 0;
    const ty = held ? G.lift.y : (T.hover && T.phase !== 'talking' ? -0.012 * G.wr * 1.6 : 0);
    const tr = held ? G.lift.r + 1.3 * Math.sin(now * 1.25) : (T.hover ? 1.6 : 0);
    const k = held ? 150 : 240, c = held ? 11 : 21;
    for (let i = 0; i < 3; i++) {
      const h = dt / 3;
      T.vx += (k * (tx - T.x) - c * T.vx) * h; T.x += T.vx * h;
      T.vy += (k * (ty - T.y) - c * T.vy) * h; T.y += T.vy * h;
      T.vr += (k * (tr - T.r) - c * T.vr) * h; T.r += T.vr * h;
      if (!held && T.y > 0) { T.y = 0; if (T.vy > 0) T.vy *= -0.28; }
      if (!held && T.y > -2 && T.r < 0) { T.r = 0; if (T.vr < 0) T.vr *= -0.3; }
    }
    const hy = T.y + jy, hr = T.r + jr;
    this.css(s, s.hs.wrap, 'transform', `translate3d(${T.x.toFixed(2)}px, ${hy.toFixed(2)}px, 0) rotate(${hr.toFixed(2)}deg)`);
    // shadow: tight on the base while resting, wider and softer on the wall when held up
    const la = Math.max(0, Math.min(1, T.y / G.lift.y));
    const sx = (0.012 + 0.05 * la) * G.wr, sy = (0.03 + 0.13 * la) * G.wr;
    this.css(s, s.hsShadow, 'transform', `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`);
    this.css(s, s.hsShadow, 'opacity', (0.32 - 0.12 * la).toFixed(3));

    // ---- cord: redraw only when an end moved ----
    const A = [G.ax, G.ay + s.popBase];
    const Bp = [G.bx0 + T.x, G.by0 + hy + s.popHs];
    const lc = s.lastCord;
    if (!lc || Math.abs(lc[0] - Bp[0]) > 0.3 || Math.abs(lc[1] - Bp[1]) > 0.3 || Math.abs(lc[2] - A[1]) > 0.3) {
      s.lastCord = [Bp[0], Bp[1], A[1]];
      this.drawCord(s, A, Bp);
    }

    // ---- the finger wheel ----
    let ang = 0;
    if (T.dialT0 >= 0) {
      const x = now - T.dialT0;
      if (x < DIAL_LEN) {
        ang = dialAngle(x);
        const d = digitAt(x);
        if (d !== T.digit) { T.digit = d; if (d >= 0) sound.play('sell-dial'); }
      } else { T.dialT0 = -1; T.digit = -1; }
    }
    this.css(s, s.dial, 'transform', ang ? `rotate(${ang.toFixed(2)}deg)` : 'none');

    // ---- call clock ----
    if (T.callT0 >= 0) {
      const secs = Math.floor((T.callEnd >= 0 ? T.callEnd : now) - T.callT0);
      if (secs !== T.secs) {
        T.secs = secs;
        s.status.textContent = `${T.statusPre} · 00:${String(Math.min(59, secs)).padStart(2, '0')}`;
      }
    }
  },

  css(s, n, k, v) {
    let c = s.cache.get(n);
    if (!c) s.cache.set(n, (c = {}));
    if (c[k] !== v) { c[k] = v; n.style[k] = v; }
  },

  // the phone rings afresh each time the station comes back into its hold
  resetRing(ctx) {
    const s = ctx.s;
    s.ringT0 = -1; s.ringCyc = -1;
  },

  leave(ctx) { this.resetRing(ctx); },

  drawCord(s, A, B) {
    const G = s.G, wb = G.wb;
    const d = Math.hypot(B[0] - A[0], B[1] - A[1]);
    const rest = Math.hypot(G.bx0 - G.ax, G.by0 - G.ay);
    const slack = Math.max(0, Math.min(1, 1 - (d - rest) / (rest * 1.4)));   // 1 resting, 0 stretched
    const P1 = [A[0] + wb * (0.36 + 0.02 * slack), A[1] + wb * (0.08 + 0.06 * slack)];
    const P2 = [B[0] + wb * (0.26 + 0.06 * slack), B[1] + wb * (0.5 - 0.08 * slack)];
    const path = coil(A, P1, P2, B, G.mobile ? 15 : 19, wb * 0.034);
    s.cordBack.setAttribute('d', path);
    s.cordFront.setAttribute('d', path);
    s.cordShadow.setAttribute('d', path);
  },

  // ------------------------------------------------------------------------------------------
  // The call. Every step checks its token, so "again" mid-call cancels the old timers.
  // ------------------------------------------------------------------------------------------
  wait(ctx, ms) {
    const tok = ctx.s.toy.token;
    return new Promise((res, rej) => setTimeout(() => (ctx.s.toy.token === tok ? res() : rej(new Error('stale'))), ms));
  },

  syncButtons(ctx) {
    const s = ctx.s, T = s.toy;
    const onCradle = T.phase === 'idle' || T.phase === 'ended';
    s.hsBtn.disabled = !onCradle;
    // pointer target only: the "pick up" tag (idle) and "↺ again" (ended) are the keyboard path
    s.hsBtn.tabIndex = -1;
    s.hsBtn.setAttribute('aria-label', T.phase === 'idle' ? 'Pick up the phone' : 'Pick up the phone and call someone else');
    s.pick.disabled = T.phase !== 'idle';
    s.pick.tabIndex = T.phase === 'idle' ? 0 : -1;
    s.pick.style.visibility = T.phase === 'idle' ? '' : 'hidden';
    if (s.panel != null) this.css(s, s.pick, 'opacity', (T.phase === 'idle' ? s.panel : 0).toFixed(3));
  },

  setStatus(ctx, text, clock = false) {
    const s = ctx.s, T = s.toy;
    if (clock) { T.statusPre = text; T.callT0 = performance.now() / 1000; T.callEnd = -1; T.secs = -1; }
    else if (text) { T.callT0 = -1; s.status.textContent = text; }
    else { T.callT0 = -1; s.status.textContent = ''; }
    s.status.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 260, easing: 'steps(3)' });
  },

  stopClock(ctx, pre) {
    const T = ctx.s.toy;
    if (T.callT0 < 0) return;
    T.callEnd = performance.now() / 1000;
    T.statusPre = pre; T.secs = -1;
  },

  // FLIP: run a DOM change in the panel, then spring everything from where it was
  flip(ctx, mutate) {
    const s = ctx.s;
    const nodes = [...s.log.children, ...s.acts.children];
    const before = new Map(nodes.map((n) => [n, n.getBoundingClientRect().top]));
    mutate();
    this.fit(ctx);
    for (const [n, top] of before) {
      if (!n.isConnected) continue;
      const d = top - n.getBoundingClientRect().top;
      if (Math.abs(d) > 0.5) n.animate([{ transform: `translateY(${d.toFixed(1)}px)` }, { transform: 'none' }], { duration: 560, easing: springEase });
    }
  },

  // drop the oldest lines while the panel overflows; if it still does, drop the caption
  fit(ctx) {
    const s = ctx.s;
    const R = s.dlg.getBoundingClientRect();
    const over = () => {
      const last = s.acts.lastElementChild || s.log.lastElementChild;
      return !!last && last.getBoundingClientRect().bottom > R.bottom + 1;
    };
    let guard = 12;
    while (guard-- > 0 && s.log.children.length > 1 && over()) this.ghost(ctx, [s.log.firstElementChild]);
    const cap = s.acts.querySelector('.se-cap');
    if (cap && over()) this.ghost(ctx, [cap]);
  },

  // keyboard visitors: the button they pressed is gone, so focus waits on the panel
  park(ctx) {
    const s = ctx.s;
    if (s.kb && !s.acts.contains(document.activeElement)) s.dlg.focus({ preventScroll: true });
  },

  // take nodes out of the flow and fade copies of them away where they stood (measure all first)
  ghost(ctx, nodes) {
    const s = ctx.s;
    const R = s.dlg.getBoundingClientRect();
    const rects = nodes.map((n) => n.getBoundingClientRect());
    nodes.forEach((n, i) => {
      const r = rects[i];
      const g = n.cloneNode(true);
      g.classList.add('se-ghost');
      g.setAttribute('aria-hidden', 'true');
      g.inert = true;
      Object.assign(g.style, { left: `${r.left - R.left}px`, top: `${r.top - R.top}px`, width: `${r.width}px` });
      n.remove();
      s.dlg.appendChild(g);
      const a = g.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-14px)' }], { duration: 300, easing: OUT, fill: 'forwards' });
      a.onfinish = () => g.remove();
    });
  },

  clearLog(ctx) {
    this.ghost(ctx, [...ctx.s.log.children]);
  },

  // a speech bubble; words fade in at talking pace
  say(ctx, side, text, from) {
    const s = ctx.s, T = s.toy;
    const call = CALLS[T.call];
    const b = el('div', `st-bubble se-say se-say--${side} ${side === 'them' ? 'st-bubble--them' : 'st-bubble--right'}`);
    const who = el('span', 'st-bubble__who');
    who.textContent = side === 'them' ? call.who : 'you';
    const txt = el('span', 'se-say__txt');
    const words = text.split(' ').map((wd, i, arr) => {
      const sp = el('span', 'se-w');
      sp.textContent = wd + (i < arr.length - 1 ? ' ' : '');
      txt.appendChild(sp);
      return sp;
    });
    b.append(who, txt);
    const fromRect = from?.getBoundingClientRect();
    this.flip(ctx, () => {
      if (from) this.clearActs(ctx, from);
      s.log.appendChild(b);
    });
    if (fromRect) {
      const to = b.getBoundingClientRect();
      const dx = fromRect.left - to.left, dy = fromRect.top - to.top;
      b.animate([
        { transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${(fromRect.width / to.width).toFixed(3)}, ${(fromRect.height / to.height).toFixed(3)})`, transformOrigin: '0 0' },
        { transform: 'none', transformOrigin: '0 0' },
      ], { duration: 620, easing: springEase });
    } else {
      b.animate([{ opacity: 0, transform: 'translateY(16px) scale(.86)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: springEase });
      if (side === 'them') {
        words.forEach((sp, i) => sp.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, delay: 90 + i * 45, fill: 'backwards' }));
      }
    }
    return b;
  },

  line(ctx, text, cls = '') {
    const s = ctx.s;
    const n = el('p', `se-line mono ${cls}`.trim());
    n.textContent = text;
    this.flip(ctx, () => s.log.appendChild(n));
    n.animate([{ opacity: 0, transform: 'translateX(-8px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: OUT });
    return n;
  },

  note(ctx, text) {
    const s = ctx.s;
    const n = el('p', 'se-note');
    n.textContent = text;
    this.flip(ctx, () => s.log.appendChild(n));
    n.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 520, easing: springEase });
    return n;
  },

  clearActs(ctx, keep) {
    const s = ctx.s;
    const rest = [...s.acts.children].filter((n) => n !== keep);
    this.ghost(ctx, rest);
    keep?.remove();
  },

  // replace the actions under the log: a caption and buttons
  showActs(ctx, cap, items) {
    const s = ctx.s;
    const nodes = [];
    if (cap) {
      // cream text for contrast; the prompt mark keeps the orange
      const c = el('p', 'se-cap mono');
      const gt = el('span', 'se-cap__gt'); gt.textContent = '>';
      c.append(gt, cap.replace(/^>/, ''));
      nodes.push(c);
    }
    const btns = [];
    for (const it of items) {
      if (it.row) {
        const row = el('div', 'se-row');
        it.row.forEach((r) => { const b = this.mkBtn(ctx, r); row.appendChild(b); btns.push(b); });
        nodes.push(row);
      } else {
        const b = this.mkBtn(ctx, it);
        nodes.push(b); btns.push(b);
      }
    }
    this.flip(ctx, () => {
      this.ghost(ctx, [...s.acts.children]);
      s.acts.append(...nodes);
    });
    nodes.forEach((n, i) => n.animate(
      [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }],
      { duration: 520, delay: 60 + i * 70, easing: springEase, fill: 'backwards' },
    ));
    if (s.kb && btns[0]) setTimeout(() => btns[0].isConnected && btns[0].focus({ preventScroll: true }), 80);
  },

  mkBtn(ctx, it) {
    const b = el('button', `${it.cls} interactive`);
    b.type = 'button';
    if (it.small) {
      const sm = el('small'); sm.textContent = it.small;
      b.append(sm, document.createTextNode(it.label));
    } else b.textContent = it.label;
    b.addEventListener('click', (e) => { ctx.s.kb = e.detail === 0; it.on(b); });
    return b;
  },

  // ------------------------------------------------------------------------------------------
  pickUp(ctx) {
    const s = ctx.s, T = s.toy;
    if (T.phase !== 'idle' && T.phase !== 'ended') return;
    s.text.done();
    T.token++;
    T.held = true;
    T.vy -= LIFT_KICK * s.G.wr;   // a little upward flick on top of the spring
    if (T.phase === 'idle') {
      // the ringing words lift away (the phone never rings again after the first pick-up)
      s.brr.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-14px)' }], { duration: 280, easing: OUT, fill: 'forwards' });
    }
    T.phase = 'choose';
    this.syncButtons(ctx);
    sound.play('sell-pickup');
    this.hideBell(ctx);
    this.clearLog(ctx);
    this.setStatus(ctx, '> dial tone');
    this.showActs(ctx, '> who are we calling?', CALLS.map((c, i) => ({
      cls: 'st-chip se-chip',
      small: T.booked[i] ? `booked · ${T.booked[i]}` : c.pick[0],
      label: c.pick[1],
      on: () => this.dial(ctx, i),
    })));
    this.park(ctx);
  },

  async dial(ctx, i, redial = false) {
    const s = ctx.s, T = s.toy;
    if (T.phase !== 'choose' && !redial) return;
    T.token++;
    T.call = i;
    T.phase = 'dialling';
    this.syncButtons(ctx);
    const call = CALLS[i];
    this.clearActs(ctx);
    this.park(ctx);
    try {
      if (!redial) {
        this.setStatus(ctx, `> dialling ${call.dial}…`);
        T.dialT0 = performance.now() / 1000; T.digit = -1;
        await this.wait(ctx, DIAL_LEN * 1000 + 150);
      } else {
        this.setStatus(ctx, `> redialling ${call.dial}…`);
        await this.wait(ctx, 500);
      }
      this.setStatus(ctx, '> ringing…');
      sound.play('sell-ringback');
      await this.wait(ctx, redial ? 700 : 1050);
      this.setStatus(ctx, '> connected', true);
      this.say(ctx, 'them', call.says);
      await this.wait(ctx, 650);
      T.phase = 'reply';
      this.showActs(ctx, '> you say…', call.replies.map(([kind, text]) => ({
        cls: 'st-chip se-chip se-chip--reply', label: text, on: (b) => this.reply(ctx, kind, text, b),
      })));
    } catch { /* cancelled */ }
  },

  async reply(ctx, kind, text, chip) {
    const s = ctx.s, T = s.toy;
    if (T.phase !== 'reply') return;
    T.token++;
    T.phase = 'talking';
    const call = CALLS[T.call];
    this.say(ctx, 'you', text, chip);
    this.park(ctx);
    try {
      if (kind === 'ask') {
        for (const [side, line] of call.yes) {
          await this.wait(ctx, side === 'them' ? 1150 : 1350);
          this.say(ctx, side, line);
        }
        await this.wait(ctx, 650);
        T.booked[T.call] = call.booked;
        this.showBell(ctx);
        this.line(ctx, `> meeting booked: ${call.booked}`, 'se-line--booked');
        await this.wait(ctx, 900);
        this.hangUp(ctx, '> call ended');
        await this.wait(ctx, 380);
        this.note(ctx, COACH.ask);
        this.end(ctx, [{ cls: 'st-again', label: '↺ again', on: () => this.pickUp(ctx) }]);
      } else {
        await this.wait(ctx, 1100);
        this.say(ctx, 'them', call.no[kind]);
        await this.wait(ctx, 1000);
        sound.play('sell-hangup');
        this.stopClock(ctx, '> they hung up');
        this.line(ctx, '> *click*', 'se-line--click');
        await this.wait(ctx, 550);
        this.hangUp(ctx);
        await this.wait(ctx, 300);
        this.note(ctx, COACH[kind]);
        this.end(ctx, [{ row: [
          { cls: 'st-again', label: '↺ try that again', on: () => this.retry(ctx) },
          { cls: 'st-again', label: 'call someone else', on: () => this.pickUp(ctx) },
        ] }]);
      }
    } catch { /* cancelled */ }
  },

  hangUp(ctx, pre) {
    const s = ctx.s, T = s.toy;
    if (pre) this.stopClock(ctx, pre);
    T.held = false;
    T.hover = false;   // seat it properly; the next pointerenter lifts it a touch again
    setTimeout(() => { if (!T.held) sound.play('sell-cradle'); }, 260);
  },

  end(ctx, items) {
    const T = ctx.s.toy;
    T.phase = 'ended';
    this.syncButtons(ctx);
    this.showActs(ctx, '', items);
  },

  retry(ctx) {
    const s = ctx.s, T = s.toy;
    if (T.phase !== 'ended') return;
    T.token++;
    T.held = true;
    T.phase = 'dialling';
    this.syncButtons(ctx);
    sound.play('sell-pickup');
    this.clearLog(ctx);
    this.dial(ctx, T.call, true);
  },

  showBell(ctx) {
    const s = ctx.s, T = s.toy;
    T.bellOn = true;
    const w = s.bell.wrap;
    w.getAnimations().forEach((a) => a.cancel());
    w.style.opacity = '1';
    w.style.transform = 'none';
    w.animate([
      { transform: 'translateY(-120%) scale(.9, 1.1)', opacity: 0, offset: 0 },
      { transform: 'translateY(0) scale(1.08, .9)', opacity: 1, offset: 0.42 },
      { transform: 'translateY(-12%) scale(.98, 1.03)', offset: 0.62 },
      { transform: 'translateY(0) scale(1.02, .98)', offset: 0.82 },
      { transform: 'none', opacity: 1, offset: 1 },
    ], { duration: 620, easing: 'linear' });
    s.bellContact.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 220, fill: 'backwards' });
    s.bellContact.style.opacity = '1';
    setTimeout(() => {
      if (!T.bellOn) return;
      sound.play('sell-ding');
      s.bell.img.animate([{ transform: 'none' }, { transform: 'scale(1.04, .93)', offset: 0.18 }, { transform: 'scale(.99, 1.02)', offset: 0.5 }, { transform: 'none' }], { duration: 360, easing: 'ease-out' });
      s.dings.forEach((pth, i) => pth.animate(
        [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1)', offset: 0.3 }, { opacity: 0, transform: 'scale(1.25)' }],
        { duration: 900, delay: i * 90, easing: OUT },
      ));
    }, 560);
  },

  hideBell(ctx) {
    const s = ctx.s, T = s.toy;
    if (!T.bellOn) return;
    T.bellOn = false;
    s.bell.wrap.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(12%) scale(.4, .2)', opacity: 0 }], { duration: 300, easing: 'cubic-bezier(.5, 0, .9, .4)' });
    s.bell.wrap.style.opacity = '0';
    s.bellContact.style.opacity = '0';
  },
};
