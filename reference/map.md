# Map: the real place, where the data comes from, what a local must recognize

## 1. Get the data

`node reference/fetch-map.mjs` downloads everything to `data/raw/`: about 120 MB, one to three minutes, no packages, keys or accounts. It retries, keeps what it already has, and can be run again if a server was down.

| Files | What | Source, license |
|---|---|---|
| `buildings-*.geojson` | 58,167 building outlines with roof and ground height | DataSF, public domain |
| `houses-*.json` | address, year built and stories for 57,767 parcels | SF Assessor 2025, public domain |
| `trees.json` | 33,172 street trees with species | DataSF, public domain |
| `streets.json` | 3,576 street centerlines with names | DataSF, public domain |
| `street-*.json` | what stands on the street: 11,126 signs with their words, STOPs and the way they face, traffic lights, curb ramps, every driveway and parking space along the ride, asphalt condition, bike lanes, stops, humps, crosswalks, racks, bins | DataSF, public domain |
| `osm-ways-*.json`, `osm-land.json` | stairs, paths, rails, parks, woods, beach, walls | © OpenStreetMap contributors, ODbL |
| `ground-1m-*.tif`, `ground-4m-*.tif` | ground height, 1 m along the lines, 4 m everywhere | USGS 3DEP, public domain |
| `backup-15-*.png` | the same at 3.8 m from another server: `R*256 + G + B/256 - 32768` meters | Terrain Tiles on AWS |
| `aerial-*.jpg` | aerial photo, 1.6 m per pixel: the color of every roof, park, dune and yard | USGS NAIP, public domain |

What will bite:

- Building heights arrive as text. Skip buildings under 2.5 m and those with `mblr` SF2724003 (the tower's legs, counted as buildings; model the tower by hand).
- **Move every house outline 1.7 m east and 0.8 m south.** They were surveyed on another grid. Streets, trees and ground agree with each other to about half a meter; the outlines do not (measured on 327 blocks). Leave them and one sidewalk comes out far wider than the other. The data inside `street.html` is already moved.
- **Take every roof color from the aerial photo.** Move the outlines first, then take the median of the pixels at least 1.2 m inside each one, a little lighter and warmer than the photo. Tested on 607 houses: 580 give a clean color, the rest borrow a neighbor's. From the hill this alone makes it the real neighborhood.
- Join a building to its record: `mblr` without its first two letters is `parcel_number`. 99 % match. Clamp stories to 1 to 4 (some say 0 or 496). Where the year is missing, draw from the real mix: 25 % up to 1931, 8 % 1932 to 1937, 53 % 1938 to 1950, 14 % later.
- `hgt_median_m` is in meters, `hgt_maxcm` in centimeters. Along Kirkham 164 buildings come out lower than 5.1 m: raise them to that.
- Outlines are full of tiny edges: one wall in five beside Kirkham is under 1.3 m long. Judge an edge by the way it faces, not by its length.
- Several buildings can share a parcel. The largest is the house. The rest are sheds and get plain walls, or garage doors will appear in back yards.
- Some trees share one point, and a few stand on the asphalt. Drop any within 2.5 m of another, and line street trees up along the curb (8.75 m from the center on Kirkham).
- Ground files are uncompressed 32-bit float TIFFs, usually tiled, north at the top. Names carry the lower left corner in UTM zone 10N (EPSG:32610). `reference/tiff.mjs` reads them; no package is needed. The 1 m files reach 45 m or more to each side of the lines, usually over 200. On the dune and beach the two disagree by up to 6 m, so blend from one to the other over as much width as there is, never switch.
- **Heights are not meters above the sea.** The average sea surface sits at **0.97** in these files (low tide 0.02, high tide 1.80). Water at 0 leaves a gap at the beach. Beyond the waterline the data is a flat shelf: shape the beach and sea floor yourself.
- `streets.json` also lists streets nobody can drive. Lay roadway only where `layer` is STREETS, PARKS or PRIVATE (the start of the line is PRIVATE). PAPER was never built; the others are mostly stairs and paths.
- The large areas in `osm-land.json` that are relations come with a bounding box only, no outline. Do not draw them as rectangles. The park's lakes are in `route.json` instead, with their islands.
- `street-*.json`: keep traffic lights of type SIGNAL, and humps and circles whose status is Complete. There is no public list of street lights, but 846 signs hang on a LIGHT POLE: take those points as lamps and fill the gaps by rule. Curb pieces are measured in feet along the curb.
- OpenStreetMap holds real shop names. Never show them. Invent every shop, and the transit logo.
- Bake once into small binary files for the game: outlines rather than finished meshes, heights as 16-bit numbers. `engine.md` gives the size limits. Never fetch map data while playing.

**World frame:** meters, x east, y up, z south, in the UTM grid of the ground files: `x = east - 544758.4`, `z = 4179216.5 - north`. Zero is where 33rd Avenue crosses Kirkham, as in `street.html`. Bring every longitude and latitude into it with the `utm()` in `fetch-map.mjs`, the lines of `route.json` too. Degrees times a constant, good enough for the checks in `feel.mjs`, would put the tower 20 m off its hill. This grid is turned 0.3° against true north: take 0.3° off every compass bearing in these notes. `engine.md` gives the axes of the three sample pages. The three.js prop makers each face their own way, so check every one. Check: standing at the tower looking at the ocean, Golden Gate Park is on your right. If it is on your left, the map is mirrored.

## 2. Turn data into streets, the way `street.html` does

1. **Street frame.** Work along the street: `a` meters along, `d` meters to the side. Everything in the Sunset is square to it.
2. **Ground.** One function `ground(x, z)` for the mesh, the wheels and the houses. Sample the centerline every 2 m and smooth it (Whittaker, second difference, lambda 10: it moves the road 2 cm and removes a 39 cm spike). Keep it flat across the roadway with a slight crown, add a 15 cm curb, blend to raw terrain from the lot line outward, average heights where streets cross.
3. **Paint the road in the shader** from the distance to curb and centerline, so lines stay crisp: worn asphalt, cracks, tar, lane lines, crosswalks, STOP, sidewalk slabs.
4. **Find each front.** The address says which street a house faces. Flatten the outline's small bays onto that side, then build the front in its own frame (right, up, out). Corner houses show a long side wall to the other street: give it windows.
5. **Pick the style by year built**, the width and height from the record.

| Built | Front |
|---|---|
| to 1931 | Mediterranean: bowed bay over the garage, red tile edge, outside stairs |
| 1932 to 1937 | mixed revival: square bay, steep front gable or tile, stairs or arch |
| 1938 to 1950 | tunnel entry through an arch, horizontal bands, big window, some portholes |
| later | plain stucco, wide aluminum windows |

Sizes: lots 7.62 m wide and 36.5 m deep, houses 13 to 16.5 m deep, roof about 6.0 m plus 0.5 to 1 m of parapet, one floor over a garage, set back about 3 m, no gaps between houses, almost no alleys. That leaves a band of open back yards about 35 m deep down the middle of every block, plain to see from the hills. Avenues repeat every 94.52 m, cross streets every 207.3 m, and the grid is turned 3.2°, so "west" is 266.8°.

**The hill looks different.** `street.html` shows Kirkham, but 44 % of the skate ride comes before it, on streets with later, taller houses:

| Street | Built mostly | Height | What stands there |
|---|---|---|---|
| Christopher, Crestmont, Oakhurst | 1960 to 1963 | 6.3 to 7.6 m | two floors, garage at the street, wide windows toward the sea, garden walls, forest behind |
| Warren Drive | 1961 to 1968 | 10.3 m | larger blocks, twice the footprint |
| Lawton, 16th Avenue | 1925 to 1952 | 8.1 to 8.4 m | mixed, with taller corners |
| Kirkham | 1931 to 1941 | 6.0 m | the rows in `street.html` |

| Street | Between lots | Roadway | Sidewalk |
|---|---|---|---|
| Kirkham | 24.4 m | 15.2 m | 4.6 m |
| Avenues | 21.3 m | 12.2 m | 4.6 m |
| Judah (train in the middle) | 24.4 m | 18.3 m | 3.05 m |
| Irving (shops) | 24.4 m | 17.1 m | 3.7 m |
| 19th Avenue: Highway 1, six lanes, traffic lights, no STOP | about 29 m | about 21 m | about 4 m |
| the hill streets of the ride | measure between the lots | about 11 m, as tested | the rest |

**Colors**, measured from photographs: cream `CEC7BE`, warm cream `F3E8D4`, tan `CEB59D`, lilac white `D2CBD0`, pale aqua `BACFD2`, cool white `D3E4E7`, sage `B8B8B2`, dusty rose `A4908F`, salmon `B59B97`, terracotta `C7927E`, slate `596169`, sea green `688F8F`, burgundy `7A4647`. Chalky and quiet, with one strong burgundy or sea green every few doors. Trim and garage doors mostly white. Asphalt `616668` to `9C9898`.

**Every block has** wooden poles with two to four crossarms and a web of wires, cobra-head lights, rows of parked cars (right-hand traffic), a driveway at nearly every lot, big painted STOP words, white street-name blades with black letters, few trees.

## 3. The two lines

`rides.jpg` shows both on the aerial photo, with their heights below. `route.json` has the geometry, with a smoothed ground height every 10 m, every sharp corner, every crossing and the named stretches in order. Legs that are stairways carry `stairs: true`.

### Skate: 6,264 m, 319 m down, 73 m up

| From m | Place | How it moves |
|---|---|---|
| 0 | La Avanzada, foot of Sutro Tower, 255 m up | the start: tower overhead, the whole city west. The road leaves north-northeast for 160 m, away from the sun, with woods on its left |
| 314 | Dellbrook, Clarendon, Christopher Drive (a gentle climb) | first curbs, driveways, garden walls; easy pushes |
| 893 | Crestmont Drive, along the edge of the Mount Sutro forest | wide bends, dark eucalyptus, first view of the ocean |
| 1,331 | Oakhurst Lane, a public stairway: 355 steps, 64 m **down** in 144 m, a handrail all the way | one long slide |
| 1,484 | Warren Drive, then Lawton Street (climbs 25 m) | quiet; give the board enough push that nobody has to work |
| 2,708 | Hidden Garden Steps, 16th Avenue: 148 steps, 27 m down | flights of 10, 10, 16, 10, 10, a bend, then 23, 23, 23, 23 |
| 2,782 | Kirkham Street, 27 blocks straight into the sun | wide, green Sunset Boulevard between 36th and 37th; it even climbs 5 m between 30th and 32nd |
| 5,334 | 43rd Avenue, one block north, 26 m up | a slow swing out of the wind: a look back at the tower |
| 5,542 | Judah Street, 588 m, beside the N | shops, then the train loop |
| 6,130 | a real 13-step stair, going **up** (37.76040, -122.50958) | a ramp of blown sand beside it |
| 6,167 | across the promenade and up the dune | the end: the crest is 11.7 m on the path and 13 m beside it |

- **The sea comes and goes**, measured over the real hills. At the start a bank hides it at eye height, but a camera 6 m up sees a strip of ocean from southwest to west: set the title camera there. Then it is gone until half way along Crestmont, in view down Oakhurst, hidden behind the next ridge all along Lawton, and back at the top of Kirkham. That is the reveal; do not give it away earlier. Trees and houses can hide more, never less.
- **Far landmarks**, from the first 300 m and again from about 1,000 to 1,330 m: the two tower tops of the Golden Gate Bridge (227 m high, bearing 341 to 347 degrees, 6.6 and 8 km away; it is on your right from 205 to 340 m and from 1,000 to 1,130 m, then straight ahead), Mount Tamalpais (330), the Marin Headlands (337), the Farallon Islands (262, on the clearest evenings), Mount Davidson (284 m, 167 to 185) and Grandview Park (204 m, 264 to 276). All clear the bare ground; open gaps in the trees for them. Above a fog with its top at 200 m, these are the islands.
- Oakhurst Lane ends at a T: put a bank or a sloped wall at its foot so speed carries around the corner. The Garden Steps end at a crossing where 16th Avenue runs on north: a low bank there, never a wall.
- The mosaics are on the risers, so a rider going down never sees them. Show them from below when the camera swings around at the foot, and carry their colors onto the landings and side walls. Lower steps have a maroon ground with a snail shell, mushrooms and pink flowers; upper steps have a blue ground with ferns, flowers and a dragonfly; a salamander runs up 26 steps at the bend. Living artists made them: make your own in that spirit, never copies. The same goes for murals and sculptures.

### Bike: 5,804 m, 167 m down, 49 m up

A skeleton made of real paths. Keep its sights and their order; between them shape the trail for flow. `route.json` also holds the outlines of the lakes, the spots of the landmarks and two side loops.

| From m | Place | What to build |
|---|---|---|
| 0 | Strawberry Hill, 129 m up | first look at the ocean through one open gap, then a spiral glide of one and a half turns to the right. It is cut into a hillside: a flat path with a low bank outside. Huntington Falls starts beside it at 281 m |
| 817 | Stone bridge, Blue Heron Lake, boathouse | water on the left, rowing boats, herons |
| 1,200 | Boathouse woods | the drop: 14 m down through trunks. Really 28 %; spread it over three soft steps |
| 1,330 | Under the Highway 1 bridge, beside car-free JFK | a short, echoing tunnel |
| 1,595 | Lloyd Lake | Portals of the Past, a marble doorway, across the water; banked bends along the shore |
| 1,775 | Transverse Drive Path, Fulton Trail | 1 km of big trees, straight into the low sun |
| 2,398 | the same woods | rollers, 80 to 230 m apart in reality: put smaller ones between them |
| 2,770 | Above Spreckels Lake | model yachts below |
| 3,270 | Bison fence, nearly 500 m | slow, open, golden. Nine or ten animals, all cows |
| 3,828 | North Lake, Chain of Lakes | the deepest hollow: reeds, islands, still water; then the only real climb, 9 m |
| 4,017 | Western woods | the best S-bends, 15 m down, banks already in the ground |
| 4,410 | Dutch Windmill, Beach Chalet, old railroad trail | surf heard, not seen; field lights with halos in fog |
| 5,178 | Murphy Windmill, the bigger one | the last small drop |
| 5,285 | Great Highway, promenade, dune at Judah | the sea opens; the same end as the skate line |

- **The sea shows twice:** from the hilltop at 40 to 120 m, then not for five kilometers, then from 5,580 m on, wide open. Trees make this moment: keep the western woods closed.
- **Sun in your face** in the south side of the spiral, from the boathouse to Lloyd Lake, all through the long woods, along the bison and in the western woods. After 4,410 m the trail runs south and the sun comes from the right, in bars between the trunks.
- Nine roads are crossed. Lead the trail over the small ones on low wooden bridges or through dips under them; where a car could come, it is already waiting with its lights on.
- Bikes are really welcome on only part of this (the city has a marked multi-use trail near Fulton, Transverse, Lincoln and the beach); Strawberry Hill is for walking. Say so in the credits.

**What the woods are made of.** Planted from 1870 on bare dunes: blue gum eucalyptus (tall, bare, pale trunks with hanging strips of bark, 30 to 45 m), Monterey cypress (dark, flat-topped, wide, leaning away from the sea) and Monterey pine (rough brown bark, open crown), old trees with wide spaces between. Below them ivy, nasturtium, blackberry, ferns, fallen branches, stumps; sand under the leaf litter, so the trail is fine and tan. Toward the ocean the trees get lower, denser and more bent. Only about 10 ha of woods have an outline in the data: place trees where the aerial photo is dark and rough.
**Birds and animals:** great blue herons (they nest at the lake), egrets, red-tailed hawks, ravens, coyotes at dusk, turtles on logs.

## 4. The street as it is in December 2026

**Kirkham, riding west from 16th**, checked in city records:

| What | Where |
|---|---|
| STOP for the rider (sign, painted word, stop bar) | 17, 18, 20 to 25, 27 to 35, 38 to 43 |
| no STOP for the rider, only for the avenue | 26, 36, 37 |
| traffic lights | 19th Avenue, Sunset Boulevard |
| small traffic circle | 20th |
| speed humps, made for sinking and rising | after 34th, after 37th |
| bike lane on both sides, lines at 3.9 and 5.45 m from the center: the natural line | nearly every block |
| new, dark asphalt | 37th to 39th, 41st to 43rd |
| most worn, patched | 20th to 23rd |
| street trees | only about 200 in 30 blocks, 47 of them at Sunset Boulevard |

It is not a Slow Street: no purple signs or posts.

**Trees you really find:** New Zealand Christmas tree (the commonest: a dark, dense dome), Monterey cypress and pine (Sunset Boulevard, bent by the wind), karo, myoporum, blackwood acacia, and a spiky cabbage tree standing alone in a front yard. Rows of palms are wrong.

**Small true things:** street names pressed into the concrete at the corners; three bins at the curb, small black, middle green, big blue; tsunami signs near the beach; street-cleaning signs (1,933 of them); yellow ramp pads. STOP 76 cm, ALL WAY plate 46 x 15 cm, street name 91 x 20 cm (183 x 46 at big crossings), speed hump diamond 76 cm.

**Judah, riding west from 43rd.** One story of glass and wood or tile below, one or two of stucco with bays above, small awnings, hand-painted signs, no chains. Invent every name.

| Block | What stands there |
|---|---|
| 43rd to 44th | a surf shop with boards in the window, a hairdresser, plain two-story buildings; the train stops at a thin island in the middle of the street (1.5 m wide, 15 cm high, yellow edge) |
| 44th to 45th | a breakfast place on the corner, a grocery, a laundromat; on the left a new building with 20 homes, taller and flatter than everything near it |
| **45th to 46th, the heart** | nearly every door on the left is a shop: a tiny coffee bar, a Mexican place, art supplies, a small bar with a wooden parklet, a pub, a corner store. People stand on the sidewalk with cups, bikes and a dog tied up outside |
| 46th to 47th | a former church, now a hall for music; a Vietnamese restaurant; a train stop with a shelter; then houses again |
| 47th to 48th | a pub on the corner, a small motel, houses. You can already see the dune |
| 48th to La Playa | a coffee house, homes, then the loop. The train waits in the crossing itself, and beyond it are a restroom with a mural, a rack of rental bikes, the 13 steps and the dune |

**The N:** two cars, 46 m together, 2.65 m wide, about 3.5 m high, four double doors a side, light gray with red, a dark destination panel with orange letters. In life one comes every ten minutes; in the game let one pass in view every two. A rising electric whine on leaving, a low rumble, a double clunk over joints, a soft two-note bell, a long thin squeal in the loop.

**On the promenade** between Judah and Kirkham children climb on a shipwreck built of driftwood logs (a strip of 91 x 9 m, opened September 2026; design your own). Fire rings glow far to the north, between Stairwells 15 and 20, March through October, until 9:30.

**Who is out around sunset:** surfers walking home barefoot with a board, one rinsing off beside an open van; dog walkers in puffy jackets; a parent with a cargo bike; someone watering plants; a garage open on a workbench; a grandmother with a shopping cart; a child shooting at a hoop over a garage door; a few stepping off the train and all walking the same way. Hoodie and beanie even in September. On top of the dune people stand still, hands in pockets, hoods up.

**Birds:** ravens in pairs on wires and lamp arms, gulls over the last blocks, pelicans low over the waves in a line, white-crowned sparrows in the dune bushes, tiny pale plovers in the dry sand that run, stop and run.

**Sounds:** the surf is a murmur from about 36th on a still evening, from 30th in fog; single waves only from 47th. In fog everything else goes quiet: drips from trees and wires, tires hissing on damp road. **The foghorns**, from the bridge's own page: the low one sounds 2 s, then rests 18 s; the higher pair sounds 1 s, rests 2 s, sounds 1 s, rests 36 s. Only in fog. Nobody publishes the pitch: tune them to the band.

**Sky at sunset,** 2021 to 2025, from a weather model: gray on 42 % of evenings in July, 37 % in August, 29 % in September, 18 % in October. Flaming red skies belong to winter; a September sunset is gold and rose over haze. Both skies of this game are true to its week.

**Sutro Tower** is being repainted until about 2028. Draw it finished.

**Tree heights, optional:** about 1 m, for the park and Mount Sutro, readable by byte range: `https://dataforgood-fb-data.s3.amazonaws.com/forests/v1/alsgedi_global_v6_float/chm/023010203.tif` (one row per strip, deflate, predictor 2, whole meters, web Mercator). It read no higher than 22 m in both woods, so raise tall eucalyptus by hand. The game must look right without it.

## 5. Sutro Tower

At 37.75524, -122.45290 on ground 254 m high; 297.8 m tall. It is the player's compass: draw it however far away it is. From the avenues it rises behind a dark wooded ridge, best from 30th to 32nd, where Kirkham climbs and nearly the whole tower clears the roofs. From most other blocks only its upper part shows, and at 35th and 36th the houses hide it.

- **Legs:** three open lattice legs with crossed bracing, each face 2.1 m wide, on a triangle 45.7 m a side at the ground. One leg points west.
- **Waist:** the sides narrow to 18.3 m at 165 to 170 m, more than half way up, then widen to 30.5 m at 228 to 232 m.
- **Cross beams** at 52 to 57, 112 to 116 and 165 to 170 m are solid with flared corners. Those at 196 to 200 and 228 to 232 m are open trusses.
- **The top is what people recognize:** the three highest trusses cross at the legs and stick out past them, about 59 m from tip to tip, like the yards of a ship. Three separate masts rise another 66 m, held by wires from those tips.
- **Paint** from the ground: white to 46, orange to 75, white to 109, orange to 137, white to 160, orange to 187, white to 212, orange to 232. Two masts are gray lattice topped by a solid red-orange cylinder 17 m tall; the third is a slimmer gray and white pole. Orange `B25C4E`, faded in sun `C99B93`, white `F3EFE8`.
- **Lights** at dusk: a red beacon on each mast tip, and red lights on the legs at 80, 173 and 234 m.

## 6. Shore, sun and fog

- **Judah, from the street west:** car street 6.9 m, promenade 9.5 m, dune crest 12 to 13 m at about 90 m, sand from 180 m, water at about 230 m. At Kirkham the crest is 14 to 15 m.
- **The beach** faces west and breaks left and right over two sandbars: an outer and an inner line with calmer water between. Dark gray-green sea `2F3D43`, wave wall `3E4646` in low light, long ragged white lines two or three deep, wide sheets of foam, mirror-wet sand, dry sand `C0B9B2`. Hooded wetsuit. Never tropical blue or golden sand.
- **Sun on September 22:** 7.6° up at 264.1°, 4.0° at 266.8° (exactly down Kirkham), gone at 270.7°, about 19:07. Over the five evenings of `week.md` this shifts by half a degree a day. After it leaves the beach it still lights the top of the tower for about four real minutes.
- **The fog's height.** On the skate line its top lies at 168 to 206 m. The tower stands at 255 m and the ride stays above 209 m for its first 1,331 m; the long stairs go down from 213 to 149 m, straight through the top. Out of the cloud stand Mount Davidson (284 m), Twin Peaks (281), Mount Sutro (278), Golden Gate Heights (240) and the last 20 m of the Golden Gate Bridge's towers (227). Grandview Park (204) just breaks the surface.
- **In the park** lay it lower, `base: [30, 50], top: [100, 122]`, so that the top of Strawberry Hill (129 m) is an island and the spiral goes down into the white. Tried in `trail.html` at three heights: at 112 m the sun still lays bars of light through the mist under a pink sky, at 88 m all is pearl, at 12 m silver. Let extra mist lie in the hollows: Blue Heron Lake (88 m), Lloyd Lake (60 m), North Lake (20 m) and the strip behind the Beach Chalet (7 m). At sea and on the beach you are under the lid, with the strip of fire behind the waves.

## 7. Google

Do not put Google Maps, Google Earth or Street View images, meshes or tiles in the game: the terms forbid saving, tracing, building from or colliding with them. A "See the real spot" button may open the place in a new browser tab, no key needed. This form was tested and opens the aerial photo:
`https://www.google.com/maps/@?api=1&map_action=map&center=37.75912%2C-122.48961&zoom=20&basemap=satellite`
Direct Street View links (`map_action=pano`) opened an empty page at several of these places in testing, so do not rely on them.

## 8. Credits screen

© OpenStreetMap contributors, Open Database License (openstreetmap.org/copyright). City and County of San Francisco, DataSF. U.S. Geological Survey, 3DEP and NAIP. Terrain Tiles on AWS (Mapzen, Tilezen). three.js.
