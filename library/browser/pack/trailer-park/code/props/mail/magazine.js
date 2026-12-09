import * as THREE from 'three';
import { canvasTexture, pick } from '../../util.js';
import { madeOf } from '../wear.js';
import { sheetGeo, lines, paper, plainPaper, sheet } from './kit.js';

// magazine: from src/props/mail.js in Trailer Park Simulator, where it shares a file
// with other pieces. Split into its own file for the asset export; the code is as it
// is there. It returns { obj, groundY, lie }.

export const meta = {
  name: 'magazine',
  ready: true,
  size: [0.26, 0.008, 0.19], // one copy as it rests, measured for the export
  lie: 'flat',
  notes: '',
  from: 'src/props/mail.js',
};

const MAGAZINE_GEO = sheetGeo(0.26, 0.008, 0.19, 6, 1, 4);
const MAGAZINES = [
  { title: 'HOME', bg: '#d9432f', block: '#f2d7a0' },
  { title: 'GEAR', bg: '#1f2a44', block: '#e8c62e' },
  { title: 'WEEKLY', bg: '#f2f0e8', block: '#2f8a6c' },
  { title: 'TRAVEL', bg: '#2d8fb3', block: '#f4f2ea' },
  { title: 'SALE!', bg: '#e8c62e', block: '#c0301f' }, // junk-mail catalogue
].map((mag) => {
  const ink = mag.bg === '#f2f0e8' || mag.bg === '#e8c62e' ? '#1c1c1e' : '#ffffff';
  // Drawn portrait, then the canvas is turned so the spine sits along the long edge.
  const cover = canvasTexture(256, 188, (ctx, w, h) => {
    ctx.translate(w, 0);
    ctx.rotate(Math.PI / 2);
    const pw = h;
    const ph = w;
    ctx.fillStyle = mag.bg;
    ctx.fillRect(0, 0, pw, ph);
    ctx.fillStyle = mag.block;
    ctx.fillRect(16, 70, pw - 32, 120);
    ctx.fillStyle = mag.bg;
    ctx.beginPath();
    ctx.arc(pw / 2, 130, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = ink;
    ctx.font = 'bold 40px serif';
    ctx.textAlign = 'center';
    ctx.fillText(mag.title, pw / 2, 52);
    ctx.textAlign = 'left';
    ctx.fillRect(16, 204, 90, 5);
    ctx.fillRect(16, 216, 120, 4);
    ctx.fillRect(16, 226, 70, 4);
    // Address sticker.
    ctx.fillStyle = '#f7f5ee';
    ctx.fillRect(pw - 78, ph - 44, 66, 32);
    ctx.fillStyle = '#39424e';
    lines(ctx, pw - 72, ph - 37, [46, 54, 38], 8);
  });
  const back = canvasTexture(128, 96, (ctx, w, h) => {
    ctx.fillStyle = mag.block;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = mag.bg;
    ctx.fillRect(14, 14, w - 28, h - 28);
  });
  return sheet(plainPaper('#ecebe6'), new THREE.MeshStandardMaterial({ ...madeOf('paper'), map: cover, roughness: 0.45 }), paper(back));
});

export default function makeMagazine() {
  return { obj: new THREE.Mesh(MAGAZINE_GEO, pick(MAGAZINES)), groundY: 0.005, thick: 0.011, wide: 0.19 };
}
