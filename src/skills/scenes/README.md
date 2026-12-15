# Skills page: scene contract

Read this, `src/scenes/README.md` (the home page's scene contract, which still applies) and `src/skills/shared.js` before touching a scene.

## The page
`/skills/` (`skills/index.html`) runs the same film engine as the home page: the scroll is the playhead, the green wall and sand floor never move, props pop in with springs. **Twelve years, several acquired skills:** five skill scenes in the order Saransh picked them up, between an intro and an outro. A year timeline runs along the bottom of the floor (2014 · 2019 · 2024 · 2026 · now) and the site's basketball rolls from year to year.

**Nothing on this page takes input.** No buttons, no hovers, no drags, no "click to…". The visitor only scrolls, and each scene plays like a short piece of motion design: highly stimulating, crafted, a no-brainer to watch. Saransh rejected the previous version for being toys you had to play with ("brring brring, t-shirt changes, no!"). He wants people impressed by simply scrolling.

## Who Saransh is (copy must stay true to this)
- Founder. Builds products with a small team he trained: **he decides what to make and exactly what to research; the team writes the code.** He does product design, UX, taste, scanning the market, talking to customers, marketing and the creative strategy of each product. **Never say or imply he writes code.**
- Witty Vogue, Indore, 2014: his first company, at 18. Witty t-shirts and accessories, "wear your wits". 4000+ sold online in the first 6 months.
- Dubai (e-commerce startup), then Dublin 2018: MSc Digital Marketing, DCU. Inside sales on Spotify and Channel 4 audio, video and display ads for Ireland/NI (Digitize New Media, Dec 2019 – Jun 2023), then Salesforce CRM and Sales Excellence Manager at AbbVie (Jun 2023 – May 2024).
- 2024: quit to build. Envo (envo.club), a rewards app for climate action, "We're not here to save the planet." beVisioneers (Mercedes-Benz) fellow.
- Gud For Us (gudforus.com): scan a food or cosmetic label, get a health score; idea to App Store in about two months. Dyuknow: Uber for hospitality staffing.
- No Stress Agents (nostressagents.com), London, launched on Product Hunt Nov 2026: an agentic SDR. Finds decision-makers with real buying signals, verifies them, writes emails in your voice, sends from your own mailbox. "Cold outreach, done before your coffee's cold."
- Voice: short lines, lowercase mono terminal lines (`>`), dry wit, no hype, no buzzwords, nothing he can't back up. Don't invent metrics, clients, testimonials or real company names. Invented example companies must be obviously generic ("a bakery in Rathmines", "Kettle & Co.").

## Files you own
- **Only** `src/skills/scenes/<n>-<id>.js` and `<n>-<id>.css`. Every CSS selector starts with `.scene--<id>`.
- Scratch files (test scripts, screenshots) go in `shots/<id>/` (gitignored). Nowhere else.
- Do **not** edit `src/core/*`, `src/styles/*`, `src/skills/shared.*`, `scenes/index.js`, `timeline.*`, the intro/outro, any HTML, other scenes, `public/assets/*` or the manifest. If you need something there, say so in your report and work around it locally.
- Do not start a dev server; the lead keeps one at http://localhost:5180 (this page: http://localhost:5180/skills/). Do not run `npm install` or any git command that changes anything.

## The module
```js
import './1-story.css';
import { skillText, showBox, stage, el } from '../shared.js';

export default {
  id: 'story', crumb: '## storytelling',
  mount(ctx) {
    ctx.s = { text: skillText(ctx, { n: '01', when: '2014', where: 'indore', title: 'Storytelling', line: '…', proof: '…', side: 'left' }) };
    // build the picture inside ctx.root; lay it out in px from showBox(ctx, side) on mount and on 'film:resize'
  },
  update(p, ctx) {
    ctx.s.text.update(p);   // REQUIRED: the words step in and out on the shared timing
    // everything else: pure functions of p
  },
};
```
- The stub for your scene already holds the agreed words (`skillText(...)`). Keep them; only change them if your brief says so.
- **Local progress p:** 0–0.15 enter (the picture starts building as the words step in), 0.15–0.85 the show, 0.85–1 exit (everything clears; the stage ends empty so the next scene starts on a clean wall). Your range overlaps the scene before and after by 0.01 of global progress: start and end clean.
- **Pure functions of p.** Scrolling up must exactly undo scrolling down. `tick(t)` is allowed only for small ambient life (a blinking cursor, a lamp's glow); never for story beats.
- **Something is always moving during the show.** At any p between 0.15 and 0.85 a visitor scrolling a little should see the picture change. Beats are short: the whole scene is about two screens of scroll, so each beat must read at a brisk scroll.
- **Feel:** the home page's language: cut-outs with code-drawn shadows (`ctx.prop(id, { shadow: 'floor' | 'wall' | 'both' })`), `steppedSpring` pops, a little overshoot, then stillness. Crafted, tactile, witty. Never a generic web-UI look (no cards with drop shadows from a component library).
- **Layout:** `showBox(ctx, side)` is the px box for your picture: the half of the frame opposite the words on desktop, the lower part of the screen on phones. Lay out on mount and on `film:resize` (never read layout in `update`). Works at 1440×900, 1280×720 and 390×844.
- **The bottom strip is the timeline's:** keep the bottom 12% of the screen (desktop) / 10% (phones) clear. Things standing on the floor stand at the horizon (`--horizon`, 78vh) and stay above it.
- `pointer-events` are off for the whole page; don't turn them on.
- Performance: transform/opacity in `update`, no layout reads there, 60fps. Pre-build DOM on mount; don't create elements in `update`.

## Assets you may use
`ctx.asset(id)` → `{ src, w, h, aspect, ... }` (see `public/assets/manifest.json`). No text inside images: every word is HTML. Useful: `c-route/headset` (90s call-centre headset), `g-curious/magnifier`, `g-curious/kiss` (*The Kiss* by Hayez, framed on a small easel), `d-machine/envelope` (cream envelope, orange wax seal), `d-machine/plane-1` (an envelope half-folded into a paper plane), `d-machine/plane-2` (the paper plane), `c-route/tshirt`, `d-machine/bell`, `d-machine/bench` (pale-oak plank), `g-curious/notebooks`, `logos/envo`, `logos/gud`, `logos/ns` (app icons). The basketball is `var(--ball)` (CSS) but it belongs to the timeline: don't use it.

## Checking your work (required before you report)
- Screenshots: `node tools/shoot.mjs --url http://localhost:5180/skills/ --p <global p list> --vp desktop,mobile --out shots/<id>` at ~8 points across your range (enter, every beat, exit) plus one just outside each end. Add `--scrub` on a few to catch bugs that only show while scrolling. It prints console errors and exits 1 if any occurred. Then `node tools/sheet.mjs shots/<id> 4 desktop` (and `mobile`) and **look at every sheet**. Also check 1280×720 (`--vp laptop`).
- Global p for local p: `g = start + p * (end - start)` with your range from `scenes/index.js`.
- `node tools/reverse.mjs --url http://localhost:5180/skills/` compares scrolling down and up; `node tools/fps.mjs --url http://localhost:5180/skills/` measures frame rate. Run both before you report (they cover the whole page; read the lines about your range).
- Jump straight to a moment in a browser with `http://localhost:5180/skills/?p=0.3&debug`.

## Report
Return: what you built (3–5 lines, beat by beat with local p), any copy you added, the sheet paths you looked at, anything you needed outside your files, and problems you couldn't solve.

---

# Scene briefs

Ranges are global progress. Every scene: the shared words via `skillText` (already in the stub), the picture in `showBox`. The briefs are the lead's design; you own the craft. If a beat doesn't work on screen, make it work in the same spirit and say what you changed.

## 1 · story: Storytelling · 2014 · Indore (words left)
**Idea:** a spill of loose letters becomes a line people paid to wear.
- **Enter:** ~30 letter tiles from "wear your wits." drift in across the right half from off-stage: different sizes and weights of Bricolage, a few in Instrument Serif italic, cream, mint and orange, at different depths (scale + a touch of blur on the far ones), rotated, like a typesetter's tray tipped over.
- **Show, beat 1:** the letters fly into place one after another (stagger, spring with overshoot) and set the line big: `wear / your / wits.` stacked, Bricolage 800 cream, the period orange.
- **Beat 2:** a kraft-paper swing tag on a jute string swings in from above and settles hanging off the line (a damped pendulum as a function of p). On the tag, in mono: `witty vogue · indore · 2014`, a big `500+` that counts up from 0 as it settles, and `sold in the first 7 months`. Draw the tag in code: kraft gradient, punched hole with a reinforcing ring, a little paper grain.
- **Exit:** the line breaks apart, letters scatter and fall out of frame; the tag swings off.
- No t-shirt.

## 2 · sell: Selling & persuasion · 2019–2024 · Dublin (words right)
**Idea:** five years turning "no" into "yes", on an airport split-flap board.
- **Enter:** a split-flap (Solari) board drops in on the left: code-drawn, a charcoal housing with a subtle bevel and four screws, one row of 10 flap cells (cream capitals on near-black flaps, a hairline split across each cell's middle, a soft shadow under the top half). A small mono label above it: `the prospect says:`.
- **Show:** the board flips through the conversation: `NO.` → `NOT NOW.` → `MAYBE.` → `TELL ME MORE` → `LET'S TALK` → `YES.` Every change flips each cell through 2–4 intermediate characters (deterministic per cell, staggered left to right), with the top half folding down in 3D (rotateX). `YES.` lands in orange. Under the board, one short mono line of his side of the call appears with each change, e.g. `> fair. what would change your mind?`, `> who else should be in the room?`: persuasion is asking good questions, not pitching.
- The headset (`c-route/headset`) hangs from a small hook on the board's top-right corner and sways a little with each flip.
- **Exit:** the board flips to blank and lifts away.
- No phone, no ringing.

## 3 · judge: Good judgement · 2024 · Dublin (words left)
**Idea:** most ideas don't survive a close look. One did.
- **Enter:** ~8 sticky notes pin themselves to the wall in a loose grid on the right (code-drawn: cream, mint and pale-orange paper with a soft curl shadow and a pushpin), each with a short idea in Instrument Serif italic. Generic and light: `a smarter to-do list`, `a social network for plant people`, `split the bill, again`, `a newsletter about newsletters`, `dating for dog owners`, `a smart fridge for offices`, … plus the survivor `climate action, rewarded`. Never mock categories his own products are in (AI agents or SDRs, staffing marketplaces, food or cosmetic label scanning, climate apps).
- **Show:** the magnifying glass (`g-curious/magnifier`) sweeps across the notes on a smooth path driven by p. Inside the lens, the note under it shows magnified (a scaled copy clipped to the lens circle), revealing a verdict line under the idea in mono: `nobody asked`, `already exists`, `users said "meh"`, `no one would pay`. Once the lens has passed, the note gets an orange strike-through, unpins and tumbles down past the horizon (gravity + rotation).
- **Payoff:** the lens rests on `climate action, rewarded` → verdict `people want this`. The note turns orange, flies to the middle of the picture and gets a round rubber stamp `envo · 2024`.
- **Exit:** the note and the glass clear the stage.

## 4 · gtm: GTM engineering · 2026 · London (words left)
**Idea:** outbound as a machine: signals in, paper planes out.
- **Enter:** a slim outbound machine assembles across the right half on a thin conveyor line: three stations, code-drawn in the house materials (cream enamel, brass trim, pale oak), each labelled in small mono: `1 · find a buying signal`, `2 · write it in your voice`, `3 · send from your own mailbox`.
- **Show:** small cream prospect cards (mono, obviously generic: `a bakery in rathmines`, `kettle & co.`, `a 12-person agency`, `tin roof ltd`, `blue door studio`, …) ride in from the left. At station 1 a scanning beam sweeps each: cards with a signal get an orange tag (`hiring sdrs`, `just raised`, `switched crm`); the rest fade and drop off the belt. At station 2 the card becomes an envelope (`d-machine/envelope`) with a line of text typing across it. At station 3 the envelope folds into a paper plane (`plane-1` → `plane-2`) and launches on an arc off the right edge of the screen. Several are in flight at once, staggered. A small mono tally under each station ticks up.
- **Exit:** the belt empties, the last plane leaves, the machine folds away.
- No real company names, no real metrics.

## 5 · taste: Good taste · now (words left)
(The global ranges live in `index.js`.)
**Idea:** the payoff of the page. Bad taste fixed one decision at a time, ending in the site's own look. "You're looking at it."
- **Enter:** a full-bleed panel slams in over the whole stage (covering the wall, floor and timeline): a deliberately tasteless late-90s web page. White background; Times New Roman; default blue underlined links; a grey bevelled `Click here!` button; a "marquee" strip; a clip-art starburst `NEW!`; everything centred with uneven spacing; the copy `Good taste` in Times bold and `You're looking at it.` in Comic Sans (`'Comic Sans MS', 'Comic Neue', cursive`).
- **Show:** it gets fixed one decision at a time, each a visible snap (stepped spring), each named by a small mono caption in a corner: `> fix the type` (Times and Comic Sans → Bricolage, Instrument Serif, JetBrains Mono) · `> three colours, no more` (white → bottle green, blue → cream and orange) · `> align to a grid` (the centred jumble snaps left, onto exactly where the shared words sit) · `> cut the clutter` (the button, the starburst and the strip fall off the bottom) · `> add texture` (the panel dissolves to reveal the real stage: wall, floor, grain, timeline). At that moment the scene's words are the shared `skillText` block, identical to the other scenes (crossfade from your copy to it in the same place).
- **After:** Klimt's *The Kiss* (`i-skills/kiss-klimt`: the home film's frame and easel with Klimt painted in; the home page keeps Hayez in `g-curious/kiss`) drops onto the floor on the right, with a gallery label: `art and design taught me taste before software did`.
- **Then the software:** The Kiss sinks away and his products slide in from the right as a small collage on the wall: the No Stress Agents site in a browser window (`i-skills/nsa-site`, the hero then its second section, stitched, with extra navy at the end; it scrolls itself), the NSA app (`i-skills/nsa-app`, the prospect's email blurred), and two Gud for us phones (`i-skills/gud-home`, `i-skills/gud-profile`, the sign-in email blurred) with a chip `gud for us · ios app`. A wall label under the words types: `I show my taste and love for good user experience in the products I build.`
- **Exit:** standard.
- This scene may cover the timeline, the only one that does. The nav stays on top.
