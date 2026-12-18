import { Color } from 'three';

// Self-contained swatches from the Highwater palette, stored in sRGB.
const swatches = {
  flag: [145, 47, 40], poppy: [171, 64, 43], ocean: [65, 105, 158],
  smoked: [55, 77, 83], chalk: [201, 189, 164], bronze: [178, 137, 71],
  inlay: [207, 171, 109], noon: [255, 221, 164], pollen: [223, 166, 65],
  inlet: [70, 136, 135], glint: [237, 243, 240], lake: [36, 96, 102],
  iron: [75, 86, 91], worklight: [255, 189, 108], fog: [181, 191, 197],
  stone: [147, 134, 118], sky: [139, 166, 191], bark: [88, 59, 43],
};
export const paint = name => new Color().setStyle('rgb(' + swatches[name].join(',') + ')');
export const HOUSES = [
  { name: 'compass', motif: 0, dye: paint('ocean').multiplyScalar(.19), thread: paint('noon'), metal: 1 },
  { name: 'sun', motif: 2, dye: paint('flag').multiplyScalar(.71), thread: paint('inlay'), metal: 1 },
  { name: 'wings', motif: 1, dye: paint('glint').lerp(paint('chalk'), .58), thread: paint('lake'), metal: .11 },
  { name: 'bridge', motif: 3, dye: paint('pollen').multiplyScalar(.76), thread: paint('ocean').multiplyScalar(.32), metal: .17 },
];
export const TAU = 2 * Math.PI;


export function mulberry32(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

