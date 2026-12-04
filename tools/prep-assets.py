# Asset prep: assets/<group>/<name>.png  ->  public/assets/<group>/<name>.webp + manifest entry.
#
#   python3 tools/prep-assets.py i-skills/magnet i-skills/radio ...
#
# Trims the transparent margin (alpha <= 8 counts as empty, which drops ChatGPT's faint haze),
# writes a quality-86 WebP and records { src, w, h, aspect, trim } in public/assets/manifest.json.
# Existing extra keys on an entry (anchors such as "screen", "origin") are kept.
import json
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
MANIFEST = ROOT / 'public/assets/manifest.json'


def prep(asset_id: str, manifest: dict) -> None:
    src = ROOT / 'assets' / f'{asset_id}.png'
    im = Image.open(src).convert('RGBA')
    bbox = im.split()[3].point(lambda v: 255 if v > 8 else 0).getbbox() or (0, 0, *im.size)
    out = im.crop(bbox)
    dest = ROOT / 'public/assets' / f'{asset_id}.webp'
    dest.parent.mkdir(parents=True, exist_ok=True)
    out.save(dest, 'WEBP', quality=86, method=6)
    entry = manifest.get(asset_id, {})
    entry.update({
        'src': f'/assets/{asset_id}.webp',
        'w': out.width,
        'h': out.height,
        'aspect': round(out.width / out.height, 4),
        'trim': {'left': bbox[0], 'top': bbox[1], 'right': im.width - bbox[2], 'bottom': im.height - bbox[3]},
    })
    manifest[asset_id] = entry
    print(f'{asset_id}: {out.width}x{out.height}, {dest.stat().st_size // 1024} KB')


if __name__ == '__main__':
    data = json.loads(MANIFEST.read_text())
    for a in sys.argv[1:]:
        prep(a, data)
    MANIFEST.write_text(json.dumps(data, indent=2) + '\n')
