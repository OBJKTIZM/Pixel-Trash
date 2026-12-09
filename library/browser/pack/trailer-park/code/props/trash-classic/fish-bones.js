import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { madeOf } from '../wear.js';
import { grimy } from '../common.js';

// fish bones: from src/props/trash.js in Trailer Park Simulator, where it shares a file
// with other pieces. Split into its own file for the asset export; the code is as it
// is there. It returns { obj, groundY, lie }.

export const meta = {
  name: 'fish bones',
  ready: true,
  size: [0.217, 0.018, 0.062], // one copy as it rests, measured for the export
  lie: 'flat',
  notes: '',
  from: 'src/props/trash.js',
};

const FISH_GEO = (() => {
  const parts = [
    // Skull, pointing along +x.
    new THREE.ConeGeometry(0.026, 0.055, 8).rotateZ(-Math.PI / 2).scale(1, 0.35, 1).translate(0.085, 0, 0),
    // Spine.
    new THREE.CylinderGeometry(0.0035, 0.0035, 0.14, 6).rotateZ(Math.PI / 2),
    // Tail fin.
    new THREE.BoxGeometry(0.045, 0.004, 0.006).rotateY(0.7).translate(-0.085, 0, 0.014),
    new THREE.BoxGeometry(0.045, 0.004, 0.006).rotateY(-0.7).translate(-0.085, 0, -0.014),
  ];
  for (let i = 0; i < 6; i++) {
    const len = 0.062 - i * 0.007;
    parts.push(new THREE.BoxGeometry(0.004, 0.004, len).rotateY(0.25).translate(0.045 - i * 0.02, 0, 0));
  }
  return mergeGeometries(parts);
})();
const FISH_MAT = grimy('#e6dfca', { ...madeOf('food'), roughness: 0.7 });

export default function makeFishBones() {
  return { obj: new THREE.Mesh(FISH_GEO, FISH_MAT), groundY: 0.008, lie: 'flat' };
}
