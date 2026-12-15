// The five keepsakes, one per skill (lead-owned). They bookend the page: on the year timeline
// in the intro, on the shelf in the outro. Each is a node sized by --kh (its height in u);
// the storytelling one is the kraft "4000+" tag from that scene, drawn in code.
import './keepsakes.css';
import { asset } from '../core/assets.js';
import { el } from '../core/utils.js';

const LIST = [
  { kind: 'tag', h: 6.4 },                               // storytelling: witty vogue's tag
  { id: 'c-route/headset', h: 8.6 },                      // selling
  { id: 'g-curious/magnifier', h: 6.2, cls: 'ks--lie' },  // judgement (lying down)
  { id: 'd-machine/plane-2', h: 5 },                      // gtm
  { id: 'i-skills/kiss-klimt', h: 9.4 },                  // taste
];

/** Five keepsake nodes, in timeline order. */
export function keepsakes() {
  return LIST.map((k) => {
    const node = el('div', `ks ${k.cls || ''}`.trim());
    node.style.setProperty('--kh', k.h);
    if (k.kind === 'tag') {
      node.classList.add('ks--tag');
      node.innerHTML = '<i class="ks-cord"></i><div class="ks-card"><i class="ks-hole"></i><b>4000+</b></div>';
    } else {
      const a = asset(k.id);
      const img = el('img', 'ks-img');
      img.src = a.src; img.alt = ''; img.decoding = 'async';
      if (a.w) { img.width = a.w; img.height = a.h; }
      node.appendChild(img);
    }
    return node;
  });
}
