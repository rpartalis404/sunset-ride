// FRIDAY, THE EVENING OF PAPER LANTERNS: who is out only then, and who carries a light.
//   settleFriday(S, folk, world, trail)     called last by places.js. S = its Scenes, trail = what settlePark gives back (null: no park)
// On the last kilometer before the windmills a parade walks on both sides of the trail, the way the rider goes when he comes up from the sea; the everyday walkers of that kilometer stay at home. Families stand at the lake of the heron, below around the pavilion, and every fifty meters
// on the street from 20th Avenue to the sea; and half of the neighbors who walk there every evening have a lantern in the hand. Everything is made before the first ride. On a new evening only marks change: who is gone, and what somebody holds.
import {rnd, westOf} from '../shared/frame.js';
import {PAVILION} from '../park/where.js';
import {OUTFITS} from './places.js';
import {lantern, LANTERN} from './gear.js';
const {round, abs, sin, cos, atan2, hypot, min, floor, PI} = Math, LEFT = 1, RIGHT = -1, WITH = 1, FROM = 4446, TO = 5232, FRIDAY = 4;
// the colors of the paper, and its form: 0 round, 1 tall. Deep ones, so that they stand out before a burning sky
const PAPER = [[0xe8582a, 0], [0xf0a43c, 1], [0xd23a2a, 0], [0xf4c46a, 0], [0xe0604e, 1], [0xee8a2c, 0]];
export function settleFriday(S, folk, world, trail) {
  const LOW = PAPER.map(([c, k]) => lantern(c, k)), HIGH = PAPER.map(([c, k]) => lantern(c, k, LANTERN.tall, 1.42)), {kirkham: K, judah: Ju, ave43: A4} = S.road, people0 = folk.people.length; let turn = 0;
  // whoever holds a lantern: side = the hand (1 the left one). out: how far the stick points to that side, so that one who comes from behind sees the light beside him. Grown-ups in the parade carry it above their heads, a child holds it with both hands
  const held = (side, o = {}) => { const k = (turn += 5) % PAPER.length; return {high: 'lantern', side, out: .8, lift: .2 + .5 * rnd(turn * 3 + 1), kindly: 2, props: [LOW[k]], ...o}; }, tall = (side, o) => { const q = held(side, {long: LANTERN.tall, lift: 1.7 + .5 * rnd(turn * 7 + 2), out: 1.15, ...o}); q.props = [HIGH[turn % PAPER.length]]; return q; };
  // the light of a group: whoever carries none is lit by the nearest
  const shines = team => { for (const p of team) if (p.high === 'lantern') p.lamp = p; for (const p of team) if (!p.lamp) { let far = 1e9; for (const q of team) if (q.lamp === q && hypot(q.x - p.x, q.z - p.z) < far) { far = hypot(q.x - p.x, q.z - p.z); p.lamp = q; } } return team; };

  /* === who stays at home: the everyday walkers and standers of the last kilometer === */
  folk.zone = 'park'; const {strolls, glade, P} = trail ?? {}, home = [], known = strolls?.list.length ?? 0;
  if (trail) { for (const g of strolls.list) if (g.s > FROM - 14 && g.s < TO + 14) { home.push(g.p); for (const o of g.others) home.push(o.q); } for (const p of trail.people) if (!p.track && p.low === 'stand' && p !== trail.gardener && p.high !== 'sketch') { const [s, d] = glade.near(p.x, p.z); if (s > FROM && s < TO + 14 && abs(d) < 6) home.push(p); } for (const p of home) p.day = [0, 1, 2, 3]; }

  /* === what they wear: outfits of the others, each one at least 88 m from the next like it, and a body that is there already if possible === */
  const out = [], spots = p => { const m = p.park && strolls.list.find(g => g.p === p || g.others.some(o => o.q === p)); if (m) return [P.to(m.s, 0)]; if (!p.track) return [[p.x, p.z]]; const n = p.mid.length / 2; return [0, .17, .33, .5, .67, .83].map(f => { const k = floor(f * n) * 2; return [p.mid[k], p.mid[k + 1]]; }); };
  for (const p of folk.people) if (p.spec.list && !home.includes(p)) { const c = p.free && folk.crossings.find(c => c.team.includes(p)); out.push([p.spec.list + p.spec.no, c ? [[c.x0, c.z0]] : spots(p)]); }
  const looks = new Map(), look0 = (kind, k, grip) => { const id = kind + k + grip; let q = looks.get(id); if (!q) { const {turn: _, list: __, no, ...look} = S.wear(kind, k, {grip}); looks.set(id, q = {look, key: JSON.stringify(look)}); } return q; };
  const wear = (kind, grip, [x, z], not = []) => { const list = OUTFITS[kind]; let best = 0, most = -1e9; for (let k = 0; k < list.length; k++) { const id = kind + k; let e = 200; for (const [q, L] of out) if (q === id) for (const [u, v] of L) e = min(e, hypot(u - x, v - z)); const {look, key} = look0(kind, k, grip), good = e + (folk.bodies.has(key) ? 45 : 0) - (e < 88 ? 400 : 0) - (not.some(q => q[0] === look.top[0] || q[1] === look.top[1]) ? 60 : 0) + 6 * rnd(turn * 31 + k); if (good > most) { most = good; best = k; } } turn++; out.push([kind + best, [[x, z]]]); return S.wear(kind, best, {grip}); };
  const G1 = [0, 1], GB = [1, 1], NO = [0, 0], hand = side => side > 0 ? GB : G1;

  if (trail) {
    const {leg, meet, th} = trail, at = way => P.to(way.meets, 0);
    /* === the parade, from the light at Lincoln Way to the Dutch windmill, on the left and on the right in turn, a group every fifteen meters, seventy-three people. o one alone, a somebody old, p two, f grown-up and child, c the same, but only the child has a lantern === */
    const PARADE = 'ofoocoafoopofoocoafoofpooafoocoofoapofoocoafoopofooaco', step = (TO - FROM - 16) / (PARADE.length - 1); [...PARADE].forEach((kind, i) => {
      const side = i & 1 ? RIGHT : LEFT, s = TO - 8 - i * step + 7 * (rnd(i * 5 + 2) - .5) - (i === 41 ? 3 : 0), one = kind === 'o' || kind === 'a', gait = kind === 'a' ? 'old' : 'stroll', way = leg(side, s, WITH, gait, one ? {} : {two: 1, turn: .5}), here = at(way);
      const loud = p => { if (i % 3 === 0) { p.talks = .4; S.talks.push(p); } return p; }; if (one) { meet(shines([S.walk(wear(kind === 'a' ? 'old' : 'grown', hand(side), here), gait, way, kind === 'a' ? held(side) : tall(side))]), way, WITH); return; }
      const a0 = wear('grown', kind === 'c' ? NO : hand(side), here);
      if (kind === 'p') { const b0 = wear('grown', NO, here, [a0.top]), a = tall(side), b = {high: 'swing', kindly: 2, talks: .5}; meet(shines(side > 0 ? S.pair(a0, b0, gait, way, {apart: .34, a, b}) : S.pair(b0, a0, gait, way, {apart: .34, a: b, b: a})), way, WITH); return; }
      // the grown-up on the outer side, the child between him and the wheels: it takes four steps while he takes three
      const a = S.walk(a0, gait, way, kind === 'c' ? {aside: -side * .34, high: 'pockets', gaze: -side * .25, kindly: 2} : tall(side, {aside: -side * .34, gaze: -side * .2})), n = a.mid.length / 2, k = 2 * round(n * 2 / 3), b = S.walk(wear('kid', GB, here, [a0.top]), 'child', way, held(-side, {aside: side * .30, n: k, holds2: true, out: .75, lift: .75, pace: a.pace * k / n})); b.q0 = a.q0 * k / n + .05; meet(shines([loud(a), b]), way, WITH);
    });

    /* === families at the lake of the heron, between the road and the water, where the paper boats are, and high above the pavilion === */
    const team = L => shines(L.map(([kind, s, d, deg, o = {}]) => { const lit = kind < 'a', k = kind.toLowerCase(), {props = [], ...q} = lit ? held(o.side ?? -1, k === 'k' ? {holds2: true, out: .15, lift: .7, ...o} : {out: .3, lift: .3, ...o}) : {high: k === 'k' ? 'easy' : 'crossed', kindly: 2, ...o}, spec = wear({g: 'grown', o: 'old', k: 'kid'}[k], lit ? k === 'k' || o.side > 0 ? GB : G1 : NO, P.to(s, d)); return trail.stands(spec, s, d, th(s, deg), q.high, q, props); }));
    team([['G', 1024.6, -5.7, -76], ['K', 1023.5, -6.1, -96], ['k', 1022.5, -5.8, -118]]); team([['K', 997.2, -6.3, -84], ['o', 998.3, -5.9, -68, {high: 'back', stoop: .06}]]); team([['g', 879.4, -5.6, -70, {high: 'hips'}], ['K', 878.2, -5.9, -90], ['G', 877.0, -5.5, -110, {side: 1}]]);
    team([['G', 319.4, -3.4, -70], ['K', 318.3, -3.2, -100]]);
    /* === below, around the pavilion: somebody plays the fiddle there, and they have come to listen === */
    const there = L => shines(L.map(([kind, deg, r, o = {}]) => { const a = deg * PI / 180, x = PAVILION.x + sin(a) * r, z = PAVILION.z - cos(a) * r, k = kind.toLowerCase(), {props = [], ...q} = held(o.side ?? -1, {out: .3, lift: .6, kindly: 1, ...(k === 'k' ? {holds2: true} : {}), ...o}), p = folk.add(wear({g: 'grown', o: 'old', k: 'kid'}[k], k === 'k' || o.side > 0 ? GB : G1, [x, z]), {low: 'stand', v: rnd(deg), ...q}, props); return folk.place(p, x, z, atan2(PAVILION.x - x, -(PAVILION.z - z)) + (o.turn ?? 0), P.ground); }));
    there([['G', 262, 7.4], ['K', 254, 7.0]]); there([['G', 292, 8.2, {turn: .3}]]); there([['O', 226, 7.8]]); there([['G', 318, 8.8, {side: 1, turn: -.2}], ['K', 325, 8.4]]);
  }
  folk.zone = 'street'; const trailers = folk.people.slice(people0), street0 = folk.people.length;

  /* === the street: families on the sidewalks, now right, now left (node src/folk/check.mjs --groups finds room for them). A capital letter holds a lantern: g grown, o old, k a child. They look at the road, a little toward whoever comes down it === */
  const FREE = ['crossed', 'pockets', 'hips', 'easy'], EASY = ['easy', 'hips', 'pockets'], group = (road, u, v, kinds, along = 0) => {
    const n = kinds.length, side = v > 0 ? 1 : -1, tops = [], L = [...kinds].map((kind, i) => { const k = kind.toLowerCase(), lit = kind !== k, e = i - (n - 1) / 2, x = u + e * (n > 2 ? .60 : .66), y = v + side * (n > 2 && i === 1 ? .26 : 0) - side * (k === 'k' ? .16 : 0), sd = rnd(turn * 7) < .3 && k !== 'k' ? 1 : -1; const {props = [], ...q} = lit ? k === 'k' ? held(sd, {holds2: true, out: .10, lift: .55 + .3 * rnd(turn * 5)}) : turn & 1 ? tall(sd, {out: .4}) : held(sd, {out: .25, lift: .1 + .5 * rnd(turn * 9)}) : {high: k === 'k' ? EASY[turn % 3] : k === 'o' ? 'back' : FREE[turn % 4], kindly: 2, ...(k === 'o' ? {stoop: .06} : {})}, spec = wear({g: 'grown', o: 'old', k: 'kid'}[k], lit ? k === 'k' || sd > 0 ? GB : G1 : NO, road.to(x, y), tops); tops.push(spec.top); return S.stand(spec, road, x, y, [-.42 - e * .42 + along, -side], q.high, {v: rnd(turn * 13), ...q}, props); });
    if (turn % 3 && n > 1) { L[0].talks = .5; S.talks.push(L[0]); } return shines(L); };

  for (const [a, d, who] of [[-1174.9, 8.8, 'GkK'], [-1124.9, 8.8, 'gO'], [-1084.4, -8.8, 'Kg'], [-1014.9, -8.8, 'GK'], [-991.9, 8.8, 'KgK'], [-935.9, 8.8, 'oG'], [-885.9, -8.8, 'gK'], [-841.9, -8.8, 'gG'], [-783.8, 8.9, 'KGk'], [-719.9, -8.8, 'Ko'], [-673.8, 8.8, 'gG'], [-612.8, -8.8, 'gKK'], [-556.8, 8.8, 'GK'], [-503.8, 8.9, 'O'], [-489.8, -8.8, 'gK'], [-419.8, 8.8, 'KgK'], [-368.8, -8.8, 'Go'], [-312.8, 8.8, 'Gk'], [-274.8, -8.8, 'gG'], [-173.8, 8.9, 'gKK'], [-134.2, 8.9, 'oG'], [-37.8, -8.8, 'GK'], [11.2, 8.8, 'KgG'], [57.2, -11.3, 'gK'],
    [198.2, -8.9, 'GkK'], [233.3, 8.7, 'gG'], [294.3, 8.7, 'Kg'], [392.3, -9.0, 'KgK'], [460.3, 8.6, 'GK'], [481.3, -9.0, 'oG'], [547.3, 8.7, 'gKK'], [622.3, -8.9, 'gG'], [637.3, 10.1, 'GK'], [704.3, 8.7, 'O'], [765.3, -8.9, 'KgK'], [804.3, 8.7, 'gG'], [841.3, 8.7, 'GkK'], [873.3, -8.9, 'gK']]) group(K, a, d, who);
  for (const [u, v, who] of [[45, 9.8, 'KgG'], [100.1, -8.9, 'Go'], [144.2, 8.7, 'GK'], [165.3, -9.8, 'G']]) group(A4, u, v, who);
  for (const [a, v, who] of [[996.5, 9.6, 'gK'], [1037.5, -9.7, 'Go'], [1085.5, -11.5, 'G'], [1143.5, 9.6, 'gKK'], [1227.6, -9.7, 'GK'], [1237.6, 9.5, 'KgK'], [1314.6, 10.9, 'gG'], [1343.7, -9.8, 'gK'], [1414.7, -9.8, 'oG'], [1455.7, 9.5, 'KgG'], [1496.8, 9.5, 'Go'], [1529.9, -9.6, 'gKK']]) group(Ju, a, v, who);

  /* === and the neighbors who walk there every evening: every second one with empty hands carries a lantern === */
  let count = 0; const carry = p => { const {props, ...q} = tall(-1, {out: .7}), now = {body: folk.body({...p.spec, grip: G1}), first: 0, things: [...p.things, folk.solid(props[0])], ...q}, was = {}; for (const k in now) was[k] = p[k]; p.lights = now; p.everyday = was; folk.daily.push(day => { Object.assign(p, day === FRIDAY ? now : was); p.lamp = day === FRIDAY ? p : null; }); };
  for (const p of folk.people.slice(0, people0)) if (!(p.out || p.park || p.trail || p.free || !p.track || p.low !== 'walk' || p.things.length || p.leash || p.leads || p.lamp) && /^(swing|pockets|easy)$/.test(p.high) && westOf(p.mid[0], p.mid[1]) > -1204 && count++ % 2 === 0) carry(p);

  /* === the marks of the evening === */
  for (const p of trailers) { p.park = true; trail.people.push(p); } const only = folk.people.slice(people0); for (const p of only) p.day = FRIDAY;
  folk.daily.push(day => { const on = day === FRIDAY; for (const p of only) p.gone = !on; for (const p of home) { p.gone = on; if (p.leash) p.leash.gone = on; } });
  return {parade: strolls?.list.slice(known), only, home, street: folk.people.slice(street0)};
}
