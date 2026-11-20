// Scene order and timing. Owned by the lead (not by scene agents).
// range: [start, end] as fractions of total scroll. pad: how long the layer stays
// visible before/after its range, for overlaps at the joins.
import room from './0-room.js';
import route from './1-route.js';
import machine from './2-machine.js';
import cook from './3-cook.js';
import curious from './4-curious.js';
import flip from './5-flip.js';

export const SCENES = [
  // Ranges overlap slightly from the machine on, so one set is still stepping
  // out while the next pops in: the film never rests on an empty wall.
  { module: room,    range: [0.000, 0.115], pad: [0, 0.02] },
  { module: route,   range: [0.115, 0.290], pad: [0.02, 0.02] },
  { module: machine, range: [0.290, 0.520], pad: [0.02, 0.01] },
  { module: cook,    range: [0.510, 0.680], pad: [0.01, 0.01] },
  { module: curious, range: [0.672, 0.840], pad: [0.01, 0.01] },
  { module: flip,    range: [0.832, 1.000], pad: [0.01, 0] },
];

export const LENGTH_VH = 18; // total scroll length in viewport heights
