// What one can slide on beyond the lake (src/rules/east.js): [kind, from, to, side, high] in the meters of that ride (0 at Blue Heron Lake .. 2721 on the track of Kezar Stadium), side plus = right. Things that really stand there: rims of the fountains, long benches, low walls, curbs.
export const EDGES = [
  /* ---- upper half: what the garden has (src/east/planes.js, beds.js, promenade.js, lawns.js) ---- */
  // long benches of the plaza where nobody sits
  ['bench', 776.7, 781.3, -5.45, .48], ['bench', 811.7, 816.3, 5.45, .47], ['bench', 830.7, 835.3, -5.45, .48], ['bench', 856.3, 860.9, -5.45, .53],
  // the curb of the promenade, and the benches right behind it
  ['curb', 1144, 1166, -5.22, .155], ['bench', 1169.9, 1174.1, -6.27, .46], ['curb', 1180, 1204, -5.22, .155], ['curb', 1215, 1234, [[1215, -5.5], [1222, -5.22], [1234, -5.22]], .155], ['bench', 1235.9, 1240.1, -6.27, .46], ['bench', 1373.9, 1378.1, -6.27, .47], ['curb', 1386, 1408, -5.24, .155],
  // the stone edges of the two flower beds before the Conservatory, benches that look over its valley
  ['wall', 1573.2, 1589.8, 3.45, .31], ['wall', 1629.2, 1644.2, 3.45, .31], ['bench', 1705.1, 1708.9, 3.62, .50], ['bench', 1736.1, 1739.9, 3.62, .49],
  ['curb', 1796, 1808, -5.22, .155], ['bench', 1809.9, 1814.1, -6.27, .48], ['curb', 1822, 1842, -5.22, .155], ['bench', 1873.9, 1878.1, -6.30, .47], ['curb', 1886, 1906, [[1886, -5.39], [1894, -5.50], [1906, -5.66]], .155],
  // the trunk on Hippie Hill, the one at the meadow, the benches beside it
  ['log', 2135.6, 2142.4, 3.3, .45], ['log', 2260, 2266, -3.35, .43], ['bench', 2275.4, 2278.6, -3.53, .47],
  /* ---- lower half: what the buildings have ---- */
  // the three fountains of the plaza: the part of each rim nearest to the ride, as curved as it is (src/east/concourse.js, FOUNTAINS)
  ['wall', 743.3, 747.9, [[743.3, -4.2], [743.9, -3.82], [744.7, -3.53], [745.6, -3.42], [746.5, -3.53], [747.3, -3.82], [747.9, -4.2]], .46],
  ['wall', 790.2, 799.9, [[790.2, -4.36], [791.6, -3.89], [793.2, -3.57], [795, -3.44], [797, -3.58], [798.6, -3.92], [799.9, -4.38]], .52],
  ['wall', 841.9, 846.5, [[841.9, -4.25], [842.5, -3.86], [843.3, -3.56], [844.2, -3.45], [845.1, -3.56], [845.9, -3.86], [846.5, -4.25]], .45],
  // the lowest step of the monument
  ['wall', 896, 904, [[896, -3.14], [900, -3.58], [904, -3.80]], .74],
];
