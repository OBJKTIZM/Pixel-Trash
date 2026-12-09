import * as THREE from 'three';
import { madeOf, stains } from '../wear.js';
import { canvasTexture, pick, rand } from '../../util.js';
import { crumple, group } from '../common.js';

// rotten fruit: from src/props/trashExtra.js in Trailer Park Simulator, where it shares a file
// with other pieces. Split into its own file for the asset export; the code is as it
// is there. It returns { obj, groundY, lie }.

export const meta = {
  name: 'rotten fruit',
  ready: true,
  size: [0.072, 0.067, 0.071], // one copy as it rests, measured for the export
  lie: 'any',
  notes: '',
  from: 'src/props/trashExtra.js',
};

const FRUIT_GEOS = [0, 1, 2].map(() => crumple(new THREE.SphereGeometry(0.036, 12, 9), 0.16).scale(1, rand(0.7, 0.9), 1));
const FRUIT_STALK_GEO = new THREE.CylinderGeometry(0.003, 0.002, 0.012, 5).translate(0, 0.03, 0);
const FRUIT_STALK_MAT = new THREE.MeshStandardMaterial({ ...madeOf('food'), color: '#3d3a1f', roughness: 0.9 });
const FRUIT_MATS = ['#c0342a', '#d98a26', '#c9b83a'].map((color) => {
  const map = canvasTexture(128, 64, (ctx, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, h);
    // Bruises, then the blue-grey fuzz that follows.
    stains(ctx, w, h, { count: 5, size: 20, color: [70, 40, 22], alpha: 0.8 });
    stains(ctx, w, h, { count: 3, size: 14, color: [172, 190, 176], alpha: 0.85 });
    stains(ctx, w, h, { count: 2, size: 8, color: [236, 240, 232], alpha: 0.9 });
  });
  return new THREE.MeshStandardMaterial({ ...madeOf('food'), map, roughness: 0.5 });
});

export default function makeRottenFruit() {
  const obj = group(new THREE.Mesh(pick(FRUIT_GEOS), pick(FRUIT_MATS)), new THREE.Mesh(FRUIT_STALK_GEO, FRUIT_STALK_MAT));
  return { obj, groundY: 0.028, lie: 'any' };
}
