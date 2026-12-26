// WHERE THE FRIEND WITH THE CAMERA HANGS BACK, COMES CLOSER OR TURNS HIS HEAD: he knows the way and what is worth seeing.
// Rows per ride: [meter, {yaw, side, back, up, tilt, lens}]. The meters are the world's, as everywhere (the bike rides them backwards); between two rows it glides over; a row without anything is the usual view.
//   yaw   degrees the view turns to the rider's right (+) or left (-); the camera swings out to the other side for it. More than about 16 makes steering hard
//   side  1 or -1: the camera keeps to the rider's right or left, .5: half as far aside; 0: by itself, on the open side of the street
//   back, up   meters farther behind, meters higher       tilt   degrees up       lens   degrees wider
// Cars, trains, walls and people are not in here: camera.js and clear.js keep away from them by themselves, on top of this.
export const ANGLES = {
  street: [   // down from the tower to the sea
    [0, {yaw: -6, back: .8, up: .9, lens: 4}], [205, {yaw: -6, back: .8, up: .9, lens: 4}], [300, {}],   // the top: the whole road, the city and the ocean behind it
    [400, {yaw: 12}], [530, {}], [680, {}], [735, {yaw: -12}], [800, {}], [930, {}], [985, {yaw: 12}],   // into the bends: one sees where the road goes on
    [1050, {yaw: -5, back: .8, up: 1}], [1290, {yaw: -10, back: .5, up: .9}],   // Crestmont: toward its open side, over the roofs to the sea
    [1336, {yaw: -13, back: .6, up: 1, tilt: -2}], [1380, {yaw: -2, back: .7, up: 1.1, tilt: -4}], [1465, {back: .7, up: 1.1, tilt: -4}], [1520, {}],   // the long stairs: the whole flight below him
    [1700, {yaw: -10, up: .5}], [1770, {yaw: 4, up: .6}], [1830, {}],   // the sun comes out from behind the houses of Warren Drive
    [2560, {}], [2610, {yaw: -6, up: .6}], [2680, {yaw: 6, up: .9}],   // over the crest the sea; then where the steps begin
    [2724, {yaw: -7, back: .7, up: 1, tilt: -3}], [2768, {yaw: -5, back: .6, up: .8, tilt: -6}],   // the mosaic stairs, with the whole Sunset below
    [2850, {back: 1.1, up: 1, lens: -4}], [3330, {back: 1.1, up: 1, lens: -4}], [3420, {}],   // the steep blocks: from higher up and with a longer lens the ocean stands tall at the end of the street, and he is not in front of it
    [4230, {}], [4300, {back: 1.1, up: 1.1, lens: -4}], [4660, {back: 1.1, up: 1.1, lens: -4}], [4760, {}],   // the plunge: the same again
    [5270, {}], [5325, {yaw: 12}], [5380, {}], [5490, {}], [5530, {yaw: -12}],   // around the corners into 43rd and into Judah
    [5575, {side: .62}], [6118, {side: .62}],   // Judah: on the curb's side of the rider. The train rolls past on the left, with the street down to the sea beside it
    [6155, {yaw: 5, back: .5, up: .8, tilt: -2}], [6192, {yaw: 5, back: .6, up: .8, tilt: -5}], [6225, {yaw: 3, back: .3, up: .5}], [6261, {}],   // over the dune: the sea comes up behind it
  ],
  hill: [   // the last road: where the tower stands ahead the view lifts itself a little, so that more of it is in the picture
    [716, {}], [672, {tilt: 7, lens: 6}], [610, {tilt: 7, lens: 6}], [565, {}], [420, {}], [378, {tilt: 7, lens: 6}], [345, {tilt: 7, lens: 6}], [300, {}],
    [215, {}], [172, {tilt: 7, lens: 6}], [36, {tilt: 8, lens: 6}], [0, {tilt: 3, lens: 3}],   // its legs, and the sun between them
  ],
  park: [   // up from the sea to the top of the hill, so the larger meters come first. {up, back} alone: a row of jumps, one sees over the lip to where one lands
    [5712, {}], [5662, {yaw: -13, up: 1.1, back: .7, lens: 2}], [5512, {yaw: -13, up: 1.1, back: .7, lens: 2}],   // the sunset over the dunes, on the left
    [5430, {yaw: 10, up: .3, back: .4}], [5356, {yaw: 10, up: .3, back: .4}], [5312, {}], [5262, {}], [5222, {yaw: 5, up: .3}], [5182, {yaw: 8}], [5142, {}],   // Murphy Windmill: from far away; then beside the steps
    [5096, {up: .5, back: .4}], [4792, {up: .5, back: .4}], [4746, {yaw: -9, up: .5, back: .4}], [4692, {yaw: -11, up: .5, back: .4}], [4640, {}],   // the playing fields; the chalet
    [4590, {}], [4546, {yaw: -14, tilt: 2, lens: 4}], [4512, {yaw: -14, tilt: 2, lens: 4}], [4470, {up: .5, back: .4}], [4430, {up: .5, back: .4}], [4388, {}],   // Dutch Windmill in the evening sky
    [4032, {}], [3986, {yaw: 9, up: .6, back: .3}], [3886, {yaw: 12, up: .7, back: .4}], [3846, {}],   // North Lake
    [3764, {}], [3716, {up: .4, back: .3}], [3606, {up: .4, back: .3}], [3562, {yaw: 8, up: .4, lens: 2}], [3524, {yaw: 12, up: .4, lens: 3}], [3480, {yaw: 11, up: .4, lens: 3}],   // the bison that run along
    [3436, {up: .5, back: .4}], [3290, {up: .5, back: .4}], [3246, {}], [3230, {}], [3186, {up: .4, back: .3}], [3114, {up: .4, back: .3}],
    [3072, {yaw: 12, up: 1.1, back: .6, lens: 2}], [2996, {yaw: 13, up: 1.2, back: .8, lens: 3}], [2952, {up: .5, back: .4}], [2784, {up: .4, back: .3}], [2740, {}],   // Spreckels Lake, over the road to the sails
    [2552, {}], [2506, {up: .4, back: .3}], [2076, {up: .4, back: .3}], [2036, {}], [1978, {}], [1934, {up: .4, back: .3}], [1794, {up: .4, back: .3}],   // the long woods
    [1750, {yaw: 10, up: .3}], [1718, {yaw: 8}], [1690, {yaw: 3}], [1650, {yaw: 12, up: .5, lens: 3}], [1626, {yaw: 11, up: .5, lens: 3}], [1584, {}],   // Lloyd Lake: the doorway, straight through it, the gold on the water
    [1458, {}], [1416, {yaw: -7}], [1376, {}],   // the bridge comes into the middle
    [1286, {}], [1244, {yaw: 11, lens: 2}], [1220, {yaw: 12, lens: 2}], [1178, {yaw: 3}], [1138, {}],   // the waterfall, then the boathouse
    [1104, {}], [1062, {yaw: 9, up: .5}], [1032, {yaw: 6, up: .3}], [992, {}], [936, {}], [894, {yaw: 8, up: .5, back: .3}], [850, {yaw: 11, up: .3}], [810, {}],   // evening between the trees; the stone bridge
    [768, {yaw: 7, up: .5, back: .4}], [716, {yaw: 8, up: .5, back: .4}], [668, {yaw: 11, up: .5, back: .4}], [604, {yaw: 12, up: .5, back: .4}], [560, {yaw: 7, up: .5, back: .4}],   // Blue Heron Lake
    [444, {yaw: 9, up: .7, back: .4}], [394, {yaw: 9, up: .7, back: .4}], [352, {yaw: 14, up: 1, back: .4, tilt: -4}], [326, {yaw: 14, up: 1, back: .4, tilt: -4}], [284, {}],   // up the spiral: the city and the tower, the pavilion down on the lake
    [106, {}], [64, {yaw: 7, up: .6}], [24, {yaw: 8, up: .6}], [0, {}],   // the summit, with the tower over there
  ],
};
ANGLES.east = [   // beyond the lake, from the tea garden to the stadium (meters of that ride)
  [0, {}], [90, {}], [130, {yaw: 9, up: .3}], [250, {yaw: 9, up: .3}], [310, {}],   // along Blue Heron Lake: the water, the hill with the tower behind it
  [420, {}], [470, {yaw: -11, up: .5, back: .4}], [590, {yaw: -11, up: .5, back: .4}], [636, {}],   // the Japanese Tea Garden: gate and pagoda over the hedge, on the left
  [660, {up: .8, back: .8, lens: 4}], [740, {yaw: -4, up: .9, back: .9, lens: 5}], [860, {yaw: 5, up: .9, back: .9, lens: 5}], [905, {yaw: 9, up: .7, back: .6, lens: 3}], [950, {}],   // the plaza: from higher up and farther back, both museums and the bandshell in one picture
  [1040, {}], [1100, {up: .4, back: .3}], [1400, {up: .4, back: .3}],   // the promenade
  [1440, {yaw: -8, up: .6, back: .5, lens: 3}], [1500, {yaw: -13, up: .8, back: .7, lens: 4}], [1640, {yaw: -13, up: .8, back: .7, lens: 4}], [1700, {}],   // the Conservatory of Flowers over its lawn
  [1960, {up: .4, back: .3}], [2190, {up: .5, back: .4}], [2260, {yaw: 8, up: .5, back: .4}], [2330, {yaw: 9, up: .4, back: .3}], [2380, {}],   // Hippie Hill, then the carousel
  [2540, {}], [2580, {up: .6, back: .5, lens: 3}], [2640, {yaw: 6, up: .8, back: .7, lens: 4}], [2717, {yaw: 9, up: .8, back: .6, lens: 3}],   // through the gate: the whole field, the stage, the tower above it
];
for (const l of Object.values(ANGLES)) l.sort((a, b) => a[0] - b[0]);
const KEYS = ['yaw', 'back', 'up', 'tilt', 'lens'];
/** what the plan says at meter m, into out */
export function angleAt(rows, m, out) {
  for (const k of KEYS) out[k] = 0; out.side = 0; if (!rows?.length) return out; let i = 0; while (i < rows.length && rows[i][0] <= m) i++;
  const a = rows[i - 1] ?? rows[0], b = rows[i] ?? rows.at(-1), t = b[0] > a[0] ? Math.min(1, Math.max(0, (m - a[0]) / (b[0] - a[0]))) : 0, u = t * t * (3 - 2 * t); for (const k of KEYS) out[k] = (a[1][k] ?? 0) * (1 - u) + (b[1][k] ?? 0) * u; out.side = (u < .5 ? a : b)[1].side ?? 0; return out;
}
