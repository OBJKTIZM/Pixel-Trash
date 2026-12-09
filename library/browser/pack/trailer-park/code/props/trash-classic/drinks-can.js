import * as THREE from 'three';
import { madeOf, PAINT_WEAR, stains } from '../wear.js';
import { canvasTexture, pick, rand } from '../../util.js';
import { crumple, grimy } from '../common.js';

// drinks can: from src/props/trash.js in Trailer Park Simulator, where it shares a file
// with other pieces. Split into its own file for the asset export; the code is as it
// is there. It returns { obj, groundY, lie }.

export const meta = {
  name: 'drinks can',
  ready: true,
  size: [0.118, 0.066, 0.066], // one copy as it rests, measured for the export
  lie: 'side',
  notes: '',
  from: 'src/props/trash.js',
};

const CAN_GEO = new THREE.CylinderGeometry(0.033, 0.033, 0.118, 20);
const CAN_CRUSHED_GEOS = [0, 1, 2].map(() =>
  crumple(new THREE.CylinderGeometry(0.035, 0.035, 0.118, 16, 5), 0.4).scale(1, rand(0.35, 0.6), 1),
);
const CAN_TOP = grimy('#b9bec3', { ...madeOf('aluminium'), metalness: 0.8, roughness: 0.4 });
const CAN_SIDES = ['#c93a30', '#2e7d4f', '#2757a8', '#e0862e', '#1d1d22', '#d8d8d2'].map((color) => {
  const map = canvasTexture(128, 64, (ctx, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.moveTo(0, 38);
    ctx.bezierCurveTo(w * 0.3, 14, w * 0.6, 52, w, 30);
    ctx.lineTo(w, 38);
    ctx.bezierCurveTo(w * 0.6, 60, w * 0.3, 22, 0, 46);
    ctx.fill();
    ctx.fillStyle = '#b9bec3';
    ctx.fillRect(0, 0, w, 5);
    ctx.fillRect(0, h - 5, w, 5);
    // Faded, scuffed and starting to rust.
    ctx.fillStyle = 'rgba(214, 196, 160, 0.22)';
    if (PAINT_WEAR) ctx.fillRect(0, 0, w, h);
    stains(ctx, w, h, { count: 5, size: 12, color: [110, 52, 20], alpha: 0.7 });
    stains(ctx, w, h, { count: 4, size: 16, color: [60, 44, 30], alpha: 0.35 });
  });
  return new THREE.MeshStandardMaterial({ ...madeOf('aluminium'), map, metalness: 0.55, roughness: 0.45 });
});

export default function makeCan() {
  const crushed = Math.random() < 0.45;
  const obj = new THREE.Mesh(crushed ? pick(CAN_CRUSHED_GEOS) : CAN_GEO, [pick(CAN_SIDES), CAN_TOP, CAN_TOP]);
  return crushed ? { obj, groundY: 0.03, lie: 'any' } : { obj, groundY: 0.033, lie: 'side' };
}
