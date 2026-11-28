#!/usr/bin/env python3
"""Imports the cozy-room art pack into the app.

Reads art/cozy-room/metadata.json (sprites with explicit placements per scene level) and
art/catalog.json (which asset groups are shop items, their prices, parents, NGO exclusives and
support surfaces) and writes:

- static/cabin/room.webp                 floor and walls (full canvas)
- static/cabin/items/<id>/<level>.<ext>  one sprite per item level (copied, or bundled)
- static/cabin/mochi/<variant>.webp      Mochi (the plush)
- static/cabin/hero.webp                 login illustration (the furnished level-2 scene)
- src/lib/cabin/art.ts                   canvas size, room base, Mochi spots, platter, lights
- drizzle/<migration>.sql                (with --migration NAME) replaces the shop items

With --preview DIR it also renders room composites (every scene level, and mixed levels) to check
the placements. Requires Pillow (python -m pip install Pillow).
"""
import argparse
import json
import shutil
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawTextHelpFormatter)
parser.add_argument('--catalog', type=Path, default=ROOT / 'art' / 'catalog.json')
parser.add_argument('--migration', help='file name (without .sql) of the migration to write')
parser.add_argument('--preview', type=Path, help='directory for preview composites')
args = parser.parse_args()

catalog = json.loads(args.catalog.read_text())
pack = ROOT / catalog['pack']
meta = json.loads((pack / 'metadata.json').read_text())
W, H = meta['canvas']['width'], meta['canvas']['height']
static = ROOT / 'static' / 'cabin'


def placement_of(group, variant):
    """The scene level and placement where a variant is drawn."""
    for level_id, level in sorted(meta['levels'].items()):
        p = level['placements'].get(group)
        if p and p['variant'] == variant:
            return level_id, p
    raise SystemExit(f'{group}/{variant} is not placed in any scene level')


def variants(group):
    vs = meta['assets'][group]['variants']
    return [(k, vs[k]) for k in sorted(vs) if k.startswith('level_')]


def open_sprite(v):
    with Image.open(pack / v['src']) as im:
        sprite = im.convert('RGBA')
    if sprite.size != (v['width'], v['height']):
        raise SystemExit(f"Unexpected sprite size: {v['src']}")
    return sprite


def parent_level_in(parent_group, scene):
    """Item level of the parent in a scene level (None if the parent isn't in that scene)."""
    p = meta['levels'][scene]['placements'].get(parent_group)
    if not p:
        return None
    return [k for k, _ in variants(parent_group)].index(p['variant']) + 1


def mapped(surfaces, src, dst, point):
    """Moves a point that rests on surface `src` to the same spot on surface `dst`."""
    (a1, a2), (b1, b2) = surfaces[str(src)], surfaces[str(dst)]
    a1, a2, b1, b2 = (complex(*q) for q in (a1, a2, b1, b2))
    p = b1 + (b2 - b1) / (a2 - a1) * (complex(*point) - a1)
    return p.real, p.imag


def offsets_for(parent_id, parent_levels, authored, box, override=None):
    """Shift of a prop sprite per parent level, so it stays on the parent's surface."""
    surfaces = catalog['surfaces'][parent_id]
    foot = (box['x'] + box['w'] / 2, box['y'] + box['h'])
    out = {}
    for lvl in range(1, parent_levels + 1):
        if override and str(lvl) in override:
            out[str(lvl)] = override[str(lvl)]
            continue
        x, y = mapped(surfaces, authored, lvl, foot)
        out[str(lvl)] = [round(x - foot[0]), round(y - foot[1])]
    return out


def save_sprite(sprite_or_src, dest):
    dest.parent.mkdir(parents=True, exist_ok=True)
    if isinstance(sprite_or_src, Path):
        shutil.copyfile(sprite_or_src, dest)
    else:
        sprite_or_src.save(dest, lossless=True)


# --- items ---
items_by_id = {i['id']: i for i in catalog['items']}
group_of = {i['id']: i['group'] for i in catalog['items']}
shutil.rmtree(static / 'items', ignore_errors=True)
sprites = {}  # item id -> [{level, url, x, y, w, h, offsets, scene}]
for item in catalog['items']:
    rows = []
    levels = item.get('levels') or [[f"{item['group']}/{k}"] for k, _ in variants(item['group'])]
    for n, level_parts in enumerate(levels, start=1):
        parts = []
        for part in level_parts:
            g, variant = part.split('/')
            scene, p = placement_of(g, variant)
            parts.append((scene, p, meta['assets'][g]['variants'][variant]))
        scene, p, v = parts[0]
        if any(s != scene for s, _, _ in parts):
            raise SystemExit(f"{item['id']} level {n}: all parts must come from one scene level")
        box = {'x': p['x'], 'y': p['y'], 'w': v['width'], 'h': v['height']}
        dest = static / 'items' / item['id'] / f'{n}{Path(v["src"]).suffix}'
        if len(parts) > 1:
            # several sprites drawn as one level (plants on the bookshelf, a gallery wall)
            parts.sort(key=lambda sp: sp[1]['z_index'])
            sized = [(open_sprite(pv), pp['x'], pp['y']) for _, pp, pv in parts]
            x0 = min(x for _, x, _ in sized)
            y0 = min(y for _, _, y in sized)
            x1 = max(x + im.width for im, x, _ in sized)
            y1 = max(y + im.height for im, _, y in sized)
            out = Image.new('RGBA', (x1 - x0, y1 - y0))
            for im, x, y in sized:
                out.alpha_composite(im, (x - x0, y - y0))
            dest = dest.with_suffix('.webp')
            save_sprite(out, dest)
            box = {'x': x0, 'y': y0, 'w': x1 - x0, 'h': y1 - y0}
        else:
            save_sprite(pack / v['src'], dest)
        row = {'level': n, 'url': '/' + str(dest.relative_to(ROOT / 'static')), **box, 'scene': scene}
        if item.get('parent'):
            parent = items_by_id[item['parent']]
            authored = parent_level_in(parent['group'], scene)
            if authored is None:
                raise SystemExit(f"{item['id']}: parent {parent['id']} is not in scene {scene}")
            override = catalog['overrides'].get(item['id'], {}).get(str(n))
            row['offsets'] = offsets_for(
                parent['id'], len(variants(parent['group'])), authored, box, override
            )
        rows.append(row)
    sprites[item['id']] = rows

# --- room base, Mochi, hero ---
base = Image.new('RGBA', (W, H))
for g in catalog['base']:
    v = meta['assets'][g]['variants']['shared']
    _, p = placement_of(g, 'shared')
    base.alpha_composite(open_sprite(v), (p['x'], p['y']))
base.save(static / 'room.webp', lossless=True)
bx0, by0, bx1, by1 = base.getbbox()

mascot = catalog['mascot']
shutil.rmtree(static / 'mochi', ignore_errors=True)
mochi = {}
for variant, v in variants(mascot['group']):
    dest = static / 'mochi' / f'{variant}.webp'
    save_sprite(pack / v['src'], dest)
    scene, p = placement_of(mascot['group'], variant)
    mochi[variant] = {'url': '/' + str(dest.relative_to(ROOT / 'static')), 'v': v, 'p': p, 'scene': scene}
bed = items_by_id[mascot['bed']]
on_bed = {}
for lvl in range(1, len(variants(bed['group'])) + 1):
    # the plush drawn with this bed level, else the first one moved onto it
    own = [m for m in mochi.values() if parent_level_in(bed['group'], m['scene']) == lvl]
    m = own[0] if own else next(iter(mochi.values()))
    authored = parent_level_in(bed['group'], m['scene'])
    box = {'x': m['p']['x'], 'y': m['p']['y'], 'w': m['v']['width'], 'h': m['v']['height']}
    dx, dy = offsets_for(bed['id'], lvl, authored, box)[str(lvl)]
    on_bed[str(lvl)] = {'url': m['url'], 'box': {**box, 'x': box['x'] + dx, 'y': box['y'] + dy}}
floor_spot = mascot['floor']
fv = meta['assets'][mascot['group']]['variants'][floor_spot['variant']]
mochi_floor = {
    'url': mochi[floor_spot['variant']]['url'],
    'box': {'x': floor_spot['x'], 'y': floor_spot['y'], 'w': fv['width'], 'h': fv['height']},
}


def scene_image(level_id, width=None):
    im = Image.new('RGBA', (W, H))
    for g, p in sorted(meta['levels'][level_id]['placements'].items(), key=lambda kv: kv[1]['z_index']):
        im.alpha_composite(open_sprite(meta['assets'][g]['variants'][p['variant']]), (p['x'], p['y']))
    im = im.crop(im.getbbox())
    if width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    return im


scene_image('level_2', 560).save(static / 'hero.webp', quality=88)

# --- generated TypeScript ---
pad = 24
room_box = {'x': max(0, bx0 - pad), 'y': max(0, by0 - pad)}
room_box['w'] = min(W, bx1 + pad) - room_box['x']
room_box['h'] = min(H, by1 + pad) - room_box['y']
art_ts = f"""// Generated by scripts/import-art.py from {catalog['pack']} and art/catalog.json. Do not edit.
import type {{ Box }} from './canvas.js';

/** Size of the room canvas (px); every placement is in these coordinates. */
export const CANVAS_W = {W};
export const CANVAS_H = {H};
/** Floor and walls, drawn below everything (full canvas). */
export const ROOM_BASE_URL = '/cabin/room.webp';
/** Area of the canvas the room occupies (used for the default view). */
export const ROOM_BOX: Box = {json.dumps(room_box)};

type Spot = {{ url: string; box: Box }};
/** Mochi (the plush): on the bed, by bed level, or on the floor without a bed. */
export const MOCHI: {{ bed: Record<number, Spot>; bedZ: number; floor: Spot; floorZ: number }} = {{
	bed: {json.dumps({int(k): v for k, v in on_bed.items()})},
	bedZ: {mascot['z']},
	floor: {json.dumps(mochi_floor)},
	floorZ: {floor_spot['z']}
}};

/** Platter of the record player art (centre and radii of its ellipse, canvas px). */
export const PLATTER = {json.dumps(catalog['platter'])};

/**
 * Items that give light at night: where the light sits in each level's sprite (sprite px from
 * its top-left corner) and how far it reaches (canvas px).
 */
export const LIGHTS: Record<string, {{ radius: number; at: Record<number, [number, number]> }}> = {json.dumps({i['id']: i['light'] for i in catalog['items'] if i.get('light')})};
"""
(ROOT / 'src' / 'lib' / 'cabin' / 'art.ts').write_text(art_ts)


# --- migration ---
def q(s):
    return 'NULL' if s is None else "'" + str(s).replace("'", "''") + "'"


if args.migration:
    header = (
        '-- New cozy-room art (art/cozy-room, imported by scripts/import-art.py): every item level is\n'
        '-- a sprite drawn at its own placement (item_sprite). Props on furniture (parent_id) are shifted\n'
        '-- per parent level (offsets), so they stay on the surface when the furniture is upgraded.\n'
        '-- The old demo items are removed, so everyone starts with an empty room.\n'
    )
    lines = [
        'DELETE FROM `owned_item`;',
        'DELETE FROM `item`;',
    ]
    for col in ['layer_url', 'layer_url_2', 'layer_url_3', 'box_x', 'box_y', 'box_w', 'box_h']:
        lines.append(f'ALTER TABLE `item` DROP COLUMN `{col}`;')
    lines.append(
        'CREATE TABLE `item_sprite` (\n'
        '\t`item_id` text NOT NULL REFERENCES `item`(`id`) ON DELETE cascade,\n'
        '\t`level` integer NOT NULL,\n'
        '\t`url` text NOT NULL,\n'
        '\t`x` integer NOT NULL,\n'
        '\t`y` integer NOT NULL,\n'
        '\t`w` integer NOT NULL,\n'
        '\t`h` integer NOT NULL,\n'
        '\t`offsets` text,\n'
        '\tPRIMARY KEY(`item_id`, `level`)\n'
        ');'
    )
    for sort, item in enumerate(catalog['items']):
        lines.append(
            'INSERT INTO `item` (`id`, `name`, `description`, `price`, `kind`, `z`, `parent_id`, '
            '`ngo_id`, `required_months`, `sort`) VALUES ('
            + ', '.join(
                [
                    q(item['id']),
                    q(item['name']),
                    q(item['description']),
                    str(item['price']),
                    q(item['kind']),
                    str(item['z']),
                    q(item.get('parent')),
                    q(item.get('ngo')),
                    str(item['months']) if item.get('months') else 'NULL',
                    str(sort),
                ]
            )
            + ');'
        )
    for item_id, rows in sprites.items():
        for r in rows:
            offsets = json.dumps(r['offsets'], separators=(',', ':')) if 'offsets' in r else None
            lines.append(
                'INSERT INTO `item_sprite` (`item_id`, `level`, `url`, `x`, `y`, `w`, `h`, `offsets`) '
                f"VALUES ({q(item_id)}, {r['level']}, {q(r['url'])}, {r['x']}, {r['y']}, {r['w']}, "
                f"{r['h']}, {q(offsets)});"
            )
    sql = header + '--> statement-breakpoint\n'.join(line + '\n' for line in lines)
    (ROOT / 'drizzle' / f'{args.migration}.sql').write_text(sql)
    print(f'wrote drizzle/{args.migration}.sql')


# --- previews ---
def compose(levels):
    """Room with the given items at the given levels, drawn like the app does."""
    im = base.copy()
    layers = []
    for item_id, lvl in levels.items():
        item = items_by_id[item_id]
        r = sprites[item_id][min(lvl, len(sprites[item_id])) - 1]
        dx = dy = 0
        if item.get('parent'):
            if item['parent'] not in levels:
                continue
            dx, dy = r['offsets'][str(min(levels[item['parent']], len(sprites[item['parent']])))]
        layers.append((item['z'], r['url'], r['x'] + dx, r['y'] + dy))
    bed_level = levels.get(mascot['bed'])
    m = on_bed[str(bed_level)] if bed_level else mochi_floor
    layers.append((mascot['z'] if bed_level else floor_spot['z'], m['url'], m['box']['x'], m['box']['y']))
    for _, url, x, y in sorted(layers, key=lambda l: l[0]):
        with Image.open(ROOT / 'static' / url.lstrip('/')) as s:
            im.alpha_composite(s.convert('RGBA'), (x, y))
    return im.crop((bx0, by0, bx1, by1))


if args.preview:
    args.preview.mkdir(parents=True, exist_ok=True)
    every = list(items_by_id)
    for lvl in (1, 2, 3):
        compose({i: lvl for i in every}).save(args.preview / f'all-level-{lvl}.png')
    # props drawn for one level on furniture of the others
    mixed = {
        'props-on-level-1': {**{i: 3 for i in every}, 'table': 1, 'fireplace': 1, 'nightstand': 1, 'bed': 1},
        'props-on-level-2': {**{i: 3 for i in every}, 'table': 2, 'fireplace': 2, 'nightstand': 1, 'bed': 2},
        'level-2-props-on-level-3': {**{i: 2 for i in every}, 'table': 3, 'fireplace': 3, 'bed': 3},
        'no-bed': {i: 1 for i in every if i != 'bed'},
    }
    for name, levels in mixed.items():
        compose(levels).save(args.preview / f'{name}.png')
    print(f'previews in {args.preview}')

print(f"{len(sprites)} items, {sum(len(r) for r in sprites.values())} sprites, canvas {W}x{H}")
