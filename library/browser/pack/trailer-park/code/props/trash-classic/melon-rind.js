import * as THREE from 'three';
import { madeOf, stains } from '../wear.js';
import { canvasTexture, rand, TAU } from '../../util.js';
import { group } from '../common.js';

// melon rind: from src/props/trashExtra.js in Trailer Park Simulator, where it shares a file
// with other pieces. Split into its own file for the asset export; the code is as it
// is there. It returns { obj, groundY, lie }.

export const meta = {
  name: 'melon rind',
  ready: true,
  size: [0.085, 0.028, 0.17], // one copy as it rests, measured for the export
  lie: 'flat',
  notes: '',
  from: 'src/props/trashExtra.js',
};

// A half-moon slice lying flat: rind round the curve, bitten flesh on the faces.
const MELON_GEO = new THREE.CylinderGeometry(0.085, 0.085, 0.028, 18, 1, false, 0, Math.PI);
const MELON_CUT_GEO = new THREE.PlaneGeometry(0.17, 0.028).rotateY(-Math.PI / 2);
const MELON_RIND = new THREE.MeshStandardMaterial({
  ...madeOf('food'),
  roughness: 0.5,
  map: canvasTexture(128, 16, (ctx, w, h) => {
    ctx.fillStyle = '#2f6b2c';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#16401a';
    for (let x = 0; x < w; x += 16) ctx.fillRect(x + rand(-2, 2), 0, rand(4, 8), h);
  }),
});
const MELON_FLESH = new THREE.MeshStandardMaterial({
  ...madeOf('food'),
  roughness: 0.55,
  side: THREE.DoubleSide,
  map: canvasTexture(128, 128, (ctx, w, h) => {
    // The caps of a cylinder map the disc onto the whole canvas.
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, '#d9c9a0'); // eaten down to the pale part
    g.addColorStop(0.55, '#d9c9a0');
    g.addColorStop(0.72, '#d9574a');
    g.addColorStop(0.86, '#e8e2c0');
    g.addColorStop(0.93, '#2f6b2c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1c1410';
    for (let i = 0; i < 16; i++) {
      const a = rand(0, TAU);
      const r = rand(0.36, 0.42) * w;
      ctx.beginPath();
      ctx.ellipse(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r, 2.2, 1.2, a, 0, TAU);
      ctx.fill();
    }
    stains(ctx, w, h, { count: 6, size: 16, color: [90, 60, 30], alpha: 0.4 });
  }),
});

export default function makeMelonRind() {
  const cut = new THREE.Mesh(MELON_CUT_GEO, MELON_FLESH);
  const obj = group(new THREE.Mesh(MELON_GEO, [MELON_RIND, MELON_FLESH, MELON_FLESH]), cut);
  return { obj, groundY: 0.014, lie: 'flat' };
}
