import * as THREE from 'three';
import { madeOf, stains } from '../wear.js';
import { canvasTexture, pick, TAU } from '../../util.js';
import { group } from '../common.js';

// glass bottle: from src/props/trashExtra.js in Trailer Park Simulator, where it shares a file
// with other pieces. Split into its own file for the asset export; the code is as it
// is there. It returns { obj, groundY, lie }.

export const meta = {
  name: 'glass bottle',
  ready: true,
  size: [0.246, 0.065, 0.066], // one copy as it rests, measured for the export
  lie: 'side',
  notes: '',
  from: 'src/props/trashExtra.js',
};

const GLASS_PROFILE = [
  [0, 0], [0.03, 0], [0.032, 0.008], [0.032, 0.12], [0.026, 0.15], [0.013, 0.185],
  [0.012, 0.235], [0.015, 0.238], [0.015, 0.246], [0, 0.246],
].map(([x, y]) => new THREE.Vector2(x, y - 0.123));
const GLASS_GEO = new THREE.LatheGeometry(GLASS_PROFILE, 18);
const GLASS_LABEL_GEO = new THREE.CylinderGeometry(0.0328, 0.0328, 0.06, 18, 1, true).translate(0, -0.05, 0);
const GLASS_MATS = ['#4a2c12', '#1f4a2a', '#2c3a22'].map(
  (c) => new THREE.MeshStandardMaterial({ ...madeOf('glass'), color: c, roughness: 0.12, metalness: 0.1 }),
);
const GLASS_LABELS = ['#e8dcc0', '#b8322a', '#d9a62e'].map((color) => {
  const map = canvasTexture(128, 48, (ctx, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(20, 16, 10, 0.75)';
    ctx.beginPath();
    ctx.ellipse(w * 0.25, h / 2, 22, 15, 0, 0, TAU);
    ctx.fill();
    ctx.fillRect(w * 0.5, 14, 44, 4);
    ctx.fillRect(w * 0.5, 24, 34, 3);
    // Half peeled and water-stained.
    stains(ctx, w, h, { count: 5, size: 14, color: [80, 60, 40], alpha: 0.5 });
  });
  return new THREE.MeshStandardMaterial({ ...madeOf('paper'), map, roughness: 0.85 });
});

export default function makeGlassBottle() {
  const obj = group(new THREE.Mesh(GLASS_GEO, pick(GLASS_MATS)));
  if (Math.random() < 0.75) obj.add(new THREE.Mesh(GLASS_LABEL_GEO, pick(GLASS_LABELS)));
  return { obj, groundY: 0.032, lie: 'side' };
}
