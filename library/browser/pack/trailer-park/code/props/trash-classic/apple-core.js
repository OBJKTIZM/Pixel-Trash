import * as THREE from 'three';
import { madeOf, stains } from '../wear.js';
import { canvasTexture, pick } from '../../util.js';
import { group } from '../common.js';

// apple core: from src/props/trash.js in Trailer Park Simulator, where it shares a file
// with other pieces. Split into its own file for the asset export; the code is as it
// is there. It returns { obj, groundY, lie }.

export const meta = {
  name: 'apple core',
  ready: true,
  size: [0.099, 0.054, 0.054], // one copy as it rests, measured for the export
  lie: 'side',
  notes: '',
  from: 'src/props/trash.js',
};

const CORE_PROFILE = [
  [0, -0.042], [0.02, -0.042], [0.027, -0.03], [0.013, -0.014], [0.01, 0.006],
  [0.024, 0.028], [0.021, 0.04], [0, 0.036],
].map(([x, y]) => new THREE.Vector2(x, y));
const CORE_GEO = new THREE.LatheGeometry(CORE_PROFILE, 12);
const CORE_STEM_GEO = new THREE.CylinderGeometry(0.0025, 0.002, 0.022, 5).translate(0.002, 0.046, 0);
const CORE_MATS = ['#a5261e', '#7e9a2c'].map((skin) => {
  const map = canvasTexture(32, 64, (ctx, w, h) => {
    ctx.fillStyle = '#d9c58c'; // browning flesh
    ctx.fillRect(0, 0, w, h);
    stains(ctx, w, h, { count: 8, size: 8, color: [128, 84, 36], alpha: 0.6 });
    ctx.fillStyle = skin;
    ctx.fillRect(0, 0, w, h * 0.2);
    ctx.fillRect(0, h * 0.74, w, h * 0.26);
  });
  return new THREE.MeshStandardMaterial({ ...madeOf('food'), map, roughness: 0.7 });
});
const CORE_STEM_MAT = new THREE.MeshStandardMaterial({ ...madeOf('food'), color: '#4a3320', roughness: 0.9 });

export default function makeAppleCore() {
  const obj = group(new THREE.Mesh(CORE_GEO, pick(CORE_MATS)), new THREE.Mesh(CORE_STEM_GEO, CORE_STEM_MAT));
  return { obj, groundY: 0.024, lie: 'side' };
}
