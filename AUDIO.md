# Sound for the skills toys and the CV

Every toy on `/skills/` and the CV printer already call their sounds. Until the files exist,
each call does nothing and the speaker button in the nav stays hidden. Sound is off by default:
the visitor turns it on with that button, and the choice is remembered on their device.

## How to add the files

1. Make each sound below in ElevenLabs. Use **Sound Effects** for the noises and **Text to Speech**
   for the four radio ads.
2. Export as **MP3, mono, 44.1 kHz**. Trim the silence at both ends. Aim for about
   -16 LUFS so nothing jumps out.
3. Save each one as `public/audio/<name>.mp3`, using the exact name in the tables.
4. Create `public/audio/manifest.json` listing every file you added. You can add them a few at
   a time: a name that isn't listed just stays silent.

```json
{
  "sell-ring": { "file": "sell-ring.mp3" },
  "sell-pickup": { "file": "sell-pickup.mp3" }
}
```

**Loops** (marked ⟳) must loop without a click: the end has to flow straight back into the
start. Generate them about 4 s long, and turn on "loop" in ElevenLabs if your plan has it.

Paste each prompt as it stands. Generate 3 or 4 takes and keep the driest, closest-miked one.

## 01 · selling: the rotary phone

| File | Length | ElevenLabs Sound Effects prompt |
|---|---|---|
| `sell-ring` | 2 s | Vintage 1970s British rotary telephone ringing once, a UK double ring "brring-brring" from a real metal bell inside a plastic phone, close-miked in a quiet room, no reverb |
| `sell-pickup` | 0.8 s | Lifting a heavy plastic telephone handset off its cradle: a plastic clunk, a hook-switch click, then a short hint of dial tone |
| `sell-dial` | 1.2 s | One digit on a vintage rotary phone dial: the finger pulls it round, then it whirrs back with soft mechanical clicks |
| `sell-ringback` | 1.2 s | UK telephone ringback tone heard through an old handset earpiece, "brr-brr" twice, slightly lo-fi |
| `sell-hangup` | 0.6 s | The other person hangs up a landline: one hard click, then a dead line |
| `sell-ding` | 1.5 s | A brass hotel service bell struck once, bright clean ding with a natural ring-out |
| `sell-cradle` | 0.8 s | A plastic telephone handset set down on its cradle: a solid clack and a faint tinkle from the bell inside |

## 02 · finding the signal: the magnet

| File | Length | ElevenLabs Sound Effects prompt |
|---|---|---|
| `signal-lift` | 0.4 s | A small heavy horseshoe magnet picked up off a surface, a soft metal clunk |
| `signal-hum` ⟳ | 4 s loop | A low, soft magnetic hum, a gentle electrical drone, warm and steady, seamless loop |
| `signal-clack` | 0.3 s | A small paper card snapping onto a metal magnet, a crisp paper-on-metal clack |
| `signal-stick` | 0.4 s | A magnet clamping onto a painted metal wall, a dull muted thunk |
| `signal-slip` | 0.4 s | A paper card sliding into an envelope, a short dry paper swish |
| `signal-type` ⟳ | 4 s loop | Soft vintage typewriter typing, light quick keystrokes, close and gentle, no carriage-return bell, seamless loop |
| `signal-fold` | 0.6 s | A sheet of paper folded twice quickly, two sharp crisp creases |
| `signal-whoosh` | 1 s | A paper plane thrown and flying away, an airy rising whoosh that fades out |
| `signal-pop` | 0.3 s | A paper envelope popping onto a table, a soft light paper pop |
| `signal-shuffle` | 0.8 s | A small stack of paper cards shuffled and spread out, a quick paper riffle |

## 03 · shipping with a team: the phone and the briefs

| File | Length | ElevenLabs Sound Effects prompt |
|---|---|---|
| `ship-stamp` | 0.5 s | A rubber stamp pressed hard onto a paper card on a wooden desk, a firm thunk |
| `ship-chime` | 1 s | A soft, bright two-note smartphone notification chime, modern and friendly, clean |
| `ship-pop` | 0.6 s | A round bubbly cartoon pop with a little wobble, cute and soft, like a blueberry bouncing into place |
| `ship-file` | 1 s | Six stiff paper cards landing on a stack one after another, a quick riffle ending in a soft pat |

## 04 · marketing: the radio

| File | Length | How |
|---|---|---|
| `tune-static` ⟳ | 4 s loop | Sound Effects: Soft FM radio static between stations, gentle warm hiss with faint crackle, vintage valve radio, seamless loop |
| `tune-click` | 0.3 s | Sound Effects: A dry bakelite radio tuning knob clicking into a detent, one small solid click |
| `tune-nsa` | about 10 s | Text to Speech, script below |
| `tune-gud` | about 10 s | Text to Speech, script below |
| `tune-envo` | about 9 s | Text to Speech, script below |
| `tune-witty` | about 8 s | Text to Speech, script below |

The four ads are short radio reads. Use one warm, relaxed, slightly dry voice for all four: your
own cloned voice if you have one, otherwise a stock voice that sounds like a late-night radio
host. Stability around 40%, style around 30%. Read them word for word, because the captions on
screen type along with them:

- **`tune-nsa`** (No Stress FM, 91.4): "Prospecting sucks. Good thing you don't have to do it. No Stress Agents: cold outreach in your voice, done before your coffee's cold."
- **`tune-gud`** (Gud Radio, 96.2): "Ingredient lists: written by chemists, for chemists. Gud For Us: scan a label, know what's in it. Food or face cream, in plain English."
- **`tune-envo`** (Envo 101): "We're not here to save the planet. We're here to reward you for doing your bit. Envo: climate action, rewarded."
- **`tune-witty`** (Witty Vogue '14, 105.4): "Witty Vogue, Indore, 2014. T-shirts with jokes on them, for people with jokes in them. Wear your wits." This one should sound a bit lo-fi, like an old tape. Run it through ElevenLabs Voice Changer or add a light telephone EQ.

Once they're recorded, tell me each clip's exact length. I'll set it in
`src/skills/scenes/4-tune.js` (each station's `dur`) so the captions keep time with the voice.

## 05 · talking to users: the coffee mugs

| File | Length | ElevenLabs Sound Effects prompt |
|---|---|---|
| `listen-clink` | 0.6 s | Two ceramic coffee mugs touching in a small toast, a gentle clink |
| `listen-sip` | 0.8 s | One short quiet sip of hot coffee from a mug, close and natural |
| `listen-hmm` | 0.8 s | A person going "hmm", polite but unconvinced, short and dry, close mic |
| `listen-ding` | 1.2 s | A soft small desk bell, one gentle ding |

## 06 · taste: the t-shirt

| File | Length | ElevenLabs Sound Effects prompt |
|---|---|---|
| `taste-flip` | 0.3 s | A quick flick of a paper card flipping over, light and crisp |
| `taste-squeegee` | 0.7 s | A rubber squeegee dragged through ink across a screen-printing mesh, wet, ending with a little squeak |
| `taste-swing` | 0.8 s | A wooden coat hanger rocking on a brass peg, one soft wooden knock and a faint creak |
| `taste-no` | 0.4 s | A dry disapproving "tsk", or a pencil tapped twice on paper |

## CV page: the printer

| File | Length | ElevenLabs Sound Effects prompt |
|---|---|---|
| `cv-print` ⟳ | 4 s loop | A 1990s dot-matrix printer printing, rapid print-head chatter with regular line-feed clicks, seamless loop |
| `cv-tear` | 0.8 s | Continuous printer paper torn cleanly along a perforated edge, one quick tear |

That's 37 files: 33 sound effects and 4 voice reads.
