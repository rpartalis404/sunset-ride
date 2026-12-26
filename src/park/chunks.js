// SMALL THINGS BESIDE THE TRAIL go into one mesh for every 440 meters, whatever they are: signs, benches, logs, roots, posts, lamps. So a hundred of them cost a handful of draws, even where the trail winds back beside itself.
import {LIGHT} from '../shared/device.js';
import {Craft} from './craft.js';
import {both} from './stuff.js';
export class Chunks {
  constructor(piece = 440) { this.piece = piece; this.list = new Map(); this.meshes = []; this.marks = new Map(); this.views = []; }
  at(s) { const i = Math.floor(s / this.piece); if (!this.list.has(i)) { this.list.set(i, new Craft()); this.marks.set(i, new Set()); } this.marks.get(i).add(Math.round(s)); return this.list.get(i); }
  /** builds them. Each also gets two lists, ten meters a step, one for the way down to the sea and one for the way back up: from where on the ride one of its things is in front of the rider (within 125 m, across the lake or up the hill 72 m) or close by (40 m); the fine details only near by */
  done(way) {
    const eyes = []; for (let s = 0; s < 5800; s += 10) {   // (the light version looks every twenty meters and has no fine details)
      const [x, z] = way.xz(s, 0), th = way.th(s); eyes.push([x, z, Math.sin(th), -Math.cos(th), s]); }
    for (const [i, K] of this.list) { const some = both(K, {name: 'beside the trail ' + i * this.piece, max: 150, shadow: true, noAO: true, fine: 60}), at = [...this.marks.get(i)].map(s => [...way.xz(s, 0), s]), look = (near, far, over) => [1, -1].map(up => eyes.map(([x, z, a, b, s], q, all) => LIGHT && q & 1 ? null : at.some(([X, Z, m]) => { const dx = X - x, dz = Z - z, d = Math.hypot(dx, dz); return d < near || d < (Math.abs(m - s) > 300 ? over : far) && (dx * a + dz * b) * up > d * .55; })).map((v, q, L) => v ?? (L[q - 1] || L[q + 1]))), seen = look(40, 125, 72), fine = LIGHT ? null : look(24, 64, 40); some.forEach((m, k) => { if (m) this.views.push([m, k ? fine : seen]); }); this.meshes.push(...some); } return this.meshes; }
  /** only what the ride can see from meter s is asked for at all; up: 1 down to the sea, -1 back up */
  look(s, up = 1) { const k = Math.max(0, Math.min(579, Math.round(s / 10))); for (const [m, seen] of this.views) m.userData.off = !seen[up > 0 ? 0 : 1][k]; }
}
