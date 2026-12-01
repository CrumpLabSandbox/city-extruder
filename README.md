# city-extruder

An endless, procedurally drawn ink city, seen from above in the manner of a manga establishing shot. Every building is its own little animation that extrudes out of the ground and sinks back at its own pace, and a share of them turn into plants, spirits or space hardware along the way. Meant to be left running as a screensaver.

Live: https://crumplabsandbox.github.io/city-extruder/

## Controls

Tap the picture (or move the mouse) to bring up a button bar. It hides itself after a few seconds; tap again to dismiss it sooner.

- Pause (`space`)
- Slower / Faster (`[` / `]`)
- New city (`N`)
- Variety: more / less (`V`)
- Fullscreen (`F`, or double-click)

## Variety

With **Variety: more** (the default) every city rolls its own character, pencilled in the bottom-left margin, for example "No. 58 — garden city, low-rise, rolling". The character sets:

- a theme that favours one family of transformations: garden, haunted, space-age or festival (or mixed)
- how often buildings transform (4% to 20%)
- block size, the mix of alleys, avenues and railways, and how high-rise it is
- three favoured building types, so one city is full of bathhouse chimneys and another of capsule towers
- how many parks, plazas, stadiums and shrines
- camera height, heading and drift speed, and the wash colour
- in about 40% of cities, a wave: buildings rise and fall in a rolling front, a ripple from a centre, or a chequerboard, instead of each keeping its own time

**Variety: less** gives the same baseline city character for every seed.

## What's in it

About 40 building types. The first set: setback towers, gabled houses, sawtooth factories, round towers, gas holders, pagodas, clock towers, chimney works, construction sites, radio masts, water towers, stadiums, shrines, parks. The second set draws on Showa-era Tokyo and Expo '70: bathhouses with tall chimneys, danchi apartment slabs with washing lines, department stores with rooftop Ferris wheels and ad balloons, fire watchtowers, signboard buildings, capsule towers, vaulted arcades, castle keeps, lighthouses, big tops, grain silos, cooling towers, spiral ramp towers, buildings on stilts, twin towers with skybridges, ziggurats, accordion and chest-of-drawers towers, spheres on stems, space-frame roofs, sandlot ball fields.

48 transformations in four families:

- plants: tree, flower, bamboo, shroom, fern, vine, cactus, lotus, dandelion, kelp, flytrap
- spirits: ghost, sprites, eye, cat, walker, octo, dragon, wisps, koi, kasa, neck, daruma, cranes, momen, jelly, butterfly, mouth, heron
- space: rocket, ufo, planet, dish, atom, hole, robot, constellation, station, astronaut, aurora, orrery
- festival and machines: lanterns, zeppelin, tesla, gears, hanabi, koinobori, bubbles

## URL parameters

- `?seed=123` fixes the city
- `?vary=0` turns variety off
- `?speed=2` time multiplier
- `?zoom=2` moves the camera closer (0.5 to 4)
- `?wild=0.3` share of buildings that transform
- `?only=dragon` force one transformation (any name from the list above)
- `?kind=capsule` force one building type wherever it fits: sento, danchi, depato, yagura, capsule, arcade, ferris, silos, kanban, castle, lighthouse, circus, spiral, stilts, twin, zig, cooling, field, slabs, drawers, geodome, spaceframe
- `?ui=0` hides the button bar

## How it works

Plain Canvas 2D and ES modules, no build step.

- `js/render.js` projection (a shifted-lens aerial view, so verticals stay vertical and distance shrinks things) and the pen primitives: boxes, roofs, cylinders, hatching, windows
- `js/buildings.js`, `js/buildings2.js` the building kit and each piece's life cycle
- `js/wild.js`, `js/wild2.js` the transformations
- `js/character.js` the per-city character
- `js/city.js` the street grid, blocks and lots. The grid lines and each block's lot subdivision double as an exact back-to-front drawing order
- `js/sky.js` things that cross the whole panel (birds, a whale)
- `js/main.js` camera drift, paper texture, main loop

Local preview: `python3 .claude/serve.py 8418` then open http://localhost:8418
