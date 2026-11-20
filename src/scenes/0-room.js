// Scene 0: The room (global 0.00–0.15). The hero / magazine cover.
// Owner: room scene agent. Only edit this file and 0-room.css.
// Contract: see src/scenes/README.md
import './0-room.css';

// CRT glass inside b-room/stool-crt.webp (873x1477), measured with sharp
// (dark-glass pixels, luminance < 100): x 224..597, y 72..402 px; padded ~3px so the
// overlay covers the glass's soft edge, which leans in perspective.
const SCREEN = { x: 222 / 873, y: 70 / 1477, w: 380 / 873, h: 335 / 1477 };

const BASE_CMD = './saransh.sh';
const HOVER_CMDS = [
  'git push', 'npm run ship', 'make coffee', './deploy --friday', 'rm -rf doubts',
  'npm i sleep', 'ssh users@prod', 'top -o users', 'echo "ship it"',
];

// Hover typing speeds (seconds)
const ERASE = 0.03, TYPE = 0.065, HOLD = 1.3;

export default {
  id: 'room',
  crumb: '',

  mount(ctx) {
    const { el } = ctx.utils;
    const r = ctx.root;
    const s = (ctx.room = {});

    // ---- wordmark: SARAN●sh ----
    s.word = el('div', 'rm-word');
    s.wordInner = el('h1', 'wordmark rm-word__mark', 'SARAN<i class="dot" aria-hidden="true"></i><em>sh</em>');
    s.word.appendChild(s.wordInner);
    r.appendChild(s.word);

    // ---- paddle, leaning on the wall at the far right ----
    s.paddle = ctx.prop('b-room/paddle', { shadow: 'wall', shadowOpts: { dx: 1.6, dy: -0.4, blur: 14, opacity: 0.32 }, cls: 'rm-paddle' });

    // ---- stool + CRT group (the camera dives into this) ----
    s.group = el('div', 'rm-crt');
    r.appendChild(s.group);
    s.stool = ctx.prop('b-room/stool-crt', { shadow: 'both', shadowOpts: { dx: 1.2, blur: 12, opacity: 0.3 }, cls: 'rm-stool' });
    s.group.appendChild(s.stool.wrap);
    for (const n of [s.stool.wrap]) { n.style.left = '0'; n.style.top = '0'; n.style.width = '100%'; n.style.height = '100%'; }
    // the floor contact shadow for the stool is softer + shorter than the default
    s.stool.shadows[0].style.setProperty('--so', 0.2);
    s.stool.shadows[0].style.setProperty('--sb', '18px');
    // flatten first, then skew: a short contact shadow instead of a long streak
    s.stool.shadows[1].style.transform = `translate(${ctx.U(0.8)}, ${ctx.U(0.3)}) skewX(-62deg) scaleY(0.07)`;
    s.stool.shadows[1].style.setProperty('--so', 0.38);

    s.screen = el('div', 'rm-screen interactive', `
      <div class="rm-screen__glow"></div>
      <div class="rm-screen__txt"><span class="rm-screen__ps">$&nbsp;</span><span class="rm-screen__cmd"></span><i class="rm-screen__cur"></i></div>
      `);
    s.group.appendChild(s.screen);
    s.screenTxt = s.screen.querySelector('.rm-screen__txt');
    s.cmd = s.screen.querySelector('.rm-screen__cmd');
    s.cur = s.screen.querySelector('.rm-screen__cur');
    s.cmd.textContent = BASE_CMD;
    s.shown = BASE_CMD;

    // ---- Saransh ----
    s.hero = ctx.prop('a-people/hero', { shadow: 'both', shadowOpts: { dx: 2.4, dy: -0.4, blur: 18, opacity: 0.26 }, cls: 'rm-hero' });
    s.heroWall = s.hero.shadows[0];
    s.heroFloor = s.hero.shadows[1];
    s.heroFloor.style.transform = `translate(${ctx.U(0.6)}, ${ctx.U(0.15)}) skewX(-62deg) scaleY(0.06)`;
    s.heroFloor.style.setProperty('--so', 0.32);
    s.heroFloor.style.setProperty('--sb', '20px');
    // plus a soft elliptical contact shadow right under the shoes
    s.contact = el('i', 'rm-contact');
    s.hero.wrap.insertBefore(s.contact, s.hero.img);

    // ---- floor text ----
    s.floor = el('div', 'rm-floor mono', `
      <p class="rm-floor__l"><b>&gt;</b> founder. i build software companies.</p>
      <p class="rm-floor__l"><b>&gt;</b> indore → dubai → dublin → london.</p>
      <p class="rm-floor__l"><b>&gt;</b> currently cooking: <a class="rm-link interactive" href="https://nostressagents.com" target="_blank" rel="noopener">no stress agents</a>.</p>`);
    r.appendChild(s.floor);
    s.lines = [...s.floor.children];
    s.link = s.floor.querySelector('.rm-link');

    // ---- corners + scroll hint ----
    s.cornerL = el('div', 'rm-corner rm-corner--l mono', 'SARANSH HASIJA');
    s.cornerR = el('div', 'rm-corner rm-corner--r mono', 'NOV 2026');
    s.hint = el('div', 'rm-hint mono', 'scroll<i></i>');
    r.append(s.cornerL, s.cornerR, s.hint);

    // ---- the inside of the monitor: hand-off panel ----
    s.panel = el('div', 'rm-panel');
    r.appendChild(s.panel);

    // ---- hover: type a random harmless command, then come back ----
    s.now = 0;
    s.hover = null;
    s.lastCmd = -1;
    s.screen.addEventListener('pointerenter', () => {
      if (s.hover || s.p > 0.3) return;
      let i;
      do { i = Math.floor(Math.random() * HOVER_CMDS.length); } while (i === s.lastCmd);
      s.lastCmd = i;
      s.hover = { cmd: HOVER_CMDS[i], t0: s.now };
    });

    s.p = 0;
    const relayout = () => { layout(ctx); this.update(s.p, ctx); };
    relayout();
    addEventListener('film:resize', relayout);   // real resizes only (not the mobile toolbar)
    document.fonts?.ready.then(relayout);
  },

  update(p, ctx) {
    const s = ctx.room;
    const G = s.G;
    if (!G) return;
    s.p = p;
    const { seg, easeInOut } = ctx.utils;
    const u = G.u;
    const ease2 = (t) => t * t;

    // scroll hint goes first
    s.hint.style.opacity = 1 - seg(p, 0.02, 0.08);

    // floor text: lines step down + out one after another
    s.lines.forEach((l, i) => {
      const t = easeInOut(seg(p, 0.1 + i * 0.03, 0.2 + i * 0.03));
      l.style.opacity = 1 - t;
      l.style.transform = `translateY(${t * 0.8 * u}px)`;
      if (i === 2) s.link.style.pointerEvents = t < 0.5 ? '' : 'none';   // not clickable once faded
    });
    const cf = 1 - seg(p, 0.14, 0.26);
    s.cornerL.style.opacity = cf;
    s.cornerR.style.opacity = cf;

    // wordmark drifts up (slow parallax); paddle rises faster
    const wt = ease2(seg(p, 0.14, 0.56));
    s.word.style.transform = `translate3d(0, ${-wt * G.wordOut}px, 0)`;
    const pt = easeInOut(seg(p, 0.16, 0.44));
    s.paddle.wrap.style.transform = `translate3d(0, ${-pt * G.paddleOut}px, 0) rotate(${pt * 4}deg)`;

    // Saransh walks off left: smooth glide with a gentle walking bob (continuous, 60fps)
    const wk = seg(p, 0.14, 0.5);
    const N = 7;                                   // strides across the walk
    const phase = wk * N * Math.PI;
    const bob = -Math.abs(Math.sin(phase)) * 0.9 * u;
    const lean = Math.min(1, wk * 6) * (1 - Math.max(0, (wk - 0.85) / 0.15));
    const tilt = Math.sin(phase * 2) * 0.9 - 2 * lean;
    s.hero.wrap.style.transform = `translate3d(${-easeInOut(wk) * G.walk}px, 0, 0)`;
    s.hero.img.style.transform = `translate3d(0, ${bob}px, 0) rotate(${tilt}deg)`;
    s.heroWall.style.transform = `translate3d(${G.heroWallDx}px, ${G.heroWallDy + bob}px, 0) rotate(${tilt}deg)`;
    // the contact shadow tightens a touch when he's in the air
    const air = -bob / (0.9 * u || 1);             // 0 on the floor .. 1 at the top of a stride
    s.heroFloor.style.setProperty('--so', (0.42 - 0.12 * air).toFixed(3));
    s.contact.style.transform = `scale(${(1 - 0.12 * air).toFixed(3)})`;
    s.contact.style.opacity = (1 - 0.3 * air).toFixed(3);

    // camera dolly into the CRT: scale around the screen centre until it covers the viewport
    const d = easeInOut(seg(p, 0.47, 0.93));
    const sc = Math.pow(G.S, d);
    s.groupT = `translate3d(${d * G.dx}px, ${d * G.dy}px, 0) scale(${sc})`;
    // Reverse-scroll fix: when the scene wakes up mid-dive (arriving from below the room,
    // i.e. scrolling UP), Chrome would first rasterise the CRT layer at ~10x and then
    // thrash every frame. Hold it at scale 1 for two frames so the layer is rasterised
    // small (cheap GPU scaling from then on, exactly like scrolling down). The ink panel
    // covers it at that point, so nothing visible changes.
    s.group.style.transform = s.warm > 0 ? 'translate3d(0, 0, 0) scale(1)' : s.groupT;
    // the typed line fades out just before the panel takes over
    s.screenTxt.style.opacity = 1 - seg(p, 0.8, 0.88);
    s.panel.style.opacity = seg(p, 0.88, 0.95);
  },

  enter(ctx) {
    const s = ctx.room;
    s.warm = 2;                         // on wake-up, rasterise the CRT layer small first (see update())
  },

  tick(t, ctx) {
    const s = ctx.room;
    s.now = t;
    if (s.warm > 0 && --s.warm === 0 && s.groupT) s.group.style.transform = s.groupT;
    let text = BASE_CMD;
    let typing = false;
    if (s.hover) {
      const e = t - s.hover.t0;
      const c = s.hover.cmd;
      const a = BASE_CMD.length * ERASE;    // erase base
      const b = a + c.length * TYPE;        // type cmd
      const h = b + HOLD;                   // hold
      const d = h + c.length * ERASE;       // erase cmd
      const f = d + BASE_CMD.length * ERASE * 1.4; // retype base
      if (e < a) text = BASE_CMD.slice(0, BASE_CMD.length - Math.floor(e / ERASE));
      else if (e < b) text = c.slice(0, Math.floor((e - a) / TYPE));
      else if (e < h) text = c;
      else if (e < d) text = c.slice(0, c.length - Math.floor((e - h) / ERASE));
      else if (e < f) text = BASE_CMD.slice(0, Math.floor((e - d) / (ERASE * 1.4)));
      else s.hover = null;
      typing = !!s.hover && !(e >= b && e < h);
    }
    if (text !== s.shown) { s.cmd.textContent = text; s.shown = text; }
    // block cursor: solid while typing, otherwise a hard ~1Hz blink
    s.cur.style.opacity = typing || (t * 1.1) % 1 < 0.6 ? 1 : 0;
  },
};

// Geometry in px from the viewport size only (run on mount / resize / fonts ready, never in update).
function layout(ctx) {
  const s = ctx.room;
  const vw = innerWidth, vh = ctx.viewH ? ctx.viewH() : innerHeight;
  const mobile = ctx.isMobile();
  const u = Math.min(vw / 100, vh * 0.016);
  const fl = (vw - 100 * u) / 2;              // frame left
  const hz = 0.78 * vh;                       // horizon
  const A = (id) => ctx.asset(id).aspect || 1;

  let hero, stool, paddle, wordW, wordTop, wordCx;
  if (!mobile) {
    const hH = 37 * u;
    hero = { h: hH, w: hH * A('a-people/hero'), cx: fl + 63 * u, feet: hz + 6.6 * u };
    const sH = 30.5 * u;
    stool = { h: sH, w: sH * A('b-room/stool-crt'), cx: fl + 25 * u, feet: hz + 3.2 * u };
    const pH = 41 * u;
    paddle = { h: pH, w: pH * A('b-room/paddle'), cx: fl + 88.5 * u, feet: hz + 1.2 * u, show: true };
    wordW = 66 * u; wordCx = fl + 50 * u; wordTop = Math.max(5.7 * u, 76);
  } else {
    const hH = 0.58 * vh;
    hero = { h: hH, w: hH * A('a-people/hero'), cx: vw * 0.6, feet: hz + 0.06 * vh };
    const sH = 0.25 * vh;
    stool = { h: sH, w: sH * A('b-room/stool-crt'), cx: vw * 0.24, feet: hz + 0.078 * vh };
    const pH = 0.4 * vh;
    paddle = { h: pH, w: pH * A('b-room/paddle'), cx: vw - 8, feet: hz + 0.01 * vh, show: false };
    wordW = vw * 0.88; wordCx = vw / 2; wordTop = Math.max(110, 0.165 * vh);
  }

  const box = (n, o) => {
    n.style.left = `${o.cx - o.w / 2}px`;
    n.style.top = `${o.feet - o.h}px`;
    n.style.width = `${o.w}px`;
    n.style.height = `${o.h}px`;
    n.style.bottom = 'auto';
    n.style.translate = 'none';
  };
  box(s.hero.wrap, hero);
  box(s.group, stool);
  box(s.paddle.wrap, paddle);
  s.paddle.wrap.style.display = paddle.show ? '' : 'none';

  // wordmark: fit SARAN●sh to the target width
  s.wordInner.style.fontSize = '100px';
  const w100 = s.wordInner.offsetWidth || 400;
  const fs = (100 * wordW) / w100;
  s.wordInner.style.fontSize = `${fs}px`;
  s.word.style.left = `${wordCx - wordW / 2}px`;
  s.word.style.top = `${wordTop}px`;
  s.word.style.width = `${wordW}px`;
  const wordH = fs * 1.05;

  // screen overlay + dive target
  const sw = stool.w * SCREEN.w, sh = stool.h * SCREEN.h;
  const sx = stool.w * SCREEN.x, sy = stool.h * SCREEN.y;
  Object.assign(s.screen.style, { left: `${sx}px`, top: `${sy}px`, width: `${sw}px`, height: `${sh}px`, fontSize: `${sw * 0.083}px` });
  const ox = sx + sw / 2, oy = sy + sh / 2;
  s.group.style.transformOrigin = `${ox}px ${oy}px`;
  const scx = stool.cx - stool.w / 2 + ox, scy = stool.feet - stool.h + oy;

  s.G = {
    u,
    S: Math.max(vw / sw, vh / sh) * 1.18,
    dx: vw / 2 - scx,
    dy: vh / 2 - scy,
    walk: hero.cx + hero.w / 2 + 0.2 * hero.h + 40, // incl. the cast shadow trailing right
    wordOut: wordTop + wordH + 60,
    paddleOut: paddle.feet + 40,
    heroWallDx: 2.4 * u * (mobile ? 0.6 : 1),
    heroWallDy: -0.4 * u,
  };
}
