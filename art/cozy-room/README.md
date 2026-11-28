# Cozy Room — modular scene editor (Levels 1–3)

Extract the entire ZIP. Open `preview.html` in a modern browser; it works offline without a server. This edition uses the user-supplied revised metadata as the baseline. All supplied placements and removals are preserved. A single Level 2 record-player variant is added at the left floor corner.

## Edit a layout

- Select a level. Drag an opaque part of any visible sprite with a mouse or touch. Transparent areas do not intercept clicks. Walls and floor are locked by default; uncheck the lock to move them.
- Select a component in the sidebar to edit precise X/Y coordinates or Z-order, even when hidden or obscured. Use arrow keys on the canvas (Shift = 10 px) for nudging.
- Check or uncheck components; the original progressive unlock controls remain available. Each level remembers its edits and visibility independently when switching. Browser local storage also saves edits on reload where permitted (file URL storage varies by browser). Always export a portable copy.
- Undo moves per level; reset the selected asset or reset one level's positions. Imported metadata becomes the reset baseline for that session. A move affects only that instance: decorations and props do not automatically follow furniture. Z-order remains unchanged unless you edit it.
- **Download metadata.json** exports all three layouts together, including revised positions and Z-order. Replace the root `metadata.json` with that file for game integration. To reopen an exported layout offline, use **Import metadata**; the HTML has an embedded initial snapshot and sprite data to avoid local-file fetch/canvas restrictions. When served over HTTP it loads the root JSON on startup; browser-saved edits take precedence. Imports are limited to the supplied sprite catalog. Visibility checkboxes are preview-only, not written into game metadata.
- **Export scene PNG** saves the visible composition at its original 1798 × 1876 resolution without selection outlines or background.

## Global metadata schema

`metadata.json` is the sole external metadata file, and serves as the global manifest. It has these keys:

- `schema_version`, `canvas`, `projection`, `blend`: shared scene settings.
- `assets`: logical groups keyed by stable asset ID. Each has a display `name` and `variants` object; each variant has relative `src`, `width`, `height` and `description`.
- `levels`: per-level layouts. `placements[groupId]` contains `variant`, `x`, `y`, `z_index`. X/Y are pixel coordinates relative to the top-left of the common canvas. Sort by increasing Z-order; on ties keep metadata insertion order. `unlock_order` lists the groups for gradual progression. Missing placements mean that group is not present at that level.

For example, `assets.table.variants` contains `level_1`, `level_2`, `level_3`; `levels.level_2.placements.table` selects `level_2` and defines its position. The floor and walls have one shared variant, referenced by all levels. The original Level 1 stool is grouped with chair variants as `chair`; closed/open books as `book`; the Level 2 hanging plant is grouped with the Level 3 right hanging plant. Other ambiguous wall pictures retain their original group IDs. No sprite artwork was changed. There are 36 groups, 54 distinct WebP variants and 60 placements across the three levels.

## Files and integration

- `assets/<group>/<variant>.webp`: cropped, lossless transparent sprites; shared architecture stored once.
- `metadata.json`: complete catalog and all placements.
- `preview.html`: offline editor, including embedded fallback metadata and image bytes.
- `build_layers.py`: optional Python/Pillow utility to regenerate full-canvas positioned layers, assembled and empty-room WebPs from the current JSON. Run `python build_layers.py` after replacing the root metadata. Output is written to `generated/`. The ZIP intentionally omits stale pre-positioned layers and per-level manifests; cropped sprites plus metadata are the canonical source.
- `AGENTS.md`: earlier art workflow and updated packaging guidance.

## Record player update

`assets/record_player/level_2.webp` is a new transparent, lossless sprite. The editor embeds the supplied revised layout plus this new component. A new local-storage key prevents an old saved layout from overriding this baseline on first launch.

## Record player V4
The Level 2 record player is a basic square terracotta turntable on a square wooden side table, with a grooved vinyl disc and sage label. No lid, tonearm, controls, storage cabinet or drawers. The single 240 × 219 px sprite is placed at (113, 1123), z-index 21. Its projection is approximately aligned to the room; all other artwork and metadata remain unchanged. The editor embeds the updated sprite and metadata and uses a fresh storage key; export any personal edits from an older editor before switching.
