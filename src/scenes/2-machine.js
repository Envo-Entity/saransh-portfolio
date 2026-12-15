// Scene 2: The machine (global 0.35–0.65). His body of work as a crank-driven product line.
// Owner: machine scene agent. Only edit this file and 2-machine.css.
// Contract: see src/scenes/README.md
//
// ONE number drives the machine: `steps` (integer crank ticks, 24 per turn). From it:
//   crank angle  θ = -steps · 15°            (crank is bolted to the big gear's axle)
//   big gear     θ
//   small gear   -2θ + phase                 (24 → 12 teeth, opposite direction, phase-locked mesh)
//   belt offset  B = small-gear angle · roller radius   (small gear is the belt's drive sprocket)
//   object x     dropX + B − B_at_drop        (objects ride the belt)
//   hand         follows the crank handle tip (translate only, ± a few degrees of wrist tilt)
// While an object is under the press, `steps` is constant, so nothing on the line moves.
import './2-machine.css';

// ---------------------------------------------------------------------------------------------
// Pixel facts, measured with sharp on the source images (see shots/machine/an*.mjs)
// ---------------------------------------------------------------------------------------------
const CAB = {
  W: 1511, H: 1005,
  feet: 994,            // bottom of the wooden feet
  belt: 629,            // top of the conveyor surface inside the hatch
  bodyL: 262, bodyR: 1242,   // cabinet body sides (the drawn stub belts outside these are clipped off)
  stampX: 755,          // centre of the press plate
};
const pc = (x, y) => `${(x / CAB.W * 100).toFixed(3)}% ${(y / CAB.H * 100).toFixed(3)}%`;
const ring = (pts) => pts.map(([x, y]) => pc(x, y));
// Base cabinet: body only (no stub belts), with two holes: the press (flange + plate, it is
// redrawn as a moving copy) and the drawn belt inside the hatch (the real moving belt shows there).
const HOLE_PRESS = [[693, 429], [817, 429], [817, 459], [884, 459], [884, 523], [626, 523], [626, 459], [693, 459]];
const HOLE_BELT = [[520, 628], [986, 628], [986, 679], [520, 679]];
const O = [CAB.bodyL, 0];
const CLIP_BASE = `polygon(evenodd, ${[
  ...ring([O, [CAB.bodyR, 0], [CAB.bodyR, CAB.H], [CAB.bodyL, CAB.H], O]),
  ...ring([...HOLE_PRESS, HOLE_PRESS[0], O]),
  ...ring([...HOLE_BELT, HOLE_BELT[0], O]),
].join(', ')})`;
// The press: thin column, collar, lower column, bolt flange and plate. Translated as one piece.
const CLIP_PRESS = `polygon(${ring([
  [723, 220], [786, 220], [786, 325], [797, 325], [797, 429], [817, 429], [817, 461], [882, 461],
  [882, 520], [628, 520], [628, 461], [693, 461], [693, 429], [713, 429], [713, 325], [723, 325],
]).join(', ')})`;
const PRESS_REST = -35;                  // press waits raised (cab px) so products clear it

const GEAR = { bigPitch: 435, smallPitch: 385, centre: 660 }; // px of the 1024 images
const SMALL_RATIO = 0.565;               // small image size / big image size → pitch radii 2:1
const CRANK_GRIP = (870 - 510.5) / 1024; // wooden grip centre, from the hub, × crank size
const HAND = { w: 1279, h: 619, gx: 1000, gy: 315 }; // grip point between fingers and thumb
const SEAL = { x: 485 / 992, y: 415 / 717 };

// Products, in belt order. h = height in cabinet px (the press gap is 146 px when raised).
const ITEMS = [
  { id: 'recycle', h: 112, logo: 'envo', url: 'https://envo.club', name: 'envo climate', line: '— rewards app for climate action.', meta: '2024 · <a class="m-link" href="https://bevisioneers.world/profile/saransh-hasija" target="_blank" rel="noopener">beVisioneers fellow</a>', stamp: '2024' },
  { id: 'blueberry', h: 120, logo: 'gud', url: 'https://gudforus.com', name: 'gud for us', line: "— scan a label, know what's in it.", meta: 'idea → app store in ~2 months', stamp: '2026' },
  { id: 'bell', h: 120, logo: 'dyuknow', url: 'https://dyuknow.com', name: 'dyuknow', line: '— uber for hospitality staffing.', meta: '', stamp: 'shipped' },
  { id: 'envelope', h: 108, logo: 'ns', url: 'https://nostressagents.com', name: 'no stress agents', line: '— an agentic SDR.', meta: 'launched nov 2026 · <b class="m-now">← now</b>', stamp: '2026', now: true },
];

// ---------------------------------------------------------------------------------------------
// Layouts in rig units (desktop: 1 = var(--u), y=48.75 is the horizon; mobile: 1 = 1vw, y=168.8)
// ---------------------------------------------------------------------------------------------
const LAYOUTS = {
  d: { cabX: 43.4, cabW: 64, feetY: 47.3, benchTop: 44, benchH: 12.3, sprocketX: 28, G: 16, alpha: -40, S: 18, Hw: 20, sleeve: 40, fly: [128, -16], dropH: 16, exitD: 80 },
  m: { cabX: 10.2, cabW: 100, feetY: 166.3, benchTop: 162.8, benchH: 16, sprocketX: 9, G: 19, alpha: -90, S: 18, Hw: 30, sleeve: 30, fly: [122, 40], dropH: 26, exitD: 240 },
};

function derive(c, asset) {
  const k = c.cabW / CAB.W;
  const cabTop = c.feetY - CAB.feet * k;
  const cabH = CAB.H * k;
  const beltY = cabTop + CAB.belt * k;
  const seatY = beltY + 9 * k;                         // where products rest: inside the belt's top band
  const beltH = 120 * k;
  const rr = beltH / 2;                                 // roller radius = half the belt
  const tile = 1536 * k;
  const Gs = c.G * SMALL_RATIO;
  const small = { x: c.sprocketX, y: beltY + rr, size: Gs, r: Gs * 433 / 1024 };
  const a = c.alpha * Math.PI / 180;
  const Dc = GEAR.centre / 1024 * c.G;
  const big = { x: small.x - Dc * Math.cos(a), y: small.y - Dc * Math.sin(a), size: c.G };
  // mesh phase: a big tooth pointing at the small gear ⇔ a small gap pointing back (teeth at 0° in both images)
  const phase = (((3 * c.alpha + 195) % 30) + 30) % 30;
  const stepB = 2 * (Math.PI / 12) * rr;               // belt travel per 15° crank tick
  const stampX = c.cabX + CAB.stampX * k;
  const items = ITEMS.map((it) => {
    const A = asset(`d-machine/${it.id}`);
    const h = it.h * k;
    return { ...it, src: A.src, h, w: h * A.aspect, hit: 111 + 9 - 0.9 * it.h };
  });
  const maxHalf = Math.max(...items.map((i) => i.w / 2));
  const dropMin = small.x + small.r + maxHalf + 0.4 * (c.cabW / 54);
  const N = Math.floor((stampX - dropMin) / stepB);
  const L = N * stepB;
  return {
    ...c, k, cabTop, cabH, beltY, seatY, beltH, rr, tile, small, big, phase, stepB, stampX, items,
    N, L, dropX: stampX - L,
    gripR: CRANK_GRIP * c.S, Hh: c.Hw * HAND.h / HAND.w,
  };
}

// ---------------------------------------------------------------------------------------------
// The p map (local progress)
// ---------------------------------------------------------------------------------------------
const T = {
  bench: [0.02, 0.07], cab: [0.03, 0.08], gears: [0.045, 0.095], hand: [0.06, 0.105],
  // headline timings: HEADS below
  drop0: 0.095, dropLen: 0.025,
  travel: [[0.125, 0.2], [0.27, 0.35], [0.42, 0.5], [0.57, 0.65]],
  hits: [0.205, 0.355, 0.505, 0.655],
  glow: [0.7, 0.735], fold1: 0.735, fold2: 0.75, fly: [0.76, 0.835],
  copyOut: [0.86, 0.9], exit: [0.885, 0.965],
};
// The headline changes with the belt: Envo first (where it started), then everything since.
// lines: one per desktop line (on phones they wrap freely). in/aside/out are local-p ranges.
const HEADS = [
  { lines: ['I started with something', 'bigger than me'], aside: '…a meaningful one: climate.',
    in: [0.04, 0.085], asideIn: [0.11, 0.15], out: [0.255, 0.27] },
  { lines: ['Then I kept making products,', 'apps and services'], aside: '…and then I go out and sell them.',
    in: [0.272, 0.31], asideIn: [0.39, 0.43], out: T.copyOut },
];
const dropStart = (i) => (i === 0 ? T.drop0 : T.hits[i - 1] + 0.03);

export default {
  id: 'machine',
  crumb: '## what i make',

  mount(ctx) {
    const { el } = ctx.utils;
    const r = ctx.root;
    const s = (ctx.m = { cache: new Map() });
    const img = (cls, src) => { const n = el('img', cls); n.src = src; n.alt = ''; n.decoding = 'async'; n.draggable = false; return n; };
    const src = (id) => ctx.asset(id).src;

    // ---- copy (top-left) ----
    s.copy = el('div', 'm-copy');
    s.heads = HEADS.map((h) => {
      const box = el('div', 'm-head');
      const title = el('h2', 'm-title');
      const words = [];
      h.lines.forEach((line, li) => {
        if (li) title.append(' ', el('br', 'm-br'));
        line.split(' ').forEach((w, wi) => {
          if (wi) title.append(' ');
          const n = el('span', 'w');
          n.textContent = w;
          n.style.display = 'inline-block';
          title.appendChild(n);
          words.push(n);
        });
      });
      words[words.length - 1].appendChild(el('span', 'm-title__dot'));
      const aside = el('p', 'm-aside');
      aside.textContent = h.aside;
      box.append(title, aside);
      s.copy.appendChild(box);
      return { ...h, words, aside };
    });
    r.appendChild(s.copy);

    s.cardsBox = el('div', 'm-cards');
    s.cards = ITEMS.map((it) => {
      const c = el('div', `m-card${it.now ? ' m-card--now' : ''}`, `
        <a class="m-card__head m-head-link" href="${it.url}" target="_blank" rel="noopener" aria-label="${it.name}: open ${it.url.replace('https://', '')}">
          <span class="m-card__icon"><img src="/assets/logos/${it.logo}.webp" alt="" width="128" height="128" decoding="async" onerror="this.parentNode.remove()"></span>
          <span class="m-card__name">${it.name}<span class="m-card__go" aria-hidden="true">↗</span></span>
        </a>
        <div class="m-card__line">${it.line}</div>
        ${it.meta ? `<div class="m-card__meta">${it.meta}</div>` : ''}
`);   // no year stamp (Saransh's fix #12)
      s.cardsBox.appendChild(c);
      return { node: c, links: [...c.querySelectorAll('a')] };   // the head (product site) + any inline link
    });
    r.appendChild(s.cardsBox);

    // ---- rig: everything mechanical, positioned in rig units ----
    s.rig = el('div', 'm-rig');
    r.appendChild(s.rig);
    const add = (n) => (s.rig.appendChild(n), n);

    s.bench = add(img('m-bench', src('d-machine/bench')));

    s.beltShadow = add(el('div', 'm-belt-shadow'));
    s.belt = add(el('div', 'm-belt'));
    s.beltStrip = el('div', 'm-belt__strip');
    s.beltStrip.style.backgroundImage = `url(${src('d-machine/belt')})`;
    s.belt.appendChild(s.beltStrip);

    // products ride on the belt, behind the cabinet body (visible through the hatch)
    s.objs = ITEMS.map((it) => {
      const shadow = add(el('div', 'm-obj-shadow'));
      const wrap = add(el('div', `m-obj m-obj--${it.id}`));
      const im = img('m-obj__img', src(`d-machine/${it.id}`));
      wrap.appendChild(im);
      let glow = null;
      if (it.now) { glow = el('div', 'm-seal-glow'); wrap.appendChild(glow); }
      return { wrap, img: im, shadow, glow };
    });

    s.cab = add(el('div', 'm-cab'));
    s.cabShadow = el('div', 'm-cab__shadow');
    s.cabShadowImg = img('', src('d-machine/cabinet'));
    s.cabShadow.appendChild(s.cabShadowImg);
    s.cabBase = img('m-cab__base', src('d-machine/cabinet'));
    s.press = img('m-cab__press', src('d-machine/cabinet'));
    s.cabBase.style.clipPath = CLIP_BASE;
    s.cabShadowImg.style.clipPath = `polygon(${ring([O, [CAB.bodyR, 0], [CAB.bodyR, CAB.H], [CAB.bodyL, CAB.H]]).join(', ')})`;
    s.press.style.clipPath = CLIP_PRESS;
    s.cab.append(s.cabShadow, s.cabBase, s.press);

    s.big = add(img('m-gear m-gear--big', src('d-machine/gear-big')));
    s.axle = add(el('div', 'm-axle'));
    s.small = add(img('m-gear m-gear--small', src('d-machine/gear-small')));
    s.big.style.transformOrigin = ctx.asset('d-machine/gear-big').transformOrigin;
    s.small.style.transformOrigin = ctx.asset('d-machine/gear-small').transformOrigin;
    s.crank = add(img('m-crank', src('d-machine/crank')));
    s.crank.style.transformOrigin = ctx.asset('d-machine/crank').transformOrigin;

    s.hand = add(el('div', 'm-hand'));
    s.sleeve = el('div', 'm-hand__sleeve');
    s.sleeve.style.backgroundImage = `url(${src('a-people/hand-crank')})`;
    s.handImg = img('m-hand__img', src('a-people/hand-crank'));
    s.hand.append(s.sleeve, s.handImg);
    s.hand.style.transformOrigin = `${(HAND.gx / HAND.w * 100).toFixed(2)}% ${(HAND.gy / HAND.h * 100).toFixed(2)}%`;

    s.plane1 = add(img('m-plane m-plane--1', src('d-machine/plane-1')));
    s.plane2 = add(img('m-plane m-plane--2', src('d-machine/plane-2')));

    s.mode = null;
    this.layout(ctx);
  },

  // Positions every rig part for the current breakpoint. Runs at mount and when the breakpoint flips.
  layout(ctx) {
    const s = ctx.m;
    const mode = ctx.isMobile() ? 'm' : 'd';
    if (mode === s.mode) return;
    s.mode = mode;
    const L = (s.L = derive(LAYOUTS[mode], ctx.asset));
    const u = (n) => `calc(var(--mu) * ${n})`;
    const box = (n, x, y, w, h) => {
      n.style.left = u(x); n.style.top = u(y);
      if (w != null) n.style.width = u(w);
      if (h != null) n.style.height = u(h);
    };

    s.bench.style.top = u(L.benchTop); s.bench.style.height = u(L.benchH); // left/width: full-bleed in CSS
    box(s.cab, L.cabX, L.cabTop, L.cabW, L.cabH);
    box(s.belt, L.small.x, L.beltY, 220, L.beltH);
    s.beltStrip.style.width = u(220 + L.tile);
    s.beltStrip.style.backgroundSize = `${u(L.tile)} 100%`;
    box(s.beltShadow, L.small.x, L.beltY + L.beltH * 0.55, 220, L.beltH * 0.9);
    box(s.big, L.big.x - L.big.size * 0.4995, L.big.y - L.big.size * 0.4985, L.big.size, L.big.size);
    box(s.small, L.small.x - L.small.size * 0.498, L.small.y - L.small.size * 0.501, L.small.size, L.small.size);
    const ax = L.small.size * 0.25;
    box(s.axle, L.small.x - ax / 2, L.small.y - ax / 2, ax, ax);
    box(s.crank, L.big.x - L.S * 0.4985, L.big.y - L.S * 0.5, L.S, L.S);
    // hand box sits so that its grip point is at (0,0); update() translates it onto the handle
    box(s.hand, -L.Hw * HAND.gx / HAND.w, -L.Hh * HAND.gy / HAND.h, L.Hw, L.Hh);
    // sleeve: image columns 6..40 (pure velvet) stretched leftwards, overlapping the real cuff
    const over = L.Hw * 40 / HAND.w;
    const sx = (L.sleeve + over) * HAND.w / 34;
    s.sleeve.style.left = u(-L.sleeve);
    s.sleeve.style.width = u(L.sleeve + over);
    s.sleeve.style.backgroundSize = `${u(sx)} 100%`;
    s.sleeve.style.backgroundPosition = `${u(-sx * 6 / HAND.w)} 0`;

    L.items.forEach((it, i) => {
      const o = s.objs[i];
      box(o.wrap, -it.w / 2, -it.h, it.w, it.h);          // bottom-centre at (0,0)
      box(o.shadow, -it.w * 0.5, -0.5, it.w, 1.1 * (L.k / (54 / 1511)));
      if (o.glow) box(o.glow, it.w * SEAL.x - it.h * 0.6, it.h * SEAL.y - it.h * 0.6, it.h * 1.2, it.h * 1.2);
    });
    const env = L.items[3];
    const p1w = env.w * 1.08, p2w = env.w * 1.18;
    s.p1 = { w: p1w, h: p1w * 838 / 981 };
    s.p2 = { w: p2w, h: p2w * 848 / 980 };
    box(s.plane1, -s.p1.w / 2, -s.p1.h, s.p1.w, s.p1.h);
    box(s.plane2, -s.p2.w / 2, -s.p2.h, s.p2.w, s.p2.h);
    s.cache.clear();
  },

  update(p, ctx) {
    const s = ctx.m;
    if ((ctx.isMobile() ? 'm' : 'd') !== s.mode) this.layout(ctx);
    const L = s.L;
    const { seg, steps, steppedSpring, easeInOut, lerp, clamp } = ctx.utils;
    const u = (n) => `calc(var(--mu) * ${n.toFixed(3)})`;
    const set = (n, prop, v) => {           // write a style only when it changed
      let c = s.cache.get(n);
      if (!c) s.cache.set(n, (c = {}));
      if (c[prop] !== v) { c[prop] = v; n.style[prop] = v; }
    };
    const show = (n, on) => set(n, 'opacity', on === true ? '1' : on === false ? '0' : String(on));

    // ---------- enter / exit offsets (stepped) ----------
    const popY = (a, b, d = 46) => (1 - steppedSpring(seg(p, a, b), 8)) * d;
    const exitY = (delay = 0) => { const e = steps(seg(p, T.exit[0] + delay, T.exit[1] + delay - 0.01), 6); return L.exitD * e * e; };
    const benchY = popY(...T.bench, 30) + exitY(0.012);
    const cabY = popY(...T.cab) + exitY(0.004);
    const gearY = popY(...T.gears) + exitY(0);
    const visible = p > T.bench[0] && p < 0.995;
    show(s.rig, visible);

    // ---------- the one number ----------
    let st = 0;
    T.travel.forEach(([a, b]) => { st += L.N * easeInOut(seg(p, a, b)); });   // continuous: smooth crank
    const B = st * L.stepB;
    const th = -st * 15;                                  // crank + big gear, degrees
    const thR = th * Math.PI / 180;

    set(s.bench, 'transform', `translateY(${u(benchY)})`);
    set(s.big, 'transform', `translateY(${u(gearY)}) rotate(${th}deg)`);
    set(s.crank, 'transform', `translateY(${u(gearY)}) rotate(${th}deg)`);
    set(s.small, 'transform', `translateY(${u(gearY)}) rotate(${-2 * th + L.phase}deg)`);
    set(s.axle, 'transform', `translateY(${u(gearY)})`);
    const off = ((B % L.tile) + L.tile) % L.tile;
    set(s.beltStrip, 'transform', `translateX(${u(off - L.tile)})`);
    set(s.belt, 'transform', `translateY(${u(cabY)})`);
    set(s.beltShadow, 'transform', `translateY(${u(cabY)})`);

    // ---------- the hand rides the crank handle ----------
    const gx = L.big.x + L.gripR * Math.cos(thR);
    const gy = L.big.y + L.gripR * Math.sin(thR);
    const handIn = (1 - steppedSpring(seg(p, ...T.hand), 8)) * -34;
    const handOut = -L.exitD * 0.6 * steps(seg(p, T.exit[0] - 0.008, T.exit[0] + 0.035), 5);
    const tilt = 3.5 * Math.sin(thR) - 2;
    set(s.hand, 'transform', `translate(${u(gx + handIn + handOut)}, ${u(gy + gearY)}) rotate(${tilt.toFixed(2)}deg)`);

    // ---------- the press ----------
    let press = PRESS_REST, squash = 1, shake = 0, hitIdx = -1, objSquash = 1;
    T.hits.forEach((h, i) => {
      const f = p - h;
      if (f < 0 || f >= 0.016) return;
      const t = f / 0.016;                                   // 0..1 through the hit, smooth
      const hit = L.items[i].hit;
      hitIdx = i;
      const down = t < 0.3 ? easeInOut(t / 0.3) : t < 0.55 ? 1 : 1 - easeInOut((t - 0.55) / 0.45);
      press = lerp(PRESS_REST, hit, down);
      squash = 1 - 0.015 * down;
      shake = 0.14 * Math.sin(t * Math.PI * 6) * (1 - t);
      objSquash = 1 - 0.1 * down;
    });
    set(s.cab, 'transform', `translate(${u(shake * (L.cabW / 54))}, ${u(cabY)}) scaleY(${squash})`);
    set(s.press, 'transform', `translateY(${u(press * L.k)})`);

    // ---------- products ----------
    L.items.forEach((it, i) => {
      const o = s.objs[i];
      const d0 = dropStart(i);
      const born = p >= d0;
      let x = L.dropX + B - i * L.N * L.stepB;
      const gone = x - it.w / 2 > 140 || (i === 3 && p >= T.fold1);
      const on = born && !gone;
      show(o.wrap, on);
      if (!on) { show(o.shadow, false); return; }
      // drop onto the belt: fall, small bounce, settle (8 frames)
      const t = steps(seg(p, d0, d0 + T.dropLen), 8);
      let hgt = 0, sq = 1;
      if (t < 0.625) hgt = 1 - Math.pow(t / 0.625, 2);
      else if (t < 0.875) { const v = (t - 0.625) / 0.25; hgt = 0.5 * v * (1 - v); sq = t < 0.7 ? 0.84 : 1; }
      const y = L.seatY - hgt * L.dropH + cabY;
      let scY = sq, scX = sq < 1 ? 1.08 : 1;
      if (hitIdx === i) { scY = objSquash; scX = 1 + (1 - objSquash) * 0.6; }
      set(o.wrap, 'transform', `translate(${u(x)}, ${u(y)})`);
      set(o.img, 'transform', `scale(${scX}, ${scY})`);
      const sh = 1 - hgt;
      set(o.shadow, 'transform', `translate(${u(x)}, ${u(L.seatY + cabY)}) scale(${(0.55 + 0.45 * sh).toFixed(3)})`);
      show(o.shadow, (0.35 + 0.65 * sh).toFixed(3));
      if (o.glow) {
        const g = seg(p, ...T.glow);
        const pulse = g > 0 ? 0.55 + 0.45 * Math.abs(Math.sin(steps(g, 10) * Math.PI * 2.5)) : 0;
        show(o.glow, pulse.toFixed(3));
        set(o.glow, 'transform', `scale(${(0.7 + 0.5 * steps(g, 5)).toFixed(3)})`);
      }
    });

    // ---------- fold into a plane and fly ----------
    const px0 = L.stampX, py0 = L.seatY + cabY;
    show(s.plane1, p >= T.fold1 && p < T.fold2);
    set(s.plane1, 'transform', `translate(${u(px0)}, ${u(py0 - 0.6)})`);
    const ft = steps(seg(p, ...T.fly), 12);
    show(s.plane2, p >= T.fold2 && ft < 1);
    const fx = lerp(px0, L.fly[0], ft);
    const fy = lerp(py0, L.fly[1], Math.pow(ft, 1.6)) - (p >= T.fold2 && ft === 0 ? 0.8 : 0) - Math.sin(ft * Math.PI) * 3;
    set(s.plane2, 'transform', `translate(${u(fx)}, ${u(fy)}) rotate(${(-6 * ft + (ft > 0 ? 4 : 0)).toFixed(2)}deg) scale(${(1 + 0.7 * ft).toFixed(3)})`);

    // ---------- copy ----------
    const copyOut = steps(seg(p, ...T.copyOut), 4);
    s.heads.forEach((h) => {
      const out = steps(seg(p, ...h.out), 4);
      h.words.forEach((w, i) => {
        const t = seg(p, h.in[0] + i * 0.006, h.in[1] + i * 0.006);
        const k = steppedSpring(t, 8);
        show(w, t > 0 ? clamp(1 - out) : false);
        set(w, 'transform', `translateY(${((1 - k) * 0.6 + out * -0.3).toFixed(3)}em)`);
      });
      const at = seg(p, ...h.asideIn);
      show(h.aside, at > 0 ? clamp(steps(at, 4) * 1.4) * (1 - out) : false);
      set(h.aside, 'transform', `translateY(${((1 - steppedSpring(at, 8)) * 0.8 + out * -0.3).toFixed(3)}em)`);
    });

    s.cards.forEach((c, i) => {
      const h = T.hits[i];
      const tin = seg(p, h + 0.004, h + 0.024);
      const next = T.hits[i + 1];
      const tout = next != null ? steps(seg(p, next - 0.003, next + 0.003), 2) : copyOut;
      const vis = tin > 0 && tout < 1;
      show(c.node, vis ? (1 - tout).toFixed(3) : false);
      // links inside a card are clickable only while that card is clearly on screen
      const live = vis && tin > 0.6 && tout < 0.5 ? 'auto' : 'none';
      c.links.forEach((a) => { set(a, 'pointerEvents', live); const ti = live === 'auto' ? 0 : -1; if (a.tabIndex !== ti) a.tabIndex = ti; });
      if (!vis) return;
      const k = steppedSpring(tin, 8);
      set(c.node, 'transform', `translateY(${((1 - k) * 1.6 + tout * 0.8).toFixed(3)}em)`);
    });
  },
};
