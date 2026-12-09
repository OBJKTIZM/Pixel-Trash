import * as THREE from 'three';
import { madeOf } from '../wear.js';
import { pick, rand, TAU } from '../../util.js';
import { grimy } from '../common.js';

// paper ball: from src/props/trash.js in Trailer Park Simulator, where it shares a file
// with other pieces. Split into its own file for the asset export; the code is as it
// is there. It returns { obj, groundY, lie }.

export const meta = {
  name: 'paper ball',
  ready: true,
  size: [0.122, 0.132, 0.117], // one copy as it rests, measured for the export
  lie: 'any',
  notes: '',
  from: 'src/props/trash.js',
};

// A screwed-up sheet: big dents, then folds, then fine creases, each a few waves
// running in random directions over the ball. Flat shading turns them into facets.
function paperBall() {
  const geo = new THREE.IcosahedronGeometry(0.066, 7);
  const waves = [
    { count: 4, freq: 2.2, amp: 0.2 },
    { count: 6, freq: 5.5, amp: 0.1 },
    { count: 8, freq: 12, amp: 0.045 },
  ].flatMap(({ count, freq, amp }) =>
    Array.from({ length: count }, () => ({
      dir: new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize(),
      freq,
      amp: amp / count,
      phase: rand(0, TAU),
    })),
  );
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    let r = 1;
    // Folded-over sine waves: sharp ridges, rounded valleys.
    for (const w of waves) r += w.amp * (1 - 2 * Math.abs(Math.sin(v.dot(w.dir) * w.freq + w.phase))) * 2;
    v.multiplyScalar(0.066 * r);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

const PAPER_GEOS = [0, 1, 2, 3].map(paperBall);
const PAPER_MATS = ['#efece2', '#e2ddcf', '#eadc86', '#cfd3d6', '#e6bd9c', '#d8cdb4'].map((c) =>
  grimy(c, { ...madeOf('paper'), flatShading: true, roughness: 0.95 }),
);

export default function makePaperBall() {
  return { obj: new THREE.Mesh(pick(PAPER_GEOS), pick(PAPER_MATS)), groundY: 0.055, lie: 'any' };
}
