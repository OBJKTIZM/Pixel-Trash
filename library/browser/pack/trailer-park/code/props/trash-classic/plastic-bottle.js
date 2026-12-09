import * as THREE from 'three';
import { madeOf } from '../wear.js';
import { pick } from '../../util.js';
import { grimy, group } from '../common.js';

// plastic bottle: from src/props/trash.js in Trailer Park Simulator, where it shares a file
// with other pieces. Split into its own file for the asset export; the code is as it
// is there. It returns { obj, groundY, lie }.

export const meta = {
  name: 'plastic bottle',
  ready: true,
  size: [0.232, 0.076, 0.076], // one copy as it rests, measured for the export
  lie: 'side',
  notes: '',
  from: 'src/props/trash.js',
};

const BOTTLE_PROFILE = [
  [0, 0], [0.034, 0], [0.037, 0.012], [0.037, 0.13], [0.031, 0.16],
  [0.014, 0.19], [0.014, 0.215], [0, 0.215],
].map(([x, y]) => new THREE.Vector2(x, y - 0.11));
const BOTTLE_GEO = new THREE.LatheGeometry(BOTTLE_PROFILE, 20);
const BOTTLE_CAP_GEO = new THREE.CylinderGeometry(0.016, 0.016, 0.018, 14).translate(0, 0.113, 0);
const BOTTLE_LABEL_GEO = new THREE.CylinderGeometry(0.0378, 0.0378, 0.05, 20, 1, true).translate(0, -0.03, 0);
const BOTTLE_MATS = ['#3f8f5a', '#7a4a22', '#8fc7dd', '#d3dbde'].map((c) => grimy(c, { ...madeOf('plastic'), roughness: 0.22 }));
const CAP_MATS = ['#f0f0f0', '#c93a30', '#2757a8'].map((c) => grimy(c, { ...madeOf('plastic'), roughness: 0.5 }));
const LABEL_MATS = ['#ece8da', '#dcbf3c', '#c93a30'].map((c) => grimy(c, { ...madeOf('paper'), roughness: 0.8 }));

export default function makeBottle() {
  const obj = group(
    new THREE.Mesh(BOTTLE_GEO, pick(BOTTLE_MATS)),
    new THREE.Mesh(BOTTLE_LABEL_GEO, pick(LABEL_MATS)),
  );
  if (Math.random() < 0.6) obj.add(new THREE.Mesh(BOTTLE_CAP_GEO, pick(CAP_MATS)));
  return { obj, groundY: 0.037, lie: 'side' };
}
