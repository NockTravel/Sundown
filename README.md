# Sundown

Open-world racing in the browser. Sanctioned events by day, street races and police chases by night.

TypeScript + Three.js + Vite. Cars, cities, textures, engine notes and music are all generated in code, so there are no asset files.

    npm install
    npm run dev      # local server
    npm run build    # writes the self-contained index.html at the repo root

`index.html` at the root is the built game. It runs offline and is what GitHub Pages serves. Don't edit it by hand: change `app/src` and build.

| File | What it holds |
| --- | --- |
| `map.ts` | Terrain, roads, road graph, routes, collision |
| `layout.ts`, `world.ts`, `textures.ts` | Where things stand, and the meshes for them |
| `render.ts` | Sky, time of day, wet-road mirror, bloom, grade |
| `cars/specs.ts` | Cars, engines, swaps, parts, prices, performance sums |
| `cars/body.ts`, `trim.ts`, `paint.ts`, `model.ts` | Body shapes, factory bumpers, lamps and wings, painted skin, wheels and kits |
| `physics.ts`, `ai.ts` | Driving model and the AI driver |
| `events.ts`, `story.ts` | Every race, the Ledger, crew jobs, dialogue |
| `streets.ts` | Junction mouths, tunnels and galleries, road signs, traffic lights, the harbour and cable car |
| `places.ts`, `sites.ts`, `explore.ts` | Dealers, mod shops, the seven lost cars and their restoration, jobs, fuel, jumps, cameras, drift zones, billboards |
| `race.ts`, `actors.ts` | Race rules, death race, missions, traffic, police |
| `game.ts`, `garage.ts`, `ui.ts` | Main loop, garage, interface |

`test/` has headless checks: `map.ts`, `lay.ts`, `routes.ts`, `drive.ts` (bundle with esbuild, run with node) and `p1.py` to `p7.py`, which play the built game in headless Chrome.

Car makes, people and businesses are invented.
