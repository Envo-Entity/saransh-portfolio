// Builds a temporary scene so the whole page scrolls end to end before the real
// scenes exist. Each scene agent replaces its own file; nobody edits this one.
import { el } from '../core/utils.js';

export function placeholder(id, title, crumb, note) {
  return {
    id,
    crumb,
    mount(ctx) {
      const box = el('div', 'ph', `
        <div class="ph__n mono">scene · ${id}</div>
        <div class="ph__t">${title}</div>
        <div class="ph__note mono">${note}</div>
        <div class="ph__bar"><i></i></div>`);
      ctx.root.appendChild(box);
      ctx.bar = box.querySelector('.ph__bar i');
    },
    update(p, ctx) {
      ctx.bar.style.transform = `scaleX(${p})`;
    },
  };
}
