import * as THREE from 'three';
import { NO_WARP } from '../../aging.js';
import { canvasTexture, pick, regroup } from '../../util.js';
import { SHEET, lines, paper, plainPaper, sheet } from './kit.js';

// mailer: from src/props/mail.js in Trailer Park Simulator, where it shares a file
// with other pieces. Split into its own file for the asset export; the code is as it
// is there. It returns { obj, groundY, lie }.

export const meta = {
  name: 'mailer',
  ready: true,
  size: [0.24, 0.032, 0.16], // one copy as it rests, measured for the export
  lie: 'flat',
  notes: '',
  from: 'src/props/mail.js',
};

// A bubble envelope: a box swollen in the middle and pressed flat at the rim.
const MAILER_GEO = (() => {
  const geo = new THREE.BoxGeometry(0.24, 0.032, 0.16, 8, 1, 6);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const fx = Math.cos((pos.getX(i) / 0.12) * 1.45);
    const fz = Math.cos((pos.getZ(i) / 0.08) * 1.45);
    pos.setY(i, pos.getY(i) * Math.max(0.08, Math.sqrt(Math.max(0, fx * fz))));
  }
  geo.computeVertexNormals();
  return regroup(geo, SHEET);
})();
const MAILERS = ['#d9a84e', '#e9e6dc', '#8d99a6'].map((color) => {
  const face = (withLabel) =>
    paper(
      canvasTexture(256, 170, (ctx, w, h) => {
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, w, h);
        // Bubble wrap pressing through.
        ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
        for (let y = 6; y < h; y += 11) {
          for (let x = 6 + ((y / 11) % 2) * 5.5; x < w; x += 11) {
            ctx.beginPath();
            ctx.arc(x, y, 3.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        if (!withLabel) return;
        ctx.fillStyle = '#f7f5ee';
        ctx.fillRect(70, 52, 120, 70);
        ctx.fillStyle = '#39424e';
        lines(ctx, 80, 64, [70, 86, 60], 10);
        for (let x = 80; x < 180; x += 2 + Math.random() * 5) ctx.fillRect(x, 98, 1 + Math.random() * 2.5, 16);
      }),
    );
  return sheet(plainPaper(color), face(true), face(false));
});

export default function makeMailer() {
  return { obj: new THREE.Mesh(MAILER_GEO, pick(MAILERS)), groundY: 0.016, thick: 0.03, wide: 0.16, ageWarp: NO_WARP };
}
