// Asset lookup. ids look like 'b-room/stool-crt' (group/name, no extension).
// Sizes come from /assets/manifest.json (written by the asset-prep step).

let manifest = {};

export async function loadManifest() {
  try {
    const r = await fetch('/assets/manifest.json', { cache: 'no-cache' });
    if (r.ok) manifest = await r.json();
  } catch { /* fall back to plain paths */ }
  return manifest;
}

/** { src, w, h, aspect, ... } for an asset id. Always returns at least { src }. */
export function asset(id) {
  const m = manifest[id];
  if (m) return { aspect: m.w / m.h, ...m };
  return { src: `/assets/${id}.webp`, w: 1000, h: 1000, aspect: 1 };
}

/** True when the manifest lists this id (so a painted asset can replace a stand-in). */
export const hasAsset = (id) => id in manifest;

/** Preload a list of asset ids. Resolves when all have loaded (or failed). */
export function preload(ids) {
  return Promise.all(ids.map((id) => new Promise((res) => {
    const i = new Image();
    i.onload = i.onerror = res;
    i.src = asset(id).src;
  })));
}
