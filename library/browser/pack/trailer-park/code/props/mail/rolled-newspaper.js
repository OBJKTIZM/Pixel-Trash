import * as THREE from 'three';
import { NO_WARP } from '../../aging.js';
import { canvasTexture, pick } from '../../util.js';
import { madeOf } from '../wear.js';
import { paper } from './kit.js';

// rolled newspaper: from src/props/mail.js in Trailer Park Simulator, where it shares a file
// with other pieces. Split into its own file for the asset export; the code is as it
// is there. It returns { obj, groundY, lie }.

export const meta = {
  name: 'rolled newspaper',
  ready: true,
  size: [0.3, 0.055, 0.055], // one copy as it rests, measured for the export
  lie: 'flat',
  notes: '',
  from: 'src/props/mail.js',
};

const ROLL_R = 0.024;
// Axis along x, like every other mail item's long side.
const ROLL_GEO = new THREE.CylinderGeometry(ROLL_R, ROLL_R, 0.3, 18).rotateZ(Math.PI / 2);
const ROLL_BAND_GEO = new THREE.TorusGeometry(ROLL_R + 0.0015, 0.0022, 6, 18).rotateY(Math.PI / 2);
const ROLL_SIDE = paper(
  canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#ddd6c2';
    ctx.fillRect(0, 0, w, h);
    // The cylinder's texture runs around the roll, so columns of print become bands.
    ctx.fillStyle = '#26251f';
    ctx.font = 'bold 30px serif';
    ctx.save();
    ctx.translate(40, h - 10);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('THE DAILY NEWS', 0, 0);
    ctx.restore();
    ctx.fillRect(48, 0, 2, h);
    ctx.fillStyle = 'rgba(38, 37, 31, 0.55)';
    for (let x = 58; x < w - 4; x += 6) {
      for (let y = 6; y < h - 6; y += 62) ctx.fillRect(x, y, 2, 50 - Math.random() * 14);
    }
    ctx.fillStyle = '#8f8a7c';
    ctx.fillRect(120, 70, 70, 110);
  }),
);
const ROLL_END = paper(
  canvasTexture(64, 64, (ctx, w) => {
    ctx.fillStyle = '#d6cfba';
    ctx.fillRect(0, 0, w, w);
    ctx.strokeStyle = 'rgba(60, 54, 44, 0.6)';
    ctx.lineWidth = 1;
    for (let r = 3; r < w / 2; r += 2.6) {
      ctx.beginPath();
      ctx.arc(w / 2, w / 2, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }),
);
const ROLL_BANDS = ['#b8322a', '#2f6fb5', '#b08a52'].map((c) => new THREE.MeshStandardMaterial({ ...madeOf('rubber'), color: c, roughness: 0.6 }));

export default function makeRolledNewspaper() {
  const obj = new THREE.Group();
  const band = new THREE.Mesh(ROLL_BAND_GEO, pick(ROLL_BANDS));
  band.position.x = (Math.random() - 0.5) * 0.08;
  obj.add(new THREE.Mesh(ROLL_GEO, [ROLL_SIDE, ROLL_END, ROLL_END]), band);
  return { obj, groundY: ROLL_R, thick: ROLL_R * 2, wide: ROLL_R * 2, ageWarp: NO_WARP };
}
