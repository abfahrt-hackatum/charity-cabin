# Cabin art

The room art comes from the **cozy-room art pack** in `art/cozy-room/`: transparent sprites with an
explicit placement per scene level (`metadata.json`, editable with the pack's offline editor
`preview.html`). `npm run art` (`scripts/import-art.py`, needs Python with Pillow) imports it.
Don't edit the files here by hand; they are overwritten.

## Canvas

- The room canvas is **1798 × 1876 px** (from the pack). Every placement is in these coordinates
  (top-left of the sprite).
- `room.webp` is the empty room (floor and both walls), drawn under everything at full canvas size.
- Every item level is **a sprite drawn at its own placement** (`item_sprite`: url, x, y, w, h).
  Items are stacked by the item's `z` (higher = in front): wall items from 0, rugs from 5000,
  furniture from 10000; things that rest on furniture get the furniture's z plus a little.

## Files

| File                          | What                                                         |
| ----------------------------- | ------------------------------------------------------------ |
| `room.webp`                   | Empty room: floor and walls (full canvas)                    |
| `items/<item-id>/<level>.*`   | Sprite of each item level (WebP; the fireplace is a GIF)     |
| `mochi/<variant>.webp`        | Mochi, the plush (gets a gentle CSS bob)                     |
| `hero.webp`                   | Login illustration (the furnished level-2 scene of the pack) |
| `logo.svg`                    | App logo                                                     |

Positions that the code needs (canvas size, room area, Mochi's spots, the record player's platter)
are generated into `src/lib/cabin/art.ts`.

## From the pack to the shop

`art/catalog.json` says which asset groups of the pack are shop items: id, name, price, kind,
`z`, the parent they rest on and, for NGO exclusives, the NGO and the months that unlock them.

- **Levels:** an item's variants (`level_1`, `level_2`, `level_3`, in order) become its upgrade
  levels; each is drawn at the placement it has in its scene level, so an upgrade may be bigger or
  sit slightly differently. `levels` can combine several sprites of one scene level into one item
  level (the plants on the level-2 bookshelf; the picture that grows into a gallery wall).
- **Props move with their furniture:** an item with a `parent` (candle on the fireplace, book on
  the desk, lamp on the nightstand) was drawn on one level of its parent. For every level of the
  parent, the import maps the prop's foot from the support surface it was drawn on to the same spot
  on the parent's current surface (`surfaces`: left and right corner of the top face per level)
  and stores the shift in `item_sprite.offsets`. `overrides` can set a shift by hand.
- **Mochi** sits on the bed (mapped onto each bed level like a prop) or on the floor without a bed.

## Updating art

1. Edit the layout in `art/cozy-room/preview.html`, export `metadata.json` into `art/cozy-room/`
   (or drop in new sprites), and adjust `art/catalog.json`.
2. Run `python3 scripts/import-art.py --preview /tmp/cabin-preview` and look at the composites
   (every level, and props on other levels of their furniture).
3. Write the database changes as a new migration:
   `python3 scripts/import-art.py --migration 00NN_name`. The generated migration replaces all
   items (it starts with an empty catalog); for small changes, write `UPDATE item_sprite …`
   statements instead, so donors keep their rooms.

## Vinyls on the record player

The record player (`record-player`) plays NGO-branded vinyls. A vinyl isn't a sprite: it is drawn
in code (`Vinyl.svelte`, and `drawVinyl` in the share card) from the NGO's colour and logo,
squashed into the player's platter ellipse `PLATTER` (`art/catalog.json` → `src/lib/cabin/art.ts`).
If the record player art moves, update `platter`.

## NGO rewards

NGOs upload rewards in the NGO studio as a transparent PNG/SVG of the whole room canvas with the
item drawn at its spot. The browser crops it to a sprite and sends its placement; the studio
suggests a z from the placement.
