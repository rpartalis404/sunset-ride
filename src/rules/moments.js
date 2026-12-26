// THE SMALL WONDERS of the three rides in one table (reference/week.md, 3 to 6), plain data: the game, the title map and the test riders share it.
//   id     its name in the memory           s         its meter on the ride's line (at sea: meters north of Kirkham, where the light on the title map goes)
//   from, to   where it can answer          star      one of the first four of its ride
//   act    what answers it: pass (being there), rise (a rise or a style), still (stop), look (turn around, or stop), soft (roll slowly), tow, own (it knows by itself: the park's, the sea's)
//   who    has been met when it answered, and comes to the log from then on
//   days   only on these evenings (0 Monday .. 4 Friday); clear: only without fog
export const MOMENTS = {
  street: [
    {id: 'ravens', s: 4, from: -1, to: 60, act: 'own', star: 1, name: 'Two ravens under the tower'},
    {id: 'tow', s: 532, from: 498, to: 1020, act: 'own', star: 1, who: 'neighbor', name: 'A neighbor with a strap'}, {id: 'tow', s: 2296, from: 2262, to: 2612, act: 'own', star: 1, who: 'neighbor', name: 'A neighbor with a strap'},
    {id: 'strip', s: 1110, from: 1082, to: 1132, act: 'pass', clear: 1, name: 'The first strip of sea'},
    {id: 'cat', s: 1331, from: 1296, to: 1336, act: 'rise', name: 'A cat on a post'},
    {id: 'mosaic', s: 2782, from: 2768, to: 2822, act: 'look', name: 'The steps from below'},
    {id: 'nineteenth', s: 3061, from: 3034, to: 3078, act: 'rise', name: 'Six lanes wait'},
    {id: 'garage', s: 3822, from: 3778, to: 3842, act: 'rise', star: 1, who: 'drummer', days: [0, 1, 2, 3], name: 'An open garage'},
    {id: 'tower', s: 4160, from: 4100, to: 4292, act: 'look', clear: 1, name: 'The tower behind you'},
    {id: 'chalk', s: 4505, from: 4462, to: 4530, act: 'rise', star: 1, who: 'chalkGirl', name: 'A wave in chalk'},
    {id: 'taichi', s: 4720, from: 4676, to: 4752, act: 'soft', name: 'Slow hands under the trees'},
    {id: 'barks', s: 5612, from: 5560, to: 5660, act: 'own', name: 'A dog on the sidewalk'},
    {id: 'sand', s: 5938, from: 5899, to: 5945, act: 'rise', who: 'sweeper', name: 'The man with the broom'},
    {id: 'loop', s: 6110, from: 6081, to: 6157, act: 'rise', name: 'The end of the line'},
  ],
  // (the bike comes up from the sea: it meets the last row first, and runs from `to` to `from`)
  park: [
    {id: 'stones', s: 54, from: 40, to: 72, act: 'own', name: 'Old foundation stones'},
    {id: 'fiddle', s: 348, from: 322, to: 366, act: 'pass', name: 'A pavilion and a fiddle'},
    {id: 'lanterns', s: 430, from: 403, to: 464, act: 'look', days: [4], name: 'A path of lanterns'},
    {id: 'heron', s: 830, from: 745, to: 906, act: 'own', star: 1, name: 'A heron at the stone bridge'},
    {id: 'spray', s: 1241, from: 1220, to: 1262, act: 'pass', name: 'Cold air of a small waterfall'},
    {id: 'doorway', s: 1692, from: 1686, to: 1740, act: 'own', star: 1, name: 'A doorway without a house'},
    {id: 'disc', s: 2348, from: 2324, to: 2392, act: 'own', who: 'thrower', name: 'A disc across the way'},
    {id: 'sailor', s: 2974, from: 2968, to: 3092, act: 'rise', who: 'sailor', name: 'A small ship on the lake'},
    {id: 'petanque', s: 3338, from: 3332, to: 3392, act: 'rise', name: 'Three friends and a click of steel'},
    {id: 'bison', s: 3500, from: 3464, to: 3606, act: 'own', star: 1, name: 'The bison'},
    {id: 'hollow', s: 3905, from: 3835, to: 3950, act: 'pass', name: 'The hollow by the lake'},
    {id: 'mill', s: 4551, from: 4526, to: 4700, act: 'own', name: 'Sails over the treetops'},
    {id: 'dog', s: 5700, from: 5680, to: 5806, act: 'own', star: 1, who: 'dog', name: 'A dog beside the bike'},
  ],
  // (beyond the lake the bike rides the way the meters grow)
  east: [
    {id: 'skaters', s: 1360, from: 1282, to: 1446, act: 'rise', name: 'Dancers on eight wheels'},
    {id: 'drums', s: 2112, from: 2052, to: 2172, act: 'rise', name: 'The drums on the hill'},
    {id: 'flower', s: 2551, from: 2520, to: 2562, act: 'own', name: 'A flower at the gate'},
    {id: 'cheer', s: 2672, from: 2612, to: 2716, act: 'rise', star: 1, name: 'A cheer from the grass'},
  ],
  sea: [
    {id: 'pelicans', s: 1060, act: 'own', star: 1, name: 'Pelicans along the wave'},
    {id: 'seal', s: 860, act: 'own', star: 1, name: 'A seal looks at you'},
    {id: 'dolphins', s: 760, act: 'own', name: 'Two dolphins in the wave'},
    {id: 'windows', s: 660, act: 'own', star: 1, clear: 1, name: 'Every window at once'},
    {id: 'tube', s: 520, act: 'own', star: 1, name: 'The hollow wave'},
  ],
};
