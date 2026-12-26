// MANY PEOPLE AT ONCE: everybody beyond the lake, above all the crowd of the concert in Kezar Stadium. The same bodies, clothes and poses as on the street (index.js), but made for three hundred who stand together:
//   const guests = new Guests(world, world.folk)     add, place, walker, still ... as in Folk; guests.update(dt, told) once per picture. With the first one the list is closed (ready), behind the opening picture
// Close to the camera a full body, further off the plain one, and beyond that the plainest; one more plain body throws everybody's shadow. Whoever is far away gets new joints only in every second or fourth picture. Outside of the ride 'east' nothing is drawn and nothing is sent.
import {R} from '../shared/frame.js';
import {Folk, emptied} from './index.js';
import {LIGHT} from '../shared/device.js';
import {JN} from './body.js';
import {Living, QUADS} from './living.js';
import {Shade} from './fleet.js';
import {ease} from '../shared/ease.js';
const {max, min, abs, sqrt, tan, atan, hypot, floor} = Math, HELP = QUADS * 4, FAR = LIGHT ? 190 : 260, NEAR = LIGHT ? 6 : 12.5, MID = LIGHT ? 17 : 27, DARK = LIGHT ? 26 : 40, SHOWS = LIGHT ? 24 : 46, BELOW = {groove: [.42, .40, .30], dance: [.44, .44, .28], stand: [.42, .40, .30], mat: [.50, .46, .46], sit: [.42, .46, .40], walk: [.36, .52, .28], skate: [.36, .46, .26], crouch: [.40, .46, .42], jog: [.34, .50, .22]};
export class Guests extends Folk {
  constructor(world, folk) { super(world); const q = folk.store; if (!q) throw new Error('the street has let its shapes go already'); this.shapes = q.shapes; this.made = q.made; this.bodies = q.bodies; this.host = folk; this.others = []; this.zone = 'east'; }
  /** the shapes are complete: the picture of shapes grows, and now nobody needs the lists any more */
  ready() {
    this.choose(); this.sculpt(); emptied(this.made); const {people, beasts} = this, n = people.length + beasts.length + 1; for (const p of people) p.way = null; this.shade = new Shade(LIGHT ? 120 : 360); const life = this.life = new Living(this.shapes, n, {near: LIGHT ? 6 : 30, far: LIGHT ? 26 : 150, plain: people.length + 1, dark: people.length + 1, things: LIGHT ? 120 : 420}, this.host.life); this.host.store = null; this.shapes = this.made = this.bodies = null;
    people.forEach((p, i) => { p.row = i + 1; p.was = false; }); beasts.forEach((a, i) => { a.row = people.length + 1 + i; a.was = false; }); for (let j = 0; j < JN; j++) { const o = j * 12; life.joints[o] = life.joints[o + 5] = life.joints[o + 10] = 1; }
  }
  /** is it in the picture, with room to the sides for long shadows? its distance, or -1 */
  near(a, far) { if (!a.was) { if (a.track && !a.free) { const m = a.mid, n = m.length >> 1, k = floor(a.q0 + this.t * a.pace), i = ((k % n) + n) % n << 1; a.x = m[i]; a.z = m[i + 1]; } else if (a.owner) { a.x = a.owner.x; a.z = a.owner.z; } }   /* whoever is not drawn walks on all the same */
    const dx = a.x - this.cx, dy = a.y - this.cy, dz = a.z - this.cz, d2 = dx * dx + dy * dy + dz * dz; if (a.gone || d2 > far * far) return a.was = false, -1; const d = sqrt(d2), ahead = dx * this.fx + dz * this.fz; if (d > 12 && (ahead < -5 || abs(dx * this.fz - dz * this.fx) > max(ahead, 0) * this.wide + 8)) return a.was = false, -1; a.fresh = !a.was; a.was = true; return a.dist = d; }
  update(dt, w) {
    if (!this.life) this.ready(); const {life, people, beasts, stills} = this, on = w.place === 'east'; if (!on && !life.warm && !this.shown) return; life.begin(); this.shade.begin(); this.shown = on; this.frame++;
    if (on) {
      const cam = w.camera, e = cam.matrixWorld.elements, t = this.t = w.t, S = this.S = w.S; this.cx = cam.position.x; this.cy = cam.position.y; this.cz = cam.position.z; const fx = -e[8], fz = -e[10], fl = hypot(fx, fz) || 1, lens = tan(cam.fov * R / 2); this.fx = fx / fl; this.fz = fz / fl; this.wide = tan(atan(lens * cam.aspect) + .05); this.dt = min(.1, dt); this.quick = max(1, (w.ride?.v ?? 0) / 8); if ((w.day ?? 0) !== this.day) { this.day = w.day ?? 0; for (const f of this.daily) f(this.day); }
      for (let i = 0; i < this.others.length; i++) this.others[i](this.dt, w);
      const zoom = lens / .543 / (ease.near ?? 1), {near, far, plain, dark} = life;   // how large somebody is in the picture counts, not how far away: the lens at the bench is a long one
      for (let i = 0; i < people.length; i++) {
        const p = people[i], d = this.near(p, FAR); if (d < 0) continue; const q = d * zoom, every = LIGHT ? q < 9 ? 1 : q < 22 ? 2 : q < 60 ? 4 : 6 : q < 15 ? 1 : q < 40 ? 2 : 4; if (p.fresh || (this.frame + i) % every === 0) { this.gap = every; this.live(p, t, d); }
        (q < NEAR && near.n < near.cap ? near : q < MID && far.n < far.cap ? far : plain).add(p.row, p.first); if (q < DARK) dark.add(p.row, p.first); if (p.things.length && q < (p.shows ?? SHOWS)) this.show(p);
        if (q < 62) { const k = BELOW[p.low]; if (k) this.under(p, k[0], k[1], k[2]); if (q < 17 && k && p.low !== 'mat') this.shoes(p); }
      }
      for (let i = 0; i < beasts.length; i++) { const a = beasts[i], d = this.near(a, a.far ?? 170); if (d < 0) continue; if (a.fresh || d < 45 || (this.frame + i) % 3 === 0) this.stir(a, t, d); this.show(a); if (d < 70 && a.flat) this.under(a, a.flat[0], a.flat[1], a.flat[2]); }
      for (let i = 0; i < stills.length; i++) { const q = stills[i], dx = q.x - this.cx, dz = q.z - this.cz, d2 = dx * dx + dz * dz; if (q.gone || d2 > q.far * q.far) continue; const ahead = dx * this.fx + dz * this.fz; if (d2 > 200 && (ahead < -8 || abs(dx * this.fz - dz * this.fx) > max(ahead, 0) * this.wide + 12)) continue; for (let c = 0; c < q.count; c++) life.things.add(0, q.first + c * HELP); }
    }
    life.end(on); this.shade.end();
  }
}
