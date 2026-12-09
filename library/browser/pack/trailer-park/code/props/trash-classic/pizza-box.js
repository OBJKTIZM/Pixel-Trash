import * as THREE from 'three';
import { madeOf, stains } from '../wear.js';
import { canvasTexture, regroup, TAU } from '../../util.js';
import { grimy } from '../common.js';

// pizza box: from src/props/trash.js in Trailer Park Simulator, where it shares a file
// with other pieces. Split into its own file for the asset export; the code is as it
// is there. It returns { obj, groundY, lie }.

export const meta = {
  name: 'pizza box',
  ready: true,
  size: [0.27, 0.035, 0.27], // one copy as it rests, measured for the export
  lie: 'flat',
  notes: '',
  from: 'src/props/trash.js',
};

const PIZZA_GEO = regroup(new THREE.BoxGeometry(0.27, 0.035, 0.27), [0, 0, 1, 0, 0, 0]); // sides, top
const PIZZA_SIDE = grimy('#c9b28a', { ...madeOf('card'), roughness: 0.95 });
const PIZZA_TOP = new THREE.MeshStandardMaterial({
  ...madeOf('card'),
  roughness: 0.95,
  map: canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#d8c7a3';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#b3322a';
    ctx.lineWidth = 8;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.fillStyle = '#b3322a';
    ctx.font = 'bold 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PIZZA', w / 2, 82);
    ctx.beginPath();
    ctx.arc(w / 2, 160, 50, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#d8c7a3';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(w / 2 + Math.cos(i) * 26, 160 + Math.sin(i * 2.3) * 26, 8, 0, TAU);
      ctx.fill();
    }
    ctx.font = '14px sans-serif';
    ctx.fillStyle = '#b3322a';
    ctx.fillText('HOT & FRESH', w / 2, 236);
    // Grease soaking through.
    stains(ctx, w, h, { count: 7, size: 34, color: [120, 86, 40], alpha: 0.5 });
    stains(ctx, w, h, { count: 5, size: 20, color: [60, 44, 30], alpha: 0.3 });
  }),
});

export default function makePizzaBox() {
  return { obj: new THREE.Mesh(PIZZA_GEO, [PIZZA_SIDE, PIZZA_TOP]), groundY: 0.018, lie: 'flat' };
}
