// Scene: The route
// Owner: scene agent. Only edit this file and 1-route.css.
// Contract: see src/scenes/README.md
//
// Inside the CRT: a dotted route line, the orange dot travelling along it,
// one object per chapter of the origin story, then a CRT power-off to green.
// Route stops: Indore (0) → Dubai → Dublin → sales → end.
//
// Beat map (local p; global range 0.115–0.290, ~3 screens of scroll):
//   0.000–0.050  screen warms up (scanlines / vignette fade in), track + dot appear
//   0.015–0.160  1 · INDORE   "Started my first company at 18." tee drops, tag
//   0.150–0.430  2 · DUBAI    suitcase in, dot pushes it to the Dubai stop (0.16–0.23),
//                             headline (0.185–0.245), tag, parcel thuds onto the lid (0.240–0.275),
//                             stillness (0.275–0.310), then the aside pops (0.310–0.345), hold, out
//   0.425–0.590  3 · DUBLIN   dot pushes the suitcase on (0.425–0.49); the parcel slides off
//                             the lid and stays behind at the Dubai stop; headline, tag, both pop out
//   0.580–0.760  4 · SALES    headset drops on its cord, headline (no dimming), tag
//   0.735–0.905  5 · LEAP     headset flips off, "2024: quit to build.", dot races to the end
//   0.905–1.000  CRT power-off: squash to a white line, shrink to a dot, gone (invisible at p=1)
//
// Everything in update() is a pure function of p: scrubbing up exactly undoes scrubbing down.
import './1-route.css';

// true = the painted parcel cut-out (c-route/parcel); false = the CSS stand-in box
const PARCEL_IMG = true;

// stop positions as a fraction of the route line
const STOPS = {
  desk: { dubai: 0.3, dublin: 0.54, sales: 0.74, tipA: 0.045, tipB: 0.09 },
  // mobile: stops hidden, short pushes; the parcel tips once the lid has slid out from under it
  mob: { dubai: 0.1, dublin: 0.42, sales: 0.42, tipA: 0.13, tipB: 0.21 },
};

export default {
  id: 'route',
  crumb: '## the route',

  mount(ctx) {
    const { el, splitWords } = ctx.utils;
    const root = ctx.root;

    const screen = el('div', 'rt-screen');
    screen.innerHTML = `
      <div class="rt-bg"></div>
      <div class="rt-fx rt-bloom"></div>
      <div class="rt-route">
        <div class="rt-track"></div>
        <div class="rt-litclip"><div class="rt-litmove"><div class="rt-lit"></div></div></div>
        <div class="rt-rider"><div class="rt-dotwrap"><div class="rt-dot"></div></div></div>
      </div>
      <h2 class="rt-say rt-say--1">Started my first company at 18.</h2>
      <h2 class="rt-say rt-say--dxb">Moved to Dubai to work for an e-commerce startup.</h2>
      <h2 class="rt-say rt-say--dub">Dublin, 2018. Back to school.</h2>
      <h2 class="rt-say rt-say--3">Then five years selling other people's software.</h2>
      <h2 class="rt-say rt-say--5">2024: quit to build.</h2>
      <p class="rt-tag rt-tag--1">witty vogue · indore · 2014 · 4000+ sold in 6 months</p>
      <p class="rt-tag rt-tag--dxb">→ dubai · e-commerce startup</p>
      <p class="rt-tag rt-tag--dub">→ dublin · 2018 · msc digital marketing, dcu</p>
      <p class="rt-tag rt-tag--3">spotify &amp; channel 4 ads · salesforce at abbvie</p>
      <div class="rt-fx rt-scan"></div>
      <div class="rt-fx rt-vig"></div>
      <div class="rt-flicker"></div>
      <div class="rt-flash"></div>`;
    root.appendChild(screen);
    const beam = el('div', 'rt-beam');
    root.appendChild(beam);

    const q = (s) => screen.querySelector(s);
    const route = q('.rt-route');
    const rider = q('.rt-rider');

    // cut-outs: built with ctx.prop, then re-homed into the route and positioned by CSS
    const mk = (id, cls, parent) => {
      const pr = ctx.prop(id, { cls });
      pr.wrap.style.left = ''; pr.wrap.style.translate = ''; pr.wrap.style.position = '';
      const a = ctx.asset(id); pr.wrap.style.aspectRatio = `${a.w} / ${a.h}`;
      const holder = el('div', `rt-obj ${cls}-box`);
      holder.appendChild(el('div', 'rt-objglow'));
      holder.appendChild(pr.wrap);
      parent.appendChild(holder);
      return { box: holder, wrap: pr.wrap, img: pr.img };
    };
    const tee = mk('c-route/tshirt', 'rt-tee', route);
    const suit = mk('c-route/suitcase', 'rt-suit', rider);
    // the parcel rides in the rider (so it can sit on the lid) and counter-translates to stay in Dubai
    let parcel;
    if (PARCEL_IMG) parcel = mk('c-route/parcel', 'rt-parcel', rider);
    else {
      const box = el('div', 'rt-obj rt-parcel-box');
      box.appendChild(el('div', 'rt-objglow'));
      box.appendChild(el('div', 'rt-parcel-css', '<i class="rt-pc-tape"></i><i class="rt-pc-label"></i>'));
      rider.appendChild(box);
      parcel = { box };
    }

    // the headset hangs from a cord that comes down from the top of the screen
    const hang = el('div', 'rt-hang');
    const cord = el('div', 'rt-cord');
    hang.appendChild(cord);
    route.appendChild(hang);
    const head = mk('c-route/headset', 'rt-head', hang);

    // tick marks at the stops (lit once the dot reaches them)
    const stopF = [0, STOPS.desk.dubai, STOPS.desk.dublin, STOPS.desk.sales, 1];
    const stops = stopF.map((f) => {
      const s = el('i', 'rt-stop'); s.style.left = `${f * 100}%`;
      route.insertBefore(s, rider);
      return s;
    });

    const say1 = q('.rt-say--1'), sayD = q('.rt-say--dxb'), sayB = q('.rt-say--dub');
    const say3 = q('.rt-say--3'), say5 = q('.rt-say--5');
    const w1 = splitWords(say1), wD = splitWords(sayD), wB = splitWords(sayB);
    const w3 = splitWords(say3), w5 = splitWords(say5);
    // the raised-eyebrow aside hangs under the Dubai headline (not split into words)
    const aside = el('em', 'rt-aside', '…only to realize<br> I didn’t know shit.');
    sayD.appendChild(aside);

    ctx.$ = {
      screen, beam, rider,
      track: q('.rt-track'), dot: q('.rt-dot'),
      litmove: q('.rt-litmove'), lit: q('.rt-lit'),
      fx: [...screen.querySelectorAll('.rt-fx')],
      flash: q('.rt-flash'), flicker: q('.rt-flicker'),
      tee, suit, parcel, head, hang, cord,
      say1, sayD, sayB, say3, say5, w1, wD, wB, w3, w5, aside,
      tags: [q('.rt-tag--1'), q('.rt-tag--dxb'), q('.rt-tag--dub'), q('.rt-tag--3')],
      stops, stopF,
    };
    addEventListener('film:resize', () => { ctx.$.rollK = 0; });   // re-measure the ball's roll
  },

  update(p, ctx, raw) {
    const { clamp, seg, spring, easeOut, easeInOut, lerp } = ctx.utils;
    const $ = ctx.$;
    const m = ctx.isMobile();
    const S = m ? STOPS.mob : STOPS.desk;
    const fx = (n) => n.toFixed(3);

    // before our range (inside the pad) fade in over a sliver so the hand-off can't flash
    S_(ctx.root, 'opacity', raw < 0 ? fx(clamp((raw + 0.04) / 0.04)) : '1');

    // --- screen warm-up: plain ink at p=0, CRT texture fades in ---
    const warm = fx(seg(p, 0.0, 0.05));
    for (const f of $.fx) S_(f, 'opacity', warm);
    const trackOn = easeInOut(seg(p, 0.004, 0.035));
    S_($.track, 'opacity', fx(trackOn));
    const dotIn = seg(p, 0.012, 0.05);

    // --- helpers (all continuous) ---
    const reveal = (words, t, stag = 0.55) => {
      const n = words.length;
      for (let i = 0; i < n; i++) {
        const ti = clamp(t * (n * stag + 1) - i * stag);
        S_(words[i], 'opacity', fx(clamp(ti * 2.5)));
        S_(words[i], 'transform', `translateY(${fx((1 - spring(ti)) * 0.55)}em)`);
      }
    };
    const out = (node, t) => {
      const s = easeInOut(t);
      S_(node, 'opacity', fx(1 - s));
      S_(node, 'transform', `translateY(${fx(-s * 0.35)}em)`);
    };
    const tagIn = (node, tIn, tOut) => {
      const a = easeOut(tIn), b = easeInOut(tOut);
      S_(node, 'opacity', fx(a * (1 - b)));
      S_(node, 'transform', `translateY(${((1 - a) * 8 - b * 6).toFixed(2)}px)`);
    };
    // a bump that is 0 at both ends (for wobbles that must not jump at segment edges)
    const bump = (t) => Math.sin(Math.PI * clamp(t));

    // --- dot position along the route (fraction of the line) ---
    const push1 = easeInOut(seg(p, 0.16, 0.23));     // Indore → Dubai, shoving the suitcase
    const push2 = easeInOut(seg(p, 0.425, 0.49));    // Dubai → Dublin
    const walk3 = easeInOut(seg(p, 0.585, 0.635));   // Dublin → sales stop
    const rt = seg(p, 0.81, 0.865);                  // the race to the end
    const race = easeInOut(rt);
    let f = push1 * S.dubai;
    f = lerp(f, S.dublin, push2);
    f = lerp(f, S.sales, walk3);
    f = lerp(f, 1, race);
    S_($.rider, 'transform', `translateX(${(f * 100).toFixed(3)}%)`);
    S_($.litmove, 'transform', `translateX(${((f - 1) * 100).toFixed(3)}%)`);
    S_($.lit, 'transform', `translateX(${((1 - f) * 100).toFixed(3)}%)`);
    for (let i = 0; i < $.stops.length; i++) {
      const lit = clamp((f - $.stopF[i]) / 0.01 + 1);  // eases on over the last 1% of the approach
      S_($.stops[i], 'opacity', fx((0.35 + 0.65 * lit) * trackOn));
    }

    // dot: stretches while racing, squashes on landing, wobbles on each shove
    const stretch = 1 + 2.2 * bump(rt) ** 2;
    const land = seg(p, 0.865, 0.9);
    const squash = 1 - 0.32 * Math.sin(3 * Math.PI * land) * Math.exp(-3 * land);  // 0 at both ends
    const shove = (t) => Math.sin(t * 7 * Math.PI) * bump(t);
    const pushWob = 0.12 * (shove(seg(p, 0.16, 0.23)) + shove(seg(p, 0.425, 0.49)));
    const dk = spring(dotIn);
    // the ball rolls: angle = distance travelled / radius (sizes cached; refreshed on resize)
    if (!$.rollK) { const tw = $.track.offsetWidth, dw = $.dot.offsetWidth; if (tw && dw) $.rollK = (tw / (dw / 2)) * (180 / Math.PI); }
    S_($.dot, '--roll', `${(($.rollK || 0) * f).toFixed(1)}deg`);
    S_($.dot, 'transform', `scale(${fx(dk * stretch * (2 - squash))}, ${fx(dk * squash / Math.sqrt(stretch) * (1 - pushWob))})`);

    // --- beat 1: Indore, first company ---
    reveal($.w1, seg(p, 0.015, 0.07));
    out($.say1, seg(p, 0.135, 0.16));
    const teeIn = seg(p, 0.025, 0.09);
    const teeOut = easeInOut(seg(p, 0.135, 0.17));
    const tk = 1 - spring(teeIn, 6, 9);
    S_($.tee.box, 'opacity', fx(clamp(teeIn * 8) * (1 - teeOut)));
    S_($.tee.box, 'transform', `translateY(${(tk * -260 - teeOut * 40).toFixed(2)}%) rotate(${(tk * -9 - teeOut * 6).toFixed(2)}deg) scale(${fx(1 - teeOut * 0.25)})`);
    tagIn($.tags[0], seg(p, 0.06, 0.09), seg(p, 0.13, 0.155));

    // --- beat 2: Dubai ---
    const suitIn = seg(p, 0.15, 0.18);
    const suitOut = easeInOut(seg(p, 0.555, 0.59));
    const sIn = spring(suitIn);
    const rock = 2.2 * (shove(seg(p, 0.16, 0.23)) + shove(seg(p, 0.425, 0.49)));
    // the parcel lands: gravity fall, thud, small bounce; the suitcase squashes under it
    const drop = seg(p, 0.236, 0.262);
    const thud = seg(p, 0.262, 0.29);
    const thudK = bump(thud) * Math.exp(-3 * thud);            // 0 → peak → 0
    const sqY = 1 - 0.07 * thudK;
    S_($.suit.box, 'opacity', fx(clamp(suitIn * 8) * (1 - suitOut)));
    S_($.suit.box, 'transform', `translateY(${((1 - sIn) * 30 + suitOut * 25).toFixed(2)}%) scale(${fx((0.6 + 0.4 * sIn - suitOut * 0.3) * (2 - sqY))}, ${fx((0.6 + 0.4 * sIn - suitOut * 0.3) * sqY)}) rotate(${(rock - suitOut * 5).toFixed(2)}deg)`);

    reveal($.wD, seg(p, 0.185, 0.245));
    out($.sayD, seg(p, 0.405, 0.43));
    tagIn($.tags[1], seg(p, 0.215, 0.245), seg(p, 0.4, 0.425));

    // parcel: falls onto the lid, then (Dublin) stays put in Dubai while the suitcase slides out
    // from under it, tips off the back and lands on the line; pops out with the suitcase.
    const fall = drop * drop;                                   // gravity
    const hop = Math.sin(Math.PI * seg(p, 0.268, 0.29)) * 0.1;  // little bounce after the thud
    const tip = easeInOut(seg(f, S.dubai + S.tipA, S.dubai + S.tipB));
    const lidK = (1 - tip) * sqY;                               // height above the line, in lids
    const pin = Math.min(0, S.dubai - f);                       // stay in Dubai once the suitcase moves on
    const pOut = easeInOut(seg(p, 0.55, 0.585));
    const pRot = lerp(16, -4, fall) + 9 * bump(thud) * Math.exp(-2 * thud) - 24 * bump(tip) + 2 * tip;
    const pY = -(1 - fall) * 950 - hop * 100 + pOut * 20;       // % of own height (starts above the screen)
    const pb = $.parcel.box;
    S_(pb, 'opacity', fx(clamp(drop * 12) * (1 - pOut)));     // fades in while still off-screen
    S_(pb, 'transform', `translate(calc(var(--rt-line-w) * ${pin.toFixed(4)} - ${(tip * 6).toFixed(2)}%), calc(var(--rt-lid) * ${(-lidK).toFixed(4)} + ${pY.toFixed(2)}%)) rotate(${pRot.toFixed(2)}deg) scale(${fx(1 - pOut * 0.3)})`);

    // the aside: a beat of stillness after the thud, then it pops in like a raised eyebrow
    const a = seg(p, 0.31, 0.345);
    const as = spring(a, 6, 12);
    S_($.aside, 'opacity', fx(clamp(a * 5)));
    S_($.aside, 'transform', `translateY(${fx((1 - as) * 0.6)}em) rotate(${(-4 + (1 - as) * 10).toFixed(2)}deg) scale(${fx(0.4 + 0.6 * as)})`);

    // --- beat 3: Dublin ---
    reveal($.wB, seg(p, 0.44, 0.495));
    out($.sayB, seg(p, 0.56, 0.585));
    tagIn($.tags[2], seg(p, 0.48, 0.51), seg(p, 0.555, 0.58));

    // --- beat 4: the sales years ---
    // the headset drops on its cord (yo-yo), then swings and settles
    const hIn = seg(p, 0.58, 0.65);
    const hy = (1 - spring(hIn)) * -100;
    const sw = seg(p, 0.61, 0.74);
    const swing = 5.5 * Math.exp(-3.2 * sw) * Math.sin(sw * 4 * Math.PI);   // 0 at both ends
    // beat 5: cord snaps, headset flips and falls
    const fs = easeInOut(seg(p, 0.735, 0.8));
    S_($.hang, 'opacity', fx(clamp(hIn * 8)));
    S_($.hang, 'transform', `translateY(${hy.toFixed(2)}%) rotate(${swing.toFixed(2)}deg)`);
    S_($.cord, 'opacity', fx(1 - clamp(fs * 6)));
    S_($.head.box, 'transform', `translate(${(fs * 60).toFixed(1)}%, ${(fs * fs * 260 - Math.sin(fs * Math.PI) * 30).toFixed(1)}%) rotate(${(fs * 400).toFixed(1)}deg)`);
    S_($.head.box, 'opacity', fx(1 - seg(fs, 0.8, 1)));

    reveal($.w3, seg(p, 0.595, 0.66));
    out($.say3, seg(p, 0.735, 0.76));
    tagIn($.tags[3], seg(p, 0.645, 0.675), seg(p, 0.73, 0.75));

    // --- beat 5: the leap ---
    reveal($.w5, seg(p, 0.75, 0.805), 0.7);

    // --- CRT power-off ---
    const sq = seg(p, 0.905, 0.955);   // squash to a line
    const sh = seg(p, 0.95, 0.988);    // line shrinks to a dot
    const gone = seg(p, 0.983, 0.999); // dot fades
    const sy = lerp(1, 0.004, easeInOutQuint(sq));
    const sx = lerp(1, 0.003, easeIn(sh));
    S_($.screen, 'transform', `scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`);
    S_($.screen, 'opacity', fx(1 - seg(sh, 0.9, 1)));
    S_($.flash, 'opacity', fx(clamp((1 - sy) * 1.5 + sh)));
    const beamOn = clamp((sq - 0.75) / 0.25);
    S_($.beam, 'opacity', fx(beamOn * (1 - gone)));
    S_($.beam, 'transform', `scaleX(${Math.max(sx, 0.004 * sh).toFixed(4)})`);
  },

  tick(t, ctx) {
    // very slow, subtle phosphor flicker on its own layer (never tied to the story)
    const n = Math.sin(t * 2.1) * 0.5 + Math.sin(t * 13.7) * 0.3 + Math.sin(t * 31.3) * 0.2;
    ctx.$.flicker.style.opacity = (0.035 + 0.025 * n).toFixed(3);
  },
};

// write a style only when its value changed (skips needless style invalidation; still a pure
// function of p, because the cached value is exactly what the DOM holds)
function S_(node, prop, v) {
  const c = node.__rt || (node.__rt = {});
  if (c[prop] !== v) { c[prop] = v; if (prop[0] === '-') node.style.setProperty(prop, v); else node.style[prop] = v; }
}
function easeInOutQuint(t) { return t < 0.5 ? 16 * t ** 5 : 1 - (-2 * t + 2) ** 5 / 2; }
function easeIn(t) { return t * t * t; }
