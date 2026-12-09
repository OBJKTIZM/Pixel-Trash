import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { madeOf } from '../wear.js';
import { crumple, grimy, group } from '../common.js';

// chicken bone: from src/props/trashExtra.js in Trailer Park Simulator, where it shares a file
// with other pieces. Split into its own file for the asset export; the code is as it
// is there. It returns { obj, groundY, lie }.

export const meta = {
  name: 'chicken bone',
  ready: true,
  size: [0.126, 0.036, 0.028], // one copy as it rests, measured for the export
  lie: 'side',
  notes: '',
  from: 'src/props/trashExtra.js',
};

const BONE_GEO = mergeGeometries([
  new THREE.CylinderGeometry(0.006, 0.0075, 0.1, 8),
  new THREE.SphereGeometry(0.011, 8, 6).translate(0.007, 0.052, 0),
  new THREE.SphereGeometry(0.011, 8, 6).translate(-0.007, 0.052, 0),
  new THREE.SphereGeometry(0.014, 8, 6).scale(1.2, 0.8, 1).translate(0, -0.052, 0),
]);
const BONE_MAT = grimy('#e3d8bd', { ...madeOf('food'), roughness: 0.7 });
const MEAT_GEO = crumple(new THREE.SphereGeometry(0.02, 8, 6).scale(1, 1.5, 0.9).translate(0, -0.035, 0), 0.3);
const MEAT_MAT = grimy('#8a4a2a', { ...madeOf('food'), roughness: 0.6 });

export default function makeBone() {
  const obj = group(new THREE.Mesh(BONE_GEO, BONE_MAT));
  if (Math.random() < 0.5) obj.add(new THREE.Mesh(MEAT_GEO, MEAT_MAT)); // not quite finished
  return { obj, groundY: 0.014, lie: 'side' };
}
