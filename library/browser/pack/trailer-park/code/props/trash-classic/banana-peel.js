import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { madeOf, stains } from '../wear.js';
import { canvasTexture, pick, rand, TAU } from '../../util.js';

// banana peel: from src/props/trash.js in Trailer Park Simulator, where it shares a file
// with other pieces. Split into its own file for the asset export; the code is as it
// is there. It returns { obj, groundY, lie }.

export const meta = {
  name: 'banana peel',
  ready: true,
  size: [0.165, 0.104, 0.173], // one copy as it rests, measured for the export
  lie: 'flat',
  notes: '',
  from: 'src/props/trash.js',
};

// One strip of peel: a thin tapered strap bent over into an arc.
function peelStrip(len, bend) {
  const geo = new THREE.BoxGeometry(0.036, 0.004, len, 2, 1, 10).translate(0, 0, len / 2);
  const pos = geo.attributes.position;
  const R = len / bend;
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getZ(i) / len;
    const a = t * bend;
    const rr = R + pos.getY(i);
    pos.setXYZ(i, pos.getX(i) * (1 - 0.75 * t * t), rr * Math.cos(a) - R, rr * Math.sin(a));
  }
  return geo;
}

const PEEL_GEOS = [3, 4, 4].map((strips) => {
  const parts = [new THREE.CylinderGeometry(0.007, 0.012, 0.034, 6).translate(0, 0.012, 0)];
  for (let i = 0; i < strips; i++) {
    parts.push(peelStrip(rand(0.11, 0.14), rand(1.3, 1.6)).rotateY((i / strips) * TAU + rand(-0.25, 0.25)));
  }
  const geo = mergeGeometries(parts);
  geo.computeVertexNormals();
  return geo;
});
const PEEL_MATS = [0.5, 1.4].map((rot) => {
  const map = canvasTexture(64, 64, (ctx, w, h) => {
    ctx.fillStyle = rot > 1 ? '#b99a34' : '#dfb93c';
    ctx.fillRect(0, 0, w, h);
    stains(ctx, w, h, { count: 12 * rot, size: 6, color: [70, 44, 18], alpha: 0.85 });
    stains(ctx, w, h, { count: 4 * rot, size: 16, color: [96, 66, 26], alpha: 0.4 });
  });
  return new THREE.MeshStandardMaterial({ ...madeOf('food'), map, roughness: 0.75 });
});

export default function makeBananaPeel() {
  return { obj: new THREE.Mesh(pick(PEEL_GEOS), pick(PEEL_MATS)), groundY: 0.084, lie: 'flat' };
}
