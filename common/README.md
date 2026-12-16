# common

Code shared by the sketches. It's plain ES modules with no build step;
sketches import it by relative path (`../common/...`), so serve the repo root.

| File            | What it gives you                                               | Runs in      |
|-----------------|-----------------------------------------------------------------|--------------|
| `pixel-art.js`  | `hash(x, y, salt)`: stable noise in [0, 1). `tilePainter(ctx, tx, ty, { tile, frame, near })`: a painter `g` scoped to one tile (`g.px`, `g.rnd`, `g.near`, `g.frame`). `spans` and `speckle` drawing helpers | Node, browser |
| `texture.js`    | `pixelTexture(canvas)`: a crisp, unfiltered three.js `CanvasTexture` | Browser (needs the page's `three` import map) |
| `screen.js`     | `fitToWindow(screenEl, width, height)`: lays `#screen` out at the logical resolution and keeps it scaled to fit the window | Browser |
| `retro.css`     | The shared look: black page, the scaled `#screen`, pixelated canvas, the RPG `.box`, `[hidden]`, the `blink` animation | Browser |
| `test/fake-context.js` | `fakeContext()`: a stand-in 2D context that records `fillRect` calls, for drawing tests | Node |

Rule of thumb: code moves here once a second sketch needs it. Keep the
Node-safe modules free of DOM and three.js imports, so sketches can test them.

## Tests

```sh
cd common
npm test
```
