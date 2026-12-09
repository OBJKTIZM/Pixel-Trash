import * as THREE from 'three';
import { madeOf, stains, weatheredMaterial } from '../wear.js';
import { canvasTexture, pick, regroup, TAU } from '../../util.js';
import { group } from '../common.js';

// sardine tin: from src/props/trashExtra.js in Trailer Park Simulator, where it shares a file
// with other pieces. Split into its own file for the asset export; the code is as it
// is there. It returns { obj, groundY, lie }.

export const meta = {
  name: 'sardine tin',
  ready: true,
  size: [0.105, 0.038, 0.06], // one copy as it rests, measured for the export
  lie: 'flat',
  notes: '',
  from: 'src/props/trashExtra.js',
};

const SARDINE_GEO = regroup(new THREE.BoxGeometry(0.105, 0.022, 0.06), [0, 0, 1, 0, 0, 0]); // metal, top
// Lid rolled back on its key.
const SARDINE_LID_GEO = new THREE.CylinderGeometry(0.009, 0.009, 0.058, 10).rotateX(Math.PI / 2).translate(0.04, 0.018, 0);
const SARDINE_METAL = weatheredMaterial({ w: 128, h: 128, base: [176, 178, 176], rough: 0.38, metal: 0.85, density: 2.4, size: 1.4, scratches: 10 }, madeOf('tinplate'));
const SARDINE_TOPS = ['#1f4f8a', '#b8322a', '#d9a62e'].map((color) => {
  const map = canvasTexture(128, 72, (ctx, w, h) => {
    ctx.fillStyle = '#2a211a'; // oily inside
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w * 0.34, h); // what is left of the printed lid
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText('FISH', 6, h / 2 + 4);
    // A couple of leftovers.
    ctx.fillStyle = '#8f8e86';
    for (const y of [22, 44]) {
      ctx.beginPath();
      ctx.ellipse(w * 0.66, y, 30, 6, 0.05, 0, TAU);
      ctx.fill();
    }
    stains(ctx, w, h, { count: 6, size: 14, color: [110, 70, 30], alpha: 0.6 });
  });
  return new THREE.MeshStandardMaterial({ ...madeOf('tinplate'), map, roughness: 0.4, metalness: 0.4 });
});

export default function makeSardineTin() {
  const m = SARDINE_METAL;
  const obj = group(
    new THREE.Mesh(SARDINE_GEO, [m, pick(SARDINE_TOPS)]),
    new THREE.Mesh(SARDINE_LID_GEO, m),
  );
  return { obj, groundY: 0.011, lie: 'flat' };
}
