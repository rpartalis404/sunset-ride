// The rules move in fixed steps of 1/120 s, the screen draws whenever it likes: `shown` is the place between the last two steps.
import {STEP} from '../rules/feel.js';
const keep = (o, r) => { o.x = r.x; o.y = r.y; o.z = r.z; o.th = r.th; o.s = r.s; o.d = r.d; };
export class Runner {
  constructor(rules) { this.r = rules; this.a = {}; this.b = {}; this.shown = {}; this.settle(); }
  settle() { keep(this.a, this.r); keep(this.b, this.r); keep(this.shown, this.r); this.left = 0; }     // after a jump to another place
  advance(dt, input) {
    this.left = Math.min(this.left + dt, .1); while (this.left >= STEP - 1e-9) { keep(this.a, this.r); this.r.step(input()); keep(this.b, this.r); this.left -= STEP; }
    const k = Math.max(0, this.left / STEP), {a, b, shown: s} = this; for (const q of ['x', 'y', 'z', 's', 'd']) s[q] = a[q] + (b[q] - a[q]) * k; s.th = a.th + Math.atan2(Math.sin(b.th - a.th), Math.cos(b.th - a.th)) * k; return s;
  }
}
