// THE PEOPLE of the Sunset, their dogs, and the cars that drive.
//   const folk = makeFolk(world)        world = {land, T, skate, park, glade, placed, lamps, spots, picture, scene}
//   folk.update(dt, w)                  before every picture; w is the same object the sound gets (see src/main.js: heard)
// Bodies and things are only noted at first; sculpt() makes them when everybody has a place. In the light version (shared/device.js) only the one ride gets people: choose() leaves out the other rides and about every second group.
// Three kinds of living things share the one table of joints in living.js: people (body.js + poses.js), beasts with joints of their own (animals.js, bikes), and still things whose corners already lie in the world.
import {R, rnd, clampTo} from '../shared/frame.js';
import {Shapes, person as sculpt, frameOf, CORNERS, JN, J, D} from './body.js';
import {LIGHT, ONLY, has} from '../shared/device.js';
import {rest, send, tilt, M, O} from './bones.js';
import {act, person0, GAIT, makeTrack, PERCH} from './poses.js';
import {Living, COLS, QUADS} from './living.js';
import {settlePlaces} from './places.js';
import {makeTraffic} from './traffic.js';
import {Fleet, Shade} from './fleet.js';
import {Glow} from './lights.js';
import {Aside} from './aside.js';
import {Q} from '../shared/base.js';
const {sin, cos, sqrt, max, min, abs, atan2, hypot, tan, atan, floor, PI} = Math, TAU = PI * 2, HELP = QUADS * 4;
const FAR = LIGHT ? 150 : 260, FADE = LIGHT ? 118 : 205, NEAR = LIGHT ? 9 : 30, MID = 28, DARK = 42, ROWS = LIGHT ? 90 : 120, SHOWS = LIGHT ? 60 : 130, near1 = (v, to, k) => v + (to - v) * k, ease = (a, b, x) => { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };

/** the corners of the things lie in the picture of shapes now: a hundred megabytes of small objects that nobody needs any more */
export const emptied = made => { for (const q of made.values()) q.solid.c = []; };
// the broad shade below somebody, by what he does: half its width, half its length, how dark. Under each shoe lies a smaller, darker one
const BELOW = {stand: [.42, .40, .30], taichi: [.55, .42, .30], crouch: [.40, .46, .42], walk: [.36, .52, .28], amble: [.36, .52, .28], jog: [.34, .50, .22], sit: [0, 0, 0]};

export class Folk {
  constructor(world) { this.world = world; this.shapes = null; /** which ride those belong to who are made now: 'street', 'park', 'log' (seen from street and sea), 'all' */ this.zone = 'street'; /** true: whoever is made now stays, also in the light version */ this.must = false; this.later = []; this.credit = .5; this.lastX = this.lastZ = 1e9; this.lastOn = true; this.people = []; this.beasts = []; this.stills = []; this.made = new Map(); this.bodies = new Map(); this.who = {}; this.daily = []; this.talks = []; this.barkers = []; this.brooms = []; this.cyclist = null; this.traffic = null; this.fleet = null; this.shade = null; this.parkedAt = null; this.crossings = []; this.strolls = null; this.aside = null; this.wings = null; this.day = -1; this.quick = 1; this.gap = 0; this.frame = 0; this.t = 0; }
  /** a person: spec for the body (body.js), pose = anything of person0() in poses.js, props = Solids that hang on the person's own free joints. kindly: 0 busy, 1 nods, 2 waves */
  add(spec, pose = {}, props = []) {
    const p = Object.assign(person0(), pose), body = this.body(spec); p.body = body; p.zone = this.zone; p.must = this.must; p.out = false; p.D = body.D; p.first = 0; p.hair = 0; p.rest = rest(body.D); p.fat = pose.fat ?? body.fat; p.hang = pose.hang ?? body.D[D.arms]; p.i = this.people.length; p.o = pose.o ?? rnd(p.i * 7 + 3) * 10;
    p.row = -1; p.things = props.map(s => this.solid(s)); p.kindly = pose.kindly ?? (rnd(p.i * 13 + 5) < .55 ? 2 : 1); if (p.kindly > 1 && !pose.waves && pose.tt === undefined && !pose.bike) { if (rnd(p.i * 17 + 3) < .32 && !(this.waved > p.i - 2)) this.waved = p.i; else p.kindly = 1; }   /* about one in four raises a hand, never both of a pair; the others nod and look (until December 30 more than half did it). Whoever has a story keeps the wave */
    p.since = 99; p.want = 0; p.smile = pose.smile ?? .2 + .5 * rnd(p.i * 3 + 1); p.spec = spec; p.gone = pose.gone ?? false; p.dist = 1e9; p.leash = null; p.lamp = null; p.lx = p.ly = p.lz = p.burn = 0; p.feet = new Float64Array(8); p.askX = p.askZ = 1e9; p.riseX = p.riseZ = 0; p.ground = null; this.people.push(p); return p;
  }
  /** the shape of whoever is built and dressed like that. Everybody who looks the same shares it */
  body(spec) { const {turn, list, no, ...look} = spec, key = JSON.stringify(look); let body = this.bodies.get(key); if (!body) this.bodies.set(key, body = {...frameOf(spec), spec, first: -1, hair: 0}); return body; }
  /** is there room for somebody on this way? The ride has to be built, and in the light version only about every second group is out. x, z: where, far: meters from the middle of the ride */
  takes(x, z, far = 0, zone = this.zone, must = this.must) {
    if (!LIGHT) return true; if (!this.here(zone, x, z)) return false; if (must) return true; const same = hypot(x - this.lastX, z - this.lastZ) < 3.4; this.lastX = x; this.lastZ = z; if (same) return this.lastOn;
    this.credit += far < (zone === 'street' ? 9.4 : 4.4) ? .60 : .38; this.lastOn = this.credit >= 1; if (this.lastOn) this.credit--; return this.lastOn;
  }
  /** is that place on the ride that is built? The bike ends on the road below the tower, among people of the street */
  here(zone, x, z) { if (!ONLY || zone === 'all') return true; if (zone === 'log') return ONLY !== 'park'; if (zone === 'park' || zone === 'east') return has(zone); if (has('street')) return true; if (!has('hill')) return false; const {way} = this.world.skate; for (let s = 0; s < 760; s += 6) if (abs(way.x[s] - x) + abs(way.z[s] - z) < 24) return true; return false; }
  /** the light version, when all have their places: who stays? A dog goes with the one who holds it, a chair or a garage with whoever is beside it */
  choose() {
    if (!LIGHT) return; const {people, beasts, stills} = this, gone = [], stay = []; this.lastX = 1e9; for (const p of people) { p.out ||= !(p.track && !p.free) && !this.takes(p.x, p.z, p.wide0 ?? 9, p.zone, p.must || p.free); (p.out ? gone : stay).push(p); }
    for (const p of gone) if (p.leash) p.leash.out = true; const near = (q, L, r) => L.some(p => (p.x - q.x) ** 2 + (p.z - q.z) ** 2 < r * r); for (const b of beasts) b.out ||= b.owner?.out || !this.here(b.zone, b.x, b.z) || !b.must && near(b, gone, 1.7) && !near(b, stay, 1.7); for (const q of stills) q.out = !this.here(q.zone, q.x, q.z) || !q.must && near(q, gone, 4) && !near(q, stay, 4);
    for (const p of stay) if (p.lamp?.out) p.lamp = stay.find(q => q.lamp === q && hypot(q.x - p.x, q.z - p.z) < 3) ?? null; const on = q => !q.out; this.people = stay; this.beasts = beasts.filter(on); this.stills = stills.filter(on); for (const k of ['talks', 'barkers', 'brooms']) this[k] = this[k].filter(on); this.crossings = this.crossings.filter(c => on(c.team[0])); if (this.strolls) this.strolls.list = this.strolls.list.filter(g => on(g.p)); if (this.cyclist?.person.out) this.cyclist = null;
  }
  /** all bodies and things into one list for the graphics chip, of exactly the right length: first the new things, then the new bodies of whoever is here */
  sculpt() {
    const {people, beasts, stills} = this, worn = new Set(), used = new Set(); for (const p of people) { worn.add(p.body); for (const q of p.things) used.add(q); if (p.lights) { worn.add(p.lights.body); for (const q of p.lights.things) used.add(q); } } for (const a of beasts) for (const q of a.things) used.add(q); for (const q of stills) used.add(q.it); if (!LIGHT) for (const q of this.made.values()) used.add(q);
    let n = 0; for (const q of used) if (q.first < 0) n += Math.ceil(q.solid.c.length / HELP) * HELP; for (const b of worn) if (b.first < 0) n += CORNERS; const s = this.shapes ??= new Shapes(0); s.grow(n);
    for (const q of used) if (q.first < 0) Object.assign(q, q.solid.into(s)); for (const b of worn) if (b.first < 0) Object.assign(b, sculpt(b.spec, s)); for (const q of stills) { q.first = q.it.first; q.count = q.it.count; } for (const p of people) { p.first = p.body.first; p.hair = p.body.hair; if (p.lights) { p.lights.first = p.lights.body.first; p.everyday.first = p.first; } }
  }
  /** a person who walks a closed way for ever: centers = the middle of every step (places.js: path), start 0..1 = where on it */
  walker(spec, gait, centers, ground, high = 'swing', props = [], pose = {}, start = 0) {
    const g = GAIT[gait], p = this.add(spec, {low: gait === 'jog' ? 'jog' : 'walk', high, ...pose}, props), S = p.D[D.size], {tr, mid, over} = makeTrack(centers, (gait === 'jog' ? .076 : .092) * S, ground, S, g.n); p.track = tr; p.mid = mid; p.over = over; p.ground = ground; p.gait = g.n; p.pace = pose.pace ?? g.pace / Math.sqrt(S); p.q0 = start * centers.length; p.x = mid[0]; p.y = tr[1]; p.z = mid[1]; const n = centers.length; let far = 0; for (let k = 0; k < n; k++) far = max(far, hypot(centers[k][0] - centers[0][0], centers[k][1] - centers[0][1])); p.reach = far; return p;
  }
  /** something with joints of its own: rest = where they are at rest, pose(a, t) writes them into bones.js */
  beast(parts, rest, pose, o = {}) { const a = Object.assign({x: 0, y: 0, z: 0, th: 0, o: rnd(this.beasts.length * 11 + 2) * 10, look: 0, lookYaw: 0, joy: .4, sniff: 0, pant: 0, size: 1, wide: 1, dist: 1e9, seesRider: true, before: null, flat: null, ground: null, askX: 1e9, askZ: 1e9, riseX: 0, riseZ: 0, zone: this.zone, must: this.must, out: false, shy: false, sh: null, off: 0, goal: 0, nx: 0, nz: 0, sink: 0, y0: 0, lamp: null}, o); a.things = parts.map(s => this.solid(s)); a.rest = rest; a.pose = pose; a.row = -1; a.i = this.beasts.length; a.gone = false; this.beasts.push(a); return a; }
  /** something that only stands there: its corners are already in the world. far: how far it is seen */
  still(solid, x, z, far = 160) { let low = 1e9, tall = 0, wide = 0; if (solid.c) { for (const c of solid.c) low = min(low, c.y); for (const c of solid.c) { tall = max(tall, c.y - low); if (c.y - low > .15 && c.y - low < 1.8) wide = max(wide, hypot(c.x - x, c.z - z)); } } const q = {x, z, far: LIGHT ? min(far, 110) : far, it: this.solid(solid), first: 0, count: 0, zone: this.zone, must: this.must, out: false, gone: false, wide, tall}; this.stills.push(q); return q; }   // wide, tall: for whoever has to go around it (aside.js)
  /** the same Solid is stored once, however many carry it */
  solid(s) { if (s.first !== undefined) return s; let k = this.made.get(s); if (!k) this.made.set(s, k = {solid: s, first: -1, count: 0}); return k; }
  /** the soft dark patch below somebody who stands, walks or rides. How the ground rises there is asked again only after a step */
  under(p, wide, long, darkness) {
    const g = p.ground; if (g) { const x = p.x, z = p.z; if (abs(x - p.askX) + abs(z - p.askZ) > .35) { p.askX = x; p.askZ = z; p.riseX = clampTo((g(x + .3, z) - g(x - .3, z)) / .6, -.35, .35); p.riseZ = clampTo((g(x, z + .3) - g(x, z - .3)) / .6, -.35, .35); } }
    if (wide) this.shade.add(p.x, p.y, p.z, p.th, wide, long, darkness, 0, p.riseX, p.riseZ);
  }
  /** the parked cars of the street get the same patch, if the lead wants it: folk.parked(world.skate) once, after makeFolk */
  parked(course) { const at = {}, L = []; for (const o of course.things) if (o.kind === 'car' || o.kind === 'double') { course.way.point(o.s, o.side, at); const w = o.side > 0 ? 1 : -1, fx = sin(at.th) * w, fz = -cos(at.th) * w, h = e => course.base(at.x + fx * e, at.z + fz * e, o.s), rise = (h(1.4) - h(-1.4)) / 2.8; L.push(at.x, (h(1.4) + h(-1.4)) / 2, at.z, atan2(fx, -fz), fx * rise, fz * rise); } this.parkedAt = Float64Array.from(L); }
  /** a small dark patch under each shoe; it goes pale as the foot is lifted. The places were noted when the pose was made (live) */
  shoes(p) { const f = p.feet, sx = p.riseX, sz = p.riseZ, sits = p.low === 'sit'; for (let k = 0; k < 8; k += 4) { const x = f[k], z = f[k + 2], ground = sits ? f[k + 1] : p.y + sx * (x - p.x) + sz * (z - p.z), k1 = 1 - max(0, f[k + 1] - ground) / .13; if (k1 > .05) this.shade.add(x, ground, z, p.th, .125, .25, .74 * k1, 0, sits ? 0 : sx, sits ? 0 : sz); } }
  /** where the soles are now, after a pose: from the ankle and toe joints */
  soles(p) { const c = cos(p.th), s = sin(p.th), h = p.D[D.size], f = p.feet; for (let k = 0; k < 2; k++) { const a = (k ? J.ftR : J.ftL) * 3, b = (k ? J.toR : J.toL) * 3, x = (O[a] + O[b]) / 2, z = (O[a + 2] + O[b + 2]) / 2; f[k * 4] = p.x - c * x + s * z; f[k * 4 + 1] = p.y + min(O[a + 1] - .088 * h, O[b + 1] - .021 * h); f[k * 4 + 2] = p.z - s * x - c * z; } }
  /** the hollow of the hand that somebody holds out for a child: between the palm and the rolled fingers. leads: 1 the left one, -1 the right one */
  palm(p) { const j = p.leads > 0 ? J.haL : J.haR, k = j * 3, m = j * 9, q = p.D[D.hand], a = -p.leads * .029 * q, b = -.080 * q, x = O[k] + M[m] * a + M[m + 3] * b, y = O[k + 1] + M[m + 1] * a + M[m + 4] * b, z = O[k + 2] + M[m + 2] * a + M[m + 5] * b, c = cos(p.th), s = sin(p.th); p.hx = p.x - c * x + s * z; p.hy = p.y + y; p.hz = p.z - s * x - c * z; }
  /** a child on somebody's shoulders sits where his neck is just now */
  neck(p) { const k = J.neck * 3, q = p.carries, c = cos(p.th), s = sin(p.th), x = O[k], z = O[k + 2] - .07 * p.D[D.size]; q.x = p.x - c * x + s * z; q.z = p.z - s * x - c * z; q.y = p.y + O[k + 1] + .045 - PERCH; q.th = p.th; }
  /** stand somewhere: x, z in the world, th compass radians. The feet find the ground, also on a slope */
  place(p, x, z, th, ground, y = ground(x, z)) { p.x = x; p.z = z; p.th = th; p.y = y; p.ground = ground; const c = cos(th), s = sin(th), g = (a, b) => ground(x - c * a + s * b, z - s * a - c * b) - y, soft = v => clampTo(v, -.12, .12); p.fl = soft(g(.1, .1)); p.fr = soft(g(-.1, .1)); p.pl = -atan2(soft(g(.1, .2)) - soft(g(.1, -.06)), .26); p.pr = -atan2(soft(g(-.1, .2)) - soft(g(-.1, -.06)), .26); return p; }
  /** after the last person and thing: everything goes to the graphics card */
  ready() {
    for (const p of this.people) if (!p.track && !p.waves) { let near = 1.3, left = 0; for (const q of this.people) if (q !== p && !q.track) { const dx = q.x - p.x, dz = q.z - p.z, e = dx * dx + dz * dz; if (e < near && e > .01) { near = e; left = -cos(p.th) * dx - sin(p.th) * dz; } } const out = left > 0 ? -1 : 1; if (left && !(p.things.length && p.side === out)) p.waves = out; }   // the hand that is not beside the neighbor, if it is free
    this.shade = new Shade(); this.glow = new Glow(); const life = this.life = (this.sculpt(), new Living(this.shapes, ROWS, LIGHT ? {near: 6, far: 24, plain: ROWS, dark: ROWS, things: 110} : {near: 34, far: 60, things: 260})); this.free = Int16Array.from({length: ROWS - 1}, (_, i) => ROWS - 1 - i); this.nFree = ROWS - 1; for (const p of this.people) p.way = null; if (has('east')) this.store = {shapes: this.shapes, made: this.made, bodies: this.bodies}; else emptied(this.made); this.shapes = this.made = this.bodies = null;   /* store: for the people beyond the lake, who wear the same things (guests.js); they let it go */
    for (let j = 0; j < JN; j++) { const o = j * 12; life.joints[o] = life.joints[o + 5] = life.joints[o + 10] = 1; }   // row 0: unit joints for all that stands still
  }
  /** in view, with room to the sides for long shadows? gives the distance or -1, and hands out a row */
  seen(a, far) {
    // whoever is not drawn walks on all the same: without this he would still be where he was last seen. Cars look at these places too
    if (a.row < 0) { if (a.track && !a.free) { const m = a.mid, n = m.length >> 1, k = floor(a.q0 + this.t * a.pace), i = ((k % n) + n) % n << 1; a.x = m[i]; a.z = m[i + 1]; } else if (a.owner) { a.x = a.owner.x; a.z = a.owner.z; } }
    const dx = a.x - this.cx, dy = a.y - this.cy, dz = a.z - this.cz, d2 = dx * dx + dy * dy + dz * dz; if (a.gone || d2 > far * far) return this.drop(a); const ahead = dx * this.fx + dz * this.fz, side = abs(dx * this.fz - dz * this.fx), d = sqrt(d2); if (d > 14 && (ahead < -6 || side > max(ahead, 0) * this.wide + 10)) return this.drop(a);
    a.fresh = false; if (a.row < 0) { if (!this.nFree) return -1; a.row = this.free[--this.nFree]; a.fresh = true; } a.dist = d; return d;
  }
  drop(a) { if (a.row > 0) { this.free[this.nFree++] = a.row; a.row = -1; } a.dist = 1e9; return -1; }
  show(a) { const {things} = this.life; for (let k = 0; k < a.things.length; k++) { const q = a.things[k]; for (let c = 0; c < q.count; c++) things.add(a.row, q.first + c * HELP); } }
  update(dt, w) {
    const {life, people, beasts, stills} = this, cam = w.camera, e = cam.matrixWorld.elements, S = w.S, t = this.t = w.t; this.frame++; this.cx = cam.position.x; this.cy = cam.position.y; this.cz = cam.position.z; let fx = -e[8], fz = -e[10]; const fl = hypot(fx, fz) || 1; this.fx = fx / fl; this.fz = fz / fl; this.wide = tan(atan(tan(cam.fov * R / 2) * cam.aspect) + .06); this.dt = min(.1, dt); this.S = S; this.quick = max(1, (w.ride?.v ?? 0) / 8); life.begin(); this.shade.begin(); this.glow.begin(); if ((w.day ?? 0) !== this.day) { this.day = w.day ?? 0; for (const f of this.daily) f(this.day); }
    for (let i = 0; i < this.crossings.length; i++) this.crossings[i].update(this.dt, w); this.wonders?.update(this.dt, w); this.strolls?.update(this.dt, w); this.aside?.update(this.dt, w); this.wings?.update(this.dt, w); const {neighbor, band} = this.who; if (neighbor) neighbor.follow(this.dt, w); if (band) { const log = w.ride?.mode === 'log' ? w.ride.log : null; band.where(w.place ?? 'street', w.S?.s ?? 0); band.mist = w.fog ?? 0; band.told = this.loud?.garage.beat ?? null; band.plays = band.dune ? log && log.t > 14 && log.name === 'log' ? 1 : 0 : log && w.hour < 2.7 && w.hour > 1.83 ? 0 : 1; band.step(this.dt); }   /* on the dune they begin when he has sat for a while, and stop when he rides on */
    if (this.traffic) { this.traffic.update(dt, w); if (this.cyclist) this.cycle(this.traffic.bike, this.dt); }
    for (let i = 0; i < people.length; i++) { const p = people[i], d = this.seen(p, FAR); if (d < 0) continue; if (LIGHT) { const every = d < 14 ? 1 : d < 34 ? 2 : 4, {near, far, plain, dark} = life; if (p.fresh || (this.frame + i) % every === 0) { this.gap = every; this.live(p, t, d); } (d < NEAR && near.n < near.cap ? near : d < MID && far.n < far.cap ? far : plain).add(p.row, p.first); if (d < DARK) dark.add(p.row, p.first); } else { if (p.fresh || d < 42 || (this.frame + i) % 3 === 0) this.live(p, t, d); (d < NEAR ? life.near : life.far).add(p.row, p.first); } if (d < (p.lamp === p ? 215 : SHOWS)) this.show(p); if (p.lamp === p) this.glow.add(p.lx, p.ly, p.lz, p.burn * (d > FADE ? (FAR - d) / (FAR - FADE) : 1), p.y, p.riseX, p.riseZ); if (d < 75) { const k = BELOW[p.low]; if (k) { if (!p.up) this.under(p, k[0], k[1], k[2]); this.shoes(p); } } }
    for (let i = 0; i < beasts.length; i++) { const a = beasts[i], d = this.seen(a, LIGHT ? min(a.far ?? 170, 120) : a.far ?? 170); if (d < 0) continue; if (a.fresh || d < (LIGHT ? 26 : 50) || (this.frame + i) % 3 === 0) this.stir(a, t, d); this.show(a); if (d < 75 && a.flat) this.under(a, a.flat[0], a.flat[1], a.flat[2]); }
    for (let i = 0; i < stills.length; i++) { const q = stills[i], dx = q.x - this.cx, dz = q.z - this.cz, d2 = dx * dx + dz * dz; if (q.gone || d2 > q.far * q.far) continue; const ahead = dx * this.fx + dz * this.fz, side = abs(dx * this.fz - dz * this.fx); if (d2 > 200 && (ahead < -8 || side > max(ahead, 0) * this.wide + 12)) continue; for (let c = 0; c < q.count; c++) life.things.add(0, q.first + c * HELP); if (q.flat && d2 < 5600) this.shade.add(q.x, q.y, q.z, q.th, q.flat[0], q.flat[1], q.flat[2], 1, 0, 0); }
    life.end(); { const q = this.parkedAt; if (q) for (let i = 0; i < q.length; i += 6) { const dx = q[i] - this.cx, dz = q[i + 2] - this.cz; if (dx * dx + dz * dz < 5600 && dx * this.fx + dz * this.fz > -5) this.shade.add(q[i], q[i + 1], q[i + 2], q[i + 3], 1.16, 2.62, .8, 1, q[i + 4], q[i + 5]); } } this.fleet?.update(this.cx, this.cz, this.fx, this.fz, this.shade); this.shade.end(); this.glow.end(); if (this.frame % 6 === 0) this.voices(w);
  }
  /** the cyclist of traffic.js is drawn like everybody else: somebody on a bike */
  cycle(q, dt) {
    const {person: p, bike: b} = this.cyclist; p.gone = b.gone = !q.on; if (!q.on) return; p.x = b.x = q.x; p.y = b.y = q.y; p.z = b.z = q.z; p.th = b.th = q.th; p.slope = b.slope = -q.slope; b.turned = q.roll; b.steer = q.steer; p.crank = b.crank = q.roll * .36; p.foot += ((q.v < .4 ? 1 : 0) - p.foot) * (1 - Math.exp(-dt * 6)); p.lean = b.lean = 0;
  }
  /** the nearest of a list that is out tonight goes into a place of world.spots */
  nearest(list, spot, far, up, on) { const S = this.S; let best = far * far, q = null; for (let i = 0; i < list.length; i++) { const o = list[i]; if (o.gone) continue; const e = (o.x - S.x) ** 2 + (o.z - S.z) ** 2; if (e < best) { best = e; q = o; } } spot.on = on && q !== null; if (q) { spot.x = q.x; spot.y = q.y + up; spot.z = q.z; } }
  /** what one hears of all this: the nearest who talk, a dog that barks, the broom, the neighbor's bike. The sound module reads world.spots */
  voices(w) { const L = this.loud, on = !w.place || w.place === 'street', park = w.place === 'park', n = this.who.neighbor; if (!L) return; this.nearest(this.talks, L.voices, park ? 48 : 85, 1.45, on || park); this.nearest(this.barkers, L.dog, 70, .5, on || park); this.nearest(this.brooms, L.broom, 45, .1, on); const g = L.garage, h = this.who.band, log = w.ride?.mode === 'log' ? w.ride.log : null; g.on = on && !h.dune; g.stage = h.dune && log?.name === 'log' ? h.plays ? 2 : 1 : 0; g.x = h.x; g.y = h.y + 1; g.z = h.z; const q = L.neighbor, b = n.bike; q.on = on && !b.gone && n.v > .3; q.x = b.x; q.y = b.y + .5; q.z = b.z; q.v = n.v; }
  /** how the rider lies to somebody: turns the head, and once in a passing a hand goes up or the chin. 19 and 14 m are for 8 m/s; whoever comes faster is seen from further away (this.quick), so a wave always has its two seconds */
  notice(p, dt) {
    const S = this.S, dx = S.x - p.x, dz = S.z - p.z, d = hypot(dx, dz) || 1; let y = p.th - atan2(dx, -dz); y -= TAU * Math.round(y / TAU); const sees = d < (p.sees ?? 19) * this.quick && abs(y) < 2.3 && !p.blind, k = 1 - Math.exp(-dt * (sees ? 5 : 1.8)); p.want = sees ? 1 : 0; p.look = near1(p.look, p.want, k); if (p.greet > 0 && p.D) p.palmYaw = p.th - atan2((S.x + this.cx) / 2 - p.x, p.z - (S.z + this.cz) / 2); if (sees || p.look < .02) { p.lookYaw = clampTo(y, -1.9, 1.9); p.lookPitch = -atan((S.y + 1.45 - p.y - (p.eyeUp ?? 1.5)) / d); }
    if (d < (p.hails ?? 14) * this.quick && p.since > 9 && sees) p.since = 0; else p.since += dt; return d;
  }
  /** one person, now */
  live(p, t, d) {
    const J4 = this.life.joints, dt = p.fresh ? 1 : this.dt * (this.gap || (d < 42 ? 1 : 3)); if (p.track) p.q = p.q0 + t * p.pace; if (p.each) p.each(p, t, dt);
    if (d < 60) { this.notice(p, dt); const s = p.since; p.greet = p.kindly > 1 ? ease(.10, .55, s) * (1 - ease(1.7, 2.4, s)) : 0; p.waveT = s; p.nod = p.kindly ? ease(.15, .35, s) * (1 - ease(.40, .75, s)) * .8 : 0; } else { p.look = p.greet = p.nod = 0; p.since = 99; }
    if (p.glad < 3) { p.glad += dt; if (!p.busy) { p.cheer = ease(.10, .40, p.glad) * (1 - ease(1.5, 2.2, p.glad)); p.arms = p.things.length || p.leash || p.high === 'lead' ? p.waves || -p.side : 0; } }   // a big jump was landed (aside.js)
    act(p, t); if (p.leads) this.palm(p); if (p.carries) this.neck(p); if (d < 80) this.soles(p); if (p.slope) tilt(p.slope); const size = d > FADE ? max(.02, 1 - (d - FADE) / (FAR - FADE)) : 1; send(p, p.rest, J4, p.row, COLS, 0, JN, size);
    const o = (p.row * COLS + JN * 3) * 4, b = t / 3.7 + p.o, f = (b - floor(b)) * 3.7; J4[o] = f < .16 ? sin(f / .16 * PI) : 0; J4[o + 1] = clampTo(p.lookYaw * p.look, -1, 1); J4[o + 2] = p.smile + p.look * .5; J4[o + 3] = p.hair; J4[o + 7] = 0; if (p.lamp) this.shine(p, p.lamp, o, t); if (p.leash) this.tie(p);
  }
  /** the paper lantern p carries hangs at his joint B: it lights him, the ground, and whoever has it as his lamp too (a child at somebody's hand) */
  shine(p, l, o, t) { const J4 = this.life.joints; if (l === p) { const b = (p.row * COLS + J.B * 3) * 4; p.lx = J4[b + 3]; p.ly = J4[b + 7] - .20; p.lz = J4[b + 11]; p.burn = 1 + .05 * sin(t * 7.3 + p.o * 4) + .035 * sin(t * 12.7 + p.o * 9); } else if (l.row < 0) return; J4[o + 4] = l.lx; J4[o + 5] = l.ly; J4[o + 6] = l.lz; J4[o + 7] = l.burn; }
  /** the free joint B of a person goes to the collar of the dog */
  tie(p) { const a = p.leash, o = (p.row * COLS + J.B * 3) * 4, q = this.life.joints; q[o] = q[o + 5] = q[o + 10] = 1; q[o + 1] = q[o + 2] = q[o + 4] = q[o + 6] = q[o + 8] = q[o + 9] = 0; if (a.cx === undefined) { a.cx = p.x + sin(p.th) * 1.2; a.cy = p.y + .4; a.cz = p.z - cos(p.th) * 1.2; } q[o + 3] = a.cx; q[o + 7] = a.cy; q[o + 11] = a.cz; }
  stir(a, t, d) {
    const far = LIGHT ? min(a.far ?? 170, 120) : a.far ?? 170; a.fast = a.fresh ? 1 : d < (LIGHT ? 26 : 50) ? this.dt : this.dt * 3; if (a.each) a.each(a, t, a.fast, this.S); if (a.seesRider && d < 60) this.notice(a, a.fast); else a.look = 0; a.pose(a, t); if (a.slope) tilt(a.slope); send(a, a.rest, this.life.joints, a.row, COLS, 0, JN, (d > far * .8 ? max(.02, 1 - (d - far * .8) / (far * .2)) : 1) * a.size); const o = (a.row * COLS + JN * 3) * 4; this.life.joints[o + 7] = 0; if (a.lamp) this.shine(a, a.lamp, o, t);
    if (a.collar) { const c = cos(a.th), s = sin(a.th), k = a.collar * 3; a.cx = a.x - c * O[k] + s * O[k + 2]; a.cy = a.y + O[k + 1]; a.cz = a.z - s * O[k] - c * O[k + 2]; }
  }
}
export function makeFolk(world) {
  const folk = world.folk = new Folk(world); if (Q.get('folk') === 'none') { folk.ready(); return folk; }   // ?folk=none: an empty street, to see what the people cost
  settlePlaces(folk, world); folk.choose(); const spot = kind => { const q = {x: 0, y: 0, z: 0, on: false, kind, v: 0}; world.spots.set(kind, q); return q; }; folk.loud = {voices: spot('voices'), dog: spot('dog'), broom: spot('broom'), neighbor: spot('neighbor'), garage: spot('garage')};
  if (has('street')) { folk.traffic = makeTraffic(folk, world); folk.fleet = new Fleet(folk.traffic.cars); } folk.aside = new Aside(folk, world); folk.ready(); return folk;
}
