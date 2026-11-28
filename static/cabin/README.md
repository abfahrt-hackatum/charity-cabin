# Cabin art

Everything in the cabin is a stack of **full-canvas transparent images**. To replace the demo art,
drop in a new file with the same name. No code changes are needed as long as the item stays in
roughly the same place. If it moves, re-measure its box and z (see below).

## Canvas

- Every layer is **2000 × 2000 px**, transparent background, PNG or SVG (`viewBox="0 0 2000 2000"`).
- Isometric "open cube" room seen from ~30° above. The back floor corner is at (1000, 735), the
  left and right floor corners are at (200, 1197) and (1800, 1197), the front corner at (1000, 1659).
  Walls are 420 px high.
- The room is stacked bottom to top: `room-base.svg`, then all items and the mascot ordered by `z`.

## Spots and overlap

- **Each item has its own fixed spot**: wherever its artwork is drawn on the canvas. Items never
  replace each other; a donor sees everything they own at once.
- Items **may overlap** (a record player on the side table). Each item has a **z** (layer order,
  higher = in front). The suggested value is:
  - wall items: `0 + bottom edge y`
  - rugs (flat on the floor): `5000 + bottom edge y`
  - standing items: `10000 + bottom edge y`
  - items resting on another item: the parent's z + 1. Such items have a `parent_id` and are only
    offered once the parent is owned.
- The mascot (Mochi) stands in the middle of the floor at z 11240.
- Each item's **bounding box** (`box_x/y/w/h`) is used for the shop thumbnail crop and the
  highlight after buying.

## Files

| File                   | What                                                    |
| ---------------------- | ------------------------------------------------------- |
| `room-base.svg`        | Empty room: walls, windows, floor                       |
| `mascot.svg`           | Mochi, the mascot (gets a gentle CSS bob animation)     |
| `items/<item-id>.svg`  | One layer per shop item; the file name is the item id   |
| `items/<item-id>@2.svg`, `@3.svg` | Upgrade levels 2 and 3 of the item (same canvas and spot) |
| `manifest.json`        | Kind and parent of the demo items (input for measuring) |
| `logo.svg`, `hero.svg` | App logo and the login illustration                     |

## Vinyls on the record player

The record player (`record-player`) plays NGO-branded vinyls. A vinyl isn't an image layer: it is
drawn in code (`Vinyl.svelte`, and `drawVinyl` in the share card) from the NGO's colour and logo,
squashed into the player's platter ellipse `PLATTER` in `src/lib/cabin/canvas.ts`
(centre 910, 787.6; radii 34 × 20). If the record player art moves, update `PLATTER`.

## Upgrade levels

Items can be upgraded twice. Each level is its own full-canvas layer at the **same spot**
(`<item-id>@2.svg`, `<item-id>@3.svg`, referenced by `layer_url_2` / `layer_url_3`). The item's box
covers all levels, and its z comes from the level-1 art. An item without level-2 art can't be upgraded.
The demo level art (a warm glow plus sparkles) comes from `scripts/generate-level-art.mjs`.

## Updating art

1. Replace `items/<item-id>.svg` (or add a PNG and change the item's `layer_url` in a migration).
2. If the artwork moved, run `npm run art:measure` (needs `rsvg-convert` and
   ImageMagick). It prints `UPDATE` statements with the new boxes and z values; put them into a new
   migration in `drizzle/`.

NGO rewards are uploaded in the NGO studio, which measures the box in the browser and suggests a z.

The demo art comes from `scripts/generate-demo-art.mjs` (`npm run art`). Running it overwrites the
files here.
