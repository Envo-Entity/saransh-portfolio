# Skills workshop: station contract

Read this, `src/scenes/README.md` (the film's scene contract, which still applies) and `src/skills/station.js` before touching a station.

The skills page (`/skills/`, `skills/index.html`) runs the same film engine as the home page: the scroll is the playhead, the green wall and sand floor never move, props pop in with springs. Each skill is a **station**: one scene layer with a small **toy** the visitor can play with while the station holds the stage. Scrolling is never blocked; a visitor who doesn't touch anything just scrolls past.

## Who Saransh is (copy must stay true to this)
- Founder. Builds products with a small team he trained: **he decides what to make and exactly what to research; the team writes the code.** He does product design, UX, taste, scanning the market, talking to customers, marketing and the creative strategy of each product. **Never say or imply he writes the code himself.** "We built" or "the team shipped" is right; "I coded" is wrong.
- Five years selling other people's software: inside sales on Spotify and Channel 4 audio, video and display ads for Ireland/NI (Digitize New Media, 2019–2023), then Salesforce CRM and Sales Excellence Manager at AbbVie (2023–2024).
- MSc Digital Marketing, DCU (2018–19). PG in Climate Entrepreneurship, Trinity College Dublin (2022–23). beVisioneers (Mercedes-Benz) fellow.
- First company at 18: Witty Vogue, Indore, 2014, witty t-shirts and accessories, slogan "wear your wits". Then Dubai (e-commerce startup), Dublin 2018, London now.
- Products: **No Stress Agents** (nostressagents.com, launched Nov 2026 on Product Hunt): an agentic SDR for founders and small B2B teams. Finds decision-makers with real buying signals, verifies them, drafts emails in your writing style, sends from your own mailbox. Taglines: "cold outreach, done before your coffee's cold", "Prospecting sucks. Good thing you don't have to do it." Built because he did prospecting by hand. **Gud For Us** (gudforus.com): scan a food or cosmetic label, get a health score and a plain-English breakdown; idea to App Store in about two months; blueberry mascot. **Envo Climate** (envo.club): rewards app for climate action; "We're not here to save the planet." **Dyuknow**: Uber for hospitality staffing.
- Voice: short lines, lowercase mono terminal lines (`>`), dry wit, no hype, no buzzwords, nothing he can't back up. Don't invent metrics, clients, testimonials or real company names. Invented example prospects/companies must be obviously generic ("a bakery in Rathmines", "Kettle & Co.").

## Files you own
- **Only** `src/skills/scenes/<n>-<id>.js` and `<n>-<id>.css`. All CSS selectors start with `.scene--<id>`.
- Scratch files (test scripts, screenshots) go in `shots/<id>/` (gitignored). Nowhere else.
- Do **not** edit `src/core/*`, `src/styles/*`, `src/skills/station.*`, `src/skills/scenes/index.js`, any HTML, other stations, `public/assets/*` or the manifest. If you need something there, say so in your report and work around it locally.
- Do not start a dev server. The lead keeps one at http://localhost:5180 (the skills page is http://localhost:5180/skills/). Do not run `npm install` or `git` commands that change anything.

## The module
Same shape as a film scene (`id`, `crumb`, `mount`, `update`, optional `tick`, `enter`, `leave`). Use the shared chrome:
```js
import './1-sell.css';
import { createText, toyBox, isLive, HOLD } from '../station.js';
import { sound } from '../../core/sound.js';

export default {
  id: 'sell', crumb: '## selling',
  mount(ctx) {
    ctx.s = {};
    ctx.s.text = createText(ctx, { n: '01', kicker: 'selling', title: '…', aside: '…', proof: '…', hint: 'pick up the phone', side: 'left' });
    // build the toy inside ctx.root; give clickable/draggable things the class "interactive"
  },
  update(p, ctx) {
    ctx.s.text.update(p);   // REQUIRED: animates the text and toggles is-live / inert on the station
    // enter (p 0–0.2) and exit (p 0.8–1) of your props: pure functions of p
  },
};
```
- **Local progress:** 0–0.20 enter (props pop in with `ctx.utils.steppedSpring`, one thing at a time), 0.20–0.80 hold (the toy is live), 0.80–1 exit (everything clears the stage, so the next station starts on a clean wall). Scrolling up must exactly undo scrolling down for everything driven by `p`.
- **Toy state is separate from p.** It changes only on the visitor's input (and timers you start from that input). It survives scrolling away and back. Offer a small "↺ again" (`.st-again`) once a toy is finished.
- `createText(...).update(p)` makes the station inert outside the hold, so nothing in it can be focused or clicked then. While live, only elements with class `interactive` get pointer events. Call `text.done()` on the visitor's first real interaction (hides the hint).
- `toyBox(ctx, side)` gives the px box the toy may use (the half of the frame opposite the text on desktop; the lower part of the screen on phones). Lay out in px from the viewport on mount and on `film:resize` (see `src/scenes/0-room.js` `layout()`), never in `update`.
- **Ball spot:** the basketball (the site's recurring dot, lead-owned) rolls between stations along the floor and rests on the floor under your text column (desktop: around 10u from the text side's edge of the frame, just below the horizon). Keep a 10u × 8u patch of floor there clear.

## Interaction rules
- Pointer events (`pointerdown/move/up`) so mouse and touch both work. For drags, set `touch-action: none` on the draggable handle only, call `setPointerCapture`, and never `preventDefault` wheel events. Nothing may stop the page from scrolling except while a finger is actually dragging a handle.
- Keyboard: every action reachable with Tab + Enter/Space (use `<button>`s). Knobs/sliders: arrow keys too, with a proper `role="slider"` and `aria-valuenow`.
- Touch targets at least 44 × 44 px. Works at 390 × 844 (phone) and 1440 × 900 (desktop), and 1280 × 720.
- Use the shared controls in `station.css`: `.st-btn` (`.st-btn--go` for the main action), `.st-chip` (choices), `.st-bubble` (`.st-bubble--them`, `.st-bubble--right`) for speech, `.st-again`. Don't restyle them; layout/position them in your own CSS.
- One toy, one idea, done in 10–20 seconds. Make it feel crafted: springs, a little overshoot, cut-outs with code-drawn shadows (`ctx.prop(id, { shadow: 'floor' | 'wall' | 'both' })`), no generic web-form look.
- **Sound:** no audio files exist yet. Call `sound.play('<id>-<cue>')` / `sound.loop(...)` at the right moments anyway (they're silent no-ops for now). List every cue name with a one-line description of the sound in a comment at the top of your file and in your report.
- Performance: transform/opacity only in animation loops, no layout reads in `update`/`tick`, 60fps. `tick(t)` runs only while the station is active.

## Assets you may use
All in `public/assets/manifest.json` (`ctx.asset(id)` → `{ src, w, h, aspect, ...anchors }`; anchors are fractions of the image). New for the skills page:
| id | what | anchors |
|---|---|---|
| `i-skills/phone-base` | cream 1970s rotary desk phone, orange dial, **no handset** | `horns`: x centres of the two cradle horns + their top |
| `i-skills/phone-receiver` | the matching handset, earpiece left, no cord | — |
| `i-skills/magnet` | orange horseshoe magnet, silver tips, opening down | — |
| `i-skills/smartphone` | cream-framed phone, front-on, black empty screen | `screen`: the black screen rect (rounded corners ≈ 11% of width) |
| `i-skills/radio` | 1950s cream bakelite radio, mint grille, blank dial window, empty knob hole | `window` (blank dial face), `hole` (knob recess centre + radius) |
| `i-skills/radio-knob` | its tuning knob, front-on, orange marker at 12 o'clock | `origin` 0.5/0.5 (rotate about the centre) |
| `i-skills/mugs` | two mugs facing each other: cream with orange rim (left), mint (right), black coffee | `coffee`: centres of the two coffee surfaces |
| `i-skills/tshirt-hanger` | plain white tee on an oak hanger, front-on | `print`: flat chest area for a print (use `mix-blend-mode: multiply`) |

Existing ones you may reuse: `d-machine/bench` (pale-oak workbench top), `d-machine/bell` (service bell), `d-machine/envelope`, `d-machine/plane-1`, `d-machine/plane-2`, `d-machine/blueberry`, `logos/ns`, `logos/gud`, `logos/envo`, `g-curious/magnifier`, `c-route/headset`, `e-kitchen/jars`. No text inside images: every word is HTML.

## Checking your work (required before you report)
- Screenshots: `node tools/shoot.mjs --url http://localhost:5180/skills/ --p <global p list> --vp desktop,mobile --out shots/<id>` at the start, middle and end of your hold, in the enter and exit, and just outside your range. It prints console errors and exits 1 if any occurred. **Look at every screenshot.**
- Interaction: write a small Playwright script in `shots/<id>/` (copy the browser launch from `tools/shoot.mjs`, `import { executablePath } from '../../tools/chromium.mjs'`) that jumps to the middle of your hold (`?film&p=<g>`), plays the toy start to finish with real clicks/drags/keys on desktop and on the phone viewport (`hasTouch: true`), screenshots each step, and checks there are no console errors. Also check that with the toy finished you can still scroll on to the next station.
- Global progress for local p: `g = start + p * (end - start)` using your range in `src/skills/scenes/index.js`.

## Report
Return: what you built (2–4 lines), the final copy (kicker, title, aside, proof, hint), every sound cue (name: description), the screenshot paths you looked at, anything you needed outside your files, and any problems you couldn't solve.
