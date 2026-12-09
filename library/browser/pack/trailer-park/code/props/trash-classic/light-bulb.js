import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { madeOf, weatheredMaterial } from '../wear.js';
import { pick } from '../../util.js';
import { group } from '../common.js';

// light bulb: from src/props/trashExtra.js in Trailer Park Simulator, where it shares a file
// with other pieces. Split into its own file for the asset export; the code is as it
// is there. It returns { obj, groundY, lie }.

export const meta = {
  name: 'light bulb',
  ready: true,
  size: [0.112, 0.062, 0.062], // one copy as it rests, measured for the export
  lie: 'side',
  notes: '',
  from: 'src/props/trashExtra.js',
};

const BULB_PROFILE = [
  [0, 0.062], [0.016, 0.058], [0.028, 0.044], [0.031, 0.026], [0.026, 0.008], [0.016, -0.01], [0.013, -0.022],
].map(([x, y]) => new THREE.Vector2(x, y));
const BULB_GEO = new THREE.LatheGeometry(BULB_PROFILE, 16);
const BULB_BASE_GEO = mergeGeometries([
  new THREE.CylinderGeometry(0.013, 0.012, 0.022, 12).translate(0, -0.033, 0),
  new THREE.CylinderGeometry(0.006, 0.004, 0.006, 8).translate(0, -0.047, 0),
]);
const BULB_GLASS = [
  new THREE.MeshStandardMaterial({ ...madeOf('glass'), color: '#e9e6da', roughness: 0.25 }),
  new THREE.MeshStandardMaterial({ ...madeOf('glass'), color: '#5a554c', roughness: 0.3 }), // blown: smoked inside
];
const BULB_BASE_MAT = weatheredMaterial({ w: 64, h: 64, base: [170, 160, 130], rough: 0.4, metal: 0.8, density: 2, size: 1.5, scratches: 4 }, madeOf('steel'));

export default function makeLightBulb() {
  const obj = group(new THREE.Mesh(BULB_GEO, pick(BULB_GLASS)), new THREE.Mesh(BULB_BASE_GEO, BULB_BASE_MAT));
  return { obj, groundY: 0.03, lie: 'side' };
}
