// WHAT THE WORLD DOES: the ocean, wind, leaves, birds, the city behind the hills, the horn in the fog, and everything that other parts of the game put into w.spots. The ear is w.camera.
import {Dial, Loop, Voices, clamp, ss, glide} from './mix.js';
import {westOf, northOf, W, D3, N3, AVE, rnd} from '../shared/frame.js';
import {coverAt} from '../shared/canopy.js';
import {X3, S3} from '../sea/shape.js';
import {close as drawn} from '../rules/surf-ride.js';
const {abs, min, max, sqrt, floor, random, sin} = Math, near = (a, b) => a + (b - a) * random(), any = A => A[floor(random() * A.length)];
// a slow wander between 0 and 1: the wind of this evening, the same for the ear, the leaves and the chimes
const wander = (t, k) => { const i = floor(t), u = t - i, a = rnd(i * 7 + k), b = rnd(i * 7 + 7 + k); return a + (b - a) * u * u * (3 - 2 * u); };
const BREAKERS = 1850, HORN = [1100, 60, -6700];                                            // where the waves fall, meters west of 33rd Avenue; the middle of the Golden Gate Bridge
// THINGS THAT MAKE A NOISE BY THEMSELVES. reach: how far one can hear them, ref: up to here they are as loud as they get; loops go on, one is a single sound that comes again every so many seconds
//   loops: [sound, loudness(v), speed(v)]      one: sound, loud, every: [from, to] seconds, rate
const KINDS = {
  train: {reach: 450, ref: 15, loops: [['rail', v => .48 * ss(.1, 9, v), v => .62 + .045 * v], ['motor', v => .15 * ss(.2, 2.5, v) * (1.15 - .035 * v), v => clamp(v / 8, .12, 1.7)], ['mains', () => .075, () => 1]]},
  bus: {reach: 240, ref: 9, loops: [['car', v => .20 * ss(.3, 9, v), v => .60 + .02 * v], ['motor', v => .26 * ss(.1, 1.8, v) * (1.1 - .03 * v), v => clamp(v / 9, .14, 1.4)], ['mains', () => .075, () => .82]]},
  car: {reach: 130, ref: 7, loops: [['car', v => .05 + .42 * ss(.5, 12, v), v => .72 + .03 * v]], one: 'honk', loud: .12},
  neighbor: {reach: 55, ref: 5, loops: [['knob', v => .16 * ss(.5, 8, v), v => v / 8], ['chain', v => .035 * ss(1, 5, v), () => .9]], one: 'slap', loud: .06},
  voices: {reach: 85, ref: 5, loops: [['voices', () => .24, () => 1]]}, market: {reach: 420, ref: 40, dull: 1100, loops: [['voices', () => .13, () => .97], ['city', () => .16, () => 1.25]]},
  windmill: {reach: 130, ref: 12, loops: [['mill', v => .24, v => .9]]}, flutter: {reach: 110, ref: 9, loops: [['flutter', () => .22, () => 1]]}, waterfall: {reach: 95, ref: 7, loops: [['foam', () => .20, () => .78], ['rush', () => .22, () => .7]]},
  dog: {reach: 120, ref: 9, one: 'bark', loud: .24, every: [.42, 4.5]}, bison: {reach: 85, ref: 9, one: 'bison', loud: .34, every: [7, 19]}, boat: {reach: 110, ref: 8, one: 'oar', loud: .22, every: [2.5, 3.1]}, sealion: {reach: 520, ref: 40, one: 'sealion', loud: .20, every: [9, 28]},
  raven: {reach: 160, ref: 12, one: 'raven', loud: .17, every: [9, 30]}, gull: {reach: 200, ref: 14, one: 'gull', loud: .13, every: [6, 20]}, sparrow: {reach: 110, ref: 9, one: 'sparrow', loud: .085, every: [6, 14]}, frog: {reach: 150, ref: 12, one: 'frog', loud: .10, every: [.25, 1.1], shy: 42}, broom: {reach: 45, ref: 5, one: 'brush', loud: .11, every: [1.1, 1.5], rate: .8},
  pelican: {reach: 70, ref: 7, one: 'wings', loud: .16, every: [5, 11]}, seal: {reach: 45, ref: 4, one: 'breath', which: 1, loud: .11, every: [5, 13], rate: 1.25},
  // beyond the lake: a fountain, the basin in the tea garden with its bamboo, somebody on roller skates, the bells of the carousel
  fountain: {reach: 90, ref: 8, loops: [['foam', () => .30, () => .9], ['rush', () => .16, () => .82]]}, basin: {reach: 55, ref: 8, loops: [['trickle', () => .26, () => 1]], one: 'bamboo', loud: .34, every: [9, 20]}, skates: {reach: 60, ref: 6, loops: [['silk', v => .34 * ss(.3, 4, v), v => .8 + .07 * v], ['hum', v => .12 * ss(.3, 4, v), v => .5 + .12 * v]], one: 'brush', loud: .07, every: [.8, 1.5], rate: 1.5}, bells: {reach: 115, ref: 11, chimes: true, steady: true, loud: .28},
  chimes: {reach: 60, ref: 5, chimes: true, loud: .075}, fiddle: {reach: 170, ref: 16, fiddle: true, loud: .85}, garage: {reach: 0, ref: 9},
};
// other names for the same things
for (const [name, like] of Object.entries({'bike neighbor': 'neighbor', bike: 'neighbor', 'rowing boat': 'boat', 'sea lion': 'sealion', 'sea lions': 'sealion', 'wind chimes': 'chimes', chime: 'chimes', kite: 'flutter', paraglider: 'flutter', flag: 'flutter', murmur: 'voices', people: 'voices', ravens: 'raven', gulls: 'gull', frogs: 'frog', pelicans: 'pelican', skater: 'skates', 'roller skater': 'skates', carousel: 'bells'})) KINDS[name] = KINDS[like];
// what stands beyond the lake and makes a noise by itself: name, kind, where in the world, from where to where on that ride (rules/east.js) one asks for it, and how loud
const BEYOND = [['the garden', 'basin', 1949, -1238, 500, 680], ['fountain 1', 'fountain', 2095, -1258, 640, 880], ['fountain 2', 'fountain', 2132, -1290, 680, 930, 1.6], ['fountain 3', 'fountain', 2167, -1323, 740, 970], ['the carousel', 'bells', 2972, -1000, 2230, 2450]];
const FANS = {x0: 3112, x1: 3200, z0: -906, z1: -862};                                      // the grass between the track and the stage, full of people
export class World {
  constructor(desk) {
    const d = this.desk = desk, bed = (name, f, tau) => { const p = d.pan(0, d.world), low = d.filter('lowpass', f, .6, 0, p), l = new Loop(d, name, low, tau); return Object.assign(l, {dull: new Dial(d, low.frequency, f, .5, .03), side: new Dial(d, p.pan, 0, .25, 0, .015)}); };
    this.beds = {surf: bed('surf', 900, .8), wind: bed('wind', 600, .25), leaves: bed('leaves', 5200, .5), city: bed('city', 2400, 1.5), crickets: bed('crickets', 4200, 1.5), crush: bed('crush', 3000, .25), fizz: bed('foam', 5000, .25), crowd: bed('crowd', 2400, .4)}; this.fans = new Voices(d, 12, d.points); this.fan = {at: 0, next: 0, cheer: 0, met: false, trick: false, best: false}; this.joy = 0; this.still = BEYOND.map(([name, kind, x, z, from, to, loud = 1]) => ({name, kind, x, z, y: 0, from, to, loud, on: false})); this.wave = 0; this.beyond = -200;
    this.waves = new Voices(d, 4, d.world); this.things = new Voices(d, 14, d.points); this.own = new Map(); this.band = null; this.x = this.y = this.z = 0; this.rx = 1; this.rz = 0; this.fx = 0; this.fz = -1; this.n = 0; this.t = 0; this.far = this.side = this.back = 0; this.open = 1; this.gust = .4; this.place = ''; this.horn = 0;
    this.next = {wave: 0, raven: 6, gull: 5, sparrow: 4, parrots: 40, owl: 22, frog: 0, drip: 0}; this.lines = Array.from({length: 8}, () => { const pan = d.pan(0, d.points), low = d.filter('lowpass', 8000, .55, 0, pan), g = d.gain(0, low); return {g, spot: null, left: 0, src: [], level: new Dial(d, g.gain, 0, .08), dull: new Dial(d, low.frequency, 8000, .12, .04), side: new Dial(d, pan.pan, 0, .06, 0, .01), vol: [0, 1, 2].map(() => new Dial(d, null, 0, .12)), pace: [0, 1, 2].map(() => new Dial(d, null, 1, .12, .004)), nodes: [0, 1, 2].map(() => d.gain(1, g))}; }); this.lines.forEach(l => l.vol.forEach((v, i) => { v.p = l.nodes[i].gain; }));
    this.ghost = {x: 0, y: 0, z: 0, on: false, kind: 'train', v: 0}; this.spot = (o, name) => this._spot(o, name); this.trains = 0; this.w = null;
  }
  enter(place) { if (place === this.place) return; this.place = place; const want = {street: ['surf', 'wind', 'leaves', 'city', 'crickets'], park: ['surf', 'wind', 'leaves', 'city', 'crickets'], sea: ['surf', 'wind', 'crush', 'fizz']}[place] ?? []; for (const k in this.beds) want.includes(k) ? this.beds[k].run() : this.beds[k].rest(); }
  // where something is, as the ear hears it: far in meters, side -1..1, back 1 behind the head
  hear(x, y, z) { const a = x - this.x, b = y - this.y, c = z - this.z, h = sqrt(a * a + c * c) + .5; this.far = sqrt(h * h + b * b); this.side = clamp((a * this.rx + c * this.rz) / h * (this.far / (this.far + 3.5)) * .92, -1, 1); this.back = -(a * this.fx + c * this.fz) / h; this.hidden = this.place === 'street' && abs(northOf(x, z) - this.north) > 42 ? 1 - this.open : 0; }
  loudAt(ref) { return 1 / (1 + (max(0, this.far - ref * .35) / ref) ** 1.25) * (1 - .9 * this.hidden); }
  dullAt(top = 9000) { return top / (1 + this.far / 105) * (1 - .4 * this.fog) * (this.back > 0 ? 1 - .3 * this.back : 1) * (1 - .62 * this.hidden); }

  update(dt, w) {
    const E = w.camera.matrixWorld.elements, d = this.desk, h = sqrt(E[0] * E[0] + E[2] * E[2]) || 1, f = sqrt(E[8] * E[8] + E[10] * E[10]) || 1; this.x = E[12]; this.y = E[13]; this.z = E[14]; this.rx = E[0] / h; this.rz = E[2] / h; this.fx = -E[8] / f; this.fz = -E[10] / f; this.fog = w.fog; this.t += dt; this.w = w; this.dt = dt; if (w.place !== this.place) this.enter(w.place); this.n++;
    this.west = westOf(this.x, this.z); this.north = northOf(this.x, this.z); if (this.n % 5 === 1) this.slowly(w, dt * 5); if (w.place === 'sea') this.breaks(dt, w); if (this.n % 3 === 0) { this.follow(this.things); this.follow(this.waves); this.follow(this.fans); this.trains = 0; w.spots?.forEach(this.spot); this.train(w); this.corners(w); }
  }
  // sounds that hang in the world stay where they are while the ear moves on
  follow(V) { const d = this.desk, A = V.all; for (let i = 0; i < A.length; i++) { const v = A[i]; if (!v.far || v.until <= d.now) continue; this.hear(v.x, v.y, v.z); v.g.gain.setTargetAtTime(v.loud * this.loudAt(v.far), d.now, .06); v.pan.pan.setTargetAtTime(this.side * v.wide, d.now, .06); v.low.frequency.setTargetAtTime(this.dullAt(v.dull), d.now, .1); } }
  // a single sound at a place in the world. wide: something broad (a crowd) does not go all the way to one side
  at(V, name, loud, x, y, z, ref, {rate = 1, top = 9000, which = -1, when = 0, wide = 1} = {}) { this.hear(x, y, z); const v = V.play(name, loud * this.loudAt(ref), when, rate, this.side * wide, this.dullAt(top), which); if (v) { v.x = x; v.y = y; v.z = z; v.loud = loud; v.far = ref; v.dull = top; v.wide = wide; } return v; }

  // how much wood is around the ear, 0 to 1. The trail runs in an aisle between the trees: straight above is often only sky, while the leaves rustle on both sides. In the thickest parts of the park a third of the ground around is under treetops
  wood() { const x = this.x, z = this.z, a = 14, b = 9.8; return ss(.02, .32, (coverAt(x + a, z) + coverAt(x - a, z) + coverAt(x, z + a) + coverAt(x, z - a) + coverAt(x + b, z + b) + coverAt(x - b, z + b) + coverAt(x + b, z - b) + coverAt(x - b, z - b)) / 8); }

  /* ---------- the big slow things, twelve times a second ---------- */
  slowly(w, dt) {
    const B = this.beds, d = this.desk, r = w.ride, s = w.S?.s ?? r.s, v = r.v ?? 0, fog = w.fog, sea = w.place === 'sea', street = w.place === 'street', east = w.course?.id === 'east', stadium = east ? ss(2548, 2600, s) : 0, cover = sea ? 0 : this.wood(), t = this.t, breeze = w.wind ?? .35, height = ss(60, 190, this.y), beach = ss(1150, 1640, this.west);
    this.gust = glide(this.gust, clamp(.62 * wander(t * .13, 3) + .38 * wander(t * .41, 91), 0, 1), .4, dt); const g = this.gust, dusk = ss(4.4, 1.8, w.hour);   // it is never night: the sun stands at 5.2 when a ride begins, at 2.9 when it ends and at 1.8 at last at the log (SUN in game/ending.js)
    // at a crossing the row of houses opens: one hears down the avenue
    const kir = street && s > 2782 && s < 5334, q = this.west / AVE; this.open = !street ? 1 : kir || s > 5541 && s < 6050 ? 1 - ss(7, 17, abs(q - Math.round(q)) * AVE) : 1;
    // THE OCEAN: from 36th Avenue a hush, in fog from 30th; every block it grows and clears up. The breakers are a long line, so it does not come from one point
    const D = max(90, BREAKERS - this.west), hears = ss(1930 + 560 * fog, 1480 + 560 * fog, D), wall = street && !kir ? 1 : .92 + .08 * this.open;
    if (sea) {                                                   // on the sand it is in front, sitting outside it is behind, softer and duller: there it breaks away from you
      this.beyond = this.west - (w.course?.shore?.line(this.north) ?? 1790); const o = ss(6, 70, this.beyond); B.surf.to((.335 * (200 / max(200, BREAKERS - this.west)) ** .94 * (1 - o) + .088 * o) * (1 + .12 * fog)); B.surf.dull.to((5600 - 3900 * o) * (1 - .25 * fog)); this.hear(this.x - 100 + 200 * o, this.y, this.z); B.surf.side.to(this.side * .6);
    } else { B.surf.to(hears * wall * .335 * (200 / D) ** .94 * (1 + .12 * fog)); B.surf.dull.to(clamp(1.08e6 / D, 480, 6200) * (1 - .25 * fog)); this.hear(this.x - 100, this.y, this.z); B.surf.side.to(this.side * .75 * ss(120, 700, D)); }
    // THE WIND: the rider's own, and the evening's, more of it high up and on the beach, little under trees. At a cyclist's ear it grows by 45 to 58 dB for ten times the speed (measured in a wind tunnel); so does this one
    const own = min((v / 12) ** 2.4, 1.6 + max(0, v - 14.6) * .09), free = (.35 + .65 * height + .75 * beach) * (1 - .75 * cover) * breeze / .35; B.wind.to((.006 + .140 * own * (1 - .35 * cover) + .060 * free * (.35 + g)) * (1 - .3 * fog)); B.wind.dull.to(240 + 46 * v + 620 * free * g);
    // LEAVES, and the city that never quite stops
    B.leaves.to(cover ** 1.2 * (.024 + .14 * g ** 1.6 * (.5 + breeze)) * (1 - .4 * fog)); B.leaves.dull.to(3000 + 3200 * g); B.city.to(.020 + (street ? .062 * height : east ? .012 + .030 * ss(1900, 2420, s) : .012) * (1 - .5 * fog));   /* the park ends at Kezar Drive: there the city begins */ B.crickets.to(dusk * (1 - .75 * fog) * (street ? s > 6100 ? .012 : .007 : .010 + .020 * cover) * (.7 + .3 * wander(t * .07, 17)));
    // what gives an echo here. The tunnel under the highway lies at the trail's meters 1,352 to 1,371; the bike rides them backwards (rules/climb.js: there)
    const m = w.course?.there ? w.course.there(s) : s, tunnel = !street && !sea && !east && m > 1352 && m < 1371; d.room('tunnel', tunnel ? .85 : 0); d.room('street', street && s < 6150 ? (s < 2782 ? .20 : .15 + .15 * (1 - this.open)) : 0); d.room('woods', !street && !sea ? (.10 + .26 * cover) * (1 - stadium) : 0); d.room('bowl', .065 * stadium); d.room('barrel', sea && r.hollow > 0 ? .13 : 0);
    this.single(w, s, cover, dusk, D);
  }
  // single waves, birds and drops, each when its time has come
  single(w, s, cover, dusk, D) {
    const n = this.next, t = this.t, V = this.things, fog = w.fog, street = w.place === 'street', park = w.place === 'park'; if (!this.desk.awake) return;
    if (t > n.wave) { n.wave = t + near(4.2, 8.5); if (D < 900 && (w.place !== 'sea' || this.beyond < 45)) { const [x, , z] = W(BREAKERS + near(-60, 70), this.north + near(-190, 190), 0); this.at(this.waves, 'wave', (w.place === 'sea' ? .46 - .16 * ss(-60, -10, this.beyond) : .46) * ss(900, 420, D), x, 1, z, 150, {rate: near(.86, 1.16), top: 14000}); } }
    // two ravens on the wires, the second one answers
    if (t > n.raven) { n.raven = t + near(16, 42); if (street && s < 5900 || park && random() < .5) { const a = near(22, 60), b = near(9, 18) * (random() < .5 ? -1 : 1), x = this.x + this.fx * a + this.rx * b, z = this.z + this.fz * a + this.rz * b, y = this.y + 6; this.at(V, 'raven', .19, x, y, z, 14); if (random() < .65) this.at(V, 'raven', .15, x + near(-7, 7), y, z + near(-7, 7), 14, {rate: near(.9, 1.1), when: this.desk.now + near(1.6, 3)}); } }
    if (t > n.gull) { n.gull = t + near(7, 22) * (this.west > 1250 ? .8 : 1.5); if (this.west > 930) this.at(V, 'gull', .12 * ss(900, 1400, this.west), this.x + near(-70, 20), this.y + near(14, 30), this.z + near(-60, 60), 26, {rate: near(.92, 1.08)}); }
    if (t > n.sparrow) { n.sparrow = t + near(9, 24); if (fog < .8 && (w.place !== 'sea' || this.beyond < -25) && (this.west > 1500 || street && s > 2600 && s < 2800 || park && cover < .5)) { const k = random() < .5 ? -1 : 1, a = near(8, 34), b = near(9, 24) * k; this.at(V, 'sparrow', .085, this.x + this.fx * a + this.rx * b, this.y + 1, this.z + this.fz * a + this.rz * b, 12, {rate: near(.94, 1.05)}); } }
    if (t > n.parrots) { n.parrots = t + near(80, 170); if ((street && s < 2800 || park) && fog < .5) this.at(V, 'parrots', .055, this.x + near(-50, 50), this.y + 32, this.z + near(-50, 50), 40, {top: 5200}); }
    if (t > n.owl) { n.owl = t + near(26, 60); if (park && dusk > .25 && cover > .3) this.at(V, 'owl', .10, this.x + near(-70, 70), this.y + 12, this.z + near(-70, 70), 32); }
    // FOG: drops fall from the wires and the trees, and the horn of the bridge, two seconds, then eighteen of silence. Its note is the lowest root of the band at that moment, so it always fits
    if (fog > .25 && t > n.drip && w.place !== 'sea') { n.drip = t + near(.12, 1.0) / (.4 + fog + cover); const a = near(1, 9), b = near(-7, 7); this.at(V, 'drip', near(.03, .10) * fog, this.x + this.fx * a + this.rx * b, this.y - 1, this.z + this.fz * a + this.rz * b, 4, {rate: near(.7, 1.3)}); }
    if (fog > .3 && this.desk.now > this.horn) { const now = this.desk.now, h = this.band?.live && !this.band.quiet ? this.band.now() : null, at = h ? h.start + h.length : now + .05, root = (h && this.band.now(at + .02)?.root) || 33; let k = root; while (k > 39) k -= 12; while (k < 28) k += 12; this.hear(...HORN); const v = V.play('horn', .105 * ss(.3, .9, fog), at, 1, this.side * .8, 620 * (this.back > .2 ? .8 : 1), k - 28); this.horn = v ? at + 20 : now + 1; this.lastHorn = v ? {at, root: k} : null; }
  }

  // THE WAVE UNDER THE BOARD. Its break is one body of sound that stands behind the rider, on the side of the sea. It grows and opens as it comes closer. A new wave is heard from its first line, long before one sees it, and in fog a little stronger
  breaks(dt, w) {
    const r = w.ride, part = r.part, B = this.beds, fog = w.fog; let far = 90, up = 0, dx = -1.4 * (r.high ?? 2), ds = 0;                  // dx toward the beach, ds along the wave, as the rider goes
    if (part === 'wave' && r.mode === 'wave') { far = max(0, drawn(r.p)); up = 1; ds = -far - 2; }
    else if (part === 'wave' || part === 'quiet' && !r.fell) { ds = r.curl - r.rs - 2; dx -= r.rx; far = sqrt(r.rx * r.rx + ds * ds); up = part === 'wave' ? 1.5 : r.swapped ? 1.5 * ss(88, 58 + 12 * fog, r.rx) : r.born; }
    else if (part === 'out') { const o = r.out(); far = 4 + 1.6 * max(0, 32 - o); up = ss(6, 30, o); dx = -9; }                            // the white wave that one has to go under
    else if (part === 'dive') { far = 9 * max(0, r.pt - 1.1); up = 1 - ss(1.3, 3, r.pt); dx = r.pt < 1 ? -4 : 9; }
    else if (part === 'quiet') { far = 5 * max(0, r.pt - .8); up = 1 - ss(1, 4.5, r.pt); dx = 6; }                                         // fallen: it rolls away over the head
    else if (part === 'in') { far = 2 + 1.1 * r.pt; up = 1 - ss(2, 15, r.pt); ds = -4; dx = -far; }                                          // it runs in behind the board and dies away
    this.wave += (up - this.wave) * (1 - Math.exp(-dt / (up > this.wave ? 1 : .45))); const x = max(0, far - .2), close = .80 / (1 + x / 1.5) + .28 / (1 + x / 60), h = sqrt(dx * dx + ds * ds) + .5, a = X3[0] * dx + S3[0] * ds, c = X3[1] * dx + S3[1] * ds, side = clamp((a * this.rx + c * this.rz) / h, -1, 1) * .8, back = max(0, -(a * this.fx + c * this.fz) / h);
    const g = .38 * sqrt((r.high ?? 2) / 2.2) * close * this.wave * (1 + .4 * fog * ss(8, 40, far)), dull = clamp(8200 / (1 + far / 5) ** .8, 600, 6500) * (1 - .35 * fog) * (1 - .25 * back); B.crush.to(g, .92 + .10 * close); B.crush.dull.to(dull); B.crush.side.to(side); B.fizz.to(g * .36 * ss(.25, .9, close)); B.fizz.dull.to(min(12000, dull * 1.7)); B.fizz.side.to(side);
  }

  /* ---------- single things with a place ---------- */
  cry(o, K, name, loud, more) { this.hear(o.x, o.y, o.z); return this.at(this.things, name, loud * (o.loud ?? 1), o.x, o.y, o.z, K.ref, more); }
  // a thing with sounds that go on gets one of eight lines of the desk, as long as one can hear it
  plug(o, K, q, v) { const l = this.lines.find(x => !x.spot && x.left < this.desk.now); if (!l || !K.loops.every(k => this.desk.store.has(k[0]))) return null; l.spot = o; for (let i = 0; i < K.loops.length; i++) { const [name, vol, pace] = K.loops[i], n = l.src[i] = this.desk.ctx.createBufferSource(), b = this.desk.store.get(name)[0]; n.buffer = b; n.loop = true; n.playbackRate.value = l.pace[i].v = pace(v); l.pace[i].p = n.playbackRate; l.nodes[i].gain.cancelScheduledValues(0); l.nodes[i].gain.value = l.vol[i].v = vol(v); n.connect(l.nodes[i]); n.start(0, random() * b.duration); } return l; }
  pull(q, tau = .15) { const l = q.line, t = this.desk.now; l.level.to(0, tau); for (let i = 0; i < l.src.length; i++) { l.src[i]?.stop(t + 7 * tau); l.src[i] = null; l.pace[i].p = null; } l.spot = null; l.left = t + 7 * tau + .1; q.line = null; }
  _spot(o, name) {
    const K = KINDS[o.kind]; if (!K) return; let q = this.own.get(name); if (!q) this.own.set(name, q = {next: this.t + random() * 2, v: 0, ring: o.ring ?? 0, bell: o.bell ?? 0, doors: o.doors ?? 0, x: o.x, z: o.z, run: 0, line: null, stood: 9, told: true}); if (o.kind === 'train') this.trains++; if (o.kind === 'garage') return;
    const dt = this.dt * 3, step = sqrt((o.x - q.x) ** 2 + (o.z - q.z) ** 2); q.x = o.x; q.z = o.z; const v = abs(o.v ?? (dt > 1e-4 && step < 3 ? step / dt : q.v)); if (q.line && step > 8) { this.pull(q, .3); q.run = 0; }                 // another car or other people took this place: the old ones fade where they were, the new ones come in on a line of their own
    this.hear(o.x, o.y, o.z); const D = this.far, hears = o.on !== false && D < K.reach * (q.line ? 1.12 : 1), now = this.desk.now, t = this.t, fade = ss(K.reach * 1.1, K.reach * .7, D);
    if (K.loops) { if (hears && !q.line && fade > .01) q.line = this.plug(o, K, q, v); else if (q.line && !hears) this.pull(q); const l = q.line; if (l) { l.level.to(this.loudAt(K.ref) * fade * (o.loud ?? 1)); l.dull.to(this.dullAt(K.dull ?? 9000)); l.side.to(this.side); for (let i = 0; i < K.loops.length; i++) { l.vol[i].to(K.loops[i][1](v)); l.pace[i].to(K.loops[i][2](v)); } } }
    const rang = (o.ring ?? 0) !== q.ring; q.ring = o.ring ?? 0; if (hears) {
      if (o.kind === 'train' || o.kind === 'bus') { q.run += v * dt; if (o.kind === 'train' && q.run > 18.3 && v > 1.2) { q.run = 0; this.cry(o, K, 'joint', .24 * min(1.2, .4 + v / 14), {rate: clamp(.8 + v / 45, .8, 1.15)}); } if (o.doors !== undefined ? (o.doors > 0 && q.doors === 0 || o.doors < 1 && q.doors === 1) && abs(o.doors - q.doors) < .3 : v < .15 && (q.stood += dt) > .7 && !q.told) { q.told = true; this.cry(o, K, 'doors', .10); } if (o.bell !== undefined ? o.bell !== q.bell : rang || v > .25 && q.v <= .25 && q.stood > 2) { this.cry(o, K, 'gong', .13, {which: 0}); this.cry(o, K, 'gong', .12, {which: 0, when: now + .36}); } if (v > .4) { q.stood = 0; q.told = false; } }
      else if (K.chimes) { if (t > q.next) { q.next = t + (K.steady ? near(.5, 1.9) : near(.12, 1.9) / (.15 + this.gust * 1.6)); const c = this.band?.live ? this.band.now()?.chord : null, m = any(c ?? TUBES); this.cry(o, K, 'chime', K.loud * near(.35, 1) * (K.steady ? .8 : .4 + this.gust), {rate: 2 ** ((m + (c ? 12 : 0) - 88) / 12), top: 12000}); } }
      else if (K.fiddle) { if (t > q.next) { q.next = t + near(3.4, 5.2); this.bow(o, K.loud * fade); } }
      else if (K.one && (rang || K.every && t > q.next && !(K.shy && D < K.shy))) { q.next = t + (random() < .35 ? K.every?.[0] ?? 9 : near(...(K.every ?? [9, 9]))); this.cry(o, K, K.one, K.loud, {rate: (K.rate ?? 1) * near(.95, 1.05), which: K.which ?? -1}); } }
    q.v = v; q.bell = o.bell; q.doors = o.doors;
  }
  // somebody plays long quiet notes far off: a recorded string of the band's own guitar, without its stroke, drawn out like with a bow, on the chord of the moment
  bow(o, loud) { const b = this.band, h = b?.live ? b.now() : null; if (!h || !b.notes || !b.tab) return; const m = any(h.chord), keys = Object.keys(b.tab.high); let k = keys[0]; for (const x of keys) if (abs(x - m) < abs(k - m)) k = x; const [from, len] = b.tab.high[k], d = this.desk, v = this.things.all.find(q => q.until < d.now); if (!v) return; this.hear(o.x, o.y, o.z); const g = loud * this.loudAt(16), T = min(len - .3, 3.4), n = v.src = d.ctx.createBufferSource(), t = d.now + .02; n.buffer = b.notes; n.playbackRate.value = 2 ** ((m - k) / 12); n.connect(v.g); v.g.gain.cancelScheduledValues(0); v.g.gain.value = 0; v.g.gain.setValueAtTime(0, t + .06); v.g.gain.linearRampToValueAtTime(g, t + 1.1); v.g.gain.setValueAtTime(g, t + T * .55); v.g.gain.linearRampToValueAtTime(0, t + T); v.pan.pan.value = this.side; v.low.frequency.value = min(1700, this.dullAt(3600)); n.start(t, from + .12, T + .1); v.until = t + T + .1; v.far = 0; }
  // THE N, ONE BLOCK OVER: as long as no other part of the game sends a real train, one is heard now and then behind the houses, clearly only where an avenue opens
  train(w) {
    const g = this.ghost, s = w.S?.s ?? w.ride.s; if (this.trains || w.place !== 'street' || s < 2700 || s > 5300) { if (g.on) { g.on = false; this._spot(g, 'the N'); this.trains = 0; } return; }
    if (!g.on) { if (this.t < (g.from ?? 14)) return; g.dir = random() < .5 ? 1 : -1; g.a = this.west - 170 * g.dir; g.on = true; g.v = near(7, 10); } g.a += g.dir * g.v * this.dt * 3; g.x = g.a * D3[0] + 207 * N3[0]; g.z = g.a * D3[1] + 207 * N3[1]; g.y = this.y - 1; if (abs(g.a - this.west) > 260) { g.on = false; g.from = this.t + near(25, 60); } this._spot(g, 'the N'); this.trains = 0;
  }
  // what stands beyond the lake: asked for only on its own stretch of the way
  corners(w) { const s = w.course?.id === 'east' ? w.S?.s ?? w.ride.s : -1e3; for (let i = 0; i < this.still.length; i++) { const o = this.still[i], near = s > o.from && s < o.to; if (near && !o.y) o.y = (w.course.base?.(o.x, o.z, s) ?? this.y - 1.6) + .5; if (near || o.on) { o.on = near; this._spot(o, o.name); } } }

  /* ---------- the crowd in the stadium (index.js: _concert calls it once per picture) ---------- */
  // the nearest of them, as the ear hears them
  fansNear() { const x = clamp(this.x, FANS.x0, FANS.x1), z = clamp(this.z, FANS.z0, FANS.z1); this.fan.x = x; this.fan.z = z; this.hear(x, this.y - .6, z); }
  // open: 0 outside the wall, 1 on the track. rest: nobody plays just now, so they talk
  crowd(w, s, open, rest) {
    const B = this.beds.crowd, f = this.fan, t = this.t, dt = this.dt; if (s < 2360) { if (B.src) B.rest(); return; } if (!B.src) B.run(); this.joy *= Math.exp(-dt / 3.5); this.fansNear(); const close = this.loudAt(12);
    B.to(.15 * close * (.2 + .8 * open) * (rest ? 1.5 : 1) * (1 + .6 * this.joy)); B.dull.to((900 + 5200 * close) * (.32 + .68 * open)); B.side.to(this.side * .5);
    // now and then one of them laughs, calls, whistles
    if (t > f.at) { f.at = t + near(2.4, 7.5) / (rest ? 2.2 : 1); if (open > .3) { const q = random(); this.at(this.fans, q < .5 ? 'call' : q < .87 ? 'laugh' : 'whistle', q < .87 ? near(.06, .13) : .035, near(FANS.x0, FANS.x1), this.y - .5, near(FANS.z0, FANS.z1), 13, {rate: near(.94, 1.07), top: 4400}); } }
    // the rider comes in; a trick in front of them; and whatever they themselves decide (w.cheer 0..1: the people of src/east)
    if (s > 2606 && !f.met) { f.met = true; this.cheer(.7); } if (s > 2585 && w.ride.mode !== 'log') for (let i = 0; i < w.news.length; i++) { const n = w.news[i]; if (n.what === 'style' || n.what === 'slide') { if (!f.trick) this.cheer(.85); f.trick = true; } else if (n.what === 'land' || n.what === 'slide off') { if (f.trick) this.cheer(1.1, .4); f.trick = false; } else if (n.what === 'rise') this.cheer(.45); }
    const c = w.cheer ?? 0; if (c > .3 && f.cheer <= .3) this.cheer(c); f.cheer = c; if (w.best && !f.best) this.cheer(1); f.best = !!w.best;
  }
  // k: how much they like it. sooner: seconds that must have gone by since the last one
  cheer(k, sooner = 1.7) { const f = this.fan, t = this.t, now = this.desk.now; if (!this.beds.crowd.src || t < f.next + sooner) return; f.next = t; this.joy = min(1, this.joy + .7 * k); this.fansNear(); const {x, z} = f, y = this.y; this.at(this.fans, 'cheer', .52 * k, x, y, z, 24, {rate: near(.95, 1.05), top: 8000, wide: .45}); if (k > .7) { this.at(this.fans, 'whistle', .05 * k, near(FANS.x0, FANS.x1), y, near(FANS.z0, FANS.z1), 18, {rate: near(.92, 1.08), when: now + near(.25, .8)}); this.at(this.fans, 'applause', .13 * k, x, y, z, 24, {rate: 1.04, top: 6500, wide: .4, when: now + .3}); } }
  // a tune is over
  applaud() { if (!this.beds.crowd.src) return; const now = this.desk.now, y = this.y; this.joy = 1; this.fansNear(); const {x, z} = this.fan; this.at(this.fans, 'applause', .22, x, y, z, 26, {rate: near(.97, 1.03), top: 8000, wide: .35, when: now + .1}); this.at(this.fans, 'cheer', .17, x, y, z, 24, {top: 8000, wide: .45, when: now + .45, rate: near(.94, 1)}); this.at(this.fans, 'cheer', .10, x, y, z, 24, {top: 6000, wide: .45, when: now + near(2.4, 3.2)}); for (let i = 0; i < 3; i++) this.at(this.fans, i < 2 ? 'whistle' : 'call', i < 2 ? .055 : .12, near(FANS.x0, FANS.x1), y, near(FANS.z0, FANS.z1), 17, {rate: near(.92, 1.08), when: now + .5 + i * 1.2 + near(0, 1)}); }
  // they clap along: at = when, u = how far through this part of the tune (0 to 1): a few begin, and at its end they let it go
  clap(at, u) { if (!this.beds.crowd.src) return; const g = ss(-.08, .3, u) * (1 - ss(.82, 1, u)); if (g < .05) return; this.fansNear(); this.at(this.fans, 'clap', .20 * g, this.fan.x, this.y, this.fan.z, 24, {rate: near(.97, 1.04), top: 6000, wide: .5, when: at + .028}); }
  crowdGone() { const B = this.beds.crowd, f = this.fan; if (B.src) B.rest(); this.fans.hush(); f.met = f.trick = f.best = false; f.cheer = 0; this.joy = 0; }
  hush() { this.things.hush(); this.waves.hush(); this.fans.hush(); }
}
const TUBES = [83, 86, 88, 91, 93];
