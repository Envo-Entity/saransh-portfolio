// Skills workshop: station order and timing. Owned by the lead (not by station agents).
// range: [start, end] as fractions of total scroll. pad: how long the layer stays
// visible before/after its range, so one station steps out while the next pops in.
// Each station starts 0.014 before the last one ends (signal 0.018: its first prop arrives
// late): a station has cleared the stage by about its local 0.93 and the next needs a few
// hundredths to show anything, so the overlap keeps the wall from sitting empty at every
// handoff. The nav crumb switches halfway through each overlap (see core/film.js).
import intro from './0-intro.js';
import sell from './1-sell.js';
import signal from './2-signal.js';
import ship from './3-ship.js';
import tune from './4-tune.js';
import listen from './5-listen.js';
import taste from './6-taste.js';
import outro from './7-outro.js';
import ball from './ball.js';   // reads SCENES (below) in mount(), after this module has run

export const SCENES = [
  { module: intro,  range: [0.000, 0.070], pad: [0, 0.01] },
  { module: sell,   range: [0.056, 0.208], pad: [0.01, 0.01] },
  { module: signal, range: [0.190, 0.346], pad: [0.01, 0.01] },
  { module: ship,   range: [0.332, 0.485], pad: [0.01, 0.01] },
  { module: tune,   range: [0.471, 0.623], pad: [0.01, 0.01] },
  { module: listen, range: [0.609, 0.762], pad: [0.01, 0.01] },
  { module: taste,  range: [0.748, 0.900], pad: [0.01, 0.01] },
  { module: outro,  range: [0.886, 1.000], pad: [0.01, 0] },
];
// The basketball rolls between stations. It goes FIRST so the nav crumb comes from the
// station on screen (the engine keeps the last matching scene), and lifts itself above
// every station with its own z-index. It never takes input.
SCENES.unshift({ module: ball, range: [0.000, 1.000], pad: [0, 0] });

export const LENGTH_VH = 26; // total scroll length in viewport heights

// index menu: each entry lands in the middle of that station's hold (local 0.5)
export const ENTRIES = [
  { id: 'intro',  n: '00', label: 'try them',           at: 0 },
  { id: 'sell',   n: '01', label: 'selling',            local: 0.5 },
  { id: 'signal', n: '02', label: 'finding the signal', local: 0.5 },
  { id: 'ship',   n: '03', label: 'shipping',           local: 0.5 },
  { id: 'tune',   n: '04', label: 'marketing',          local: 0.5 },
  { id: 'listen', n: '05', label: 'talking to users',   local: 0.5 },
  { id: 'taste',  n: '06', label: 'taste',              local: 0.5 },
  { id: 'outro',  n: '07', label: 'next',               at: 1 },
];
