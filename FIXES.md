# Fixes from Saransh

All of these fixes are made and committed on the `fixes` branch, not on `main`.

| # | Where | What he asked | How we'll fix it | Status |
|---|---|---|---|---|
| 1 | Scene 0 (hero), floor line `> currently cooking: no stress agents.` | "put the link here for no stress" | Make "no stress agents" a real link to https://nostressagents.com that opens in a new tab: orange underline on hover, keyboard-focusable, clickable on phone. The rest of the line stays plain text. | done |
| 2 | Scene 2 (machine), the Envo product on the belt (`d-machine/leaf`) | "recycle logo here instead of a leaf" | Generate a new image in ChatGPT: a chunky glossy green ceramic token shaped like the recycling symbol (three chasing arrows), in the same painterly still-life style, on a transparent background. Save it as `d-machine/recycle`, convert it to WebP, add it to the manifest, and swap it in for the leaf in the machine scene. Then check it sits on the belt and fits under the press on desktop and phone. | done |
| 3 | Scene 2 (machine), the Envo card | "let's say here envo climate. Rewards app for climate action. link at bevisioneers fellow" | Title `envo` → `envo climate`. Description `— climate actions in, rewards out.` → `— rewards app for climate action.` Make `beVisioneers fellow` a link to https://bevisioneers.world/profile/saransh-hasija (new tab, orange hover underline, clickable while the card is on screen, phone-friendly). Update the same wording in the plain-text version. | done |
| 4 | Scene 2 (machine), the Gud card | "gud to gud for us" | Title `gud` → `gud for us`. Also update the name in the plain-text version (`Gud` → `Gud For Us`). Check the longer title doesn't collide with the 2026 stamp on desktop or phone. | done |
| 5 | Scene 2 (machine), the Dyuknow card | "for dyuknow -> write 'uber for hospitality staffing'" | Description `— hospitality staffing.` → `— uber for hospitality staffing.` Same change in the plain-text version. The stamp still says `shipped` until we get a year. | done |
| 6 | Scene 3 (kitchen), third steam principle | "good taste really matters to me" (on the `AI that removes work, not adds demos.` line) | Replace the third principle with `Good taste really matters to me.` It lines up with the `taste` jar, whose cork pops on this beat. Same change in the plain-text version. | done |
| 7 | Scene 3 (kitchen), first steam principle | "I love cookin stuff" (on the `Small team. Short loops.` line) | Replace the first principle with `I love cooking stuff.` (spelled out "cooking"; switch to "cookin'" if he wants it casual). Same change in the plain-text version. | done |
| 8 | Scene 1 (route), the suitcase beat | "somewhere say moved to Dubai to work for a ecommerce startup to only realize I dont know shit" | Give the suitcase beat (which has no big statement yet) a headline, plus an aside in the same raised-eyebrow style as "the half most builders skip.":<br>• Headline: `Moved to Dubai to work for an e-commerce startup.`<br>• Aside: `…only to realize I didn't know shit.`<br>Add a Dubai stop on the route line (Indore → Dubai → Dublin) with its own tag (`→ dubai · <year> · e-commerce startup`). Plain-text version too. **Waiting on: the year, and whether this happened before Dublin (2018).** | done |
| 9 | Scene 1 (route), the sales-years beat | "remove this line" (`the half most builders skip.`) | Remove the orange aside, and stop dimming the "Then five years selling other people's software." headline (the dim only made room for the aside). Give the freed scroll time to the new Dubai beat (task 8), so the route doesn't sit idle. | done |
| 10 | New scene between the kitchen (scene 3) and the ending (scene 4) | "after this scroll let's add a whole new section about my interest towards climate/environment, writing unfinished books, love for art and design (show an underrated painting of the kiss), and being hyper-curious about how the world works. then the last section should appear" | New scene, "## off the clock": a shelf (a cabinet of curiosities) on the green wall. Four objects arrive one at a time, each with one short line:<br>• climate/environment: a glass terrarium with a tiny living tree<br>• unfinished books: a stack of notebooks, the top one open with a fountain pen and half-filled pages<br>• art & design: a small framed painting of "The Kiss" on a tabletop easel<br>• hyper-curious about how the world works: a brass orrery (planets on arms) that turns with the scroll<br>Images generated in ChatGPT in the same style. Shrink the other scenes' ranges a little to make room. Plain-text version gets an "Off the clock" section. **Waiting on: which "Kiss" painting, and the copy for each line.** | done |
| 11 | Scene 0 (hero): floor lines and corner name | "hard to read"; remove `scroll` and `NOV 2026` | Bigger, darker, less letter-spaced mono for the three floor lines and the name. Remove the scroll hint and the date. | done |
| 12 | Scene 2 (machine): the 2024 / 2026 / shipped stamps | "that stamp is unnecessary" | Remove the stamp from every card (the press still hits). | done |
| 13 | Scene 3 (kitchen): second line | "talking", not "talk" | `Talk to users before writing code.` → `Talking to users before writing code.` | done |
| 14 | Scene 5 (ending): upside-down photo | "looks creepy, he doesn't want it" (not a regenerate) | Remove the hanging photo and its bar entirely. The night cut, flipping headline, "so flip them.", and the wordmark finale stay, recomposed without him. | done |
| 15 | Scene 2 (machine): product cards | "add logos on the left of the name… the shape should be like an iPhone home-screen icon"; Dyuknow needs a square version | Each card gets its app icon left of the name, masked to the iOS squircle (superellipse) with a soft shadow. Dyuknow's wide wordmark was re-made as a square icon (its serif wordmark on off-white). Gud and Envo use their official App Store icons; No Stress Agents uses the icon from nostressagents.com. | done |
| 16 | Scene 2 (machine): product cards | "add the correct links to each app, like their icon and their name" (envo.club, nostressagents.com, dyuknow.com, gudforus.com) | Icon + name on each card is one link to the product site (new tab), clickable only while that card is on screen. Hover: icon lifts, orange underline, small ↗. Text version links them too. | done |
| 17 | Everywhere | "instead of the orange dot, use this image of basketball" | Every orange dot is now the basketball: nav wordmark, the route's rider (it rolls as it travels), the dot after "I make products", the shelf ball, and the final SARAN●sh. Image regenerated to match (yours wasn't on disk). | done |
| 18 | Scene 6 ("most good ideas look wrong at first") | "re-add him… replace the previous image with this image. Compress it" | Brought back the hanging-from-the-bar ending (drop, swing, haul away, headline beside him) with Saransh's new photo, compressed to 175 KB WebP. Bar line, swing pivot and the front-bar leg gaps re-measured for the new photo. Reverses fix 14. | done |

## Also fixed
- **Glitchy when scrolling back up.** Found and fixed three causes:
  1. Scrolling up, the hero's CRT layer was first drawn already zoomed about 10×, and Chrome re-drew a huge bitmap every frame. The worst frame was 150ms; it now wakes up at normal size behind the dark panel.
  2. On phones, the address bar slides back in when you scroll up, which changed the viewport height mid-scroll and made progress and layouts jump. The engine now uses a stable `100lvh` height and ignores toolbar resizes.
  3. The route scene had hard on/off switches that snapped at beat edges. They are now continuous.
- **Verified:** `tools/reverse.mjs` arrives at 59 points scrolling down and scrolling up and compares everything visible: identical, apart from the stars, which twinkle in real time. Reverse playback runs at 60fps in every scene, and so does forward playback, on desktop and phone.

## Decisions I made where the brief was open
- **Dubai:** order Indore → Dubai → Dublin. No year on the tag, since we don't have it. Kept his wording, "…only to realize I didn't know shit." The parcel (e-commerce) is left behind in Dubai when the suitcase moves on.
- **Dublin beat:** new headline "Dublin, 2018. Back to school."
- **Kitchen:** "cookin" written as "cooking". The three lines are now: I love cooking stuff. / Talk to users before writing code. / Good taste really matters to me.
- **"The Kiss":** Francesco Hayez, 1859, the underrated one, credited on its placard.
- **New scene, "## off the clock":**
  - headline "Things I can't stop thinking about."
  - a terrarium: "Climate. The problem I keep coming back to."
  - notebooks: "Writing books. Finishing them is still in beta."
  - The Kiss: "Art and design taught me taste before software did."
  - a live magnifying glass: "Hyper-curious about how the world works."
  - Objects only, no new photo of him.
- **Hero line** now reads `indore → dubai → dublin → london.` to match the new story.
- **Envo token:** a glossy green ceramic recycling symbol, the same material as the old leaf.
