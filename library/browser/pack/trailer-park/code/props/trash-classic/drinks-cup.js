import * as THREE from 'three';
import { madeOf, stains } from '../wear.js';
import { canvasTexture, pick, regroup } from '../../util.js';
import { grimy, group } from '../common.js';

// drinks cup: from src/props/trashExtra.js in Trailer Park Simulator, where it shares a file
// with other pieces. Split into its own file for the asset export; the code is as it
// is there. It returns { obj, groundY, lie }.

export const meta = {
  name: 'drinks cup',
  ready: true,
  size: [0.25, 0.091, 0.092], // one copy as it rests, measured for the export
  lie: 'side',
  notes: '',
  from: 'src/props/trashExtra.js',
};

const SODA_GEO = regroup(new THREE.CylinderGeometry(0.043, 0.03, 0.14, 18), [0, 1, 1]); // side, both ends
const SODA_LID_GEO = new THREE.CylinderGeometry(0.04, 0.046, 0.012, 18).translate(0, 0.076, 0);
const SODA_STRAW_GEO = new THREE.CylinderGeometry(0.0035, 0.0035, 0.11, 6).rotateZ(0.18).translate(0.012, 0.125, 0);
const SODA_LID_MAT = grimy('#e9e9e4', { ...madeOf('plastic'), roughness: 0.35 });
const SODA_STRAWS = ['#c8372d', '#2f6fb5', '#e9e9e4'].map((c) => new THREE.MeshStandardMaterial({ ...madeOf('plastic'), color: c, roughness: 0.5 }));
const SODA_SIDES = [['#c8372d', '#f2efe6'], ['#2f6fb5', '#f2efe6'], ['#e0b62e', '#b8322a']].map(([a, b]) => {
  const map = canvasTexture(128, 64, (ctx, w, h) => {
    ctx.fillStyle = b;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = a;
    for (let x = 0; x < w; x += 16) ctx.fillRect(x, 0, 8, h);
    stains(ctx, w, h, { count: 5, size: 18, color: [84, 60, 38], alpha: 0.4 });
  });
  return new THREE.MeshStandardMaterial({ ...madeOf('card'), map, roughness: 0.6 });
});

export default function makeSodaCup() {
  const side = pick(SODA_SIDES);
  const obj = group(
    new THREE.Mesh(SODA_GEO, [side, SODA_LID_MAT]),
    new THREE.Mesh(SODA_LID_GEO, SODA_LID_MAT),
    new THREE.Mesh(SODA_STRAW_GEO, pick(SODA_STRAWS)),
  );
  return { obj, groundY: 0.043, lie: 'side' };
}
