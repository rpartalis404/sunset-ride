// THE LITTLE MAP OF THE PARK on the boards with a roof: drawn by the game itself from what it knows of the real park (roads, paths, lakes, the place of every tree, the dry meadows, the trail), from the ocean to Blue Heron Lake.
//   drawMap(g, w, h, {world, way})      paints it into a canvas          spotOn(x, z) → [0..1 from the left, 0..1 from the top], where a place of the world lies on it (small.js sets the red point there)
import {PATHS} from './paths.js';
import {inPark} from './meadows.js';
import {PARK_END} from '../world/region.js';
export const FRAME = {x0: -1768, z0: -1592, wide: 3520, high: 1045, w: 1024, h: 304};   // 3.44 m to a point
const S = FRAME.w / FRAME.wide, X = x => (x - FRAME.x0) * S, Z = z => (z - FRAME.z0) * S;
export const spotOn = (x, z) => [(x - FRAME.x0) / FRAME.wide, (z - FRAME.z0) / FRAME.high];
export function drawMap(g, {world, way}) {
  const {w, h} = FRAME, north = x => -1360 - (x + 1680) * .0578, south = x => -530 - (x + 1640) * .064, line = p => { g.beginPath(); p.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo'](X(x), Z(z))); }, shape = p => { line(p); g.closePath(); };
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.lineJoin = g.lineCap = 'round';
  g.fillStyle = '#a49a78'; g.fillRect(0, 0, w, h); g.fillStyle = '#8f8462'; for (let x = -1640; x < 1760; x += 80) for (const [a, b] of [[north(x) - 190, north(x) - 14], [south(x) + 14, south(x) + 190]]) g.fillRect(X(x + 9), Z(a), 62 * S, (b - a) * S);   // the blocks of houses north and south of it
  g.fillStyle = '#c7b98c'; g.fillRect(0, 0, X(-1712), h); g.fillStyle = '#6f8d4a'; shape([[-1676, north(-1676) + 10], [1800, north(1800) + 10], [1800, south(1800) - 10], [-1676, south(-1676) - 10]]); g.fill();
  const dry = world.glade.dry; if (dry) { g.fillStyle = '#b9964a'; for (let z = -1540; z < -560; z += 7) for (let x = -1590; x < 1750; x += 7) if (dry(x, z) > .5) g.fillRect(X(x) - 1.2, Z(z) - 1.2, 2.4, 2.4); }
  { const {trees} = world.woods; g.fillStyle = 'rgba(20,52,22,.50)'; for (let i = 0; i < trees.count; i++) if (trees.size[i] && trees.kind[i] < 9 && inPark(trees.x[i], trees.z[i]) > .1 && trees.x[i] < 1760) { const r = 1.5 + .9 * trees.size[i]; g.fillRect(X(trees.x[i]) - r / 2, Z(trees.z[i]) - r / 2, r, r); } }
  for (const l of world.L.lakes) { g.fillStyle = '#1f5f8c'; g.strokeStyle = '#123f5e'; g.lineWidth = 1; shape(l.shore); g.fill(); g.stroke(); g.fillStyle = '#5d7d40'; for (const p of l.islands) { shape(p); g.fill(); g.stroke(); } }
  g.strokeStyle = 'rgba(214,190,140,.62)'; g.lineWidth = .9; for (const [, , , x0, z0, ...rest] of PATHS) { const p = [[x0 / 4, z0 / 4]]; let x = x0, z = z0; for (let i = 0; i < rest.length; i += 2) p.push([(x += rest[i]) / 4, (z += rest[i + 1]) / 4]); line(p); g.stroke(); }
  const ways = world.roads.ways.map(o => { const p = []; for (let i = 0; i < o.p.length; i += 2) p.push([o.p[i], o.p[i + 1]]); return [p, Math.max(1.4, o.half * 2 * S)]; }); for (const [color, more] of [['#3f4a2c', 1.8], ['#ddd2ae', 0]]) { g.strokeStyle = color; for (const [p, b] of ways) { g.lineWidth = b + more; line(p); g.stroke(); } }
  const trail = []; for (let s = 0; s <= PARK_END; s += 5) trail.push(way.xz(s, 0)); for (const [color, b] of [['#f0e6c8', 6.4], ['#a3170a', 3.8]]) { g.strokeStyle = color; g.lineWidth = b; line(trail); g.stroke(); }
  // names, and four pictures of what one rides past
  const say = (text, x, z, px = 15, align = 'center', color = '#171208') => { g.font = `700 ${px}px Overpass, sans-serif`; g.textAlign = align; g.lineWidth = 3.4; g.strokeStyle = 'rgba(222,210,170,.80)'; g.strokeText(text, X(x), Z(z)); g.fillStyle = color; g.fillText(text, X(x), Z(z)); };
  const mill = (x, z) => { g.save(); g.translate(X(x), Z(z)); g.strokeStyle = g.fillStyle = '#171208'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-3.4, 9); g.lineTo(-1.8, -2); g.lineTo(1.8, -2); g.lineTo(3.4, 9); g.fill(); g.beginPath(); for (const a of [.5, 2.07]) { g.moveTo(Math.cos(a) * 10, -3 + Math.sin(a) * 10); g.lineTo(-Math.cos(a) * 10, -3 - Math.sin(a) * 10); } g.stroke(); g.restore(); };
  mill(-1552, -1242); mill(-1485, -652); g.save(); g.translate(X(-1738), Z(-1000)); g.rotate(-Math.PI / 2); g.font = '700 14px Overpass, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#3a2f1a'; g.fillText('OCEAN BEACH', 0, 4); g.restore();
  g.save(); g.translate(X(-560), Z(-1160)); g.fillStyle = '#2a1608'; g.beginPath(); g.moveTo(11, 3); g.quadraticCurveTo(11, -4, 3, -5); g.quadraticCurveTo(-3, -11, -8, -5); g.quadraticCurveTo(-13, -2, -11, 3); g.quadraticCurveTo(-9, 8, -7, 3); g.lineTo(-5, 9); g.lineTo(-3, 9); g.lineTo(-2, 3); g.lineTo(6, 3); g.lineTo(7, 9); g.lineTo(9, 9); g.fill(); g.restore();
  say('Bison', -470, -1128, 15, 'left'); say('Windmills', -1500, -1195, 14, 'left'); say('Spreckels Lake', -130, -1290, 14, 'left', '#0c2f49'); say('Lloyd Lake', 905, -1268, 14, 'left', '#0c2f49'); say('Blue Heron Lake', 1400, -905, 15, 'center', '#0c2f49'); say('Strawberry Hill', 1462, -1070, 13); say('GOLDEN GATE PARK', -150, -905, 25, 'center', '#12200c'); say('Fulton Street', -700, -1462, 12, 'center', '#2f2716'); say('Lincoln Way', -350, -566, 12, 'center', '#2f2716');
  g.save(); g.translate(X(1668), Z(-655)); g.fillStyle = '#171208'; g.beginPath(); g.moveTo(0, -13); g.lineTo(5, 5); g.lineTo(0, 1.5); g.lineTo(-5, 5); g.fill(); g.font = '700 12px Overpass, sans-serif'; g.textAlign = 'center'; g.fillText('N', 0, 17); g.restore();
  g.strokeStyle = '#3a2414'; g.lineWidth = 7; g.strokeRect(0, 0, w, h); g.restore();
}
