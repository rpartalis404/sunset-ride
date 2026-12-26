# Engine: what was tested on this Mac, and what will trip you

three.js 0.188.0 came out on December 21, 2026. Much of what you remember has been renamed or removed. The pages here run on it: copy their setup. `street.html` and `ride.html` each hold one very long line of packed map data: skip it when you read them. Parts marked COPY are made to be lifted whole.

## Versions that install together

`three@0.188.0 @types/three@0.188.0 vite@8.4.6 typescript@7.1.2 playwright@1.66.1`. Do not add `postprocessing`, `n8ao` or `@takram/*`: they conflict with 0.188. No physics engine. The pages load three.js from a public server; the game must bundle it, so it works offline. Type checking of shader code is the one thing not tried here: if the types get in the way, keep shader files in plain JavaScript, as these pages are, and type the rules and the data.

## Six agreements

Write these into one file before any work is split.

1. **One ground.** `ground(x, z)` gives height, slope and surface. The road you see, the houses, the wheels and the tests all ask it.
2. **One wave.** One function shapes the wave for both the eye and the board, the break is drawn where the riding rules put the curl, and the roof of the barrel ends where `roofAt` in `feel.mjs` ends it. The shader has its own copy, and a test proves the two agree to a centimeter.
3. **One verb.** Sinking and rising is one piece of code; skate, bike and surf are three settings files for it.
4. **One body.** A move is a few targets and the joints follow. Feet and hands are stored on the board or bike.
5. **One course list.** Every line, curb, rail, roller and moment is a row of data. The world draws it, the rider uses it, the band and the test riders read it.
6. **One test door.** `window.__game` sets the seed, the evening and the fog, steps time, presses keys, jumps to any place (the sun jumps with it) and reports the state. Game time comes only from here. With a seed set, the game ignores anything saved, so every test repeats exactly. Test riders step time by hand; Smoothness and Sound are measured in a run at real speed.

## The picture, as tested

Import from `three/webgpu`, `three/tsl` and `three/addons/tsl/display/`. This ran without errors, 60 frames a second, on a stand-in for the whole city: 58,167 buildings, 33,172 trees, 1.7 million triangles, 260 draws, about 8 ms of GPU time at 1920 x 1200.

```js
const renderer = new THREE.WebGPURenderer({antialias: false, powerPreference: 'high-performance'});
renderer.toneMapping = THREE.NeutralToneMapping;                   // exposure 1, everywhere
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; await renderer.init();
const rp = new THREE.RenderPipeline(renderer);
const pre = pass(scene, camera, {type: THREE.UnsignedByteType}); pre.transparent = false;
pre.setMRT(mrt({output: packNormalToRGB(normalView)}));
const nrm = sample(uv => unpackRGBToNormal(pre.getTextureNode().sample(uv)));
const ao = ssao(pre.getTextureNode('depth'), nrm, camera); ao.resolutionScale = 0.5; ao.radius.value = 2.5; ao.intensity.value = 3;
const sp = pass(scene, camera, {samples: 4}); sp.contextNode = builtinAOContext(ao.getTextureNode().sample(screenUV).r);
const lit = vec4(min(sp.rgb, vec3(7)), 1);                         // or one car roof facing the sun floods the screen
const glow = bloom(lit, 0.28, 0.65, 1.0); glow.setResolutionScale(0.25);
rp.outputNode = lit.add(glow);   // every frame: rp.render()
```

**One tone mapping.** Every page uses Neutral at exposure 1, so their colors can live in one world. Under ACES the same sky came out duller.

## One evening

Everything that changes with the time of day hangs on one number: the height of the sun's top edge above the sea, in degrees. 8 is the start of a ride, about 1 when you reach the log, 0 the moment it is gone, −3 dusk. `setEvening` in section 2 of `street.html` takes it and moves the disc along its true path, the lamp, the sky, haze, clouds, fill light and glitter; windows come on one by one, and street lamps lay pools of light on the road, which is what makes dusk rideable. `EVENING` is the table behind it: five moments, blended. In the game call `evening(at)` from section 13: it runs `setEvening` and bakes the soft light again when that is due. One function for everything, sea included. What moves the number is the distance ridden (at sea, the waves ridden), smoothed so that the sun never visibly jumps; from the log on, it is time.

- The disc is drawn at 1.25° radius, nearly five times its real size.
- **Two suns.** With the light coming straight down Kirkham every house front goes flat. The disc sits where it belongs; the lamp stands 5° further north and a little higher, and never below 1.6°, so gold rakes one row of fronts.
- A sun that sinks all the time costs nothing you can measure. The soft light from the sky is baked into one small map: bake it again, into the same map, each time the sun has moved half a degree. 22 of those in 4 seconds dropped no frame.
- A blue sky light plus raw sky reflections turns every shaded wall lavender. Take most of the color out of the reflected sky, as `street.html` does, and let the paint show.

## Two skies, one set of materials

Every material always contains both the sunset haze and the height fog. **A sky is a row of numbers,** and F slides from one row to the other. Never swap a material, `scene.fog`, the number of lamps, the shadow type or a drawing setup: each of these builds new programs and stops the page for about a third of a second.

`street.html` holds all of it: `setFog(f)`, 0 to 1, beside `setEvening(at)`. Any hour, any fog. Copy section 2b (FOG), `placeFog`, section 8b (HALOS), `scene.fogNode`, the sky dome and `setFog`.

**The fog is a layer with a height.** Its thickness is made of straight ramps: thin at the street, a dense deck that begins between 34 and 60 m above the sea and ends between 168 and 206 m, nothing above. From 1,150 m west of 33rd Avenue the deck lifts and the air under it clears. The area under a ramp is known, so the fog along any line of sight is its length times the average of each ramp between its two ends. Nothing marches, and the same lines are true from above, from inside and from below.

- **One function for everything.** `fogSee(direction, distance)` gives the color of the fog and how much it hides. Houses, street, sky and sea all ask it, so nothing has an edge. The sky dome is simply a thing very far away: 20 km inland, toward the sea only as far as the deck reaches. Beyond that the evening burns on. That is the strip of fire under the lid, for free. It is about 3° high, so let the last blocks happen with the sun between 4 and 1°.
- **What makes it fog and not a gray filter:** the first 15 m stay almost clear (`L * L / (L + 14)`) and near paint gets a little richer. Cool overhead, warm in the west, a pale coin for the sun. Wisps only ever add light: dark patches look like smoke. Lamps and windows come on early, each in a halo, and lay a streak on the damp road.
- **How far you see,** eye 1.8 m above the street, looking to the sea: 157 m at 30th Avenue, 195 at 38th, 405 at 43rd, kilometers from 46th.
- **It nearly pays for itself.** No sun, no shadow map. What lies behind nine units of fog (`fogDepth`) is not drawn. At 2160 x 1184 the foggy blocks cost at most 0.7 ms more than the clear evening, the last blocks before the sea about 2 ms more, 10.5 in all.
- **Knobs,** all in `FOG`: `low` the haze at street level, `dense` the deck, `base` and `top` its height, `opens` and `lift` where it clears, `edge` how far out to sea it reaches, `wind`. `map.md` says how high it should lie on each ride.
- **The view from above** was tried with the same code: 1 to 2 ms. The tower on its wooded island, over a sea of cloud that takes its colors from the evening, works. The trees of that test were far too heavy, so the tower start needs the tree levels below. Riding down the long stairs into it needs no trick: full sun at 215 m, a tenth of it at 181 m, none at 152 m.

Traps found on the way:

- Test "off" by going into the fog and coming back. Twice the page was fine until it had been foggy once.
- `sun.shadow.autoUpdate = false` stops the shadow map without a rebuild. Changing `castShadow` rebuilds every shader.
- Materials with `fog: false` never see `scene.fogNode`. Dome and sea must ask `fogSee` themselves.
- Skip all fog work where the line of sight holds none: from the tower this saved 3 ms. Inside such a branch read textures with a chosen level, `texture(map, uv).level(l)`.
- Halos were the dearest part. Work out their brightness per corner and fold faint ones to nothing.
- Smooth fog shows steps on an 8 bit screen. Add half a step of grain at the very end, in fog only.

## Three places, one world

The far city, hills, sea, tower and sky are always there: they are the title, the flight between places and the background of every ride. A place adds near detail in a narrow, rich band along its line. The beach, the wave and the log belong to all three.

- **Prepare, then ride.** A place is built completely in a worker, uploaded and drawn once before the first push, behind the flight that takes you there. While riding, nothing is loaded, built, created or thrown away: things are only shown, hidden or moved. Only the band fetches its next piece, which costs the page nothing (see The band). Measured: the furnished 1.8 km of `street.html` weigh 761,000 triangles and 72 MB (without the parked cars) and build in under half a second, so this fits.
- **Pack corners in 20 bytes, not 40:** position as three floats, normal as four signed bytes, color and material number as four bytes. Keep under 700 MB on the GPU and 400 MB in JavaScript.
- **Keep what is loaded.** Nothing is disposed of between places. Tiles of 256 m are only for hiding what the camera cannot see.
- **Bake** with `npm run bake`: outlines, heights and positions, not meshes. At most 5 MB before the title, 12 MB in all (the music comes on top, piece by piece), as zipped `.bin` files unpacked with `DecompressionStream`. (Measured: all house outlines 1.6 MB, the whole map's ground at 4 m 1.4 MB, the skate line's ground at 2 m 0.7 MB.)

## Putting the parts together

`ride.html` shows the wiring: keys, rules, pose, camera, points, dust, sound. It was joined before the last touches on the street and the rider, so take the looks from their own pages, and the rules from `feel.mjs`.

**Axes.** `street.html`: x east, y up, z south, meters. `wave.html`: x toward the beach, y up, z along the crest, so it drops into the same world and the wave peels south. `rider.html`: +z is travel, +y up, +x the rider's left.

**The surfer on the wave.** The rules in `feel.mjs` and the water in `wave.html` were made apart. This joins them, tested on all five waves. The break in `wave.html` runs in uneven sections, as over a sandbar. So the rider stays exactly where the rules say, and the drawn break is placed to fit. (The other way around, the board surged and slowed between 0.75 and 1.48 of its speed.) Up and down the open face it moves at 0.85 to 1.05 of the rules' speed, and inside the barrel it stays on the lower wall: hands off, never more than 0.2 m up.

```js
const LIP = 10 / 17;                                               // cell, rowOf, ease and high come from wave.html
function uAt(p, h, wall) {                                         // place on the profile: walk down the water from the tip of the lip. wall: this wave's, from TUNING.waves
  const H = high.value, row = rowOf(p / H), skin = [[LIP, 0]]; let way = 0, upright = 0, last = cell(row, LIP);
  for (let u = LIP - .005; u > 0; u -= .005) { const c = cell(row, u); way += Math.hypot(c[0] - last[0], c[1] - last[1]) * H; if (c[0] < last[0]) upright = way; skin.push([u, way]); last = c; }
  const want = (1 - h) * wall + (1 - ease(0, 4, p)) * upright;     // near and inside the barrel, start where the wall stands upright, or the rider hangs from the roof
  let i = 1; while (i < skin.length - 1 && skin[i][1] < want) i++;
  const [u0, d0] = skin[i - 1], [u1, d1] = skin[i]; return u0 + (u1 - u0) * (want - d0) / (d1 - d0);
}
// where to draw the break, so that a rider at s along the crest is p meters ahead of it: `ahead` in wave.html, turned around
const breakAt = (s, p) => s - p + 1.3 * Math.sin(s * .11) + .6 * Math.sin(s * .31 + 1);
```

Each frame: `s = curl + p` from `waveStep`, then `updateWave(renderer, t, breakAt(s, p), face)`. The board lies at `wave(s, uAt(p, h, wall))`, and `leaveTrack` draws its line. Two things are still to do. The drawn barrel is always 2.4 wave heights deep: let white water fill it from behind, so that it ends where `roofAt` ends it. And `setSun` in `wave.html` wants the middle of the sun, 1.25° below its top edge, and has a darker dusk of its own: use the evening of `street.html`.

## The first visit is the slow one

Chrome builds every shader program once and keeps it. `street.html` needs 9.5 s on a first visit and 0.8 s ever after, `trail.html` 4.7 s and 0.9 s. Count about 0.12 s for each program, once. Every material needs two or three of them, so the number of materials decides how long a first visit takes. Measured here:

- Shown all at once, that is one single freeze in which nothing on the page moves, not even a CSS animation. Shown one material per frame, as `street.html` does, the picture ends up identical, the longest freeze is 2 s and the others about a third of a second.
- **So let nothing glide while they build.** Within a second of opening: the name, a still picture of the view (saved from the finished game), and a street sign that steps from Sutro Tower through the avenues to 48th, one step for each program built. A step hides a pause; a moving bar shows it. Then the picture dissolves into the same view, alive. Stay under 20 s on a first visit and 3 s after that.
- `compileAsync` did not help. It took longer in total (6 to 7 s), and called before the first real frame it drew the whole street **without sunlight**, with no error. It also misses shadow and full-screen work. Draw real frames of every ride, style, splash and **both skies** behind the still picture instead: `street.html` builds four of its programs only when the fog first comes in, and those are felt. The water has its own drawing setup: build it there too.
- **At most 24 materials, in one shared file.** One for all houses, with a material number per corner, as `street.html` does.
- **No program is ever built after the title.** This counter was tested on `street.html`, where it caught eight late ones. Put it right after `renderer.init()` and let the check fail if the number rises once the title is alive:

```js
const device = renderer.backend.device; window.__built = 0;
for (const k of ['createRenderPipeline', 'createRenderPipelineAsync', 'createComputePipeline', 'createComputePipelineAsync', 'createShaderModule']) {
  const make = device[k].bind(device); device[k] = d => { window.__built++; return make(d); };
}
```

- A second visit hides all this. Test the first one with a new browser profile and a changed constant in every shader, because macOS keeps a cache of its own.

## The frame

- Rules at 120 steps a second. Draw the blend of the last two steps for rider, board, wave and camera, or everything trembles.
- Time comes from the frame's own time stamp, rounded to whole screen refreshes when within 20 %.
- Order: keys, steps, body, camera, picture. A press shows in the body within three pictures.
- The loop creates no objects and never waits for the GPU.
- **Budget** on this M1: JavaScript 6 ms, 450 draws, 1.5 million triangles, and **60 frames a second with 1.5 times the pixels** of a full window, 2650 x 1450 instead of 2160 x 1184. That is the honest measure of headroom. The GPU timer is not: with little to do the chip slows its clock, so it shows 12 ms for a picture that still holds 60 with three times the pixels.
- **Resolution** (1.5, 1.25 or 1.1 times) is chosen behind the opening picture from the three heaviest views, and changes only at a cut, because new screen buffers cause a hitch.
- If frames come late during a ride, first fewer ground plants and less spray, then detailed trees end at 25 m, then shadows end at 70 m, then far people and cars leave. Never the samples, the fog or the rider.

## Rules that keep it at 60

- **Few objects.** 1,000 extra meshes nearly doubled the GPU time, and 4,000 cut the game to 30 frames a second. Merge the city by 256 m tile, instance trees, cars, poles and people. `BatchedMesh` does not help here. Stay under 450 draws.
- **No noise functions per pixel in water.** They cost 10 ms. Bake noise into one 512 x 512 texture: 2 ms.
- **No temporal antialiasing.** It smears waves and swaying trees. Use 4x samples as above.
- Shadows: a `DirectionalLight` that follows the camera, as in `street.html`, or `SunLight` with `SunLight.registerNode(SunLightNode)`, far about 600 m, 2048 map, normal bias 0.05. The position of `SunLight` is a direction from the world origin: never move it with the player. It has no target, so contact shadows and god rays do not work with it.
- Spray is cheap: 30,000 sprites cost half a millisecond. Round dots look like snow, so stretch them along their motion and use `softParticles()`.
- Window patterns shimmer far away unless they fade with `fwidth()`. Wires need a width of at least one pixel, a fade, and no shadow.
- Level of detail is measured to the edge of a group, so keep groups of instances small. Wide ones stay at full detail.

## The forest

`trail.html` holds 400 m of park trail in both skies, made of the parts below. Copy them.

- **The trail is data.** A row is a length, a turn, a width and a bank; a second list sets the rollers and drops. Out of that come the line and one `ground(x, z)`, dished in the middle, with a small lip at each edge. Your trail follows `route.json`; take the way of describing it. It moves gently down all the time, and something new comes every 50 m.
- **Leaves are solid.** Each is a kite of two triangles, grown by rule on limbs that lean and wander. Near trees carry all blades. From 32 m a fifth of them, twice as large; from 95 m one in fourteen, three times as large. Before a tree changes ring, the vertex shader shrinks the blades the next ring lacks into their feet and grows the others, so nothing pops. Trees grow in before 260 m. One instanced mesh per shape and ring; its list is written again when the camera has moved 1.5 m or turned 3 degrees, without the trees behind you.
- **Light under trees is one picture of holes in the canopy,** 40 x 20 m, read along the lamp's direction and multiplied into its shadow (`receivedShadowNode`). One hole gives the pool on the ground, the stripe on a trunk and the beam in the air. Crowns cast no real shadow; trunks and near bushes do. In the woods lift the lamp to at least 9.5 degrees, or the whole floor lies in shade. The sun you see stays where it is.
- **Beams** are 46 m long, up to 15 m beside the trail, gone near the camera and in fog.
- **Undergrowth** is four squares of clumps, 24 to 28 m wide, that travel with the camera. Every clump stands on a fixed spot of the world and rises over the last 5 m.
- **Big trees in clumps and gaps,** 7 to 12 m apart, times anything from a half to one and a half, every trunk leaning a little. Evenly spaced tall trees look like poles. Solid dark plates inside a crown look like kites. Short beams beside the trail look like puffs of dust.
- **Share corners** (`mergeVertices`): that saved 0.5 to 0.9 ms.

**Measured live** at 2160 x 1184: 60 frames a second without one late frame, in both skies and while the fog rolls in, and still without one at 3840 x 2106. It has 0.7 to 0.9 million triangles and under 120 draws. If rider, animals and water ever make it late: first a plainer material for leaves beyond 32 m, then the sky and haze, which take more than half of the time. Still weak: the leaves of cypress and blackberry from very near, the rail against the sun, and the fog half way in, which looks brown for a moment.

## The band

`band/` holds seven finished tunes, 21 minutes and 46 MB, and the player that runs them. Put `band.js` into your code as it is, let every build copy the rest of the folder to `public/band/` (`rides.json` names the tunes, so later ones come along by themselves), and give the band the game's own sound output. `band.html` shows every call at work (through a server: Vite serves it at `/reference/band.html`). `node reference/band/check.mjs` proves the folder is complete.

```js
const band = new Band(audioContext, {base: './band/', to: musicBus});
await band.load('street', {tune: evening});    // street, park or sea; evening 0 to 4 picks the tune it begins with
band.play();                                    // after the first key or click
```

| In the ride | Call |
|---|---|
| a rise, plain or in step with the ground | `rise()`, `rise({inStep: true})` |
| a style; a rail begins, ends | `style()`; `rail(true)`, `rail(false)` |
| the lean, -1 to 1, every frame | `bend(lean)` |
| a landing, in m/s downward | `land(speed)`: below 5 it stays silent |
| an avenue | `avenue()` |
| a new stretch, room or wave | `turn()`: the next part of the tune, at the next line of four bars |
| a stumble | `stumble()`: no drums until the next bar |
| the long stairs, the hollow | `hush(true)`, and `hush(false)` brings them back on the next bar |
| half a minute before the log | `finish()`: the last lines of the tune, then silence |
| near 27th Avenue, every frame | `garage(near, panner, day)`: that evening's players leave the soundtrack and stand in the garage. On Friday give it a place on the dune |
| what the game tells it | `flow`, `fog`, `volume` from 0 to 1, and `on` for M |
| what it tells the game | `now()`: tune, part, bar, `phase` in the bar, `length` of the bar in seconds, `chord` and `root` as MIDI notes |

- **It is measured,** in Chrome and in the engine of Safari: all five players stay together to the sample, two pieces join without a gap or a click, a stumble ends exactly on the bar line, every note of the rider sits on a sixteenth and in the chord. Fetching and unpacking a piece holds the page up for less than 9 ms. Three or four pieces are in memory at a time, about 35 MB each.
- From `flowGives` in `feel.mjs` only `birds` and the looseness still count. Its `drums`, `rhythm` and `lead` belonged to the first band.
- The guitar note you play waits for the next sixteenth, at most 0.16 s, and comes back from the tape echo in time with the tune. Wood, wheels and water sound at once. Schedule against `audioContext.currentTime`, never from the drawing loop.
- **Let the trail listen.** While a set of rollers comes closer, let the bike drift by up to 4 percent in speed, so that the first dip meets the first beat. Nobody sees it, everybody feels it. In the 12/8 tune one bar carries two rollers.
- The horn in the fog is the `root` of the moment, in the lowest octave. The fiddle at the pavilion takes long notes from `chord`.
- For every other sound you make from code: a feedback loop of Web Audio nodes cannot be shorter than 128 samples, so a string built that way goes flat above 344 Hz without an error.
- Sound may start only after a key or a click: the title is silent until then, and that is fine.

## Any web host

The finished game is a folder of plain files (`dist/`): `base: './'`, relative addresses everywhere, no other server, no special headers, lower-case file names, an empty `.nojekyll` for GitHub Pages. WebGPU needs https or localhost.

It runs in current Chrome and Edge, in Safari 26 on macOS 26, and in Firefox on Windows and on Macs with an Apple chip (checked on the web in December 2026, tried here only in Chrome). Everyone else, phones included, gets three pictures and one friendly sentence that names a browser that works. There is no WebGL version: it ran at half the speed.

## Traps

- **Gone or renamed:** `EffectComposer`, `ShaderMaterial`, `onBeforeCompile` and the old AO passes do not work. `PostProcessing` is `RenderPipeline`, `Clock` is `Timer`, `PCFSoftShadowMap` is `PCFShadowMap`. Ambient and hemisphere lights are stronger than before.
- Make the sky dome yourself, as the pages do: the haze must use the same colors, or a hard line appears at the horizon. Move the dome with the camera or it can vanish.
- `MathUtils.damp` takes a rate: `0.693 / half-life`. `MathUtils.smoothstep` takes the value first.
- Take the normal of a quad from its diagonals. From two edges, arches and bays get black slivers.
- `matrixAutoUpdate = false` needs `matrixWorldNeedsUpdate = true`, or the object disappears.
- **Free props** in `three/addons/generators/city/`: cars, street trees, people, streetlights, hydrants, benches, traffic lights, trash cans. MIT license, no download. Use them for distance and to start; make your own for anything near the rider. Calling `build()` twice on one maker overwrites the first batch: use one per tile.
- **What is saved belongs to one address, port included.** `Play.command` must always use the same port, and reuse the server if it is already running, or the week and its pictures are gone.
- Limit catch-up to 0.1 s per frame and pause when the tab is hidden, or coming back replays the whole absence.

## Testing

- `chromium.launch({channel: 'chrome', headless: true})` drives the installed Chrome with the real GPU. Never pass `--disable-gpu`. The command-line screenshot flag gives blank pictures; take them through Playwright.
- Freeze clouds, seed random numbers and step time by hand for pictures you want to compare.
- Judge speed by the gap between animation frames. It works in headless Chrome too: `trail.html` held 60 at 3840 x 2106 and fell to 34 at 5760 x 3160, so the test can fail. Prove the same once for yours, then measure the finished game in a visible window. Read `renderer.info` right after the draw; later it says 0.
- Open the picture before you believe the number. One speed test looked superb because the camera was facing a wall.
