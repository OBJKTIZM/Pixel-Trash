import * as THREE from 'three';
import { madeOf } from '../wear.js';
import { pick } from '../../util.js';
import { grimy, group } from '../common.js';

// coffee cup: from src/props/trash.js in Trailer Park Simulator, where it shares a file
// with other pieces. Split into its own file for the asset export; the code is as it
// is there. It returns { obj, groundY, lie }.

export const meta = {
  name: 'coffee cup',
  ready: true,
  size: [0.122, 0.086, 0.086], // one copy as it rests, measured for the export
  lie: 'side',
  notes: '',
  from: 'src/props/trash.js',
};

const CUP_GEO = new THREE.CylinderGeometry(0.04, 0.029, 0.11, 20);
const CUP_SLEEVE_GEO = new THREE.CylinderGeometry(0.0385, 0.0335, 0.045, 20, 1, true);
const CUP_LID_GEO = new THREE.CylinderGeometry(0.036, 0.043, 0.014, 20).translate(0, 0.06, 0);
const CUP_MAT = grimy('#f0ece2', madeOf('paper'));
const CUP_SLEEVE_MAT = grimy('#a8763f', { ...madeOf('card'), roughness: 0.95 });
const CUP_LID_MATS = [grimy('#f2f2f2', { ...madeOf('plastic'), roughness: 0.4 }), grimy('#2a2623', { ...madeOf('plastic'), roughness: 0.4 })];

export default function makeCup() {
  const obj = group(new THREE.Mesh(CUP_GEO, CUP_MAT), new THREE.Mesh(CUP_SLEEVE_GEO, CUP_SLEEVE_MAT));
  if (Math.random() < 0.7) obj.add(new THREE.Mesh(CUP_LID_GEO, pick(CUP_LID_MATS)));
  return { obj, groundY: 0.04, lie: 'side' };
}
