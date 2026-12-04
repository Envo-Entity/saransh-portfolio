// Intro (global 0.000–0.070): the workshop opens. The CRT from the film types the
// command, the headline lands, then both clear the stage for station 01.
// Lead-owned.
import './0-intro.css';

// CRT glass inside b-room/stool-crt.webp, same measurement as the film's room scene.
const SCREEN = { x: 222 / 873, y: 70 / 1477, w: 380 / 873, h: 335 / 1477 };
const CMD = './skills.sh --try';
const HOVER_CMDS = ['./sell --nicely', 'open --taste', 'cat cv.txt', 'ask why', 'ship --friday', 'tune 101.1'];
const TYPE = 0.07, ERASE = 0.03, HOLD = 1.3;

export default {
  id: 'intro',
  crumb: '',

  mount(ctx) {
    const { el } = ctx.utils;
    const r = ctx.root;
    const s = (ctx.s = { p: 0, now: 0, t0: null, hover: null, last: -1 });

    s.group = el('div', 'in-crt');
    r.appendChild(s.group);
    s.stool = ctx.prop('b-room/stool-crt', { shadow: 'both', shadowOpts: { dx: 1.2, blur: 12, opacity: 0.3 } });
    s.group.appendChild(s.stool.wrap);
    Object.assign(s.stool.wrap.style, { left: '0', top: '0', width: '100%', height: '100%' });
    s.stool.shadows[0].style.setProperty('--so', 0.2);
    s.stool.shadows[0].style.setProperty('--sb', '18px');
    s.stool.shadows[1].style.transform = `translate(${ctx.U(0.8)}, ${ctx.U(0.3)}) skewX(-62deg) scaleY(0.07)`;
    s.stool.shadows[1].style.setProperty('--so', 0.38);

    s.screen = el('div', 'in-screen interactive', `
      <div class="in-screen__txt"><span class="in-screen__ps">$&nbsp;</span><span class="in-screen__cmd"></span><i class="in-screen__cur"></i></div>`);
    s.group.appendChild(s.screen);
    s.cmd = s.screen.querySelector('.in-screen__cmd');
    s.cur = s.screen.querySelector('.in-screen__cur');
    s.shown = '';
    s.screen.addEventListener('pointerenter', () => {
      if (s.hover || s.t0 == null || s.now - s.t0 < CMD.length * TYPE + 0.4) return;
      let i;
      do { i = Math.floor(Math.random() * HOVER_CMDS.length); } while (i === s.last);
      s.last = i;
      s.hover = { cmd: HOVER_CMDS[i], t0: s.now };
    });

    s.head = el('div', 'in-head');
    s.head.innerHTML = `
      <p class="in-kicker mono"><span>##</span> skills</p>
      <h1 class="in-title">Things I’m<br>good at.</h1>
      <p class="in-aside">Don’t take my word for it. Try them.</p>
      <p class="in-line mono"><b>&gt;</b> six skills, six toys. scroll to start.</p>`;
    r.appendChild(s.head);
    s.lines = [...s.head.children];

    const relayout = () => { layout(ctx); this.update(s.p, ctx); };
    relayout();
    addEventListener('film:resize', relayout);
    document.fonts?.ready.then(relayout);
  },

  update(p, ctx) {
    const s = ctx.s;
    s.p = p;
    const G = s.G;
    if (!G) return;
    const { seg, easeInOut } = ctx.utils;
    // headline lines lift away one after another
    // (late enough that station 01 is already stepping in: the wall is never empty)
    s.lines.forEach((l, i) => {
      const t = easeInOut(seg(p, 0.5 + i * 0.06, 0.82 + i * 0.06));
      l.style.opacity = String(1 - t);
      l.style.transform = `translate3d(0, ${(-t * 3.2 * G.u).toFixed(2)}px, 0)`;
    });
    // the CRT on its stool slides off to the left with a small tip
    const c = easeInOut(seg(p, 0.5, 1));
    s.group.style.transform = `translate3d(${(-c * G.out).toFixed(1)}px, 0, 0) rotate(${(-c * 4).toFixed(2)}deg)`;
    s.screen.style.pointerEvents = p < 0.45 ? '' : 'none';
  },

  tick(t, ctx) {
    const s = ctx.s;
    s.now = t;
    if (s.t0 == null) s.t0 = t + 0.35;      // a beat before it starts typing
    const e = t - s.t0;
    let text = CMD.slice(0, Math.max(0, Math.min(CMD.length, Math.floor(e / TYPE))));
    let typing = e >= 0 && e < CMD.length * TYPE;
    if (s.hover) {
      const h = t - s.hover.t0, c = s.hover.cmd;
      const a = CMD.length * ERASE, b = a + c.length * TYPE, d = b + HOLD, f = d + c.length * ERASE, g = f + CMD.length * ERASE * 1.4;
      if (h < a) text = CMD.slice(0, CMD.length - Math.floor(h / ERASE));
      else if (h < b) text = c.slice(0, Math.floor((h - a) / TYPE));
      else if (h < d) text = c;
      else if (h < f) text = c.slice(0, c.length - Math.floor((h - d) / ERASE));
      else if (h < g) text = CMD.slice(0, Math.floor((h - f) / (ERASE * 1.4)));
      else s.hover = null;
      typing = !!s.hover && !(h >= b && h < d);
    }
    if (text !== s.shown) { s.cmd.textContent = text; s.shown = text; }
    s.cur.style.opacity = typing || (t * 1.1) % 1 < 0.6 ? 1 : 0;
  },
};

// Geometry in px from the viewport only (mount / resize / fonts ready).
function layout(ctx) {
  const s = ctx.s;
  const vw = innerWidth, vh = ctx.viewH ? ctx.viewH() : innerHeight;
  const mobile = ctx.isMobile();
  const u = Math.min(vw / 100, vh * 0.016);
  const fl = (vw - 100 * u) / 2;
  const hz = 0.78 * vh;
  const A = ctx.asset('b-room/stool-crt').aspect || 0.59;
  let st;
  if (!mobile) {
    const h = 30.5 * u;
    st = { h, w: h * A, cx: fl + 24 * u, feet: hz + 3.2 * u };
    Object.assign(s.head.style, { left: `${fl + 45 * u}px`, top: `${Math.max(9 * u, 110)}px`, width: `${50 * u}px`, right: 'auto' });
  } else {
    const h = 0.36 * vh;
    st = { h, w: h * A, cx: vw * 0.32, feet: hz + 0.08 * vh };
    Object.assign(s.head.style, { left: '20px', right: '20px', top: '96px', width: 'auto' });
  }
  Object.assign(s.group.style, { left: `${st.cx - st.w / 2}px`, top: `${st.feet - st.h}px`, width: `${st.w}px`, height: `${st.h}px` });
  s.group.style.transformOrigin = '50% 100%';
  const sw = st.w * SCREEN.w, sh = st.h * SCREEN.h;
  Object.assign(s.screen.style, {
    left: `${st.w * SCREEN.x}px`, top: `${st.h * SCREEN.y}px`, width: `${sw}px`, height: `${sh}px`, fontSize: `${sw * 0.064}px`,
  });
  s.G = { u, out: st.cx + st.w / 2 + 40 };
}
