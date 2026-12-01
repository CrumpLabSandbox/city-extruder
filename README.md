# city-extruder

An endless, procedurally drawn ink city, seen from above in the manner of a manga establishing shot. Every building is its own little animation that extrudes out of the ground and sinks back at its own pace, and a share of them turn into plants, spirits or space hardware along the way. Meant to be left running as a screensaver.

Live: https://crumplabsandbox.github.io/city-extruder/

## Controls

- `F` or double-click: fullscreen
- `space`: pause
- `[` / `]`: slower / faster
- `N`: a new city

## URL parameters

- `?seed=123` fixes the city
- `?speed=2` time multiplier
- `?wild=0.3` share of buildings that transform (default 0.085)
- `?only=dragon` force one transformation: tree, flower, bamboo, shroom, fern, ghost, sprites, eye, cat, walker, octo, dragon, wisps, koi, rocket, ufo, planet, dish, atom, hole

## How it works

Plain Canvas 2D and ES modules, no build step.

- `js/render.js` projection (a shifted-lens aerial view, so verticals stay vertical and distance shrinks things) and the pen primitives: boxes, roofs, cylinders, hatching, windows
- `js/buildings.js` the building kit and each piece's life cycle
- `js/wild.js` the transformations
- `js/city.js` the street grid, blocks and lots. The grid lines and each block's lot subdivision double as an exact back-to-front drawing order
- `js/sky.js` things that cross the whole panel (birds, a whale)
- `js/main.js` camera drift, paper texture, main loop

Local preview: `python3 .claude/serve.py 8418` then open http://localhost:8418
