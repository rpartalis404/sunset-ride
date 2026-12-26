// Everything the rules need, opened in Node: the ground, the lots, the lines.
import {existsSync} from 'node:fs';
import {readPack} from './pack.mjs';
import {makeStreet} from '../src/world/land.js';
import {makeShore} from '../src/shore/ground.js';
import {parkRegion, eastRegion} from '../src/world/region.js';
import {eastCourse, ARCHES} from '../src/rules/east.js';
import {species} from '../src/east/species.js';
import {SOLID as EASTWARD} from '../src/east/standing.js';
import {readLots} from '../src/street/lots.js';
import {skateCourse} from '../src/rules/course.js';
import {parkCourse} from '../src/rules/park.js';
import {uphill, lastRoad} from '../src/rules/climb.js';
import {makeYard} from '../src/rules/yard.js';
import {trailRoom, openTrail} from '../src/rules/room.js';
import {SOLID as PARKED} from '../src/park/standing.js';
import {SOLID as STANDING} from '../src/folk/standing.js';
export const T = readPack('street.bin'), L = readPack('lines.bin'), shore = makeShore(readPack('shore.bin')), land = makeStreet(T, shore), lots = readLots(T, land), skate = skateCourse(L, land, lots, readPack('hill.bin'), existsSync(new URL('../public/bake/upper.bin', import.meta.url)) ? readPack('upper.bin') : null), park = parkCourse(L), woods = parkRegion(readPack('park.bin'), park, shore),
  yard = makeYard(skate), WOOD = readPack('woods.bin'), opened = openTrail(park, woods, WOOD), room = Object.assign(park, trailRoom(park, woods, WOOD, [...PARKED, ...STANDING].map(([s, d, r]) => ({s, d, r})))), climb = uphill(park, woods), road = lastRoad(skate, yard), EAST = readPack('east.bin'), east = eastCourse(EAST), meadow = eastRegion(EAST, east), mixed = species(WOOD, meadow), opened2 = openTrail(east, meadow, WOOD, []), room2 = Object.assign(east, trailRoom(east, meadow, WOOD, EASTWARD.map(([s, d, r]) => ({s, d, r})), ARCHES, []));   // the bike's three courses: up through the park, and the last road below the tower
