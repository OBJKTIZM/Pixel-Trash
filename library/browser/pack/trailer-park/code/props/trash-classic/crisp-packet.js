import * as THREE from 'three';
import { madeOf, PAINT_WEAR, stains } from '../wear.js';
import { canvasTexture, pick, rand, TAU } from '../../util.js';
import { crumple } from '../common.js';

// crisp packet: from src/props/trash.js in Trailer Park Simulator, where it shares a file
// with other pieces. Split into its own file for the asset export; the code is as it
// is there. It returns { obj, groundY, lie }.

export const meta = {
  name: 'crisp packet',
  ready: true,
  size: [0.143, 0.042, 0.192], // one copy as it rests, measured for the export
  lie: 'flat',
  notes: '',
  from: 'src/props/trash.js',
};

// A pillow pinched shut at both ends, then scrunched.
const CRISP_GEOS = [0, 1, 2].map(() => {
  const geo = new THREE.BoxGeometry(0.13, 0.04, 0.18, 6, 1, 10);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getZ(i) / 0.18 + 0.5;
    const across = Math.cos((pos.getX(i) / 0.065) * 1.2);
    pos.setY(i, pos.getY(i) * Math.sqrt(Math.max(0, Math.sin(Math.PI * t))) * across);
  }
  // The long edges show the packet's colour, not the front squashed into them.
  const { uv } = geo.attributes;
  const sides = [0, 1].map((g) => geo.groups[g]);
  for (const { start, count } of sides) {
    for (let k = start; k < start + count; k++) uv.setXY(geo.index.getX(k), 0.03, 0.3);
  }
  return crumple(geo, 0.22);
});
const CRISP_FLAVOURS = [
  ['#c8372d', '#8f1f1b', 'READY', 'SALTED'],
  ['#e0b62e', '#b3701c', 'ROAST', 'CHICKEN'],
  ['#2f6fb5', '#1d4379', 'SALT &', 'VINEGAR'],
  ['#3f8f5a', '#235a38', 'CHEESE &', 'ONION'],
  ['#7c3f98', '#4d2463', 'SMOKY', 'BACON'],
];
const CRISP_MATS = CRISP_FLAVOURS.map(([color, dark, ...flavour]) => {
  const map = canvasTexture(184, 256, (ctx, w, h) => {
    const text = (words, y, size, fill, max) => {
      ctx.font = `bold ${size}px sans-serif`;
      ctx.fillStyle = fill;
      ctx.fillText(words, w / 2, y, max);
    };
    ctx.textAlign = 'center';
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, h);
    // A darker sweep across the bottom, for the picture to sit on.
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(0, 168);
    ctx.bezierCurveTo(w * 0.35, 138, w * 0.65, 186, w, 150);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.fill();
    // Brand.
    for (const [rx, ry, fill] of [[80, 36, dark], [76, 32, '#f1ead8']]) {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.ellipse(w / 2, 70, rx, ry, -0.08, 0, TAU);
      ctx.fill();
    }
    text('SPUDLOW', 80, 30, dark, 128);
    text('CRISPS', 95, 10, color, 60);
    // Flavour.
    text(flavour[0], 128, 17, '#f1ead8', 140);
    text(flavour[1], 146, 17, '#f1ead8', 140);
    // Crisps, overlapping.
    for (const [x, y, rx, turn] of [[56, 196, 30, -0.5], [128, 194, 31, 0.4], [92, 212, 35, -0.05]]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(turn);
      for (const [scale, fill] of [[1, '#a8701f'], [0.93, '#e6bf58'], [0.6, '#f0d27c']]) {
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx * scale, rx * 0.62 * scale, 0, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
    // Crimped foil at each end.
    for (const y of [0, h - 16]) {
      ctx.fillStyle = '#b9bcbc';
      ctx.fillRect(0, y, w, 16);
      ctx.fillStyle = 'rgba(70, 72, 74, 0.45)';
      for (let x = 0; x < w; x += 6) ctx.fillRect(x, y, 2.5, 16);
    }
    // Sun-faded, creased where the foil shows through, and dirty.
    ctx.fillStyle = 'rgba(214, 196, 160, 0.22)';
    if (PAINT_WEAR) ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(226, 224, 214, 0.5)';
    ctx.lineWidth = 1;
    for (let k = 0; k < 9; k++) {
      const x = rand(0, w);
      const y = rand(18, h - 18);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + rand(-34, 34), y + rand(-26, 26));
      ctx.stroke();
    }
    stains(ctx, w, h, { count: 8, size: 30, color: [70, 52, 34], alpha: 0.45 });
    stains(ctx, w, h, { count: 4, size: 14, color: [96, 58, 28], alpha: 0.4 });
  });
  return new THREE.MeshStandardMaterial({ ...madeOf('foil'), map, metalness: 0.45, roughness: 0.4 });
});

export default function makeCrispPacket() {
  return { obj: new THREE.Mesh(pick(CRISP_GEOS), pick(CRISP_MATS)), groundY: 0.014, lie: 'flat' };
}
