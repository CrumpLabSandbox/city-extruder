# city-extruder

An endless, procedurally drawn city, seen from above in the manner of a manga establishing shot. Every building is its own little animation that extrudes out of the ground and sinks back at its own pace, and a share of them turn into something else along the way. Meant to be left running as a screensaver.

Two worlds, each in two palettes, picked from the **Style** menu:

- **Tokyo · ink** and **Tokyo · night**: the original manga-ink city, and the same city as pale linework on midnight blue
- **New York · deco** and **New York · night**: a separate New York city drawn as a jazz-age poster with spray paint on the walls, and the same at night in gold on midnight with lit windows and searchlights

Live: https://crumplabsandbox.github.io/city-extruder/

## Controls

Tap the picture (or move the mouse) to bring up a button bar. It hides itself after a few seconds; tap again to dismiss it sooner.

- Pause (`space`)
- Slower / Faster (`[` / `]`)
- New city (`N`)
- Variety: more / less (`V`)
- Style (`S` steps to the next one): opens the preset menu. Switching keeps the seed, and the choice is remembered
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

New York rolls its own version, written in the frame's bottom cartouche: an era it leans towards (Old New York, Gilded Age, Jazz Age, Mid-century or Skyline now), a theme (park-lovers', tall-tale, world's-fair or block-party), how many avenues carry an elevated line, block proportions, how high-rise it is, and how many lots live through history (below).

## New York

A Manhattan grid: long blocks between wide avenues, narrow one-way cross streets with zebra crossings, yellow cabs and buses, Con Ed steam stacks, and on some avenues an elevated line on an open steel trestle whose cars are covered in spray paint.

**Lots live through history.** Most lots carry two to four buildings in date order. Each time a building sinks back into the ground it comes back as the next one, so a Dutch stepped-gable house becomes a brownstone row, then a tenement, then a deco tower, then a glass box, and round again. Each lot keeps its own time, so the city is always a mix of eras. In wave cities whole districts turn over together.

24 building types, roughly in date order: New Amsterdam stepped gables (1650s), Federal rowhouses with dormers, Gothic Revival churches, brownstone rows with stoops, cast-iron lofts with arched windows, walk-up tenements with fire escapes and rooftop water tanks, the Flatiron wedge, Broadway theatres with chasing marquee bulbs and blade signs, brick warehouses with faded painted ads, the neo-Gothic tower with a copper pyramid, 1916-zoning "wedding cake" setbacks with gold bands, deco mid-rises, sunburst-crowned towers with steel eagles, the mooring-mast skyscraper, Rockefeller-style slabs with radiant crests, a railcar diner, International Style glass (a bronze tower on a plaza, or a slab over a floating podium), the spiral museum, the corner bodega, faceted 2010s obelisks, pencil supertalls, and the honeycomb stair. Specials fill whole blocks: parks with rowboat ponds and carousels, world's-fair grounds with the globe or the needle and sphere, Coney Island (wheel, parachute tower, wooden coaster, boardwalk), Liberty on her star fort, ballparks, and plazas with a big transformation in the middle.

26 transformations in four families:

- park: the Big Apple (with a worm in a bowler hat), an elm dropping autumn leaves, the Fifth Avenue hawk and her nest, ivy climbing the walls
- legend: a sewer alligator out of a manhole, a giant pigeon, pizza rat, Liberty raising her torch, steel eagles, a painted train snaking into the sky, the steam-stack ghost
- fair: the globe with orbiting satellites, the needle and sphere, an airship docking at a mooring mast, a deco rocket, searchlights, a 1939-style automaton
- street: a spray-paint piece painted in across a wall, a boombox, a b-boy spinning on cardboard, a sax blowing notes, a parade balloon with its handlers, ticker tape, Fourth of July fireworks, a stack of honking cabs, an open hydrant

Overhead: pigeons, a biplane towing a banner, and an airship. The panel sits in a deco frame with a sunburst and stepped corners. Type is Bungee, Limelight, Poiret One and Permanent Marker from Google Fonts. Graffiti tags are made-up syllables, not anyone's real name.

## Invisible Hands

The **Hands** button joins an [Invisible Hands](https://github.com/samuelling/InvisibleHands) room (Sam Ling's protocol, `js/vendor/invisible-hands.js`, copied unchanged from MEGA·CV), so other apps, MEGA·CV's Hands module for one, can play the city. Opening the page with `?room=<code>` joins that room, and the room carries over when you press New city. While linked, the page holds a WebSocket to Sam's relay, `invisible-hands.samuelling.workers.dev`. Nothing connects until you start or join a room.

Controls it exposes (all 0 to 1):

- `speed` time speed, `drift` camera drift speed, `heading` camera heading, `zoom`
- `height` scales every building's height, `pulse` (trigger) makes the whole city dip and spring back
- `wild` scales how far transformations unfold, `bloom` forces every transforming building to rise and transform at once
- `ink` line weight
- `pause` (toggle), `new` (trigger) a new city

- `style` (trigger) steps to the next style preset

It publishes `skyline` (mean building height in view), `wildness` (how unfolded the transformations in view are) and `wave` (a slow sine).

Embedding: `window.cityExtruder` exposes `canvas`, `controls`, `set(id, value)`, `get(id)`, `measure()`, `pause()`, `newCity()`, `styles`, `style` and `setStyle(id)`. A page on the same origin, such as MEGA·CV on `crumplabsandbox.github.io`, can iframe `?ui=0` and read that canvas each frame as a texture. Any page can drive it with `frame.contentWindow.postMessage({ cityExtruder: { set: { height: 0.4 } } }, '*')`.

## What's in Tokyo

About 40 building types. The first set: setback towers, gabled houses, sawtooth factories, round towers, gas holders, pagodas, clock towers, chimney works, construction sites, radio masts, water towers, stadiums, shrines, parks. The second set draws on Showa-era Tokyo and Expo '70: bathhouses with tall chimneys, danchi apartment slabs with washing lines, department stores with rooftop Ferris wheels and ad balloons, fire watchtowers, signboard buildings, capsule towers, vaulted arcades, castle keeps, lighthouses, big tops, grain silos, cooling towers, spiral ramp towers, buildings on stilts, twin towers with skybridges, ziggurats, accordion and chest-of-drawers towers, spheres on stems, space-frame roofs, sandlot ball fields.

48 transformations in four families:

- plants: tree, flower, bamboo, shroom, fern, vine, cactus, lotus, dandelion, kelp, flytrap
- spirits: ghost, sprites, eye, cat, walker, octo, dragon, wisps, koi, kasa, neck, daruma, cranes, momen, jelly, butterfly, mouth, heron
- space: rocket, ufo, planet, dish, atom, hole, robot, constellation, station, astronaut, aurora, orrery
- festival and machines: lanterns, zeppelin, tesla, gears, hanabi, koinobori, bubbles

## Stats

[stats.html](https://crumplabsandbox.github.io/city-extruder/stats.html) shows visits (today, 7 days, 30 days, all time, and a 14-day chart), which style was on screen, and how often a few things happen (new city, style switch, variety, speed, pause, fullscreen, Invisible Hands room joined).

- Counting goes through [GoatCounter](https://www.goatcounter.com), a cookie-free counter, at `city-extruder.goatcounter.com`. The site code is `GOAT` at the top of `js/visits.js`; empty turns counting off. The stats page reads GoatCounter's public per-path counters, so "Allow adding visitor counts on your website" must be switched on in the GoatCounter site settings. No key is used.
- GoatCounter's `count.js` is not loaded. Each count is one small request carrying a fixed page or event name, a fixed title, the referring site's host name and the screen width. The query string (which can hold a room code) is never sent. GoatCounter sees the visitor's IP address, as any site does.
- New city and Style reload the page, so a visit is one browser tab session, and each style and action is counted at most once a visit.
- Nothing is counted on localhost, inside a frame, or for browsers that send Do Not Track or Global Privacy Control.
- `stats.html?demo` shows the page with sample numbers.

## URL parameters

- `?style=nyc` picks a preset: `tokyo`, `tokyo-night`, `nyc`, `nyc-night`
- `?seed=123` fixes the city
- `?vary=0` turns variety off
- `?speed=2` time multiplier
- `?zoom=2` moves the camera closer (0.5 to 4)
- `?wild=0.3` share of buildings that transform
- `?only=dragon` force one transformation (any name from the lists above; New York names: apple, elm, hawk, ivy, gator, pigeon, rat, liberty, eagles, train, steam, globe, trylon, airship, deco_rocket, searchlight, automaton, graffiti, boombox, bboy, sax, balloon, ticker, fourth, cabs, hydrant)
- `?kind=capsule` force one building type wherever it fits: sento, danchi, depato, yagura, capsule, arcade, ferris, silos, kanban, castle, lighthouse, circus, spiral, stilts, twin, zig, cooling, field, slabs, drawers, geodome, spaceframe; in New York ny_dutch, ny_federal, ny_brown, ny_tenement, ny_castiron, ny_warehouse, ny_church, ny_flatiron, ny_woolworth, ny_wedding, ny_crown, ny_empire, ny_slab, ny_glass, ny_gugg, ny_taper, ny_pencil, ny_vessel, ny_theater, ny_bodega, ny_diner, ny_deco, ny_office (lot histories are switched off while a kind is forced)
- `?ui=0` hides the button bar
- `?room=<code>` joins an Invisible Hands room

## How it works

Plain Canvas 2D and ES modules, no build step.

- `js/styles.js` the style presets: which world, and its palette
- `js/visits.js`, `js/stats.js`, `stats.html` visit counting through GoatCounter, and the stats page that reads it back
- `js/render.js` projection (a shifted-lens aerial view, so verticals stay vertical and distance shrinks things) and the pen primitives: boxes, extruded polygons, roofs, cylinders, hatching, windows, painting on walls
- `js/buildings.js`, `js/buildings2.js` the building kit and each piece's life cycle
- `js/wild.js`, `js/wild2.js` the transformations
- `js/character.js` the per-city character
- `js/city.js` the street grid, blocks and lots. The grid lines and each block's lot subdivision double as an exact back-to-front drawing order
- `js/sky.js` things that cross the whole panel (birds, a whale)
- `js/nyc-world.js` New York's grid, character, lot histories, special blocks, streets, the elevated line (painted between columns of blocks so it sorts correctly), sky and frame. A world plugs in through hooks on `R.Wd`; Tokyo uses the defaults
- `js/nyc-buildings.js`, `js/nyc-wild.js`, `js/nyc-kit.js` New York's buildings, transformations, and shared lettering, spray paint and water tanks
- `js/main.js` camera drift, paper texture, the Style menu, main loop

Local preview: `python3 .claude/serve.py 8418` then open http://localhost:8418
