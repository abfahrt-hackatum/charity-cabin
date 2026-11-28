#!/usr/bin/env python3
"""Optional: regenerate positioned WebP layers and room composites from metadata.json.
Requires Pillow: python -m pip install Pillow
"""
import argparse
import json
from pathlib import Path
from PIL import Image

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--metadata', type=Path, default=Path(__file__).resolve().parent / 'metadata.json')
parser.add_argument('--output', type=Path, default=Path(__file__).resolve().parent / 'generated')
args = parser.parse_args()
metadata = args.metadata.resolve()
m = json.loads(metadata.read_text())
size = (m['canvas']['width'], m['canvas']['height'])
for level_id, level in m['levels'].items():
    out = args.output / level_id
    (out / 'layers').mkdir(parents=True, exist_ok=True)
    scene = Image.new('RGBA', size)
    base = Image.new('RGBA', size)
    for key, p in sorted(level['placements'].items(), key=lambda item: item[1]['z_index']):
        v = m['assets'][key]['variants'][p['variant']]
        with Image.open(metadata.parent / v['src']) as source:
            sprite = source.convert('RGBA')
        if sprite.size != (v['width'], v['height']):
            raise ValueError(f"Unexpected sprite dimensions: {v['src']}")
        layer = Image.new('RGBA', size)
        layer.alpha_composite(sprite, (p['x'], p['y']))
        layer.save(out / 'layers' / f'{key}.webp', lossless=True)
        scene.alpha_composite(layer)
        if key in ('floor', 'wall_left', 'wall_right'):
            base.alpha_composite(layer)
    scene.save(out / 'assembled.webp', lossless=True)
    base.save(out / 'empty_room.webp', lossless=True)
    print(f'{level_id}: {len(level["placements"])} layers written to {out}')
