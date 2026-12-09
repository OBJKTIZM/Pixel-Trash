import * as THREE from 'three';
import { madeOf } from '../wear.js';
import { pick, rand, TAU } from '../../util.js';
import { grimy } from '../common.js';

// egg shells: from src/props/trashExtra.js in Trailer Park Simulator, where it shares a file
// with other pieces. Split into its own file for the asset export; the code is as it
// is there. It returns { obj, groundY, lie }.

export const meta = {
  name: 'egg shells',
  ready: true,
  size: [0.06, 0.068, 0.064], // one copy as it rests, measured for the export
  lie: 'any',
  notes: '',
  from: 'src/props/trashExtra.js',
};

const SHELL_GEOS = [0.55, 0.42].map((cut) => {
  // Bottom part of an egg, with a jagged broken edge.
  const geo = new THREE.SphereGeometry(0.024, 14, 8, 0, TAU, Math.PI * cut, Math.PI * (1 - cut));
  const pos = geo.attributes.position;
  const top = Math.cos(Math.PI * cut) * 0.024;
  for (let i = 0; i < pos.count; i++) {
    if (Math.abs(pos.getY(i) - top) < 1e-4) {
      const a = Math.atan2(pos.getZ(i), pos.getX(i));
      pos.setY(i, top + 0.006 * Math.sin(a * 5) + 0.003 * Math.sin(a * 11));
    }
  }
  geo.scale(1, 1.25, 1);
  geo.computeVertexNormals();
  return geo;
});
const SHELL_MATS = ['#efe6d6', '#c99a70'].map((c) => grimy(c, { ...madeOf('food'), roughness: 0.6, side: THREE.DoubleSide }));

export default function makeEggShells() {
  const mat = pick(SHELL_MATS);
  const obj = new THREE.Group();
  const count = 1 + ((Math.random() * 2) | 0);
  for (let i = 0; i < count; i++) {
    const shell = new THREE.Mesh(pick(SHELL_GEOS), mat);
    shell.position.set(i * 0.035, 0, rand(-0.01, 0.01));
    shell.rotation.set(rand(-1, 1), rand(0, TAU), rand(-1, 1));
    obj.add(shell);
  }
  return { obj, groundY: 0.022, lie: 'any' };
}
