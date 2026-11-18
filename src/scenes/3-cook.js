// Scene 3 · Let me cook  (global 0.65–0.85)
// Owner: scene agent. Only edit this file and 3-cook.css.
// Contract: see src/scenes/README.md
//
// Everything on the counter lives in ONE "set" box whose coordinate system is the
// counter image's own pixels (1496 x 951). CSS exposes --c = 1 counter-pixel, so
// the chef, the jars and the steam are placed in the same units the art was
// measured in (see shots/cook/measure.mjs).
//
// Spoon-in-pot layering (back → front):
//   chef (clipped so he can rise from behind the counter)
//   counter + pot (hides his cut-off waist and the spoon below the pot's rim)
//   .ck-mouth: a static ellipse = the pot's dark interior; inside it a second copy
//              of the chef, transformed exactly like the first, clipped to a narrow
//              band around the spoon handle. So the spoon reads ON the dark interior
//              and vanishes under the front rim.
import './3-cook.css';

const LINES = [
  'Small team. Short loops.',
  'Talk to users before writing code.',
  'AI that removes work, not adds demos.',
];
const BOTTOM = 'kitchen: me + a small engineering team. always cooking something.';

// local-progress beats
const FORM = [0.14, 0.38, 0.62];   // each principle starts forming here
const FORM_LEN = 0.11;
const EXIT_LEN = 0.08;
const LAST_EXIT = 0.84;            // line 3 + floor line leave
const SET_OUT = [0.885, 0.985];    // set steps down off-screen

// geometry, in source pixels. The chef/jar boxes themselves are sized in 3-cook.css:
//   chef  = 756x1492 at 1.15 counter-px per px, left 22, waist cut at counter y 221
//   jars  = 1490x1007 at 0.52, left 700, bases on the counter top at y 300
const JARS = { w: 1490, h: 1007 };
// jar-image pixels: cork caps (x0,y0,x1,y1), tag label centres
const CORKS = [[72, 410, 354, 494], [526, 2, 880, 96], [1079, 150, 1394, 236]];
const TAGS = [
  { x: 211, y: 772, word: 'evals' },   // small jar of gears
  { x: 706, y: 500, word: 'agents' },  // tall jar, the biggest tag
  { x: 1240, y: 590, word: 'taste' },  // blueberries
];
const POP_ORDER = [0, 1, 2];           // jar that pops on beat 1, 2, 3

const pct = (v, of) => `${((v / of) * 100).toFixed(3)}%`;

export default {
  id: 'cook',
  crumb: '## how i work',

  mount(ctx) {
    const { el, rng } = ctx.utils;
    const root = ctx.root;
    const src = (id) => ctx.asset(id).src;
    const img = (id, cls) => { const i = document.createElement('img'); i.src = src(id); i.alt = ''; i.className = cls; i.decoding = 'async'; return i; };

    // ---- wall shadows: a twin of the set, clipped to the wall above the horizon
    const shadowLayer = el('div', 'ck-shadows');
    const sSet = el('div', 'ck-set ck-set--shadow');
    const sChefClip = el('div', 'ck-chefclip');
    const sChef = el('div', 'ck-chef');
    sChef.appendChild(img('a-people/chef', 'ck-fill ck-shadowimg'));
    sChefClip.appendChild(sChef);
    const sCounter = el('div', 'ck-counter');
    sCounter.appendChild(img('e-kitchen/counter', 'ck-fill ck-shadowimg'));
    const sJars = el('div', 'ck-jars');
    sJars.appendChild(img('e-kitchen/jars', 'ck-fill ck-shadowimg'));
    sSet.append(sChefClip, sCounter, sJars);
    shadowLayer.appendChild(sSet);

    // ---- the set
    const set = el('div', 'ck-set');
    const floorShadow = el('div', 'ck-floorshadow');

    const chefClip = el('div', 'ck-chefclip');
    const chef = el('div', 'ck-chef');
    chef.appendChild(img('a-people/chef', 'ck-fill'));
    chefClip.appendChild(chef);

    const counter = el('div', 'ck-counter');
    counter.appendChild(img('e-kitchen/counter', 'ck-fill'));

    const mouth = el('div', 'ck-mouth');
    const spoon = el('div', 'ck-chef');
    spoon.appendChild(img('a-people/chef', 'ck-fill ck-spoonband'));
    mouth.appendChild(spoon);

    const jars = el('div', 'ck-jars');
    const jarShadows = el('div', 'ck-jarshadows');
    const jarBase = img('e-kitchen/jars', 'ck-fill ck-jarbase');
    jars.append(jarShadows, jarBase);
    // holes where the corks are (evenodd), so a lifted cork leaves the neck open
    const P = (x, y) => `${pct(x, JARS.w)} ${pct(y, JARS.h)}`;
    let poly = ['0% 0%', '100% 0%', '100% 100%', '0% 100%', '0% 0%'];
    for (const [x0, y0, x1, y1] of CORKS) poly.push(P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1), P(x0, y0), '0% 0%');
    jarBase.style.clipPath = `polygon(evenodd, ${poly.join(', ')})`;
    const corks = CORKS.map(([x0, y0, x1, y1]) => {
      const c = el('div', 'ck-cork');
      c.style.left = pct(x0, JARS.w); c.style.top = pct(y0, JARS.h);
      c.style.width = pct(x1 - x0, JARS.w); c.style.height = pct(y1 - y0, JARS.h);
      const i = img('e-kitchen/jars', 'ck-corkimg');
      i.style.width = pct(JARS.w, x1 - x0); i.style.height = pct(JARS.h, y1 - y0);
      i.style.left = `-${pct(x0, x1 - x0)}`; i.style.top = `-${pct(y0, y1 - y0)}`;
      c.appendChild(i);
      jars.appendChild(c);
      return c;
    });
    const labels = TAGS.map((t) => {
      const l = el('span', 'ck-label');
      l.textContent = t.word;
      l.style.left = pct(t.x, JARS.w); l.style.top = pct(t.y, JARS.h);
      jars.appendChild(l);
      return l;
    });

    // steam blobs, born at the pot mouth
    const steam = el('div', 'ck-steam');
    const r = rng(33);
    const blobs = Array.from({ length: 30 }, (_, i) => {
      const b = el('i', 'ck-puff');
      steam.appendChild(b);
      return { node: b, off: i / 30, dx: (r() - 0.5) * 220, wob: r() * 6.28, sz: 0.55 + r() * 0.7, sp: 0.85 + r() * 0.35 };
    });

    set.append(floorShadow, chefClip, counter, mouth, jars, steam);

    // ---- steam words (stage coords, upper-left)
    const say = el('div', 'ck-say');
    const lines = LINES.map((text) => {
      const line = el('p', 'ck-line');
      const words = text.split(' ').map((w, i, a) => {
        const s = el('span', 'ck-w');
        s.textContent = w;
        line.appendChild(s);
        if (i < a.length - 1) line.appendChild(document.createTextNode(' '));
        return s;
      });
      say.appendChild(line);
      return { line, words };
    });

    // ---- floor terminal line
    const term = el('p', 'ck-term');
    const caret = el('span', 'ck-caret', '&gt;');
    const typed = el('span', 'ck-typed');
    const cursor = el('span', 'ck-cursor');
    term.append(caret, document.createTextNode(' '), typed, cursor);

    root.append(shadowLayer, set, say, term);

    Object.assign(ctx, {
      ck: {
        set, sSet, chef, spoon, sChef, counter, sCounter, floorShadow,
        jars, sJars, corks, labels, steam, blobs, lines, term, typed, cursor,
        intensity: 0, lean: 0,
      },
    });
  },

  update(p, ctx) {
    const { seg, steps, steppedSpring, easeOut, easeInOut, clamp, typeInto } = ctx.utils;
    const k = ctx.ck;

    // ---------- the set pops in, then steps out
    const out = seg(p, SET_OUT[0], SET_OUT[1]);
    const outS = steps(out, 7);
    // little hop up, then a drop (stop-motion ease-in)
    const outY = out <= 0 ? 0 : outS < 0.2 ? -40 * Math.sin(outS / 0.2 * Math.PI) : Math.pow((outS - 0.2) / 0.8, 2) * 2700;
    const setT = `translate3d(0, calc(var(--c) * ${outY.toFixed(1)}), 0)`;
    k.set.style.transform = setT;
    k.sSet.style.transform = setT;
    const gone = p <= 0.005 || p >= SET_OUT[1];
    k.set.style.visibility = k.sSet.style.visibility = gone ? 'hidden' : 'visible';

    // counter: drops in from above with a stepped spring
    const cIn = steppedSpring(seg(p, 0.015, 0.085), 8);
    const cY = (1 - cIn) * -1400;
    const cT = `translate3d(0, calc(var(--c) * ${cY.toFixed(1)}), 0)`;
    k.counter.style.transform = k.sCounter.style.transform = cT;
    k.counter.style.opacity = cIn > 0 ? 1 : 0;
    k.sCounter.style.opacity = cIn > 0 ? 1 : 0;
    k.floorShadow.style.opacity = clamp(cIn);
    // mouth overlay moves with the counter
    k.spoon.parentNode.style.transform = cT;

    // chef: rises from behind the counter
    const hIn = steppedSpring(seg(p, 0.055, 0.125), 8);
    const rise = (1 - hIn) * 1750;

    // toque bounce on every beat change: decaying stepped wobble
    let d = 0;
    for (const f of [0.055, ...FORM]) {
      const t = seg(p, f + 0.01, f + 0.075);
      if (t > 0 && t < 1) { const s = steps(t, 6); d += Math.sin(s * Math.PI * 3) * (1 - s); }
    }
    const sy = 1 + d * 0.045, sx = 1 - d * 0.025;
    // stirring: a slow stepped sway driven by p (8 frames per stir)
    const stir = Math.sin(p * 12 * Math.PI * 2);   // continuous stir sway
    const stirX = stir * 7;
    const rot = stir * 0.5;
    const chefT = `translate3d(calc(var(--c) * ${stirX.toFixed(1)}), calc(var(--c) * ${rise.toFixed(1)}), 0) rotate(${rot.toFixed(2)}deg) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
    k.chef.style.transform = k.spoon.style.transform = k.sChef.style.transform = chefT;
    k.chef.style.opacity = k.spoon.style.opacity = k.sChef.style.opacity = hIn > 0 ? 1 : 0;

    // jars: drop onto the counter one after another (one image → do it as a whole,
    // landing with a squash)
    const jIn = steppedSpring(seg(p, 0.085, 0.15), 8);
    const jY = (1 - jIn) * -900;
    const jT = `translate3d(0, calc(var(--c) * ${jY.toFixed(1)}), 0)`;
    k.jars.style.transform = k.sJars.style.transform = jT;
    k.jars.style.opacity = k.sJars.style.opacity = jIn > 0 ? 1 : 0;

    // cork pops, one per beat
    POP_ORDER.forEach((jar, i) => {
      const t = seg(p, FORM[i] + 0.012, FORM[i] + 0.075);
      const s = steps(t, 7);
      const up = t > 0 && t < 1 ? Math.sin(s * Math.PI) : 0;
      const tilt = t > 0 && t < 1 ? Math.sin(s * Math.PI * 2) * (1 - s) : 0;
      k.corks[jar].style.transform = `translate3d(0, ${(-up * 70).toFixed(1)}%, 0) rotate(${(tilt * 14 * (jar === 1 ? -1 : 1)).toFixed(1)}deg)`;
    });
    // a label "inks in" when its jar pops, so the three read as a set by beat 3
    POP_ORDER.forEach((jar, i) => {
      const t = seg(p, FORM[i] + 0.03, FORM[i] + 0.07);
      k.labels[jar].style.opacity = (0.35 + 0.65 * steps(t, 4)).toFixed(2);
    });

    // ---------- steam intensity (tick() drifts the puffs in real time)
    k.intensity = seg(p, 0.1, 0.18) * (1 - seg(p, 0.8, 0.885));
    // during formation the plume leans toward the words
    let lean = 0;
    FORM.forEach((f) => { lean = Math.max(lean, Math.sin(seg(p, f - 0.02, f + FORM_LEN + 0.04) * Math.PI)); });
    k.lean = lean;
    k.leanScale = ctx.isMobile() ? 0.3 : 1;
    k.steam.style.opacity = k.intensity.toFixed(3);
    if (!k.ticked) this.tick(0, ctx);

    // ---------- the principles form out of the steam
    k.lines.forEach(({ line, words }, i) => {
      const f = FORM[i];
      const exitAt = i < 2 ? FORM[i + 1] - 0.05 : LAST_EXIT;
      const ex = easeInOut(seg(p, exitAt, exitAt + EXIT_LEN));
      const n = words.length;
      words.forEach((w, j) => {
        const a = f + (j / n) * FORM_LEN * 0.5;
        const t = seg(p, a, a + FORM_LEN * 0.55);
        const e = easeOut(t);
        const m = 1 - e;
        w.style.transform = `translate3d(calc(var(--ck-vx) * ${(m * 0.75).toFixed(3)}), calc(var(--ck-vy) * ${(m * 0.75).toFixed(3)}), 0) scale(${(0.55 + 0.45 * e).toFixed(3)})`;
        w.style.opacity = clamp(t * 2.2).toFixed(3);
        w.style.filter = `blur(${(12 * m).toFixed(2)}px)`;
      });
      line.style.transform = `translate3d(0, calc(var(--u) * ${(-5 * ex).toFixed(2)}), 0)`;
      line.style.opacity = (1 - ex).toFixed(3);
      line.style.filter = ex > 0 ? `blur(${(10 * ex).toFixed(2)}px)` : 'none';
      line.style.visibility = p < f || ex >= 1 ? 'hidden' : 'visible';
    });

    // ---------- floor terminal line types in during the last beat
    const tp = seg(p, FORM[2] + 0.04, 0.8);
    typeInto(k.typed, BOTTOM, tp);
    const tOut = seg(p, LAST_EXIT, LAST_EXIT + 0.06);
    k.term.style.opacity = tp > 0 ? (1 - tOut).toFixed(3) : 0;
    k.term.style.transform = `translate3d(0, ${(tOut * 12).toFixed(1)}px, 0)`;
  },

  tick(time, ctx) {
    const k = ctx.ck;
    k.ticked = true;
    if (k.intensity <= 0) return;
    for (const b of k.blobs) {
      const ph = (time * 0.11 * b.sp + b.off) % 1;
      const lean = 0.45 + 0.55 * k.lean;
      const y = 10 - ph * 880;
      const x = 330 + b.dx * (0.3 + ph * 0.8) - lean * (k.leanScale ?? 1) * Math.pow(ph, 1.4) * 900 + Math.sin(time * 1.3 + b.wob + ph * 5) * 34;
      const s = b.sz * (0.35 + ph * 1.8);
      const o = Math.sin(Math.min(1, ph * 3) * Math.PI * 0.5) * Math.pow(1 - ph, 1.3);
      b.node.style.transform = `translate3d(calc(var(--c) * ${x.toFixed(1)}), calc(var(--c) * ${y.toFixed(1)}), 0) scale(${s.toFixed(3)})`;
      b.node.style.opacity = o.toFixed(3);
    }
  },

  leave(ctx) { ctx.ck.ticked = false; },
};

