# AGENTS.md — Cozy Room Modular Isometric Game Assets

## 1. Mission and user requirements

Create a reusable, progressively unlockable asset library for a cozy isometric room game. Given a reference image of a new room level, regenerate each distinct asset from scratch in the same visual style, then assemble the actual exported assets into a faithful room composition.

The deliverable is a ZIP containing transparent, lossless WebP sprites, precise placement metadata, full-canvas layers, and an interactive offline HTML demo. The user must be able to toggle every component separately and gradually build the room from empty to complete.

**The primary quality criterion is the geometry of the actual assembled sprites, not how attractive a separately generated concept image looks.** Level 1 was accepted as the geometric benchmark. The Level 2 geometry revision 3 was accepted after two unsuccessful placement-focused corrections. Preserve that work when adding future levels.

## 2. Non-negotiable rules

- Regenerate artwork from scratch; do not cut objects out of the user's room reference or a flattened composition. Cropping independently generated sprites from an atlas is acceptable.
- Preserve the reference's details, palette, proportions, materials, furniture orientation, and intended composition as closely as possible.
- Every independently unlockable object must be a complete standalone sprite, including parts normally hidden behind other objects.
- Use one shared camera/projection and consistent scale across all assets and levels.
- Reuse the accepted Level 1 architecture unless the new reference explicitly requires architectural changes.
- Never modify an approved level just to accommodate a new one. Extend the existing cumulative deliverable instead.
- Never present an independently generated concept image as a preview of the exported asset pack.
- Do not consider a level finished until its actual sprites have been composed, visually inspected, and checked against its reference and the approved geometry.

## 3. Canonical geometry

Use `cozy_room_levels_1_2_geometry_v3.zip` as the accepted baseline for the existing levels, if available. Its Level 1 architecture and approved Level 2 composition are the primary geometric references.

| Property | Canonical value |
|---|---|
| Canvas | 1798 × 1876 px |
| Coordinate origin | Top-left |
| Positive X / Y | Right / down |
| Ground-plane diagonal slopes | Approximately +0.57 and -0.57 (dy/dx) |
| Ground-plane diagonal angles | Approximately +30° and -30° from horizontal |
| Vertical edges | Vertical |
| Composition | Source-over alpha, ascending `z_index` |
| Background | Fully transparent |
| Asset format | Lossless RGBA WebP |

The projection is a hand-drawn approximation of isometric geometry, not a perfectly calibrated 3D render. Measure the actual accepted room edges when precision matters; the slope above is a working target.

### Shared architecture placement

These are the existing Level 1 manifest rectangles, in canvas pixels. They are image bounding rectangles, not the room's physical ground-plane corners.

| Asset ID | x | y | width | height | z_index |
|---|---:|---:|---:|---:|---:|
| floor | 73 | 799 | 1684 | 1042 | 0 |
| wall_left | 37 | 89 | 882 | 1272 | 1 |
| wall_right | 913 | 89 | 880 | 1272 | 2 |

Reuse the actual approved sprites and these placements. Maintain the same wall heights, wall-to-floor seams, central corner, platform dimensions, plank directions, outline style, and camera. Do not infer the room shape from the sprites' bounding boxes.

### Practical projection model for future levels

For a floor reference point `(ox, oy)`, a useful shared coordinate model is:

```text
screen_x = ox + sx * (u - v)
screen_y = oy + sy * (u + v) - sz * h
sy / sx ≈ 0.57
```

Here `u` and `v` are the two horizontal room axes, `h` is height, and `sx`, `sy`, `sz` are consistent scale factors. Calibrate origin and units against the accepted room and furniture; the existing manifests use pixel placements, not these world coordinates.

Use the projection or an equivalent guide grid to plan footprints. Edges representing the same room axis must remain parallel. Vertical edges must not lean or converge. Furniture should not exhibit a different vanishing point, top-view angle, or apparent camera height from the room.

## 4. Visual style and sprite generation

The established style is cozy, hand-drawn, cartoon-like isometric art: warm wood, soft peach/cream walls, dark brown outlines, muted green and golden tones, gentle cel shading, visible wood grain, stonework, textile patterns, and carefully drawn small details. Retain the original level-specific colors and motifs rather than applying a generic redesign.

### Workflow

1. Inspect the new level reference and approved prior levels together.
2. Inventory every distinct architectural element, furniture piece, plant, decoration, tabletop prop, and character. Identify upgrades, reusable objects, and new objects.
3. Define object orientations and their intended floor or supporting-surface positions before generating artwork.
4. Generate complete isolated sprites in the canonical style and camera. Explicitly specify both diagonal directions, vertical edges, and consistent lighting. Use the approved assets as visual references where possible.
5. If using a sprite atlas, request ample separation, no touching or overlapping objects, no captions, no labels, no borders, and no unwanted scenery or cast shadows. Prefer genuine transparency; otherwise use a uniform contrasting chroma-key background that does not occur in the artwork.
6. Extract only the independently generated assets from that atlas. Clean alpha, inspect silhouettes and interior transparent holes, and crop to meaningful bounds.
7. Compare each rigid object's major edges with the accepted projection. Correct mild discrepancies with controlled resampling or an appropriate geometric transform; regenerate assets that would require severe distortion. Do not force incompatible artwork into a rectangular target size.
8. Place the corrected sprites into the canonical room using physical contact points and anchors.
9. Iterate on the real assembled composition until all geometry, scale, support relationships, and occlusions work.

A generated concept image is useful for planning and visual comparison, but it is not the production sprite sheet or proof of a working composition. If image generation produces a presentation board with fake checkerboard transparency, labels, or UI chrome, do not treat it as finished game assets.

### Transparency and detail

- Export true alpha, not a baked checkerboard, beige background, or chroma-key color.
- Remove background color spill and edge halos without eroding the dark outlines or damaging similarly colored internal details.
- Preserve openings between chair legs, table legs, plant stems, mug handles, and other transparent gaps.
- Inspect sprites on light, dark, and checkerboard backgrounds.
- Preserve complete hidden portions of objects so independent toggling still looks correct.
- Avoid strong baked shadows cast across other objects. If shadows are needed for grounding, keep them compatible with independent visibility and the common light direction; separate or associate them with their owning asset.
- Use lossless WebP. Perform required geometric transforms before final export; avoid repeatedly resampling the same sprite.

## 5. Geometry correction: the critical lesson from Level 2

The first Level 2 sprite atlas looked good in isolation and the generated concept preview had a consistent perspective. However, the real composition did not: the floor and walls, furniture, and rugs were drawn or placed according to differing geometric assumptions.

The first repair primarily changed x/y positions and dimensions. The result was still rejected. A visually plausible bounding box is not a reliable furniture anchor. Translating an object does not fix its perspective, and arbitrary stretching does not fix physical placement.

The accepted V3 approach corrected both problems:

1. **Correct the sprite itself.** Compare tabletop edges, shelf edges, bed rails, rug edges, cabinet edges, and fireplace mantel edges with the shared projection. The existing V3 sprites were resampled to approximately match the floor's ±0.57 slopes. Keep corrected artwork in the exported sprites, rather than hiding a correction exclusively in CSS.
2. **Position it using meaningful anchors.** Place feet, bases, back edges, and support-surface contacts on the actual room geometry. Do not align only bounding-box tops, bottoms, or centers.
3. **Check occlusion and scale together.** Resolve visible collisions, inconsistent overlap, floating objects, and oversize furniture before adding decorative detail.

Examples of defects specifically corrected during the Level 2 iteration:

- Fireplace chimney extending above the sloping wall boundary.
- Bookshelf appearing to hang above the floor or intersect its wall/floor seam.
- Nightstand intersecting the bed instead of standing beside it.
- Desk placement and leg contacts not corresponding to a valid floor footprint.
- Inconsistent furniture edge angles and rug projection.

The result should resemble the intended level while fitting the approved room. If a sprite's size or pose makes both impossible, regenerate that sprite rather than changing the room or repeatedly nudging unrelated objects.

## 6. Placement and occlusion procedure

### Establish the room geometry

Render the accepted floor and walls by themselves. Identify the four corners of the floor's usable top surface, the center wall corner, the sloping wall tops, and the two wall/floor contact lines. Draw temporary projected ground and wall guides when needed. Exclude the platform's decorative front bevel from the usable floor.

### Anchor objects by physical meaning

| Asset type | Correct placement reference |
|---|---|
| Fireplace and bookshelf | Back edge against the intended wall, bottom footprint on floor, top below the wall's local upper boundary |
| Bed, nightstand, table, chair | Footprint corners or leg contact points, all on floor or rug; correct room-axis orientation |
| Rug | Entire polygon on floor; edges parallel to corresponding ground-plane axes; underneath intended furniture |
| Floor plant | Bottom of pot on floor, not leaf or sprite extremity |
| Bookshelf plants | Bottom of pot on shelf top; hanging foliage may overlap the front naturally |
| Mantel candle and picture | Base on fireplace mantel top |
| Book and mug | Bottom/contact surface on tabletop; entirely supported by the tabletop |
| Plush character | Bottom contact on the bedspread, not floating above or clipped into it |
| Wall pictures | Correct wall plane, aligned with that wall's diagonal and vertical axes |
| Hanging plant | Hook anchored to wall, plant suspended below it |

A sprite's bounding rectangle includes the object's height and possibly overhanging parts. Its bottom-right corner is generally not its physical footprint. Validate actual feet and corners, not the rectangle alone.

### Draw order

- Separate render order from progression/unlock order.
- Normally render architecture first, wall-mounted decorations and rugs before foreground furniture, then supported props over their supporting surfaces.
- Resolve furniture order from actual footprint depth and silhouette overlaps, not simply from the bounding-box `y` value.
- Ensure chair/table, bed/nightstand, fireplace/plant and shelf/foliage overlaps look correct. Do not use z-order to disguise a physical intersection.
- If a single z-order cannot reproduce a physically correct overlap, consider dividing the owning sprite into linked front/back layers while keeping one logical toggle for that asset. This is a recommended future technique, not a feature of the current pack.

### Progression

Keep stable, descriptive snake_case component IDs. Add major room parts before optional accessories in suggested unlock order. For normal game progression, unlock supporting furniture before its dependent props. Independent manual toggles in the demo must still work, even for unusual combinations. Suggested unlock order and visual layer order are separate properties. Upgraded furniture may replace earlier-level variants rather than being drawn on top of them.

## 7. Existing component inventory

### Level 1 — 9 components (approved, preserve unchanged)

`floor`, `wall_left`, `wall_right`, `fireplace`, `bookshelf`, `bed`, `table`, `stool`, `book`.

### Level 2 — 21 components (approved geometry revision 3)

- Architecture: `floor`, `wall_left`, `wall_right`.
- Furniture: `fireplace`, `bookshelf`, `bed`, `table`, `chair`, `nightstand`.
- Plants: `potted_plant`, `trailing_plant_left`, `trailing_plant_right`, `hanging_plant`.
- Decorations: `rug`, `frame_landscape`, `frame_botanical`, `mantel_frame`, `candle`.
- Accessories: `open_book`, `mug`, `plush`.

The approved pack has 30 logical components across both levels, including reused architecture. Bedding and pillows are grouped with the bed; shelf books are grouped with the bookshelf; the fireplace flame and logs are grouped with the fireplace. Do not claim these are separate toggleable assets unless actually separated in a later revision. The two trailing plants, tabletop book, mug, mantel accessories, and pink character are separate.

When adding Level 3 or later, retain Levels 1 and 2 and their IDs. Inventory the new reference independently rather than assuming it contains exactly the same objects.

## 8. Required deliverable structure

Provide one cumulative, versioned ZIP. Preserve prior accepted level folders, add or update only the intended level, and expose all levels from one top-level demo.

```text
cozy_room_asset_pack.zip
├── README.md
├── preview.html
├── level_1/
│   ├── README.md
│   ├── manifest.json
│   ├── assembled.webp
│   ├── empty_room.webp
│   ├── sprites/
│   │   └── <asset_id>.webp
│   └── layers/
│       └── <asset_id>.webp
├── level_2/
│   └── ... (same structure)
└── level_N/
    └── ... (same structure)
```

- `sprites/`: cropped, complete, transparent sprites at final corrected geometry and resolution.
- `layers/`: each logical component placed on its own transparent 1798 × 1876 canvas. Direct overlay in z-order must reconstruct the scene without further positioning.
- `manifest.json`: source paths, exact placements, native exported dimensions, draw order, and suggested unlock order.
- `assembled.webp`: actual composite of all packaged sprites, not generated concept art.
- `empty_room.webp`: actual composite of floor and walls only.
- `preview.html`: offline interactive assembly using the same sprites and manifest values.
- `README.md`: usage, structure, canvas/projection, changes, and meaningful limitations.

The existing Level 1 subfolder also includes its original standalone `preview.html`; preserve it when carrying that folder forward.

### Manifest contract

Maintain backward compatibility with the existing schema. Example using actual Level 1 floor metadata:

```json
{
  "canvas": {"width": 1798, "height": 1876, "units": "pixels", "origin": "top-left"},
  "blend": "source-over",
  "projection": {"horizontal_edge_slope": 0.57},
  "assets": [
    {
      "id": "floor",
      "src": "sprites/floor.webp",
      "layer": "layers/floor.webp",
      "x": 73,
      "y": 799,
      "width": 1684,
      "height": 1042,
      "z_index": 0,
      "description": "Wooden plank platform with bevelled edges"
    }
  ],
  "suggested_unlock_order": ["floor"]
}
```

The example contains only one asset for brevity. Real manifests list every component exactly once. Coordinates are top-left placement of the cropped sprite, not its physical anchor. Use final native sprite dimensions as the manifest dimensions where possible. If future versions introduce footprint coordinates, local anchors, parent IDs, variants, or dependencies, document them as additive optional metadata; do not break existing consumers.

### Single source of truth

Generate the full-canvas layers, assembled/empty-room exports, and HTML demo data from the final manifest and final cropped sprites in one build step. Do not manually maintain different placement values in the HTML, manifest, and render script. Every placement change must trigger rebuilding all derived outputs. Keep source/generation and corrected exported geometry distinguishable; do not silently replace a final sprite with an uncorrected source image.

## 9. Interactive HTML demo requirements

The accepted V3 demo embeds the actual packaged WebP sprite bytes as data URLs and embeds the manifest data. Preserve this self-contained approach where practical so it works when opened directly from the local filesystem, with no server, network requests, dependencies, or fetch/CORS requirements.

Required behavior:

- Level selector for every included level; remember each level's visibility selection while switching.
- One checkbox and thumbnail per logical component, in suggested unlock order.
- Individual visibility toggles, component count, and progress indication.
- `Add next asset`, `Remove last`, `Show all`, `Reset / empty`, and `Room only` controls.
- Transparency/checkerboard toggle.
- Export the current visible composition as a transparent PNG at full native resolution.
- Responsive display preserving the canvas aspect ratio and exact relative sprite positions; no viewport-dependent distortion.
- Same source sprites, coordinates, sizes, and z-order for interactive rendering and PNG export.

The demo is a real layered compositor, not a pre-rendered picture with decorative checkboxes. Checkboxes must actually change the scene. A generated concept preview must not substitute for the compositor.

## 10. Validation and acceptance gates

Before delivering any new or revised level, complete the following. If a check cannot be performed, report it clearly rather than claiming it passed.

### A. Technical checks

- [ ] Each expected logical component exists, with unique stable ID and actual nonempty RGBA WebP sprite.
- [ ] All sprite dimensions match final manifest values, or any deliberate resize is explicitly and consistently applied.
- [ ] Every full-canvas layer has the canonical dimensions and contains exactly its corresponding sprite at its manifest position.
- [ ] All paths resolve inside the ZIP. No stale assets, incorrect file references, or missing manifest entries.
- [ ] All unlock-order IDs exist, and each intended component is represented once.
- [ ] Recompose in ascending z-order and compare against `assembled.webp`. Check alpha and visible pixels; RGB values in fully transparent pixels are immaterial.
- [ ] Compositing full-canvas layers produces the same visible result as compositing cropped sprites using the manifest.
- [ ] Empty-room export contains only architecture.
- [ ] Embedded demo image bytes and manifest values match the packaged files.
- [ ] Prior approved levels remain unchanged, preferably verified by file hashes.
- [ ] ZIP opens/extracts successfully and contains a usable demo at its top level.

### B. Visual geometry checks (mandatory even if technical checks pass)

Inspect actual composited outputs at useful size, not just thumbnails. Compare the complete scene to both the new reference and approved Level 1 geometry. Review at least these states:

1. Architecture only, preferably with temporary projection guides.
2. Major furniture only, without rugs or decorative props obscuring its contacts.
3. Furniture plus rug, checking correct layering and footprints.
4. All components visible, checking support-surface anchors, silhouette overlaps, reference detail, and overall style.
5. Selected individual sprites and toggled-off states, checking completeness and alpha quality.

- [ ] Every rigid object's major horizontal edges align with the correct ±0.57 projected directions, within the hand-drawn style's reasonable variation.
- [ ] Vertical edges remain vertical, with no incompatible camera or vanishing point.
- [ ] Floor-standing furniture has plausible foot/base contacts; no floating, sinking, wall clipping, or floor-bevel overhang.
- [ ] Fireplace/bookshelf heights fit their local wall geometry.
- [ ] Bed/nightstand and desk/chair have physically plausible adjacency and occlusion, with no intersecting bodies.
- [ ] Rug lies flat on the floor with aligned edges.
- [ ] Props genuinely rest on furniture surfaces; hanging decorations are anchored to walls.
- [ ] Relative size and visual weight match the intended room and previous progression levels.
- [ ] Alpha edges are clean, with no key-color fringe, checkerboard residue, labels, or missing internal holes.
- [ ] Important reference details have been retained or any intentional grouping/omission is documented.

### C. Demo checks

When browser testing is available, open the extracted `preview.html` offline, switch through levels, toggle components, reset, add assets in sequence, remove assets, show all, enable transparency grid, and export PNG. Confirm the full scene agrees visually with the actual packaged composite. If only static HTML/data validation was performed, say so; do not claim browser interaction was tested.

## 11. Delivery and communication

Deliver the actual cumulative ZIP, not just images or a mockup. Link to the new version explicitly to avoid confusion with older files. Also provide a preview composed from the real exported sprites (a PNG preview is convenient). State that the previous accepted levels were preserved, if verified.

Briefly summarize changes, component counts, and how to open `preview.html`. Disclose any remaining geometry approximations, grouped assets, intentional reference deviations, or unperformed tests. Do not claim pixel-perfect source fidelity: assets are newly regenerated, and the projection is hand-drawn. Pixel-level equality between the exported composition and the layered rebuild is a separate, testable claim.

If a user flags placement or perspective, inspect the actual delivered sprites and manifests before making a new image. Diagnose whether the defect is projection, scale, footprint anchoring, support-surface positioning, draw order, or an inconsistent build. Fix the relevant cause, rebuild the entire affected level, and deliver a new verified ZIP. Do not respond to a request to update the deliverable with only another concept image.

## 12. Iteration history and key takeaway

- Level 1: regenerated nine modular assets, established accepted room geometry, delivered interactive offline ZIP.
- Level 2 initial: regenerated additional furniture and decorations; preserved modularity and shared architecture. The generated concept preview was attractive, but the actual sprite composition had inconsistent geometry.
- First correction: adjusted placements and some dimensions; user still found placement and perspective incorrect. This demonstrated that x/y nudging alone is insufficient.
- Geometry revision 3: reused the accepted Level 1 projection, corrected individual sprite geometry, positioned objects by floor contacts and supporting-surface anchors, corrected occlusion, rebuilt the actual layers and embedded demo. The user accepted the result.

**For every subsequent level: lock the camera and room geometry first, generate compatible isolated artwork second, validate real physical placement third, and build the deliverable from those exact sprites. The final composited pack is the product.**

### Level 3 follow-up correction
- Check the fireplace hearth against the actual wall-floor intersection with plants and decorations disabled; its back edge must sit on the floor, not the wallpaper. Move attached mantel and chimney decorations with the parent fireplace.
- For a desk viewed from the visitor side, use solid back panels; drawers face the seated character and must not be visible on the opposite face. Keep the tabletop footprint and accessory anchors aligned when replacing its sprite.


## Current asset format (supersedes older packaging instructions)
Use the root `metadata.json` as the single canonical metadata file. `assets/<group>/<variant>.webp` contains unpositioned transparent sprites. Levels reference variants by group ID, with independent x/y/z_index placements and unlock order. Architecture is shared. The HTML editor embeds a fallback snapshot and sprite bytes for offline use; import the current JSON or serve the folder over HTTP to load external metadata. Export revised metadata from the editor. Rebuild positioned layers with `build_layers.py` when needed; never use stale layer images after moving assets.


## User-revised baseline and record player

Use the most recently supplied metadata as authoritative. Preserve intentional removals and edited placement coordinates; never reintroduce removed asset groups. The record player has a single Level 2 variant, and is placed beside the fireplace at (130, 981), z-index 21. When updating the offline editor, synchronize its embedded metadata and sprite bytes and version the storage key when replacing the baseline.

## Record player V4
The Level 2 record player is a basic square terracotta turntable on a square wooden side table, with a grooved vinyl disc and sage label. No lid, tonearm, controls, storage cabinet or drawers. The single 240 × 219 px sprite is placed at (113, 1123), z-index 21. Its projection is approximately aligned to the room; all other artwork and metadata remain unchanged. The editor embeds the updated sprite and metadata and uses a fresh storage key; export any personal edits from an older editor before switching.
