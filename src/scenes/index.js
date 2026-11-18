// Scene order and timing. Owned by the lead (not by scene agents).
// range: [start, end] as fractions of total scroll. pad: how long the layer stays
// visible before/after its range, for overlaps at the joins.
import room from './0-room.js';
import route from './1-route.js';
import machine from './2-machine.js';
import cook from './3-cook.js';
import flip from './4-flip.js';

export const SCENES = [
  // Ranges overlap slightly at machine→cook and cook→flip so one set is still
  // stepping out while the next pops in: the film never rests on an empty wall.
  { module: room,    range: [0.00, 0.13],  pad: [0, 0.02] },
  { module: route,   range: [0.13, 0.31],  pad: [0.02, 0.02] },
  { module: machine, range: [0.31, 0.585], pad: [0.02, 0.01] },
  { module: cook,    range: [0.572, 0.79], pad: [0.01, 0.01] },
  { module: flip,    range: [0.78, 1.00],  pad: [0.01, 0] },
];

export const LENGTH_VH = 16; // total scroll length in viewport heights
