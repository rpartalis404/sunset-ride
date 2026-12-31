// THE DRUM CIRCLE on Hippie Hill: people on the grass who play along with the tune of the ride. Every stroke is a real one: single beats of the conga and the floor tom, taken out of the drum track of the band's own "Halos on the Avenues" (public/band/street2/C.opus), where they stand alone.
//   const circle = new Circle(desk, world, base)      circle.fetch(ctx) once, long before      circle.update(w, s, band) every picture, s = meters of the ride beyond the lake
// spots 'drum circle' {x, y, z, on} (src/east/people.js) says where they sit, and gets heard: the beats of the tune, and rate: beats a second, so that hands can move with what one hears (heard is null when they do not play)
import {again, stop} from '../shared/again.js';
const {floor, round, random, min, max, cos, PI} = Math, bell = () => (random() + random() + random() - 1.5) / .75;
// seconds in the file: the open tone of the conga, the soft one near its edge, the floor tom
const FILE = 'street2/C.opus', BEATS = {conga: [3.376, 4.588, 5.800, 7.011, 8.210], palm: [2.948, 3.978, 5.358, 6.395, 7.769, 8.807], tom: [12.593, 13.797]}, LONG = .29;
// who plays what, one sign a step (24 steps for a tune in threes, 16 for one in fours); how deep, how loud, where in the circle
const FOUR = [['tom', .80, .72, -2.5, 1, '7-----5-7---5---', '7-----5-7-5-5---'], ['conga', .98, 1.1, 1.5, -1.5, '---5--6-----5-6-', '---5--6---3-5-6-'], ['palm', 1.30, .95, 3, 1.5, '5-3-6-3-4-3-6-34', '5-3-6-3-4-5-6-3-'], ['conga', 1.62, .70, -.5, 3, '----------------', '--4---4-3-4---45']],
  THREE = [['tom', .80, .72, -2.5, 1, '7-----------7---5-------', '7-------5---7-----------'], ['conga', .98, 1.1, 1.5, -1.5, '----5-6-----------5-6---', '----5-6---3-------5-6---'], ['palm', 1.30, .95, 3, 1.5, '5---3-6---3-4---3-6---3-', '5-3-3-6---3-4---3-6-3-4-'], ['conga', 1.62, .70, -.5, 3, '------------------------', '--3-----4-----3---4-4---']];
export class Circle {
  constructor(desk, world, base) { this.desk = desk; this.world = world; this.base = base; this.asked = false; this.ready = false; this.done = 0; this.own = {x: 0, y: 0, z: 0, on: true, heard: null, rate: 0}; this.p = {}; this.placed = false; }
  /** the strokes are cut out once; the long file is not kept */
  async fetch(ctx) {
    if (this.asked) return; this.asked = true; try { const file = await again(async () => { const r = await fetch(this.base + FILE); if (!r.ok) throw stop(Error(FILE + ' ' + r.status)); return r.arrayBuffer(); }, true), all = await ctx.decodeAudioData(file), R = all.sampleRate, L = all.getChannelData(0), M = all.numberOfChannels > 1 ? all.getChannelData(1) : L, n = round(LONG * R);
      for (const name in BEATS) this.desk.store.set(name, BEATS[name].map(at => { const b = ctx.createBuffer(1, n, R), x = b.getChannelData(0), i0 = round((at - .003) * R); let top = 1e-6; for (let i = 0; i < n; i++) { x[i] = L[i0 + i] + M[i0 + i]; top = max(top, x[i] < 0 ? -x[i] : x[i]); } for (let i = 0; i < n; i++) x[i] *= min(1, i / (.002 * R)) * (i < .5 * n ? 1 : .5 + .5 * cos(PI * (i / n - .5) * 2)) / top; return b; })); this.ready = true;
    } catch (e) { console.warn('no drum circle:', e.message ?? e); } }
  update(w, s, band) {
    const g = w.spots?.get('drum circle') ?? this.own; if (s < 1975 || s > 2235 || !this.ready || !band?.live || g.on === false) { g.heard = null; return; }
    if (g === this.own && !this.placed) { this.placed = true; w.course.way.point(2092, -9.6, this.p); g.x = this.p.x; g.z = this.p.z; g.y = (w.course.base?.(g.x, g.z, 2092) ?? this.world.y - 1.6) + .5; }
    const t = this.desk.now, h = band.now(t + .11); if (!h) return; g.rate = 4 / h.length; g.heard = (h.bar + h.phase) * 4 - .11 * g.rate;
    // the next steps of the tune: each player a little early or late, each stroke another one
    const many = round(h.length / h.step), k = floor((t + .11 - h.start) / h.step), at = h.start + k * h.step; if (at <= this.done + .4 * h.step || at < t) return; this.done = at; const L = many === 24 ? THREE : FOUR; for (let i = 0; i < L.length; i++) { const p = L[i], c = p[(h.bar & 3) === 3 || i === 3 && h.bar & 1 ? 6 : 5][k % many]; if (c === '-') continue; const g0 = p[2] * (+c / 7) ** 1.3 * (.85 + .3 * random()); this.world.at(this.world.things, p[0], .40 * g0, g.x + p[3], g.y, g.z + p[4], 11, {rate: p[1] * (1 + .012 * bell()), top: 3600, when: max(t, at + .010 + .008 * bell())}); }
  }
}
