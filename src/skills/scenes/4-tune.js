// Station 04 · marketing (global 0.471–0.623). Toy: "Tune in".
// Owner: tune station agent. Only this file and 4-tune.css. Contract: src/skills/scenes/README.md
//
// A 1950s bakelite radio stands on the floor. Turn its knob (circular drag), drag across
// the dial window, use the arrow keys on the knob (role=slider) or, on phones, the seek
// buttons. The needle rides a damped spring with a magnetic detent at each station.
// Between stations: the dial lamp flickers and a mono "kshhhh" floats above the radio.
// On a station: the grille glows warm, the station's logo appears and its ~10 s ad is
// captioned word by word above the radio, in time, like karaoke.
//
// Sound cues (silent until /audio exists):
//   tune-static  loop: soft FM hiss between stations; its volume falls as the needle nears a station
//   tune-click   one-shot: a dry bakelite detent click as the needle drops onto a station
//   tune-nsa     ~10 s ad read, No Stress FM 91.4 (script: STATIONS[0].script)
//   tune-gud     ~10 s ad read, Gud Radio 96.2 (STATIONS[1].script)
//   tune-envo    ~9 s ad read, Envo 101 (STATIONS[2].script)
//   tune-witty   ~8 s ad read, Witty Vogue ’14 at 105.4 (STATIONS[3].script), a little lo-fi, like an old tape
// When the reads are recorded, set each station's `dur` to the clip length (seconds) so the
// captions keep time; word timings are spread over `dur` by word length and punctuation.
//
// Beat map (local p):
//   0.03–0.13  the radio drops onto the floor: fall, squash, small hop, settle
//   0.10–0.19  the knob screws in (pops in with a spin)
//   0.17–0.23  the dial lamp warms up (static flicker starts: visual only, no state)
//   0.16–0.24  captions (and, on phones, the seek buttons) rise in
//   0.20–0.80  hold: the toy is live. A read only plays during the hold; one cut short by
//              scrolling away starts again from the top when the visitor comes back
//   0.80–0.86  captions + seek buttons fade
//   0.82–0.97  the radio is pulled off to the left (a small back-in anticipation)
import './4-tune.css';
import { createText, isLive } from '../station.js';
import { sound } from '../../core/sound.js';

const F0 = 88, F1 = 108, DEG_PER_MHZ = 15;   // knob sweep ±150° across the band
const START_F = 88.9;
const NUMS = [88, 92, 96, 100, 104, 108];

const STATIONS = [
  {
    key: 'ns', f: 91.4, name: 'no stress fm', logo: 'ns', cue: 'tune-nsa', dur: 9.8,
    script: "Prospecting sucks. Good thing you don’t have to do it. No Stress Agents: cold outreach in your voice, done before your coffee’s cold.",
  },
  {
    key: 'gud', f: 96.2, name: 'gud radio', logo: 'gud', cue: 'tune-gud', dur: 9.8,
    script: "Ingredient lists: written by chemists, for chemists. Gud For Us: scan a label, know what’s in it. Food or face cream, in plain English.",
  },
  {
    key: 'envo', f: 101.0, name: 'envo 101', logo: 'envo', cue: 'tune-envo', dur: 8.8,
    script: "We’re not here to save the planet. We’re here to reward you for doing your bit. Envo: climate action, rewarded.",
  },
  {
    key: 'wv', f: 105.4, name: 'witty vogue ’14', logo: null, cue: 'tune-witty', dur: 8.2,
    script: 'Witty Vogue, Indore, 2014. T-shirts with jokes on them, for people with jokes in them. Wear your wits.',
  },
];

// Radio image facts (fractions of i-skills/radio.webp, 1404 × 872), measured on the pixels.
// window/hole come from the manifest anchors; the grille and feet were measured here.
const GRILLE = { x: 103 / 1404, y: 184 / 872, w: 592 / 1404, h: 512 / 872 };
const KNOB_D = 0.116;         // knob diameter as a share of the radio's width (the recess ring is ~0.066)

const fmt = (f) => f.toFixed(1);
const nearest = (f) => STATIONS.reduce((a, b) => (Math.abs(b.f - f) < Math.abs(a.f - f) ? b : a));

// Magnetic detent: within R of a station the needle sticks, then lets go.
function magnet(raw) {
  const st = nearest(raw);
  const d = raw - st.f, R = 0.75;
  if (Math.abs(d) >= R) return raw;
  return st.f + Math.sign(d) * R * Math.pow(Math.abs(d) / R, 2.4);
}

// Word start times (s) spread over dur by length and punctuation.
function timings(words, dur) {
  const w = words.map((t) => {
    const n = t.replace(/[^\w'’]/g, '').length;   // apostrophes (straight or curly) count as letters
    let d = 0.13 + 0.052 * Math.max(2, n);
    if (/[.:!?]$/.test(t)) d += 0.34;
    else if (/,$/.test(t)) d += 0.17;
    return d;
  });
  const total = w.reduce((a, b) => a + b, 0);
  const k = dur / total;
  let t = 0;
  const starts = w.map((d) => { const s = t; t += d * k; return s; });
  return { starts, end: dur };
}

// Drop onto the floor: accelerating fall, a small hop, settle. Returns [dy (≤0, in D units of px), squash].
function drop(t, D, hop) {
  if (t <= 0) return [-D, 0];
  if (t < 0.42) { const f = t / 0.42; return [-D * (1 - f * f), 0]; }
  const tau = (t - 0.42) / 0.58;
  const y = -hop * Math.exp(-3 * tau) * Math.abs(Math.sin(2 * Math.PI * tau)) * (1 - tau);
  const sq = 0.06 * Math.exp(-5 * tau) * Math.cos(13 * tau) * (1 - tau);
  return [y, sq];
}

// write a style only when it changes
const put = (n, k, v) => { if (n['_' + k] !== v) { n['_' + k] = v; n.style[k] = v; } };

export default {
  id: 'tune',
  crumb: '## marketing',

  mount(ctx) {
    const { el, splitWords } = ctx.utils;
    const r = ctx.root;
    const A = ctx.asset('i-skills/radio');
    const K = ctx.asset('i-skills/radio-knob');
    const s = (ctx.s = {
      p: 0, now: 0, lastT: null,
      f: START_F, v: 0, fT: START_F, raw: START_F,
      drag: null, glide: null, used: false,
      locked: null, cand: null, candT: 0, lockAmt: 0, staticAmt: 1, level: 0, flick: 0.7,
      found: new Set(), jit: 0,
      win: A.window || { x: 0.555, y: 0.264, w: 0.33, h: 0.34 },
      hole: A.hole || { cx: 0.717, cy: 0.713 },
      aspect: A.aspect || 1.61,
    });

    s.text = createText(ctx, {
      n: '04', kicker: 'marketing',
      title: 'Every product needs a voice.',
      aside: '…and I spent years selling airtime.',
      // non-breaking spaces keep the second half together, so the line breaks after the dot
      proof: 'msc digital marketing, dcu ·\u00a0spotify\u00a0&\u00a0channel\u00a04\u00a0audio\u00a0ads',
      hint: 'turn the dial',
      side: 'right',
    });

    const img = (cls, src) => { const n = el('img', cls); n.src = src; n.alt = ''; n.decoding = 'async'; n.draggable = false; return n; };

    // ---- warm light that spills onto the wall when a station is on
    s.halo = el('i', 'tu-halo');
    r.appendChild(s.halo);

    // ---- the radio rig: shadows stay on the floor, the body drops / squashes
    s.rig = el('div', 'tu-rig');
    s.shadows = el('div', 'tu-shadows');
    s.shWall = img('tu-sh tu-sh--wall', A.src);
    s.shFloor = img('tu-sh tu-sh--floor', A.src);
    s.ao = el('i', 'tu-ao');
    s.shadows.append(s.shWall, s.shFloor, s.ao);
    s.body = el('div', 'tu-body');
    s.radio = img('tu-radio', A.src);
    s.grille = el('i', 'tu-grille');
    Object.assign(s.grille.style, {
      left: `${GRILLE.x * 100}%`, top: `${GRILLE.y * 100}%`, width: `${GRILLE.w * 100}%`, height: `${GRILLE.h * 100}%`,
    });

    // dial face: a printed FM scale on the blank glass, a lamp behind it, a needle
    s.face = el('div', 'tu-face interactive');
    Object.assign(s.face.style, {
      left: `${(s.win.x + 0.003) * 100}%`, top: `${(s.win.y + 0.006) * 100}%`,
      width: `${(s.win.w - 0.006) * 100}%`, height: `${(s.win.h - 0.012) * 100}%`,
    });
    s.lamp = el('i', 'tu-face__lamp');
    const print = el('div', 'tu-face__print');
    print.innerHTML = `<span class="tu-face__band">FM</span><span class="tu-face__unit">MHz</span>`;
    s.track = el('div', 'tu-track');
    for (let i = 0; i <= 20; i++) {
      const t = el('i', `tu-tick${i % 4 === 0 ? ' tu-tick--major' : i % 2 === 0 ? ' tu-tick--mid' : ''}`);
      t.style.left = `${(i / 20) * 100}%`;
      s.track.appendChild(t);
    }
    NUMS.forEach((n) => {
      const t = el('span', 'tu-num');
      t.textContent = String(n);
      t.style.left = `${((n - F0) / (F1 - F0)) * 100}%`;
      s.track.appendChild(t);
    });
    s.marks = STATIONS.map((st) => {
      const m = el('i', 'tu-mark');
      m.style.left = `${((st.f - F0) / (F1 - F0)) * 100}%`;
      s.track.appendChild(m);
      return m;
    });
    print.appendChild(s.track);
    // the pointer runs behind the printed scale, as it does behind a real dial's glass
    s.needle = el('i', 'tu-needle');
    s.face.append(s.lamp, s.needle, print);

    // knob: the slider. Its hit area is at least 48 px even when the knob is drawn small.
    s.knob = el('div', 'tu-knob interactive');
    Object.assign(s.knob, { tabIndex: 0 });
    s.knob.setAttribute('role', 'slider');
    s.knob.setAttribute('aria-label', 'Tuning knob');
    s.knob.setAttribute('aria-orientation', 'horizontal');
    s.knob.setAttribute('aria-valuemin', String(F0));
    s.knob.setAttribute('aria-valuemax', String(F1));
    s.knobShadow = el('i', 'tu-knob__shadow');
    s.knobImg = img('tu-knob__img', K.src);
    s.knob.append(s.knobShadow, s.knobImg);

    s.body.append(s.radio, s.grille, s.face, s.knob);
    s.rig.append(s.shadows, s.body);
    r.appendChild(s.rig);

    // ---- captions above the radio: one block per station + the static line
    s.cap = el('div', 'tu-cap');
    s.stack = el('div', 'tu-cap__stack');
    s.ads = STATIONS.map((st) => {
      const b = el('div', 'tu-ad');
      b.setAttribute('aria-hidden', 'true');   // visual; screen readers get the live region below
      const logo = st.logo
        ? `<span class="tu-ad__logo"><img src="/assets/logos/${st.logo}.webp" alt="" width="128" height="128" decoding="async"></span>`
        : '<span class="tu-ad__logo tu-ad__logo--type" aria-hidden="true"><b>wv</b></span>';
      b.innerHTML = `<p class="tu-ad__head">${logo}<span class="tu-ad__name">${st.name}</span><span class="tu-ad__freq mono">${fmt(st.f)}&thinsp;fm</span><span class="tu-ad__air mono"><i></i>on air</span></p><p class="tu-ad__script"></p>`;
      const sc = b.querySelector('.tu-ad__script');
      sc.textContent = st.script;
      const words = splitWords(sc);
      const tm = timings(words.map((w) => w.textContent), st.dur);
      s.stack.appendChild(b);
      return { st, node: b, head: b.querySelector('.tu-ad__head'), words, ...tm, amt: 0, t0: 0, tl: 0, t1: null, cur: -1, done: false };
    });
    // "> kshhhh": a fixed string; the trailing h's flicker on and off (opacity only, no relayout)
    s.static = el('p', 'tu-static mono');
    s.static.setAttribute('aria-hidden', 'true');
    s.hs = Array.from({ length: 8 }, () => { const h = el('span', 'tu-static__h'); h.textContent = 'h'; return h; });
    s.static.append('> ksh', ...s.hs);
    s.stack.appendChild(s.static);
    s.foot = el('p', 'tu-foot mono');
    s.footTxt = el('span');
    s.again = el('button', 'st-again tu-again interactive');
    s.again.type = 'button';
    s.again.textContent = '↺ again';
    s.again.hidden = true;
    s.foot.append(s.footTxt, s.again);
    s.cap.append(s.stack, s.foot);
    r.appendChild(s.cap);

    // screen readers hear the station's read when it comes on (the captions are visual)
    s.say = el('p', 'tu-sr');
    s.say.setAttribute('aria-live', 'polite');
    r.appendChild(s.say);

    // ---- phones: seek buttons under the radio (the visible word "seek" starts each name)
    s.seek = el('div', 'tu-seek');
    s.prev = el('button', 'st-btn tu-seek__btn interactive', '<span aria-hidden="true">◂</span> seek<span class="tu-sr"> back, previous station</span>');
    s.next = el('button', 'st-btn tu-seek__btn interactive', 'seek<span class="tu-sr"> forward, next station</span> <span aria-hidden="true">▸</span>');
    s.prev.type = s.next.type = 'button';
    s.seek.append(s.prev, s.next);
    r.appendChild(s.seek);

    this.wire(ctx);
    this.setFoot(ctx);
    const relayout = () => { layout(ctx); this.update(s.p, ctx); };
    relayout();
    addEventListener('film:resize', relayout);
    document.fonts?.ready.then(relayout);
  },

  // ---------------------------------------------------------------------------------------
  // input
  // ---------------------------------------------------------------------------------------
  wire(ctx) {
    const s = ctx.s;
    const self = this;
    const use = () => {
      if (!s.used) { s.used = true; s.text.done(); }
      if (!s.hiss) s.hiss = sound.loop('tune-static', { volume: 0 });
    };
    // sound switched on/off from the nav: restart the hiss if the radio is in use
    addEventListener('sound:change', (e) => {
      s.hiss?.stop(); s.hiss = null;
      if (e.detail?.enabled && s.used && s.active && isLive(s.p)) s.hiss = sound.loop('tune-static', { volume: 0 });
    });
    const angleAt = (e) => Math.atan2(e.clientY - s.kc.y, e.clientX - s.kc.x) * 180 / Math.PI;
    const freqAt = (x) => F0 + ctx.utils.clamp((x - s.dr.l) / s.dr.w) * (F1 - F0);
    const release = () => {
      if (!s.drag) return;
      const st = nearest(s.raw);
      s.fT = Math.abs(s.raw - st.f) < 0.95 ? st.f : s.raw;
      s.raw = s.fT;
      s.drag = null;
      s.knob.classList.remove('is-grab');
      s.face.classList.remove('is-grab');
    };
    s.release = release;

    s.knob.addEventListener('pointerdown', (e) => {
      if (!isLive(s.p) || (e.pointerType === 'mouse' && e.button !== 0)) return;
      e.preventDefault();
      s.knob.setPointerCapture(e.pointerId);
      const r = s.knob.getBoundingClientRect();
      s.kc = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      s.glide = null;
      s.raw = s.fT;
      s.drag = { kind: 'knob', id: e.pointerId, a: angleAt(e) };
      s.knob.classList.add('is-grab');
      use();
    });
    s.face.addEventListener('pointerdown', (e) => {
      if (!isLive(s.p) || (e.pointerType === 'mouse' && e.button !== 0)) return;
      e.preventDefault();
      s.face.setPointerCapture(e.pointerId);
      const r = s.track.getBoundingClientRect();
      s.dr = { l: r.left, w: r.width };
      s.glide = null;
      s.drag = { kind: 'dial', id: e.pointerId };
      s.raw = freqAt(e.clientX);
      s.fT = magnet(s.raw);
      s.face.classList.add('is-grab');
      use();
    });
    const move = (e) => {
      const d = s.drag;
      if (!d || e.pointerId !== d.id) return;
      if (d.kind === 'knob') {
        const a = angleAt(e);
        let da = a - d.a;
        if (da > 180) da -= 360;
        if (da < -180) da += 360;
        d.a = a;
        // ignore the jumpy angles right over the centre
        if (Math.hypot(e.clientX - s.kc.x, e.clientY - s.kc.y) < 6) return;
        s.raw = ctx.utils.clamp(s.raw + da / DEG_PER_MHZ, F0, F1);
      } else {
        s.raw = freqAt(e.clientX);
      }
      s.fT = magnet(s.raw);
    };
    const up = (e) => { if (s.drag && e.pointerId === s.drag.id) release(); };
    for (const n of [s.knob, s.face]) {
      n.addEventListener('pointermove', move);
      n.addEventListener('pointerup', up);
      n.addEventListener('pointercancel', up);
      n.addEventListener('lostpointercapture', up);
    }

    s.knob.addEventListener('keydown', (e) => {
      if (!isLive(s.p)) return;
      const k = e.key;
      let to = null;
      const base = s.glide ? s.glide.to : s.fT;
      if (k === 'ArrowRight' || k === 'ArrowUp') to = base + 0.4;
      else if (k === 'ArrowLeft' || k === 'ArrowDown') to = base - 0.4;
      else if (k === 'PageUp') { self.seek(ctx, 1); }
      else if (k === 'PageDown') { self.seek(ctx, -1); }
      else if (k === 'Home') to = F0;
      else if (k === 'End') to = F1;
      else return;
      e.preventDefault();
      use();
      if (to != null) {
        to = ctx.utils.clamp(to, F0, F1);
        const st = nearest(to);
        if (Math.abs(to - st.f) <= 0.35) to = st.f;
        s.glide = null;
        s.fT = s.raw = to;
      }
    });
    s.prev.addEventListener('click', () => { if (!isLive(s.p)) return; use(); self.seek(ctx, -1); });
    s.next.addEventListener('click', () => { if (!isLive(s.p)) return; use(); self.seek(ctx, 1); });
    s.again.addEventListener('click', () => {
      s.found.clear();
      s.marks.forEach((m) => m.classList.remove('is-found'));
      s.glide = { to: START_F, speed: 30 };
      self.setFoot(ctx);
      s.knob.focus({ preventScroll: true });
    });
  },

  // glide to the next / previous station (wraps around the band)
  seek(ctx, dir) {
    const s = ctx.s;
    const cur = s.glide ? s.glide.to : s.fT;
    const fs = STATIONS.map((x) => x.f);
    let to = dir > 0 ? fs.find((f) => f > cur + 0.25) : [...fs].reverse().find((f) => f < cur - 0.25);
    if (to == null) to = dir > 0 ? fs[0] : fs[fs.length - 1];
    s.drag = null;
    s.glide = { to, speed: 16 };
  },

  setFoot(ctx) {
    const s = ctx.s;
    const n = s.found.size;
    s.footTxt.textContent = n === 0 ? '' : n < STATIONS.length ? `> ${n}/${STATIONS.length} stations found · keep turning` : `> ${n}/${STATIONS.length} · every product, on air.`;
    s.again.hidden = n < STATIONS.length;
    s.foot.hidden = n === 0;
  },

  lock(ctx, st) {
    const s = ctx.s;
    s.locked = st;
    const ad = s.ads[STATIONS.indexOf(st)];
    ad.tl = s.now;
    ad.t0 = s.now + 0.45;          // the click, then a breath, then the voice
    ad.t1 = null;
    ad.cur = -1;
    ad.done = false;
    ad.cut = false;
    s.adSnd?.stop();
    s.adSnd = null;
    s.adPending = ad;
    if (isLive(s.p)) {
      sound.play('tune-click');
      s.say.textContent = `${st.name}, ${fmt(st.f)} FM. ${st.script}`;
    } else {
      // the needle settled after the station stopped holding the stage: save the read for later
      ad.t1 = ad.t0; ad.cut = true; s.adPending = null;
    }
    if (!s.found.has(st.key)) {
      s.found.add(st.key);
      s.marks[STATIONS.indexOf(st)].classList.add('is-found');
      this.setFoot(ctx);
    }
  },

  unlock(ctx) {
    const s = ctx.s;
    if (!s.locked) return;
    const ad = s.ads[STATIONS.indexOf(s.locked)];
    if (ad.t1 == null) ad.t1 = s.now;
    ad.cut = false;
    s.adSnd?.stop();
    s.adSnd = null;
    s.adPending = null;
    s.locked = null;
    s.say.textContent = '';
  },

  // The read stops when the station stops holding the stage (scrolled into the exit, back
  // into the enter, or away). A read that was cut short starts again from the top when the
  // visitor comes back to the radio; one that finished stays on the glass, silent.
  pauseRead(ctx) {
    const s = ctx.s;
    s.adSnd?.stop(); s.adSnd = null;
    s.adPending = null;
    const ad = s.locked && s.ads[STATIONS.indexOf(s.locked)];
    if (!ad || ad.t1 != null) return;
    const now = ctx.gsap.ticker.time;
    if (now - ad.t0 < ad.end) { ad.t1 = Math.max(now, ad.t0); ad.cut = true; }
  },
  resumeRead(ctx) {
    const s = ctx.s;
    const ad = s.locked && s.ads[STATIONS.indexOf(s.locked)];
    if (!ad || !ad.cut) return;
    ad.cut = false;
    ad.t0 = ctx.gsap.ticker.time + 0.35;
    ad.t1 = null;
    s.adPending = ad;
  },

  enter(ctx) { ctx.s.active = true; },
  leave(ctx) {
    const s = ctx.s;
    s.active = false;
    s.release?.();
    s.hiss?.stop(); s.hiss = null;
    this.pauseRead(ctx);
    s.wasLive = false;
  },

  // ---------------------------------------------------------------------------------------
  // p-driven: enter / exit (pure functions of p)
  // ---------------------------------------------------------------------------------------
  update(p, ctx) {
    const s = ctx.s;
    s.p = p;
    s.text.update(p);
    const G = s.G;
    if (!G) return;
    const { seg, steppedSpring, easeOut, clamp } = ctx.utils;
    const live = isLive(p);
    if (!live && s.drag) s.release();
    if (live !== s.wasLive) {
      s.wasLive = live;
      if (live) this.resumeRead(ctx); else this.pauseRead(ctx);
    }

    // the radio drops in: on desktop from above the frame; on phones from just under the
    // text (a shorter fall, fading in) so it never passes under the nav or the headline
    const fallD = G.mobile ? 0.55 * G.rh : G.top + G.rh + 40;
    const [dy, sq] = drop(seg(p, 0.03, 0.13), fallD, G.rh * 0.05);
    const fadeIn = G.mobile ? clamp(seg(p, 0.03, 0.06)) : 1;
    if (G.mobile) put(s.body, 'opacity', fadeIn.toFixed(3));
    const land = clamp(1 + dy / (G.rh * 0.9)) * fadeIn;
    // the radio is pulled off to the left: back-in (a nudge right first, then away)
    const t = seg(p, 0.82, 0.97);
    const back = t * t * (1.9 * t - 0.9);
    const ex = -back * (G.left + G.rw + G.rw * 0.3 + 60);
    put(s.rig, 'transform', `translate3d(${ex.toFixed(1)}px, 0, 0)`);
    put(s.body, 'transform', `translate3d(0, ${dy.toFixed(1)}px, 0) scale(${(1 + sq).toFixed(4)}, ${(1 - sq).toFixed(4)}) rotate(${(-2.2 * Math.sin(Math.PI * t)).toFixed(2)}deg)`);
    put(s.shadows, 'opacity', land.toFixed(3));
    put(s.shadows, 'transform', `scale(${(0.7 + 0.3 * land).toFixed(3)})`);

    // knob screws in
    s.knobPop = steppedSpring(seg(p, 0.1, 0.17));
    s.knobSpin = -220 * (1 - easeOut(seg(p, 0.1, 0.19)));
    // dial lamp: warm-up and cool-down (visual only)
    s.power = seg(p, 0.17, 0.23) * (1 - seg(p, 0.8, 0.86));
    // captions + seek buttons: in once the radio is down and lit, out first at the exit
    const out = seg(p, 0.8, 0.86);
    const inn = steppedSpring(seg(p, 0.16, 0.24));
    put(s.cap, 'opacity', (clamp(inn) * (1 - out)).toFixed(3));
    put(s.cap, 'transform', `translate3d(0, ${(((1 - inn) * 1.2 - out * 1.6) * G.u).toFixed(1)}px, 0)`);
    put(s.seek, 'opacity', (clamp(inn) * (1 - out)).toFixed(3));
    put(s.seek, 'transform', `translate3d(0, ${((1 - inn) * 10 + out * 8).toFixed(1)}px, 0)`);
    this.render(ctx);
  },

  // ---------------------------------------------------------------------------------------
  // real time: the needle's spring, detents, captions, flicker
  // ---------------------------------------------------------------------------------------
  tick(time, ctx) {
    const s = ctx.s;
    const dt = s.lastT == null ? 1 / 60 : Math.min(1 / 20, Math.max(0, time - s.lastT));
    s.lastT = time;
    s.now = time;
    if (!s.G) return;

    // seek / reset glide: the target slides along the band, the spring follows
    if (s.glide) {
      const g = s.glide;
      const step = g.speed * dt;
      s.fT = Math.abs(g.to - s.fT) <= step ? g.to : s.fT + Math.sign(g.to - s.fT) * step;
      s.raw = s.fT;
      if (s.fT === g.to) s.glide = null;
    }
    // damped spring (ζ≈0.55) with a top speed, like a real dial cord: a small overshoot
    // when the needle drops into a detent, never a slam across the band
    const Kk = 260, C = 2 * 0.55 * Math.sqrt(Kk), VMAX = 32;
    for (let i = 0; i < 2; i++) {
      const h = dt / 2;
      s.v += (Kk * (s.fT - s.f) - C * s.v) * h;
      s.v = Math.max(-VMAX, Math.min(VMAX, s.v));
      s.f += s.v * h;
    }

    // lock / unlock (with a short dwell so sweeping past a station doesn't trigger it)
    const st = nearest(s.f);
    const d = Math.abs(s.f - st.f);
    if (s.locked && (s.locked !== st || d > 0.36)) this.unlock(ctx);
    if (!s.locked) {
      if (d < 0.16 && s.used) {
        s.candT = s.cand === st ? s.candT + dt : 0;
        s.cand = st;
        if (s.candT > 0.14) this.lock(ctx, st);
      } else { s.cand = null; s.candT = 0; }
    }
    if (s.adPending && s.now >= s.adPending.t0) {
      if (isLive(s.p)) s.adSnd = sound.play(s.adPending.st.cue);
      s.adPending = null;
    }

    // signal: static fades as the needle nears a station
    const tgtStatic = s.locked ? 0 : ctx.utils.clamp((d - 0.12) / 0.9);
    s.staticAmt += (tgtStatic - s.staticAmt) * Math.min(1, dt * 14);
    s.lockAmt += ((s.locked ? 1 : 0) - s.lockAmt) * Math.min(1, dt * (s.locked ? 6 : 10));
    s.flick += (Math.random() - s.flick) * 0.5;
    if (s.hiss) s.hiss.volume((0.55 * s.staticAmt * (isLive(s.p) ? 1 : 0)));

    this.render(ctx);
  },

  render(ctx) {
    const s = ctx.s, G = s.G;
    if (!G) return;
    const { clamp, spring } = ctx.utils;
    const now = s.now;
    const live = isLive(s.p);

    // idle nudge before the first touch: the knob twitches, the needle follows
    let nudge = 0;
    if (!s.used && live) {
      const c = (now % 3.6) / 3.6;
      if (c > 0.72) nudge = Math.sin((c - 0.72) / 0.28 * Math.PI * 3) * Math.exp(-(c - 0.72) * 9) * 0.55;
    }
    const f = s.f + nudge;
    const ang = (f - (F0 + F1) / 2) * DEG_PER_MHZ + (s.knobSpin || 0);
    put(s.knobImg, 'transform', `rotate(${ang.toFixed(2)}deg)`);
    put(s.knob, 'transform', `scale(${(s.knobPop ?? 1).toFixed(4)})`);
    const nx = ((clamp(f, F0 - 0.4, F1 + 0.4) - F0) / (F1 - F0)) * G.trackW;
    put(s.needle, 'transform', `translate3d(${nx.toFixed(2)}px, 0, 0)`);

    // lamp: steady on a station, flickering in static
    const power = s.power ?? 0;
    const fl = 0.38 + 0.5 * s.flick;
    const lamp = power * (fl + (1 - fl) * (1 - s.staticAmt));
    put(s.lamp, 'opacity', lamp.toFixed(3));

    // voice level: a soft envelope on each word, drives the grille glow and halo
    const on = s.locked ? s.ads[STATIONS.indexOf(s.locked)] : null;
    let lvl = 0;
    if (on && on.t1 == null) {   // a paused read doesn't pulse
      const age = now - on.t0;
      if (age >= 0 && age < on.end) {
        let j = -1;
        for (let i = 0; i < on.starts.length; i++) if (on.starts[i] <= age) j = i;
        if (j >= 0) lvl = 0.45 + 0.55 * Math.exp(-(age - on.starts[j]) / 0.2);
      }
    }
    s.level += (lvl - s.level) * 0.35;
    const glow = power * s.lockAmt;
    put(s.grille, 'opacity', (glow * (0.8 + 0.2 * s.level)).toFixed(3));
    put(s.halo, 'opacity', (glow * (0.55 + 0.45 * s.level)).toFixed(3));

    // static line
    const sv = power * s.staticAmt * (1 - s.lockAmt);
    put(s.static, 'opacity', sv.toFixed(3));
    if (sv > 0.01 && (s.jit = (s.jit + 1) % 3) === 0) {
      // more h's the further the needle is from a station. 0.99, not 1: an inline span that
      // crosses opacity 1 gains / loses its paint layer and forces a layout every flicker
      const n = 2 + Math.round(4 * s.staticAmt + Math.random() * 2);
      s.hs.forEach((h, i) => put(h, 'opacity', i < n ? '0.99' : '0'));
      put(s.static, 'transform', `translate3d(${((Math.random() - 0.5) * 2.4).toFixed(1)}px, ${((Math.random() - 0.5) * 1.6).toFixed(1)}px, 0)`);
    }

    // ad blocks
    for (const ad of s.ads) {
      const target = s.locked === ad.st ? 1 : 0;
      ad.amt += (target - ad.amt) * (target ? 0.2 : 0.3);
      if (ad.amt < 0.004 && !target) {
        if (ad.node._opacity !== '0') put(ad.node, 'opacity', '0');
        continue;
      }
      put(ad.node, 'opacity', ad.amt.toFixed(3));
      const hk = spring(clamp((now - ad.tl) / 0.55));
      put(ad.head, 'transform', `translate3d(0, ${((1 - hk) * 0.9).toFixed(3)}em, 0)`);
      const age = (ad.t1 != null ? Math.min(now, ad.t1) : now) - ad.t0;
      let cur = -1;
      ad.words.forEach((w, i) => {
        const a = age - ad.starts[i];
        if (a < 0) { put(w, 'opacity', '0'); put(w, 'transform', 'translate3d(0, 0.4em, 0)'); return; }
        if (a < 0.6) {
          const k = spring(a / 0.42);
          put(w, 'opacity', clamp(a / 0.09).toFixed(3));
          put(w, 'transform', `translate3d(0, ${((1 - k) * 0.4).toFixed(3)}em, 0)`);
        } else { put(w, 'opacity', '0.999'); put(w, 'transform', 'none'); }   // 0.999: keeps the word's paint layer, so settling never forces a layout
        cur = i;
      });
      if (age > ad.end) cur = -1;
      if (cur !== ad.cur) {
        if (ad.cur >= 0) ad.words[ad.cur].classList.remove('is-now');
        if (cur >= 0) ad.words[cur].classList.add('is-now');
        ad.cur = cur;
      }
    }

    // aria
    const vt = Math.round(s.fT * 10) / 10;
    if (vt !== s.ariaV) {
      s.ariaV = vt;
      const stn = nearest(vt);
      s.knob.setAttribute('aria-valuenow', fmt(vt));
      s.knob.setAttribute('aria-valuetext', Math.abs(vt - stn.f) < 0.2 ? `${fmt(vt)} FM, ${stn.name}` : `${fmt(vt)} FM, static`);
    }
  },
};

// ---------------------------------------------------------------------------------------
// Geometry in px from the viewport only (mount / resize / fonts ready). Never in update.
// ---------------------------------------------------------------------------------------
function layout(ctx) {
  const s = ctx.s;
  const vw = innerWidth, vh = ctx.viewH ? ctx.viewH() : innerHeight;
  const mobile = ctx.isMobile();
  const u = Math.min(vw / 100, vh * 0.016);
  const fl = (vw - 100 * u) / 2;
  const hz = 0.78 * vh;
  const A = s.aspect;
  let rw, cx, feet, cap, capFont;
  if (!mobile) {
    rw = 36 * u;
    cx = fl + 26.5 * u;
    feet = hz + 3.6 * u;
    const top = feet - rw / A;
    const capTop = Math.max(84, 7 * u);
    cap = { left: cx - rw / 2 + 0.01 * rw, top: capTop, w: Math.min(40 * u, fl + 49 * u - (cx - rw / 2)), h: top - 2.2 * u - capTop };
    capFont = 2.55 * u;
  } else {
    // under the station's text block, which sits on top on phones
    const tb = s.text.box.offsetTop + s.text.box.offsetHeight;
    rw = Math.min(vw * 0.84, 340, 0.235 * vh * A);   // short phones: a smaller radio
    cx = vw / 2;
    feet = hz + 0.055 * vh;
    const top = feet - rw / A;
    cap = { left: 20, top: tb + 14, w: vw - 40, h: top - 12 - (tb + 14) };
    capFont = 19;
  }
  const rh = rw / A;
  const left = cx - rw / 2, top = feet - rh;
  Object.assign(s.rig.style, { left: `${left}px`, top: `${top}px`, width: `${rw}px`, height: `${rh}px` });
  Object.assign(s.halo.style, {
    left: `${left - rw * 0.25}px`, top: `${top - rh * 0.55}px`, width: `${rw * 1.5}px`, height: `${rh * 1.9}px`,
  });
  Object.assign(s.cap.style, { left: `${cap.left}px`, top: `${cap.top}px`, width: `${cap.w}px`, height: `${Math.max(0, cap.h)}px`, fontSize: `${capFont}px` });
  // short screens: shrink the captions until the longest read (+ the tally and "again") fits
  for (let i = 0; i < 12 && capFont > 13; i++) {
    const need = s.stack.offsetHeight + Math.max(44, capFont * 0.6) + capFont * 0.6;
    if (need <= cap.h) break;
    capFont = Math.max(13, capFont * 0.95);
    s.cap.style.fontSize = `${capFont}px`;
  }

  // dial face print, sized from the face width
  const faceW = rw * (s.win.w - 0.006);
  const fs = Math.max(8, faceW * 0.072);
  s.face.style.fontSize = `${fs.toFixed(2)}px`;
  const trackW = faceW * 0.82;        // .tu-track spans 9%–91% of the face
  // a small dial on a short phone: at the 8px floor three-digit numerals (~1.75em) would
  // touch, so print every other one (88 96 104), as a real pocket dial does
  s.face.classList.toggle('is-tight', trackW / 5 < fs * 2);

  // knob over the recess
  const kd = rw * KNOB_D;
  // hit area: generous enough to grab the rim, but stops short of the dial face above it
  const gap = (s.hole.cy - (s.win.y + s.win.h - 0.006)) * rh;
  const hit = Math.max(48, Math.min(kd * 1.3, 2 * gap - 2));
  Object.assign(s.knob.style, {
    left: `${s.hole.cx * rw - hit / 2}px`, top: `${s.hole.cy * rh - hit / 2}px`, width: `${hit}px`, height: `${hit}px`,
  });
  s.knob.style.setProperty('--kd', `${kd}px`);

  // shadows (code-drawn): wall shadow up-right, a flattened cast shadow on the floor, contact AO
  s.shWall.style.transform = `translate(${(1.5 * u).toFixed(1)}px, ${(-0.5 * u).toFixed(1)}px)`;
  s.shFloor.style.transform = `translate(${(1.2 * u).toFixed(1)}px, 0) skewX(-52deg) scaleY(0.13)`;

  // phones: seek buttons under the radio
  s.seek.style.display = mobile ? '' : 'none';
  if (mobile) Object.assign(s.seek.style, { left: '0px', width: `${vw}px`, top: `${feet + 14}px` });

  s.G = { u, rw, rh, left, top, trackW, mobile };
}
