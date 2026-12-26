// JUDAH STREET WEST OF 43RD: who stands where. One table in meters of the real street (a = west of 33rd Avenue): the buildings from the city's outlines, the shops by their names in data/shops.json.
//   shopFront(...)   called by src/street/houses.js for each real house front: notes the place and returns true when the table has something for it
//   raise(land, kitAt)   called by street.js once the ground is known: builds everything in the table
// What is written on a sign, its colors and its place come from real-shops.js (made by tools/bake-fronts.mjs), the rest of a front from known.js, the pieces like no other from landmarks.js. The game has nothing to do with these shops. Plain numbers, runs in the street's worker.
import {W, D3, N3, westOf, shade, hex} from '../shared/frame.js';
import {bx, wall, frame, card, glow} from '../shared/kit.js';
import {tiles} from '../street/fronts.js';
import {H} from './rooms.js';
import {C, shop, entry, blank, above, edge, put, signOn, goose, windowIn} from './fronts.js';
import {ROOM} from './inside.js';
import {JU} from './where.js';
import {AT, uvOf} from './sign-list.js';
import {flat, body} from './homes.js';
import {SHOPS, BUILDINGS} from './real-shops.js';
import {signOf, knownOf} from './known.js';
import {PUT, MORE, stPaul, corner45, blocks, drivers, escape} from './landmarks.js';
export const lampsAt = (n, h, w, i, sway = 0) => Array.from({length: n}, (_, k) => [(k + .5) / n, h + (k % 2 ? sway : 0), w, i]);
// how each kind of shop looks from outside when nothing else is known; the rooms themselves are in inside.js
const KIND = {
  surf: {skin: 0x274a5e, trim: 'cream', foot: 0x9fb8b4, tiled: true, dots: 0x3c6f7c, wall: 'white', wall2: 0xbcd0cf, floor: 'pale', ceil: 'white', door: 'red', plan: 'p.4 w1.2 d w1 p.4', head: 3.1, neon: ['open', 1, .75, 2.0], lamps: [[.12, 2.35, -1.5, .85], [.38, 2.35, -2.2, .85], [.63, 2.35, -1.5, .85], [.88, 2.35, -2.2, .85]], amb: .24, deep: 4.2},
  hair: {skin: 0xa9574a, trim: 'cream', wall: 0xe2c9b4, wall2: 0xc98f7c, floor: 'dark', plan: 'p w1.4 d p', lamps: lampsAt(3, 2.25, -1.2, .8), amb: .22, awning: {out: .95, drop: .4, c: [0xe8ddc8, 0xa9574a], step: .3}},
  ouch: {skin: 0x7d8a86, trim: 0xd9cfb8, wall: 0xd8c7a4, floor: 'slate', ceil: 'wood', plan: 'p.5 o p.5', head: 2.95, glass: null, bar: 2.95, lamps: [[.25, 2.25, -1.6, 1.0], [.72, 2.25, -1.6, 1.0]], amb: .24, deep: 5, spill: 1.3},
  kids: {skin: 0x6f8f86, trim: 'cream', foot: 0xc29a5c, tiled: true, wall: 0xf0dfb8, floor: 'pale', plan: 'p w1.6 d p', fas: .5, lamps: lampsAt(3, 2.3, -1.6, .8), amb: .25},
  gull: {skin: 0xcba35c, trim: 'cream', foot: 0x466c6e, tiled: true, dots: 0xd9cdb4, wall: 0xf0e2c2, wall2: 0x9fc0b6, floor: 'wood', door: 'teal', plan: 'p.35 w1.5 d w1 p.35', neon: ['open2', 1, .5, 2.0], lamps: [[.12, 2.3, -1.9, .85], [.37, 2.3, -2.4, .9], [.63, 2.3, -2.4, .9], [.88, 2.3, -1.9, .85]], amb: .22, deep: 4.4, awning: {out: 1.2, drop: .45, c: [0xf0e6d2, 0x2f6f74], step: .36}},
  heels: {skin: 0x3d5244, trim: 0xcbb38c, wall: 0xd2b88a, floor: 'dark', plan: 'p w1.5 d p', glass: 'milk', lamps: lampsAt(2, 2.2, -1.5, 1.0), amb: .18, deep: 3.4},
  quiet: {skin: 0x5a5560, trim: 0xcfc4ae, wall: 0xc9a67c, floor: 'dark', plan: 'p w1.5 d p', fas: .5, lamps: [[.3, 1.15, -1.1, .75, 1]], amb: .10, deep: 3.2, warm: [1, .58, .24]},
  plum: {skin: 0x5b3a56, trim: 'cream', wall: 0xe8dcb8, wall2: 0xd9c48c, floor: 'sand', plan: 'p.3 o1.5 D o1.5 p.3', open: true, head: 3.05, door: 'pale', lamps: lampsAt(5, 2.45, -1.7, .85, -.1), amb: .26, deep: 4.6, awning: {out: 1.55, drop: .55, c: [0xeee4d2, 0x5f7f4a], step: .42}, spill: 1.2},
  sock: {skin: 0x3f7486, trim: 'white', foot: 0xdfe6e4, tiled: true, dots: 0x3f7486, wall: 0xdfe8e2, wall2: 0xc6d8d4, floor: 'white', warm: [1, .86, .66], plan: 'p.35 w1.6 D w1.4 p.35', neon: ['open', 1, .6, 2.0], lamps: lampsAt(4, 2.5, -1.8, .75), amb: .32, deep: 4.2},
  tube: {skin: 0x7b3b2f, trim: 'cream', wall: 0xe4d6bc, floor: 'wood', plan: 'p w1.6 d w1 p', lamps: lampsAt(3, 2.35, -1.6, .9), amb: .22, deep: 3.9},
  wonder: {skin: 0xe9e4d6, trim: 0x2c2a2b, foot: 0xe9e4d6, tiled: true, dots: 0x2c2a2b, wall: 0xd9bd94, wall2: 0xeadfca, floor: 'dark', door: 0xd9a03c, fascia: 0x2c2a2b, plan: 'p.22 w1.6 d1.25 p.22', lamps: lampsAt(3, 2.2, -1.5, .75), amb: .2, deep: 3.4},
  fern: {skin: 0x4f6b4c, trim: 0xe6dcc4, wall: 0xe2dbc0, wall2: 0x9fb287, floor: 'sand', plan: 'p w1.3 d p', lamps: lampsAt(3, 2.35, -1.5, .8), amb: .24, warm: [1, .76, .44], deep: 3.8, awning: {out: 1.0, drop: .42, c: [0xece3cf, 0x6f8a5c], step: .3}},
  ola: {skin: 0x3d6f70, trim: 0xcfa65a, foot: 0xa25a45, tiled: true, dots: 0xd9c89c, wall: 0xe8b45a, wall2: 0xd9774a, floor: 'brick', door: 0xb8452f, plan: 'p.3 w1.7 d w1 p.3', neon: ['open2', 1, .5, 2.0], lamps: lampsAt(4, 2.2, -1.7, .85, -.12), amb: .24, deep: 4.2},
  umber: {skin: 0xe9e4da, trim: 0x2b2c30, foot: 0x2b2c30, wall: 0xf2eee4, floor: 'pale', warm: [1, .80, .54], door: 0x4a6076, plan: 'p.25 w1.5 d w1 p.25', lamps: lampsAt(4, 2.5, -1.4, .75), amb: .28, deep: 4.0},
  moth: {skin: 0x26392f, trim: 0xb8904a, wall: 0xb78a5a, floor: 'dark', ceil: 'cream', door: 0x26392f, plan: 'p.35 w1.5 d p.35', glass: 'milk', lamps: lampsAt(3, 2.15, -1.6, .95), amb: .16, warm: [1, .62, .30], deep: 4.3},
  oar: {skin: 0x234a3c, trim: 0xd8b56a, foot: 0x1f3a31, tiled: true, dots: 0xd8b56a, wall: 0xa9743f, wall2: 0x6d4630, floor: 'dark', door: 0x7a2c22, glass: 'milk', plan: 'p.35 w1 d w1 p.35', lamps: lampsAt(4, 2.2, -1.3, .8), amb: .16, warm: [1, .60, .27], deep: 4.3},
  mud: {skin: 0xb0694a, trim: 0xeadfca, wall: 0xf0e4d0, floor: 'sand', plan: 'p w1.5 d p', lamps: lampsAt(3, 2.3, -1.6, .85), amb: .22, deep: 3.8},
  loaf: {skin: 0xdccba6, trim: 0x8a5a34, foot: 0xeadfc8, tiled: true, wall: 0xf0ddb4, wall2: 0xe2c48c, floor: 'wood', door: 0x8a5a34, plan: 'p.28 w1.4 d w1 p.28', lamps: lampsAt(3, 2.25, -1.6, .9), amb: .24, deep: 3.9, awning: {out: 1.05, drop: .42, c: [0xf0e6d2, 0xc98a3c], step: .33}},
  peach: {skin: 0xeadbc6, trim: 0xb8553c, foot: 0xeadbc6, tiled: true, dots: 0xc96a4a, wall: 0xf2e6cc, wall2: 0xe9c9a0, floor: 'white', door: 0xb8553c, warm: [1, .80, .56], plan: 'p.35 w1.5 D w1.5 p.35', neon: ['open2', 0, .4, 2.0], lamps: lampsAt(5, 2.5, -1.7, .7), amb: .3, deep: 4.15, awning: {out: 1.25, drop: .45, c: [0xf2e9d8, 0xcb6a4c], step: .4}},
  anchovy: {skin: 0x7d3530, trim: 0xd2ab5c, foot: 0x3d665d, tiled: true, dots: 0xe3b758, wall: 0xe0a24e, wall2: 0xb8523a, floor: 'brick', door: 0x2f6a5e, plan: 'p.35 w1.6 d w1.2 p.35', neon: ['open', 1, .5, 2.05], lamps: lampsAt(5, 2.15, -1.7, .75, .22), amb: .22, warm: [1, .62, .30], deep: 4.3},
  legs: {skin: 0xb9c6c4, trim: 'white', wall: 0xe9dfcc, wall2: 0xcfd9d2, floor: 'pale', plan: 'p.35 w1.2 w1.2 d w1.2 p.35', sill: .75, lamps: lampsAt(4, 2.5, -2.0, .85), amb: .26, warm: [1, .74, .44], deep: 4.6},
  dog: {skin: 0x2f4a56, trim: 0xcaa25c, foot: 0x3b2c26, planks: true, wall: 0xb27a45, wall2: 0x5d4334, floor: 'dark', door: 0x9a3f2c, glass: 'milk', plan: 'p.35 w1.5 d w1.2 p.35', neon: ['open', 1, .5, 2.0], lamps: lampsAt(4, 2.2, -1.3, .8), amb: .16, warm: [1, .60, .27], deep: 4.3},
  cup: {skin: 0x9a5a3a, trim: 0xeee2cc, foot: 0x6d4230, planks: true, wall: 0xe8cfa2, wall2: 0xd2a878, floor: 'wood', door: 0x2f6066, plan: 'p.35 w1.6 d w1.2 p.35', lamps: lampsAt(4, 2.3, -1.6, .85, .1), amb: .22, deep: 4.4},
  office: {skin: 0x2f6f74, trim: 'white', wall: 0xf0e4ca, wall2: 0xd9b06a, floor: 'slate', plan: 'p.3 w1.6 d p.3', fas: .95, neon: ['open2', 0, .3, 1.95], lamps: lampsAt(3, 2.3, -1.5, .9), amb: .24, deep: 3.8},
};
// the buildings. s: side (1 north), a: from, to; d: front wall from the middle of Judah; whole: this part builds all of it (its lot has no front of its own in the records), else only the front. deep, h: how far back and how high.
// c, t, foot: walls, trim, ground floor. line: edge of the roof (cap, cornice, tiles, shingles, step, curve, peak). up: the stories above (fronts.js, above). sides: what one sees of the side walls ('E'/'W' toward an avenue, 'e'/'w' over a lower neighbor)
// units, from east to west: [from, to, 'the shop by its name' | flat | entry | blank, changes]. make: a building of its own. What is not written here comes from the table of fronts (BUILDINGS): colors, the roof
const N = 1, S = -1;
export const TABLE = [
  /* ----- 43rd to 44th ----- */
  {s: N, a: [957.3, 977.1], d: 12.3, deep: 28, h: 7.5, whole: 1, make: 'church'},
  {s: N, a: [1000.6, 1007.9], d: 11.7, deep: 7.7, h: 3.9, whole: 1, line: 'cap', sides: '', units: [[1000.6, 1007.9, 'Lightheaded Studio']]},
  {s: N, a: [1007.9, 1026.4], d: 11.7, deep: 7.7, h: 5.9, whole: 1, line: 'tiles', sides: 'W', up: {slots: 'snsns', tall: 1.2}, units: [[1007.9, 1026.4, 'flat', {door: .5, base: 2.75, seed: 6, hood: 1}]]},
  {s: S, a: [1011.8, 1018.6], d: 12.5, deep: 22.8, h: 5.2, whole: 1, c: 0xf1ede2, t: 0x1f1d1c, line: 'cap', sides: '', units: [[1011.8, 1018.6, 'Aqua Surf Shop']]},
  {s: S, a: [1018.6, 1029.4], d: 12.5, deep: 22.8, h: 4.9, whole: 1, line: 'cap', sides: 'W', units: [[1018.6, 1029.4, 'Maxwell Window Shades']]},
  /* ----- 44th to 45th ----- */
  {s: N, a: [1050.8, 1079.6], d: 11.8, deep: 15.3, h: 4.5, whole: 1, line: 'tiles', sides: 'E', art: [['r', 'm:wave', 7.4, 1.35]], units: [[1050.8, 1060.6, 'Judahlicious'], [1060.6, 1069.0, 'Mixto'], [1069.0, 1079.6, 'Sunset Youth Services']]},
  {s: N, a: [1079.6, 1095.0], d: 11.7, deep: 30, h: 5.2, whole: 1, line: 'cap', sides: 'ew', units: [[1079.6, 1095.0, 'Other Avenues']]},
  {s: N, a: [1095.0, 1106.0], d: 11.6, deep: 7.6, h: 4.85, whole: 1, c: 0x3b3f78, t: 0xdadde2, line: 'cap', sides: '', units: [[1095.0, 1106.0, 'Sunset Social']]},
  {s: N, a: [1106.0, 1120.6], d: 11.6, deep: 7.6, h: 4.3, whole: 1, c: 0xcfc4a4, t: 0xa89b7c, line: 'cap', sides: 'W', units: [[1106.0, 1120.6, 'shut']]},
  {s: S, a: [1050.8, 1064.8], d: 12.4, deep: 7.7, h: 6.2, whole: 1, line: 'shingles', sides: 'E', up: {slots: 'ssns', tall: 1.25, boxes: .2}, units: [[1050.8, 1064.8, 'flat', {door: .72, gates: [1053.6], gate: 0x5a4435, seed: 24}]]},
  {s: S, a: [1064.8, 1072.0], d: 12.0, deep: 8.1, h: 4.3, whole: 1, c: 0x3a2a25, t: 0xf1efea, line: 'cap', sides: 'e', units: [[1064.8, 1072.0, 'Mango Medley']]},
  {s: S, a: [1079.6, 1094.8], d: 12.6, deep: 23, h: 5.9, whole: 1, line: 'cap', sides: '', up: {slots: 'nnnnnnn', tall: 1.5, boxes: 0}, units: [[1079.6, 1087.0, 'Dentist'], [1087.0, 1094.8, 'KPL Designs']]},
  {s: S, a: [1094.9, 1123.5], d: 12.3, deep: 16, h: 16.1, whole: 1, make: 'corner', c: 0x8c8459, t: 0x242527, sides: 'eW', units: [[1094.9, 1114.0, '3945 Judah St'], [1114.0, 1123.5, 'Matcha & Me']]},
  /* ----- 45th to 46th ----- */
  {s: N, a: [1144.7, 1159.6], d: 11.1, deep: 14.8, h: 9, whole: 1, line: 'cap', sides: 'Ew', up: {slots: 'wnnw', boxes: 0}, fire: 1, units: [[1144.7, 1159.6, 'flat', {door: .5, gates: [1147.0], gate: 0x7a5a40, seed: 4, iron: 1}]]},
  {s: N, a: [1177.7, 1218.5], d: 26.8, deep: 15, h: 4.6, whole: 1, line: 'cap', sides: 'Ew', units: [[1177.7, 1186.5, 'Golden Gate Pizza & Indian Cuisine'], [1186.5, 1200.6, 'LaunderLand'], [1200.6, 1218.5, '7-Eleven']]},
  {s: S, a: [1144.5, 1154.7], d: 11.8, h: 4.2, t: 0x59626b, line: 'cap', units: [[1144.5, 1154.7, 'Outerlands']]},
  {s: S, a: [1154.7, 1162.1], d: 11.9, h: 4.6, line: 'tiles', units: [[1154.7, 1162.1, "Celia's by the Beach"]]},
  {s: S, a: [1162.1, 1170.6], d: 12.1, h: 5.9, line: 'step', up: {kind: 'none'}, units: [[1162.1, 1170.6, "Celia's by the Beach", {second: 1, plan: 'p.9 w1 p.7 w1 p2.6', head: 2.7, bar: 2.7, sill: .7, fas: .4, sign: null, goose: 0}]]},
  {s: S, a: [1170.6, 1178.0], d: 11.8, h: 6.6, foot: 0xece9e2, line: 'cap', up: {slots: 'ss', boxes: 0}, units: [[1170.6, 1171.7, 'blank'], [1171.7, 1175.0, 'Tuesday Tattoo'], [1175.0, 1178.0, 'Holistic Adjustments']]},
  {s: S, a: [1178.0, 1186.0], d: 12.6, h: 7.0, line: 'cap', up: {slots: 'ww', boxes: .5}, units: [[1178.0, 1181.8, 'Hyrba'], [1181.8, 1186.0, 'Black Jet Luncheonette']]},
  {s: S, a: [1186.0, 1193.5], d: 12.6, h: 5.6, line: 'gable', up: {slots: '.x', tall: 1.1}, units: [[1186.0, 1189.4, 'side', {c: 0xdc8a68}], [1189.4, 1193.5, 'Case for Making']]},
  {s: S, a: [1193.4, 1200.9], d: 11.7, h: 4.9, line: 'cap', units: [[1193.4, 1197.1, 'Thai Cottage'], [1197.1, 1200.9, 'Woods Outbound']]},
  {s: S, a: [1200.9, 1208.4], d: 12.1, h: 6.9, line: 'spanish', up: {slots: 'aaaaa', boxes: 0, tall: 1.35}, units: [[1200.9, 1203.2, 'entry', {door: 0x1e1f21}], [1203.2, 1208.4, 'Pemulis Water & Power']]},
  {s: S, a: [1208.4, 1219.6], d: 12.1, h: 5.9, line: 'tiles', up: {slots: 'ssss', tall: 1.1, boxes: .2}, units: [[1208.4, 1219.6, 'Western Sunset Market']]},
  /* ----- 46th to 47th ----- */
  {s: N, a: [1239.2, 1249.9], d: 11.4, deep: 28, h: 4.3, whole: 1, make: 'variety'},
  {s: N, a: [1249.9, 1264.8], d: 11.5, deep: 30, h: 4.4, whole: 1, make: 'hall', sides: 'w'},
  {s: N, a: [1279.9, 1287.8], d: 11.6, h: 4.3, line: 'cap', units: [[1279.9, 1287.8, 'San Francisco Gem and Mineral Society']]},
  {s: S, a: [1239.8, 1249.7], d: 11.9, h: 7.4, line: 'cornice', up: {slots: 'bb', boxes: 0}, units: [[1239.8, 1249.7, 'Thanh Long']]},
  {s: S, a: [1256.7, 1264.7], d: 12.1, h: 4.7, line: 'cap', units: [[1256.7, 1260.7, 'H&B Day Spa'], [1260.7, 1264.7, "Karen's Salon"]]},
  {s: S, a: [1303.1, 1314.0], d: 12.7, deep: 27, h: 9, whole: 1, line: 'cap', sides: 'eW', up: {slots: 'www', boxes: 0}, units: [[1303.1, 1314.0, 'flat', {door: .5, seed: 31}]]},
  /* ----- 47th to 48th ----- */
  {s: N, a: [1333.1, 1344.1], d: 11.5, deep: 27, h: 9.3, whole: 1, line: 'cap', sides: 'E', up: {slots: 'sss', boxes: .2}, units: [[1333.1, 1344.1, 'flat', {door: .5, seed: 7}]]},
  {s: N, a: [1344.1, 1359.3], d: 11.1, deep: 26, h: 12, whole: 1, line: 'cap', sides: 'e', up: {slots: 'bssb', boxes: .2}, units: [[1344.1, 1359.3, 'flat', {brick: 0x9a5f49, door: .5, gates: [1346.4, 1357.0], gate: 0xc79f78, seed: 9}]]},
  {s: N, a: [1359.3, 1374.6], d: 11.0, deep: 26, h: 11.9, whole: 1, line: 'cap', sides: '', up: {slots: 'bssb', rows: 3, boxes: .3}, units: [[1359.3, 1374.6, 'flat', {door: .5, seed: 12, open: 1}]]},
  {s: N, a: [1374.6, 1389.9], d: 11.1, deep: 23, h: 9.2, whole: 1, line: 'cap', sides: '', up: {slots: 'bssb', rows: 3, boxes: .3}, units: [[1374.6, 1389.9, 'flat', {door: .5, seed: 15, open: 1}]]},
  {s: N, a: [1397.4, 1407.9], d: 11.5, deep: 29, h: 5.4, whole: 1, make: 'light', line: 'tiles', sides: 'W', units: []},
  {s: S, a: [1333.8, 1361.4], d: 12.4, deep: 15.5, h: 9.2, whole: 1, line: 'cap', sides: 'Ew', up: {slots: 'xxxxxx', boxes: 0}, coats: ['wall', 'topC'], motel: 1, units: [[1333.8, 1343.6, "Pitt's Pub"], [1343.6, 1361.4, 'flat', {door: .84, gates: [1346.6, 1351.4], gate: 0xefe2b0, seed: 17}]]},
  /* ----- 48th to La Playa ----- */
  {s: N, a: [1428.0, 1437.8], d: 10.9, deep: 28, h: 7.3, whole: 1, line: 'cap', sides: 'E', up: {slots: 'ww', boxes: .3, lit: .6}, units: [[1428.0, 1437.8, "Ruby's"]]},
  {s: N, a: [1461.5, 1484.4], d: 11.5, deep: 16, h: 8.7, whole: 1, line: 'cap', sides: 'ew', up: {slots: 'sssss', boxes: 0, cool: 1, lit: .5}, coats: ['wall', 'topC'], units: [[1461.5, 1484.4, 'flat', {door: .16, gates: [1464.4, 1468.6], gate: 0x2a2a2c, open: 1, seed: 21}]], inn: 1},
  {s: N, a: [1488.8, 1501.3], d: 12.1, h: 7.6, line: 'shingles', up: {slots: 'oso', lit: .6, boxes: 0}, foot: 0xd8352a, units: [[1488.8, 1501.3, 'Java Beach Cafe']]},
  {s: S, a: [1495.5, 1502.4], d: 12.3, deep: 9.6, h: 2.95, whole: 1, make: 'drivers', sides: 'ew'},
  {s: S, a: [1450.1, 1465.3], d: 12.8, deep: 18, h: 8.9, whole: 1, line: 'cap', sides: 'ew', up: {slots: 'wnnw', boxes: 0}, units: [[1450.1, 1465.3, 'flat', {door: .5, gates: [1452.6, 1462.8], gate: 0x6e4a4a, seed: 36}]]},
];
/* ---------- the real street over it: the shops by name, the colors of the fronts (real-shops.js) ---------- */
const BY = new Proxy({}, {get: (_, name) => SHOPS.find(q => q.key === name) ?? SHOPS.find(q => q.key.startsWith(name))}),   // a name may grow in the table ("Pemulis" became "Pemulis Water & Power")
  CLOTHES = ['skin', 'trim', 'door', 'foot'];
/** the options of shop() for a shop that is in the table: what its kind looks like, over it what the notes say, over that what known.js says */
const unitOf = (key, more = {}) => { const q = BY[key]; if (!q) return null; const k = knownOf(q), s = signOf(q), room = k.room === undefined ? q.room : k.room, {awning, ...base} = KIND[room] ?? KIND.umber, o = {...base, seed: q.id.length * 5 + Math.round(q.a[0]), key, kind: room}; for (const c of CLOTHES) if (q[c] !== undefined) o[c] = q[c]; if (q.skin !== undefined && q.foot === undefined) o.foot = q.skin; if (q.awn) o.awning = {out: 1.05, drop: .42, step: .5, c: q.awn};
  if (q.name && s.m) Object.assign(o, {sign: 'n:' + q.id, way: s.way, signAt: s.at, signY: s.sy}); if (k.on) o.sign = null; if (k.glass || q.glass && !k.room) o.letters = [['g:' + q.id, 0, 1.5]]; Object.assign(o, k.k, more); o.name = 'n:' + q.id; o.out = more.second ? null : k.out; return o; };
for (const e of TABLE) { const B = BUILDINGS.find(b => b.s === e.s && Math.min(b.a[1], e.a[1]) - Math.max(b.a[0], e.a[0]) > .6 * (e.a[1] - e.a[0])) ?? {}; e.wall = B.c; e.topC = B.topC; e.c ??= B.c ?? 0xe0d4bc; e.t ??= B.t ?? 0xf4f0e8; e.foot ??= B.foot; e.roofC = B.roofC; e.sideC = B.sideC; if (e.up && B.bayC !== undefined) e.up.bayC = B.bayC; if (e.coats) e.up.coats = e.coats.map(k => e[k] ?? e.c); }
/** every house front on Judah for the riding rules: [side, from, to, distance from the middle]. placed = the city's own houses */
export const frontsOf = placed => [...TABLE.map(e => [e.s, ...e.a, e.d]), ...placed.filter(l => l.street === 'J' && l.ax && !l.shop).map(l => [l.side, Math.min(l.lo, l.hi), Math.max(l.lo, l.hi), Math.abs(l.m[1] - JU)])];
const find = (a, side) => TABLE.find(e => e.s === side && a > e.a[0] - .8 && a < e.a[1] + .8);
/** is this lot built from the table as a whole? (streets worker: such a lot has no front of its own) */
export const isWhole = b => { const e = b.front && b.front.street === 'J' ? null : TABLE.find(e => e.whole && e.s === Math.sign(b.cd - JU) && b.ca > e.a[0] - 1 && b.ca < e.a[1] + 1 && Math.abs(b.cd - JU) < 45); return !!e && b.front === null; };
/** what the houses' builder asks for each real front on Judah: true when the table has it. It is built a moment later, by raise(), because the shops need to know the ground */
export function shopFront(K, F, w, h, yr, seed, c, a, side) { const e = find(a, side); if (!e || e.whole) return !!e && Math.abs(a - (e.a[0] + e.a[1]) / 2) < 12 && e.make === 'corner'; e.job = {K, F, w, h}; return true; }
/* ---------- one building of the table: its ground floor unit by unit, then the stories, then the edge of the roof ---------- */
function build(K, F, w, land, e) {
  const roof = e.job ? Math.max(5.1, e.job.h) : Math.max(e.h, 3.6),   /* the sides and the back of a lot with a front of its own come from houses.js: the same height, or one looks onto its gravel */
    c = C(e.c), t = C(e.t), west = westOf(F.o[0], F.o[2]), uOf = a => e.s > 0 ? west - a : a - west, onGround = G => (u, z = .7) => { const p = G.P(u, 0, z); return land.ground(p[0] * D3[0] + p[2] * D3[1], p[0] * N3[0] + p[2] * N3[1]) - G.o[1]; }, lie = onGround(F), seed = Math.round(e.a[0] * 7);
  const span = q => { const L = [uOf(q[0]), uOf(q[1])].sort((a, b) => a - b); return [Math.max(0, L[0]), Math.min(w, L[1])]; };
  // a corner shop has a door to the avenue in its side wall (streetWall in the houses' fronts.js): its inner side
  const open = e.whole ? [...(e.sides ?? '')].map(q => (e.s > 0 ? {E: 'R', W: 'L'} : {E: 'L', W: 'R'})[q]) : [], gate = (a, b) => { const s = open.includes('L') && a < .1 ? 1 : open.includes('R') && b > w - .1 ? -1 : 0; return s ? {gate: [s, .385, -.75, -1.80, 2.26, 'wood']} : {}; };
  /** one shop between u0 and u1 of the wall G */
  const set = (G, a, b, key, more, y0, top) => { const o = unitOf(key, more), ground = onGround(G); if (!o) return 0; const r = shop(K, G, a, b, ground, {top: top ?? roof + .42, ...(G === F ? {...gate(a, b), ends: [a < .1, b > w - .1]} : {ends: [a < .1, false]}), ...o, room: ROOM[o.kind] ?? null, more: (K, G, q) => { q.o = o; q.sign = o.name; q.top = roof + .42; q.c = c; MORE[key]?.(K, G, q); } });
    const p0 = G.P(0, 0, 0), av = Math.abs(G.r[0] * D3[0] + G.r[2] * D3[1]) > .5, q0 = av ? westOf(p0[0], p0[2]) : 0, dir = av ? Math.sign(G.r[0] * D3[0] + G.r[2] * D3[1]) : 1; for (const [what, a1, z, ...more] of o.out ?? []) { const u = (a1 - q0) * dir; if (u < a - 1.2 || u > b + 1.2) continue; put(G, u, z, (K, G, S) => PUT[what](K, G, S, ...more)); } return r.y1; };
  if (e.make === 'church') { const q = BY["St. Paul's Presbyterian Church"]; stPaul(K, F, w, lie, e, 'n:' + q.id); return roof; }
  if (e.make === 'corner') { corner45(K, F, w, lie, roof, e, () => { for (const q of e.units) { const [a, b] = span(q); set(F, a, b, q[2], q[3], 0, 5); } }); return roof; }
  if (e.make === 'variety') { blocks(K, F, w, e.deep, e.h, c, e.roofC ?? 0x8a6a55, E => { set(E, 0, 10.7, 'Sunset Variety', {}, 0, e.h); set(E, 10.7, 16.7, 'Bright Moments', {}, 0, e.h); return 16.7; }); return roof; }
  if (e.make === 'drivers') { drivers(K, F, w, e.deep, lie, C(0xefe6d4), C(0xd8602f), e.roofC ?? 0xb34b34); return roof; }
  const tops = [];
  if (e.make === 'hall') { // the music hall in the former church: closed panels between wide posts, dark gates on the left, one glass door with light behind it
    const f = lie(w / 2) + .02, y = v => f + v, D = K.d, panel = C(0xcdb692), dark = C(0x2e3134), holes = [{u0: .9, u1: 4.5, y0: y(0), y1: y(2.7), d: .35}, {u0: w - 5.1, u1: w - 3.5, y0: y(0), y1: y(2.5), d: .5}]; wall(K, F, 0, w, -1.6, roof + .42, holes, c); for (let k = 0; k < 2; k++) { const a = .94 + k * 1.77; bx(K, F, a, a + 1.72, y(.04), y(2.66), -.35, -.28, dark, 2); for (let i = 0; i < 9; i++) bx(D, F, a + .08 + i * .18, a + .14 + i * .18, y(.12), y(2.58), -.28, -.26, shade(dark, 1.5), 2); }
    for (const [a, b] of [[5.2, 7.4], [7.6, 9.6], [w - 3.2, w - .7]]) { bx(K, F, a, b, y(.3), y(2.7), 0, .05, panel, 2); for (const [x, z, p, q] of [[a, b, .3, .38], [a, b, 2.62, 2.7], [a, a + .08, .3, 2.7], [b - .08, b, .3, 2.7]]) bx(D, F, x, z, y(p), y(q), .05, .09, t, 2); } { const a = w - 5.06, b = w - 3.54, z = -.5; K.quad(F.P(a, y(.02), z), F.P(b, y(.02), z), F.P(b, y(2.46), z), F.P(a, y(2.46), z), [.62, .34, .14], 4, [.95, .56, .25]); for (const [p, q] of [[a, a + .1], [(a + b) / 2 - .05, (a + b) / 2 + .05], [b - .1, b]]) bx(D, F, p, q, y(.02), y(2.46), z, z + .06, C(0x2b3a4a), 2); bx(D, F, a, b, y(2.08), y(2.16), z, z + .06, C(0x2b3a4a), 2); }
    signOn(K, F, 'n:' + BY['Sunset Village Music Hall'].id, w * .46, y(2.86), .08); for (const u of [w * .3, w * .62]) goose(K, F, u, y(4.02), 1.1); tiles(K, F, -.2, w + .2, roof + 1.0, .02, .98, .66, e.roofC ?? 0x8a6a55); bx(K, F, 0, w, roof + .10, roof + .34, 0, .12, t, 2); return roof; }
  if (e.make === 'light') { // the church in a former shop: the name in plum on cream, a row of small windows low in the wall, a black gate, two little roofed turrets
    const f = lie(w / 2) + .02, y = v => f + v, holes = [], n = 6; for (let k = 0; k < n; k++) { const m = 3.2 + k * 1.12; holes.push({u0: m - .36, u1: m + .36, y0: y(1.15), y1: y(1.95), d: .14, k}); } holes.push({u0: .5, u1: 2.0, y0: y(0), y1: y(2.4), d: .6, gate: 1}); wall(K, F, 0, w, -1.8, roof + .42, holes, c); for (const q of holes) if (!q.gate) windowIn(K, F, q, t, 1, 1, q.k + 3, q.k % 3 === 1); K.quad(F.P(.5, y(0), -.6), F.P(2, y(0), -.6), F.P(2, y(2.4), -.6), F.P(.5, y(2.4), -.6), C(0x1c1c1d), 2); for (let k = 0; k < 11; k++) bx(K.d, F, .55 + k * .14, .575 + k * .14, y(.05), y(2.36), -.06, -.035, C(0x2b2b2d), 2); bx(K.d, F, .5, 2, y(1.1), y(1.16), -.07, -.03, C(0x2b2b2d), 2); bx(K, F, 0, w, y(.0), y(.62), 0, .04, t, 2);
    put(F, uOf(1400.4), .38, (K, G, S) => PUT.bench(K, G, S, 1.8, 'dark')); signOn(K, F, 'n:' + BY['S.F. True Light Baptist Church'].id, w * .53, y(3.02), .05); for (const u of [w * .3, w * .7]) goose(K, F, u, y(4.05), 1); edge(K, F, .9, w - .9, roof, 'tiles', c, t, e.roofC); for (const u of [.45, w - .45]) { bx(K, F, u - .45, u + .45, roof - .3, roof + 1.0, -.7, .10, c, 0); bx(K, F, u - .52, u + .52, roof + .96, roof + 1.06, -.78, .18, t, 2); const T = F.P(u, roof + 1.75, -.3), q = [[-.56, .22], [.56, .22], [.56, -.82], [-.56, -.82]].map(([x, z]) => F.P(u + x, roof + 1.06, z)); for (let k = 0; k < 4; k++) K.quad(q[k], q[(k + 1) % 4], T, T, C(e.roofC ?? 0xa9604a), 3); } bx(K.d, F, w * .30, w * .72, y(2.86), y(2.92), 0, .05, t, 2); return roof; }
  for (const [k, q] of e.units.entries()) { const [a, b] = span(q), kind = q[2], more = q[3] ?? {}, o = {c: e.c, foot: e.foot, trim: e.t, seed: seed + k, ...more};
    if (kind === 'entry') tops.push(entry(K, F, a, b, lie, o).y1); else if (kind === 'blank') tops.push(blank(K, F, a, b, lie, o).y1); else if (kind === 'flat') { const r = flat(K, F, a, b, lie, {...o, garage: undefined, gates: more.gates?.map(uOf)}); tops.push(r.y1); }
    else if (kind === 'shut') { // the closed laundry: a bare front, two old doors, nothing in the windows
      const f = lie((a + b) / 2) + .02, y = v => f + v, h = 3.3, hs = [{u0: a + 1.6, u1: a + 2.6, y0: y(0), y1: y(2.2), d: .16, door: 1}, {u0: a + 7.4, u1: a + 8.4, y0: y(0), y1: y(2.2), d: .16, door: 1}, {u0: a + 3.5, u1: a + 6.5, y0: y(.9), y1: y(2.3), d: .16}, {u0: a + 9.3, u1: b - 1.2, y0: y(.9), y1: y(2.3), d: .16}]; wall(K, F, a, b, -1.6, y(h), hs, c); for (const [i, q] of hs.entries()) if (q.door) { bx(K, F, q.u0, q.u1, q.y0 + .02, q.y1, -.16, -.10, C(0x8c8579), 2); for (let j = 0; j < 2; j++) bx(K.d, F, q.u0 + .14, q.u1 - .14, q.y0 + .2 + j * .98, q.y0 + 1.0 + j * .98, -.10, -.08, C(0x9c9588), 2); goose(K, F, (q.u0 + q.u1) / 2, y(2.5), .8); } else { bx(K, F, q.u0, q.u1, q.y0, q.y1, -.16, -.12, C(0xa89f88), 2); for (let j = 1; j < 4; j++) bx(K.d, F, q.u0 + (q.u1 - q.u0) * j / 4 - .015, q.u0 + (q.u1 - q.u0) * j / 4 + .015, q.y0, q.y1, -.12, -.10, C(0x8c8470), 2); } tops.push(y(h)); }
    else if (kind === 'side') { // a painted half of a front, only a wide window with its curtain drawn
      const f = lie((a + b) / 2) + .02, y = v => f + v, q = {u0: a + .5, u1: b - .5, y0: y(.75), y1: y(2.5), d: .16}; wall(K, F, a, b, -1.6, y(3.3), [q], C(more.c)); windowIn(K, F, q, t, 2, 1, 5, false); tops.push(y(3.3)); }
    else if (BY[kind]) tops.push(set(F, a, b, kind, more)); else { console.warn('no shop called ' + kind + ' in data/shops.json: a plain front stands there'); tops.push(flat(K, F, a, b, lie, {...o, door: .5}).y1); } }
  const yb = Math.min(roof, Math.max(...tops)); e.units.forEach((q, k) => { const [a, b] = span(q); if (yb - tops[k] > .01) wall(K, F, a, b, tops[k] - .02, yb, [], q[3]?.c ? C(q[3].c) : c); });
  if (e.line === 'spanish') { const r = roof - .5; above(K, F, 0, w, yb, r, {c, t, seed, ...e.up}); bx(K, F, w * .24, w * .76, r + .3, roof + .5, -.25, .10, c); bx(K, F, w * .23, w * .77, roof + .46, roof + .58, -.3, .16, t, 2); for (const [a, b] of [[-.04, w * .24], [w * .76, w + .04]]) tiles(K, F, a, b, r + .52, .02, .26, .5, e.roofC); }
  else if (e.line === 'gable') { // the little shingled house with its steep gable to the street
    above(K, F, 0, w, yb, roof, {c, t, seed, ...e.up}); const top = roof + .40, rg = top + w * .48, m = w / 2, P = F.P, rc = C(e.roofC ?? 0x5e5b62), z1 = -7; K.quad(P(0, top, 0), P(w, top, 0), P(m, rg, 0), P(m, rg, 0), c); for (let v = top + .16; v < rg - .2; v += .17) { const q = (v - top) / (rg - top), a = m * q, b = w - a; bx(K.d, F, a + .04, b - .04, v - .012, v + .012, 0, .016, shade(c, .72), 2); } { const y0 = top + .35, hw = .52; bx(K, F, m - hw - .1, m + hw + .1, y0 - .1, y0 + 1.25, 0, .07, t, 2); K.quad(P(m - hw, y0, .075), P(m + hw, y0, .075), P(m + hw, y0 + 1.12, .075), P(m - hw, y0 + 1.12, .075), [.55, .30, .12], 4, [.80, .45, .19]); bx(K.d, F, m - .02, m + .02, y0, y0 + 1.12, .07, .10, t, 2); bx(K.d, F, m - hw, m + hw, y0 + .54, y0 + .58, .07, .10, t, 2); }
    for (const [a, b, s] of [[-.32, m, -1], [w + .32, m, 1]]) { const lo = top - .32 * .96, A = P(a, lo, .42), B = P(b, rg + .05, .42), B2 = P(b, rg + .05, z1), A2 = P(a, lo, z1); K.quad(...(s < 0 ? [A2, A, B, B2] : [A, A2, B2, B]), rc, 3); const dn = q => [q[0], q[1] - .16, q[2]]; K.quad(...(s < 0 ? [dn(A), dn(B), B, A] : [dn(B), dn(A), A, B]), t, 2); K.quad(...(s < 0 ? [dn(A), dn(A2), dn(B2), dn(B)] : [dn(A2), dn(A), dn(B), dn(B2)]), shade(c, .6), 2); } }
  else { above(K, F, 0, w, yb, roof, {kind: 'none', c, t, seed, ...e.up}); if (e.line === 'step' && e.up?.kind === 'none') edge(K, F, 0, w, roof - .1, 'step', c, t); else edge(K, F, 0, w, roof, e.line ?? 'cap', c, t, e.roofC); }
  if (e.fire) escape(K, F, w / 2, [yb + .25, yb + .25 + (roof - yb) / 2], shade(c, .82), 1.35);
  if (e.motel) { const f = lie(w * .7), y = v => f + v; for (const [u, s] of [[w * .335, 1], [w * .665, -1]]) escape(K, F, u, [yb + .2, yb + .2 + (roof - yb) / 2], hex(0xeeece4), .95, s); const u = uOf(1357.6), [mw, mh] = [3.3, .98]; bx(K.d, F, u - mw / 2 - .06, u + mw / 2 + .06, y(2.92), y(3.02) + mh, .02, .34, H.slate, 2); signOn(K, F, 'n:' + BY['Ocean Inn'].id, u, y(2.97), .345); }
  if (e.inn) { const u = uOf(1481.6), f = lie(u); shopSign(K, F, 'n:' + BY['The SeaScape Inn'].id, u, f + 4.6); }
  return roof;
}
// an upright sign that stands out over the sidewalk and shines to both sides
const shopSign = (K, F, name, u, y) => { const [mw, mh] = AT[name].m, a = .16, m = a + mw / 2; bx(K, F, u - .12, u + .12, y - mh / 2 - .05, y + mh / 2 + .05, a - .05, a + mw + .05, H.slate, 2); for (const h of [-mh * .35, mh * .35]) bx(K.d, F, u - .03, u + .03, y + h - .03, y + h + .03, 0, a, H.slate, 2); for (const s of [-1, 1]) { const o = F.P(u + s * .125, y - mh / 2, m), n = [F.r[0] * s, 0, F.r[2] * s]; card(K, o, [n[2], 0, -n[0]], n, mw / 2, 0, mh, ...uvOf(name), K.sign); } glow(K, F, u - 1, y, .2, 1.8); };
/** everything in the table */
export function raise(land, kitAt, note, from = -1e9) {   // note: is told which kit a front goes into, before anything is added
  for (const e of TABLE) {
    if (e.a[1] < from) continue; const m = (e.a[0] + e.a[1]) / 2; let {K, F, w} = e.job ?? {}; if (K) note(K);
    if (!e.job) { if (!e.whole) continue; const d = JU + e.s * e.d, y = land.ground(m, JU + e.s * (e.d - .6)) + .03; w = e.a[1] - e.a[0]; K = kitAt(m, d); F = e.s > 0 ? frame(W(e.a[1], d, y), [-D3[0], 0, -D3[1]], [-N3[0], 0, -N3[1]]) : frame(W(e.a[0], d, y), [D3[0], 0, D3[1]], [N3[0], 0, N3[1]]); }
    e.F = F; e.w = w; const at = e.s > 0 ? {E: 'R', W: 'L', e: 'r', w: 'l'} : {E: 'L', W: 'R', e: 'l', w: 'r'}, roof = build(K, F, w, land, e);
    if (e.whole && !/church|variety|drivers/.test(e.make ?? '')) body(K, F, w, e.deep, roof, {c: C(e.c), t: C(e.t), bare: e.sideC, side: [...(e.sides ?? '')].map(q => at[q]).join(''), art: e.art, seed: Math.round(e.a[0]), foot: e.foot});
  }
}
