# lore-map

A clickable map of an island in the style of early-1990s console RPG overworlds.
Hover over a point of interest to highlight it; click it to open a text box
with its lore, then **Visit** the place's own page or **Close** the box.

## Setup & usage

No build step and no dependencies to install. three.js is loaded from a CDN
through an import map, so the page needs a network connection and must be
served over HTTP (ES modules don't load from `file://`).

Serve the **repo root**, not `lore-map/`, so that the shared `../common/` code
and the Visit links to sibling sketch directories (`../<poi-id>/`) can be reached:

```sh
cd 3js-sketches
python3 -m http.server 8000   # or, from lore-map/: npm start
# open http://localhost:8000/lore-map/
```

Controls:

- **Hover** a place to highlight it and show its name.
- **Click** it to open its text box. Clicking in the box skips the typing.
- Once the text is shown, two buttons appear: **Visit** and **Close**.
  - Click a button, or pick one with **←/→** and press **Enter/Space**.
  - **Visit** opens the place's page in the same tab. Use the browser's Back
    button to return to the map.
  - **Close** (or **Esc** at any time) closes the box.

## Tests

The pure logic (map data, POI data, coordinates, picking, dialog state, tile
drawing) is covered by Node's built-in test runner (Node 18+, no installs):

```sh
cd lore-map
npm test
```

Rendering (three.js and the DOM) is checked by eye in the browser.

## Aesthetics

- **Top-down 2D overworld**, like early-90s console RPGs. An orthographic
  camera looks straight down at a flat tile map.
- **16×16 pixel tiles** on a 36×27 grid. The scene renders at a low logical
  resolution of **576×432** and is scaled up to fit the window with
  `image-rendering: pixelated`, so every pixel stays a crisp, chunky square.
- **Original procedural pixel art.** Every tile is drawn in code with
  `fillRect` from a small fixed palette (`PALETTE` in `tiles.js`). There are no
  image files, no anti-aliasing and no texture filtering (`NearestFilter`).
- **Limited, saturated palette:** bright blue sea, sandy beaches, vivid
  greens, red roofs, with dark outlines and highlights giving a sense of volume.
- **Small, stepped animation:** water ripples and shore foam alternate
  between two frames every 0.5s. The moored boat bobs, the bridge lights chase,
  the antenna beacon blinks, POI markers bob in whole-pixel steps, and the
  selection frame blinks.
- **Rustic main island, high-tech science island.** The main island is warm
  and handmade: dirt roads, red roofs, wooden fences and docks, palms, and a
  junk yard of stacked tires and car wrecks. The science island across the
  bridge uses a cool palette instead: gridded concrete plaza, a lit seawall,
  glass-walled lab towers, a white dome, solar arrays, a helipad, an antenna
  with a blinking beacon, and neon-cyan accent lights throughout.
- **Classic RPG text box:** black panel, white border, pixel font
  ([Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P)), and text
  typed out a character at a time. Then a menu of VISIT / CLOSE appears, with
  a blinking yellow ▶ cursor on the selected option. An unavailable option is
  greyed out.
- The map fits on **one screen**: no scrolling, panning or zooming.

## The island

| Area       | Place(s)                                                        |
|------------|-----------------------------------------------------------------|
| North-west | Junk Yard: fenced lot (broken fence, gate on the road) with tire stacks, car stacks, scrap heaps, oil drums |
| North      | Park, with a Scenic Overlook on its rocky ridge                 |
| West coast | Wide beach with palms, umbrellas, a dock and a moored boat (scenery, not clickable) |
| West       | Town, inland from the beach: Grocery, Garage, Bank, Ice Cream Shop |
| East       | Race Track: a twisting circuit over the whole eastern side, with a grandstand and a scenic infield (lake, trees, rocks) |
| South      | Village                                                         |
| South-west | Modern science island over a bridge: Observatory and the Laboratory (one complex of several buildings) |

Lore is intentionally empty for now. A place without lore shows `...` in its
text box.

## Files

| File          | Purpose                                                              |
|---------------|----------------------------------------------------------------------|
| `index.html`  | Page, import map, text-box markup                                    |
| `style.css`   | Screen scaling, pixelated canvas, text-box style                     |
| `main.js`     | Wires everything together: scene, camera, input, render loop         |
| `map.js`      | The island as an ASCII tile grid, plus `LEGEND`, `charAt`, `isLand`  |
| `pois.js`     | Points of interest: id, name, tile rect, optional marker, lore       |
| `tiles.js`    | Procedural pixel-art drawers for every tile character, and the palette |
| `coords.js`   | Pointer → tile, tile rect → world, marker placement                  |
| `picking.js`  | `poiAt(pois, tile)`: which POI is under a tile                      |
| `dialog.js`   | Text-box state (typing, Visit/Close buttons, selection) and DOM rendering |
| `overlays.js` | three.js markers and selection frame                                 |
| `test/`       | `node:test` unit tests (`world.test.js` checks the island's layout)  |

## Place pages (Visit)

Each POI in `pois.js` has `visit: '../<id>/'`, its own sibling sketch
directory, e.g. `3js-sketches/junk-yard/index.html`. So far only [grocery](../grocery/) exists.

- When a box opens, the map sends a `HEAD` request for that page. **Visit is
  enabled only if the page exists**, so the button lights up as soon as you
  add the directory, with no code change. Otherwise it stays greyed out and
  Close is selected.
- To give a place a page, create `3js-sketches/<id>/index.html`. A link back
  to the map is `<a href="../lore-map/">Back to map</a>`.
- A test enforces the `../<id>/` convention for every POI.

## Editing the world

- **Reshape the island:** edit the ASCII rows in `map.js`. Every row must be
  the same width, and every character must be in `LEGEND`; the tests check both.
  `test/world.test.js` also checks the required features: the race track is
  one closed loop with at least 12 turns, there's a lake inside it, the junk
  yard has a mix of junk, the science island is all modern tiles, and the west
  coast has a beach and a dock.
- **Junk yard fence:** it isn't a tile. Every junk-yard tile draws a broken
  fence on any edge that faces outside the lot, except where a road meets the
  lot (the gate).
- **Add a tile type:** add it to `LEGEND` in `map.js` and give it a drawer in
  `DRAWERS` in `tiles.js`. The tests fail until both exist.
- **Add or edit lore:** fill in `lore` on an entry in `pois.js`. Line breaks
  (`\n`) are kept.
- **Add a place:** add an entry to `pois.js` with a `rect` in tiles. The rect
  must be on land. If it overlaps a larger place, the smaller one wins the
  click. If its marker would share a spot with another one, set `marker`.

## Design decisions & limitations

- **One map texture.** The tile grid is painted onto one 2D canvas, which is
  shown on a single plane. Only the water and bridge tiles are redrawn for
  animation. This is simpler than one mesh per tile and plenty fast at this size.
- **World units are pixels.** The camera spans `0..WIDTH × 0..-HEIGHT`, so
  positions line up with the pixel grid without any conversion.
- **Picking by tile, not raycasting.** The pointer position becomes a tile
  coordinate, and POIs are looked up by tile rect. It's pure and easy to test.
- **Dialog logic is pure.** `dialog.js` decides what happens (e.g. "visit
  ../bank/"). `main.js` does the side effects: the page check and the
  navigation.
- **The UI is HTML** layered over the canvas inside one scaled `#screen`
  element, so text stays sharp at any size.
- The display scale is fractional so the map fills the window. At some sizes
  pixels may be 1px uneven.
- It needs a network connection for three.js (jsDelivr) and the font (Google
  Fonts). Without the font, it falls back to the browser's monospace.
