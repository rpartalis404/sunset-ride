// What the sea needs worked out before it can be drawn (about one and a half seconds), away from the picture.
import {bakeTextures} from './textures.js';
import {lightStatic} from './light.js';
const pictures = bakeTextures(), light = lightStatic(); postMessage({pictures, light}, [...pictures.map(p => p.buffer), light.floor.buffer, light.layers.buffer, light.spots.buffer, light.sky.buffer]);
