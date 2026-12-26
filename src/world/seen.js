// WHAT CAN BE SEEN FROM WHERE. The line of a ride never changes, so tools/bake-seen.mjs has looked around from every 12 m of it, in all directions, and written down which meshes show at least one pixel.
// The game draws only those (and what still throws a shadow into the picture). A mesh the table does not know is always drawn, so a stale table can cost speed but never hide anything new.
import {D3, N3, westOf, northOf} from '../shared/frame.js';
/** the surf ride's line through the table. Its meters go by the place of the eye, not by the clock: south along the waves, then in to the log. at: the meter of a place in the world, point: the place at meter s, `side` meters beside it. sides and high: from where the tool looks around */
export const seaLine = {end: 1445, high: [1.2, 5.6], sides: s => s < 48 ? [0, -130, -65, 30] : s < 1245 ? [0, -30, 30] : [0, -8, 8],
  at: p => { const a = westOf(p.x, p.z), d = northOf(p.x, p.z); return a < 1848 && d < 330 ? Math.min(1444, 3093 - a) : Math.max(0, Math.min(1245, 1445 - d)); },
  point: (s, side, o) => { const wave = s < 1245, d = wave ? 1445 - s : 200 + side, a = wave ? 1848 + 87 * Math.min(1, (d - 200) / 300) + side : 3093 - s; o.x = a * D3[0] + d * N3[0]; o.z = a * D3[1] + d * N3[1]; }};
/** the name of a mesh in the table: what it is called, where it is and how big */
export const keyOf = o => { if (o.userData.key) return o.userData.key; const b = o.userData.ball, g = o.geometry, s = `${o.name}|${Math.round(b.center.x)}|${Math.round(b.center.z)}|${Math.round(b.radius)}|${(o.userData.net ?? g.index ?? g.attributes.position).count}`; let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
/** T: seen.bin {step, places: [{name, rows}], keys, street, park}. Gives (place, meter) => a list with 1 for every mesh of picture.solids worth drawing there, or null */
export function readSeen(T, solids) {
  const at = new Map(); T.keys.forEach((k, i) => { const l = at.get(k); if (l) l.push(i); else at.set(k, [i]); }); const slot = solids.map(o => o.userData.moves ? null : at.get(keyOf(o)) ?? null), wide = Math.ceil(T.keys.length / 8), now = new Uint8Array(solids.length); let was = '';
  const ask = (place, s) => { const bits = T[place]; if (!bits) return null; const k = Math.max(0, Math.min(bits.length / wide - 1, Math.round(s / T.step))), id = place + k; if (id === was) return now; was = id; const o = k * wide; for (let i = 0; i < solids.length; i++) { const l = slot[i]; if (!l) { now[i] = 1; continue; } let y = 0; for (let j = 0; j < l.length; j++) y |= bits[o + (l[j] >> 3)] >> (l[j] & 7) & 1; now[i] = y; } return now; };
  ask.unknown = slot.filter(l => !l).length; ask.fresh = !!T.sea; return ask;   // fresh: baked after the bike learned to ride up. An older table does not know the trail and would hide it
}
