// WHAT STANDS ON THE BACK OF A POSTCARD: where it was, and one sentence that is true. In feet, miles, Fahrenheit and with PM (asked for on December 31); the first number of each row is meters of the ride and stays so. The numbers come from the map (reference/map.md, tools/data.mjs) or from the public history of the place.
//   back(now, S, course, day, log) -> {name, fact}
const STREET = [
  [0, 'Sutro Tower is 977 feet tall and stands on a hill of 834. When fog fills the streets, its masts are often still in the sun.'],
  [172, 'The two towers of the Golden Gate Bridge are 746 feet high. From this bend you can see them, more than four miles away.'],
  [262, 'The blue gums on this hill were planted in the 1880s. Before that the hill was bare.'],
  [893, 'Most houses along Crestmont Drive were built between 1960 and 1963, with wide windows toward the sea.'],
  [1331, 'Oakhurst Lane is a street made of steps: 355 of them, 210 feet down.'],
  [1484, 'From the foot of the long steps the street runs down another 130 feet, behind a hill that hides the sea.'],
  [1817, 'Lawton Street climbs 82 feet here. It is the only long climb between the tower and the ocean.'],
  [2289, 'There is no 13th Avenue in San Francisco. Between 12th and 14th lies Funston.'],
  [2570, 'Lawton Street climbs 82 feet here. It is the only long climb between the tower and the ocean.'],
  [2708, 'The Hidden Garden Steps: 148 of them, with a mosaic on every one. Neighbors planted the gardens on both sides.'],
  [2782, 'From the top of Kirkham Street the ocean comes back into view, and the street runs straight at it for 27 avenues.'],
  [2965, 'Between 18th and 19th Avenue Kirkham Street falls more than eleven percent. Nothing further down is as steep.'],
  [3050, '19th Avenue is also Highway 1, which follows most of the coast of California.'],
  [3130, 'Most houses along Kirkham Street were built between 1931 and 1941, on sand dunes.'],
  [4095, 'Between 30th and 32nd Avenue the street climbs 16 feet. That is why you can see the tower behind you.'],
  [4300, 'From 32nd Avenue to Sunset Boulevard the street falls 69 feet.'],
  [4712, 'Sunset Boulevard is a strip of trees that runs from Golden Gate Park to Lake Merced, a little more than two miles.'],
  [4790, 'On a quiet evening you can hear the surf from here.'],
  [5145, 'From one avenue to the next it is about 310 feet. From Kirkham to Judah, the long way, it is 680.'],
  [5541, 'The N Judah has run to the beach since 1928. At the end of Judah Street it turns around.'],
  [6120, 'Thirteen steps lead up from Judah Street to the dune. Behind it lies the whole ocean.'],
];
const PARK = [
  [0, 'Strawberry Hill is the highest point of Golden Gate Park, and an island.'],
  [715, 'The lake is named after the great blue herons that nest here every spring.'],
  [1199, 'Below the boathouse the path falls 46 feet through the trees.'],
  [1330, 'The drive beside the path has belonged to walkers and wheels since 2020.'],
  [1595, 'The marble doorway at Lloyd Lake is all that was left of a house on Nob Hill after the fire of 1906.'],
  [1775, 'The park was planted from 1870 on. Before that there were only dunes here.'],
  [2761, 'Spreckels Lake was made for model boats. It has been their harbor since 1904.'],
  [3079, 'Bison have lived in Golden Gate Park since 1891.'],
  [3828, 'Three small lakes lie in a row here, in hollows between the old dunes.'],
  [4030, 'Under the leaves the ground is still dune sand.'],
  [4409, 'The Dutch Windmill was built in 1903 to pump water for the park.'],
  [4626, 'This straight path was a railroad once. It carried people to the beach.'],
  [5240, 'The highway behind the dune became a park in 2025.'],
];
const SEA = ['In September the water here is about 57 degrees.', 'Ocean Beach is almost three and a half miles long and nearly straight.', 'The waves here break to the left and to the right, over two sandbars that move every winter.', 'When the wind blows from the land it holds a wave open a little longer.', 'On clear evenings the Farallon Islands stand on the horizon, 27 miles away.'];
const OFF = [[330, 'Judah Street'], [505, 'Irving Street'], [650, 'Lincoln Way'], [795, 'the south windmill'], [1300, 'the dark end of the park'], [1e9, 'the Dutch Windmill']], DOWN = ['7:09 PM', '7:07 PM', '7:05 PM', '7:04 PM', '7:02 PM'], DATE = ['September 21', 'September 22', 'September 23', 'September 24', 'September 25'];
const find = (list, s) => { let t = list[0][1]; for (const q of list) if (q[0] <= s) t = q[1]; return t; };
const LEG = {'La Avanzada': 'La Avanzada Street', 'La Avanzada St': 'La Avanzada Street', 'Judah stair, 13 steps up': 'Judah Street, at the dune', 'Across the promenade and over the dune': 'Ocean Beach at Judah Street', '16th Ave': 'Hidden Garden Steps'};
const long = n => LEG[n] ?? n.replace(/ Ave$/, ' Avenue').replace(/ Dr$/, ' Drive').replace(/ St$/, ' Street').replace(/ Ln$/, ' Lane');
/** beyond the lake (rules/east.js) */
const BEYOND = [[0, 'This lake got its name in January 2024. Before that it was called Stow Lake.'], [440, 'The tea garden was laid out for the Midwinter Fair of 1894.'], [650, 'The sunken square was dug for the Midwinter Fair of 1894. The bandshell followed in 1900.'], [800, 'The tower of the museum is 144 feet high and turns as it rises, until it stands like the streets of the city.'], [1050, 'Since 2022 this part of the drive belongs to people on foot, on wheels and on skates.'], [1440, 'The Conservatory of Flowers has stood here since 1879. It is the oldest building in the park.'], [1950, 'In the summer of 1967 half of Haight Street sat on this hill.'], [2440, 'Kezar Stadium opened in 1925. Football was played here in front of 59,000 people.']];
export function back(name, ride, course, day, log = '') {   // log: 'log' at Judah, 'tower' under the tower, when the rider sits there
  const s = ride.s; if (log === 'tower') return {name: 'Under Sutro Tower', fact: `On ${DATE[day]} the last light leaves the top of the tower a few minutes after ${DOWN[day]}.`}; if (log === 'concert') return {name: 'The concert at Kezar Stadium', fact: 'From this bench you see the tower above the stage. It is one mile away, and that is where the bus goes.'}; if (log) return {name: 'The log at Judah Street', fact: `On ${DATE[day]} the sun goes down here at ${DOWN[day]}, straight ahead.`};
  if (name === 'sea') { const d = course.shore ? course.north(ride.wx ?? 0, ride.wz ?? 0) : 1436; return {name: 'Ocean Beach, off ' + OFF.find(q => d < q[0])[1], fact: SEA[Math.min(4, ride.n ?? 0)]}; }
  if (name === 'east') return {name: find(course.stretches.map(q => [q.at_m, q.name]), s), fact: find(BEYOND, s)};
  if (name === 'park') { let t = course.stretches[0].name; for (const q of course.stretches) if (q.at_m <= s) t = q.name; return {name: t.split(',')[0].replace('Two windmills and the old railroad', 'The windmills').replace('Boathouse woods and the drop', 'The boathouse woods').replace('Out to the ocean', 'Ocean Beach'), fact: find(PARK, s)}; }
  const leg = long(course.legs.findLast(g => g.starts_at_m <= s)?.street ?? 'La Avanzada'), avenues = course.cross.filter(c => /Avenue|Boulevard/.test(c.street)), at = avenues.find(c => Math.abs(c.at_m - s) < 17), before = avenues.findLast(c => c.at_m <= s), after = avenues.find(c => c.at_m > s), grid = /^(Lawton|Kirkham|Judah) Street$/.test(leg);
  return {name: !grid ? leg : at ? `${leg} and ${at.street}` : before && after ? `${leg} between ${before.street.replace(' Avenue', '')} and ${after.street}` : leg, fact: find(STREET, s)};
}
/** as on the signs at the corner: 34TH AVE */
export const onSign = n => n.replace('John F. Kennedy Drive, west end', 'JFK Dr').replace('Martin Luther King Jr. Drive, west end', 'MLK Jr Dr').replace('service road to the paddock', '').replace(' at Lincoln Way', '').replace('Avenue', 'Ave').replace('Boulevard', 'Blvd').replace('Street', 'St').replace(/Drive/, 'Dr').replace('Highway', 'Hwy').replace('Lane', 'Ln').toUpperCase();
