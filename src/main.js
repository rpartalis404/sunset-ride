// SUNSET RIDE. This file only ties the parts together: data, world, places, ride, body, camera, sound, loop, and the door for tests (window.__game).
import * as THREE from 'three/webgpu';
import {vec3, positionViewDirection, positionWorld, normalWorldGeometry, dot, uniform} from 'three/tsl';
import {Q, seeded, ss, lerp, D3} from './shared/base.js';
import {readSeen, keyOf, seaLine} from './world/seen.js';
import {westOf} from './shared/frame.js';
import {scene, fogNow, sunU, airU, hazeU, hazeTint, clearU, sunTurn, setDay, dayStep, loomU} from './shared/sky.js';
import {load} from './shared/pack.js';
import {openPicture, picture, castSmall, pastRider, spot, STREET} from './shared/picture.js';
import {ease} from './shared/ease.js';
import {breathe} from './shared/breath.js';
import {LIGHT, ONLY, SAFARI, GL, TOUCH, has} from './shared/device.js';
import {lean} from './shared/lean.js';
const ONE = SAFARI && !GL;   // its WebGPU translates one program after the other
import {ORDER, leaveWord} from './game/door.js';
import {Touch} from './game/touch.js';
import {growCover, aimGaps, coverAt} from './shared/canopy.js';
import {SHAPES} from './world/plants.js';
import {makeStreet} from './world/land.js';
import {makeShore} from './shore/ground.js';
import {parkRegion, eastRegion} from './world/region.js';
import {farWorld, hideBand, plainFar, thinFar, farTrees, landT} from './world/far.js';
import {beyond} from './world/beyond.js';
import {sutroTower, towerLight, TOWER} from './world/tower.js';
import {makeWoods, reachU, fineU} from './world/woods.js';
import {runU} from './shore/surf.js';
import {aboveU} from './shore/above.js';
import {hillGround} from './world/hill.js';
import {makeClearing} from './world/clearing.js';
import {makeRoads} from './world/roads.js';
import {trailGround} from './trail/ground.js';
import {readLots} from './street/lots.js';
import {skateCourse, KIRKHAM0} from './rules/course.js';
import {parkCourse} from './rules/park.js';
import {uphill, lastRoad, TOP} from './rules/climb.js';
import {eastCourse, ARCHES} from './rules/east.js';
import {SOLID as EASTWARD} from './east/standing.js';
import {trailRoom, openTrail} from './rules/room.js';
import {SOLID as PARKED} from './park/standing.js';
import {SOLID as STANDING} from './folk/standing.js';
import {makeYard, fell} from './rules/yard.js';
import {StreetRide} from './rules/street-ride.js';
import {TrailRide} from './rules/trail-ride.js';
import {STEP} from './rules/feel.js';
import {nobody, random, inStep, wild, fast, big, visitor, visitorAtSea, surf as surfers} from './rules/players.js';
import {Runner} from './game/runner.js';
import {Keys} from './game/keys.js';
import {Follow, viewFrom, SHOTS} from './game/camera.js';
import {Clear} from './game/clear.js';
import {ANGLES} from './game/angles.js';
import {Ending, SUN, atTheLog, underTheTower, atTheConcert} from './game/ending.js';
import {tellWorld, lift} from './game/told.js';
import {Cut} from './game/cut.js';
import {Break} from './game/break.js';
import {hand} from './game/glyphs.js';
import {Moments, lightsOf} from './week/moments.js';
import {makeSealife} from './week/sealife.js';
import {makeSanderlings} from './week/sanderlings.js';
import {makeShip} from './week/ship.js';
import {W} from './shared/frame.js';
import {Rider, kitMaterial, inkU} from './rider/kit.js';
import {Body} from './rider/body.js';
import {BikeBody} from './rider/body-bike.js';
import {Mood} from './game/mood.js';
import {Sound} from './sound/index.js';
import {makeJudah} from './judah/index.js';
import {makeFolk} from './folk/index.js';
import {makePark} from './park/index.js';
import {makeEast} from './east/index.js';
import {species} from './east/species.js';
import {makeBeach} from './shore/index.js';
import {makeLanterns} from './week/lanterns.js';
import {makeBus} from './bus/index.js';
import {BusTrip} from './bus/ride.js';
import {orderStreet} from './street/index.js';
import {chalkWave} from './street/chalk.js';
import {makeDoor} from './shore/door.js';
import {seaCourse, START, HOME} from './rules/sea.js';
import {SurfRide, SurfRunner} from './rules/surf-ride.js';
import {orderSea, makeSea} from './sea/index.js';
import {makeSoak} from './sea/soak.js';
import {SeaCamera} from './sea/camera.js';
import {SurfBody} from './rider/body-surf.js';
import {Title} from './game/title.js';
import {Start} from './game/start.js';
import {Screen} from './game/screen.js';
import {Lights} from './game/lights.js';
import {Hints} from './game/hints.js';
import {memory, remember, EVENINGS} from './game/memory.js';
import {Pictures, box} from './game/pictures.js';
import {Pause} from './game/pause.js';
import {Mute} from './game/mute.js';
import {Moves, Names} from './game/moves.js';
import {Cards} from './game/cards.js';
import {Goto} from './game/goto.js';
import {hereOf, LANDMARKS} from './rules/landmarks.js';
import {Book, Scores, kindOf} from './game/scores.js';
import {About} from './game/about.js';
import {online} from './shared/online.js';
import {Tuning} from './game/tuning.js';
import {back, onSign} from './game/facts.js';
import {makeFront} from './park/front.js';

globalThis.__net?.(-1);   // the game itself has come (entry.js waits for it)
// with ?manual (tests) the title stays away unless ?title asks for it; ?place=park goes straight to a ride
// TITLE: the start screen with its living picture, all rides behind it. SOLO: the light version for phones and older computers: one page, one ride (shared/device.js); the way on leads through the door again (away)
const TESTS = Q.has('manual'), TITLE = !LIGHT && (Q.has('title') || !TESTS && !Q.has('place')), SOLO = LIGHT && !TESTS, REAL = TITLE || SOLO, HAS = {street: has('street'), sea: has('sea'), park: has('park')}, DOOR = globalThis.__door ?? null, screen = DOOR?.screen ?? new Screen();   // DOOR: the menu stands there already (game/door.js); its parts are taken over at the very end
const clock = {}, mark = n => { clock[n] = Math.round(performance.now()); globalThis.__trace?.(n); if (REAL) screen.loading(n); }, breath = () => REAL ? breathe() : null, streetJob = orderStreet(), seaJob = HAS.sea && (REAL || Q.get('place') === 'sea' || Q.has('sea')) ? orderSea() : null;
if (!REAL) { document.body.classList.remove('starting'); screen.name(false); screen.open(); }
// a phone cannot hold the workshop of the street and everything else at the same time: there the street is put together first, and the rest when its worker is gone
if (SOLO && (SAFARI || TOUCH)) await streetJob.there;
const [SEEN, T, L, FAR, HILL, PARK, WOOD, SHORE, UPPER, ROADS, EAST] = await Promise.all([load('./bake/seen.bin').catch(() => null), ...['street', 'lines', 'far', 'hill', 'park', 'woods', 'shore', 'upper', 'roads', 'east'].map(f => load(`./bake/${f}.bin`)), ...[600, 700, 800].map(w => document.fonts.load(w + ' 40px Overpass').catch(() => {}))]);
for (const w of [600, 700, 800]) if (!document.fonts.check(w + ' 40px Overpass')) await new FontFace('Overpass', `url(./fonts/overpass-${w}.woff2)`, {weight: w}).load().then(f => document.fonts.add(f)).catch(() => {});   // the letters of the street signs did not come, and now the line is back: once more
mark('loaded');
await openPicture(); mark('gpu'); await breath();
const shore = makeShore(SHORE), land = makeStreet(T, shore), lots = readLots(T, land), skate = skateCourse(L, land, lots, HILL, UPPER), park = parkCourse(L), glade = parkRegion(PARK, park, shore), east = eastCourse(EAST), meadow = eastRegion(EAST, east);   // east: the ride beyond the lake, to the stadium
 mark('courses'); await breath();
Object.assign(WOOD, {y: Float32Array.from(WOOD.y, v => v / 20)}); const yard = makeYard(skate); fell(WOOD, k => SHAPES[k].H, yard); openTrail(park, glade, WOOD); species(WOOD, meadow); openTrail(east, meadow, WOOD, []);   // under the tower, where the bike's ride ends, the view is open; along the trail nothing grows too close
EAST.farAt.forEach((i, k) => { FAR.py[i] = EAST.farY[k]; }); for (const k of EAST.farHide) FAR.bs.fill(0, k * 4, k * 4 + 3);   // beyond the lake the coarse land goes under the fine ground, and the plain boxes of what is built finely there disappear
const far = await farWorld(FAR, WOOD, shore); beyond(); sutroTower(); mark('far'); await breath();
// the park's roads: nothing grows on them
const roads = makeRoads({...ROADS, ways: [...ROADS.ways, ...EAST.ways]}); glade.wild = (s, d, x, z) => roads.at(x, z) > .55 ? 1 : 0; for (let i = 0; i < WOOD.x.length; i++) if (roads.at(WOOD.x0 + WOOD.x[i] / 8, WOOD.z0 + WOOD.z[i] / 8) < .7) WOOD.size[i] = 0;
{ const wild = skate.hill.wild; skate.hill.wild = (s, d, x, z) => yard.free(x, z) ? wild(s, d, x, z) : 0; } const woods = makeWoods(WOOD, [glade, skate.hill, meadow]); growCover(woods.trees, SHAPES, L.lakes.flatMap(w => [w.shore, ...w.islands])); mark('woods'); await breath();
// how thick the air stands along the trail: gold dust under the trees, hardly any on the hilltop, over a meadow or by the sea
{ const n = park.n, raw = Float32Array.from({length: n}, (_, i) => ss(.10, .50, coverAt(park.way.x[i], park.way.z[i]))), air = new Float32Array(n); let sum = 0; const w = 70; for (let i = -w; i < n; i++) { if (i + w < n) sum += raw[i + w]; if (i - w - 1 >= 0) sum -= raw[i - w - 1]; if (i >= 0) air[i] = lerp(.0014, .0062, sum / (2 * w + 1)) * lerp(1, .22, ss(96, 118, park.way.y[i])) * lerp(1, .3, ss(5300, 5600, i)); } park.air = s => park.way.at(air, Math.max(0, s)); }
Object.assign(park, trailRoom(park, glade, WOOD, [...PARKED, ...STANDING].map(([s, d, r]) => ({s, d, r}))));   // how far beside the trail the bike may go
Object.assign(east, trailRoom(east, meadow, WOOD, EASTWARD.map(([s, d, r]) => ({s, d, r})), ARCHES, []));
// around the lake both rides share the ground: there the older floor stays, and only ducks under the new road
park.press = (x, z) => { if (x < 1440 || x > 1760 || z < -1330 || z > -1030) return 0; const [s, d] = meadow.near(x, z), u = meadow.half(s) + 2.5; return s < 40 ? 0 : .45 * ss(u + .5, u - 1.6, Math.abs(d)); }; east.skips = (x, z) => x < 1760 && Math.abs(glade.near(x, z)[1]) < 118;
 if (HAS.park) { trailGround(glade, park); trailGround(meadow, east); } if (HAS.street || !LIGHT) hillGround(skate.hill, skate, yard); const clearing = HAS.street ? makeClearing(yard, TOWER) : null; mark('ground'); await breath();
const inSunU = uniform(0);   // whoever waits on the start screen sits in the evening sun, also where the trees would shade him
{ const toSun = dot(positionViewDirection.negate(), sunU).max(0).pow(3); Rider.mat = kitMaterial({rim: vec3(2.6, 1.35, .62).mul(toSun).add(vec3(.42, .34, .36)).mul(.8), shadow: s => s.mul(pastRider(positionWorld.add(normalWorldGeometry.mul(.010)))).max(inSunU)}); }

/* ---- the places to ride: a course, its rules, a body, a camera, a light ---- */
const WOODS = {name: 'woods', fogBase: [30, 50], fogTop: [100, 122], air: .0062, lampMin: 9.5, box: {side: 34, up: 17, down: 9, ahead: 25, back: 150, far: 230}, shadeTo: 46};
/** two people share each body: its pose, its springs, its board. body.wear('guy' or 'girl') changes who it is */
const people = body => { const guy = body.rider, girl = new Rider(guy.wet, {}, guy.helmet, 'girl'), m = girl.mesh; body.group.add(m); m.castShadow = m.visible = false; m.userData.always = true; m.layers.enable(1); body.people = {guy, girl}; body.wear = who => { const was = body.rider, is = body.people[who] ?? guy; if (is === was) return; body.rider = is; is.mesh.visible = was.mesh.visible; was.mesh.visible = false; is.fresh = true; }; return body; };
const place = (name, course, ride, body, settings, shot, more = {}) => { if (!body.group.parent) { scene.add(people(body).group); for (const m of [body.people.guy.mesh, body.people.girl.mesh, body.board.mesh]) { m.userData.always = true; m.castShadow = false; castSmall(m); m.layers.enable(1); } if (body.skirt) castSmall(body.skirt); } return {name, course, ride, body, settings, shot, runner: new Runner(ride), ...more}; };
const places = {}; if (HAS.street) places.street = place('street', skate, new StreetRide(skate), new Body(), STREET, SHOTS.street, {from: 0, sun: [SUN.start, SUN.wait]});
// the bike rides back up: through the park to the top of Strawberry Hill (place 'park'); from there a leap down to the lake, the bus up the hill (bus/ride.js), and the end of the last road to the tower (place 'hill'). One ride, one body, two courses
if (HAS.park) { const climb = uphill(park, glade), road = lastRoad(skate, yard), bike = new BikeBody(), all = climb.end + east.end + 1.6 * (road.end - TOP.s), lake = lerp(SUN.start, SUN.wait, climb.end / all), top = lerp(SUN.start, SUN.wait, (climb.end + east.end) / all); places.park = place('park', climb, new TrailRide(climb, climb.land), bike, WOODS, SHOTS.trail, {from: 0, thin: .5, sun: [SUN.start, lake]}); places.east = place('east', east, new TrailRide(east, meadow), bike, {...WOODS, name: 'east', air: .003, box: {side: 40, up: 20, down: 10, ahead: 32, back: 190, far: 280}}, SHOTS.trail, {from: 0, thin: .7, sun: [lake, top]}); if (!LIGHT) places.hill = place('hill', road, new TrailRide(road, road.land), bike, {...STREET, name: 'hill'}, SHOTS.trail, {from: TOP.s, sun: [top, SUN.wait], sunFrom: TOP.s}); }
const LOOP = Q.has('loop') ? Q.get('loop').split(',').map(Number) : null;
if (SOLO) picture.rush(true); const early = SOLO ? picture.each(() => picture.draw(0), () => {}, ONE) : null;   // the graphics chip has nothing to do while the street is being built
const street = await streetJob.done(land, T, skate); await early; hideBand(1); hideBand(2); mark('street'); await breath();
skate.moving = [];   // what drives or walks in the way: {s, side, long, wide, high, kind}, moved by folk and judah, known to the rules
/** a part that this page does not need, or that fails to build (then it says so), is left out; the ride itself goes on */
const NOTHING = {update() {}, ring() {}, show() {}};
const part = (name, make) => { const t0 = performance.now(); try { const p = make(); clock[name] = '+' + Math.round(performance.now() - t0); return p; } catch (e) { console.error(name + ' left out: ' + (e.stack ?? e)); return NOTHING; } };
const spots = new Map(), world = {land, T, skate, park, glade, placed: street.placed, lamps: street.lamps, spots, picture, scene, shore, far, roads, east, meadow}, beach = makeBeach(world, street.beach), chalk = HAS.street ? chalkWave(land) : {show() {}}, oldDoor = LIGHT ? NOTHING : part('the old door on the dune', () => makeDoor(skate)), judah = HAS.street ? part('Judah Street', () => makeJudah(world)) : NOTHING; await breath(); const folk = part('the people', () => makeFolk(world)); await breath(); Object.assign(world, {woods, L}); const park2 = HAS.park ? part('the park', () => makePark(world)) : NOTHING; await breath(); const east2 = HAS.park ? part('the park beyond the lake', () => makeEast(world)) : NOTHING; await breath(); world.beach = beach; if (LIGHT && HAS.sea) part('the park seen from the water', () => makeFront(world)); folk.parked?.(skate); (world.eastPeople?.skaters ?? []).forEach((p, i) => { if (i % 3 === 0) spots.set('skater ' + i, {kind: 'skates', on: true, get x() { return p.x; }, get y() { return p.y + .1; }, get z() { return p.z; }}); });   /* for the ear: small wheels on the promenade */ const lanterns = part('the lanterns', () => makeLanterns(world)); const bus = LIGHT ? NOTHING : part('the bus', () => makeBus(world)); mark('folk'); await breath();
world.bus = bus;   // the people keep off the road while it drives
const state = {hour: Q.has('sun') ? +Q.get('sun') : null, fogGoal: +(Q.get('fog') ?? 0), view: null, cam: null, driver: null, t: 0, day: +(Q.get('day') ?? memory.day)};
// the sea: its course sets the wave's place in the world, its rules move the wave, src/sea draws it
let sea = null, soak = null; if (seaJob) { const course = seaCourse(shore), ride = new SurfRide(course), body = people(new SurfBody()); scene.add(body.group); body.group.traverse(o => { if (o.isMesh) castSmall(o); }); world.beach = beach; sea = await makeSea(world, seaJob); soak = makeSoak(body); const wet = {}; ride.touch = body.touch; ride.surface = (x, z, t, me) => { const w = beach.surf.heightAt(x, z, state.t, wet), sand = course.sand(x, z), feet = me.part === 'walk' || me.part === 'wade' || me.part === 'sand'; return feet ? sand : Math.max(w.y, sand); }; ride.shoal = (x, z) => beach.surf.heightAt(x, z, state.t, wet); ride.meet = (x, z, after) => beach.surf.meet(x, z, state.t + after); ride.meets = (x, z) => { const w = beach.surf.heightAt(x, z, state.t, wet); return w.white > .3 && w.front < 0 && w.front > -12.5; };   // the white wave to dive under is about to arrive
  ride.level = (x, z) => { const [a, s] = sea.shape.toWave(x, z); return ride.free ? Math.max(beach.surf.heightAt(x, z, state.t, wet).y, course.sand(x, z)) : sea.shape.SEA + sea.shape.level(a, s).y; };
  places.sea = {name: 'sea', course, ride, body, settings: {...STREET, name: 'sea', box: {side: 26, up: 14, down: 8, ahead: 14, back: 120, far: 200}, shadeTo: 70}, shot: SHOTS.street, runner: new SurfRunner(ride), cam: new SeaCamera(picture.camera), from: 0, sun: [SUN.start, SUN.wait]}; world.sealife = part('the animals of the sea', () => makeSealife({ride, sea, far, spots})); world.flock = part('sanderlings', () => makeSanderlings({shore, surf: beach.surf, homes: [START, HOME], feet: () => places.sea.runner.shown})); mark('sea'); }
picture.gather(); const seen = SEEN && !Q.has('noseen') ? readSeen(SEEN, picture.solids) : null; const follow = new Follow(picture.camera), clear = follow.guard = new Clear(), sound = new Sound(), center = new THREE.Vector3(); picture.rider = {center};
/** the ocean that looms at the end of the streets (shared/sky.js, loomU): most from the avenues, less from the tower, none on the beach, in the woods and in the fog */
const loomAt = {k: 0, t: 0, x: 0, z: 0}, loom = c => {
  const a = c.x * D3[0] + c.z * D3[1], on = title.on || now === places.street || now === places.hill, dt = state.t - loomAt.t, far1 = Math.hypot(c.x - loomAt.x, c.z - loomAt.z) > 40; loomAt.t = state.t; loomAt.x = c.x; loomAt.z = c.z; beach.surf.looms = on; aboveU.value = beach.surf.above = title.on ? title.wide * ss(230, 400, c.y) : 0; hazeTint.value.set(1 + .04 * aboveU.value, 1 - .105 * aboveU.value, 1 - .03 * aboveU.value);
  const goal = !on ? 0 : state.loom ?? (title.on ? .038 * ss(1500, -1200, a) : (lerp(.038, .106, ss(-2600, -1700, a)) + .012 * ss(-1300, -500, a) - .028 * ss(-200, 500, a)) * ss(1500, 820, a)) * ss(.45, 0, fogNow.f);
  { const seat = title.on && title.going < 0 ? 1 - title.wide : 0, soft = (u, to, half) => { const was = u.value; u.value = dt < 1e-4 || dt > 1 ? to : to + (was - to) * 2 ** (-dt / half); return Math.abs(u.value - was) > .004; }; if (soft(fineU, 1 + 1.3 * seat, .3)) woods.again(); soft(runU, title.on && title.going < 0 ? .36 : 1, 1.1); soft(inSunU, .82 * seat, .5); }
  loomU.value = loomAt.k = far1 && !title.on || dt < 1e-4 || dt > 1 ? goal : goal + (loomAt.k - goal) * 2 ** (-dt / .7); };   // it follows softly, and only a jump to another place moves it at once
const plain = plainFar(picture.solids); picture.before.push((c, cam) => { const s = told.of(now).ride.s; plain(c); { const wood = !title.on && now === places.park && s < 5120; beach.surf.hush = wood; loom(c); far.plane.visible = !(wood && s > 150) && !(clearU.value === 0 && c.x > -1050); }   // the open sea is drawn only where it can show: not behind the woods, not deep in the fog
  woods.land = title.on && c.y - (now.course.base(c.x, c.z, now.ride.s) || 0) > 34 ? null : now === places.park ? glade : now === places.east ? meadow : now !== places.sea && (s < 1500 || s > 2690 && s < 2776) ? skate.hill : null; woods.update(c, cam); thinFar(c); });

const ends = {log: atTheLog(beach.LOG, beach.ground), tower: underTheTower(yard, TOWER), concert: atTheConcert((x, z) => meadow.ground(x, z))}, ending = new Ending(ends.log); world.ship = part('ship', () => { const p = W(beach.LOG.a, 194, 0); return makeShip({x: p[0], z: p[2]}); });
/** the weather chosen on the start screen stays for all rides. Until somebody chooses, the week has its own: fog on Tuesday, and on Thursday it comes in half way */
const skyOf = day => memory.sky || (day === 1 ? 'fog' : 'sunset');
const today = (day, soft = false) => { state.day = heard.day = heard.evening = day; chalk.show(day); oldDoor.show?.(day); screen.evening_(day); setDay(day, !soft); if (!TESTS) state.fogGoal = skyOf(day) === 'fog' ? 1 : 0; state.fogLong = 10; };   // 0 Monday .. 4 Friday
let now = places[ONLY ?? Q.get('place') ?? 'street'];
const news = [], heard = {t: 0, place: '', evening: 0, ride: null, news, S: null, course: null, camera: picture.camera, hour: 5, fog: 0, still: false, paused: false, spots, day: 0}, told = tellWorld(heard);   // what the sound module gets every picture; and what the world hears: the same in its own meters (game/told.js)
const act = what => { if (!title.on) hints.learn({tricks: 'list'}[what] ?? what); if (what === 'fog') { state.fogGoal = state.fogGoal ? 0 : 1; state.fogLong = title.on ? 6 : 10; state.rolledIn = true; memory.sky = state.fogGoal ? 'fog' : 'sunset'; remember(); screen.switched(memory.sky, state.fogGoal ? 'Fog' : 'Sunset'); if (title.on) { title.idle = 0; if (title.going < 0) tell(); } } if (what === 'music') { if (memory.set.mute) { sound.on = true; mute.set(false); } else { sound.on = !sound.on; screen.switched('music', sound.on ? 'Music on' : 'Music off'); } } if (what === 'picture' && !title.on && !trip.film) pics.asked = true; if (what === 'pause') halt(); if (what === 'tuning') tuning.toggle(); if (what === 'tricks') allTricks(); };
const anyKey = code => { sound.wake(); if (moves.on) return moves.key(code); if (marks.on) return marks.key(code); if (board.on) return board.key(code); if (about.on) return about.key(code); if (cards.on) return cards.key(code); if (pause.on) return pause.key(code); return titleKey(code); }, keys = DOOR?.keys ?? new Keys(act, anyKey);
// who comes to the log: everybody you have met on these evenings, in the order of the row
const company = () => [...['neighbor', 'drummer', 'chalkGirl', 'sweeper', 'sailor', 'thrower'].filter(n => state.met ? state.met.includes(n) : state.day > 0 && memory.met[n]), 'dog'];   // on Monday only the dog waits there
let row = 0; const seats = () => { row = now === places.street || now === places.sea ? folk.who?.log?.show(company(), beach.ground) ?? 0 : (folk.who?.log?.show([]), 0); now.seated = false; };   // they sit there long before one can see the log. row: how far they reach to the rider's right, in meters
const begin = (s, o = {v: 7}) => { if (now.sun1) { now.sun = now.sun1; now.sun1 = null; } trip.stop(now.ride); if (ending.on) ending.stop(now.ride); rest.close(); seats(); now.ride.start(s, o); now.ride.ended = false; now.ride.news.length = 0; now.runner.settle(); now.body.reset(); (now.cam ?? follow).snap = true; now.sits = null; book.start(now.name, s === now.from); moments.reset(); world.sealife?.reset?.(); names.reset(); state.rolledIn = false; };
const enter = (name, s, o) => { if (ending.on) ending.stop(now.ride); now = places[name]; for (const p of Object.values(places)) p.body.group.visible = p.body.rider.mesh.visible = p.body.board.mesh.visible = p.body === now.body; sea?.show(name === 'sea'); picture.usePlace(now.settings); aimGaps(); woods.beams.find(glade); woods.again(); follow.shot = now.shot; follow.plan = ANGLES[name]; farTrees.thin.value = now.thin ?? 1; begin(s ?? now.from, o); sound.place(tune(name), heard.evening); };
const tune = name => name === 'hill' || name === 'east' ? 'park' : name;   // the last road has the band and the wheels of the park's ride
const evening = deg => { picture.evening(deg); towerLight(deg); aimGaps(); };
/* ---- the title: three people wait, one of them goes ---- */
const title = new Title(places, (name, x, z, s = 2) => name === 'sea' ? places.sea.course.sand(x, z) : places[name].course.base(x, z, s)), lights = new Lights(), hints = new Hints(memory.learned, remember), NONE = [], IDLE = {lean: 0, sink: false, more: false, less: true}, PUSH = {lean: 0, sink: false, more: true, less: false};
hints.touch = !!globalThis.matchMedia?.('(hover: none)').matches;   // no mouse here: no tip about it
let crowd = false; const alone = () => { if (!crowd) return; crowd = false; for (const p of Object.values(places)) p.body.group.visible = p.body.rider.mesh.visible = p.body.board.mesh.visible = p.body === now.body; };   // once a ride has begun nobody with the same face waits anywhere
const arrive = name => { crowd = true; now = places[name]; for (const p of Object.values(places)) p.body.group.visible = p.body.rider.mesh.visible = p.body.board.mesh.visible = true; if (name !== 'sea') sea?.show(false); picture.usePlace(now.settings, true); woods.again(); follow.shot = now.shot; follow.plan = ANGLES[name]; sound.place(tune(name), heard.evening); };
/** somebody sits and waits: at the start of a ride, or beside a moment that was found earlier */
const sit = (p, o = null) => { const r = p.ride; p.sits = o; r.start(o?.from ?? 0, {v: 0}); r.ended = false; r.news.length = 0; if (p.name === 'sea') r.waits = !o; else r.still = true; p.runner.settle(); p.body.reset(); p.body.update(1 / 60, p.runner.shown, r, NONE); };
const settle = k => { const o = title.stops[k]; for (const n of title.order) { const p = places[n], want = o?.found && o.place === n ? o : null; if (p.sits !== want) sit(p, want); } };
// where a ride begins beside a light: a few meters before the thing itself; at sea in front of the wave it belongs to
const WAVE = {pelicans: 1, seal: 2, dolphins: 2, windows: 3, tube: 3}, stops = () => lightsOf(memory, places).filter(l => l.id !== 'ravens' && l.place !== 'east').map(l => { const p = places[l.place], c = p.course, from = l.place === 'sea' ? (WAVE[l.id] * 220 + 4) * c.end / c.whole : Math.max(0, lift(c, l.s) - 9), o = {place: l.place, found: l.id, name: l.name, from, hour: lerp(...p.sun, Math.min(1, from / c.end)), light: l}; sit(p, o); o.S = {...p.runner.shown}; return o; });
const finds = new Map(), KEEPS = !TESTS || Q.has('keep'), loadFinds = async () => { if (KEEPS) await pics.keepFinds(); try { const list = await box.finds(); for (const u of finds.values()) URL.revokeObjectURL(u); finds.clear(); for (const {id, jpg} of list) finds.set(id, URL.createObjectURL(jpg)); } catch (e) { console.warn('no small pictures:', e.message ?? e); } };
/** at: -1 the wide picture with the menu; or straight beside the next one who goes, without it (nextRide) */
const openTitle = (who, at = -1) => {
  trip.stop(now.ride); if (ending.on) ending.stop(now.ride); rest.close(); title.drop = null; state.hour = null; state.sat = false; state.rolledIn = false; moments.reset(); const found = stops(); for (const n of title.order) sit(places[n]);
  wear(memory.rider); document.body.classList.remove('riding'); pics.clear(); kept = false; title.open(who, found, at); if (at < 0) start.open(); else start.close(); tell(); arrive(at < 0 ? 'street' : title.order[at]); sunTurn.deg = 0; lights.set([...title.order.map(n => { const S = places[n].runner.shown; return {x: S.x, y: S.y + .8, z: S.z, size: 13, bright: 1, id: n}; }), ...found.map(o => ({...o.light, size: 8, bright: .7}))]); loadFinds(); hints.reset(); screen.quiet(); screen.under(''); screen.name(at < 0); evening(title.hour); woods.beams.find(glade);
};
const airOf = (p, up) => (p.name === 'street' ? .0088 * (title.going < 0 ? 1 : 1 - ss(0, .8 * (title.long ?? 3), title.going)) : p.course.air ? p.course.air(p.runner.shown.s ?? 0) : p.settings.air ?? 0) * ss(70, 16, up);   // (under the tower it is golden only as long as somebody waits there)
  //   // the golden air under the trees ends at their tops
const leave = () => { if (!title.go()) return; const name = title.name, was = now.name; settle(title.who); book.start(name, !title.stops[title.who].found); if (places[name] !== now) arrive(name); Object.assign(title.leg, {a: was, b: name, ka: title.who, kb: title.who, fa: false, fb: false, u: 0}); start.close(); if (name === 'sea') now.ride.waits = false; (now.cam ?? follow).snap = true; screen.name(false); screen.under(''); memory.who = title.order.indexOf(name); remember(); document.body.classList.add('riding'); };
const titleKey = code => {
  if (home.t >= 0 || onTo) return true; if (trip.film && /^(Space|Enter|Padsink|Padpicture)$/.test(code)) { trip.skip(); return true; }
  if (ending.on && pics.laid && /^(KeyA|KeyD|KeyW|KeyS|Arrow(Left|Right|Up|Down)|Space|Enter|Pad(sink|picture|more|less))$/.test(code)) { rest.touch(); if (/^(KeyA|ArrowLeft)$/.test(code)) pics.turn(-1); else if (/^(KeyD|ArrowRight)$/.test(code)) pics.turn(1); else if (/^(KeyS|ArrowDown|Padless)$/.test(code)) pics.fold(); else { keepOne(); if (/^(ArrowUp|KeyW|Padmore)$/.test(code)) goOn(); } return true; }
  if (rest.on && rest.key(code)) return true;
  if (title.on && title.going >= 0 && /^(Space|Enter|Padsink|Padpicture)$/.test(code)) title.hurry(); if (!title.on || title.going >= 0) return false; if (start.key(code)) { title.idle = 0; return true; }
  if (/^(KeyF|KeyM|Escape|KeyP|Backquote|Pad(fog|music|pause))$/.test(code)) title.idle = 0; return false;
};
/* ---- the start screen: who, which sky, which ride. The camera goes to what was changed: down to the person, up to the wide picture for the sky ---- */
const mood = new Mood();
const wear = who => { for (const p of Object.values(places)) p.body.wear?.(who); if (world.bus) world.bus.who = who; };
/** the menu shows what is */
const tell = () => { const o = title.stops[title.who], mine = title.stops.map((_, i) => i).filter(i => title.stops[i].place === o.place); start.set({rider: memory.rider, sky: state.fogGoal ? 'fog' : 'sunset', ride: title.order.indexOf(o.place), best: ['board', 'wave', 'bike'].map(k => book.best(k)), from: mine.map(i => title.stops[i].found ? title.stops[i].name : 'The start'), at: mine.indexOf(title.who)}); };
const choose = (row, v) => {
  title.idle = 0; const o = title.stops[title.who];
  if (row === 'evening') { today((state.day + (v < 0 ? 4 : 1)) % 5, true); memory.day = state.day; title.to(-1); }
  if (row === 'sky') { memory.sky = v; state.fogGoal = v === 'fog' ? 1 : 0; state.fogLong = 6; title.to(-1); }
  if (row === 'rider') { memory.rider = v; wear(v); title.to(title.who, !o.found); }
  if (row === 'ride') title.to(v); if (row === 'from') { const mine = title.stops.map((_, i) => i).filter(i => title.stops[i].place === o.place), k = mine.indexOf(title.who); title.to(mine[(k + (v < 0 ? mine.length - 1 : 1)) % mine.length]); }
  memory.who = title.order.indexOf(title.name); remember(); tell();
}, HANDS = {pick: choose, go: () => leave(), places: () => allPlaces(), scores: () => board.open(['board', 'wave', 'bike'][Math.max(0, Math.min(2, memory.who))]), list: () => allTricks(), settings: () => halt(true), about: () => about.open()}, start = DOOR?.start ?? new Start(HANDS);
/* ---- from one ride to the next: skate down to the beach, surf, bike back up to the tower, and again. Between two rides a break, and then one sunset melts into the next: it is never night here ---- */
let onTo = false, lookT = 0; const rest = new Break({can: what => what === 'go' || (what === 'pictures' ? pics.tonight.length > 0 : what === 'score' ? online.on && Object.keys(online.fresh).length > 0 : typeof now.body.treat === 'function'), act: what => {
  if (rest.here && what !== 'go' && what !== 'score') online.did(what); if (what === 'score') board.open(kindOf(now.name)); else if (what === 'go') goOn(); else if (what === 'pictures') { if (pics.laid) pics.fold(); else { if (KEEPS) pics.keepFinds(); pics.lay(); } } else { pics.fold(); now.body.treat(what); } }});
const goOn = () => { if (!ending.on || onTo || home.t >= 0) return; if (!REAL) return begin(LOOP ? LOOP[0] : now.from); if (!kept) keepOne(true); pics.fold(); rest.close(); onTo = true; };   // onTo: the next picture is another place
/** the next of the three, under a sky of its own: beside its rider, who goes by themself a moment later */
/** the light version: the page is opened anew, so that nothing of this ride stays in memory. ride: which one comes, null: the menu */
const away = (ride, at) => { const said = ride ? {ride, at} : null, go = () => { if (said) leaveWord(said); remember(); location.reload(); }; if (!TESTS) go(); };
const nextRide = () => { if (SOLO) { memory.rides++; memory.day = (state.day + 1) % 5; memory.who = (ORDER.indexOf(ONLY) + 1) % 3; onTo = false; return away(ORDER[memory.who]); } memory.rides++; memory.day = (state.day + 1) % 5; memory.who = (title.order.indexOf(tune(now.name)) + 1) % title.order.length; onTo = false; folk.who?.log?.show([]); today(memory.day); picture.setFog(state.fogGoal); remember(); openTitle(memory.who, memory.who); title.drop = 1.5; };
// from the pause page: the picture dips into the evening's color and comes back somewhere else
const home = {t: -1, turned: false, then: null, go(then) { if (this.t < 0) { this.t = 0; this.then = then; } }, step(dt) { if (this.t < 0) return; this.t += dt; if (this.t > .8 && !this.turned) { this.turned = true; this.then?.(); } picture.fade.value = this.t < .8 ? ss(0, .75, this.t) : 1 - ss(.95, 2.1, this.t); if (this.t > 2.2) { this.t = -1; this.turned = false; picture.fade.value = 0; } }};
// the mouse: a short click stops the ride, like Esc; button down and drag turns the view; only moving it does nothing. On the start screen a click picks a light, and while the camera still flies it is there at once
const drag = {on: false, far: 0, t: 0}, turns = e => { if (!drag.on) return false; drag.far += Math.hypot(e.movementX, e.movementY); if (drag.far < 6) return false; pics.held = true; document.body.classList.add('looking'); return true; };
for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, e => { if (!drag.on || n !== 'blur' && e.pointerType !== 'mouse') return; drag.on = pics.held = false; document.body.classList.remove('looking'); if (n === 'pointerup' && drag.far < 6 && e.timeStamp - drag.t < 500 && !pics.slow) halt(); });
addEventListener('pointerdown', e => { sound.wake(); if (paged() || e.target.closest?.('.page, #tuning, #start, #evening, #rest, #mute')) return; if (e.pointerType === 'mouse' && !title.on && !start.on) { if (e.button === 0) { Object.assign(drag, {on: true, far: 0, t: e.timeStamp}); try { e.target.setPointerCapture(e.pointerId); } catch { /* then it ends at the edge of the window */ } } return; } if (title.on && title.going >= 0) title.hurry(); if (!title.on || title.going >= 0 || !start.on) return; const k = lights.under(picture.camera, e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2, .12); if (k >= 0 && title.wide > .98) { title.to(k); tell(); } });
/* ---- pictures, postcards, the pause ---- */
let kept = false; const pics = new Pictures({click: () => sound.click()}), canvas = picture.renderer.domElement, moments = new Moments({world, folk, sound, follow, places, pics, memory, remember, sunDir: sunU.value, day: () => state.day});   // the small wonders of the three rides
const card = () => ({...back(told.now(now).place, told.ride, told.course, state.day, ending.on ? ending.at.name : ''), day: state.day, x: now.runner.shown.x, z: now.runner.shown.z}), keepOne = last => { const c = last ? pics.tonight.find(t => t.kind === 'last') : pics.take(); kept = true; if (c && !c.saved && (c.saved = true) && (!TESTS || Q.has('keep'))) box.put({...c, saved: undefined}).catch(e => console.warn('this picture could not be kept:', e.message ?? e)); };
// where a camera may stand: on the street between house wall and house wall and not in a car; on the trail near the line
const blocked = (x, z) => { const c = now.course, S = now.runner.shown, w = c.way; if (!w || S.s === undefined) return 0; let s = S.s, e = 0; for (let k = 0; k < 3; k++) { const p = w.point(Math.max(0, Math.min(c.n - 2, s)), 0, {}), dx = x - p.x, dz = z - p.z; s += dx * Math.sin(p.th) - dz * Math.cos(p.th); e = dx * Math.cos(p.th) + dz * Math.sin(p.th); } s = Math.max(0, Math.min(c.n - 2, s)); const m = c.there ? c.there(s) : s, lim = c.room ? w.at(c.room, s) - .4 : m > 806 && m < 854 || m > 1318 && m < 1376 ? .7 : 2.3; let bad = Math.max(0, Math.abs(e) - lim) * 1.4; for (const o of c.things ?? []) if (Math.abs(o.s - s) < (o.long ?? 1) + .7 && Math.abs(o.side - e) < (o.wide ?? .5) + .55) bad += 6; for (const o of now.ride.near) if (o.s !== undefined && Math.abs(o.s - s) < (o.long ?? 1) + .7 && Math.abs(o.side - e) < (o.wide ?? .5) + .55) bad += 6; return bad; };
const floor = (x, z) => { const c = now.course; if (now.name === 'sea') return Math.max(now.ride.level?.(x, z) ?? 0, c.sand(x, z)); const s = now.runner.shown.s; return ending.on ? ending.at.ground(x, z) : c.base(x, z, s) + c.rise(x, z, s); };
// what is worth having in a picture: [from, to, [x, y, z, lens, meters away]]. Without one it is the sun
const SIGHTS = {east: [], street: [[176, 252, [1157, 190, -6745, 22, 8.2]], [4095, 4300, [TOWER.x ?? 3434.9, 430, TOWER.z ?? 416.7, 30, 5.6]]], park: [], sea: []}; world.sights = SIGHTS;
const mute = DOOR?.mute ?? new Mute({memory, remember}); mute.apply = () => { sound.muted = memory.set.mute; pause.show(); }; mute.say = off => screen.switched(off ? 'silent' : 'loud', off ? 'Sound off' : 'Sound on');
const PAUSE = {memory, remember, apply: s => { sound.muted = s.mute; mute.show(); sound.music = Math.min(1, s.music * .8); sound.effects = Math.min(1, s.sound * .8); keys.tapMode = hints.tap = s.tap; if (!s.tap) keys.sunk = false; if (s.tips && !hints.on) hints.again(); hints.on = s.tips; follow.calm = pics.calm = s.calm; if (places.sea) places.sea.cam.calm = s.calm; }, go: what => { if (what === 'fog') return act('fog'); if (what === 'cards') return cards.open(); if (what === 'moves') return allTricks(); if (what === 'goto') return allPlaces(); if (what === 'scores') return board.open(); pause.close(); keys.clear(); if (what === 'log') home.go(() => { tally(); toLog(); }); if (what === 'next') home.go(() => { tally(); nextRide(); }); if (what === 'home') home.go(() => { tally(); if (SOLO) return away(null); openTitle(Math.max(0, title.order.indexOf(tune(now.name)))); }); }}, pause = DOOR?.pause ?? new Pause(PAUSE), cards = new Cards(() => pause.list()[0]?.focus()), tuning = new Tuning(memory, remember);
// the list of tricks opens over the ride, the pause page or the start screen and gives back what was there
const back1 = k => () => { if (pause.on) pause.list()[k]?.focus(); else keys.clear(); }, goThere = m => { if (pause.on) pause.close(); keys.clear(); home.go(() => { tally(); jump(m); }); }, moves = DOOR?.moves ?? new Moves({leave: back1(2)}), names = new Names(), marks = DOOR?.goto ?? new Goto({leave: back1(1), go: goThere}), book = new Book(memory, remember), board = DOOR?.board ?? new Scores(memory, back1(3)), about = DOOR?.about ?? new About(), paged = () => pause.on || cards.on || moves.on || marks.on || board.on || about.on;
/** the points of the ride that is on are written down: at its end, and when somebody leaves in the middle */
const tally = done => { if (title.on) return null; const r = book.close(state.day, memory.rider, state.fogGoal ? 'fog' : 'sunset'); online.end(done); return r; };
/* what the public page tells about a ride (shared/online.js): it begins with the first picture somebody really rides */
const pace = {run: '', n: 0, t: 0, slow: 0}, passed = () => hereOf(now.name, now.name === 'sea' ? now.ride.s * now.course.whole / now.course.end : told.of(now).ride.s, now.course.turned)?.id ?? '';
const count1 = dt => { const P = book.now; if (!P || P.quiet || !document.body.classList.contains('riding')) return; /* (behind the menu the game warms up: nobody rides yet) */ if (P.run !== pace.run) { Object.assign(pace, {run: P.run, n: 0, t: 0, slow: 0}); online.begin({kind: P.kind, who: memory.rider, sky: state.fogGoal ? 'fog' : 'sunset', evening: state.day, begun: P.whole ? 'top' : passed() || 'here'}); } pace.n++; pace.t += dt; if (dt > .034) pace.slow++; };
online.look = () => { const P = book.now, list = LANDMARKS.find(l => l.ride === {board: 'street', wave: 'sea', bike: 'park'}[P?.kind])?.list ?? [], at = passed(); return {secs: P?.t ?? 0, points: P?.total ?? 0, chain: P?.best ?? 0, mark: Math.max(0, list.findIndex(m => m.id === at)), sky: state.fogGoal ? 'fog' : 'sunset', hands: hand.now === 'touch' || hand.now === 'pad' ? hand.now : 'keys', fps: pace.t > 1 ? Math.round(pace.n / pace.t) : 0, slow: pace.n ? Math.round(100 * pace.slow / pace.n) : 0}; };
/** at once to a landmark (rules/landmarks.js), rolling on from there; evening and sky stay as they are */
const jump = m => { if (LIGHT && !places[m.place]) return away({east: 'park', hill: 'park'}[m.place] ?? m.place, {place: m.place, at: m.at, id: m.id}); start.close(); title.on = false; title.going = -1; title.since = 99; hazeU.value = 1; pics.clear(); kept = false; screen.name(false); screen.under(''); screen.quiet(); lights.update(false, 1); document.body.classList.add('riding'); sunTurn.deg = 0; const p = places[m.place]; enter(m.place, m.place === 'sea' ? m.at * p.course.end / p.course.whole : lift(p.course, m.at), {v: 8}); if (m.place === 'sea') now.ride.waits = false; evening(lerp(...now.sun, Math.min(1, Math.max(0, now.ride.s - (now.sunFrom ?? 0)) / (now.course.end - (now.sunFrom ?? 0))))); };
const allPlaces = () => { if (moves.on || cards.on || marks.on || home.t >= 0 || onTo || !window.__game) return; const at = title.on && title.going < 0, q = told.of(now); marks.open(at ? '' : hereOf(now.name, now.name === 'sea' ? now.ride.s * now.course.whole / now.course.end : q.ride.s, now.course.turned)?.id ?? ''); };
const allTricks = () => { if (moves.on || cards.on || marks.on || home.t >= 0 || onTo || !window.__game) return; moves.open({street: 'board', sea: 'wave'}[title.on && title.going < 0 ? title.name : now.name] ?? 'bike'); };
const halt = (settings = false) => { if (paged() || home.t >= 0 || onTo || !window.__game) return; if (KEEPS) pics.keepFinds(); const at = title.on && title.going < 0; pause.open({when: EVENINGS[state.day], where: at ? 'Sunset Ride' : card().name, log: !ending.on, home: !at, rolling: !at && !ending.on, settings, fog: at ? undefined : state.fogGoal > 0}); };
const toLog = () => { const at = title.on ? title.name : now.name, name = at === 'park' ? 'east' : at; start.close(); title.on = false; title.going = -1; title.since = 99; hazeU.value = 1; pics.clear(); kept = false; screen.name(false); screen.under(''); screen.quiet(); lights.update(false, 1); document.body.classList.add('riding'); sunTurn.deg = 0; enter(name, {street: 6186, hill: places.hill?.course.end - 62, east: places.east?.course.end - 48, sea: 0}[name], {v: 6}); if (name === 'sea') { now.ride.ashore(); now.runner.settle(); } evening(SUN.wait); if (book.now) book.now.quiet = true; };
// the mouse turns the view while its button is held: on a ride around the rider, who looks ahead; at the log the rider's own look, all the way around (game/gaze.js). A finger pulls it
const finger = {id: -1, x: 0, y: 0}; let mouse = hand.now !== 'touch'; const looks = e => { const g = ending.gaze; mouse = e.pointerType !== 'touch'; if (!mouse) { if (e.pointerId !== finger.id) return; g.move((finger.x - e.clientX) * 1.5, (finger.y - e.clientY) * 1.5); finger.x = e.clientX; finger.y = e.clientY; } else { g.edge(0); if (turns(e)) g.move(e.movementX, e.movementY); } rest.touch(); };
let moved = -1e4; addEventListener('pointermove', e => { const leapt = e.timeStamp - moved > 300 && Math.hypot(e.movementX, e.movementY) > 80; moved = e.timeStamp; /* the pointer comes back into the window somewhere else: that is no turn of the head */ if (leapt || paged() || title.on) return; if (ending.on) looks(e); else if (e.pointerType !== 'touch' && (turns(e) || pics.slow)) { pics.look(e.movementX, e.movementY); hints.viewed += Math.abs(e.movementX); }   /* (while a picture is being taken, Enter held, it needs no button) */ });
addEventListener('pointerdown', e => { if (ending.on && e.pointerType === 'touch' && !e.target.closest?.('#rest')) { finger.id = e.pointerId; finger.x = e.clientX; finger.y = e.clientY; } }); document.documentElement.addEventListener('pointerleave', () => ending.gaze.edge(0));
const fingers = DOOR?.fingers ?? new Touch(keys); fingers.mode = () => paged() || home.t >= 0 ? '' : trip.film ? 'film' : ending.on ? pics.laid ? 'prints' : '' : title.on && title.going < 0 ? '' : now.ride.air || now.ride.w?.up > 0 ? 'air' : 'ride';   /* on the way up to the lip a thumb is already in the air */ fingers.edge = () => !!now.ride.ready; fingers.look = (x, y) => { pics.look(x * 1.8, y * 1.8); hints.viewed += Math.abs(x); };
document.addEventListener('visibilitychange', () => { if (document.hidden && !TESTS && !title.on && !ending.on) halt(); });
let shoreK = 0, foundAt = 99; picture.onBake = () => { if ((now === places.park || now === places.hill) && Math.abs(picture.hour - foundAt) > .4) { foundAt = picture.hour; aimGaps(); woods.beams.find(glade); } };
let drew = 0; const ROLLS_IN = {street: 2830, park: 2790, hill: 1e9, sea: 500};   // Thursday: from here on the fog comes in from the sea to meet the rider, slowly
// which list of the table of what can be seen (src/world/seen.js) fits the place of the eye. On a ride the eye is always near its line; beside a waiting rider and at the log only as long as it stays low and close; from the air everything is drawn
const foot = {x: 0, z: 0, th: 0}, seenFrom = p => {
  if (!seen?.fresh || state.cam || state.view || trip.film) return null; const still = title.on || ending.on; if (now === places.sea || ending.on && now !== places.hill && westOf(p.x, p.z) > 1652) return still && p.y > 14 ? null : seen('sea', seaLine.at(p));   /* before the log, looking back: the surfer's way home */
  if (still) { now.course.way.point(now.ride.s, 0, foot); if (Math.hypot(p.x - foot.x, p.z - foot.z) > 9 || p.y - (now.course.base(p.x, p.z, now.ride.s) || 0) > 4.5) return null; } return now === places.hill ? told.S.s > 40 ? seen('street', told.S.s) : null : seen(now.name, now.ride.s);
};
const frame = dt0 => {
  const held = pics.asked && (keys.down.has('Enter') || !!keys.pad.picture), slow = pics.time(dt0, held, pics.slow ? keys.input().lean : 0), dt = dt0 * slow; if (pics.asked && !held) { if (!pics.due) pics.due = 'tap'; pics.asked = false; } if (keys.look[0] || keys.look[1]) { if (ending.on) { ending.gaze.stick(...keys.look, dt0); rest.touch(); } else { pics.stick(...keys.look, dt0); hints.viewed += Math.abs(keys.look[0]) * dt0 * 400; } }
  home.step(dt0); const waits = title.on && title.going < 0; if (waits) { const L = title.leg, far = L.u > .5, g = far ? L.b : L.a; settle(far ? L.kb : L.ka); if (places[g] && places[g] !== now) arrive(g); if (title.drop && (title.drop -= dt0) <= 0) { title.drop = null; leave(); } }
  if (!title.on) alone(); const {ride, runner, body, course} = now, hands = () => state.driver ? state.driver(ride, ride.L) : keys.input(); state.t += dt; const S = ending.on || trip.film ? runner.shown : runner.advance(dt, waits ? () => IDLE : title.on && title.going < .12 ? () => PUSH : hands);
  if (title.on) for (const n of title.order) { const p = places[n]; if (p !== now && picture.camera.position.distanceTo(p.body.group.position.set(p.runner.shown.x, p.runner.shown.y, p.runner.shown.z)) < 90) { p.body.update(dt, p.runner.advance(dt, () => IDLE), p.ride, NONE); p.ride.news.length = 0; } } news.length = 0; news.push(...ride.news); ride.news.length = 0; told.now(now);
  { const black = fogNow.f < .5 && (ride.sky > 0 || ride.part === 'sky' && ride.airLeft > .55) ? 1 : 0; if (black || inkU.value) inkU.value = Math.max(0, Math.min(1, inkU.value + (black ? dt / .45 : -dt / .5))); }   // the long flight over the beach: a black shape before the sun
  if (LOOP && ride.s > LOOP[1]) begin(LOOP[0], {v: ride.v, d: ride.d}); if (ride.ended && trip.on && now === places.park) { if (!trip.film) { moments.quiet(); trip.start(S, ride, picture.camera); } } else if (ride.ended && !ending.on) { moments.quiet(); const end = now === places.hill ? ends.tower : now === places.east ? ends.concert : ends.log; ending.start(S, ride, picture.camera, end); ending.points = tally(true); ending.far = end === ends.log ? row : 0; ending.band = end === ends.log && !!folk.who?.band?.dune; }
  if (now === places.street ? ride.s > 5950 && !now.seated : now === places.sea && news.some(n => n.what === 'wave')) { seats(); now.seated = true; }   // once more, with those met on this ride
  // the sun sinks with the way and waits when you stand still; at the log it comes down to the water by itself, and stays
  const way = lerp(...now.sun, ride.halt || trip.film && now === places.park ? 1 : Math.max(0, Math.min(1, (ride.s - (now.sunFrom ?? 0)) / (course.end - (now.sunFrom ?? 0))))), hour = ending.on ? ending.hour : state.hour ?? (title.on ? title.hour : title.since < 14 ? lerp(title.hour, way, ss(0, 14, title.since)) : way); if (!title.on) title.since += dt; const south = ending.on ? 0 : ride.turned ?? 0; if (dayStep(dt0) || Math.abs(hour - picture.hour) > .004 || Math.abs(south - sunTurn.deg) > .02) { sunTurn.deg = south; evening(hour); }
  if (state.day === 3 && !memory.sky && !state.rolledIn && !title.on && !ending.on && (!TESTS || state.week) && ride.s > ROLLS_IN[now.name]) { state.rolledIn = true; state.fogGoal = 1; state.fogLong = 26; }
  if (fogNow.f !== state.fogGoal) { const go = dt / (state.fogLong ?? 10); picture.setFog(fogNow.f + Math.max(-go, Math.min(go, state.fogGoal - fogNow.f))); aimGaps(); }
  if (waits) moments.wait(dt, title.beside && !title.beside.found ? title.beside.place : ''); else if (!ending.on && !trip.film) moments.update(dt, now, told, news, heard); trip.update(dt, S, ride); if (!title.on && !ending.on && !trip.film) { book.goOn(now.name); book.update(dt, news, ride); count1(dt0); }
  const g = course.base(S.x, S.z, S.s) + course.rise(S.x, S.z, S.s); if (ending.on) { ending.treat = !!body.treating; ending.update(dt, S, ride, picture.camera, picture.hour); if (ending.seated && !rest.on && !onTo && home.t < 0 && !title.on && REAL) rest.open(ending.at === ends.tower && state.sat); { const T = body.treating, four = ending.at === ends.log && folk.who?.band?.dune ? folk.who.band : null; if (four?.sings && !ending.heard) ending.hears(); rest.update(dt0, {doing: pics.laid ? 'pictures' : T?.then || T?.what || '', u: T && !T.then && !pics.laid ? T.t / T.long : 0, turned: ending.turned, first: four ? 13.5 : ending.at === ends.concert ? 6 : 1.6, stay: four || ending.at === ends.concert ? 26 : 12}); if (pics.laid && rest.idle > 40) pics.fold(); } } body.update(dt, S, ride, news); mood.update(dt, body.rider, ride, news, {rest: ending.on || title.on, friends: ending.on ? company().length : 0, hour: picture.hour}); if (sea?.on && ride.part === 'wave' && !ride.free && S.u) sea.leaveTrack(S.ws, S.u); if (!ending.on && !waits && !trip.film) (now.cam ?? follow).update(dt, S, ride, course, news); trip.view(dt, picture.camera, S, ride, body); if (title.on) { title.update(dt, picture.camera, S); const eye = picture.camera.position, up = eye.y - (now.course.base(eye.x, eye.z, 2) || 0); hazeU.value = title.on ? lerp(1, .40, ss(12, 150, up)) : 1; if (now === places.sea) { shoreK = Math.max(0, Math.min(1, shoreK + (eye.y < 6 || title.going > .4 && eye.y < 16 ? dt / .9 : -dt / .4))); sea.wake(shoreK); } else shoreK = 0; const g = title.leg, A = places[g.a] ?? now, B = places[g.b] ?? now, u = waits ? g.u : title.on ? ss(0, title.long ?? 3, title.going) : 1; { picture.blend({...A.settings, air: airOf(A, up)}, {...B.settings, air: airOf(B, up)}, u); farTrees.thin.value = lerp(A.thin ?? 1, B.thin ?? 1, u); } if (!title.on) picture.usePlace(now.settings); } if (sea?.on) sea.under(picture.camera, ride, S, news); soak?.update(dt, places.sea.ride, places.sea.body, sea.on && now === places.sea && !title.on); if (ending.done && !rest.on && !onTo && !body.treating) goOn(); if (state.view) viewFrom(picture.camera, state.view, S, g); if (state.cam) { const [x, y, z, a, b, c, lens = 50] = state.cam, cam = picture.camera; cam.position.set(x, y, z); cam.fov = lens; cam.up.set(0, 1, 0); cam.updateProjectionMatrix(); cam.lookAt(a, b, c); }
  Object.assign(heard, {t: state.t, place: now.name, ride, S, course, body, hour: picture.hour, fog: fogNow.f, still: !!ride.still, cheer: world.concert?.cheer ?? 0, best: ending.on && !!ending.points?.first, won: book.now?.last ?? null}); judah.update(dt, told); folk.update(dt, told); park2.update(dt, told); east2.update(dt, told); lanterns.update(dt, told); world.sealife?.update(dt, told); world.flock?.update(dt, state.t, picture.camera); world.ship?.update(dt, told, sunAz(), picture.camera); heard.place = tune(now.name); sound.update(dt, heard); center.set(S.x, S.y + .8, S.z); spot.at.value.set(S.x, S.z); const turn = S.th + ride.spin.angle * Math.PI / 180; spot.dir.value.set(Math.sin(turn), -Math.cos(turn)); spot.h.value = Math.max(0, S.y - g); spot.on.value = 1;
  if (course.air && !title.on) airU.value = course.air(S.s); if (title.on) for (let i = 0; i < title.stops.length; i++) { const own = title.stops[i].found, one = i === title.who; lights.bright(i, own ? one ? 15 : 8 : one ? 21 : 13, own ? one ? 1.1 : .7 : one ? 1.25 : .8); } lights.update(waits && title.wide > .5, dt); words(dt0, S, waits);
  const cam = picture.camera, shot = title.on || trip.film ? null : pics.due; if (title.on || trip.film) pics.due = null; if (!title.on && !ending.on && !trip.film && shot !== 'tap') { pics.swing(cam, S, floor); if (!now.cam && !state.cam && !state.view && !ride.sky) clear.update(dt, cam, S, ride, course, floor, follow.fresh); }
  if (shot === 'tap' && !ending.on && now.name !== 'sea' && !state.cam) { const far = [S.x + Math.sin(sunAz()) * 9000, 400, S.z - Math.cos(sunAz()) * 9000], q = SIGHTS[told.place].find(q => told.S.s >= q[0] && told.S.s <= q[1]); pics.frame(cam, S, q?.[2] ?? null, picture.hour > -.6 ? far : null, blocked, floor); }
  drew++; if (drew % 30 === 0 && TITLE) { if (ending.on && ending.turned) sound.soon(tune(title.order[(title.order.indexOf(tune(now.name)) + (now === places.east ? 0 : 1)) % title.order.length]), (state.day + 1) % 5); else if (now === places.street && skate.door?.on && ride.s > 5900 && places.sea) sound.soon('sea', heard.evening); } picture.mask = seenFrom(cam.position); if (!state.blind) picture.draw(state.t); if (now === places.park && !title.on && ride.flies && !ride.halt) across(); else if (now === places.street && ride.flies && places.sea) overTheBeach(); else if (trip.asked && !cut.on) onward(); else if (ride.melts && !title.on && !cut.on) { const how = ride.melts; if (!state.blind) cut.take(canvas); if (how === 'shoal') ride.toShoal(); else ride.byLog(); runner.settle(); now.cam.snap = true; cut.melt(how === 'shoal' ? .85 : 1.2); } if (title.on && title.cut && !cut.on && !state.blind) { cut.take(canvas); title.skip(); cut.melt(.55); } if (title.asked && !cut.on && !state.blind) { cut.take(canvas); title.there(); cut.melt(.6); } if (onTo && (state.blind || !cut.on)) { if (now === places.east && !SOLO) toTower(); else { if (!state.blind) cut.take(canvas); nextRide(); cut.melt(1.6); } } cut.step(dt0); if (state.blind) return;
  const got = shot ? null : moments.taken(); if (got) { pics.find(canvas, got.id); if (got.first) pics.quiet(canvas, 'moment', card()); }
  if (shot) { at3.set(S.x, S.y + .8, S.z).project(cam); pics.copy(canvas, card(), shot === 'tap' && !ending.on && now.name !== 'sea' ? innerWidth * .46 : (at3.x + 1) / 2 * innerWidth, shot === 'tap' && !ending.on && now.name !== 'sea' ? innerHeight * .66 : (1 - at3.y) / 2 * innerHeight); }
  else if (!title.on && !ending.on) { const h = ride.air ? S.y - g : 0; if (h > .62 && h > pics.best + .12 && (ride.vy ?? 0) < .4) { pics.best = h; pics.quiet(canvas, 'float', card()); } } else if (ending.on && ending.low && Math.cos(ending.gaze.now.yaw - ending.to.th) > .5 && !pics.tonight.some(t => t.kind === 'last')) pics.quiet(canvas, 'last', card());
};
// the leap at the top of Strawberry Hill: in the middle of the jump the picture melts into the road by Blue Heron Lake, where the same jump lands and the bus waits. Then the bus takes the bike up to the tower (bus/ride.js)
const cut = new Cut(() => ease.turn()), trip = bus.stand && places.hill ? new BusTrip({bus, park: places.park.course, hill: places.hill.course}) : {on: false, film: false, asked: '', update() {}, view() {}, stop() {}, skip() {}};
const onHill = () => { now = places.hill; picture.usePlace(now.settings); farTrees.thin.value = 1; }, elsewhere = () => { woods.again(); aimGaps(); moments.reset(); };
const LANDS = 62;   // (the first sixty meters belong to the trail around the lake: its lamp stands in the middle of the road that goes on)
const across = () => {   // the jump comes down on the road beyond the lake, and the ride goes on to the stadium (rules/east.js)
  const {ride, runner} = places.park, th = runner.shown.th; if (!state.blind) cut.take(canvas); now = places.east; picture.usePlace(now.settings); farTrees.thin.value = now.thin; follow.plan = ANGLES.east; now.ride.carry(ride, LANDS, 0); now.runner.settle(); follow.carry(now.runner.shown, th); elsewhere(); cut.melt(.75); };
/** after the concert: the bus drives up the last road, the tower above it, and there rider and bike get off (bus/ride.js: climb, off) */
const toTower = () => { onTo = false; state.sat = true; folk.who?.log?.show([]); if (ending.on) ending.stop(now.ride); rest.close(); kept = false; follow.plan = ANGLES.hill; if (!bus.stand) return nextRide(); trip.on = true; trip.asked = 'climb'; onward(); };
// Wednesday to Friday: whoever rises at the edge of the old door on the dune flies over the beach. High in the air the picture melts into the sea by the windmill, the board comes down in the water, and the evening goes on where it was
const overTheBeach = () => { const hour = picture.hour, flow = now.ride.flow, was = now.runner.shown, eye = picture.camera.position, rel = {x: eye.x - was.x, y: eye.y - was.y, z: eye.z - was.z, ...follow.last}; if (!state.blind) cut.take(canvas); moments.quiet(); tally(true); enter('sea', 0); now.sun1 = now.sun; now.sun = [hour, SUN.wait]; now.ride.fromSky(); now.ride.flow = flow; now.runner.settle(); now.cam.take(now.runner.shown, rel); evening(state.hour ?? hour); cut.melt(.75); };
const onward = () => {   // the next part of the bus ride
  const part = trip.asked, was = now, late = part === 'off'; if (!state.blind) cut.take(canvas); if (part !== 'board') { if (now !== places.hill) { onHill(); now.ride.flow = was.ride.flow; } const {ride, runner, body} = now, flow = ride.flow; ride.start(TOP.s, {v: late ? TOP.v : 0, d: TOP.d}); ride.flow = flow; ride.news.length = 0; runner.settle(); body.reset(); follow.snap = true; if (now !== was) elsewhere(); }
  trip.go(part, now.runner.shown, now.ride, now.body); cut.melt(late ? .8 : .6); };
// the few words: the tip of the moment, the trick just done, the name of a stretch
const at3 = new THREE.Vector3(), sunAz = () => { const p = picture.sunDir ?? sunU.value; return Math.atan2(p.x, -p.z); }; follow.sunAz = () => fogNow.f < .5 ? sunAz() : null;
const count = v => v.toLocaleString('en-US'), points = dt => {   // quiet in the corner: what one has, and below it what is still in the air
  const P = book.now, c = P?.shown; if (!memory.set.score || !P || title.on && title.going < 0 || pics.slow) return screen.points(dt, null); if (ending.on) { const r = ending.points; return screen.points(dt, r?.total ? r.total : null, !r ? '' : r.first ? 'New best' : r.best ? `Best ${count(Math.max(r.best, r.whole ? r.total : 0))}` : ''); }
  screen.points(dt, P.total || c ? P.total : null, c ? count(Math.round(c.base / 10) * 10) + (c.times > 1 ? ' × ' + c.times : '') : ''); };
/** what the last chain has brought, for a moment beside its name */
const wonNow = () => { const P = book.now, q = P?.last; return memory.set.score && q && !P.shown && P.t - q.at < 1.4 && q.won >= 50 ? '+' + count(q.won) : ''; };
const words = (dt, S, waits) => {
  screen.update(dt); if (trip.film) { screen.tricks(''); screen.tip(null); return; } if (waits) { const o = title.beside; start.photo(o?.found ? finds.get(o.found) ?? '' : ''); screen.name(start.on); return; } if (TESTS && !TITLE && !Q.has('words')) return; points(dt); screen.tricks(memory.set.names && !ending.on && !pics.slow && !title.on ? (names.update(dt, news, now.ride), names.text) : '', wonNow(), memory.set.names && !ending.on && !pics.slow && !title.on ? names.now : '');
  if (ending.on) { screen.quiet(); const g = ending.gaze; if (g.used && !memory.learned.look) { memory.learned.look = 1; remember(); } const say = rest.on && !pics.laid && hints.on && !memory.learned.look && rest.age > 1.2 && (lookT += dt) < 14; screen.under(!rest.on ? '' : pics.laid ? hand.now === 'touch' ? '{left right} Swipe {sink} Tap to keep one' : '{left right} Look {sink} Keep one' : say ? hand.now === 'pad' ? 'Right stick: look around' : mouse ? 'Hold the mouse button and drag to look around' : 'Drag to look around' : ''); return; } lookT = 0; hints.fog = state.fogGoal > 0; screen.tip(pics.slow || title.on && title.going < (title.long ?? 9) - 1.1 || now === places.sea && now.ride.airT > .12 && now.ride.air && hand.now === 'touch' ? null : hints.update(dt, now, keys.input(false), news));
  if (!title.on) { const l = now.names, s = now.ride.s; if (l) { let n = null; for (const q of l) if (q.at_m <= s + .5) n = q.name; if (n && title.since > 3.2) screen.place(n); const v = Math.max(3, now.ride.v), c = now.course.cross?.find(c => c.at_m > now.ride.s - 2 && c.at_m < now.ride.s + v * 1.25); if (c) screen.crossing(onSign(c.street)); } }
};
if (places.street) places.street.names = skate.stretches.map(q => ({at_m: q.at_m, name: q.name.split(',')[0].replace('The dune at Judah', 'Ocean Beach')})); for (const n of ['park', 'east', 'hill']) if (places[n]) places[n].names = places[n].course.stretches.map(q => ({at_m: q.at_m, name: q.name.split(',')[0].replace('Two windmills and the old railroad', 'The windmills').replace('Boathouse woods and the drop', 'The boathouse woods').replace('Out to the ocean', 'Ocean Beach')}));
today(state.day); picture.setFog(state.fogGoal); evening(state.hour ?? 5); enter(now.name, LOOP ? LOOP[0] : Q.has('at') ? lift(now.course, +Q.get('at')) : now.from); mark('entered');
if (TITLE) picture.rush(true); if (SOLO) { await picture.each(() => frame(1e-4), (k, n) => { if (ONE) screen.loading('built', k / n); }, ONE); await picture.built((k, n) => screen.loading('built', k / n), 75e3); mark('built'); } if (TITLE) openTitle(memory.who); for (let i = 0; i < 4; i++) { frame(1 / 60); await breathe(); } mark('drawn');
// behind the still picture everything is drawn once: every kind of mesh, the sea with its own passes, the fog with its rings of light. After that nothing is built any more
const warm = async () => {
  const was = now.name, tick = breathe, fog = state.fogGoal; if (sea) { sea.show(true); sea.water.update(picture.renderer, picture.camera); sea.show(false); await tick(); }   /* the two computations of the wave: the title would send the pictures back to the street */
  if (SOLO) { const all = []; scene.traverse(o => { if (o.isMesh) all.push(o); }); lean(all); street.beach = null; { const {width, height} = landT.image; landT.image = {width, height}; } if (!TESTS) await ease.choose(() => frame(1e-4), picture.queue); pics.ready(canvas); cut.ready(canvas); return; }   // the light version: its programs are all there already
  if (picture.jobs) { await picture.warm(() => frame(1e-4), (k, n) => screen.loading('ordered', k / n)); mark('ordered'); await picture.built((k, n) => screen.loading('built', k / n)); picture.rush(false); mark('built'); }   // order every program, wait for all of them together
  await picture.warm(() => frame(1e-4), (k, n) => screen.loading('warm', k / n)); state.fogGoal = 1; picture.setFog(1); for (let i = 0; i < 2; i++) { frame(1e-4); await tick(); } state.fogGoal = fog; picture.setFog(fog); now = places[was]; sea?.show(was === 'sea'); frame(1e-4); if (!TESTS) await ease.choose(() => frame(1e-4), picture.queue);   /* how sharp and how full the picture may be on this computer */
  pics.ready(canvas); cut.ready(canvas); await tick();
};
if (REAL || Q.has('warm')) { await warm(); mark('warm'); }
if (REAL) {
  if (TITLE) openTitle(memory.who); else {   // the light version: everything is there, and the ride begins when somebody presses Ride. What was changed in the menu in the meantime counts
    screen.wait.done(); mark('ready'); const m = (await DOOR?.picked())?.at; if (state.day !== memory.day || (skyOf(state.day) === 'fog') !== !!state.fogGoal) { today(memory.day); picture.setFog(state.fogGoal); evening(state.hour ?? 5); } wear(memory.rider);
    if (m && places[m.place]) jump(m); else enter(now.name, now.from, {v: 0}); if (now.name === 'sea' && !m) now.ride.waits = false; title.since = 99; screen.quiet(); screen.name(false); document.body.classList.remove('starting'); document.body.classList.add('riding'); start.close();
  }
  frame(1 / 60); const was = DOOR?.opened(); if (DOOR) { Object.assign(keys, {act, any: anyKey}); Object.assign(start, {pick: HANDS.pick, go: HANDS.go, links: [HANDS.places, HANDS.scores, HANDS.list, HANDS.settings, HANDS.about]}); Object.assign(pause, {apply: PAUSE.apply, go: PAUSE.go}); pause.apply(memory.set); moves.leave = back1(2); Object.assign(marks, {leave: back1(1), go: goThere}); board.leave = () => { back1(3)(); if (rest.on) rest.fits(); }; if (TITLE) tell(); }
  screen.open(); mark('open'); globalThis.__opened?.(); if (TITLE && was) { if (was.at) goThere(was.at); else leave(); }   // somebody pressed Ride, or picked a landmark, before the game was ready
}
window.__game = {
  fingers,
  /** where somebody is, for a new start at the same place */
  where: () => ({ride: {east: 'park', hill: 'park'}[now.name] ?? now.name, at: title.on || ending.on ? undefined : {place: now.name, at: Math.max(0, told.of(now).ride.s)}}),
  ready: true, ease, players: {visitor, visitorAtSea}, news, rest, goOn, nextRide, start, choose, tell, wear, told, cut, trip, across, yard, ends, seen, moments, finds, settle, sit, stops, keyOf, seaLine, pics, pause, cards, moves, marks, book, board, jump, tuning, allTricks, names, box, halt, toLog, card, title, lights, screen, hints, memory, home, openTitle, leave, warm, reachU, world, beach, judah, folk, heard, street, ending, clock, picture, places, farTrees, follow, keys, sound, state, frame, land, glade, woods, far, begin, enter, STEP, THREE, spot, TOWER, scene, bus, sea, soak, get ride() { return now.ride; }, get runner() { return now.runner; }, get body() { return now.body; }, get course() { return now.course; },
  /** {place, at: meters of the world (park: 0 on the summit, 5804 at the log), d, v, hour, fog, view, cam: [x, y, z, look x, y, z, lens], player: 'nobody' | 'random' | 'inStep' | 'wild' | 'fast' | 'big', seed, run: seconds} */
  set(o = {}) { if (o.day !== undefined) today(o.day); if (o.place !== undefined && places[o.place] !== now) enter(o.place, o.at === undefined ? undefined : lift(places[o.place].course, o.at), {v: o.v ?? 8, d: o.d}); if (o.hour !== undefined) { state.hour = o.hour; if (o.hour !== null) evening(o.hour); } if (o.fog !== undefined) { state.fogGoal = o.fog; picture.setFog(o.fog); aimGaps(); } if (o.view !== undefined) state.view = o.view; if (o.loom !== undefined) state.loom = o.loom; if (o.cam !== undefined) state.cam = o.cam; if (o.player !== undefined) state.driver = o.player ? (now.ride.kind === 'surf' ? surfers : {nobody, random, inStep, wild, fast, big})[o.player](seeded(o.seed ?? 1)) : null; if (o.at !== undefined) begin(lift(now.course, o.at), {v: o.v ?? 8, d: o.d}); if (o.run) for (let i = 0; i < o.run * 60; i++) frame(1 / 60); else for (let i = 0; i < 3; i++) frame(1e-6); return this.report(); },
  /** n pictures of 1/60 s with these keys held */
  step(n = 1, held) { const was = state.driver; if (held) state.driver = () => held; for (let i = 0; i < n; i++) frame(1 / 60); state.driver = was; return this.report(); },
  draw(t) { picture.draw(t ?? state.t); },
  report: () => { const r = now.ride; return {place: now.name, t: +r.t.toFixed(3), s: +told.of(now).ride.s.toFixed(2), rides: +r.s.toFixed(2), d: +r.d.toFixed(2), y: +r.y.toFixed(3), v: +r.v.toFixed(2), mode: r.mode, air: r.air, still: r.still, flow: +r.flow.value.toFixed(3), hour: +picture.hour.toFixed(2), fog: +fogNow.f.toFixed(2), pose: now.body.name, drew}; },
};
/* The start screen is a home page, too, and may stand open for hours. It would keep a computer busier than a ride (144 % of a processor core against 117, December 30). So after half a minute without a touch it draws twenty pictures a second, after five minutes none, until somebody moves */
const DOZE = 30, SLEEP = 300; for (const n of ['pointermove', 'pointerdown', 'keydown', 'focus', 'resize']) addEventListener(n, () => { title.idle = 0; }, {passive: true});
const rests = gone => title.on && title.going < 0 && !title.drop && (title.idle > SLEEP || title.idle > DOZE && gone < .048);
if (!Q.has('manual')) { let last = 0; picture.renderer.setAnimationLoop(ms => { const t = ms / 1000, dt = last ? Math.min(.1, t - last) : 1 / 60; keys.poll(paged() || title.on && title.going < 0 || ending.on); if (!paged() && rests(t - last)) return; last = t; if (paged()) { if (!heard.paused) heard.paused = true; sound.update(dt, heard); if (redraw) { redraw = false; picture.draw(state.t); } return; } heard.paused = false; const t0 = performance.now(); frame(dt); if (!title.on || title.idle < DOZE) ease.watch(t0, picture.queue); });   /* (a picture that comes late on purpose says nothing about this computer) */ let redraw = false; addEventListener('resize', () => { redraw = true; }); }
