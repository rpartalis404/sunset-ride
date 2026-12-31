# Sunset Ride

![Sutro Tower at sunset, the city below it, the Pacific behind](docs/start.jpg)

**Play it at [sunsetride.online](https://sunsetride.online).** Free, on a computer, a tablet or a phone, nothing to install. At its best in Chrome or Edge on a computer with a keyboard.

Skate from Sutro Tower down to the ocean, surf Ocean Beach, ride the mountain bike up through Golden Gate Park, past the museums and the Conservatory of Flowers, into a concert at Kezar Stadium. The real San Francisco, always at sunset or in the fog. No clock, no way to lose. Take your hands off and it rides by itself.

| | | |
|---|---|---|
| ![Down Kirkham Street](docs/kirkham.jpg) | ![Judah Street](docs/judah.jpg) | ![The wave breaks](docs/wave.jpg) |
| ![The long woods of Golden Gate Park](docs/woods.jpg) | ![The museum plaza](docs/plaza.jpg) | ![The concert at Kezar](docs/concert.jpg) |

## Play

Pick skate, surf or bike, the rider and the sky, then press Space. Press Space again while the camera is still flying and you are there at once.

| Key | What it does |
|---|---|
| ← → or A D | lean and turn |
| ↑ or W | push off, pedal or paddle: faster |
| Space or ↓ | hold to sink, let go to jump. Longer hold, higher jump |
| Z X C V (or J K L I) | tricks in the air, other ones with an arrow held. Hold one as you land on an edge: that slide |
| S | slower. Behind the cargo bike: lets go of the strap |
| Mouse | hold the button and drag to look around, on every ride and on the log. A short click pauses. While it moves, a small button in the lower right corner turns all sound off and on |
| Enter | take a picture (hold it for slow motion) |
| F | sunset or fog |
| T, M, Esc | list of tricks, music on or off, pause (also: go to a landmark, high scores, postcards, settings) |

A Bluetooth controller works too: stick, A to jump, X B Y and the right shoulder for tricks.

**On a phone or tablet:**

| Finger | What it does |
|---|---|
| Left thumb | slide left or right to lean, up for faster, down for slower |
| Right thumb | hold to sink, let go to jump. Longer hold, higher jump. On the wave: up and over the lip |
| Swipe with the right thumb | a trick. The direction says which kind, how long the thumb was down before says how big. One swipe, one trick. Keep the thumb down after it to hold a grab or to slide along the lip of the wave |
| The ring under it | grows brighter: a bigger trick. Lights up: let go or swipe now and you land on a rail, a wall, a log |
| Drag in the sky | look around |
| The two round buttons | take a picture (hold it for slow motion), pause |

One thumb is enough: slide to lean, tap to jump. Sideways one sees more. With *Add to Home Screen* it opens like an app, without the browser's bars.

**Things to slide on:** curbs, handrails, garden walls, benches, planters, logs, fountain rims, the wave's lip, and the roofs of parked cars (hold Space for a second, steer toward the row, let go).

**Tricks take their time.** Each one runs at its own pace and counts when it is done. A big one needs a big jump: hold Space longer, or press only its button, and he winds up for it by himself. How many fit into one jump depends on how high it is and on what goes well together. A flip flows into a grab, a grab into one with the other hand; out of a grab into a flip takes a moment. On the bike: first hands off, then feet off, and one style into the next (tabletop, turndown, look back). Hammering all buttons brings one trick a jump.

**Points:** the harder a trick is and the longer it takes, the more it brings; so does a higher jump, and a grab that is held on. A combo lives in the air and on an edge: two different tricks in one jump count double, a trick onto a rail and another one off it three times. Edges are rails, walls, benches, logs, car roofs, the lip of a wave; the hollow wave carries a combo, too. Plain ground or plain water ends it, and the points are yours. The same trick again is worth less until ten others have passed. The number can be switched off in the settings. The best five of each ride are kept in this browser; at sunsetride.online a finished ride can also go on the list for everyone, with whatever name you type.

**Three settings to try first.** The key left of 1 opens sliders: *Higher jumps*, *Faster*, *Camera further back*. They are remembered.

## Two versions

The game looks for itself what a device can carry. In Chrome and Edge on a newer computer it is the **full** version: all three rides at once, and one evening flows into the next. Phones, tablets, older computers, Safari and Firefox get the **light** version: one ride at a time, fewer people, leaves and blades of grass, a simpler light. It looks like the same evening, loads much less, and draws with WebGL 2 where there is no WebGPU. The picture gets sharper or softer by itself so that it stays smooth.

If the graphics of a device give up while it loads, the page starts again by itself with the next simpler version. The switch is in the settings: *Picture, Full or Light*. [sunsetride.online/check](https://sunsetride.online/check.html) shows what a device can do; it sends nothing anywhere.

## On your own computer

With [Node](https://nodejs.org) 24 or newer:

```bash
npm ci
npm run build
```

Then double-click `Play.command` on a Mac: the game opens in Chrome, and a small Terminal window stays open while you play. Close that window to stop. On any other computer `npm run preview` does the same. `npm run dev` is for working on the code. On your own computer nothing is sent anywhere: settings, postcards and high scores stay in your browser.

**What the public page tells its server** (`src/shared/online.js`): it counts visits and the name of the site somebody came from (Cloudflare Web Analytics, which does not collect visitors' personal data) and rides: which ride, rider and sky, how far, how long, how many points, what kind of device, how the start went. No names, no addresses, nothing that recognizes a person the next time. *Share rides and scores* in the settings turns the counting of rides off. Whoever finishes a ride can put a name on the shared list of high scores; it shows what they type and nothing else, and they can take it off again. The server is small, has a database of its own and lies in the same repository (`server/`).

## How it is made

Plain JavaScript and three.js on WebGPU. No game engine, no bought models: every house, tree, wave and person is built by code while the page opens.

| Folder | What is in it |
|---|---|
| `src/rules` | the three rides as plain numbers, without a picture. Simulated riders ride them in the checks |
| `src/street` `judah` `world` | the hill, 612 houses along the way down, the shops of Judah Street, the city around them |
| `src/shore` `sea` | beach, dunes and the wave |
| `src/park` `east` | Golden Gate Park up to the lake, and from there to the plaza and Kezar |
| `src/rider` `folk` `bus` `week` | the two riders and their moves, people, dogs, birds, the bus, small surprises |
| `src/sound` `game` `shared` | sound and band, menus, camera and points, light and fog |
| `server` | counts rides and keeps the shared high scores (a Cloudflare Worker). The game runs without it, too |
| `public/bake` | the real map, packed into 3.3 MB. `tools/bake-*.mjs` made it from open records |
| `reference` | the design notes: how it should feel, the map, the week, what trips you up in WebGPU. And the band |

## True and invented

True: streets, slopes, every house's place, size and age; along the whole ride from the tower to La Playa also its colors, roof, stories and stairs, noted by eye from public map views and photos (most of them from April 2024); street names, STOP signs and signals, the long stairs, the N Judah's tracks, the shops of Judah Street and a few schools and gardens with their real names (looked up in December 2026); the park's paths, lakes, windmills, woods and museums, the gate of Kezar Stadium, Sutro Tower, the coast, the moon of that week. Invented: where exactly a window sits, doors and garages that stand behind trees, the murals, the people, the band and its evening at Kezar. In the real park Strawberry Hill is for walking, and bikes are allowed only on part of this trail.

The shops have nothing to do with this game. Their names stand here because they stand there, in letters of our own.

## Credits and licenses

- **Code and pictures:** MIT, see `LICENSE`. Drawing: three.js (MIT). The filter for names on the list: obscenity (MIT).
- **Maps** (`public/bake`, `reference/route.json`, `reference/osm-copy.json.gz`, `data`): © OpenStreetMap contributors, Open Database License (openstreetmap.org/copyright); whoever passes them on keeps that license. With open records of the City and County of San Francisco (DataSF), the U.S. Geological Survey (3DEP and NAIP) and Terrain Tiles on AWS (Mapzen, Tilezen).
- **Street letters:** Overpass, SIL Open Font License (`public/fonts/OFL.txt`).
- **Music:** seven original tunes made for this game, played on recordings of real instruments that their makers gave to everyone (CC0). Thanks in `reference/band/CREDITS.txt`.

## Measured

On a MacBook with an M1 and 16 GB, December 26, 2026, in Chrome. `npm run check` runs the checks again and writes its numbers into `checks.json`.

| What | Result |
|---|---|
| Pictures a second | 60, all the way: all three rides, in sun and in fog, on an ordinary display (1440 x 813 points) and on the MacBook's Retina display (1440 x 783, drawn 1.25 times as fine). 113 minutes, 405,169 pictures: 99 of 100 came within 18.7 ms, the slowest took 51, none was late twice at one place |
| First visit | the menu after 0.3 seconds, everything else loads behind it. Full version: ready after 10 to 15 seconds, on later visits after about 10. Light version: 4 to 5 in Chrome, 6 to 8 in Safari's engine, 14 in a Chrome whose script was slowed down four times to imitate a MacBook of 2015. About 10 MB, the music comes piece by piece |
| Light version | 75 drawing programs instead of 605; 0.35 to 0.55 million triangles instead of up to 2.6; 60 pictures a second in Safari's engine on this Mac, about 50 in the slowed-down Chrome |
| Room on a phone | the light version needs 570 to 720 MB while riding in Safari's engine on this Mac, a third less than at first |
| Built while you ride | nothing: all 605 drawing programs are ready behind the opening |
| Answer to a key | the body moves 1 or 2 pictures later |
| Rules of the rides (December 31) | skate 35 of 35, bike 43, 18 and 16, surf 35, thumbs 66, points 29 |
| True to the city | 16 of 16: addresses, signs, street names, sun and moon |
| Small surprises | all of them answer, on five evenings, in sun and fog |
| People | nobody stands in a wall, a car or somebody else |
| Sound | 151 of 151 |
| Riders' bodies | 51 of 62 lines on the board, 57 of 60 on the bike, 53 of 60 on the wave (the girl 51, 58, 53): the rest are very quick snaps over a strict limit, one picture long |

## Cut, and still weak

**Cut:** the neighbor who surfs the same wave, the last green edge of the sun, the silver moon path and the lanterns on Friday's dune, surfing south past Judah, small detours in the park.

**Moved a little, so that you see it from the ride:** the fountains of the museum plaza stand 30 feet beside their axis, the arch of Kezar 26 feet north of its place, the carousel 80 feet farther west. Trees beyond the lake stand where they really stand, but their kinds are mixed by groves, and the flower beds are ours.

**Still weak**
- **Loading:** the full version needs about ten seconds on every visit before the city lives; the plan was three from the second visit on. The menu is there at once, and one can choose in the meantime.
- **Houses:** where a window sits exactly is a guess. On Christopher and Crestmont Drive trees hid most fronts, so doors and garages there are guesses too. Paint newer than April 2024 is missing. On Judah the coffee truck at 45th and three sidewalk terraces are missing, corner doors are straight instead of cut across the corner, and Outerlands and Celia's stand about three feet too high.
- **Riders:** in the deepest right turn the skater's shins lie flat; in a hard sprint the biker's elbow stands a little high; the surfer's knee dips into the wave for a blink; in very quick snaps knee or head jump for one picture. Fingers do not move.
- **Slides:** over a small car a quarter of a second, on a bench hardly longer. On windshield and hood the board hardly tilts.
- **Park:** in deep shade one sees the crests of the trail late. Leaves right in front of the camera are large and simple. One cannot look through the panes of the Conservatory. The people beyond the lake are the same every evening, and the far rows of the concert move in small steps.
- **Sound:** on Hippie Hill the drum circle and the far concert overlap for about ten seconds in two tempos. The guitarist by the bandshell plays without a sound.
- **Sharpness:** on a doubled (Retina) screen an M1 draws 1.1 to 1.25 times the window's pixels, not 1.5, because smooth comes first. Coming ashore in the fog, single pictures still take twice as long there.
- **Light version:** leaves close to the camera are few and large, driving cars have plain wheels, the park on Friday has no lanterns. The next ride opens the page anew, so the music begins again with the first touch. No bus ride back to the tower. Echoes are shorter and small sounds repeat sooner, because phones have little room.
- **iPhone:** its side switch silences the game, too. Before iOS 18.4 the band cannot be heard at all.
- **Tried only on one Mac:** in Chrome, in Safari's engine and in an iPhone simulator. On a real iPhone 14 the light version works (December 26). The MacBook of 2015 it was also made for has not been tried again yet, and nobody has tried Windows, Edge, Firefox or a real controller.
