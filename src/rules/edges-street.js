// WHAT STANDS BESIDE THE SKATE RIDE AND CAN BE SLID ON, apart from curbs, parked cars, handrails and the planted strips of course.js. Plain numbers, for the rules and for what draws them.
//   [kind, from, to, side, high, look]
//     from, to   street meters, 0 tower .. 6261 log          side   meters right of the way's middle (minus: left), where the middle of the board is; [[s, side], [s, side]] where it does not run parallel
//     high       of its top above the road's own surface there (course.base: without curb and sidewalk, which add 15 cm), in meters
//     look       only for BUILT: how src/street/ledges.js draws it
/** measured from the finished street: the low garden walls in front of Lawton's houses, the edge of the island where one boards the N */
const STOOD = [
  ['wall', 1848.6, 1851.1, -7.74, .94], ['wall', 1921.7, 1926.1, 7.72, .75], ['wall', 1938, 1942.6, [[1938, 7.65], [1942.6, 7.75]], .73], ['wall', 1956.4, 1959.6, -7.82, .76],
  ['wall', 2016, 2019.5, 7.65, .76], ['wall', 2024.6, 2028.1, 7.67, 1.01], ['wall', 2034.1, 2036.9, 7.67, .99], ['wall', 2043.4, 2045.6, -7.77, 1.04], ['wall', 2054.3, 2056.8, 7.65, .71],
  ['wall', 2064.9, 2067, 7.65, .73], ['wall', 2085.7, 2088.3, 7.72, .55], ['wall', 2121, 2123.7, 7.7, .61], ['wall', 2141.1, 2143.8, 7.7, .83], 
  ['wall', 2152.4, 2154.5, 7.65, .91], ['wall', 2165.1, 2169.3, [[2165.1, -7.49], [2169.3, -7.64]], 1.0], ['wall', 2166.8, 2169.4, 7.67, .81], ['wall', 2231.9, 2234.4, -7.67, .87],
  ['curb', 5600.5, 5623.5, 4.64, .15],
  ['log', 6232.2, 6239, -2.6, .36],   // a trunk of driftwood on the path to the log (src/shore/things.js)
];
/** built from these very rows: whoever moves a row moves the thing. Garden walls and a guard rail on the hill, planted beds with an edge and benches on Kirkham and 43rd, troughs in front of a house on Judah */
export const BUILT = [
  ['wall', 116, 140, 7.64, .60, 'concrete'],
  ['rail', 265.6, 290, 5.88, .68, 'beam'],
  ['wall', 344, 362, 7.64, .58, 'stone'],
  ['wall', 1068, 1094, 7.64, .60, 'concrete'],
  ['wall', 1192, 1206, 7.64, .55, 'stone'],
  ['planter', 1540, 1544, 7.10, .62, 'trough'],
  ['planter', 1545.4, 1549.2, 7.10, .62, 'trough'],
  ['wall', 1974.2, 1979.4, 7.64, .58, 'brick'],
  ['wall', 1981.7, 1990, 7.64, .58, 'brick'],
  ['wall', 2254, 2270, 7.64, .56, 'concrete'],
  ['bench', 2618.4, 2621.4, 7.35, .60, 'slats'],
  ['wall', 2632.4, 2641, 7.64, .58, 'stone'],
  ['planter', 2932.4, 2940.2, 8.06, .50, 'brick'],
  ['bench', 3226, 3229, 8.12, .61, 'slab'],
  ['planter', 3231, 3239, 8.06, .48, 'stone'],
  ['bench', 3500.5, 3503.5, 8.12, .61, 'slats'],
  ['planter', 4233.4, 4241.4, 8.06, .48, 'stone'],
  ['planter', 4918.6, 4923.6, 8.06, .50, 'brick'],
  ['planter', 5386, 5395, 6.58, .50, 'concrete'],
  ['bench', 5400, 5403, 6.64, .61, 'slats'],
  ['planter', 5498, 5508, 6.58, .50, 'brick'],
  ['planter', 5960, 5964.4, 9.76, .66, 'trough'],
];
export const EDGES = [...STOOD, ...BUILT].map(r => r.slice(0, 5));
