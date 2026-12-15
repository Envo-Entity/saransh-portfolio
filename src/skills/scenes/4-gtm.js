// Skill scene 4: gtm engineering (global 0.545–0.715, words left). Contract: src/skills/scenes/README.md
//
// Outbound as a machine: signals in, paper planes out. Saransh's painted outbound machine
// (i-skills/outbound-machine): a cream-enamel body with three open bays and a belt through them.
//   infeed · prospect cards ride in from the left edge of the screen on a long belt.
//   bay 1  · find a buying signal: the brass lamp sweeps each card. A signal gets an orange tag;
//            no signal gets a `no signal` stamp and the card is pushed off the back of the belt.
//   bay 2  · write it in your voice: a pen comes down and writes one line on the card, then an
//            envelope drops over the card and swallows it.
//   bay 3  · send it from your own mailbox: the envelope folds into a paper plane (plane-1 → plane-2)
//            and shoots up into the body; the plane comes out of the brass chute's mouth and flies a
//            long arc across the open wall (phones: up and off to the left).
// The belt indexes: move one bay, stop, every bay works, move again. The cycles get shorter as
// the machine warms up, so by the end several planes are in the air at once.
//
// Layers: the machine is drawn twice. The back copy is whole (dark bay interiors); the front copy
// has the bay interiors cut out. Cards, envelopes and the pen ride between them, so they read as
// inside a bay and pass behind the body between bays. The sky (planes in flight) sits above the
// machine, and a third copy cut to just the brass chute sits above the sky, so a plane starts
// hidden inside the chute and rises out of its open top. (No clip-path on the sky: too costly.)
// Every frame is a pure function of local p (scrolling up exactly undoes scrolling down).
import './4-gtm.css';
import { skillText, showBox, el } from '../shared.js';
import { clamp, lerp, seg, spring, easeOut, easeInOut, rng, typeInto } from '../../core/utils.js';

// ---------------------------------------------------------------------------------------------
// Prospects (obviously generic) and the one line written to each, in your voice
// ---------------------------------------------------------------------------------------------
const PROSPECTS = [
  { name: 'kettle & co.', sig: 'just raised', line: 'congrats, kettle.' },
  { name: 'a bakery in rathmines' },
  { name: 'a 12-person agency', sig: 'hiring sdrs', line: 'saw the job post.' },
  { name: 'tin roof ltd', sig: 'switched crm', line: 'new crm. brave.' },
  { name: 'blue door studio' },
  { name: 'a fintech in leeds', sig: 'just raised', line: 'big news. nice.' },
  { name: 'a gym in hackney', sig: 'hiring sdrs', line: 'growing the team?' },
  { name: 'a dentist in cork', sig: 'switched crm', line: 'settling in okay?' },
  { name: 'a saas in shoreditch', sig: 'just raised', line: 'nice round.' },
  { name: 'a recruiter in soho', sig: 'hiring sdrs', line: 'busy quarter?' },
  { name: 'a print shop in derry', sig: 'switched crm', line: 'new crm, new you?' },
];
const LABELS = [
  ['find', 'a buying signal'],
  ['write it', 'in your voice'],
  ['send it', 'from your own mailbox'],
];
const TALLY = ['signals', 'written', 'sent'];

// ---------------------------------------------------------------------------------------------
// The painted machine, measured in px of the trimmed image (1515 × 773)
// ---------------------------------------------------------------------------------------------
const IMG = {
  W: 1515, H: 773, feet: 772, bodyTop: 225,
  bays: [[142, 497], [580, 934], [1018, 1374]], bayTop: 290, bayBot: 593,
  belt: 574,                  // where things stand on the belt inside the bays
  beltBand: [573, 597],       // the belt's dark band where it sticks out of the body
  bulb: [350, 154],           // the lamp's glowing bulb
  beam: [332, 170],           // under the lamp shade, where the beam starts
  shade: [350, 72],           // top of the lamp shade (signal arcs)
  chuteIn: [1290, 170],       // inside the chute: a plane starts here, hidden by the chute's walls
  chute: [[1150, 226], [1150, 180], [1287, 50], [1300, 44], [1432, 44], [1432, 226]],   // the chute, above the body
  tallyY: 634,                // the cream band under the bays
};
const BAYC = IMG.bays.map(([a, b]) => (a + b) / 2);
const PITCH = (BAYC[2] - BAYC[0]) / 2;
const pc = (x, y) => `${(x / IMG.W * 100).toFixed(3)}% ${(y / IMG.H * 100).toFixed(3)}%`;
// front copy: the whole image minus the three bay interiors (evenodd holes)
const CLIP_FRONT = `polygon(evenodd, ${[
  pc(0, 0), pc(IMG.W, 0), pc(IMG.W, IMG.H), pc(0, IMG.H), pc(0, 0),
  ...IMG.bays.flatMap(([a, b]) => [pc(a, IMG.bayTop), pc(b, IMG.bayTop), pc(b, IMG.bayBot), pc(a, IMG.bayBot), pc(a, IMG.bayTop), pc(0, 0)]),
].join(', ')})`;

// ---------------------------------------------------------------------------------------------
// The p map. Cycle k: the belt moves one bay in [a, m], then dwells in [m, b] while the bays
// work. Card j reaches bay 1 in move j: scanned in dwell j, written in j+1, sent in j+2.
// ---------------------------------------------------------------------------------------------
const CYC = [0.085, 0.075, 0.066, 0.058, 0.052, 0.047, 0.043, 0.04, 0.037, 0.035, 0.033, 0.032, 0.032];   // N + 2
const C0 = 0.075;         // first move
const MOVE = 0.36;        // share of a cycle spent moving
const FLIGHT = 0.2;       // a plane's time in the air
const HANDOFF = 0.008;    // from bay 3, up through the body, to the chute
const CY = [];
{ let t = C0; for (const c of CYC) { CY.push({ a: t, m: t + c * MOVE, b: t + c }); t += c; } }
const dw = (k, f) => { const c = CY[k]; return c.m + f * (c.b - c.m); };

const EV = PROSPECTS.map((pr, j) => {
  const pass = !!pr.sig;
  const o = { pass, scanA: dw(j, 0.03), scanB: dw(j, 0.48), verdict: dw(j, 0.5), dropA: dw(j, 0.64) };
  if (pass) Object.assign(o, {
    penDn: dw(j + 1, 0.03), writeA: dw(j + 1, 0.13), writeB: dw(j + 1, 0.58), penUp: dw(j + 1, 0.58),
    envA: dw(j + 1, 0.68), slipA: dw(j + 1, 0.76), slipB: dw(j + 1, 0.97),
    foldA: dw(j + 2, 0), fold2: dw(j + 2, 0.22), crouch: dw(j + 2, 0.44), launch: dw(j + 2, 0.56),
  });
  if (pass) o.fly = o.launch + HANDOFF;
  return o;
});
const PASSES = EV.map((e, j) => (e.pass ? j : -1)).filter((j) => j >= 0);
const T = {
  machine: [0.005, 0.06],   // unfolds up off the floor like a pop-up book
  ext: [0.025, 0.06],       // the infeed draws out to the left edge of the screen
  feed: [0.035, C0],        // the queue of cards rides in from off-screen
  lamp: [0.05, 0.075],      // the lamp flickers on
  labels: [0.055, 0.1], tally: [0.065, 0.1],
  // exit: the lamp goes out, the words un-type, the infeed retracts, the machine folds back down flat
  xLabels: [0.84, 0.872], xTally: [0.845, 0.865], xLamp: [0.845, 0.86], xExt: [0.85, 0.885], xMachine: [0.865, 0.92],
};

// belt move: ease in-out with a small stepper-motor overshoot that settles before the dwell
const moveE = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : easeInOut(t) + 0.3 * Math.sin(Math.PI * t) ** 2 * t ** 3);
const pop = (p, a, d = 0.03) => spring(seg(p, a, a + d));
const bez = (a, b, c, d, t) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; };
const bezD = (a, b, c, d, t) => { const u = 1 - t; return 3 * u * u * (b - a) + 6 * u * t * (c - b) + 3 * t * t * (d - c); };
// a path is a list of cubic segments [{ x:[4], y:[4], t0, t1 }]; t runs 0..1 across all of them
const onPath = (segs, t) => {
  const sg = segs.find((g) => t <= g.t1) || segs[segs.length - 1];
  const u = clamp((t - sg.t0) / (sg.t1 - sg.t0));
  return { x: bez(...sg.x, u), y: bez(...sg.y, u), dx: bezD(...sg.x, u), dy: bezD(...sg.y, u) };
};
const PLANE_NOSE = 27;   // plane-2's nose points 27° above horizontal in the image
const TRAIL = 13;
const FLICKER = [0, 1, 0.15, 0.9, 0.35, 1, 1];   // the lamp coming on

export default {
  id: 'gtm',
  crumb: '## gtm engineering',

  mount(ctx) {
    const s = (ctx.s = {
      text: skillText(ctx, { n: '04', when: '2026', where: 'london', title: 'GTM engineering', line: 'Went deep on GTM and sales, then built No Stress Agents as a product.', proof: 'an agentic sdr · launched nov 2026', side: 'left' }),
      cache: new Map(),
    });
    const rig = (s.rig = el('div', 'g-rig'));
    ctx.root.appendChild(rig);
    const add = (cls, parent = rig, html = '') => { const n = el('div', cls, html); parent.appendChild(n); return n; };
    const img = (cls, id, parent) => {
      const n = el('img', cls); n.src = ctx.asset(id).src; n.alt = ''; n.decoding = 'async'; n.draggable = false;
      parent.appendChild(n); return n;
    };
    const label = (i, parent) => {
      const n = add('g-label', parent, `<span class="g-label__l"><b>${i + 1} ·</b> <span></span></span><span class="g-label__l"><span></span></span>`);
      const [a, b] = n.querySelectorAll('.g-label__l > span');
      return { n, a, b, str: LABELS[i] };
    };

    // ---- floor shadows ----
    s.fshadow = add('g-fshadow');
    s.feetShadows = [0, 1, 2, 3, 4, 5].map(() => add('g-lshadow'));

    // ---- the machine: back copy, what rides inside, front copy with the bays cut out ----
    s.machine = add('g-machine');
    s.mback = img('g-mback', 'i-skills/outbound-machine', s.machine);
    s.inside = add('g-inside', s.machine);
    // station labels, stencilled on the back wall of each bay (phones: on the floor, see below)
    s.bayLabels = [0, 1, 2].map((i) => label(i, s.inside));
    // everything that rides the belt is clipped at the body's top edge, so a plane leaving bay 3
    // disappears up into the machine instead of showing above it
    s.belt = add('g-belt', s.inside);
    s.legs = [add('g-extleg', s.belt), add('g-extleg', s.belt)];
    s.ext = add('g-ext', s.belt);
    s.ribs = add('g-ext__ribs', s.ext);
    s.items = PROSPECTS.map((pr) => {
      const wrap = add('g-item', s.belt);
      const card = add('g-card', wrap, `<span class="g-card__name">${pr.name}</span><i class="g-card__rule"></i>`);
      let line = null, tag = null, stamp = null, env = null, p1 = null, p2 = null;
      if (pr.sig) {
        line = add('g-card__line', card, pr.line);
        tag = add('g-tag', card, `<span>${pr.sig}</span>`);
        env = add('g-env', wrap);
        img('g-env__img', 'd-machine/envelope', env);
        p1 = img('g-p1', 'd-machine/plane-1', wrap);
        p2 = img('g-p2', 'd-machine/plane-2', wrap);
      } else {
        stamp = add('g-stamp', card, 'no signal');
      }
      const dim = add('g-card__dim', card);
      return { wrap, card, line, tag, stamp, dim, env, p1, p2, textW: 0, lineX: 0, lineY: 0 };
    });
    s.penClip = add('g-penclip', s.inside);          // the pen lives in bay 2's column, inside the body
    s.pen = add('g-pen', s.penClip, '<i class="g-pen__rod"></i><i class="g-pen__barrel"></i><i class="g-pen__nib"></i>');
    s.front = img('g-mfront', 'i-skills/outbound-machine', s.machine);
    s.front.style.clipPath = CLIP_FRONT;
    // the lamp: its beam falls from under the shade onto the front of the machine and into bay 1
    s.beam = add('g-beam', s.machine);
    s.beamOrange = add('g-beam g-beam--orange', s.machine);
    s.glow = add('g-glow', s.machine);
    s.glowMint = add('g-glow g-glow--mint', s.machine);
    s.glowOrange = add('g-glow g-glow--orange', s.machine);
    s.arcs = [0, 1, 2].map(() => add('g-arc', s.machine));

    // ---- phones: labels and tallies on the floor under the bays ----
    s.floorLabels = [0, 1, 2].map((i) => label(i, rig));
    s.floorLabels.forEach((l) => l.n.classList.add('g-label--floor'));
    s.tallies = TALLY.map((w) => {
      const n = add('g-tally', rig, `<span class="g-odo"><i>0</i><span class="g-odo__win"><span class="g-odo__col">${'0123456789'.split('').map((d) => `<i>${d}</i>`).join('')}</span></span></span><em>${w}</em>`);
      return { n, col: n.querySelector('.g-odo__col') };
    });

    // ---- the sky: planes in flight and their trails (clipped below the chute's lip) ----
    s.sky = add('g-sky');
    s.flights = PASSES.map((j) => {
      const dots = Array.from({ length: TRAIL }, () => add('g-dot', s.sky));
      const plane = img('g-fly', 'd-machine/plane-2', s.sky);
      return { j, dots, plane, path: null };
    });

    // the chute again, above the sky (see Layers above)
    s.chuteFront = img('g-chute', 'i-skills/outbound-machine', rig);
    s.chuteFront.style.clipPath = `polygon(${IMG.chute.map(([x, y]) => pc(x, y)).join(', ')})`;

    // decode the big images now, so the first frame they appear in doesn't stall
    [s.mback, s.front, ...ctx.root.querySelectorAll('img')].forEach((n) => n.decode?.().catch(() => {}));

    this.layout(ctx);
    addEventListener('film:resize', () => { this.layout(ctx); s.last = -1; this.update(s.p ?? 0, ctx); });
    document.fonts?.ready?.then(() => { this.layout(ctx); s.last = -1; this.update(s.p ?? 0, ctx); });
  },

  // ------------------------------------------------------------------------------------------
  // Layout in px from showBox. Runs on mount, on 'film:resize' and once the fonts are in.
  // Inside the machine, positions are px from the machine image's top-left (image px × m).
  // ------------------------------------------------------------------------------------------
  layout(ctx) {
    const s = ctx.s;
    const b = showBox(ctx, 'left');
    const mob = b.mobile;
    // m: px per image px. Desktop: 54u wide, from 44u (its lamp clears the words). Phones: the body
    // fills the width and the belt stubs bleed off.
    const m = mob ? (b.vw - 10) / (1462 - 52) : 0.0356 * b.u;
    const x0 = mob ? b.vw / 2 - 757 * m : b.fl + 44 * b.u;
    const k = 35.1 * m * (mob ? 1.1 : 1);                  // item unit: a bay is ~10k wide
    const feet = mob ? b.horizon + 2.2 * k : b.horizon + 3.3 * b.u;
    const top = feet - IMG.feet * m;
    const yb = IMG.belt * m;                              // belt line, machine-local
    const W = IMG.W * m;
    const L = (s.L = { m, k, x0, top, feet, yb, W, P: PITCH * m, bx: BAYC.map((x) => x * m), mob });
    ctx.root.style.setProperty('--k', `${k.toFixed(3)}px`);
    ctx.root.classList.toggle('g-mob', mob);
    s.cache.clear();

    const pos = (n, x, y, w, h) => {
      n.style.left = `${x.toFixed(1)}px`; n.style.top = `${y.toFixed(1)}px`;
      if (w != null) n.style.width = `${w.toFixed(1)}px`;
      if (h != null) n.style.height = `${h.toFixed(1)}px`;
    };

    pos(s.machine, x0, top, W, IMG.H * m);
    s.belt.style.clipPath = `inset(${(IMG.bodyTop * m).toFixed(1)}px -4000px -4000px -4000px)`;

    // the infeed: the painted belt continued to the left edge of the screen, on oak legs like the
    // machine's own (tapered, ~60 → 42 image px wide)
    const extL = -x0 - 30;
    const [bt, bb] = IMG.beltBand.map((y) => y * m);
    pos(s.ext, extL, bt, 30 * m - extL, bb - bt);
    L.ribW = 1.15 * k;
    const legX = [-x0 * 0.72, -x0 * 0.3];
    s.legs.forEach((n, i) => pos(n, legX[i] - 31 * m, bb - 2, 62 * m, IMG.feet * m - bb + 2));
    L.legsOn = !mob;

    // floor shadows: one soft band under everything, one under each foot (4 painted + 2 infeed)
    pos(s.fshadow, x0 + 40 * m, feet - 0.75 * k, 1440 * m, 1.3 * k);
    [146, 559, 954, 1367].map((x) => x0 + x * m).concat(legX.map((x) => x0 + x)).forEach((x, i) => {
      pos(s.feetShadows[i], x - 1.9 * k, feet - 0.45 * k, 3.8 * k, 0.9 * k);
    });

    // bay labels: top-left of each bay's back wall
    s.bayLabels.forEach((l, i) => pos(l.n, IMG.bays[i][0] * m + 0.38 * k, IMG.bayTop * m + 0.35 * k));
    // tallies: on the cream band under each bay; phones: on the floor under each bay's label
    s.floorLabels.forEach((l, i) => {
      l.n.style.left = `${(x0 + BAYC[i] * m).toFixed(1)}px`;
      l.n.style.top = `${(feet + 0.75 * k).toFixed(1)}px`;
    });
    const floorTally = feet + 0.75 * k + 2 * 1.32 * Math.max(10, 0.6 * k) + 0.35 * k;
    s.tallies.forEach((t, i) => {
      t.n.style.left = `${(x0 + BAYC[i] * m).toFixed(1)}px`;
      t.n.style.top = `${(mob ? floorTally : top + IMG.tallyY * m).toFixed(1)}px`;
    });

    // the lamp's beam from under the shade into bay 1; sweep angles cover the card
    const [bx, by] = IMG.beam.map((v) => v * m);
    const beamLen = yb - by + 0.2 * k;
    [s.beam, s.beamOrange].forEach((n) => pos(n, bx - 2.4 * k, by, 4.8 * k, beamLen));
    const midY = yb - 2.6 * k - by;
    L.beamA = Math.atan2(bx - (L.bx[0] - 4 * k), midY) * 57.2958;
    L.beamB = -Math.atan2(L.bx[0] + 4 * k - bx, midY) * 57.2958;
    [s.glow, s.glowMint, s.glowOrange].forEach((n) => pos(n, IMG.bulb[0] * m - 2.2 * k, IMG.bulb[1] * m - 2.2 * k, 4.4 * k, 4.4 * k));
    s.arcs.forEach((a) => pos(a, IMG.shade[0] * m - 1.6 * k, IMG.shade[1] * m - 1.6 * k, 3.2 * k, 3.2 * k));

    // the written line on each card, measured so the pen can follow it
    s.items.forEach((it) => {
      if (!it.line) return;
      it.textW = it.line.offsetWidth || 5 * k;
      it.lineX = it.line.offsetLeft;
      it.lineY = it.line.offsetTop + it.line.offsetHeight * 0.78;
    });
    L.cardW = 8.6 * k; L.cardH = 5.2 * k;
    // the pen hangs from inside bay 2's ceiling (clipped to the body); parked fully inside the body
    const clipT = 232 * m, clipL = (IMG.bays[1][0] - 30) * m;
    pos(s.penClip, clipL, clipT, (IMG.bays[1][1] - IMG.bays[1][0] + 60) * m, (IMG.bayBot - 232) * m);
    L.penX = -clipL;
    const sample = s.items.find((it) => it.line);
    L.penTip = yb - L.cardH + (sample ? sample.lineY : 3.6 * k);
    const penTop = (IMG.bayTop - 40) * m;
    pos(s.pen, 0, penTop - clipT, null, L.penTip - penTop);
    L.penPark = L.penTip - IMG.bayTop * m + 1.2 * k;      // raise by this much: the nib is above the bay

    pos(s.chuteFront, x0, top, W, IMG.H * m);

    // flights (screen px), from inside the chute up through its mouth
    const r = rng(7);
    const S = { x: x0 + IMG.chuteIn[0] * m, y: top + IMG.chuteIn[1] * m };
    s.flights.forEach((f, i) => {
      const v = (i * 0.618) % 1, w = (i * 0.382 + 0.3) % 1;
      let segs;
      if (mob) {
        // phones: straight up out of the chute, then a long sweep to the left, off the left edge
        const ey = 282 + v * 56, ex = -0.3 * b.vw;
        segs = [{ x: [S.x, S.x - 0.16 * b.vw, S.x - 0.5 * b.vw, ex], y: [S.y, S.y - 0.8 * (S.y - ey) - 30, ey - 34 - 20 * w, ey], t0: 0, t1: 1 }];
      } else {
        // desktop: up out of the chute, banking left across the open wall to a peak at y ≈ 120–180,
        // then on to the left, shrinking into the distance
        const ay = Math.max(b.y + (0.04 + 0.12 * v) * b.h, 80 + 4.3 * k);   // peaks clear the nav
        const ax = x0 + (0.4 + 0.22 * w) * W;
        const ex = Math.max(ax - (0.3 + 0.12 * v) * W, b.fl + 47 * b.u + 4 * k), ey = ay + (0.12 + 0.1 * w) * (S.y - ay);
        segs = [
          { x: [S.x, S.x - 0.16 * W, ax + 0.3 * W, ax], y: [S.y, ay + 0.3 * (S.y - ay), ay - 0.015 * W, ay], t0: 0, t1: 0.55 },
          { x: [ax, ax - 0.18 * W, ex + 0.12 * W, ex], y: [ay, ay + 0.009 * W, ey - 0.03 * W, ey], t0: 0.55, t1: 1 },
        ];
      }
      f.path = { segs, wob: 0.6 + r() * 0.8, ph: r() * 6.28 };
      f.dots.forEach((d, n) => {
        const q = onPath(segs, (n + 0.5) / TRAIL);
        d.style.transform = `translate3d(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px, 0) rotate(${(Math.atan2(q.dy, q.dx) * 57.2958).toFixed(1)}deg)`;
      });
    });
  },

  update(p, ctx) {
    const s = ctx.s;
    s.text.update(p);
    s.p = p;
    if (p === s.last || !s.L) return;
    s.last = p;
    const L = s.L, k = L.k, mob = L.mob;
    const set = (n, prop, v) => {
      let c = s.cache.get(n);
      if (!c) s.cache.set(n, (c = {}));
      if (c[prop] !== v) { c[prop] = v; n.style[prop] = v; }
    };
    const op = (n, v) => set(n, 'opacity', v <= 0.001 ? '0' : v >= 0.999 ? '1' : v.toFixed(3));
    const tf = (n, v) => set(n, 'transform', v);
    const px = (v) => `${v.toFixed(2)}px`;
    const X = (r) => easeInOut(seg(p, r[0], r[1]));                 // exit helper (0 → 1)

    set(s.rig, 'visibility', p > 0.002 && p < 0.995 ? 'visible' : 'hidden');

    // ---------------- the machine unfolds up off the floor, and folds back down at the end ----------------
    const mIn = seg(p, ...T.machine);
    const mOut = X(T.xMachine);
    const fold = mOut > 0 ? 88 * mOut * mOut : 88 * (1 - spring(mIn, 6, 10));
    const mT = `perspective(${px(60 * k)}) rotateX(${fold.toFixed(2)}deg)`;
    const mO = mOut > 0 ? 1 - seg(mOut, 0.75, 1) : clamp(mIn * 14);
    tf(s.machine, mT); op(s.machine, mO);
    tf(s.chuteFront, mT); op(s.chuteFront, mO);
    // its shadows go with it: as tall as it stands (folded flat = no shadow)
    const stand = clamp(Math.cos(fold * Math.PI / 180)) * mO;
    op(s.fshadow, stand);

    // ---------------- the belt (one number drives it) ----------------
    let moves = 0, lean = 0;
    for (const c of CY) {
      const t = seg(p, c.a, c.m);
      moves += moveE(t);
      if (t > 0 && t < 1) lean = -3.2 * Math.sin(2 * Math.PI * t);
    }
    const B = moves * L.P;
    const extOut = X(T.xExt);
    const extIn = easeOut(seg(p, ...T.ext)) * (1 - extOut);
    tf(s.ext, `scaleX(${extIn.toFixed(4)})`);
    tf(s.ribs, `translate3d(${px((B % L.ribW) - L.ribW)}, 0, 0)`);
    const legT = s.legs.map((n, i) => {
      const t = L.legsOn ? spring(seg(p, T.ext[0] + 0.012 + i * 0.006, T.ext[1] + 0.006 + i * 0.006)) * (1 - extOut) : 0;
      tf(n, `scaleY(${t.toFixed(3)})`);
      op(n, clamp(t * 3));
      return t;
    });
    // each leg's shadow appears as its leg reaches the floor
    s.feetShadows.forEach((n, i) => op(n, i < 4 ? stand : clamp((legT[i - 4] - 0.7) / 0.3)));

    // ---------------- labels and tallies ----------------
    const labels = mob ? s.floorLabels : s.bayLabels;
    (mob ? s.bayLabels : s.floorLabels).forEach((l) => op(l.n, 0));
    labels.forEach((l, i) => {
      const a = T.labels[0] + i * 0.012;
      const t = seg(p, a, a + 0.035) * (1 - seg(p, T.xLabels[0] + (2 - i) * 0.006, T.xLabels[1] - i * 0.006));
      const n1 = l.str[0].length, n2 = l.str[1].length;
      typeInto(l.a, l.str[0], clamp(t * (n1 + n2) / n1));
      typeInto(l.b, l.str[1], clamp((t * (n1 + n2) - n1) / n2));
      op(l.n, t > 0 ? 1 : 0);
    });
    const tallyIn = seg(p, ...T.tally);
    const counts = [0, 0, 0];
    for (const j of PASSES) {
      const e = EV[j];
      counts[0] += pop(p, e.verdict, 0.02);
      counts[1] += pop(p, e.writeB, 0.02);
      counts[2] += pop(p, e.fly + 0.06 * FLIGHT, 0.02);    // when the plane clears the chute's mouth
    }
    s.tallies.forEach((t, i) => {
      const a = spring(seg(p, T.tally[0] + i * 0.008, T.tally[1] + i * 0.008));
      op(t.n, clamp(tallyIn * 3) * (1 - X(T.xTally)));
      tf(t.n, `translate3d(0, ${px((1 - a) * 0.5 * k)}, 0)`);
      tf(t.col, `translate3d(0, ${(-counts[i] * 10).toFixed(3)}%, 0)`);
    });

    // ---------------- items ----------------
    // the queue rides in from off-screen during the enter, then indexes with the belt
    const feed = -(1 - easeOut(seg(p, ...T.feed))) * (L.x0 + L.bx[0] - L.P + L.cardW);
    let scanJ = -1;
    s.items.forEach((it, j) => {
      const e = EV[j];
      // where on the line: <0 = the infeed, 0 = bay 1, 1 = bay 2, 2 = bay 3
      const lim = e.pass ? 2 : 0, raw = moves - j - 1;
      const idx = Math.min(raw, lim);
      let x = L.bx[0] + idx * L.P + feed;
      const gone = (e.pass && p >= e.fly) || (!e.pass && p >= e.dropA + 0.04) || p < T.feed[0] || L.x0 + x + L.cardW < -4;
      if (gone) { op(it.wrap, 0); return; }
      let y = L.yb, rot = raw < lim ? lean : 0;          // cards riding the belt lean as it starts and stops

      // bay 1: scan, then a tag, or a stamp and off the back of the belt
      if (p >= e.scanA - 0.004 && p < e.dropA + 0.01) scanJ = j;
      if (e.pass) {
        const t = pop(p, e.verdict, 0.018);
        op(it.tag, clamp(t * 4));
        tf(it.tag, `rotate(${(4 + (1 - t) * -24).toFixed(2)}deg) scale(${t.toFixed(3)})`);
      } else {
        const t = seg(p, e.verdict, e.verdict + 0.014);
        op(it.stamp, clamp(t * 3) * 0.9);
        tf(it.stamp, `rotate(-8deg) scale(${(1.6 - 0.6 * easeOut(t)).toFixed(3)})`);
        // pushed off the back of the belt: it slides away from us into the dark of the bay
        const f = seg(p, e.dropA, e.dropA + 0.04);
        if (f > 0) {
          const back = easeInOut(f);
          x = L.bx[0];
          y += -back * 0.5 * k;
          rot = 0;
          op(it.dim, 0.75 * back);
          op(it.card, 1 - seg(f, 0.6, 1));
          tf(it.card, `scale(${(1 - 0.3 * back).toFixed(3)})`);
        } else { op(it.dim, 0); op(it.card, 1); tf(it.card, 'none'); }
      }

      if (e.pass) {
        // bay 2: the pen writes the line; an envelope drops over the card and swallows it
        const w = seg(p, e.writeA, e.writeB);
        op(it.line, w > 0 ? 1 : 0);
        set(it.line, 'clipPath', `inset(-30% ${((1 - w) * 100).toFixed(2)}% -30% -4%)`);
        const ed = seg(p, e.envA, e.envA + 0.012);
        const envY = (1 - spring(ed, 7, 12)) * -7 * k;
        const slip = easeInOut(seg(p, e.slipA, e.slipB));
        const cardOn = slip < 1;
        op(it.card, cardOn ? 1 : 0);
        if (cardOn) tf(it.card, `scaleY(${(1 - slip).toFixed(3)})`);
        // bay 3: each fold is a squash and a pop: envelope → plane-1 → plane-2
        const f1 = seg(p, e.foldA, e.foldA + 0.014);
        const f2 = seg(p, e.fold2, e.fold2 + 0.014);
        const sq1 = easeInOut(seg(f1, 0, 0.38)), sq2 = easeInOut(seg(f2, 0, 0.38));
        const sw1 = seg(f1, 0.3, 0.42), sw2 = seg(f2, 0.3, 0.42);
        op(it.env, ed > 0 ? clamp(ed * 6) * (1 - sw1) : 0);
        tf(it.env, `translate3d(0, ${px(envY)}, 0) scale(${(1 + 0.06 * sq1).toFixed(3)}, ${(1 - 0.38 * sq1).toFixed(3)})`);
        const s1 = spring(seg(f1, 0.3, 1), 7, 13), s2 = spring(seg(f2, 0.3, 1), 7, 13);
        op(it.p1, sw1 * (1 - sw2));
        tf(it.p1, `scale(${(0.78 + 0.22 * s1 + 0.05 * sq2).toFixed(3)}, ${(0.66 + 0.34 * s1 - 0.3 * sq2).toFixed(3)})`);
        // crouch, then shoot straight up into the body (the chute takes it from there)
        const cr = seg(p, e.crouch, e.launch);
        const up = seg(p, e.launch, e.fly);
        op(it.p2, sw2);
        tf(it.p2, `translate3d(0, ${px(cr * 0.25 * k - up * up * 14 * k)}, 0) rotate(${(-16 * easeOut(up)).toFixed(2)}deg) scale(${(0.78 + 0.22 * s2 + cr * 0.03).toFixed(3)}, ${(0.66 + 0.34 * s2 - cr * 0.08 + up * 0.08).toFixed(3)})`);
      }
      op(it.wrap, 1);
      tf(it.wrap, `translate3d(${px(x)}, ${px(y)}, 0) rotate(${rot.toFixed(2)}deg)`);
    });

    // ---------------- bay 1: the lamp ----------------
    const fl = seg(p, ...T.lamp);
    const lampOn = (fl >= 1 ? 1 : fl > 0 ? FLICKER[Math.floor(fl * FLICKER.length)] : 0) * (1 - X(T.xLamp));
    let beamO = 0, beamOr = 0, ang = 0, glowM = 0, glowO = 0;
    if (scanJ >= 0) {
      const e = EV[scanJ];
      ang = lerp(L.beamA, L.beamB, easeInOut(seg(p, e.scanA, e.scanB)));
      beamO = clamp(seg(p, e.scanA - 0.004, e.scanA + 0.006)) * (1 - seg(p, e.verdict + 0.002, e.verdict + 0.012));
      glowM = beamO;
      if (e.pass) {
        beamOr = seg(p, e.verdict - 0.005, e.verdict) * (1 - seg(p, e.verdict + 0.004, e.verdict + 0.014));
        glowO = clamp(seg(p, e.verdict - 0.004, e.verdict) * (1 - seg(p, e.dropA, e.dropA + 0.016)));
      }
    }
    op(s.beam, beamO * (1 - beamOr));
    op(s.beamOrange, beamOr);
    tf(s.beam, `rotate(${ang.toFixed(2)}deg)`);
    tf(s.beamOrange, `rotate(${ang.toFixed(2)}deg)`);
    op(s.glow, lampOn * 0.6);
    op(s.glowMint, glowM * (1 - glowO));
    op(s.glowOrange, glowO);
    let arcT = [0, 0, 0];
    for (const j of PASSES) {
      const v = EV[j].verdict;
      if (p < v || p > v + 0.05) continue;
      arcT = arcT.map((_, i) => seg(p, v + i * 0.006, v + i * 0.006 + 0.026));
    }
    s.arcs.forEach((a, i) => {
      const t = arcT[i];
      op(a, t > 0 && t < 1 ? Math.sin(t * Math.PI) : 0);
      tf(a, `rotate(-45deg) scale(${(0.35 + 0.9 * t).toFixed(3)})`);
    });

    // ---------------- bay 2: the pen (parked inside the body until a card is waiting) ----------------
    const rest = L.bx[1] - L.cardW / 2;
    let cx = rest, down = 0, wob = 0;
    for (const j of PASSES) {
      const e = EV[j], it = s.items[j];
      if (p < e.penDn) break;
      const w = seg(p, e.writeA, e.writeB);
      cx = rest + it.lineX + w * it.textW;
      down = seg(p, e.penDn, e.writeA) * (1 - seg(p, e.penUp, e.envA));
      wob = w > 0 && w < 1 ? Math.sin(w * 46) * 0.08 * k : 0;
    }
    tf(s.pen, `translate3d(${px(cx + L.penX)}, ${px(-(1 - easeInOut(down)) * L.penPark + wob)}, 0) rotate(${(4 - 2 * down).toFixed(2)}deg)`);

    // ---------------- the sky: planes out of the chute, and their trails ----------------
    s.flights.forEach((f) => {
      const e = EV[f.j];
      const tau = seg(p, e.fly, e.fly + FLIGHT);
      const live = tau > 0 && tau < 1;
      const tt = 1 - Math.pow(1 - tau, 1.25);
      f.dots.forEach((d, n) => {
        const age = tt - (n + 0.5) / TRAIL;
        op(d, live && age > 0 ? 0.6 * clamp(1 - age / 0.28) * (mob ? 1 : 1 - seg(tt, 0.8, 1)) : 0);
      });
      op(f.plane, live ? (mob ? 1 : 1 - seg(tt, 0.86, 1)) : 0);
      if (!live) return;
      const q = onPath(f.path.segs, tt);
      const head = Math.atan2(q.dy, q.dx);
      // the plane rolls as it turns: flipped about its own nose line when it heads left
      const c = Math.cos(head);
      const roll = clamp(c * 4, -1, 1);
      const sy = (Math.abs(roll) < 0.16 ? 0.16 * Math.sign(roll || 1) : roll) * (0.92 + 0.08 * Math.cos(tt * 9 * f.path.wob + f.path.ph));
      const grow = 0.32 + 0.68 * easeOut(clamp(tt / 0.16));
      const sc = mob ? grow : grow * (tt > 0.5 ? 1 - 0.66 * Math.pow((tt - 0.5) / 0.5, 1.3) : 1 + 0.06 * Math.sin(tt * Math.PI));
      const a = head * 57.2958 + Math.sin(tt * 11 * f.path.wob + f.path.ph) * 3 * tt;
      tf(f.plane, `translate3d(${px(q.x)}, ${px(q.y)}, 0) rotate(${a.toFixed(2)}deg) scaleY(${sy.toFixed(3)}) rotate(${PLANE_NOSE}deg) scale(${sc.toFixed(3)})`);
    });
  },
};
