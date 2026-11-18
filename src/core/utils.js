// Small, pure helpers shared by every scene. Import from here instead of re-writing them.

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;

/** Map p from [a,b] to 0..1, clamped. Use it to carve beats out of a scene's local progress. */
export const seg = (p, a, b) => clamp((p - a) / (b - a));

/** Formerly quantised t into n stop-motion frames. The film now runs fully smooth
 *  at 60fps, so this is a smooth ease (n is ignored, kept for call-site compatibility). */
export const steps = (t, n = 8) => { t = clamp(t); return t * t * (3 - 2 * t); };

/** Damped spring 0 → 1 with a little overshoot. */
export const spring = (t, k = 6, f = 11) => {
  t = clamp(t);
  return t === 1 ? 1 : 1 - Math.exp(-k * t) * Math.cos(f * t);
};

/** Pop-in motion: a continuous damped spring (n ignored; smooth at 60fps). */
export const steppedSpring = (t, n = 8) => spring(t);

export const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
export const easeInOut = (t) => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

/** Deterministic RNG (mulberry32) so random layouts are identical on every visit. */
export function rng(seed = 1) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Show the first floor(p * text.length) characters: scroll-driven typing. */
export function typeInto(el, text, p) {
  const n = Math.round(clamp(p) * text.length);
  if (el.__typed !== n) { el.textContent = text.slice(0, n); el.__typed = n; }
}

/** Create an element with class names and optional innerHTML. */
export function el(tag, cls = '', html = '') {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html) n.innerHTML = html;
  return n;
}

/** Split text into <span class="ch"> per character (keeps spaces). Returns the spans. */
export function splitChars(node) {
  const text = node.textContent;
  node.textContent = '';
  return [...text].map((c) => {
    const s = el('span', 'ch');
    s.textContent = c === ' ' ? ' ' : c;
    s.style.display = 'inline-block';
    node.appendChild(s);
    return s;
  });
}

/** Split text into <span class="w"> per word. Returns the spans. */
export function splitWords(node) {
  const words = node.textContent.trim().split(/\s+/);
  node.textContent = '';
  return words.map((w, i) => {
    const s = el('span', 'w');
    s.textContent = w;
    s.style.display = 'inline-block';
    node.appendChild(s);
    if (i < words.length - 1) node.appendChild(document.createTextNode(' '));
    return s;
  });
}
