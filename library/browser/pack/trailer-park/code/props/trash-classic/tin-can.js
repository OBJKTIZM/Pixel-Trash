import * as THREE from 'three';
import { madeOf, stains, weatheredMaterial } from '../wear.js';
import { canvasTexture, pick, rand, TAU } from '../../util.js';
import { group } from '../common.js';

// tin can: from src/props/trash.js in Trailer Park Simulator, where it shares a file
// with other pieces. Split into its own file for the asset export; the code is as it
// is there. It returns { obj, groundY, lie }.

export const meta = {
  name: 'tin can',
  ready: true,
  size: [0.1, 0.074, 0.074], // one copy as it rests, measured for the export
  lie: 'side',
  notes: '',
  from: 'src/props/trash.js',
};

const TIN_GEO = new THREE.CylinderGeometry(0.037, 0.037, 0.1, 20, 1, true);
const TIN_BASE_GEO = new THREE.CircleGeometry(0.037, 20).rotateX(Math.PI / 2).translate(0, -0.05, 0);
// Lid still hanging on by a tab, bent back.
const TIN_LID_GEO = new THREE.CircleGeometry(0.035, 20)
  .rotateX(-Math.PI / 2)
  .translate(0.035, 0, 0)
  .rotateZ(1.1)
  .translate(-0.036, 0.05, 0);
const TIN_METAL = weatheredMaterial(
  { w: 128, h: 128, base: [170, 174, 176], rough: 0.4, metal: 0.8, density: 2.6, size: 1.6, scratches: 8 },
  { ...madeOf('steel'), side: THREE.DoubleSide },
);
const TIN_SIDES = ['#b8322a', '#3d7a4a', '#d9a62e', '#31588f'].map((color) => {
  const map = canvasTexture(256, 96, (ctx, w, h) => {
    ctx.fillStyle = '#9da2a5';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.18)';
    for (let y = 10; y < h; y += 9) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    // Paper label, torn away along one side.
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.lineTo(w * 0.62, 8);
    for (let y = 8; y <= h - 8; y += 8) ctx.lineTo(w * rand(0.5, 0.72), y);
    ctx.lineTo(0, h - 8);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.ellipse(w * 0.25, h / 2, 44, 24, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('BEANS', w * 0.25 - 34, h / 2 + 7);
    stains(ctx, w, h, { count: 14, size: 16, color: [112, 52, 20], alpha: 0.8 });
    stains(ctx, w, h, { count: 6, size: 24, color: [58, 40, 26], alpha: 0.4 });
  });
  return new THREE.MeshStandardMaterial({ ...madeOf('tinplate'), map, metalness: 0.45, roughness: 0.6, side: THREE.DoubleSide });
});

export default function makeTin() {
  const obj = group(new THREE.Mesh(TIN_GEO, pick(TIN_SIDES)), new THREE.Mesh(TIN_BASE_GEO, TIN_METAL));
  if (Math.random() < 0.7) obj.add(new THREE.Mesh(TIN_LID_GEO, TIN_METAL));
  return { obj, groundY: 0.037, lie: 'side' };
}
