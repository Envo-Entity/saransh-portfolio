// The skills page: twelve years, several acquired skills. Five skill scenes, in the order Saransh
// picked them up, between an intro and an outro. Nothing to click: the scroll plays it.
// The year timeline (lead-owned) runs the whole length along the floor.
import timeline from './timeline.js';
import intro from './0-intro.js';
import story from './1-story.js';
import sell from './2-sell.js';
import judge from './3-judge.js';
import gtm from './4-gtm.js';
import taste from './5-taste.js';
import outro from './6-outro.js';

// Each skill scene starts 0.01 before the last one ends, so the wall is never empty at a handoff.
// Taste, the payoff, gets the most room: the 90s page, The Kiss, then the products.
export const SCENES = [
  { module: timeline, range: [0.000, 1.000], pad: [0, 0] },
  { module: intro,    range: [0.000, 0.060], pad: [0, 0.01] },
  { module: story,    range: [0.046, 0.197], pad: [0.01, 0.01] },
  { module: sell,     range: [0.188, 0.339], pad: [0.01, 0.01] },
  { module: judge,    range: [0.330, 0.481], pad: [0.01, 0.01] },
  { module: gtm,      range: [0.472, 0.623], pad: [0.01, 0.01] },
  { module: taste,    range: [0.614, 0.904], pad: [0.01, 0.01] },   // (5-taste.js QK depends on this)
  { module: outro,    range: [0.885, 1.000], pad: [0.01, 0] },   // builds while taste's words leave
];

// ~12 screens of scroll: about 1.8 per skill, 3.5 for taste.
export const LENGTH_VH = 13;

// Where each skill reads best (local p): the index menu jumps there.
const BEST = { story: 0.78, sell: 0.8, judge: 0.8, gtm: 0.7, taste: 0.8 };

// One stop per skill: its range (the timeline's ball rests under it from local 0.15 to 0.85)
// and the index menu target.
export const SKILLS = SCENES.slice(2, 7).map(({ module: m, range: [a, b] }, i) => ({
  id: m.id, n: `0${i + 1}`, label: m.crumb.replace('## ', ''), range: [a, b],
  at: a + (b - a) * (BEST[m.id] ?? 0.5),
}));

timeline.stops = SKILLS;   // the timeline puts a year mark under each skill

export const ENTRIES = [
  { id: 'intro', n: '00', label: 'twelve years', at: 0 },
  ...SKILLS,
  { id: 'outro', n: '06', label: 'next', at: 1 },
];
