import * as THREE from 'three';
import { madeOf } from '../wear.js';
import { grimy, group } from '../common.js';

// takeaway box: from src/props/trash.js in Trailer Park Simulator, where it shares a file
// with other pieces. Split into its own file for the asset export; the code is as it
// is there. It returns { obj, groundY, lie }.

export const meta = {
  name: 'takeaway box',
  ready: true,
  size: [0.163, 0.055, 0.143], // one copy as it rests, measured for the export
  lie: 'flat',
  notes: '',
  from: 'src/props/trash.js',
};

const CLAM_GEO = new THREE.BoxGeometry(0.16, 0.055, 0.14);
const CLAM_SEAM_GEO = new THREE.BoxGeometry(0.163, 0.005, 0.143).translate(0, 0.004, 0);
const CLAM_MAT = grimy('#ebe7dc', { ...madeOf('plastic'), roughness: 0.9 });
const CLAM_SEAM_MAT = new THREE.MeshStandardMaterial({ ...madeOf('plastic'), color: '#8f8a7c', roughness: 1 });

export default function makeTakeawayBox() {
  const obj = group(new THREE.Mesh(CLAM_GEO, CLAM_MAT), new THREE.Mesh(CLAM_SEAM_GEO, CLAM_SEAM_MAT));
  return { obj, groundY: 0.028, lie: 'flat' };
}
