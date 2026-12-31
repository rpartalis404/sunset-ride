// The tones of the two long stairs, shared by the steps (steps.js, in the worker) and their edges (edges.js, on the page). DROP: how high a step is.
import {hex, shade, blend} from '../shared/frame.js';
export const STONE = hex(0xb0a899), EDGE = hex(0xcbc3b3), NOSE = shade(EDGE, 1.10), STRIP = shade(STONE, .47), MEAN = blend(STRIP, NOSE, .3), DROP = .18;   // MEAN: nose and strip taken together, for where one cannot tell them apart any more
