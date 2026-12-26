# Feel: one verb, three rides

Simulated players rode everything in sections 3 to 9 on the real lines. Sections 10 and 11 are judgment. **No person has felt any of it yet.** Keep each ride's values in one `TUNING` object, add a hidden slider panel that edits them live (the key left of 1, code `Backquote`; F-keys control the Mac itself), and change them when it plays better.

`feel.mjs` holds the same rules as running code, and the game can import it as it is: the checks at its end run only in Node. `node reference/feel.mjs` runs all 81 checks in five seconds. Where this text and that code differ, the code is right. Units: meters, seconds, m/s, degrees. `v` is speed.

## 1. One engine

States: `ROLL, AIR, SLIDE, TOW, WAVE, STUMBLE, SIT`. Board, bike and wave are three settings of it: how it touches the ground, its speeds, its styles, its poses, its camera.

- Fixed 120 Hz step, long frames capped at 0.1 s, drawing interpolated.
- A key shows in the body within 3 pictures. A jump leaves the ground on its first frame and the pose catches up; it still has weight, because the wind-up happens while Space is down.
- The rider is a point with rules, moved by swept checks against `ground(x, z)`, walls and the few things that stand in the road. No physics engine. Smooth the slope over 6 m before it drives speed, tilt or camera.
- **Direction of travel rules, never the nose.** After a half turn the rider rolls backwards: steering, camera and pushing must not flip.
- **No key is ever needed.** Hands off, every ride rolls to the log by itself.

## 2. Keys

| Key | Controller | On the ground | In the air | On the wave |
|---|---|---|---|---|
| Space, Down | bottom button | down: sink. up: rise | a tap: one style. held: another | down: sink. up: rise |
| A D, Left Right | left stick | lean | the third style | A drops, D climbs |
| W, Up | right trigger | a little more | | pump |
| S | left trigger | a little less; held to a standstill, sit down | | stall; held 1.5 s, let the wave go and sit |

C or Enter: the picture. F: the fog. Esc or P: pause. M: music. Mouse or right stick: look around; it eases back by itself.

Read `KeyboardEvent.code`, ignore repeats, prevent default on Space and the arrows. Clear every held key when the window loses focus and when Cmd is released: macOS hides key releases while Cmd is down. Never use Ctrl, Cmd, Alt, Tab or repeated Shift. In fullscreen, `navigator.keyboard.lock(['Escape'])` lets Escape pause. The switch "press instead of hold" makes the first press sink and the next one rise.

**Three touches, three styles.** Street: a tap is the kickflip, Space held is the grab, A or D gives half turns. Trail: a tap is the whip, Space held is the wings, A or D lays the bike flat to that side while you hold it, and the bike keeps its line. On the wave the place picks (section 8).

**One key, two jobs, never confused.** Space pressed in the air is a style while there are more than 0.31 s of air left. With less, the knees get ready for the landing, and the time already counts as sinking.

## 3. Sink and rise

| | Street | Trail | Wave |
|---|---|---|---|
| **Sink** | heavy: 1.6 times the pull of the slope on top | press into the hollow: each down side gives `0.9 (1 - v / 14)` | drop down the face, a good half heavier |
| **The moment** | where the ground falls away: the far edge of a crossing, a driveway lip, a hump | the steepest place of each climb | low on the face, `h` under 0.30 |
| **Rise, any time** | 0.40 to 0.79 m, 0.53 to 0.71 s in the air | 0.45 m, 0.75 s | up the face, over the lip if you bring speed |
| **In step** | 1.31 m, 0.88 s at an avenue | 0.84 m, 1.1 s, down on the back side | from the foot: 1.7 times as high, 0.7 s over the lip |

- The legs alone jump modestly: 3.2 (a tap) to 4.8 (held 0.45 s) on the board, 1.8 to 2.7 on the bike. **The ground gives the rest,** and only to a rise that meets it: `riseSpeed`. Within 0.25 s of the moment it adds its lift (`0.25 v` at an avenue, `0.15 v` at something small). Within 0.09 s it is *in step*: a third higher, a brighter note, a small ring of dust on landing. On the trail the climb under the wheels takes the place of the lift: `vy = max(climb, 0) + riseSpeed(held, late, 0, legs).vy`.
- Do not make the plain jump bigger. In a first version it was nearly as high as a good one, and timing no longer mattered.
- **There must be a moment every three seconds.** An avenue comes every 9.9 s; between them put something small every 30 m or so. Without that the street is empty for a thumb.
- **And there must be rests.** Every fourth block of Kirkham has nothing small in it, only the light: five minutes without a pause turn into work. On the trail the sets of rollers do the same.
- **Never more than 25 seconds with nothing to meet,** on street or trail. Where a set of rollers does not fit, one low hump by itself: a root, a log, the back of a small bridge.
- Sunk, the wheels stay on the ground. Standing tall, they go light at an avenue for a hand's width (`0.13 v`), no more. The jumps are the player's.

A simulated thumb that misses the moment by 0.05 s on average jumps 1.6 times as high as a random one on the street and 1.5 times on the trail.

## 4. The street

**Speed.** Every slope has a speed it settles at (`settles`), and the ride glides there: quickly up, slowly down, so a hill stays in your legs for two blocks. Do not go back to forces: with them the rider sat at exactly the same speed on every gentle block.

| Slope | -10 % | flat | 5 % | 14.5 % |
|---|---|---|---|---|
| no key | 6.6 | 8.0 | 10.2 | 11.8 |
| W | 8.1 | 9.5 | 12.3 | 14.3 |

Never above 15. S takes 4 m/s off every second, 3.5 on the bike, on any slope. At a standstill the rider sits down and looks, until the next key. Tower to log takes 11 minutes hands off, 10.8 in step.

**Steering.** At most 120°/s and `10 / v` radians per second, reached in a glide of 0.10 s, so a turn never jerks. A held key is one long carve, 36° across the street at most. No key: the board leans back to its line. On Kirkham that is the bike lane, 4.7 m right of the middle. On Judah it is 5.2 m, between the train and the parked cars, on the narrow streets 1.2 m. In corners, on stairs and on the dune it is the middle.

**The help** never takes the keys away (`strip`, `steerStep`):

1. Know the free strip between everything that stands there in the next 1.5 s, 1.1 with a key down.
2. Never head for its edge more steeply than half the grip can bend back. So the help comes late and soft.
3. A row of parked cars is one smooth wall, gaps and bumpers included. You slide along it.
4. A post or a tree stops nobody: a hand goes out and the rider swings past.

**Corners.** `route.json` lists every turn of 40° or more. Speed eases down before each: 10.6 for 45°, 8.8 for 90°, 7.0 for the hairpin at 418 m. From 25 m before to 15 m after, turning the right way grips three times as hard, in the air too.

**Stairs** are a smooth slope for the wheels, 1.5 slower, with rattle and sound. They throw nobody.

**The stumble.** Only a square, fast hit on something standing in the road by itself, such as a double-parked car or a bin: over 45° to its surface and 6 m/s into it. Everything else slides along and keeps 95 %. Then `stepOff`, exactly one second: step off, three quick steps past the thing, hop on, rolling at 6.5. The random thumb stumbled about once in half an hour, the other two never.

## 5. In the air

Gravity 15 rising, 19 falling on the street, 9 and 11 on the trail, times 0.6 near the top: that is the float. Work out the air that is left by flying ahead over the real ground, every step (`airTime`). The heights in section 3 are counted on a level road. Where the real one falls away steeply, an avenue gives up to 2 m and 1.1 s: let it.

- **A style that begins always ends before the wheels touch.** Quick ones take 0.25 to 0.45 s, as the air allows. A held one comes in over 0.18 s and lets go by itself.
- **Turns** run at 420°/s. Another half turn starts only if it still fits. Let go past 45° and it finishes; before that it swings back. In 8,000 random jumps the worst landing was 0.8° off straight.
- Every landing is clean.
- The low sun throws the real shadow far behind the rider, so draw a soft dark patch straight below them, tight and dark near the ground, wide and pale high up. In fog it is the only shadow there is.

**Coming down on a rail, a curb or a garden wall** (`slideCatch`). Asked once, at the rise: if its line lies within 2.5 m to the side and 35° of your way, and you would come down between its ends, your path bends there by itself. You stay on without a key; sink and rise to hop off early. Balance is only a picture: `sway` moves hips and arms, and nobody falls off. Its end gives a soft lift of 3.0.

**Curbs and low walls stand at the edge of the road, behind the parked cars,** so nobody would ever reach one by chance. For each one meant for you, about every 150 m, leave out the cars for 30 m before it and let your line swing to 1.5 m beside it. Then a thumb in step slides about a dozen times in a ride. Behind a full row of cars it never does.

## 6. The trail

A trail bike: wheels of radius 0.37, 1.15 apart, a fork with 0.12 of travel on a 2.5 Hz spring. It pedals by itself, level pedals on the way down.

- **Speed:** 7.8 on the flat, up to 11 on the slopes, 4.5 in the tightest bend. The park takes 11.3 minutes.
- **The trail holds you** (`trailTurn`) like a soft spring: hands off within a hand's width of the middle. A and D move your line up to 1.2 m; let go and it drifts back.
- **Bends** slow you by themselves (`bendSpeed`). Bank them: 20° under 8 m radius, 15° under 15 m, 8° under 30 m, none on asphalt.
- **Rollers come in time with both tunes of the trail: one every 1.82 s** at the speed the trail gives there, about 15 m apart on the flat, 19 m on a slope, 0.6 m high, three to five in a set, then a rest. So the ground and the band move together: heavy on the first beat, light on the second. Hands off the wheels never leave the ground. Any closer, and a good jump lands on the next face.
- **No kinks.** The measured heights are straight lines between points 10 m apart. Smooth them before you ride on them, or the bike hops at every joint.
- **Ground** changes speed, grip, dust and sound (`TUNING.ground`): asphalt hums, dirt rolls softly under fine tan dust, gravel crackles, wood chips are muffled, sand hisses.

## 7. The tow

Two climbs: from 532 to 1,020 m, where the crest is already on Crestmont Drive, and from 2,296 to 2,610 m, 90 seconds together. The neighbor rides at 9, faster than you would roll alone, and holds out a strap of about 6 m. The line leads past her, so you have it without doing anything. A and D swing you 3 m to the side, 4.5 if you sink as well (`towStep`), and you swing back like a pendulum. A rise hops here too, over driveway lips, with the strap in one hand and no styles. Rise in the last second before the crest and the strap slings you over it, 3 m/s faster.

## 8. The wave

`p` meters ahead of the curl, `h` place on the face (1 the lip, 0 the foot, `wall` meters below it along the water), `a` heading, `C` the wave's own speed. All of it is `waveStep`. It joins the drawn wave as described in `engine.md`.

| Wave | `C` | Face | `wall` | Seconds for 220 m |
|---|---|---|---|---|
| 1 soft | 5.6 | 1.4 | 2.6 | 35 |
| 2 steep | 6.2 | 2.0 | 3.6 | 31 |
| 3 playful | 5.9 | 1.8 | 3.2 | 33 |
| 4 hollow, twice | 6.4 | 2.4 | 4.2 | 33 |
| 5 golden | 5.3 | 1.6 | 2.9 | 37 |

- **Getting there:** two seconds of paddling, 0.6 to stand up. No timing. Then 15 to 20 s of quiet after each wave.
- **Hands off,** the board wanders gently up and down the face for the whole ride.
- **The wave waits.** The curl runs slower when it comes close. No single key, held for a whole wave, loses it.
- **One long breath:** sink and you drop, rise and you glide up and hang over the lip while the spray opens like a fan. Down and up takes about three seconds, one bar of the sea's tune.
- **Keep Space down longer than 0.8 s and the place picks the style** (`doing`): on the open shoulder the rider walks to the nose, in the hollow one hand trails in the wall.
- **The hollow.** Two seconds before it, the board eases down and closer to the curl by itself, and the roof comes over: 1.3 m deep, 2.5 with a hand in the wall. It lasts 5 to 7 s, closes from behind and blows you out with the spray. It opens for everyone, and in 40 rides with random keys it shut nobody in.
- **One way to fall:** S and A together for two seconds, back into the white water. Then four quiet seconds: a splash, green light, bubbles, up, hair shaken out, the board on its leash, the next wave on its way. Random keys do that in three rides of a hundred.

## 9. Flow

One quiet number, 0 to 1 (`flowStep`). Nobody sees it or reads its name.

| Any rise | Rise in step | Style | Long clean carve | On a wall, in the hollow | Stumble |
|---|---|---|---|---|---|
| 0.02 | 0.09 | 0.05 | 0.01 a second | 0.03 a second | takes a third |

It halves every 25 s, and waits while there is nothing to do: stairs, tow, paddling, sitting, a pause.

- **Nobody has to earn the song.** The whole band plays its tune from the first push to the log, whatever this number says.
- Flow makes the band lean in, a little louder and a little brighter: hand it `felt`, which rises in about a second and falls in three. At 0.75 birds join you in the air.
- Hands off it stays at 0. The random thumb sits around 0.6. In step on the street it is 0.9.
- It moves only sound, the rider's looseness, dust, spray and birds. Never the sky, the light or the fog.

## 10. Camera

- **Distance** by speed: street 4.8 to 6.0, trail 5.2 to 6.4, wave 7.5 to 9.0 behind and toward the beach, in the hollow 2.6. Vertical view angle 54 to 60°.
- **Softness** (half-lives): turning 300 ms, 500 in the air, height 350, distance 500, view angle 700. Smooth the *offset from the rider*, never the world position. Turn around the rider, never around the camera itself.
- Look 0.6 s ahead, at most 8 m, along the slope of the next 15 m, down the road and not along the board.
- In the air it waits a beat, so the rider rises clear of the rooftops. Keep the landing in frame. Never spin with the rider. Landing dip 0.04 m over 300 ms.
- No roll, no motion blur, no shake. Pull in over 100 ms when something blocks the view, out over 600.
- **After 10 s without a key it wanders:** 35° to either side in 40 s, now and then low by the wheels or high over the wires, one unbroken move. Any riding key brings it home in 0.8 s, and that key already works on its first frame.
- "Calmer camera" in the pause screen: no wandering, no dip, a fixed view angle, softer turns.

## 11. The body

Each frame: pick a target pose from the state, push hips, lean and arms through critically damped springs (half-lives: hips 110 ms, torso 140, arms 170, head 220, cloth 140), place board or bike, solve legs and arms with two-bone IK, aim the head 0.6 s ahead. On a change of state cut to the new pose and fade the leftover difference with a half-life of 90 ms.

| Street, ms | Trail, ms | Wave, ms |
|---|---|---|
| push 900, one every few seconds | pedal turn 700 to 900, level in bends | paddle stroke 1,100 |
| rise 90, feet 12 to 18 cm over the board | press 120, pull 160, level 140 | stand up 360 + 240 |
| landing 110 down, 380 up | landing 120 down, 400 up | turn 700 to 900, spray at its peak |
| step off 150, three steps of 200, hop on 250 | whip out 180, back 220 | walk to the nose 900, back 700 |

- **Sinking must look heavy:** hips down 25 cm in 200 ms, arms low and wide, the hum of the wheels a step deeper. **Rising must look light:** from the hips up, hands last.
- **Alone, the rider lives:** shifts the feet, looks at houses, birds and the sea, drops the arms, stretches. Something small every 6 to 10 s.
- Lean up to 30° on the board, 35° on the bike, 45° on the wave, always a moment before the path bends.
- Three versions of the stumble for each ride. It should be a little funny and never look painful.

## 12. Checks for the finished game

`feel.mjs` proves these for the rules alone. The running game must pass them too.

1. **Nobody:** tower to log in 10.5 to 12.5 minutes, the park in the same, no stumble, never under 6 on the street, never more than 0.3 m off the middle of the trail, no wave lost, the hollow ridden out.
2. **A random thumb:** always arrives, at most one stumble in three minutes, flow above 0.25 for most of the ride.
3. **A thumb in step:** at least a third higher than the random one on street and trail, and full flow on every ride.
4. **A visitor:** finds every moment of `week.md`.
5. Nobody waits longer than 25 s for something to meet with Space, except between waves. Nobody falls through the world.
6. Every style ends before the ground. Every landing is within 9° of straight.
7. In the page: the first drawn movement comes within 3 pictures of a key press, and neither rider nor camera ever jumps between two frames.
