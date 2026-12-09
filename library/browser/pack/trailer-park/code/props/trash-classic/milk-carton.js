import * as THREE from 'three';
import { madeOf, stains } from '../wear.js';
import { canvasTexture, pick, regroup } from '../../util.js';
import { grimy, group } from '../common.js';

// milk carton: from src/props/trash.js in Trailer Park Simulator, where it shares a file
// with other pieces. Split into its own file for the asset export; the code is as it
// is there. It returns { obj, groundY, lie }.

export const meta = {
  name: 'milk carton',
  ready: true,
  size: [0.178, 0.07, 0.07], // one copy as it rests, measured for the export
  lie: 'side',
  notes: '',
  from: 'src/props/trash.js',
};

const MILK_BODY_GEO = regroup(new THREE.BoxGeometry(0.07, 0.13, 0.07), [0, 0, 1, 1, 0, 0]); // sides, top and bottom
// Gable top: a triangular prism squashed flat, plus the crimped fin along the ridge.
const MILK_GABLE_GEO = new THREE.CylinderGeometry(0.0404, 0.0404, 0.07, 3)
  .rotateX(-Math.PI / 2)
  .scale(1, 0.6, 1)
  .translate(0, 0.0771, 0);
const MILK_FIN_GEO = new THREE.BoxGeometry(0.005, 0.014, 0.07).translate(0, 0.106, 0);
const MILK_WHITE = grimy('#ecebe4', { ...madeOf('card'), roughness: 0.6 });
const MILK_SIDES = ['#2f6fb5', '#c2452d', '#3f8f5a'].map((color) => {
  const map = canvasTexture(64, 128, (ctx, w, h) => {
    ctx.fillStyle = '#ecebe4';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, 34);
    ctx.fillRect(0, h - 14, w, 14);
    ctx.font = 'bold 17px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MILK', w / 2, 66);
    ctx.fillRect(14, 78, w - 28, 3);
    ctx.fillRect(20, 88, w - 40, 3);
    stains(ctx, w, h, { count: 5, size: 18, color: [84, 62, 40], alpha: 0.4 });
  });
  return new THREE.MeshStandardMaterial({ ...madeOf('card'), map, roughness: 0.6 });
});

export default function makeMilkCarton() {
  const side = pick(MILK_SIDES);
  const body = new THREE.Mesh(MILK_BODY_GEO, [side, MILK_WHITE]);
  const obj = group(body, new THREE.Mesh(MILK_GABLE_GEO, MILK_WHITE), new THREE.Mesh(MILK_FIN_GEO, MILK_WHITE));
  return { obj, groundY: 0.035, lie: 'side' };
}
