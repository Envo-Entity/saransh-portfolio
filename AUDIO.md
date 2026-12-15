# Sound for the CV

The CV printer already calls its sounds. Until the files exist,
each call does nothing and the speaker button in the nav stays hidden. Sound is off by default:
the visitor turns it on with that button, and the choice is remembered on their device.

## How to add the files

1. Make each sound below in ElevenLabs. Use **Sound Effects** for both noises.
2. Export as **MP3, mono, 44.1 kHz**. Trim the silence at both ends. Aim for about
   -16 LUFS so nothing jumps out.
3. Save each one as `public/audio/<name>.mp3`, using the exact name in the tables.
4. Create `public/audio/manifest.json` listing every file you added. You can add them a few at
   a time: a name that isn't listed just stays silent.

```json
{
  "cv-print": { "file": "cv-print.mp3" },
  "cv-tear": { "file": "cv-tear.mp3" }
}
```

**Loops** (marked ⟳) must loop without a click: the end has to flow straight back into the
start. Generate them about 4 s long, and turn on "loop" in ElevenLabs if your plan has it.

Paste each prompt as it stands. Generate 3 or 4 takes and keep the driest, closest-miked one.

## CV page: the printer

| File | Length | ElevenLabs Sound Effects prompt |
|---|---|---|
| `cv-print` ⟳ | 4 s loop | A 1990s dot-matrix printer printing, rapid print-head chatter with regular line-feed clicks, seamless loop |
| `cv-tear` | 0.8 s | Continuous printer paper torn cleanly along a perforated edge, one quick tear |

That's 2 files. The skills page has no sound yet.
