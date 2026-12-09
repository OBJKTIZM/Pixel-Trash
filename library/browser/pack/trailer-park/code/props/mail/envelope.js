import * as THREE from 'three';
import { canvasTexture, pick } from '../../util.js';
import { madeOf } from '../wear.js';
import { sheetGeo, lines, paper } from './kit.js';

// envelope: from src/props/mail.js in Trailer Park Simulator, where it shares a file
// with other pieces. Split into its own file for the asset export; the code is as it
// is there. It returns { obj, groundY, lie }.

export const meta = {
  name: 'envelope',
  ready: true,
  size: [0.19, 0.01, 0.125], // one copy as it rests, measured for the export
  lie: 'flat',
  notes: '',
  from: 'src/props/mail.js',
};

const ENVELOPES = [
  { paper: '#f7f5ee', ink: '#4a5568', stamp: '#c0392b' },
  { paper: '#f2e7c9', ink: '#5b4a32', stamp: '#2c5f8a' },
  { paper: '#c9a26b', ink: '#4a3520', stamp: '#3d7a4a' },
  { paper: '#fbfbf8', ink: '#39424e', stamp: '#2c5f8a', airmail: true },
  { paper: '#d3e4f4', ink: '#34495e', stamp: '#8e44ad' },
  { paper: '#f5d0d8', ink: '#6b3a48', stamp: '#c0392b' },
  { paper: '#ffffff', ink: '#3a3a3a', stamp: '#666666', notice: true },
];

function drawFront(ctx, w, h, v) {
  ctx.fillStyle = v.paper;
  ctx.fillRect(0, 0, w, h);

  if (v.airmail) {
    for (let i = 0, n = 0; i < w + h; i += 22, n++) {
      ctx.fillStyle = n % 2 ? '#2c5f8a' : '#c0392b';
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 11, 0);
      ctx.lineTo(i + 11 - h, h);
      ctx.lineTo(i - h, h);
      ctx.fill();
    }
    ctx.fillStyle = v.paper;
    ctx.fillRect(10, 10, w - 20, h - 20);
  }

  ctx.fillStyle = v.ink;
  if (v.notice) {
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(16, 16, 128, 26);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('FINAL NOTICE', 22, 35);
    // Address window.
    ctx.fillStyle = '#dfe9ee';
    ctx.fillRect(26, 78, 120, 56);
    ctx.strokeStyle = '#b8c4cb';
    ctx.strokeRect(26.5, 78.5, 120, 56);
    ctx.fillStyle = v.ink;
    lines(ctx, 36, 90, [84, 96, 60]);
  } else {
    ctx.globalAlpha = 0.6;
    lines(ctx, 18, 18, [54, 66, 40], 8);
    ctx.globalAlpha = 1;
    lines(ctx, 92, 78, [96, 110, 72]);
  }

  // Stamp and postmark.
  ctx.fillStyle = '#fdfdfb';
  ctx.fillRect(w - 52, 14, 38, 44);
  ctx.fillStyle = v.stamp;
  ctx.fillRect(w - 48, 18, 30, 36);
  ctx.strokeStyle = v.ink;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(w - 74, 38, 17, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(w - 58, 28 + i * 9);
    ctx.bezierCurveTo(w - 46, 22 + i * 9, w - 34, 34 + i * 9, w - 20, 28 + i * 9);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawBack(ctx, w, h, v) {
  ctx.fillStyle = v.paper;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(w / 2, h * 0.45);
  ctx.lineTo(w, h);
  ctx.stroke();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.05)';
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w / 2, h * 0.58);
  ctx.lineTo(w, 0);
  ctx.fill();
  ctx.stroke();
}

const ENVELOPE_SIZES = [
  // Subdivided so the paper can curl as it ages.
  sheetGeo(0.23, 0.01, 0.13, 6, 1, 4),
  sheetGeo(0.23, 0.01, 0.13, 6, 1, 4),
  sheetGeo(0.19, 0.01, 0.125, 6, 1, 4),
];

function envelopeMaterials(v) {
  if (!v.materials) {
    const edge = new THREE.MeshStandardMaterial({ ...madeOf('paper'), color: v.paper, roughness: 0.9 });
    const front = new THREE.MeshStandardMaterial({
      ...madeOf('paper'),
      map: canvasTexture(256, 144, (ctx, w, h) => drawFront(ctx, w, h, v)),
      roughness: 0.9,
    });
    const back = new THREE.MeshStandardMaterial({
      ...madeOf('paper'),
      map: canvasTexture(256, 144, (ctx, w, h) => drawBack(ctx, w, h, v)),
      roughness: 0.9,
    });
    v.materials = [edge, front, back];
  }
  return v.materials;
}

// `thick` is how much room the item takes in the mailbox stack, `wide` its width across the mailbox.
export default function makeEnvelope() {
  const obj = new THREE.Mesh(pick(ENVELOPE_SIZES), envelopeMaterials(pick(ENVELOPES)));
  return { obj, groundY: 0.006, thick: 0.0135, wide: 0.13 };
}

