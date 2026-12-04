// Station 05: talking to users. Toy: "Ask why".
// Contract: src/skills/scenes/README.md
//
// Two mugs on a plank: yours (cream, orange rim) and theirs (mint): a founder, over coffee.
// They open with "Honestly? I hate prospecting." You pick your reply from three cards.
// An open question about what actually happened digs one level deeper: the founder leans in,
// takes a sip, and their coffee steams harder. Leading questions, pitches and hypotheticals
// get a polite non-answer and a one-line note, the founder leans back and the coffee goes
// cold until you ask a better one. Three good questions deep the real problem lands, the
// mugs clink, and a card says that's the product.
//
// Sound cues (silent no-ops until /audio/manifest.json exists):
//   listen-clink  two ceramic mugs touching in a small toast (the real problem lands)
//   listen-sip    one short, quiet sip of hot coffee (a good question: they think first)
//   listen-hmm    a polite, unconvinced "hmm" (a bad question gets a non-answer)
//   listen-ding   a soft desk-bell ding as the "that's the product." card lands
//
// Layers (so scroll and play never fight over one transform):
//   update(p) moves the outer wrappers (enter / exit, pure functions of p);
//   the toy animates the inner ones with GSAP, only on the visitor's input.
import './5-listen.css';
import { createText, toyBox, el } from '../station.js';
import { sound } from '../../core/sound.js';

const OPEN = 'Honestly? I hate prospecting.';
const WHO = 'a founder, over coffee';

// Three levels, three questions each. Good ones are open questions about what actually
// happened; the others get a polite non-answer and a note, and you can pick again.
const LEVELS = [
  [
    { q: "So you'd pay for an AI to do it?", a: '…sure, maybe?', note: "leading. they'll say yes to be nice." },
    { q: 'We have a tool for that!', a: 'Cool. Send me a deck.', note: "that's a pitch, not a question." },
    { q: 'When did you last have to find a new client?', a: 'Last month. It ate my whole Tuesday.', good: true },
  ],
  [
    { q: 'Walk me through that Tuesday.', a: 'Googled companies, copied names into a sheet, guessed emails.', good: true },
    { q: 'Would a better CRM help?', a: 'Maybe? We have one somewhere.', note: "that's a fix. ask what happened." },
    { q: 'That must be so frustrating, right?', a: '…yeah, I suppose.', note: 'you answered for them.' },
  ],
  [
    { q: 'So writing the emails is the hard part?', a: 'Sure, I guess.', note: "that's your guess, not their answer." },
    { q: 'Which part of that felt like a waste?', a: "I spend hours building lists and still don't know who's actually ready to buy.", good: true, final: true },
    { q: 'Would you pay to never do that again?', a: 'Depends. Send me pricing.', note: 'hypotheticals get hypothetical answers.' },
  ],
];
// What the founder can say, split by what shares the stage with it: the real problem only
// ever lands after the cards have cleared (it shares the stage with the end card, which sits
// higher); everything else is said over a set of cards. layout() fits each against its own.
const FINAL = LEVELS.flat().find((o) => o.final).a;
const SAYS = [OPEN, ...LEVELS.flat().filter((o) => !o.final).map((o) => o.a)];

// mugs.webp holds both mugs; each is its own cut-out, split in the gap between them
// (measured: left body ends at x 0.481, right body starts at 0.509, both rims at y 0.125).
const CLIP = { me: 'inset(0 50.5% 0 0)', them: 'inset(0 0 0 49.5%)' };
const BASE = { me: '31% 99%', them: '67.7% 99%' };     // centre of each mug's base
const GAP = 0.028;                                    // gap between the bodies, × image width

// How hot the conversation is: the founder's steam. More depth, more steam.
const HEAT = [
  { o: 0.66, sx: 1, sy: 0.8, more: 0.15 },
  { o: 0.78, sx: 1.04, sy: 0.96, more: 0.45 },
  { o: 0.9, sx: 1.08, sy: 1.12, more: 0.8 },
  { o: 1, sx: 1.14, sy: 1.32, more: 1 },
];
const COLD = { o: 0.12, sx: 0.85, sy: 0.45, more: 0 };
const MINE = { o: 0.58, sx: 0.96, sy: 0.82, more: 0.2 };
const LEAN = [{ x: 0, r: 0 }, { x: -0.1, r: -0.5 }, { x: -0.2, r: -1 }];   // x in u, r in degrees

const WISP = '<svg viewBox="0 0 24 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">'
  + '<path class="ls-wisp__glow" d="M12 100C3 85 21 70 12 54S3 25 12 6"/>'
  + '<path class="ls-wisp__core" d="M12 100C3 85 21 70 12 54S3 25 12 6"/></svg>';

function img(src, cls = '', clip = '') {
  const n = document.createElement('img');
  n.src = src; n.alt = ''; n.decoding = 'async'; n.draggable = false;
  if (cls) n.className = cls;
  if (clip) n.style.clipPath = clip;
  return n;
}

function wisps(parent, n, R) {
  for (let i = 0; i < n; i++) {
    const w = el('i', 'ls-wisp', WISP);
    const d = 3.4 + R() * 1.4;
    w.style.setProperty('--x', `${(30 + ((i + R() * 0.8) / n) * 40).toFixed(1)}%`);
    w.style.setProperty('--d', `${d.toFixed(2)}s`);
    w.style.setProperty('--delay', `${(-(i / n) * d - R() * 0.4).toFixed(2)}s`);
    w.style.setProperty('--sx', `${((R() - 0.5) * 50).toFixed(0)}%`);
    w.style.setProperty('--sk', `${((R() - 0.5) * 18).toFixed(1)}deg`);
    w.style.setProperty('--flip', R() > 0.5 ? '-1' : '1');
    parent.appendChild(w);
  }
}

function makeMug(ctx, side, R) {
  const A = ctx.asset('i-skills/mugs');
  const root = el('div', `ls-mug ls-mug--${side}`);      // p: exit (rides the plank out)
  const shades = el('div', 'ls-mug__shades');            // p: shadow appears as it lands
  const shade = el('div', 'ls-mug__shade');              // toy: shrinks while the mug is lifted
  const cast = el('div', 'ls-mug__cast');
  cast.appendChild(img(A.src, '', CLIP[side]));
  shade.append(cast, el('i', 'ls-mug__contact'));
  shades.appendChild(shade);
  const drop = el('div', 'ls-mug__drop');                // p: falls in, lands with a squash
  const pose = el('div', 'ls-mug__pose');                // toy: hops, leans, sips, the clink
  const wall = el('div', 'ls-mug__wall');
  wall.appendChild(img(A.src, '', CLIP[side]));
  const steam = el('div', 'ls-steam');                   // p: fades in once it's down
  const heat = el('div', 'ls-heat');                     // toy: how hot the conversation is
  const more = el('div', 'ls-heat__more');
  wisps(heat, 3, R);
  wisps(more, 3, R);
  heat.appendChild(more);
  steam.appendChild(heat);
  const c = A.coffee[side === 'me' ? 0 : 1];
  steam.style.left = `${(c.cx * 100).toFixed(2)}%`;
  steam.style.top = `${(c.cy * 100).toFixed(2)}%`;
  pose.append(wall, img(A.src, 'ls-mug__img', CLIP[side]), steam);
  drop.appendChild(pose);
  root.append(shades, drop);
  for (const n of [shades, shade, drop, pose]) n.style.transformOrigin = BASE[side];
  return { root, shades, shade, drop, pose, steam, heat, more, lean: { x: 0, r: 0 } };
}

// Falls onto the plank: gravity in, then a squash, a small rebound and settle.
// Returns y (× fall height, negative = above), sq (squash, + = flatter), sh (shadow 0..1).
function landing(t) {
  if (t <= 0) return { y: -1, sq: 0, sh: 0 };
  if (t >= 1) return { y: 0, sq: 0, sh: 1 };
  const T = 0.42;
  if (t < T) { const f = t / T; return { y: -(1 - f * f), sq: 0, sh: f * f }; }
  const k = (t - T) / (1 - T);
  const sq = 0.15 * Math.exp(-4.2 * k) * Math.cos(k * Math.PI * 3.4) * (1 - k);
  const hop = k < 0.3 ? -0.06 * Math.sin((k / 0.3) * Math.PI) : 0;
  return { y: hop, sq, sh: 1 + hop * 2.5 };
}

export default {
  id: 'listen',
  crumb: '## talking to users',

  mount(ctx) {
    const gsap = ctx.gsap;
    const r = ctx.root;
    const s = (ctx.s = { p: 0, level: 0, tried: new Set(), busy: false, done: false, kbd: false, tl: null, cache: new Map() });
    s.text = createText(ctx, {
      n: '05',
      kicker: 'talking to users',
      title: 'Talking to users <em>before</em> a line of code.',
      aside: 'the real problem is usually three questions deep.',
      proof: 'no stress agents started with me prospecting by hand.',
      hint: 'ask the next question',
      side: 'left',
    });
    s.hint = s.text.box.querySelector('.st-hint');

    // ---- the plank, on the floor ----
    s.bench = el('div', 'ls-bench', '<i class="ls-bench__floor"></i><i class="ls-bench__gap"></i>');
    s.bench.appendChild(img(ctx.asset('d-machine/bench').src, 'ls-bench__img'));
    r.appendChild(s.bench);

    // ---- the mugs ----
    const R = ctx.utils.rng(5);
    s.me = makeMug(ctx, 'me', R);
    s.them = makeMug(ctx, 'them', R);
    r.append(s.me.root, s.them.root);
    // the little "tink" where the rims meet
    s.tink = el('div', 'ls-tink', '<i></i><i></i><i></i>');
    s.tink.setAttribute('aria-hidden', 'true');
    r.appendChild(s.tink);

    // ---- depth, written on the floor under the plank ----
    s.depth = el('p', 'ls-depth mono', '<span>&gt; depth</span><i class="ls-pip"></i><i class="ls-pip"></i><i class="ls-pip"></i>');
    s.depth.setAttribute('aria-hidden', 'true');
    s.pips = [...s.depth.querySelectorAll('.ls-pip')];
    r.appendChild(s.depth);

    // ---- what they say: one bubble over their mug ----
    s.talk = el('div', 'ls-talk');
    s.talkPop = el('div', 'ls-talk__pop');
    s.bubble = el('div', 'st-bubble st-bubble--them st-bubble--right ls-bubble');
    s.who = el('span', 'st-bubble__who'); s.who.textContent = WHO;
    s.say = el('span', 'ls-bubble__txt'); s.say.textContent = OPEN;
    s.bubble.append(s.who, s.say);
    s.talkPop.appendChild(s.bubble);
    s.talk.appendChild(s.talkPop);
    r.appendChild(s.talk);

    // ---- what you ask: a note slot, three question cards, and the card at the end ----
    // (on phones the slot sits on the hint's line in the text column; see layout())
    s.ask = el('div', 'ls-ask');
    s.slot = el('div', 'ls-slot');
    s.slotAsk = el('span', 'ls-slot__ask mono', '&gt; your reply');
    s.note = el('span', 'ls-slot__note');
    s.slot.append(s.slotAsk, s.note);
    s.slotWrap = el('div', 'ls-slotwrap');       // p: enter / exit; the slot itself is the toy's
    s.slotWrap.appendChild(s.slot);
    s.qs = el('div', 'ls-qs');
    s.list = el('div', 'ls-list');
    s.list.setAttribute('role', 'group');
    s.list.setAttribute('aria-label', 'Your next question');
    s.q = []; s.qIn = []; s.chips = [];
    LEVELS[0].forEach((o, i) => {
      const q = el('div', 'ls-q');
      const qin = el('div', 'ls-q__in');
      const b = el('button', 'st-chip interactive');
      b.type = 'button';
      b.textContent = o.q;
      b.addEventListener('click', (e) => pick(i, e));
      qin.appendChild(b); q.appendChild(qin); s.list.appendChild(q);
      s.q.push(q); s.qIn.push(qin); s.chips.push(b);
    });
    s.done$ = el('div', 'ls-done');
    s.doneIn = el('div', 'ls-done__in');
    s.card = el('div', 'ls-card', `
      <img class="ls-card__icon" src="/assets/logos/ns.webp" alt="" width="128" height="128" decoding="async">
      <div class="ls-card__body">
        <p class="ls-card__kick">## three questions deep</p>
        <p class="ls-card__title">that's the product.</p>
        <p class="ls-card__line"><b>&gt;</b> buying signals, not lists.</p>
      </div>`);
    const row = el('div', 'ls-done__row');
    s.link = el('a', 'ls-link interactive', 'no stress agents&nbsp;<span aria-hidden="true">↗</span>');
    Object.assign(s.link, { href: 'https://nostressagents.com', target: '_blank', rel: 'noopener' });
    s.link.setAttribute('aria-label', 'No Stress Agents (opens in a new tab)');
    s.again = el('button', 'st-again interactive', '↺ again');
    s.again.type = 'button';
    s.again.setAttribute('aria-label', 'Ask again from the start');
    s.again.addEventListener('click', (e) => reset(e));
    row.append(s.link, s.again);
    s.doneIn.append(s.card, row);
    s.done$.appendChild(s.doneIn);
    s.qs.append(s.list, s.done$);
    s.ask.append(s.slotWrap, s.qs);
    r.appendChild(s.ask);

    // a hidden copy of the ask block and the bubble, so layout() can measure every level
    // and every answer at the real width without touching what's on screen
    s.meas = el('div', 'ls-meas');
    s.meas.setAttribute('aria-hidden', 'true');
    s.meas.inert = true;
    s.mAsk = s.ask.cloneNode(true);
    s.mAsk.querySelectorAll('[role], [aria-label]').forEach((n) => { n.removeAttribute('role'); n.removeAttribute('aria-label'); });
    // no live controls in the copy: each button / link becomes a span with the same classes
    // (they all reset with `all: unset` and set their own display, so they size the same)
    s.mAsk.querySelectorAll('button, a').forEach((n) => {
      const c = el('span', n.className.replace('interactive', '').trim(), n.innerHTML);
      n.replaceWith(c);
    });
    s.mChips = [...s.mAsk.querySelectorAll('.st-chip')];
    s.mQs = s.mAsk.querySelector('.ls-qs');
    s.mDone = s.mAsk.querySelector('.ls-done');
    s.mRow = s.mAsk.querySelector('.ls-done__row');
    s.mTalk = el('div', 'ls-meas__talk');
    s.mBub = s.bubble.cloneNode(true);
    s.mWho = s.mBub.querySelector('.st-bubble__who');
    s.mSay = s.mBub.querySelector('.ls-bubble__txt');
    s.mTalk.appendChild(s.mBub);
    s.meas.append(s.mAsk, s.mTalk);
    r.appendChild(s.meas);

    // screen readers hear the conversation here (the bubble's own text swaps while faded)
    s.sr = el('p', 'ls-sr');
    s.sr.setAttribute('aria-live', 'polite');
    r.appendChild(s.sr);

    gsap.set(s.them.heat, { opacity: HEAT[0].o, scaleX: HEAT[0].sx, scaleY: HEAT[0].sy });
    gsap.set(s.them.more, { opacity: HEAT[0].more });
    gsap.set(s.me.heat, { opacity: MINE.o, scaleX: MINE.sx, scaleY: MINE.sy });
    gsap.set(s.me.more, { opacity: MINE.more });
    gsap.set([s.note, s.doneIn, s.tink], { autoAlpha: 0 });

    // ------------------------------------------------------------------------------------
    // the toy (state lives in s; it changes only on input, and survives scrolling away)
    // ------------------------------------------------------------------------------------
    const U = () => s.G?.u || 10;
    // Every fromTo below sits later in a timeline that is built at the click. GSAP renders a
    // fromTo's start state the moment it's created (immediateRender), which would blank the
    // bubble, the cards and the pips at the click instead of when their beat comes. So each
    // one waits for its own start: NOW is spread into every fromTo's "to" vars.
    const NOW = { immediateRender: false };

    function hop(m, a = 1) {
      return gsap.timeline()
        .to(m.pose, { y: -0.8 * U() * a, scaleX: 0.97, scaleY: 1.04, duration: 0.13, ease: 'power2.out' })
        .to(m.pose, { y: 0, scaleX: 1.05, scaleY: 0.93, duration: 0.11, ease: 'power2.in' })
        .to(m.pose, { scaleX: 1, scaleY: 1, duration: 0.6, ease: 'elastic.out(1, 0.32)' })
        .to(m.shade, { scale: 0.86, opacity: 0.65, duration: 0.13, ease: 'power2.out' }, 0)
        .to(m.shade, { scale: 1, opacity: 1, duration: 0.11, ease: 'power2.in' }, 0.13);
    }
    // a small wobble while they talk
    function talk(m) {
      const r0 = m.lean.r;
      return gsap.timeline()
        .to(m.pose, { rotation: r0 - 2.2, duration: 0.09, ease: 'power1.out' })
        .to(m.pose, { rotation: r0 + 1.6, duration: 0.12, ease: 'power1.inOut' })
        .to(m.pose, { rotation: r0, duration: 0.7, ease: 'elastic.out(1, 0.3)' });
    }
    function lean(m, to, dur = 0.7) {
      m.lean = to;
      return gsap.to(m.pose, { x: to.x * U(), rotation: to.r, duration: dur, ease: 'back.out(2.2)' });
    }
    // they pick the mug up, think over a sip, and set it down (at a new lean)
    function sip(m, to) {
      const u = U();
      const from = m.lean;
      m.lean = to;
      return gsap.timeline()
        .add(() => sound.play('listen-sip'), 0.12)
        .to(m.pose, { y: -2.4 * u, x: (from.x + 0.4) * u, rotation: from.r + 7, duration: 0.32, ease: 'power2.out' })
        .to(m.pose, { y: -2.7 * u, rotation: from.r + 12, duration: 0.42, ease: 'sine.inOut' })
        .to(m.pose, { y: 0, x: to.x * u, rotation: to.r, duration: 0.24, ease: 'power2.in' })
        .to(m.pose, { scaleX: 1.05, scaleY: 0.93, duration: 0.07, ease: 'power1.out' })
        .to(m.pose, { scaleX: 1, scaleY: 1, duration: 0.6, ease: 'elastic.out(1, 0.32)' })
        .to(m.shade, { scale: 0.68, opacity: 0.4, duration: 0.32, ease: 'power2.out' }, 0)
        .to(m.shade, { scale: 1, opacity: 1, duration: 0.24, ease: 'power2.in' }, 0.74);
    }
    function rest(m) {
      m.lean = { x: 0, r: 0 };
      return gsap.to(m.pose, { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1, duration: 0.6, ease: 'back.out(2)' });
    }
    function heat(m, h, dur = 1.1) {
      return gsap.timeline()
        .to(m.heat, { opacity: h.o, scaleX: h.sx, scaleY: h.sy, duration: dur, ease: 'sine.inOut' }, 0)
        .to(m.more, { opacity: h.more, duration: dur, ease: 'sine.inOut' }, 0);
    }
    // rims meet: the founder's mug comes over to yours
    function clink() {
      const W = s.G?.mw || 300;
      const u = U();
      const both = [s.them.pose, s.me.pose];
      return gsap.timeline()
        // both lift a little and lean in until the rims touch
        .to(both, { y: -1.1 * u, duration: 0.24, ease: 'power2.out' }, 0)
        .to(s.them.pose, { x: -GAP * 0.2 * W, rotation: -2.1, duration: 0.24, ease: 'power2.in' }, 0)
        .to(s.me.pose, { x: 0, rotation: 2.1, duration: 0.24, ease: 'power2.in' }, 0)
        .to([s.them.shade, s.me.shade], { scale: 0.82, opacity: 0.6, duration: 0.24, ease: 'power2.out' }, 0)
        .add(() => sound.play('listen-clink'), 0.24)
        .fromTo(s.tink, { autoAlpha: 1, scale: 0.3, y: 0 }, { scale: 1.15, y: -0.6 * u, duration: 0.42, ease: 'power3.out', ...NOW }, 0.24)
        .to(s.tink, { autoAlpha: 0, duration: 0.22, ease: 'power1.in' }, 0.46)
        // and settle back down with a wobble
        .to(both, { x: 0, rotation: 0, duration: 1.1, ease: 'elastic.out(1.2, 0.35)' }, 0.26)
        .to(both, { y: 0, duration: 0.26, ease: 'power2.in' }, 0.3)
        .to([s.them.shade, s.me.shade], { scale: 1, opacity: 1, duration: 0.26, ease: 'power2.in' }, 0.3);
    }
    function say(text) {
      return gsap.timeline()
        .to(s.bubble, { scale: 0.86, opacity: 0, y: 6, duration: 0.14, ease: 'power2.in' })
        .add(() => { s.say.textContent = text; s.bubble.classList.toggle('is-final', text === FINAL); })
        .fromTo(s.bubble, { scale: 0.5, opacity: 0, y: 14, rotation: 3 },
          { scale: 1, opacity: 1, y: 0, rotation: 0, duration: 0.62, ease: 'back.out(2.3)', ...NOW });
    }
    // the label (or the last note, after two bad picks in a row) steps out, then the note pops in
    function showNote(text) {
      return gsap.timeline()
        .to([s.slotAsk, s.note], { autoAlpha: 0, y: -6, duration: 0.18, ease: 'power2.in' }, 0)
        .add(() => { s.note.textContent = text; }, 0.2)
        .fromTo(s.note, { autoAlpha: 0, y: 10, rotation: -2 }, { autoAlpha: 1, y: 0, rotation: 0, duration: 0.6, ease: 'back.out(2.2)', ...NOW }, 0.2);
    }
    function hideNote() {
      return gsap.timeline()
        .to(s.note, { autoAlpha: 0, y: -6, duration: 0.18, ease: 'power2.in' }, 0)
        .to(s.slotAsk, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power2.out' }, 0.15);
    }
    function fillPip(i) {
      return gsap.timeline()
        .add(() => s.pips[i].classList.add('is-on'))
        .fromTo(s.pips[i], { scale: 0.3 }, { scale: 1, duration: 0.5, ease: 'back.out(3)', ...NOW });
    }
    function focusFirst() {
      const b = s.chips.find((_, j) => !s.tried.has(j));
      if (b && !ctx.root.inert) b.focus({ preventScroll: true });
    }
    // swap the question cards for the next level
    function deal(level) {
      return gsap.timeline()
        .to(s.qIn, { y: 16, autoAlpha: 0, rotation: (j) => [-3, 2, -1.5][j], duration: 0.2, stagger: 0.045, ease: 'power2.in' })
        .add(() => {
          LEVELS[level].forEach((o, j) => {
            const b = s.chips[j];
            b.textContent = o.q;
            b.removeAttribute('aria-disabled');
            b.classList.remove('is-picked');
          });
          s.tried.clear();
        })
        .fromTo(s.qIn, { y: 26, autoAlpha: 0, scale: 0.94, rotation: 0 },
          { y: 0, autoAlpha: 1, scale: 1, duration: 0.6, stagger: 0.085, ease: 'back.out(2.2)', ...NOW })
        // the new cards take a pick as soon as they're up (pick() finishes this animation first)
        .add(() => { s.busy = false; if (s.kbd) focusFirst(); }, '-=0.5');
    }
    const others = (i) => s.qIn.filter((_, j) => j !== i);

    // a pitch, a leading question, a hypothetical: polite non-answer, they lean back, it cools
    function stall(i, o) {
      s.tried.add(i);
      return gsap.timeline({ onComplete: () => { s.busy = false; } })
        .add(hop(s.me), 0)
        .add(() => sound.play('listen-hmm'), 0.28)
        .add(lean(s.them, { x: 1, r: 3.2 }), 0.25)
        .add(heat(s.them, COLD, 0.9), 0.3)
        .add(say(o.a), 0.42)
        .add(talk(s.them), 0.6)
        .add(() => { s.sr.textContent = `They say: ${o.a} Note: ${o.note}`; }, 0.6)
        .add(showNote(o.note), 0.87)
        .to(s.qIn[i], { autoAlpha: 0.38, duration: 0.3 }, 1)
        .add(() => {
          // tried: dimmed and inert to pick() (it checks s.tried), but still in the tab order
          const b = s.chips[i];
          const had = document.activeElement === b;
          b.classList.remove('is-picked');
          b.setAttribute('aria-disabled', 'true');
          s.busy = false;
          if (s.kbd || had) focusFirst();
        }, 1);
    }
    // an open question: they lean in, take a sip, the coffee steams harder, one level deeper
    function dig(i, o) {
      const lv = ++s.level;
      return gsap.timeline({ onComplete: () => { s.busy = false; } })
        .add(hop(s.me), 0)
        .add(hideNote(), 0)
        .to(others(i), { autoAlpha: 0.38, duration: 0.25 }, 0.05)
        .add(sip(s.them, LEAN[lv]), 0.3)
        .add(heat(s.them, HEAT[lv], 1.2), 0.55)
        .add(fillPip(lv - 1), 0.55)
        .add(say(o.a), 1.3)
        .add(talk(s.them), 1.45)
        .add(() => { s.sr.textContent = `They say: ${o.a}`; }, 1.45)
        .add(deal(lv), 2.4);
    }
    // the third good question: the real problem, a toast, the product
    function solve(i, o) {
      s.level = 3;
      s.done = true;
      const icon = s.card.querySelector('.ls-card__icon');
      const row = s.link.parentNode;
      const tl = gsap.timeline({ onComplete: () => { s.busy = false; if (s.kbd) s.again.focus({ preventScroll: true }); } })
        .add(hop(s.me), 0)
        .add(hideNote(), 0)
        .to(others(i), { autoAlpha: 0.38, duration: 0.25 }, 0.05)
        .add(sip(s.them, { x: 0, r: 0 }), 0.3)
        .add(heat(s.them, HEAT[3], 1.4), 0.55)
        .add(fillPip(2), 0.55)
        // that was the one: the table clears while they think, and the real problem lands
        // with the stage to itself (layout() counts on this: no cards under the long answer)
        .to(s.qIn, { y: 18, autoAlpha: 0, rotation: (j) => [-4, 3, -2][j], duration: 0.24, stagger: 0.05, ease: 'power2.in' }, 0.95)
        .to(s.slot, { autoAlpha: 0, duration: 0.2 }, 0.95)
        .add(say(o.a), 1.3)
        .add(talk(s.them), 1.45)
        .add(() => { s.sr.textContent = `They say: ${o.a}`; }, 1.45)
        .add(clink(), 3)
        .add(heat(s.me, HEAT[2], 1), 3.1);
      // on the narrowest phones the real problem can't clear the end card: it steps back as the
      // card lands (screen readers already have it)
      if (s.G?.yieldEnd) tl.to(s.bubble, { opacity: 0, y: 6, scale: 0.92, duration: 0.3, ease: 'power2.in' }, 3.25);
      return tl
        // the card, its icon and the link row all take their start pose in the same instant the
        // block shows (the icon and the row then wait their turn), never earlier
        .set(s.card, { y: -34, opacity: 0, rotation: -7, scale: 0.88 }, 3.45)
        .set(icon, { scale: 0.4, rotation: -14 }, 3.45)
        .set(row, { opacity: 0, y: 8 }, 3.45)
        .set(s.doneIn, { autoAlpha: 1 }, 3.45)
        .to(s.card, { y: 0, opacity: 1, rotation: -1.2, scale: 1, duration: 0.8, ease: 'back.out(2.4)' }, 3.45)
        .add(() => {
          sound.play('listen-ding');
          s.sr.textContent = "That's the product: No Stress Agents. Buying signals, not lists.";
        }, 3.6)
        .to(icon, { scale: 1, rotation: 0, duration: 0.7, ease: 'back.out(3)' }, 3.6)
        .to(row, { opacity: 1, y: 0, duration: 0.45, ease: 'power2.out' }, 4.1);
    }

    function pick(i, e) {
      if (s.busy || s.done || s.tried.has(i)) return;
      const o = LEVELS[s.level][i];
      if (s.tl?.isActive()) s.tl.progress(1);   // land the last beat before starting the next
      s.busy = true;
      s.kbd = !!e && e.detail === 0;     // keyboard "clicks" have detail 0: keep focus on the cards
      s.text.done();
      s.chips[i].classList.add('is-picked');
      s.tl = o.final ? solve(i, o) : o.good ? dig(i, o) : stall(i, o);
    }

    function reset(e) {
      s.tl?.kill();
      s.kbd = !!e && e.detail === 0;
      s.busy = true; s.done = false; s.level = 0; s.tried.clear();
      s.sr.textContent = `They say: ${OPEN}`;
      s.tl = gsap.timeline({ onComplete: () => { s.busy = false; } })
        .to(s.doneIn, { autoAlpha: 0, y: 10, duration: 0.25, ease: 'power2.in' }, 0)
        .set(s.doneIn, { y: 0 }, 0.26)
        .add(rest(s.me), 0)
        .add(rest(s.them), 0)
        .add(heat(s.them, HEAT[0], 0.8), 0)
        .add(heat(s.me, MINE, 0.8), 0)
        .add(() => s.pips.forEach((p) => p.classList.remove('is-on')), 0.1)
        .set(s.note, { autoAlpha: 0 }, 0)
        .add(say(OPEN), 0.3)
        .add(talk(s.them), 0.48)
        // they speak first, then your cards come back
        .to(s.slot, { autoAlpha: 1, duration: 0.3 }, 0.7)
        .to(s.slotAsk, { autoAlpha: 1, y: 0, duration: 0.3 }, 0.7)
        .add(deal(0), 0.75);
    }

    const relayout = () => { layout(ctx); this.update(s.p, ctx); };
    relayout();
    addEventListener('film:resize', relayout);
    document.fonts?.ready.then(relayout);
  },

  update(p, ctx) {
    const s = ctx.s;
    s.text.update(p);
    s.p = p;
    const G = s.G;
    if (!G) return;
    const { seg, steppedSpring, clamp, easeInOut } = ctx.utils;
    const set = (n, k, v) => {
      let c = s.cache.get(n);
      if (!c) s.cache.set(n, (c = {}));
      if (c[k] !== v) { c[k] = v; n.style[k] = v; }
    };
    const op = (v) => (v <= 0 ? '0' : v >= 1 ? '1' : v.toFixed(3));
    const fx = (n) => n.toFixed(1);
    // exit: the plank sinks and takes the mugs with it (one drop for all three, so the
    // mugs stay standing on it until they're all off the bottom of the screen)
    const sink = seg(p, 0.87, 0.985);
    const drop = sink * sink * G.drop;

    // the plank pops up out of the floor first, and drops away last
    const kb = steppedSpring(seg(p, 0.02, 0.075), 8);
    set(s.bench, 'opacity', op(seg(p, 0.02, 0.04)));
    set(s.bench, 'transform', `translate3d(0, ${fx((1 - kb) * G.popB + drop)}px, 0)`);

    // the mugs fall onto it one after the other, then steam
    [[s.me, 0.045], [s.them, 0.065]].forEach(([m, a]) => {
      const L = landing(seg(p, a, a + 0.07));
      set(m.root, 'opacity', p > a ? '1' : '0');
      set(m.root, 'transform', `translate3d(0, ${fx(drop)}px, 0)`);
      set(m.drop, 'transform', `translate3d(0, ${fx(L.y * G.D)}px, 0) scale(${(1 + L.sq * 0.6).toFixed(3)}, ${(1 - L.sq).toFixed(3)})`);
      set(m.shades, 'opacity', op(L.sh));
      set(m.shades, 'transform', `scale(${(0.55 + 0.45 * L.sh).toFixed(3)})`);
      set(m.steam, 'opacity', op(seg(p, a + 0.065, a + 0.115) * (1 - seg(p, 0.8, 0.84))));
    });

    // they speak first: the bubble pops out of its tail once their mug is down...
    const kt = steppedSpring(seg(p, 0.105, 0.15), 8);
    const et = easeInOut(seg(p, 0.8, 0.85));
    set(s.talkPop, 'opacity', op(seg(p, 0.105, 0.12) * (1 - et)));
    set(s.talkPop, 'transform', `translate3d(0, ${fx(et * G.u)}px, 0) scale(${(0.5 + 0.5 * kt - 0.25 * et).toFixed(3)})`);

    // ...then your reply cards are dealt in, one at a time
    const card = (n, i) => {
      const a = 0.14 + i * 0.013;
      const k = steppedSpring(seg(p, a, a + 0.035), 8);
      const o = easeInOut(seg(p, 0.8 + i * 0.01, 0.84 + i * 0.01));
      set(n, 'opacity', op(clamp(seg(p, a, a + 0.035) * 3) * (1 - o)));
      set(n, 'transform', `translate3d(0, ${fx(((1 - k) * 1.8 + o * 1.4) * G.u)}px, 0)`);
    };
    card(s.slotWrap, 0);
    s.q.forEach((q, i) => card(q, i + 1));
    card(s.done$, 1);
    card(s.depth, 3);
  },
};

// Lays the toy out in px from the viewport (mount + 'film:resize'; never in update).
// Everything that can grow (the cards at each level, the end card, every answer) is measured
// on a hidden copy, and the mugs, the plank and the bubble make room for it, so nothing
// collides on short screens. Answers said over cards are fitted under the cards; the real
// problem (said after they clear) only has to fit under the end card.
function layout(ctx) {
  const s = ctx.s;
  const r = ctx.root;
  const B = toyBox(ctx, 'left');
  const { u, mobile, vw, vh } = B;
  const MA = ctx.asset('i-skills/mugs');
  const BA = ctx.asset('d-machine/bench');
  const px = (n) => `${n.toFixed(1)}px`;

  // ---- the ask block: where it starts, how wide, how tall it can get ----
  // tight: the last resort on the smallest phones (closer cards, no "a founder" label)
  // side: the bubble stands beside the mugs (see below); its tail then reaches the cream mug
  // first, so it always keeps the "a founder" label to say whose words these are
  // cardsBottom: the lowest any level's cards reach; endBottom: the end card and its link row;
  // rowMid: the middle of the link row's text (on the sand, it turns ink: see the CSS)
  let top, left, width, cardsBottom, endBottom, rowMid;
  let tight = false, side = false;
  const who = () => { s.who.style.display = s.mWho.style.display = tight && !side ? 'none' : ''; };
  const place = (t) => {
    tight = t;
    r.classList.toggle('ls--tight', tight);
    who();
    if (!mobile) {
      top = Math.max(9 * u, 96);               // level with the kicker
      left = B.x + 1 * u;
      width = Math.min(38 * u, B.w - 2 * u);
    } else {
      // the coaching note takes the hint's line (the hint is gone after the first pick);
      // the cards start right under the text column
      const hb = s.hint.getBoundingClientRect();   // the hint never moves; only fades
      const tb = s.text.box.getBoundingClientRect();
      top = tb.bottom + (tight ? 6 : 12);
      left = 20;                               // flush with the text column on phones
      width = vw - 40;
      r.style.setProperty('--ls-slot-top', px(hb.top - top));
      r.style.setProperty('--ls-slot-h', px(hb.height));
    }
    s.mAsk.style.width = px(width);
    // tallest the cards get at any level (the end card is out of flow, so it doesn't count)
    const save = s.mChips.map((b) => b.textContent);
    let h = 0;
    for (const L of LEVELS) {
      L.forEach((o, j) => { s.mChips[j].textContent = o.q; });
      h = Math.max(h, s.mAsk.offsetHeight);
    }
    s.mChips.forEach((b, j) => { b.textContent = save[j]; });
    cardsBottom = top + h;
    endBottom = top + s.mQs.offsetTop + s.mDone.offsetTop + s.mDone.offsetHeight;
    rowMid = top + s.mQs.offsetTop + s.mDone.offsetTop + s.mRow.offsetTop + s.mRow.offsetHeight / 2;
  };
  place(false);

  // tallest the bubble gets at a given width, for a set of lines
  const bubH = (w, says) => {
    s.mTalk.style.width = px(w);
    let h = 0;
    for (const t of says) { s.mSay.textContent = t; h = Math.max(h, s.mBub.offsetHeight); }
    return h;
  };
  // the real problem sets as evenly as it can: the narrowest bubble that keeps its line count,
  // so the punchline never ends on a short dangling line
  const finalW = (w) => {
    const h = bubH(w, [FINAL]);
    let lo = w * 0.4, hi = w;
    while (hi - lo > 1) { const m = (lo + hi) / 2; if (bubH(m, [FINAL]) > h) lo = m; else hi = m; }
    return Math.ceil(hi) + 1;
  };

  // ---- the mugs, the plank and the bubble, from the floor up ----
  const bw = mobile ? Math.min(B.w * 0.86, 330) : Math.min(B.w * 0.94, 42 * u);
  const bh = (bw / BA.aspect) * (mobile ? 1.25 : 1.2);
  const tailAt = mobile ? 0.64 : 0.585;        // where the tail lands, × mug-pair width: the mint rim
  // side: on the smallest phones the bubble steps off the mugs and stands beside them (left of
  // the pair, tail on its right side), so the mugs keep their size and their steam stays in view
  r.classList.remove('ls--side');
  // the basketball rests at the bottom left on phones (its top ~vh - 45): the bubble beside the
  // mugs starts at the same left edge, so it stays 8px or more above it
  const overBall = vh - 53;
  // lift: tail tip to the top of the mug image (whose top ~12% is above the rims);
  // negative lets the tail come down onto the rim. Side: the bubble's bottom above the plank's back edge
  const geo = (mw, bBottom, lift) => {
    const mh = mw / MA.aspect;
    const bTop = bBottom - bh;
    const mBase = bTop + bh * 0.34;            // on the plank's top, a little in from the back edge
    const mTop = mBase - mh * 0.99;
    const mx = mobile ? B.x + B.w - mw - 4     // right, so their bubble's tail lands on their mug
      : B.cx + 1.5 * u - mw / 2;
    if (side) {
      const talkRight = mx + 0.05 * mw;        // just over the tip of the cream mug's handle
      const talkBottom = Math.min(bTop - lift, overBall);
      return { mw, mh, bBottom, bTop, mTop, mx, talkRight, talkW: talkRight - B.x, talkBottom, lift };
    }
    const talkRight = Math.min(B.x + B.w, mx + tailAt * mw + 30);   // the tail sits 30px in from the right
    const talkW = mobile ? talkRight - B.x : Math.min(31 * u, talkRight - B.x);
    const talkBottom = mTop - lift - 8;        // 8: the bubble's tail
    return { mw, mh, bBottom, bTop, mTop, mx, talkRight, talkW, talkBottom, lift };
  };
  // room to spare above the bubble: every line said over the cards must clear the cards, and
  // the real problem (said once the cards are gone) must clear the end card and its links
  // (side: the mugs stand under the cards' right ends, so their rims must clear the cards too)
  const room = (g) => {
    const gap = mobile ? 12 : 2.4 * u;
    return Math.min(
      g.talkBottom - bubH(g.talkW, SAYS) - (cardsBottom + gap),
      g.talkBottom - bubH(g.talkW, [FINAL]) - (endBottom + gap),
      side ? g.mTop + 0.1 * g.mh - (cardsBottom + 4) : Infinity,
    );
  };

  let mw = mobile ? Math.min(B.w * 0.55, 220) : Math.min(27 * u, B.w * 0.6);
  let bBottom = mobile ? B.floorY + 0.085 * vh : B.floorY + 5 * u;
  let lift = mobile ? 10 : 3.4 * u;            // desktop: room under the bubble for their steam
  let bMax = mobile ? vh - 30 : vh - 4.6 * u;  // the depth line still fits under the plank
  let mwMin = mobile ? B.w * 0.4 : Math.max(B.w * 0.42, 17 * u);
  let stamp = false;                           // the depth line on the plank's front edge
  r.classList.remove('ls--stamp');
  let g = geo(mw, bBottom, lift);
  let short = -room(g);
  const fix = (fn) => { if (short > 0) { fn(); g = geo(mw, bBottom, lift); short = -room(g); } };
  const forward = () => fix(() => { bBottom = Math.min(bMax, bBottom + short); });
  const shrink = () => { while (short > 0 && mw > mwMin) fix(() => { mw = Math.max(mwMin, mw - 6); }); };
  // 1. stand the plank further forward on the floor
  forward();
  // 2. take some of the gap under the bubble
  fix(() => { lift = Math.max(mobile ? 2 : 1.2 * u, lift - short); });
  // 3. smaller mugs
  shrink();
  if (mobile) {
    // 4. the tail comes down onto their rim
    fix(() => { lift = Math.max(-0.2 * g.mh, lift - short); });
    // 5. the depth line is stamped on the plank's front edge, so the plank can stand right
    //    at the front of the floor
    if (short > 0) {
      stamp = true;
      r.classList.add('ls--stamp');
      bMax = vh - 8;
      forward();
    }
    // 6. the bubble steps off the mugs and stands beside them, so the mugs can grow back and
    //    keep their steam in view. It starts with its tail level with the rims and comes down
    //    a little past the plank's back edge (clear of the ball) before the mugs get smaller.
    const sideFit = (lo) => {
      mw = Math.min(B.w * 0.5, 200);
      lift = Math.max(2, 0.44 * (mw / MA.aspect) - 0.34 * bh);
      g = geo(mw, bBottom, lift); short = -room(g);
      fix(() => { lift = Math.max(-6, lift - short); });
      mwMin = lo;
      shrink();
    };
    if (short > 0) {
      const over = { mw, lift };
      side = true;
      who();
      r.classList.add('ls--side');
      sideFit(B.w * 0.45);
      // 7. closer cards (the bubble keeps its label here), then the same again
      if (short > 0) {
        place(true);
        sideFit(B.w * 0.34);
      }
      // 8. too narrow (~340px) for a bubble that fits beside the mugs: it goes back over them,
      //    at full width, onto the tops of the mugs (the real problem may then step back for
      //    the end card: G.yieldEnd). Whichever comes closer to fitting wins.
      if (short > 0) {
        const beside = { mw, lift, short };
        side = false;
        who();                                 // over the mugs, its tail says whose it is: no label
        ({ mw, lift } = over);
        g = geo(mw, bBottom, lift); short = -room(g);
        mwMin = B.w * 0.32;
        shrink();
        fix(() => { lift = Math.max(-0.55 * g.mh, lift - short); });
        if (short >= beside.short) { side = true; who(); ({ mw, lift } = beside); g = geo(mw, bBottom, lift); short = -room(g); }
        r.classList.toggle('ls--side', side);
      }
    }
  }
  s.short = Math.max(0, Math.round(short));    // 0 = everything fits (read by the test scripts)
  r.dataset.lsShort = s.short;
  // the end card's link row came down onto the sand (very short screens): cream on sand is
  // hard to read, so it turns ink there
  r.classList.toggle('ls--row-sand', rowMid > B.floorY);

  const { mh, bTop, mTop, mx, talkRight, talkW, talkBottom } = g;
  // side: the tail comes out of the bubble's right side, level with the rims (the CSS keeps it
  // on the bubble whatever its height)
  r.style.setProperty('--ls-tail-b', px(talkBottom - (mTop + 0.2 * mh) - 8));
  r.style.setProperty('--ls-final-w', px(finalW(talkW)));
  const bx = mobile ? Math.min(vw - 8 - bw, Math.max(56, mx + mw / 2 - bw / 2)) : B.cx + 1 * u - bw / 2;

  Object.assign(s.bench.style, { left: px(bx), top: px(bTop), width: px(bw), height: px(bh) });
  for (const m of [s.me, s.them]) {
    Object.assign(m.root.style, { left: px(mx), top: px(mTop), width: px(mw), height: px(mh) });
    m.root.style.setProperty('--sw', px(Math.max(1.4, mw * 0.0105)));
  }
  Object.assign(s.talk.style, { left: px(talkRight - talkW), top: px(talkBottom), width: px(talkW) });
  Object.assign(s.ask.style, { left: px(left), top: px(top), width: px(width) });
  Object.assign(s.tink.style, { left: px(mx + 0.495 * mw), top: px(mTop - 0.03 * mh - 1.1 * u), width: px(Math.max(26, 4 * u)) });
  Object.assign(s.depth.style, stamp
    // centred on the plank's front face (rows 0.44–0.95 of bench.webp)
    ? { left: px(bx + 12), top: px(bTop + 0.695 * bh) }
    : { left: px(bx + (mobile ? 10 : 1.6 * u)), top: px(bBottom + (mobile ? 9 : 1.3 * u)) });

  s.G = {
    u, mobile, mw, mh,
    D: mobile ? 80 : 9 * u,                    // how far the mugs fall in from
    popB: mobile ? 16 : 2.4 * u,
    drop: vh - mTop + 30,                      // the exit: far enough to clear the mugs too
    // the real problem would run into the end card (only the narrowest phones): it steps back
    yieldEnd: talkBottom - bubH(talkW, [FINAL]) - endBottom < 4,
  };
  // resized with the toy already finished: show or hide the last line to match
  if (s.done && !s.tl?.isActive()) ctx.gsap.set(s.bubble, s.G.yieldEnd ? { opacity: 0 } : { opacity: 1, y: 0, scale: 1 });
  s.cache.clear();
}
