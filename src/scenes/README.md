# Scene contract

Read this before touching a scene. The film is one fixed stage. Each scene is one layer in it, driven by scroll.

## Ownership (agents work in parallel)
- You own **only** `src/scenes/<n>-<id>.js` and `src/scenes/<n>-<id>.css`.
- Do **not** edit `src/core/*`, `src/styles/*`, `src/scenes/index.js`, `index.html`, other scenes, or `public/assets/*`. If you need something there, say so in your report and work around it locally.
- All CSS selectors must start with `.scene--<id>` so styles can't leak.

## The module
```js
import './2-machine.css';
export default {
  id: 'machine',             // must match the existing id
  crumb: '## what i make',   // shown in the nav while this scene is current ('' for none)
  mount(ctx) {},             // build your DOM once, inside ctx.root
  timeline(tl, ctx) {},      // optional: add tweens to a paused GSAP timeline; it's scrubbed 0..1
  update(p, ctx, raw) {},    // every frame while active. p = local progress 0..1 (clamped).
                             // raw is unclamped: < 0 or > 1 during the pads before/after your range
  tick(timeSec, ctx) {},     // optional: real-time loop while active (blinks, idle twitches). Never tie story beats to it.
  enter(ctx) {}, leave(ctx) {},
};
```
Prefer `update(p)` with pure functions of `p`, using the utils below. It's deterministic and scrubs backwards for free. Scrolling up must exactly undo scrolling down.

## ctx
| key | what |
|---|---|
| `ctx.root` | your scene's `<section class="scene scene--id">`, full-stage and absolutely positioned. Put everything in here. |
| `ctx.prop(id, opts)` | adds a cut-out image (optionally with a code-drawn shadow) to your root. Returns `{ wrap, img, shadows }`. See `src/core/props.js` for options: `cx`/`x`, `floor`/`bottom`/`y`, `w`/`h`, `shadow: 'wall' \| 'floor' \| 'both'`, `z`. |
| `ctx.place(node, opts)` | positions any element in stage units, with the same options as `prop`. |
| `ctx.asset(id)` | `{ src, w, h, aspect, ... }` from `/assets/manifest.json` |
| `ctx.U(n)` | CSS `calc(var(--u) * n)` string |
| `ctx.utils` | `clamp, lerp, seg, steps, spring, steppedSpring, easeOut, easeInOut, rng, typeInto, el, splitChars, splitWords` |
| `ctx.gsap`, `ctx.tl` | GSAP and your paused timeline |
| `ctx.isMobile()` | width < 768 |

## Coordinates
- **1u = `var(--u)`**: 1% of a 16:10 frame that always fits inside the viewport and is centred. x runs 0–100 across the frame; the frame is 62.5u tall.
- `--horizon` is where the green wall meets the sand floor (78vh from the top). Stand things on the floor with `floor: true`.
  - `lift` (in u) moves an object's base relative to that line: positive raises it onto the wall, negative lowers it onto the floor.
  - Objects that stand *in front of* the wall, like a person or a stool, need a negative lift (about −4 to −12), so their feet land on the floor plane.
- The global backdrop (green wall + sand floor + film grain) is always there and **never moves**. If your scene needs a different world (the CRT inside, night), cover the stage with your own full-bleed panel inside `ctx.root`.
- z-index: scenes stack in order (room lowest, flip highest). The nav sits above everything at z 50, and grain at 40.

## Style rules
- Use only the tokens in `src/styles/tokens.css`: colours, fonts, `--u`.
- **Type:**
  - `var(--f-grot)` for big statements (weight 300–800)
  - `var(--f-serif)` italic for asides
  - `var(--f-mono)` for terminal lines, which start with `>` or `$`
- **Motion:**
  - Things pop in with `steppedSpring(t, 8)`: the stop-motion feel.
  - Slow drifts use `easeOut` or linear `p`.
  - Show one thing at a time.
- **No text inside images;** all words are HTML.
- **The orange dot** (`var(--orange)`, a circle) is the recurring character. Reuse it where the plan says.
- **Mobile, under 768px:** keep everything inside the viewport, make type smaller, and allow a simplified layout.

## Checking your work
- `npm run dev` serves at http://localhost:5180. **Don't start it yourself: the lead runs it.**
- Add `?debug` to the URL to see global and local progress.
- Use `?p=0.42` to jump to a global progress value. Combine them: `?p=0.5&debug`.
- Use headless screenshots at several `p` values inside your range, plus one in each pad, at 1440×900 and 390×844. Look at them before reporting.
- The console must show no errors.

## Scene ranges (global progress)
| scene | range |
|---|---|
| room | 0.000–0.115 |
| route | 0.115–0.290 |
| machine | 0.290–0.520 |
| cook | 0.510–0.680 |
| curious | 0.672–0.840 |
| flip | 0.832–1.000 |

Total scroll length is 18 viewport heights. The source of truth is `src/scenes/index.js`.

The joins between scenes belong to the lead. Make your scene's start and end states clean: everything off-stage or settled. Don't try to build the hand-off into the next scene.
