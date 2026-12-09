import * as THREE from 'three';
import { madeOf } from '../wear.js';
import { pick } from '../../util.js';
import { grimy, group } from '../common.js';

// cardboard tube: from src/props/trashExtra.js in Trailer Park Simulator, where it shares a file
// with other pieces. Split into its own file for the asset export; the code is as it
// is there. It returns { obj, groundY, lie }.

export const meta = {
  name: 'cardboard tube',
  ready: true,
  size: [0.1, 0.043, 0.024], // one copy as it rests, measured for the export
  lie: 'side',
  notes: '',
  from: 'src/props/trashExtra.js',
};

const TUBE_GEO = new THREE.CylinderGeometry(0.022, 0.022, 0.1, 14, 1, true);
const TUBE_MATS = ['#b39a78', '#a58a66'].map((c) => grimy(c, { ...madeOf('card'), roughness: 1, side: THREE.DoubleSide }));

export default function makeTube() {
  const obj = new THREE.Mesh(TUBE_GEO, pick(TUBE_MATS));
  if (Math.random() < 0.4) obj.scale.set(1, 1, 0.55); // trodden on
  return { obj: group(obj), groundY: 0.022, lie: 'side' };
}
