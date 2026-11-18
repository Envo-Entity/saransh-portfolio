// Scene order and timing. Owned by the lead (not by scene agents).
// range: [start, end] as fractions of total scroll. pad: how long the layer stays
// visible before/after its range, for overlaps at the joins.
import room from './0-room.js';
import route from './1-route.js';
import machine from './2-machine.js';
import cook from './3-cook.js';
import flip from './4-flip.js';

export const SCENES = [
  { module: room,    range: [0.00, 0.15], pad: [0, 0.03] },
  { module: route,   range: [0.15, 0.35], pad: [0.02, 0.02] },
  { module: machine, range: [0.35, 0.65], pad: [0.02, 0.02] },
  { module: cook,    range: [0.65, 0.85], pad: [0.02, 0.02] },
  { module: flip,    range: [0.85, 1.00], pad: [0.02, 0] },
];

export const LENGTH_VH = 14; // total scroll length in viewport heights
