import * as THREE from 'three';
import { canvasTexture, pick } from '../../util.js';
import { sheetGeo, lines, paper, plainPaper, sheet } from './kit.js';

// postcard: from src/props/mail.js in Trailer Park Simulator, where it shares a file
// with other pieces. Split into its own file for the asset export; the code is as it
// is there. It returns { obj, groundY, lie }.

export const meta = {
  name: 'postcard',
  ready: true,
  size: [0.15, 0.003, 0.105], // one copy as it rests, measured for the export
  lie: 'flat',
  notes: '',
  from: 'src/props/mail.js',
};

const POSTCARD_GEO = sheetGeo(0.15, 0.003, 0.105, 4, 1, 3);
const POSTCARD_BACK = paper(
  canvasTexture(192, 128, (ctx, w, h) => {
    ctx.fillStyle = '#f3efe2';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#7a8088';
    ctx.fillRect(w / 2, 14, 1.5, h - 28);
    lines(ctx, w / 2 + 14, 58, [62, 70, 48], 14);
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(w - 36, 12, 24, 30);
    ctx.strokeStyle = '#2c3e6b';
    ctx.lineWidth = 1.4;
    for (let r = 0; r < 6; r++) {
      ctx.beginPath();
      ctx.moveTo(12, 26 + r * 14);
      for (let x = 12; x < w / 2 - 12; x += 5) ctx.lineTo(x, 26 + r * 14 + (Math.random() - 0.5) * 5);
      ctx.stroke();
    }
  }),
);
const POSTCARDS = [
  { sky: ['#f6c56b', '#e9794a'], land: '#7b4a2d', sun: '#fff1c2', text: 'WISH YOU WERE HERE' },
  { sky: ['#7fc4ea', '#c9ecf7'], land: '#2f8a6c', sun: '#ffe680', text: 'GREETINGS' },
  { sky: ['#2b2d6b', '#d9567b'], land: '#1c1c33', sun: '#ffd0a6', text: 'HELLO FROM AFAR' },
].map((card) =>
  sheet(
    plainPaper('#f3efe2'),
    paper(
      canvasTexture(192, 128, (ctx, w, h) => {
        const sky = ctx.createLinearGradient(0, 0, 0, h);
        sky.addColorStop(0, card.sky[0]);
        sky.addColorStop(1, card.sky[1]);
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = card.sun;
        ctx.beginPath();
        ctx.arc(w * 0.68, h * 0.5, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = card.land;
        ctx.beginPath();
        ctx.moveTo(0, h);
        ctx.lineTo(0, h * 0.7);
        ctx.bezierCurveTo(w * 0.3, h * 0.45, w * 0.5, h * 0.9, w, h * 0.62);
        ctx.lineTo(w, h);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 15px sans-serif';
        ctx.fillText(card.text, 10, 24);
        ctx.strokeStyle = '#f3efe2';
        ctx.lineWidth = 8;
        ctx.strokeRect(0, 0, w, h);
      }),
    ),
    POSTCARD_BACK,
  ),
);

export default function makePostcard() {
  return { obj: new THREE.Mesh(POSTCARD_GEO, pick(POSTCARDS)), groundY: 0.003, thick: 0.006, wide: 0.105 };
}
