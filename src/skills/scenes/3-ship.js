// Station 03: shipping with a team (global 0.332–0.485).
// Owner: ship station agent. Only edit this file and 3-ship.css.
// Contract: src/skills/scenes/README.md
//
// The toy, "ship it". On a low oak plank: a pile of brief cards leaning on the wall (Saransh's
// words: what to make, exactly what to research) and a phone standing in an oak dock, running
// a tiny Gud For Us label scanner. "ship →" stamps the top brief, flies it into the phone,
// the version ticks up and the app updates to that release. The releases are the real App
// Store history (0.0.9 → 0.0.25) and the screen gets visibly better each time; at 0.0.25 the
// blueberry mascot pops onto it, and then the phone hands the six stamped briefs back onto
// the pile (the paper trail). "↺ again" lifts the ink off them and goes back to 0.0.9. The
// team writes the code: the cards say so ("→ the team"), and nothing here says he does.
//
// Sound cues (silent until /audio/manifest.json lists them):
//   ship-stamp  a rubber stamp thunking onto a paper card: the brief is approved
//   ship-chime  a soft, bright two-note phone chime: the new version has installed
//   ship-pop    a round, bubbly pop with a little wobble: the blueberry mascot lands on the screen
//   ship-file   a quick riffle of six stiff cards landing on a stack, ending in a soft pat:
//               the stamped briefs come back onto the pile after the last release
//
// Local beats (p):
//   0.02–0.085 plank springs up · 0.05–0.11 dock drops on · 0.075–0.15 phone drops into the dock
//   0.095–0.19 briefs drop onto the pile, back to front · 0.14–0.19 what's new · 0.16–0.20 controls
//   0.20–0.80  hold: the toy is live
//   0.80–0.86  note + controls lift away · 0.82–0.95 briefs fall
//   0.85–0.96  phone + dock fall as one object (same curve, same distance, same pivot)
//   0.87–0.98  plank sinks: the next station starts on a clean wall
//
// Toy state (shipped count, card and phone transforms) changes only on input and lives in
// ctx.s; update(p) only moves the outer wrappers, so scrolling never touches the toy.
import './3-ship.css';
import { createText } from '../station.js';
import { sound } from '../../core/sound.js';

// ---------- measured art
const BENCH = { aspect: 1536 / 189, stand: 0.22 };   // stand line = middle of the plank's top face
// i-skills/smartphone: the black glass (px of the 700 × 1401 image), corner radius 112 px
const GLASS = { x: 16 / 700, y: 15 / 1401, w: 668 / 700, h: 1372 / 1401, r: 112 / 700 };
const BEZEL = 0.022;   // black border inside the glass, share of the phone's width
const SCREEN_EM = 24;  // the app is laid out 24em wide

// ---------- the real release history (App Store)
// via: the builds the version counter ticks through on the way. Only versions that are in
// the App Store history (0.0.11–0.0.13 in feb, 0.0.16–0.0.17 in apr), never ones in between.
const RELEASES = [
  { v: 9, via: [9], when: '4 feb', note: 'first build. scan a label, get a score.' },
  { v: 13, via: [11, 12, 13], when: 'feb', note: 'bug fixes, then 5 free scans and promo codes.' },
  { v: 17, via: [16, 17], when: 'apr', note: 'ui updates. google login fixed.' },
  { v: 18, via: [18], when: 'apr', note: 'app tracking transparency. it asks first.' },
  { v: 20, via: [20], when: 'may', note: 'a new homepage.' },
  { v: 24, via: [24], when: 'jul', note: 'password reset.' },
  { v: 25, via: [25], when: 'nov', note: 'a fresh look, a blueberry mascot, cleaner screens, sharing.' },
];
// brief i is what he asked for; shipping it gives RELEASES[i + 1]
const BRIEFS = [
  { make: 'let people try it before they pay.', research: 'how many free scans until they trust it?' },
  { make: 'calmer screens. fix google login.', research: 'where exactly people quit at login.' },
  { make: 'ask before we track anyone.', research: "apple's tracking rules, line by line." },
  { make: 'a homepage that explains itself.', research: 'what do people scan first?' },
  { make: 'forgot password? let them back in.', research: 'how the apps they trust do resets.' },
  { make: 'give it a face. make it worth sharing.', research: 'what makes a result worth a screenshot?' },
];
const TILT = [-1.4, 2.2, -2.8, 1.5, -0.7, 3.1];   // each card's own lean on the pile (deg)
const SLOT = { x: -0.32, y: -0.3 };                // deeper cards peek out up and to the left (card units)

// ---------- the app, one screen per release (all sizes in em)
const SB = '<div class="sp-sb"><b>9:41</b><i class="sp-isl"></i><span class="sp-bat"><i></i></span></div>';
const CAM = '<i class="sp-c sp-c--tl"></i><i class="sp-c sp-c--tr"></i><i class="sp-c sp-c--bl"></i><i class="sp-c sp-c--br"></i>';
const V2BODY = `
  <div class="s2-cam" data-pop>${CAM}<span class="s2-line"></span><small>point at a label</small></div>
  <div class="s2-card" data-pop><span class="s2-ring"><b>64</b></span><span class="s2-info"><b>oat bar</b><small>okay · 3 things to know</small></span></div>
  <div class="s2-chips" data-pop><span class="is-hi">high sugar</span><span class="is-hi">palm oil</span><span class="is-ok">good fibre</span></div>
  <div class="s2-btn" data-pop><span>scan a label</span></div>`;
const HOME = `
  <div class="s4-hello" data-pop><small>good morning</small><b>what are we<br>scanning today?</b></div>
  <div class="s4-tiles" data-pop><span class="s4-food"><i></i><b>food</b><small>snacks, drinks</small></span><span class="s4-skin"><i></i><b>skincare</b><small>creams, soaps</small></span></div>
  <div class="s4-scan" data-pop><span>scan</span></div>
  <div class="s4-recent" data-pop><small>recent</small><p><b>oat bar</b><i class="is-mid">64</i></p><p><b>hand cream</b><i class="is-ok">81</i></p></div>`;
const TABS = (cls) => `<nav class="${cls}" data-pop><span class="is-on"><i></i>home</span><span><i></i>history</span><span><i></i>you</span></nav>`;

const screens = (logo) => [
  // 0.0.9 · first build: it works, and that's all it does
  `<div class="sp sp--0">${SB}
    <div class="s0-head" data-pop><b>GudForUs</b><u>Login</u></div>
    <div class="s0-cam" data-pop><span>[ point camera at label ]</span></div>
    <div class="s0-res" data-pop><b>Score: 64/100</b><span>Product: Oat bar</span><small>Ingredients: oats, sugar, glucose syrup, palm oil, salt, emulsifier (E471), flavouring.</small></div>
    <div class="s0-btn" data-pop><span>SCAN</span></div>
    <div class="sp-ver"><span>v0.0.9</span></div></div>`,
  // 0.0.13 · free scans + promo codes
  `<div class="sp sp--0 sp--1">${SB}
    <div class="s0-head" data-pop><b>GudForUs</b><u>Login</u></div>
    <div class="s1-free" data-pop><b>5 free scans left</b><u>got a promo code?</u></div>
    <div class="s0-cam s1-cam" data-pop>${CAM}<span>point camera at label</span></div>
    <div class="s0-res s1-res" data-pop><b>64/100 · OK</b><span>Oat bar</span><small>oats, sugar, glucose syrup, palm oil, salt, E471.</small></div>
    <div class="s0-btn s1-btn" data-pop><span>SCAN</span></div>
    <div class="sp-ver"><span>v0.0.13</span></div></div>`,
  // 0.0.17 · ui updates, google login fixed
  `<div class="sp sp--2">${SB}
    <div class="s2-head" data-pop><b>gud for us</b><span class="s2-av"></span></div>
    ${V2BODY}
    <div class="s2-free" data-pop><span>4 free scans left</span></div>
    <div class="s2-toast" data-mini><span><i>✓</i> signed in with google</span></div>
    <div class="sp-ver"><span>v0.0.17</span></div></div>`,
  // 0.0.18 · app tracking transparency
  `<div class="sp sp--2 sp--3">${SB}
    <div class="s2-head" data-pop><b>gud for us</b><span class="s3-priv" data-mini>tracking off</span><span class="s2-av"></span></div>
    ${V2BODY}
    <div class="s2-free" data-pop><span>4 free scans left</span></div>
    <div class="s3-att" data-mini><div class="s3-alert"><b>Allow “gud for us” to track your activity across other apps?</b><small>you can change this in settings.</small><span class="s3-no"><i></i>Ask App Not to Track</span><span>Allow</span></div></div>
    <div class="sp-ver"><span>v0.0.18</span></div></div>`,
  // 0.0.20 · a new homepage
  `<div class="sp sp--4">${SB}
    <div class="s2-head" data-pop><b>gud for us</b><span class="s2-av"></span></div>
    ${HOME}
    <div class="sp-ver"><span>v0.0.20</span></div></div>`,
  // 0.0.24 · password reset
  `<div class="sp sp--4 sp--5">${SB}
    <div class="s2-head" data-pop><b>gud for us</b><span class="s2-av"></span></div>
    ${HOME}
    ${TABS('s5-tabs')}
    <div class="sp-ver"><span>v0.0.24</span></div>
    <div class="s5-over" data-mini><i class="s5-dim"></i><div class="s5-sheet"><i class="s5-grab"></i><b>forgot your password?</b><span class="s5-msg"><span class="s5-a">we'll email you a reset link.</span><span class="s5-b">✓ sent. check your inbox.</span></span><span class="s5-btn"><span class="s5-a">send reset link</span><span class="s5-b">done</span></span></div></div></div>`,
  // 0.0.25 · fresh look, blueberry mascot, cleaner screens, sharing
  `<div class="sp sp--6">${SB}
    <div class="s6-head" data-pop><img src="${logo}" alt=""><b>gud for us</b></div>
    <div class="s6-hero" data-pop><b>hi. let's read<br>some <em>labels.</em></b></div>
    <div class="s6-card" data-pop><small>last scan</small><b class="s6-name">oat bar</b><div class="s6-score"><b>64</b><span>okay</span></div><p>a bit sweet. fine as a treat.</p><span class="s6-share">share ↗</span></div>
    <div class="s6-scan" data-pop><i></i><span>scan a label</span></div>
    ${TABS('s6-tabs')}</div>`,
];

// Drop onto a surface: accelerating fall, a small hop, settle. Returns [dy (≤ 0), squash].
function drop(t, D, hop) {
  if (t <= 0) return [-D, 0];
  if (t < 0.45) { const f = t / 0.45; return [-D * (1 - f * f), 0]; }
  const tau = (t - 0.45) / 0.55;
  const y = -hop * Math.exp(-3 * tau) * Math.abs(Math.sin(2 * Math.PI * tau)) * (1 - tau);
  const sq = 0.08 * Math.exp(-5 * tau) * Math.sin(14 * tau) * (1 - tau);
  return [y, sq];
}

export default {
  id: 'ship',
  crumb: '## shipping with a team',

  mount(ctx) {
    const { el } = ctx.utils;
    const r = ctx.root;
    const s = (ctx.s = { p: 0, n: 0, busy: false, filing: false, cache: new Map(), mini: null, tl: null });
    const src = (id) => ctx.asset(id).src;
    const img = (cls, id) => { const i = el('img', cls); i.src = src(id); i.alt = ''; i.decoding = 'async'; i.draggable = false; return i; };

    s.text = createText(ctx, {
      n: '03', kicker: 'shipping with a team',
      title: 'I write the brief.<br>The team <em>ships.</em>',
      aside: 'exactly what to make. exactly what to research.',
      proof: 'gud for us ·\u00a0idea → app store in about two months',
      hint: 'hit ship', side: 'left',
    });

    // ---- the plank (with the contact shadows that live on it)
    s.plank = el('div', 'sh-plank');
    s.plank.append(el('i', 'sh-plank__floor'), el('i', 'sh-plank__wall'), img('sh-plank__img', 'd-machine/bench'));
    s.stackShadow = el('i', 'sh-contact sh-contact--stack');
    s.dockShadow = el('i', 'sh-contact sh-contact--dock');
    s.plank.append(s.stackShadow, s.dockShadow);

    // ---- the dock: back half behind the phone, front half in front (the phone stands in its slot)
    const bench = `url(${src('d-machine/bench')})`;
    s.dockBack = el('div', 'sh-dock sh-dock--back');
    s.dockFront = el('div', 'sh-dock sh-dock--front');
    s.dockBack.style.backgroundImage = bench;
    s.dockFront.style.backgroundImage = bench;

    // ---- the phone: wrap (scroll) > body (toy: gulp, buzz) > cut-out + screen + mascot
    s.phone = el('div', 'sh-phone');
    s.body = el('div', 'sh-phone__body');
    const cut = ctx.prop('i-skills/smartphone', { shadow: 'wall', shadowOpts: { dx: 1.5, dy: -0.55, blur: 16, opacity: 0.3 } });
    Object.assign(cut.wrap.style, { left: '0', top: '0', width: '100%', height: '100%' });
    s.body.appendChild(cut.wrap);
    s.screen = el('div', 'sh-screen');
    s.screen.setAttribute('aria-hidden', 'true');
    s.screen.innerHTML = screens(src('logos/gud')).join('')
      + `<div class="sh-inst"><div class="sh-inst__icon"><img src="${src('logos/gud')}" alt=""><i class="sh-inst__pie"></i></div><span class="sh-inst__t">updating…</span></div>`
      + '<i class="sh-glass"></i>';
    s.uis = [...s.screen.querySelectorAll('.sp')];
    s.inst = s.screen.querySelector('.sh-inst');
    s.instIcon = s.screen.querySelector('.sh-inst__icon');
    s.pie = s.screen.querySelector('.sh-inst__pie');
    s.berry = el('div', 'sh-berry');
    s.berry.setAttribute('aria-hidden', 'true');
    s.berryIn = img('sh-berry__img', 'd-machine/blueberry');
    s.berry.appendChild(s.berryIn);
    s.body.append(s.screen, s.berry);
    s.phone.appendChild(s.body);
    s.ph = { gulp: 0, buzz: 0 };

    // ---- the pile of briefs
    s.stack = el('div', 'sh-stack');
    s.stack.setAttribute('aria-hidden', 'true');
    s.cards = BRIEFS.map((b, i) => {
      const R = RELEASES[i + 1];
      const wrap = el('div', 'sh-cardwrap');
      const card = el('div', 'sh-card', `
        <p class="sh-card__h"><span>brief ${String(i + 2).padStart(2, '0')}</span><span>→ the team</span></p>
        <p class="sh-card__l">make</p><p class="sh-card__m"></p>
        <p class="sh-card__l">research</p><p class="sh-card__r"></p>
        <div class="sh-stamp"><b>shipped</b><span>v0.0.${R.v} · ${R.when}</span></div>`);
      card.querySelector('.sh-card__m').textContent = b.make;
      card.querySelector('.sh-card__r').textContent = b.research;
      wrap.appendChild(card);
      return { wrap, el: card, stamp: card.querySelector('.sh-stamp'), i, tilt: TILT[i], d: i, lift: 0, f: 0, jig: 0, o: 1 };
    });
    // the next brief to ship sits at the front: append back to front
    for (let i = s.cards.length - 1; i >= 0; i--) s.stack.appendChild(s.cards[i].wrap);
    s.cards.forEach((c) => ctx.gsap.set(c.stamp, { opacity: 0, rotation: -8 }));
    ctx.gsap.set(s.berry, { opacity: 0, scale: 0 });

    // ---- what's new (on the wall). Real text, read by screen readers: it's where the
    // current release (and the starting 0.0.9) is described; the phone screen is decoration
    s.note = el('div', 'sh-note');
    s.note.innerHTML = `
      <p class="sh-note__k"><span class="sh-note__hash" aria-hidden="true">##</span> what's new <span class="sh-vh">in Gud For Us</span> <em></em></p>
      <p class="sh-note__v">v0.0.<span class="sh-note__n"></span></p>
      <p class="sh-note__t"></p>`;
    s.noteWhen = s.note.querySelector('em');
    s.noteN = s.note.querySelector('.sh-note__n');
    s.noteT = s.note.querySelector('.sh-note__t');

    // ---- controls
    s.ctrl = el('div', 'sh-ctrl');
    s.shipBtn = el('button', 'st-btn st-btn--go interactive sh-ship', 'ship <span aria-hidden="true">→</span>');
    s.shipBtn.type = 'button';
    s.againBtn = el('button', 'st-again interactive sh-again', '↺ again');
    s.againBtn.type = 'button';
    s.againBtn.setAttribute('aria-label', 'start again from version 0.0.9');
    s.againBtn.hidden = true;
    s.count = el('span', 'sh-count');
    s.sr = el('p', 'sh-sr');
    s.sr.setAttribute('aria-live', 'polite');
    s.ctrl.append(s.shipBtn, s.againBtn, s.count, s.sr);
    s.shipBtn.addEventListener('click', () => ship(ctx));
    s.againBtn.addEventListener('click', () => again(ctx));

    r.append(s.plank, s.dockBack, s.phone, s.dockFront, s.note, s.stack, s.ctrl);

    // starting state: 0.0.9 on the phone, six briefs on the pile
    showScreen(ctx, 0, false);
    setNote(ctx, 0, false);
    setVersion(ctx, RELEASES[0].v, false);
    syncCtrl(ctx);

    const relayout = () => { layout(ctx); s.cache.clear(); this.update(s.p, ctx); };
    relayout();
    addEventListener('film:resize', relayout);
    // the layout measures words (briefs, the note, the station text): again once the fonts are in
    document.fonts?.ready.then(relayout);
    document.fonts?.addEventListener?.('loadingdone', relayout);
  },

  update(p, ctx) {
    const s = ctx.s;
    s.p = p;
    s.text.update(p);
    const G = s.G;
    if (!G) return;
    const { seg, spring, clamp } = ctx.utils;
    const set = (n, k, v) => {           // write a style only when it changed
      let c = s.cache.get(n);
      if (!c) s.cache.set(n, (c = {}));
      if (c[k] !== v) { c[k] = v; n.style[k] = v; }
    };
    const px = (v) => `${v.toFixed(1)}px`;
    const fall = (a, b) => { const t = seg(p, a, b); return t * t; };   // exit: accelerating

    // plank: springs up from below, sinks at the end
    const pIn = seg(p, 0.02, 0.085);
    const plY = (1 - spring(pIn)) * G.plank.rise + fall(0.87, 0.98) * G.plank.out;
    set(s.plank, 'transform', `translate3d(0, ${px(plY)}, 0)`);
    set(s.plank, 'opacity', pIn > 0 && p < 0.98 ? '1' : '0');

    // dock + phone arrive one at a time (the dock drops onto the plank, the phone into its
    // slot) and leave as ONE object: one fall, one distance, one tip about the dock's foot,
    // so the phone never slides through the wood
    const gOut = fall(0.85, 0.96);
    const gY = gOut * G.phone.out;
    const gRot = `rotate(${(gOut * 5).toFixed(2)}deg)`;
    const gVis = p < 0.96;

    const dIn = seg(p, 0.05, 0.11);
    const [ddy, dsq] = drop(dIn, G.dock.drop, G.dock.hop);
    const dT = `translate3d(0, ${px(ddy + gY)}, 0) ${gRot} scale(${(1 + dsq * 0.5).toFixed(4)}, ${(1 - dsq).toFixed(4)})`;
    const dVis = dIn > 0 && gVis ? '1' : '0';
    set(s.dockBack, 'transform', dT); set(s.dockFront, 'transform', dT);
    set(s.dockBack, 'opacity', dVis); set(s.dockFront, 'opacity', dVis);
    set(s.dockShadow, 'opacity', (clamp(1 + ddy / G.dock.drop) ** 3 * (1 - seg(p, 0.85, 0.88))).toFixed(3));

    // the phone's own origin is its bottom centre (its landing squash); the tip pivots
    // `pivot` px lower, at the dock's foot, exactly where the dock halves pivot
    const phIn = seg(p, 0.075, 0.15);
    const [pdy, psq] = drop(phIn, G.phone.drop, G.phone.hop);
    const pv = G.phone.pivot;
    set(s.phone, 'transform', `translate3d(0, ${px(pdy + gY)}, 0) translate(0, ${px(pv)}) ${gRot} translate(0, ${px(-pv)}) scale(${(1 + psq * 0.6).toFixed(4)}, ${(1 - psq).toFixed(4)})`);
    set(s.phone, 'opacity', phIn > 0 && gVis ? (G.mobile ? clamp(phIn / 0.3).toFixed(3) : '1') : '0');

    // briefs: back to front onto the pile; front first off the stage
    const N = s.cards.length;
    let landed = 0;
    s.cards.forEach((c, i) => {
      const e = N - 1 - i;                               // entry order: deepest first
      const t = seg(p, 0.095 + e * 0.012, 0.13 + e * 0.012);
      const [cy, csq] = drop(t, G.card.drop, G.card.hop);
      const o = fall(0.82 + i * 0.011, 0.9 + i * 0.011);
      if (t >= 1) landed++;
      const side = i % 2 ? 1 : -1;
      set(c.wrap, 'transform', `translate3d(${px(o * side * G.card.w * 0.25)}, ${px(cy + o * G.card.out)}, 0) rotate(${(o * side * 14).toFixed(2)}deg) scale(${(1 + csq * 0.4).toFixed(4)}, ${(1 - csq).toFixed(4)})`);
      set(c.wrap, 'opacity', t > 0 && o < 1 ? '1' : '0');
    });
    set(s.stackShadow, 'opacity', ((landed / N) * (1 - fall(0.82, 0.9))).toFixed(3));

    // what's new + controls: rise in with a spring, lift away like the text block
    const nIn = seg(p, 0.14, 0.19);
    const nOut = seg(p, 0.8, 0.855);
    set(s.note, 'opacity', (clamp(nIn * 1.4) * (1 - nOut)).toFixed(3));
    set(s.note, 'transform', `translate3d(0, ${px(((1 - spring(nIn)) * 1.6 - nOut * 2) * G.k)}, 0)`);
    const cIn = seg(p, 0.16, 0.2);
    const cOut = seg(p, 0.8, 0.85);
    set(s.ctrl, 'opacity', (clamp(cIn * 1.4) * (1 - cOut)).toFixed(3));
    set(s.ctrl, 'transform', `translate3d(0, ${px(((1 - spring(cIn)) * 1.6 - cOut * 2) * G.k)}, 0)`);
  },

  tick(t, ctx) {
    // the mascot breathes a little once it's on the screen
    const s = ctx.s;
    if (!s.berryOn) return;
    s.berryIn.style.transform = `translate3d(0, ${(Math.sin(t * 2.1) * 0.06).toFixed(3)}em, 0) rotate(${(Math.sin(t * 1.3) * 2.2).toFixed(2)}deg)`;
  },
};

// ---------------------------------------------------------------------------------------------
// Layout: px from the viewport only (mount, film:resize). update() never reads layout.
// ---------------------------------------------------------------------------------------------
// Desktop: the toy takes the right half at 1u. Phone: the toy is sized by the width, then fitted
// under the station's own text (the film lays out against the tall viewport, ~750 px on a real
// iPhone, so short phones are the normal case): the note's top and the phone's top must clear the
// text lines above them. First the plank comes forward onto the sand, then the toy shrinks a
// little; if that isn't enough, the release line folds away (the version and its month stay; the
// sentence is still in the DOM for screen readers). The controls stand on the sand on a phone.
function layout(ctx) {
  const s = ctx.s;
  const vw = innerWidth, vh = ctx.viewH ? ctx.viewH() : innerHeight;
  const mobile = ctx.isMobile();
  const u = Math.min(vw / 100, vh * 0.016);
  const V = { vw, vh, u, mobile, H: 0.78 * vh };
  if (!mobile) { s.note.classList.remove('is-short', 'is-tiny'); place(ctx, V, u); return; }

  const k0 = (vw - 32) / 46;
  const lines = textLines(ctx);
  const below = (minX) => Math.max(0, ...lines.filter((l) => l.r > minX).map((l) => l.b)) + 14;
  const fits = (g) => g.noteTop >= below(g.noteX - 1) && g.phoneTop >= below(g.phoneX - 6);
  // the plank may come forward onto the sand (up to about half its height, until its back edge
  // meets the wall line) while the controls stay clear of the ball resting at the bottom
  const ph = (vw - 32) / BENCH.aspect;
  const dMax = Math.max(0, Math.min(0.55 * ph, vh - 52 - (V.H + 0.41 * ph + 10 + 44)));
  // then the toy shrinks a little (never below 0.86: the briefs' small print has px minimums and
  // would start to wrap badly); then the release line folds; on the very shortest screens the
  // '## what's new' line folds too and only the version stays. If even that can't clear the text,
  // the last (smallest) try stays
  const steps = [[1, 0], [1, 0.5], [1, 1], [0.95, 1], [0.9, 1], [0.86, 1]];
  // On phones the phone drops in from just under the text (and fades in over the first part
  // of its fall) instead of from above the screen, so it never passes under the nav or the text.
  const shortDrop = (g) => {
    const P = s.G.phone, k = s.G.k;
    P.drop = Math.max(1.5 * k, g.phoneTop - (below(g.phoneX - 6) - 14) - 0.4 * k);
  };
  let g = null;
  for (const fold of [0, 1, 2]) {
    s.note.classList.toggle('is-short', fold > 0);
    s.note.classList.toggle('is-tiny', fold > 1);
    for (const [f, d] of steps) if (fits(g = place(ctx, V, k0 * f, d * dMax))) { shortDrop(g); return; }
  }
  if (g) shortDrop(g);
}

// The station's text lines as laid out in the hold (each line box, without the enter/exit
// transform the text block is wearing right now), in the scene's px.
function textLines(ctx) {
  const box = ctx.s.text.box;
  const top0 = ctx.root.getBoundingClientRect().top;
  const bt = box.getBoundingClientRect().top;
  const out = [];
  for (const p of box.children) {
    if (!p.textContent.trim()) continue;
    const dy = p.getBoundingClientRect().top - (bt + p.offsetTop);
    const rg = document.createRange();
    rg.selectNodeContents(p);
    for (const r of rg.getClientRects()) if (r.width > 0) out.push({ r: r.right, b: r.bottom - dy - top0 });
  }
  return out;
}

function place(ctx, V, k, fwd = 0) {
  const s = ctx.s;
  const { vw, vh, u, mobile, H } = V;   // H: the horizon
  const fl = (vw - 100 * u) / 2;
  const PA = ctx.asset('i-skills/smartphone').aspect || 0.4996;
  const r = ctx.root;

  // k: the toy's unit (desktop: 1u; phone: the toy area is 46k wide at full size); X(n): n k from
  // the toy's left. On a phone the plank always spans the gutters and the phone keeps to the right,
  // so a smaller k only means a smaller phone and smaller briefs
  const X = mobile ? (n) => 16 + n * k : (n) => fl + (51 + n) * u;
  const plank = mobile ? { x: 16, w: vw - 32 } : { x: X(0), w: 46 * k };
  plank.h = plank.w / BENCH.aspect;
  plank.bottom = H + 0.41 * plank.h + fwd;              // front edge on the floor, back edge on the wall
  plank.top = plank.bottom - plank.h;
  const stand = plank.top + BENCH.stand * plank.h;

  const phoneW = (mobile ? 18 : 18.5) * k;
  const phoneH = phoneW / PA;
  const phoneCx = mobile ? vw - 16 - 0.4 * k - (phoneW + 2.6 * k) / 2 : X(31);
  const dock = { w: phoneW + (mobile ? 2.6 : 3.4) * k, h: 4 * k };
  dock.x = phoneCx - dock.w / 2;
  dock.bottom = stand + 0.12 * k;
  dock.top = dock.bottom - dock.h;
  const slot = dock.top + 0.22 * dock.h;
  const phone = { w: phoneW, h: phoneH, x: phoneCx - phoneW / 2, bottom: slot + 1.9 * k };
  phone.top = phone.bottom - phoneH;

  const cardW = mobile ? 20.5 * k : 16.6 * k;
  const ck = cardW / 16.6;                              // card unit: text inside cards scales with it
  r.style.setProperty('--k', `${k.toFixed(3)}px`);
  r.style.setProperty('--ck', `${ck.toFixed(3)}px`);
  // phone: the deepest card (5 slots up-left) lines up with the station text at 20 px,
  // clear of the 16 px gutter
  const TEXT_X = 20;
  const deep = SLOT.x * 5 * ck;                        // < 0: how far the deepest card sits left
  const card = { w: cardW, x: mobile ? TEXT_X - deep : X(2.2) };
  // The stamp has its own zone, bare paper under the research note. The card is as tall as its
  // words need (the small print has px minimums, so at some widths it wraps lower), plus the
  // stamp, the stamp's tilt and a margin; never shorter than the drawn proportion
  s.stack.style.width = `${card.w.toFixed(1)}px`;
  let stampH = 0, stampW = 0;
  for (const c of s.cards) {
    stampH = Math.max(stampH, c.stamp.offsetHeight);
    stampW = Math.max(stampW, c.stamp.offsetWidth);
  }
  // the lowest word that reaches into the stamp's column (a short last line can sit beside it);
  // measured on the card without its tilt
  const zone = card.w - 1.1 * ck - stampW - 0.4 * ck;
  let words = 0;
  for (const c of s.cards) {
    const was = [c.el.style.transform, c.wrap.style.transform];
    c.el.style.transform = 'none'; c.wrap.style.transform = 'none';
    const cb = c.el.getBoundingClientRect();
    for (const p of c.el.querySelectorAll('p')) {
      const rg = document.createRange();
      rg.selectNodeContents(p);
      for (const lr of rg.getClientRects()) if (lr.width > 0 && lr.right - cb.left > zone) words = Math.max(words, lr.bottom - cb.top);
    }
    [c.el.style.transform, c.wrap.style.transform] = was;
  }
  card.h = Math.max((mobile ? 14.5 : 16) * ck, words + 0.07 * stampW + 0.45 * ck + stampH + 0.85 * ck);
  card.bottom = stand + 0.05 * k;
  card.top = card.bottom - card.h;
  const peek = card.top + SLOT.y * 5 * ck;              // the deepest card's top edge

  // controls: desktop, on the wall above the briefs; phone, on the sand in front of the plank,
  // under the briefs, where the other stations keep theirs (and a thumb can reach)
  const ctrl = { x: mobile ? TEXT_X : card.x + deep, h: 44 };
  ctrl.top = mobile ? plank.bottom + 10 : peek - 2.6 * k - ctrl.h;
  ctrl.w = mobile ? vw - 2 * TEXT_X : 22 * k;
  // what's new: anchored by its top, at the height of its longest release line, so the heading
  // and the version never jump when the line count changes
  const note = { x: ctrl.x, w: mobile ? Math.min(cardW + 3 * ck, phone.x - 12 - ctrl.x) : 18 * k };
  s.note.style.width = `${note.w.toFixed(1)}px`;
  const noteH = noteHeight(s);
  note.top = (mobile ? peek - 1.6 * k : ctrl.top - 1.8 * k) - noteH;

  // ---- write it
  const box = (n, x, y, w, h) => {
    n.style.left = `${x.toFixed(1)}px`; n.style.top = `${y.toFixed(1)}px`;
    if (w != null) n.style.width = `${w.toFixed(1)}px`;
    if (h != null) n.style.height = `${h.toFixed(1)}px`;
  };

  box(s.plank, plank.x, plank.top, plank.w, plank.h);
  // contact shadows on the plank's top face (plank-local px)
  const sy = stand - plank.top;
  box(s.stackShadow, card.x - plank.x - 1.2 * ck, sy - 0.55 * k, card.w + 2.6 * ck, 1.3 * k);
  box(s.dockShadow, dock.x - plank.x - 0.3 * k, sy - 0.6 * k, dock.w + 1.6 * k, 1.4 * k);

  const bgW = dock.h * BENCH.aspect;
  const backH = slot - dock.top;
  box(s.dockBack, dock.x, dock.top, dock.w, backH + 1);
  box(s.dockFront, dock.x, slot, dock.w, dock.bottom - slot);
  for (const [n, y] of [[s.dockBack, 0], [s.dockFront, -backH]]) {
    n.style.backgroundSize = `${bgW.toFixed(1)}px ${dock.h.toFixed(1)}px`;
    n.style.backgroundPosition = `${(-(bgW - dock.w) * 0.45).toFixed(1)}px ${y.toFixed(1)}px`;
  }
  s.dockFront.style.setProperty('--slot-x', `${((dock.w - phoneW) / 2 + 0.3 * k).toFixed(1)}px`);
  s.dockBack.style.transformOrigin = `50% ${(dock.h).toFixed(1)}px`;
  s.dockFront.style.transformOrigin = `50% ${(dock.h - backH).toFixed(1)}px`;

  box(s.phone, phone.x, phone.top, phone.w, phone.h);
  // the app: inside the glass, behind a thin black bezel
  const bz = BEZEL * phone.w;
  const scr = { x: GLASS.x * phone.w + bz, y: GLASS.y * phone.h + bz, w: GLASS.w * phone.w - 2 * bz, h: GLASS.h * phone.h - 2 * bz };
  box(s.screen, scr.x, scr.y, scr.w, scr.h);
  const em = scr.w / SCREEN_EM;
  s.screen.style.fontSize = `${em.toFixed(3)}px`;
  s.screen.style.borderRadius = `${((GLASS.r - BEZEL) * phone.w).toFixed(1)}px`;
  // the mascot sits right of the 0.0.25 headline; it lives outside the glass so its pop can overshoot
  const bs = 7.6 * em;
  box(s.berry, scr.x + 15.1 * em, scr.y + 6.4 * em, bs, bs * 936 / 904);
  s.berry.style.fontSize = `${em.toFixed(3)}px`;

  box(s.stack, card.x, card.top, card.w, card.h);
  box(s.note, note.x, note.top, note.w);
  box(s.ctrl, ctrl.x, ctrl.top, ctrl.w);

  // where a flying card ends up: the middle of the screen, in card units from the card's rest centre
  const fly = {
    x: (phone.x + scr.x + scr.w / 2 - (card.x + card.w / 2)) / ck,
    y: (phone.top + scr.y + scr.h * 0.42 - (card.top + card.h / 2)) / ck,
  };
  fly.arc = 1.5;

  s.G = {
    k, ck, vh, mobile, fly,
    plank: { rise: Math.max(12 * k, vh - plank.top + 20) * 0.6, out: vh - plank.top + 30 },
    dock: { drop: 9 * k, hop: 0.7 * k },
    phone: { drop: phone.bottom + 40, hop: 1.1 * k, out: vh - phone.top + 60, pivot: dock.bottom - phone.bottom },
    card: { w: card.w, drop: 11 * k, hop: 0.6 * k, out: vh - card.top + 80 },
  };
  s.cards.forEach((c) => applyCard(s, c));
  return { noteTop: note.top, noteX: note.x, phoneTop: phone.top, phoneX: phone.x };
}

// the note's height with its longest release line, at its current width
function noteHeight(s) {
  const was = [s.noteWhen.textContent, s.noteT.textContent];
  let h = 0;
  for (const R of RELEASES) {
    s.noteWhen.textContent = `· ${R.when}`;
    s.noteT.textContent = R.note;
    h = Math.max(h, s.note.offsetHeight);
  }
  [s.noteWhen.textContent, s.noteT.textContent] = was;
  return h;
}

// ---------------------------------------------------------------------------------------------
// Toy: transforms that only input changes
// ---------------------------------------------------------------------------------------------
function applyCard(s, c) {
  const G = s.G;
  if (!G) return;
  const ck = G.ck;
  let x = c.d * SLOT.x, y = c.d * SLOT.y;
  // stamped: a damped wobble, as if the stamp knocked it
  const wob = Math.sin(c.jig * Math.PI * 5) * (1 - c.jig) * (c.jig > 0 ? 1 : 0);
  let rot = c.tilt * (1 - c.lift) + wob * 2.4;
  let sc = (1 + 0.06 * c.lift) * (1 - Math.abs(wob) * 0.015);
  y += -c.lift * 1.5;
  let o = c.o;
  if (c.f > 0) {
    // quadratic curve into the phone's screen: across first, then up into the glass,
    // shrinking and turning square to it
    const t = c.f, u = 1 - t;
    const cx = x + (G.fly.x - x) * 0.92, cy = y - G.fly.arc;
    x = u * u * x + 2 * u * t * cx + t * t * G.fly.x;
    y = u * u * y + 2 * u * t * cy + t * t * G.fly.y;
    rot *= u;
    sc *= 1 - 0.84 * t;
    o *= t < 0.72 ? 1 : 1 - (t - 0.72) / 0.28;
  }
  c.el.style.transform = `translate3d(${(x * ck).toFixed(2)}px, ${(y * ck).toFixed(2)}px, 0) rotate(${rot.toFixed(2)}deg) scale(${sc.toFixed(4)})`;
  c.el.style.opacity = o.toFixed(3);
}

function applyPhone(s) {
  const { gulp, buzz } = s.ph;
  // gulp: the screen takes the card (a quick swell). buzz: the update lands (a phone buzzing on a desk)
  const g = Math.sin(gulp * Math.PI) * (1 - gulp * 0.4);
  const b = buzz > 0 && buzz < 1 ? Math.sin(buzz * Math.PI * 9) * (1 - buzz) : 0;
  s.body.style.transform = `translate3d(${(b * 0.32 * s.G.k).toFixed(2)}px, 0, 0) rotate(${(b * 0.5).toFixed(2)}deg) scale(${(1 + g * 0.022).toFixed(4)})`;
}

function showScreen(ctx, idx, animate) {
  const s = ctx.s, g = ctx.gsap;
  if (s.mini) { s.mini.progress(1, true).kill(); s.mini = null; }
  s.uis.forEach((u, i) => u.classList.toggle('is-on', i === idx));
  s.screenIdx = idx;
  if (idx !== 6 && s.berryOn) {
    s.berryOn = false;
    g.to(s.berry, { scale: 0, opacity: 0, duration: 0.25, ease: 'power2.in', overwrite: true });
  }
  if (!animate) return;
  const ui = s.uis[idx];
  g.fromTo(ui.querySelectorAll('[data-pop]'),
    { opacity: 0, yPercent: 22, scale: 0.94 },
    { opacity: 1, yPercent: 0, scale: 1, duration: 0.5, ease: 'back.out(2.2)', stagger: 0.06, overwrite: true });
  s.mini = mini(ctx, idx);
}

// little moments that belong to a release: a toast, a system prompt, a sheet, the mascot
function mini(ctx, idx) {
  const s = ctx.s, g = ctx.gsap;
  const ui = s.uis[idx];
  const q = (sel) => ui.querySelector(sel);
  const tl = g.timeline();
  if (idx === 2) {
    const t = q('.s2-toast');
    tl.fromTo(t, { opacity: 0, yPercent: -140 }, { opacity: 1, yPercent: 0, duration: 0.45, ease: 'back.out(2)' }, 0.5)
      .to(t, { opacity: 0, yPercent: -140, duration: 0.35, ease: 'power2.in' }, 2.3);
  } else if (idx === 3) {
    const a = q('.s3-att'), box = q('.s3-alert'), no = q('.s3-no i'), chip = q('.s3-priv');
    tl.set(chip, { opacity: 0, scale: 0.5 }, 0)
      .set(no, { opacity: 0 }, 0)
      .fromTo(a, { opacity: 0 }, { opacity: 1, duration: 0.2 }, 0.45)
      .fromTo(box, { opacity: 0, scale: 1.14 }, { opacity: 1, scale: 1, duration: 0.34, ease: 'back.out(1.8)' }, 0.45)
      .to(no, { opacity: 1, duration: 0.08 }, 1.55)
      .to(box, { opacity: 0, scale: 0.94, duration: 0.2, ease: 'power2.in' }, 1.8)
      .to(a, { opacity: 0, duration: 0.22 }, 1.85)
      .to(chip, { opacity: 1, scale: 1, duration: 0.45, ease: 'back.out(3)' }, 2.0);
  } else if (idx === 5) {
    const o = q('.s5-over'), sh = q('.s5-sheet'), dim = q('.s5-dim');
    const A = ui.querySelectorAll('.s5-a'), B = ui.querySelectorAll('.s5-b');
    tl.set(o, { opacity: 1 }, 0)
      .set(A, { opacity: 1 }, 0).set(B, { opacity: 0 }, 0)
      .fromTo(dim, { opacity: 0 }, { opacity: 1, duration: 0.25 }, 0.5)
      .fromTo(sh, { yPercent: 105 }, { yPercent: 0, duration: 0.45, ease: 'back.out(1.4)' }, 0.5)
      .to(A, { opacity: 0, duration: 0.15 }, 1.45)
      .fromTo(B, { opacity: 0, yPercent: 30 }, { opacity: 1, yPercent: 0, duration: 0.3, ease: 'back.out(2.5)' }, 1.55)
      .to(sh, { yPercent: 105, duration: 0.35, ease: 'power2.in' }, 2.75)
      .to(dim, { opacity: 0, duration: 0.3 }, 2.8)
      .set(o, { opacity: 0 }, 3.1);
  } else if (idx === 6) {
    s.berryOn = true;
    tl.call(() => sound.play('ship-pop'), null, 0.38)
      .fromTo(s.berry, { opacity: 0, scale: 0, rotation: -24, yPercent: 30 },
        { opacity: 1, scale: 1, rotation: 0, yPercent: 0, duration: 0.9, ease: 'elastic.out(1.1, 0.42)', overwrite: true }, 0.32);
  }
  return tl;
}

function setNote(ctx, idx, animate) {
  const s = ctx.s, R = RELEASES[idx];
  s.noteWhen.textContent = `· ${R.when}`;
  s.noteT.textContent = R.note;
  if (animate) ctx.gsap.fromTo([s.noteWhen, s.noteT], { opacity: 0, y: 0.9 * s.G.k }, { opacity: 1, y: 0, duration: 0.5, ease: 'back.out(2.4)', stagger: 0.05, overwrite: true });
}

function setVersion(ctx, v, animate) {
  const s = ctx.s;
  s.noteN.textContent = String(v);
  if (animate) ctx.gsap.fromTo(s.noteN, { yPercent: 45, opacity: 0.2 }, { yPercent: 0, opacity: 1, duration: 0.2, ease: 'back.out(3)', overwrite: true });
}

// After the last press, "ship →" stays (dimmed, like after every press) only while the last
// brief flies; when the briefs start coming back, "↺ again" takes its place, dimmed until
// they've landed. The count says what's happening, so nothing reads "all shipped." too early.
function syncCtrl(ctx) {
  const s = ctx.s;
  const left = BRIEFS.length - s.n;
  const swap = !left && (!s.busy || s.filing);
  s.count.textContent = left ? `${left} brief${left > 1 ? 's' : ''} left`
    : !s.busy ? 'all shipped.' : s.filing ? 'filing the briefs…' : 'last one…';
  s.shipBtn.setAttribute('aria-disabled', String(s.busy || !left));
  s.shipBtn.setAttribute('aria-label', left ? `ship the next brief: ${BRIEFS[s.n].make}` : 'all briefs shipped');
  s.againBtn.setAttribute('aria-disabled', String(s.busy));
  const hadFocus = document.activeElement === s.shipBtn || document.activeElement === s.againBtn;
  if (s.shipBtn.hidden !== swap) s.shipBtn.hidden = swap;
  if (s.againBtn.hidden !== !swap) s.againBtn.hidden = !swap;
  if (hadFocus) (swap ? s.againBtn : s.shipBtn).focus({ preventScroll: true });
}

// ---------------------------------------------------------------------------------------------
// ship →: stamp, fly into the phone, install, new version
// ---------------------------------------------------------------------------------------------
function ship(ctx) {
  const s = ctx.s, g = ctx.gsap;
  if (s.busy || s.n >= BRIEFS.length) return;
  s.text.done();
  const i = s.n;
  const c = s.cards[i];
  const to = RELEASES[i + 1];
  const last = i === BRIEFS.length - 1;
  s.busy = true;
  s.filing = false;
  s.n = i + 1;
  syncCtrl(ctx);
  const ac = () => applyCard(s, c);
  const ap = () => applyPhone(s);

  const tl = (s.tl = g.timeline({ onComplete: () => { s.busy = false; s.filing = false; syncCtrl(ctx); } }));
  // 1 · the stamp comes down hard, the card wobbles
  tl.fromTo(c.stamp, { opacity: 0, scale: 2, rotation: 3 }, { opacity: 0.92, scale: 1, rotation: -8, duration: 0.16, ease: 'power3.in' }, 0)
    .call(() => sound.play('ship-stamp'), null, 0.14)
    .fromTo(c, { jig: 0 }, { jig: 1, duration: 0.5, ease: 'none', onUpdate: ac }, 0.15)
  // 2 · picked up, flown into the phone
    .to(c, { lift: 1, duration: 0.24, ease: 'back.out(2.2)', onUpdate: ac }, 0.5)
    .to(c, { f: 1, duration: 0.5, ease: 'power2.in', onUpdate: ac }, 0.7);
  // 3 · the pile moves up one
  for (let j = i + 1; j < BRIEFS.length; j++) {
    const cc = s.cards[j];
    tl.to(cc, { d: j - i - 1, duration: 0.55, ease: 'back.out(2.6)', onUpdate: () => applyCard(s, cc) }, 0.82 + (j - i - 1) * 0.05);
  }
  // 4 · the phone takes it and updates; the version ticks up
  const T = 1.17;
  tl.fromTo(s.ph, { gulp: 0 }, { gulp: 1, duration: 0.34, ease: 'none', onUpdate: ap }, T - 0.05)
    .to(s.inst, { opacity: 1, duration: 0.14, ease: 'power1.out' }, T)
    .fromTo(s.instIcon, { scale: 0.55 }, { scale: 1, duration: 0.45, ease: 'back.out(3)' }, T)
    .fromTo(s.pie, { '--pr': 0 }, { '--pr': 1, duration: 0.62, ease: 'power1.inOut' }, T + 0.08);
  // the counter ticks only through builds that really shipped (0.0.11, 0.0.12, 0.0.13 …)
  to.via.forEach((v, n) => tl.call(() => setVersion(ctx, v, true), null, T + 0.12 + (0.58 * (n + 1)) / to.via.length));
  // 5 · the new release
  const S = T + 0.8;
  tl.call(() => {
    showScreen(ctx, i + 1, true);
    setNote(ctx, i + 1, true);
    sound.play('ship-chime');
    s.sr.textContent = `Shipped version 0.0.${to.v} (${to.when}): ${to.note}${last ? ' All six briefs shipped.' : ''}`;
  }, null, S)
    .to(s.inst, { opacity: 0, duration: 0.24, ease: 'power1.in' }, S)
    .fromTo(s.ph, { buzz: 0 }, { buzz: 1, duration: 0.45, ease: 'none', onUpdate: ap }, S + 0.02)
    .to({}, { duration: 0.55 }, S);
  // 6 · after the last one, once the mascot has landed, the paper trail comes back
  if (last) fileBack(ctx, tl, S + 1.0);
}

// The finale. Everything's shipped, so the phone hands the stamped briefs back: they pop out
// of the screen one after another (last in, first out) and land on the pile in their old
// order. The plank ends with six stamped briefs next to v0.0.25, not bare wood.
function fileBack(ctx, tl, at) {
  const s = ctx.s;
  tl.call(() => { s.filing = true; syncCtrl(ctx); }, null, at)
    .call(() => sound.play('ship-file'), null, at + 0.25);
  s.cards.slice().reverse().forEach((c, e) => {
    const t0 = at + e * 0.11;
    const ac = () => applyCard(s, c);
    // the card is invisible inside the screen (f = 1), so its slot can change unseen
    tl.call(() => { c.d = c.i; c.jig = 0; c.lift = 1; c.f = 1; }, null, t0)
      .fromTo(c, { f: 1 }, { f: 0, duration: 0.5, ease: 'power2.out', onUpdate: ac, immediateRender: false }, t0)
      .fromTo(c, { lift: 1 }, { lift: 0, duration: 0.42, ease: 'back.out(2.6)', onUpdate: ac, immediateRender: false }, t0 + 0.44);
  });
}

// the mascot steps off before anything else, so it never sits bright over the rewind
function hideBerry(ctx) {
  const s = ctx.s;
  if (s.mini) { s.mini.kill(); s.mini = null; }   // its pop is long done; don't let it replay
  s.berryOn = false;
  ctx.gsap.to(s.berry, { scale: 0, opacity: 0, rotation: -12, duration: 0.24, ease: 'back.in(2)', overwrite: true });
}

// ↺ again: back to 0.0.9. The briefs are already on the pile; the ink lifts off them and the
// pile gives a little shuffle while the phone rewinds. Nothing drops in over the note.
function again(ctx) {
  const s = ctx.s, g = ctx.gsap;
  if (s.busy) return;
  s.busy = true;
  s.filing = false;
  s.n = 0;
  syncCtrl(ctx);
  hideBerry(ctx);
  const tl = (s.tl = g.timeline({ onComplete: () => { s.busy = false; syncCtrl(ctx); } }));
  tl.to(s.inst, { opacity: 1, duration: 0.16 }, 0.14)
    .fromTo(s.pie, { '--pr': 1 }, { '--pr': 0, duration: 0.42, ease: 'power1.inOut' }, 0.18)
    .call(() => {
      showScreen(ctx, 0, true);
      setNote(ctx, 0, true);
      setVersion(ctx, RELEASES[0].v, true);
      s.sr.textContent = 'Back to version 0.0.9, the first build. Six briefs to ship.';
    }, null, 0.62)
    .to(s.inst, { opacity: 0, duration: 0.22 }, 0.62);
  s.cards.forEach((c, i) => {
    Object.assign(c, { d: c.i, lift: 0, f: 0, jig: 0, o: 1 });
    applyCard(s, c);
    const at = 0.04 + i * 0.05;   // front card first: it's the stamp you can see
    tl.to(c.stamp, { opacity: 0, scale: 1.16, duration: 0.3, ease: 'power2.in' }, at)
      .fromTo(c, { jig: 0 }, { jig: 1, duration: 0.5, ease: 'none', onUpdate: () => applyCard(s, c), immediateRender: false }, at + 0.05);
  });
}
