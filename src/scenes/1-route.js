// Scene: The route
// Owner: scene agent. Only edit this file and 1-route.css.
// Contract: see src/scenes/README.md
//
// Inside the CRT: a dotted route line, the orange dot travelling along it,
// one object per chapter of the origin story, then a CRT power-off to green.
//
// Beats (local p):
//   0.00–0.04  screen warms up (scanlines / vignette fade in from plain ink)
//   0.02–0.20  1 · first company: statement, t-shirt drops, tag
//   0.17–0.48  2 · the move: t-shirt out, suitcase pushed by the dot, tag
//   0.44–0.60  3 · the sales years: headset drops on its cord, statement, tag
//   0.60–0.70  4 · the point: serif aside, statement dims
//   0.70–0.88  5 · the leap: headset flips off, statement, dot races to the end
//   0.88–1.00  CRT power-off: squash to a white line, shrink to a dot, gone
import './1-route.css';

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
        <i class="rt-stop" style="left:0%"></i>
        <div class="rt-rider"><div class="rt-dotwrap"><div class="rt-dot"></div></div></div>
      </div>
      <h2 class="rt-say rt-say--1">Started my first company at 18.</h2>
      <h2 class="rt-say rt-say--3">Then five years selling other people's software.<em class="rt-aside">the half most builders skip.</em></h2>
      <h2 class="rt-say rt-say--5">2024: quit to build.</h2>
      <p class="rt-tag rt-tag--1">witty vogue · indore · 2014 · 500+ sold in 7 months</p>
      <p class="rt-tag rt-tag--2">→ dublin · 2018 · msc digital marketing, dcu</p>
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

    // the headset hangs from a cord that comes down from the top of the screen
    const hang = el('div', 'rt-hang');
    const cord = el('div', 'rt-cord');
    hang.appendChild(cord);
    route.appendChild(hang);
    const head = mk('c-route/headset', 'rt-head', hang);

    // stops along the route (lit as the dot passes)
    const stops = [];
    for (const f of [0.4, 0.62, 1]) {
      const s = el('i', 'rt-stop'); s.style.left = `${f * 100}%`; s.dataset.f = f;
      route.insertBefore(s, rider); stops.push(s);
    }
    stops.unshift(route.querySelector('.rt-stop'));

    const say1 = q('.rt-say--1'), say3 = q('.rt-say--3'), say5 = q('.rt-say--5');
    const aside = q('.rt-aside');
    aside.remove();
    const w1 = splitWords(say1), w3 = splitWords(say3), w5 = splitWords(say5);
    say3.appendChild(aside);

    ctx.$ = {
      screen, beam, rider,
      track: q('.rt-track'), dotwrap: q('.rt-dotwrap'), dot: q('.rt-dot'),
      litmove: q('.rt-litmove'), lit: q('.rt-lit'),
      fx: [...screen.querySelectorAll('.rt-fx')],
      flash: q('.rt-flash'), flicker: q('.rt-flicker'),
      tee, suit, head, hang, cord,
      say1, say3, say5, w1, w3, w5, aside,
      tags: [q('.rt-tag--1'), q('.rt-tag--2'), q('.rt-tag--3')],
      stops, stopF: [0, 0.4, 0.62, 1],
    };
  },

  update(p, ctx, raw) {
    const { clamp, seg, steps, spring, steppedSpring, easeOut, easeInOut, lerp } = ctx.utils;
    const $ = ctx.$;
    const m = ctx.isMobile();

    // before our range (inside the pad) fade in over a sliver so the hand-off can't flash
    ctx.root.style.opacity = raw < 0 ? clamp((raw + 0.04) / 0.04) : 1;

    // --- screen warm-up: plain ink at p=0, CRT texture fades in ---
    const warm = seg(p, 0.0, 0.05);
    for (const f of $.fx) f.style.opacity = warm;
    // the route steps on, then the dot pops in like a cursor waking up
    const trackOn = steps(seg(p, 0.004, 0.035), 4);
    $.track.style.opacity = trackOn;
    const dotIn = seg(p, 0.012, 0.05);

    // --- helpers ---
    const reveal = (words, t, stag = 0.55) => {
      const n = words.length;
      for (let i = 0; i < n; i++) {
        const ti = clamp(t * (n * stag + 1) - i * stag);
        words[i].style.opacity = clamp(ti * 2.5);
        words[i].style.transform = `translateY(${((1 - steppedSpring(ti, 6)) * 0.55).toFixed(3)}em)`;
      }
    };
    const out = (node, t) => {
      const s = steps(t, 4);
      node.style.opacity = 1 - s;
      node.style.transform = `translateY(${(-s * 0.35).toFixed(3)}em)`;
    };
    const tagIn = (node, tIn, tOut) => {
      const a = steps(tIn, 5), b = steps(tOut, 3);
      node.style.opacity = (a * (1 - b)).toFixed(3);
      node.style.transform = `translateY(${((1 - a) * 8 - b * 6).toFixed(1)}px)`;
    };
    // pop an object out: stepped shrink toward its base
    const popOut = (t) => steps(t, 5);

    // --- dot position along the route (fraction of the line) ---
    const f2 = m ? 0.2 : 0.4;   // where the suitcase gets pushed to
    const f3 = m ? 0.2 : 0.62;  // where the dot waits during the sales years
    const push = steps(easeInOut(seg(p, 0.225, 0.33)), 9);  // toy-push: stepped
    const walk3 = easeInOut(seg(p, 0.47, 0.53));
    const race = easeInOut(seg(p, 0.775, 0.85));
    let f = push * f2;
    f = lerp(f, f3, walk3);
    f = lerp(f, 1, race);
    $.rider.style.transform = `translateX(${(f * 100).toFixed(3)}%)`;
    $.litmove.style.transform = `translateX(${((f - 1) * 100).toFixed(3)}%)`;
    $.lit.style.transform = `translateX(${((1 - f) * 100).toFixed(3)}%)`;
    for (let i = 0; i < $.stops.length; i++) $.stops[i].style.opacity = (f >= $.stopF[i] - 0.001 ? 1 : 0.35) * trackOn;

    // dot: stretches while racing, squashes on landing, idles with a tiny stepped bob
    const rt = seg(p, 0.775, 0.85);
    const stretch = 1 + 2.2 * Math.sin(Math.PI * rt) ** 2;
    const land = seg(p, 0.85, 0.89);
    const squash = land > 0 && land < 1 ? 1 - 0.35 * Math.exp(-5 * land) * Math.cos(14 * steps(land, 8)) : 1;
    const pushWob = push > 0 && push < 1 ? Math.sin(push * 9 * Math.PI) * 0.12 : 0;
    const dk = dotIn < 1 ? steppedSpring(dotIn, 6) : 1;
    $.dot.style.transform = `scale(${(dk * stretch * (2 - squash)).toFixed(3)}, ${(dk * squash / Math.sqrt(stretch) * (1 - pushWob)).toFixed(3)})`;

    // --- beat 1: first company ---
    reveal($.w1, seg(p, 0.02, 0.09));
    out($.say1, seg(p, 0.17, 0.205));
    // the tee drops from above with a stop-motion bounce, then steps out
    const teeIn = seg(p, 0.03, 0.11);
    const teeOut = popOut(seg(p, 0.17, 0.215));
    const ty = (1 - steppedSpring(teeIn, 8)) * -260;
    const tRot = (1 - steppedSpring(teeIn, 8)) * -9;
    $.tee.box.style.opacity = teeIn > 0 ? 1 - teeOut : 0;
    $.tee.box.style.transform = `translateY(${(ty - teeOut * 40).toFixed(2)}%) rotate(${(tRot - teeOut * 6).toFixed(2)}deg) scale(${(1 - teeOut * 0.25).toFixed(3)})`;
    tagIn($.tags[0], seg(p, 0.08, 0.12), seg(p, 0.165, 0.195));

    // --- beat 2: the move ---
    const suitIn = seg(p, 0.2, 0.24);
    const suitOut = popOut(seg(p, 0.445, 0.48));
    const sIn = steppedSpring(suitIn, 8);
    const rock = push > 0 && push < 1 ? Math.sin(push * 9 * Math.PI) * 2.2 : 0; // tips on each shove
    $.suit.box.style.opacity = suitIn > 0 ? 1 - suitOut : 0;
    $.suit.box.style.transform = `translateY(${((1 - sIn) * 30 + suitOut * 25).toFixed(2)}%) scale(${(0.6 + 0.4 * sIn - suitOut * 0.3).toFixed(3)}) rotate(${(rock - suitOut * 5).toFixed(2)}deg)`;
    tagIn($.tags[1], seg(p, 0.30, 0.34), seg(p, 0.44, 0.47));

    // --- beat 3: the sales years ---
    // the headset drops on its cord (stepped yo-yo), then swings and settles
    const hIn = seg(p, 0.47, 0.54);
    const hy = (1 - steppedSpring(hIn, 8)) * -100;
    const sw = seg(p, 0.50, 0.62);
    const swing = sw > 0 ? 5.5 * Math.exp(-3.2 * steps(sw, 14)) * Math.sin(steps(sw, 14) * 4.2 * Math.PI) * (1 - (sw === 1)) : 0;
    // beat 5: cord snaps, headset flips and falls
    const flip = seg(p, 0.70, 0.77);
    const fs = steps(flip, 7);
    $.hang.style.opacity = hIn > 0 ? 1 : 0;
    $.hang.style.transform = `translateY(${hy.toFixed(2)}%) rotate(${swing.toFixed(2)}deg)`;
    $.cord.style.opacity = fs > 0 ? 0 : 1;
    $.head.box.style.transform = `translate(${(fs * 60).toFixed(1)}%, ${(fs * fs * 260 - Math.sin(fs * Math.PI) * 30).toFixed(1)}%) rotate(${(fs * 400).toFixed(1)}deg)`;
    $.head.box.style.opacity = fs >= 1 ? 0 : 1;

    reveal($.w3, seg(p, 0.48, 0.57));
    out($.say3, seg(p, 0.70, 0.725));
    tagIn($.tags[2], seg(p, 0.55, 0.59), seg(p, 0.70, 0.72));

    // --- beat 4: the point (an aside like a raised eyebrow; the statement steps back) ---
    const a = seg(p, 0.6, 0.66);
    const as = steppedSpring(a, 7);
    $.aside.style.opacity = a > 0 ? 1 : 0;
    $.aside.style.transform = `translateY(${((1 - as) * 0.6).toFixed(3)}em) rotate(${(-4 + (1 - as) * 10).toFixed(2)}deg) scale(${(0.4 + 0.6 * as).toFixed(3)})`;
    const dim = 1 - 0.55 * steps(seg(p, 0.6, 0.64), 3);
    if (dim < 1) for (const w of $.w3) w.style.opacity = (parseFloat(w.style.opacity) * dim).toFixed(3);

    // --- beat 5: the leap ---
    reveal($.w5, seg(p, 0.71, 0.77), 0.7);

    // --- CRT power-off ---
    const sq = seg(p, 0.885, 0.945);   // squash to a line
    const sh = seg(p, 0.94, 0.985);    // line shrinks to a dot
    const gone = seg(p, 0.98, 0.998);   // dot fades
    const sy = sq > 0 ? lerp(1, 0.004, easeInOutQuint(sq)) : 1;
    const sx = sh > 0 ? lerp(1, 0.003, easeIn(sh)) : 1;
    $.screen.style.transform = sq > 0 ? `scale(${sx.toFixed(4)}, ${sy.toFixed(4)})` : 'none';
    $.screen.style.opacity = sh >= 1 ? 0 : 1;
    $.flash.style.opacity = clamp((1 - sy) * 1.5 + sh).toFixed(3);
    const beamOn = clamp((sq - 0.75) / 0.25);
    $.beam.style.opacity = (beamOn * (1 - gone)).toFixed(3);
    $.beam.style.transform = `scaleX(${Math.max(sx, sh >= 1 ? 0.004 : 0).toFixed(4)})`;
  },

  tick(t, ctx) {
    // very slow, subtle phosphor flicker on its own layer (never tied to the story)
    const n = Math.sin(t * 2.1) * 0.5 + Math.sin(t * 13.7) * 0.3 + Math.sin(t * 31.3) * 0.2;
    ctx.$.flicker.style.opacity = (0.035 + 0.025 * n).toFixed(3);
  },
};

function easeInOutQuint(t) { return t < 0.5 ? 16 * t ** 5 : 1 - (-2 * t + 2) ** 5 / 2; }
function easeIn(t) { return t * t * t; }
