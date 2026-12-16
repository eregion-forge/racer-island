# grocery

*Clean-up on Aisle 3.* A top-down, early-1990s-RPG-style action game set in a
single room: a grocery store. You're the clerk on shift. Customers come and go
pushing carts, and trouble happens at random. Mop up spills, return abandoned
carts and stop shoplifters before it costs you.

This is the page the **Grocery** place on the [lore-map](../lore-map/) links to.

## Setup & usage

No build step and no dependencies to install. three.js is loaded from a CDN
through an import map, so the page needs a network connection and must be
served over HTTP (ES modules don't load from `file://`). Serve the **repo
root**, because the page loads `../common/`:

```sh
cd 3js-sketches
python3 -m http.server 8000   # or, from grocery/: npm start
# open http://localhost:8000/grocery/
```

## How to play

| Key            | Does                                                               |
|----------------|--------------------------------------------------------------------|
| **W A S D**    | Move (arrow keys work too)                                         |
| **E**          | Pick up the cart or bucket in front of you / set down what you push |
| **Space**      | Hold to mop a spill (needs the bucket); tap to stop a thief (needs free hands) |
| **Esc**        | Pause; **R** restarts from the pause or results box                |

The clerk pushes **one thing at a time**, held just in front of them:

- **The mop bucket** starts in the janitor's closet (top left). Push it to a
  spill and hold Space to mop. Set it down with **E** when you need your hands.
  A parked bucket fills its tile, so it blocks half an aisle, just like a cart.
- **Abandoned carts:** walk into one with free hands to grab it (or press E),
  and push it into the yellow **CARTS** corral by the doors.
- **Thieves:** when the security cameras flash red, a red **!** marks the
  thief, who heads straight for the doors. Catch up with free hands and press
  Space.

| Event (random)               | Fix it            | Points | If you don't                                   | Points |
|------------------------------|-------------------|-------:|------------------------------------------------|-------:|
| A customer spills something  | Mop it            |   +10  | Each customer who walks onto it slips          |   −15  |
| A customer abandons their cart in an aisle | Return it to the corral | +10 | A customer whose way is blocked (once per customer per destination) | −10 |
| A customer starts stealing   | Stop them         |   +25  | They get out through the doors                 |   −30  |

A shift lasts five minutes. Then the results box shows what you fixed, what
went wrong, your score and a grade (A–D, or F below zero).

## The store

```
 Deli (north): kitchen and the glass deli case
 Produce (west): wall bins and an island of fruit crates
 Shelves: six numbered aisles, each two tiles wide
 Bakery (east): bread racks, display cases, ovens
 Front (south): four checkouts, the cart corral, the doors
 Janitor's closet: top-left corner, where the bucket lives
```

The layout is the ASCII grid in `store.js`. `test/store.test.js` checks its
rules: one walled room, departments on the right sides, six aisles exactly two
tiles wide, and every shopping spot and checkout reachable from the doors.

## Configuration

All tunable numbers are in **`config.js`**, including:

- `eventsPerMinute`: how often something goes wrong (0 turns events off).
- `eventWeights`: the relative odds of a spill, a cart or a thief. A weight of 0
  turns that kind off.
- `shiftSeconds`, `spawnSeconds`, `maxCustomers`, the speeds, `mopSeconds`,
  `points`, `grades`.
- `detourTolerance`: how many extra tiles of detour a customer accepts before
  counting as blocked (see below).

## Tests

The game logic is pure JavaScript and covered by Node's built-in test runner
(Node 18+, no installs):

```sh
cd grocery
npm test
```

The tests use a seeded random-number generator, so they replay the same
customers and events every run. Rendering (three.js, canvas, DOM) is
smoke-tested against a stand-in 2D context and checked by eye in the browser.

## Files

| File           | Purpose                                                              |
|----------------|----------------------------------------------------------------------|
| `index.html`   | Page, import map, HUD and text boxes (title, pause, results)         |
| `style.css`    | HUD and text-box layout (base styles come from `../common/retro.css`) |
| `main.js`      | Wires it together: three.js scene, keyboard input, the loop          |
| `config.js`    | Every tunable number                                                 |
| `store.js`     | The store as an ASCII tile grid, plus who walks where, zones, shopping and checkout spots |
| `path.js`      | `findPath`: breadth-first search on the tile grid                    |
| `rng.js`       | Seeded random numbers (`mulberry32`, `pick`, `between`)              |
| `game.js`      | `createGame(cfg, seed)` and `step(state, dt, input)`: the simulation |
| `customers.js` | Customer life cycle, route planning, slips, blocked routes, escapes  |
| `events.js`    | Random event timing and the three events                             |
| `player.js`    | The clerk: movement, collision, grabbing, setting down, mopping, confronting |
| `items.js`     | Parked carts and the parked bucket (obstacles)                       |
| `scoring.js`   | Points, stats, score pops, messages, grades                          |
| `hud.js`       | HUD text and the results box                                         |
| `tiles.js`     | Procedural pixel art for every tile, plus the department signs       |
| `sprites.js`   | Procedural pixel art for everything that moves, drawn every frame    |
| `font.js`      | A 3×5 pixel font for signs and score pops                            |
| `test/`        | `node:test` unit tests                                               |

## Design decisions & limitations

- **Simulation and rendering are separate.** `step()` mutates a plain state
  object and knows nothing of three.js or the DOM. `main.js` turns keys into an
  input object and draws the state. All randomness comes from `state.rng`, so a
  seed replays a shift exactly.
- **Two textures.** The store is painted once onto one canvas texture. Everything
  that moves is redrawn every frame onto a second, transparent canvas on top,
  stacked by y so lower things are drawn in front. At 576×432 this is cheap,
  and simpler than one mesh per sprite.
- **Customers move on the tile grid; the clerk doesn't.** Customers step tile
  to tile along breadth-first paths. The clerk moves freely in pixels, with box
  collision against the tiles. Customers walk through each other and through
  the clerk.
- **What counts as blocked.** When a customer plans a route, they compare it
  with the route they'd take if nothing were parked. If parked carts or the
  bucket make it more than `detourTolerance` tiles longer, or there's no route
  at all, that's a blocked-aisle penalty, once per customer per destination. One
  cart in a two-wide aisle only costs a side-step, so it doesn't count. Two
  carts across the aisle (or a cart and the bucket) force a trip around the
  shelves, so they do. A customer with no route waits `giveUpSeconds`, then
  moves on to their next destination.
- **Customers don't avoid spills.** That's the point. Each customer slips at
  most once on each spill, and the spiller never slips on their own spill.
- **Thieves are flagged at once.** When the camera spots one, they have a head
  start and you have to chase them.
- **No sound**, and it's keyboard only.
- It needs a network connection for three.js (jsDelivr) and the font (Google
  Fonts). Without the font, it falls back to the browser's monospace.
