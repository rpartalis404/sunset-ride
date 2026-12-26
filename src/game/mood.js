// What the rider's face shows: a smile for a jump that worked, a bigger one in good company, eyes narrowed against the low sun, and a wince when it hurts. The face itself is drawn in rider/kit.js
import {KEY, clearU} from '../shared/sky.js';
const {max, min} = Math, ss = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export class Mood {
  glad = 0; hurt = 0;
  /** rider: the one who is drawn. ride: its rules. news: what has just happened. rest: sits at the end of a ride, friends: how many sit there too, hour: height of the sun in degrees */
  update(dt, rider, ride, news, {rest = false, friends = 0, hour = 5} = {}) {
    for (const n of news) { if (n.what === 'land' && n.air > .55) this.glad = max(this.glad, min(3, 1.2 + n.air)); else if (n.what === 'style') this.glad = max(this.glad, .8); else if (n.what === 'stumble') { this.hurt = 1; this.glad = 0; } }
    this.glad = max(0, this.glad - dt); this.hurt = max(0, this.hurt - dt / 1.1);
    const free = ride.air || ride.free ? .25 : 0, calm = rest ? .62 + min(.3, friends * .1) : .40; rider.smile = (calm + free + (1.05 - calm) * ss(0, .8, this.glad)) * (1 - this.hurt) - .5 * this.hurt;
    // the head's own direction in the world against the light
    const q = rider.J.qh, m = rider.mesh.matrixWorld.elements, x = 2 * (q.x * q.z + q.w * q.y), y = 2 * (q.y * q.z - q.w * q.x), z = 1 - 2 * (q.x * q.x + q.y * q.y), X = m[0] * x + m[4] * y + m[8] * z, Y = m[1] * x + m[5] * y + m[9] * z, Z = m[2] * x + m[6] * y + m[10] * z;
    rider.squint = max(this.hurt, ss(.70, .96, X * KEY.x + Y * KEY.y + Z * KEY.z) * ss(-.3, 1.2, hour) * clearU.value * .62);
  }
}
