# SARAN.sh: portfolio plan

A scroll-driven portfolio for Saransh Hasija in the style of human-md.ai: painterly-real cut-outs on a stage set, with the scroll acting as the film's playhead.

Nothing is built yet. This file is the brief; the code comes once the images are in `assets/`.

## Folder map

| Path | What |
|---|---|
| `assets/a-people` … `assets/f-icons` | Drop the ChatGPT images here, named as in the asset list below |
| `refs/saransh/` | Reference photos of Saransh |
| `refs/linkedin/` | Screenshots of his LinkedIn profile |
| `refs/human-md/` | human-md.ai screenshots, plus `teardown/`, our working breakdown of the site |
| `research/saransh-hasija.md` | Research on him, with a confidence label on each fact |

## 1. Problem statement

Saransh is on YC Co-Founder Matching and has nothing that shows who he is. He needs one link that, in about 90 seconds of scrolling, makes a technical person think: *this guy builds, ships and sells, and he's fun to work with.*

- **It sells nothing.** No services, no "hire me". It's just "me".
- **The pictures carry the story;** the text is short lines.
- **The craft of the site is the proof** that he knows his stuff.
- **4–5 scenes,** and then it ends.

**The story:** started a company at 18 in Indore, spent five years learning to sell, then started building the products himself, and hasn't stopped.

**The angle:** most builders can't sell, and most sellers can't build. He has done both for a living.

Current priorities: **#1 No Stress Agents, #2 GudForUs.** Also shown: Envo and Dyuknow.

## 2. Design theme

- **Wordmark: `SARAN●sh`.** His name already ends in ".sh". SARAN is set in a heavy grotesque, followed by an orange dot, then "sh" in a serif italic. The dot doubles as a blinking terminal cursor and travels through the whole film.
- **Palette** (taken from his jacket):
  - wall: bottle green `#0F5A45`
  - floor: sand `#E8DCC8`
  - accent: orange `#FF5A1F`
  - second accent: mint `#9FD8DC`
  - reading panels: charcoal `#1B1D1C`, styled as the inside of a CRT with scanlines
  - ending: night `#0E1424`
- **Type:**
  - Bricolage Grotesque for statements
  - Instrument Serif italic for asides
  - a mono font for terminal lines (`>` and `$`)
- **Tricks:**
  - the scroll is the playhead
  - stop-motion stepped springs
  - one crank drives the machine
  - the orange dot hops between scenes
  - the camera dives into a CRT
- **Rule from the teardown:** the wall never moves, so it never goes black. Only the props move.
- **Tech:** Vite + vanilla JS, GSAP ScrollTrigger + Lenis, transparent WebP cut-outs, CSS film grain, and shadows drawn in code from each cut-out's silhouette. A plain-text `<article>` fallback for accessibility and reduced motion.

## 3. Choreography

All copy below is a draft to confirm with Saransh.

### Scene 0: The room (0–15%)
- **On stage:**
  - Saransh (A1), standing right of centre, holding a wooden spoon.
  - The stool with a CRT (B3) on the left; its screen is HTML typing `$ ./saransh.sh`, then a blinking cursor.
  - The kayak paddle (B4) leaning on the wall at the far right.
  - The wordmark across the wall.
- **Floor text** (mono): `> founder. i build software companies.` / `> indore → dublin → london.` / `> currently cooking: no stress agents.`
- **Corners:** `SARANSH HASIJA` and `NOV 2026`.
- **Hover:** hovering the CRT makes it type a random command.
- **Scroll:**
  - The props and the wordmark drift away in parallax.
  - Saransh does a 4-frame stepped "walk" off to the left.
  - The camera dollies into the CRT screen until it fills the viewport.

### Scene 1: The route (15–35%), inside the monitor
- **Set:** a charcoal panel with scanlines. The orange dot sits on a dotted route line.
1. *"Started my first company at 18."* The t-shirt (C1) drops in. `witty vogue · indore · 2014 · 500+ sold in 7 months`
2. The dot and the suitcase (C2) slide along the route. `→ dublin · 2018 · msc digital marketing, dcu`
3. The headset (C3) drops in. *"Then five years selling other people's software."* `spotify & channel 4 ads · salesforce at abbvie`
4. Aside: *"the half most builders skip."*
5. *"2024: quit to build."* The CRT powers off by collapsing to a single line, and the scene cuts to green.

### Scene 2: The machine (35–65%), his work
- **Set:** the workbench (D6), the cabinet (D1), the conveyor belt (D5), the gears (D2, D3), the crank (D4), and his hand (A4).
- **One scroll value drives everything:** the crank angle turns the gears and moves the belt.
- **Big text:** *"I make products."* / aside: *"…and then I go out and sell them."*
- **Objects on the belt.** Each one stops under the stamp, a year is stamped, and its card appears:
  - **Leaf token (D7):** `envo — climate actions in, rewards out. 2024 · beVisioneers fellow`
  - **Blueberry (D8):** `gud — scan a label, know what's in it. idea → app store in ~2 months`
  - **Service bell (D9):** `dyuknow — hospitality staffing`
  - **Envelope (D10):** `no stress agents — an agentic SDR. launched nov 2026 ← now`
- **Exit:** the envelope folds into a paper plane (D10 → D11 → D12) and flies off to the top right, carrying the dot.

### Scene 3: Let me cook (65–85%)
- **Set:**
  - the counter and pot (E1)
  - the jars (E2), with HTML labels: `agents`, `evals`, `taste`
  - Saransh as a chef (A3), stirring
- **Steam** (CSS) forms one principle per beat: *"Small team. Short loops."* / *"Talk to users before writing code."* / *"AI that removes work, not adds demos."*
- **Bottom line:** `> kitchen: me + a small engineering team. always cooking something.`
- **Motion:** a jar lid pops with each principle, and the toque bounces on a stepped spring.

### Scene 4: Upside down (85–100%)
- **Transition:** a hard cut to night.
- **Saransh (A2)** drops in hanging upside down from a bar.
- **Text:** *"Most good ideas look wrong at first."* flips letter by letter, followed by the aside *"so flip them."*
- **Final frame:**
  - the wordmark rises
  - the dot blinks as a cursor
  - `> next: whatever's worth building.`
  - `linkedin · x · email`, with no call to action

## 4. Asset list (file names to save as)

| ID | File | Notes |
|---|---|---|
| A1 | `a-people/hero.png` | Full-body, standing, transparent |
| A2 | `a-people/upside-down.png` | Hanging from a bar |
| A3 | `a-people/chef.png` | Waist up, wearing a toque |
| A4 | `a-people/hand-crank.png` | Hand and jacket cuff |
| B1 | `b-room/wall.png` | Opaque texture |
| B2 | `b-room/floor.png` | Opaque texture |
| B3 | `b-room/stool-crt.png` | |
| B4 | `b-room/paddle.png` | |
| C1 | `c-route/tshirt.png` | |
| C2 | `c-route/suitcase.png` | |
| C3 | `c-route/headset.png` | |
| D1 | `d-machine/cabinet.png` | |
| D2 | `d-machine/gear-big.png` | Front-on, centred |
| D3 | `d-machine/gear-small.png` | Front-on, centred |
| D4 | `d-machine/crank.png` | Front-on, hub centred |
| D5 | `d-machine/belt.png` | Tiles horizontally |
| D6 | `d-machine/bench.png` | |
| D7 | `d-machine/leaf.png` | Envo |
| D8 | `d-machine/blueberry.png` | GudForUs |
| D9 | `d-machine/bell.png` | Dyuknow |
| D10 | `d-machine/envelope.png` | No Stress Agents |
| D11 | `d-machine/plane-1.png` | Folding frame |
| D12 | `d-machine/plane-2.png` | Plane |
| E1 | `e-kitchen/counter.png` | |
| E2 | `e-kitchen/jars.png` | Blank labels |
| F1 | `f-icons/crt-icon.png` | Nav icon |

The batch prompts for B–F are in [PROMPTS.md](PROMPTS.md).

## Open questions
1. Trousers and shoes for the hero image.
2. His real working principles for scene 3.
3. Whether to show Dyuknow.
4. His links for the ending: LinkedIn, X, email.
