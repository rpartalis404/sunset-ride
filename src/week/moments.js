// THE SMALL WONDERS, alive (reference/week.md, 3 to 6). Which they are and where: src/rules/moments.js. What each one does: here.
//   The rider looks first, then the view leans over by up to twelve degrees, and the thing answers if the player does something. Miss it and it is there again tomorrow. No marker, no count, no word.
//   const moments = new Moments({world, folk, sound, follow, pics, memory, remember, met(who)})
//   moments.update(dt, now, told, news, heard)  every picture while somebody rides: after the rules, before the body and the camera. told: the ride as the world sees it (game/told.js)
//   moments.wait(dt, seat)                      every picture of the title: seat = which of the three the camera sits beside, or ''
//   moments.taken()                             every picture after drawing: the moment whose picture is due now, or null
//   moments.reset()                             a ride begins, here or anywhere
import {MOMENTS} from '../rules/moments.js';
import {W} from '../shared/frame.js';
import {makeFlock} from './flock.js';
const {abs, hypot, max, min} = Math, HILL = 4389, set = (o, x, y, z) => { o.x = x; o.y = y; o.z = z; return true; };
/** somebody sees you and lifts a hand */
export const hail = p => { if (p && !p.gone) { p.kindly = 2; p.since = 0; } };
// people and animals say themselves where they can be met today: the cat sits somewhere else every evening
const WHO = {cat: 'cat', fiddle: 'fiddler', disc: 'thrower', sailor: 'sailor', petanque: 'petanque', barks: 'barks', dog: 'dog'};
export class Moments {
  constructor(o) {
    Object.assign(this, o); this.rows = {}; for (const place in MOMENTS) this.rows[place] = MOMENTS[place].map(row => ({row, place, inside: false, t: 0, still: 0, since: 0, done: false, at: {x: 0, y: 0, z: 0}, sees: false, back: false}));
    this.w = {dt: 0, now: null, ride: null, S: null, body: null, news: null, day: 0, hour: 6, fog: 0, acted: false, turned: false, still: false, heard: null}; this.due = []; this.alone = 0; this.calm = 9; this.first = false; this.do = this.make(); this.t = 0; if (this.folk) this.folk.wings = makeFlock(this.world);   // those who fly along at full flow
  }
  reset() { for (const place in this.rows) for (const q of this.rows[place]) { q.inside = q.done = q.sees = q.back = false; q.t = q.still = q.since = 0; } this.due.length = 0; this.first = false; this.quiet(); this.now = null; this.folk?.wings?.reset(); }
  /** eyes ahead again */
  quiet() { const f = this.follow.toward; f.on = f.back = false; for (const n in this.places) this.places[n].body.sight && (this.places[n].body.sight.on = false); }

  /* ---------- what each one looks at, waits for and answers ---------- */
  //   look(q)   writes the point into q.at and says whether there is anything to see now      ask(q)   the player has done it (without it: the act of the table)
  //   say(q)    it answers      enter(q)   the rider comes near      step(q)   every picture near by      behind: it lies behind the rider: a glance over the shoulder; the whole view turns around only when the rider stops
  make() {
    const {world, folk, sound, follow, places} = this, who = folk.who ?? {}, w = this.w, skate = places.street?.course, people = folk.people ?? [], theirs = id => folk.moments?.[id], park = () => world.park2?.moments ?? {};
    const person = (o, p, up = 1.25) => p && !p.gone ? set(o, p.x, p.y + up, p.z) : false, greets = p => { hail(p); if (p) w.body.greet?.(p.x, p.z); };
    const glance = (x, y, z) => ({behind: true, look: q => set(q.at, x, y, z) && (q.back || q.t > .25 && q.t < 2.1), ask: q => q.still > 1.7 || w.turned});   // found when the view has really come around
    const own = (get, up = 0) => ({look: q => { const m = get(); return !!m?.look && m.near !== false && set(q.at, m.look.x, m.look.y + up, m.look.z); }, ask: q => !!get()?.found}), asked = id => ({look: q => { const m = theirs(id); return !!m?.look && set(q.at, m.look.x, m.look.y, m.look.z); }, say: () => theirs(id)?.answer?.('rise')});
    const slow = people.filter(p => p.low === 'taichi'), nearest = (list, far) => { let best = null, e = far * far; for (const p of list) { if (p.gone || p.on === false) continue; const d = (p.x - w.S.x) ** 2 + (p.z - w.S.z) ** 2; if (d < e) { e = d; best = p; } } return best; };
    return {
      /* the street */
      ravens: {long: 9, look: q => { const m = theirs('ravens'); return !!m?.look && (q.done || w.still) && set(q.at, m.look.x, m.look.y, m.look.z); }, ask: q => q.still > 10, say: () => theirs('ravens')?.answer?.('still')},
      tow: {look: q => w.S.s < q.row.s && person(q.at, who.neighbor?.person), ask: () => w.news.some(n => n.what === 'let go')},
      strip: {look: q => set(q.at, -44758, 60, 6686), enter: () => { const d = this.sun(); w.body.shade?.(w.S.x + d.x * 200, w.S.z + d.z * 200, 3.4); }},
      cat: {look: q => { const m = theirs('cat'), a = who.cat?.beast; return m?.look ? set(q.at, m.look.x, m.look.y, m.look.z) : person(q.at, a, .2); }, say: () => theirs('cat')?.answer?.('rise'), ask: () => w.acted || !!theirs('cat')?.found},
      mosaic: glance(1606, 121, -66),
      nineteenth: {look: q => { const c = nearest((folk.traffic?.cars ?? []).filter(c => c.on && c.job === 'wait'), 46); return !!c && set(q.at, c.x, c.y + .8, c.z); }, say: q => { const c = nearest((folk.traffic?.cars ?? []).filter(c => c.on && c.job === 'wait'), 46), s = sound.world; if (c && s) s.at(s.things, 'honk', .34, c.x, c.y + .7, c.z, 8, {when: .22}); }},
      garage: {look: q => who.band && set(q.at, who.band.x, who.band.y + 1.2, who.band.z), say: () => { for (const n in who.band?.people ?? {}) hail(who.band.people[n]); if (who.band) w.body.greet?.(who.band.x, who.band.z); }},
      tower: glance(3434.9, 452, 416.7),
      chalk: {look: q => person(q.at, who.chalkGirl?.person, .75), say: () => { greets(who.chalkGirl?.person); hail(who.chalkGirl?.parent); }},
      taichi: {look: q => person(q.at, nearest(slow, 48), 1.1), ask: q => w.ride.v < 6 && (q.slow = (q.slow ?? 0) + w.dt) > .5, step: q => { w.body.flowing?.(q.done && w.ride.v < 6.6); }, leave: q => { q.slow = 0; w.body.flowing?.(false); }},
      barks: own(() => theirs('barks')), sand: {look: q => person(q.at, who.sweeper?.person), say: () => greets(who.sweeper?.person)},
      loop: {look: q => { let t = null, e = 90; for (const n of ['train going east', 'train']) { const o = world.spots.get(n), D = o?.on ? hypot(o.x - w.S.x, o.z - w.S.z) : 99; if (D < e) { e = D; t = o; } } return !!t && set(q.at, t.x, t.y + .6, t.z); }},   // the driver of the train that waits rings twice (src/judah/index.js)
      /* the park: its own things know by themselves when they have answered */
      stones: own(() => park()[26]), heron: {...own(() => park()[830]), long: 12, step: q => { if (park()[830]?.found) follow.idle = 0; }}, doorway: own(() => park()[1692]), bison: own(() => park()[3500]), mill: own(() => park()[4497]),
      fiddle: {look: q => { const m = theirs('fiddler'); return !!m?.look && set(q.at, m.look.x, m.look.y, m.look.z); }}, spray: {look: q => { const f = world.park2?.spray?.foot; return !!f && set(q.at, f[0], f[1] + .8, f[2]); }}, hollow: {look: () => false}, lanterns: {behind: true, long: 14, look: q => { const m = park().lanterns; return !!m?.near && set(q.at, m.look.x, m.look.y, m.look.z); }, ask: q => q.sees && (q.still > .7 || w.turned), say: () => park().lanterns?.answer?.()},
      disc: {look: q => { const m = theirs('thrower'); return !!m?.look && set(q.at, m.look.x, m.look.y, m.look.z); }, ask: () => { const m = theirs('thrower'); if (m && !m.found && w.acted && m.near !== false) m.answer?.('rise'); return !!m?.found; }},
      sailor: asked('sailor'), petanque: asked('petanque'), dog: {...own(() => theirs('dog')), long: 7},
      /* beyond the lake: people dance, drum, hold out a flower and cheer (src/east/people.js, concert.js) */
      skaters: {look: q => person(q.at, nearest(world.eastPeople?.skaters ?? [], 34), 1.15), say: () => { for (const p of (world.eastPeople?.skaters ?? []).filter(p => hypot(p.x - w.S.x, p.z - w.S.z) < 22).slice(0, 3)) hail(p); }},
      drums: {look: q => person(q.at, nearest(world.eastPeople?.drummers ?? [], 40), .9), say: () => { for (const p of (world.eastPeople?.drummers ?? []).slice(0, 2)) hail(p); }},
      flower: {look: q => person(q.at, world.concert?.giver, 1.15), ask: () => world.concert?.flower === true},
      cheer: {long: 3, look: q => q.done && set(q.at, 3146, 80.4, -886), ask: () => w.acted || (w.ride.manual ?? 0) > .6, say: () => { if (world.concert) world.concert.cheer = 1; }},
      /* the sea (src/week/sealife.js) */
      pelicans: own(() => world.sealife?.pelicans), seal: own(() => world.sealife?.seal), dolphins: own(() => world.sealife?.dolphins), windows: own(() => world.sealife?.windows), tube: {look: () => false, ask: () => w.news.some(n => n.what === 'open')},
    };
  }
  /** where the sun stands, as a direction over the ground */
  sun() { const d = this.sunDir, l = hypot(d.x, d.z) || 1; return {x: d.x / l, z: d.z / l}; }
  near(q, s) { if (q.place === 'sea') return true; const r = q.row, o = this.folk?.moments?.[WHO[r.id]]; if (o) return s >= o.from && s <= o.to; return s >= r.from && s <= r.to + (r.act === 'tow' || r.id === 'tow' ? 14 : 0); }

  update(dt, now, told, news, heard) {
    const w = this.w, {ride, S} = told, s = ride.s ?? 0; this.t += dt; Object.assign(w, {dt, now, ride, S, way: told.way, news, body: now.body, day: heard.day, hour: heard.hour, fog: heard.fog, heard}); if (this.now !== now) { this.now = now; this.calm = 0; }
    w.acted = news.some(n => n.what === 'rise' || n.what === 'style' || n.what === 'hop' || n.what === 'slide'); w.still = !!ride.still || ride.v < .5; w.turned = abs(this.pics.yaw) > 1.7 || this.pics.due === 'tap' && false;
    let eye = null, e = 1e12; for (const q of this.rows[told.place] ?? []) {
      const {row} = q, h = this.do[row.id]; if (!h || w.way < 0 && told.place === 'street' && row.id !== 'ravens' || row.days && !row.days.includes(w.day) || row.clear && w.fog > .5 || !this.near(q, s)) { if (q.inside) { q.inside = q.sees = q.back = false; h?.leave?.(q); } continue; }
      if (!q.inside) { q.inside = true; q.t = q.still = 0; h.enter?.(q); } q.t += dt; q.still = w.still ? q.still + dt : 0; q.back = !!h.behind && (w.still || q.back && ride.v < 2.5); q.sees = !!h.look?.(q); q.since = q.done ? q.since + dt : 0;
      if (!q.back && !w.still && (q.done ? q.since > (h.long ?? 4.5) : q.t > 9 && q.t % 18 > 9)) q.sees = false;   // nobody stares: a few seconds after the answer the eyes go back to the way, and something that is near for a long time is looked at now and then
      if (!q.done && (h.ask ? h.ask(q) : row.act === 'pass' ? (s - row.s) * w.way >= 0 : w.acted)) { q.done = true; h.say?.(q); this.found(q); } h.step?.(q);
      if (q.sees) { const d = q.back ? 0 : (q.at.x - S.x) ** 2 + (q.at.z - S.z) ** 2; if (d < e) { e = d; eye = q; } }
    }
    // eyes stay on the way while the rider sinks, flies and lands; the view keeps leaning, so that it never swings to and fro
    this.calm = ride.air || ride.sink || w.news.some(n => n.what === 'land') ? 0 : this.calm + dt; const sight = now.body.sight, to = this.follow.toward; if (sight) { sight.on = !!eye && this.calm > .28; if (eye) Object.assign(sight, {x: eye.at.x, y: eye.at.y, z: eye.at.z}); } to.on = !!eye && eye.t > .45; to.back = !!eye?.back; if (eye) { to.x = eye.at.x; to.y = eye.at.y; to.z = eye.at.z; }
    for (const d of this.due) d.t -= dt;
  }
  /** it has answered. The first time ever it becomes a light on the title's map; whoever was met comes to the log from now on */
  found(q) {
    const {row, place} = q, {memory} = this, fresh = !memory.found[row.id]; if (row.who) { memory.met[row.who] = 1; this.met?.(row.who); } if (fresh) { memory.found[row.id] = {place, s: row.s, day: this.w.day}; this.due.push({t: row.act === 'look' ? 1.3 : .55, id: row.id, place, name: row.name, first: !this.first}); this.first = true; } this.remember();
  }
  /** after the drawing: whose picture is it now? The rider in the air or the thing at its best, half a second after it answered */
  taken() { const i = this.due.findIndex(d => d.t <= 0); return i < 0 ? null : this.due.splice(i, 1)[0]; }
  /** in the title: whoever sits ten quiet seconds beside the skater sees two ravens drop off the tower's wires */
  wait(dt, seat) { this.alone = seat === 'street' ? this.alone + dt : 0; const q = this.rows.street[0]; if (this.alone > 10 && !q.done && this.folk.moments?.ravens) { q.done = true; this.w.day = this.day?.() ?? 0; this.folk.moments.ravens.answer?.('still'); this.found(q); } }
}
/** where the lights of the title's map stand: every moment that was found, in the order of the rides. Each {x, y, z, id, place, s, name} */
export function lightsOf(memory, places) {
  const L = [], done = new Set(), at = {}; for (const place in MOMENTS) { const p = places[place]; if (!p) continue; for (const row of MOMENTS[place]) { if (!memory.found[row.id] || done.has(row.id)) continue; done.add(row.id);
    if (place === 'sea') { const [x, , z] = W(1770, row.s, 0); L.push({x, y: 2, z, id: row.id, place, s: row.s, name: row.name}); } else { const c = p.course.world ?? p.course; c.way.point(row.s, 0, at); L.push({x: at.x, y: c.base(at.x, at.z, row.s) + 2, z: at.z, id: row.id, place, s: row.s, name: row.name}); } } } return L;
}
void HILL; void max; void min;
