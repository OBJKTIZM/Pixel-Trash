import * as THREE from 'three';
import { madeOf, stains } from '../wear.js';
import { canvasTexture, regroup } from '../../util.js';
import { grimy } from '../common.js';

// newspaper: from src/props/trash.js in Trailer Park Simulator, where it shares a file
// with other pieces. Split into its own file for the asset export; the code is as it
// is there. It returns { obj, groundY, lie }.

export const meta = {
  name: 'newspaper',
  ready: true,
  size: [0.2, 0.018, 0.14], // one copy as it rests, measured for the export
  lie: 'flat',
  notes: '',
  from: 'src/props/trash.js',
};

const NEWS_GEO = regroup(new THREE.BoxGeometry(0.2, 0.018, 0.14), [0, 0, 1, 1, 0, 0]); // edges, top and bottom
const NEWS_EDGE = grimy('#cfc6ae', { ...madeOf('paper'), roughness: 1 });
const NEWS_TOP = new THREE.MeshStandardMaterial({
  ...madeOf('paper'),
  roughness: 1,
  map: canvasTexture(256, 180, (ctx, w, h) => {
    ctx.fillStyle = '#d9d0b6';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#2b2a27';
    ctx.font = 'bold 26px serif';
    ctx.fillText('THE DAILY NEWS', 12, 32);
    ctx.fillRect(10, 40, w - 20, 2);
    ctx.fillStyle = '#8f8a7c';
    ctx.fillRect(12, 52, 96, 62);
    ctx.fillStyle = 'rgba(43, 42, 39, 0.6)';
    for (let col = 0; col < 3; col++) {
      for (let y = col === 0 ? 122 : 52; y < h - 10; y += 6) {
        ctx.fillRect(12 + col * 82 + (col === 0 ? 0 : 36), y, 70 - (col === 0 ? -26 : 0) - Math.random() * 14, 2);
      }
    }
    stains(ctx, w, h, { count: 6, size: 40, color: [130, 100, 50], alpha: 0.35 });
  }),
});

export default function makeNewspaper() {
  return { obj: new THREE.Mesh(NEWS_GEO, [NEWS_EDGE, NEWS_TOP]), groundY: 0.009, lie: 'flat' };
}
