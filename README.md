# 3JS Sketches

This repo contains various Three.js sketches.

## Running the sketches

The sketches are plain HTML and ES modules with no build step. three.js is
loaded from a CDN, so you need a network connection. They must be served over
HTTP, because ES modules don't load from `file://`.

Start a static server from the **repo root**. Sketches link to each other as
sibling directories (e.g. `../junk-yard/`), so serving from inside a single
sketch would break those links.

```sh
cd 3js-sketches
python3 -m http.server 8000
```

Then open a sketch at `http://localhost:8000/<sketch-name>/`, e.g.
<http://localhost:8000/lore-map/>. Stop the server with `Ctrl+C`.

Any static server works; for example `npx serve .` serves on port 3000.

## Sketches

- [lore-map](lore-map/): a clickable early-90s-RPG-style island map with points of interest.

## Contributing

Create a new directory for a new sketch.
