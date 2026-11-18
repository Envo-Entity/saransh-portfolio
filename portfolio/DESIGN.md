---
name: Shivansh Sharma · AI Product Engineer
description: A portfolio read as an emission spectrum; every shipped thing is a calibrated 1px line on a charcoal continuum.
colors:
  ink: "#0c0c0d"
  char: "#141416"
  well: "#0f0f11"
  ash: "#1b1b1e"
  graph: "#222226"
  hair: "#38383d"
  hair2: "#4a4a50"
  bone: "#ebe6d8"
  bone2: "#c2bdaf"
  mute: "#94907f"
  line-405-violet: "#a274ff"
  line-436-indigo: "#6d78ff"
  line-486-cyan: "#38cdef"
  line-546-green: "#74db62"
  line-589-sodium: "#ffd43c"
  line-615-orange: "#ff8c2e"
  line-656-h-alpha: "#ff4a3a"
typography:
  display:
    fontFamily: "Antonio, Arial Narrow, sans-serif"
    fontSize: "clamp(56px, 6.4vw, 6rem)"
    fontWeight: 300
    lineHeight: 0.94
    letterSpacing: "0.005em"
  headline:
    fontFamily: "Antonio, Arial Narrow, sans-serif"
    fontSize: "clamp(44px, 5vw, 5.25rem)"
    fontWeight: 300
    lineHeight: 0.95
    letterSpacing: "0.01em"
  title:
    fontFamily: "Antonio, Arial Narrow, sans-serif"
    fontSize: "clamp(40px, 4.4vw, 4.5rem)"
    fontWeight: 300
    lineHeight: 0.95
    letterSpacing: "0.01em"
  numeral:
    fontFamily: "Antonio, Arial Narrow, sans-serif"
    fontSize: "64px"
    fontWeight: 200
    lineHeight: 1
    letterSpacing: "0.02em"
    fontFeature: "tnum"
  body:
    fontFamily: "Barlow, Helvetica Neue, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.6
  body-sm:
    fontFamily: "Barlow, Helvetica Neue, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Antonio, Arial Narrow, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: "0.2em"
  button:
    fontFamily: "Antonio, Arial Narrow, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "0.22em"
rounded:
  none: "0px"
spacing:
  gutter: "clamp(24px, 3vw, 48px)"
  gutter-mobile: "16px"
  gap: "14px"
  block: "56px"
  section-top: "96px"
  nav-width: "196px"
components:
  button-pending:
    backgroundColor: "transparent"
    textColor: "{colors.bone}"
    typography: "{typography.button}"
    rounded: "{rounded.none}"
    padding: "15px 20px 15px 26px"
  button-pending-hover:
    backgroundColor: "{colors.bone}"
    textColor: "{colors.ink}"
  button-quiet:
    backgroundColor: "transparent"
    textColor: "{colors.bone}"
    typography: "{typography.button}"
    rounded: "{rounded.none}"
    padding: "15px 20px 15px 26px"
  mat:
    backgroundColor: "{colors.graph}"
    rounded: "{rounded.none}"
    padding: "10px"
  prose-panel:
    backgroundColor: "{colors.ash}"
    textColor: "{colors.bone}"
    rounded: "{rounded.none}"
    padding: "24px 26px"
  plate:
    backgroundColor: "{colors.ash}"
    textColor: "{colors.bone}"
    rounded: "{rounded.none}"
    padding: "16px"
  nav-rail:
    backgroundColor: "{colors.char}"
    textColor: "{colors.bone2}"
    typography: "{typography.label}"
    width: "{spacing.nav-width}"
---

# Design System: Shivansh Sharma · AI Product Engineer

## Overview

**Creative North Star: "The Emission Spectrum"**

The page is a spectrograph of one engineer. A charcoal continuum, its brightness banded by real GitHub activity per day, is the field; every shipped thing is a single calibrated 1px emission line at a real wavelength between 405 and 656nm. Legends and prose are bone on charcoal, set like instrument annotations: condensed uppercase Antonio for anything that names or measures, Barlow for anything that explains. The only colour in the system is light: thin lines, rules and underlines, plus the faint glow those lines throw.

Density is that of a lab readout: a fixed left rail of ticks, a hairline grid that splits most sections 28/72 into a meta column and a body column, and big condensed headlines sitting against generous empty charcoal. Imagery is evidence, never decoration; screenshots and recordings sit matted in graphite with a single hairline, like plates in a catalogue. State is drawn, not coloured: a full-height solid line is live, a half-height line is done, a dashed line is pending. The pending line (656nm, hydrogen-alpha red, dashed) is the visitor's slot and the primary call to action.

The world refuses the hero-plus-bento-card developer portfolio: no rounded cards, no gradient fills, no coloured text.

**Key Characteristics:**
- Charcoal continuum field with a faint fractal-noise grain on raised surfaces
- Colour only as 1px lines, rules, underlines and their light glow, at seven spectral wavelengths
- Line grammar for state: full solid = live, half height = done, dashed = pending
- Condensed uppercase Antonio for names and measurements, Barlow for explanation
- Square corners and hairline borders everywhere; depth from tone, not shadow
- Hover and focus make a line bloom; lines land with one damped overshoot

## Colors

A near-black warm charcoal ramp with bone-coloured type, lit only by seven spectral line colours that never fill a surface or colour a letter.

### Primary
- **Sodium D** (line-589-sodium): the emphasis wavelength. Underlines the hero headline's key word, marks the first nav tick, is the light bloom behind a hovered line, and is drawn doubled (two parallel lines) for Gud For Us, the flagship. Also the text-selection highlight.

### Secondary
- **Hydrogen-Alpha Red** (line-656-h-alpha): reserved for the pending state and the conversion path. The dashed "Your MVP" line, the dashed underline under the final headline and email address, the inner tick on pending buttons, the dashed end rail.

### Tertiary
- **The spectral set** (line-405-violet, line-436-indigo, line-486-cyan, line-546-green, line-615-orange): one wavelength per shipped project, employer or section. A thing keeps its wavelength everywhere it appears (hero line, nav tick, section legend, project rail, time-rail segment, job rule, list ticks). Green 546 also marks the confirmed "Copied" state.

### Neutral
- **Ink** (ink): deepest black; text on bone-filled hover buttons, scrollbar track.
- **Charcoal** (char): page background, nav rail, axis strip.
- **Well** (well): the recessed spectrum and time-rail fields under the continuum canvas, and the backing behind in-field labels.
- **Ash** (ash): raised panels (prose panels, the hover plate).
- **Graphite** (graph): the mat behind screenshots and video.
- **Hairline** (hair): every structural rule and grid divider.
- **Hairline Strong** (hair2): mat and plate borders, quiet button borders, axis ticks, dashed pending containers.
- **Bone** (bone): headlines, primary body text, the "now" marker, focus outline.
- **Bone Dim** (bone2): ledes, secondary prose, labels, button borders.
- **Mute** (mute): axis numerals, captions, fact terms, footer.

### Named Rules
**The Light-Only Rule.** Spectral colour appears only as 1px (occasionally 2px) lines, rules, ticks and underlines, and as the glow or bloom those lines emit. Never as a background fill, a text colour, or an icon fill. All text is bone, bone dim or mute.

**The One Wavelength Rule.** Each shipped thing owns one wavelength and keeps it across every component it appears in. Do not reassign a wavelength to decorate something else.

**The Red Is Pending Rule.** 656nm is the visitor's line. It marks the pending state and the path to email, and nothing else.

## Typography

**Display Font:** Antonio (with Arial Narrow, sans-serif)
**Body Font:** Barlow (with Helvetica Neue, sans-serif)

**Character:** Antonio is a tall condensed grotesque used light (200 to 300) and uppercase, so names and numbers read like engraved instrument scales. Barlow is a calm, slightly technical sans for sentences; it carries all explanation at 15 to 19px.

### Hierarchy
- **Display** (300, clamp(56px, 6.4vw, 6rem), 0.94): the hero headline only; uppercase, balanced wrap. The final call-to-action headline uses the same scale.
- **Headline** (300, clamp(44px, 5vw, 5.25rem), 0.95): section headings, uppercase.
- **Title** (300, clamp(40px, 4.4vw, 4.5rem), 0.95): project names in the body column, uppercase, with a subtitle at 0.42em and 0.14em tracking in bone dim. Job titles use a fixed 40px at the same weight; plate titles clamp(28px, 2.6vw, 40px).
- **Numeral** (200, 64px, 1, tabular): the wavelength reading heading each project's meta column ("589 nm · doubled"); 52px under 620px. Preceded by a 40px rule in the line's colour.
- **Body** (400, 17px, 1.6): running prose; hero lede clamps 17 to 19px at max 34ch; section intros max 58ch; prose panels max 62ch.
- **Body Small** (400, 15px, 1.5): fact values, plate copy, job details, list items (15 to 16px).
- **Label** (400, 12px, 0.2em, uppercase Antonio): legends, fact terms (11px), axis caption (10.5px), nav ticks (13px title over 11px sub), footer (11.5px).

### Named Rules
**The Measurement Rule.** Anything that names or measures (wavelengths, dates, states, axis values, nav entries, buttons) is Antonio uppercase with wide tracking (0.08em to 0.28em) and tabular numerals. Anything that explains is Barlow in sentence case.

**The Light Weight Rule.** Display sizes run at 200 to 300 weight. Emphasis inside a headline is an underline in a line colour (1px, offset 0.12em), never bold, italic or colour.

## Layout

A fixed 196px left rail holds the name, the tick nav and contact links; main content sits to its right. The hero splits 41/59: copy left, the live spectrum right over a 58px wavelength axis (400 to 650nm, mapped as x = (nm − 380) / 320). Most sections use a 28/72 two-column grid divided by hairlines: a narrow meta column (legend, wavelength numeral, facts, links) and a wide body column. The Work section carries a dated time rail (Jan 2025 to Jan 2027, x = months / 24) over a three-column job grid.

Horizontal padding is the gutter (clamp(24px, 3vw, 48px)); section heads open with 96px top padding, project blocks with 56px vertical padding; component gaps sit at 14px. The page is hairline-gridded end to end: every section and column is separated by a 1px hair rule rather than by whitespace alone.

At 980px the left rail is replaced by a sticky top bar (blurred 92% charcoal, name plus pending button), all grids collapse to one column, the meta column's vertical rail becomes a horizontal rule under the block, and the gutter drops to 16px. At 620px alternate axis labels hide and the numeral drops to 52px.

### Named Rules
**The Off-Centre Rail Rule.** Structure is asymmetric: a narrow measuring column beside a wide evidence column, never a centred stack or a symmetric card grid.

## Elevation & Depth

The system is flat. Depth comes from tonal steps on the charcoal ramp (well below the page, ash and graphite above it), a faint fractal-noise grain on raised surfaces, and hairline borders. The only shadows are light: glows emitted by spectral lines, built from the line's own colour.

### Shadow Vocabulary
- **Line glow** (`box-shadow: 0 0 6px 0 color-mix(in srgb, var(--c) 70%, transparent), 0 0 22px 2px color-mix(in srgb, var(--c) 22%, transparent)`): hero emission lines.
- **Rail glow** (`box-shadow: 0 0 8px color-mix(in srgb, var(--c) 60%, transparent)`): project meta rails and time-rail segments.
- **Sodium bloom** (`linear-gradient(90deg, transparent, color-mix(in srgb, var(--c) 13%, transparent) 50%, transparent)`, `mix-blend-mode: screen`): a 22%-wide wash of light centred on the hovered line.

### Named Rules
**The Emitted Light Rule.** A glow is allowed only where a line emits it, in that line's colour. Surfaces never cast drop shadows.

## Shapes

Every corner is square (0px). Form is built from 1px lines: hairline borders, short 40px colour rules above names, 12 to 14px tick rules as list bullets, 22px legend swatches (11px for half/done, dashed for pending). Dashed strokes always mean pending or not-yet. The only round forms are the 7px hollow circles capping the nav rail like a gauge. The hover plate opens with a clip-path that expands outward from the line's own x position.

## Components

### Buttons
Outlined instrument keys with a coloured tick inside the left edge.
- **Shape:** square (0px), 1px border, padding 15px 20px 15px 26px, Antonio 14px at 0.22em uppercase, optional 22×10 drawn arrow.
- **Pending (primary):** dashed bone-dim border with a dashed 656nm tick at the inner left; this is the email action.
- **Quiet:** hair-strong border and tick, for secondary links (LinkedIn, GitHub, Resume, Read the lines).
- **Hover / Focus:** fills bone with ink text, border goes solid, arrow slides 4px right (0.3s, ease-out-expo). Focus shows a 1px dashed bone outline at 4px offset.
- **Confirmed:** after copying the email, the border turns solid and the tick turns 546nm green.

### Cards / Containers
- **Mat:** graphite with one hair-strong border and 10px padding (8px inside the plate); holds screenshots and video.
- **Prose panel:** ash with one hairline border, 24px 26px padding, grain; a "Decisions" label then tick-bulleted items in the line colour.
- **Pending slot:** a dashed hair-strong box (34px 30px) holding the visitor's pitch and the pending button.
- **Corner Style / Shadow:** square; no shadows (see Elevation & Depth).

### Navigation
The left rail is a 1px hairline with hollow circle end-caps. Each entry is a short tick in its section's wavelength over a hair-strong sub-tick, with a 13px bone-dim title over an 11px mute subtitle. The active section's tick thickens to 2px and its title goes bone; the pending entry's tick is dashed red. Under 980px it becomes a sticky top bar.

### Lists and Facts
Fact lists are stacked term/value pairs each topped by a hairline, terms as 11px mute labels. Link lists are full-width rows with a hairline bottom border that takes the line colour on hover, arrow sliding right.

### Emission Line and Plate (signature)
Each hero line is a 1px bar in its wavelength with line glow, in a 28px hit area, with a vertical uppercase name at the top and the nm reading at the foot. Live lines run full height, done lines half height, pending is a dashed stroke, the flagship is doubled. On load each line scales up from 0 with one damped overshoot (1000ms, 1.04 peak at 72%, 110ms stagger). On hover or focus the line widens to 2px, the others dim to 28%, a sodium-tinted bloom slides to it, a bone pointer marks it on the axis, and an ash plate clips open from the line's x position (550ms) carrying the project's real media, wavelength, state and description.

### Project Rail
Each project block's meta column carries a vertical 1px rail in the project's colour on its right edge (doubled 6px apart for the flagship, dashed for pending) that draws top to bottom over 1.2s when the block enters view.

## Do's and Don'ts

### Do:
- **Do** give every shipped thing one wavelength and carry it into every component that mentions it.
- **Do** encode state with line grammar: full-height solid for live, half-height for done, dashed for pending.
- **Do** keep all text bone, bone dim or mute; put colour on a 1px line, rule, tick or underline beside it.
- **Do** mat every screenshot and recording in graphite with one hair-strong hairline and 10px padding.
- **Do** set names, numbers, dates and states in uppercase Antonio with 0.12em to 0.28em tracking and tabular numerals.
- **Do** use the ease-out-expo curve (cubic-bezier(.16,1,.3,1)) for state transitions and respect prefers-reduced-motion by skipping the landing and plate animations.

### Don't:
- **Don't** fill a surface or a letter with a spectral colour; the only coloured areas are emitted glow and the hover bloom.
- **Don't** round corners or add drop shadows to panels, mats or buttons.
- **Don't** use 656nm red for anything except pending and the path to email.
- **Don't** emphasise inside a headline with bold, italic or colour; underline it 1px in a line colour.
- **Don't** arrange work as a symmetric grid of cards; it sits on a rail beside a measuring column.
