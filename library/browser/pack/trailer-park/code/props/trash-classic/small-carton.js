import * as THREE from 'three';
import { madeOf } from '../wear.js';
import { grimy, group } from '../common.js';

// small carton: from src/props/trash.js in Trailer Park Simulator, where it shares a file
// with other pieces. Split into its own file for the asset export; the code is as it
// is there. It returns { obj, groundY, lie }.

export const meta = {
  name: 'small carton',
  ready: true,
  size: [0.152, 0.057, 0.11], // one copy as it rests, measured for the export
  lie: 'flat',
  notes: '',
  from: 'src/props/trash.js',
};

const CARTON_GEO = new THREE.BoxGeometry(0.15, 0.055, 0.11);
const CARTON_TAPE_GEO = new THREE.BoxGeometry(0.152, 0.057, 0.025);
const CARTON_MAT = grimy('#b98b56', { ...madeOf('card'), roughness: 0.95 });
const CARTON_TAPE_MAT = grimy('#d9c7a0', { ...madeOf('bag'), roughness: 0.5 });

export default function makeCarton() {
  const obj = group(new THREE.Mesh(CARTON_GEO, CARTON_MAT), new THREE.Mesh(CARTON_TAPE_GEO, CARTON_TAPE_MAT));
  return { obj, groundY: 0.028, lie: 'flat' };
}
