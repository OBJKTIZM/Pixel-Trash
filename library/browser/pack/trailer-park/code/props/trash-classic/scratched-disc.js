import * as THREE from 'three';
import { madeOf, stains } from '../wear.js';
import { canvasTexture, pick, rand, TAU } from '../../util.js';

// scratched disc: from src/props/trashExtra.js in Trailer Park Simulator, where it shares a file
// with other pieces. Split into its own file for the asset export; the code is as it
// is there. It returns { obj, groundY, lie }.

export const meta = {
  name: 'scratched disc',
  ready: true,
  size: [0.12, 0, 0.12], // one copy as it rests, measured for the export
  lie: 'flat',
  notes: '',
  from: 'src/props/trashExtra.js',
};

const DISC_GEO = new THREE.RingGeometry(0.0075, 0.06, 28).rotateX(-Math.PI / 2);
const DISC_MATS = [0, 1].map(() => {
  const map = canvasTexture(128, 128, (ctx, w, h) => {
    // Rainbow sheen sweeping round the disc.
    const g = ctx.createConicGradient(rand(0, TAU), w / 2, h / 2);
    ['#c9ccd2', '#b8d8e8', '#d9c6e8', '#e8d9b8', '#c2e0c9', '#c9ccd2'].forEach((c, i) => g.addColorStop(i / 5, c));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    for (let i = 0; i < 26; i++) {
      ctx.lineWidth = rand(0.4, 1.4);
      ctx.beginPath();
      ctx.moveTo(rand(0, w), rand(0, h));
      ctx.lineTo(rand(0, w), rand(0, h));
      ctx.stroke();
    }
    stains(ctx, w, h, { count: 5, size: 18, color: [90, 70, 50], alpha: 0.4 });
  });
  return new THREE.MeshStandardMaterial({ ...madeOf('plastic'), map, metalness: 0.9, roughness: 0.22, side: THREE.DoubleSide });
});

export default function makeDisc() {
  return { obj: new THREE.Mesh(DISC_GEO, pick(DISC_MATS)), groundY: 0.003, lie: 'flat' };
}
