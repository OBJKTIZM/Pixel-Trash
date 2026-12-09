import * as THREE from "three";

// A bendy drinking straw, lying on the ground. Units: metres, 1 mm = 0.001.
// Path runs from the chewed mouth end (s = 0) round the bend (s 40..50) to the far end (s = 200).
const MM = 0.001;
const SIDES = 10;
const LEN = 200;
const R = 3.0;

// s (mm along the straw), tangent angle in the ground plane (deg), half width, half height, spare lift
const RINGS = [
  { s: 0,   a: -40, rx: 3.9, ry: 1.1 },   // chewed, squashed flat
  { s: 5,   a: -40, rx: 3.8, ry: 1.5 },
  { s: 11,  a: -40, rx: R,   ry: R },
  { s: 40,  a: -40, rx: 3.25, ry: 3.25 },     // bend: ridge, groove ...
  { s: 42.5, a: -30, rx: 2.2, ry: 2.2 },
  { s: 45,  a: -20, rx: 3.25, ry: 3.25 },
  { s: 47.5, a: -10, rx: 2.2, ry: 2.2 },
  { s: 50,  a: 0,   rx: 3.25, ry: 3.25 },
  { s: 98,  a: 0,   rx: R,   ry: R },
  { s: 106, a: 0,   rx: 4.1, ry: 1.9 },   // stepped on: crushed flat
  { s: 113, a: 6,   rx: 4.7, ry: 1.2 },
  { s: 120, a: 0,   rx: 4.1, ry: 1.8 },
  { s: 128, a: 0,   rx: R,   ry: R },
  { s: 200, a: 0,   rx: R,   ry: R },
];

function makeTexture() {
  const W = 512, H = 512;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d");
  const img = g.createImageData(W, H);
  const d = img.data;
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const PITCH = 34; // mm of straw per turn of each stripe
  for (let y = 0; y < H; y++) {
    const v = 1 - (y + 0.5) / H;            // 0 mouth end .. 1 far end
    const smm = v * LEN;
    for (let x = 0; x < W; x++) {
      const u = (x + 0.5) / W;
      // two helical stripes: faded red on off-white plastic
      const ph = ((u * 2 + smm / PITCH) % 1 + 1) % 1;
      const st = sm(0.5, 0.56, ph) * (1 - sm(0.93, 0.99, ph)) ;
      let r = 0.84, gr = 0.81, b = 0.72;
      r += (0.68 - r) * st; gr += (0.30 - gr) * st; b += (0.26 - b) * st;
      // bendy part: ribs, darker in the grooves
      if (smm > 39 && smm < 51) {
        const rib = 0.5 + 0.5 * Math.cos(((smm - 40) / 5) * Math.PI * 2);  // 1 at ridges
        const k = 0.78 + 0.22 * rib;
        r *= k; gr *= k; b *= k;
      }
      // crushed part: white stress crease
      if (smm > 102 && smm < 124) {
        const cr = Math.max(0, 1 - Math.abs(smm - 113) / 11);
        const edge = Math.max(sm(0.0, 0.1, Math.abs(u - 0.25)) * 0, 0);
        const line = Math.pow(Math.abs(Math.sin((smm * 1.9 + u * 7) )), 18) * cr;
        r += (0.96 - r) * line * 0.7; gr += (0.95 - gr) * line * 0.7; b += (0.92 - b) * line * 0.7;
      }
      // chewed mouth end: dull, grey
      if (smm < 14) {
        const k = 1 - sm(14, 2, smm) * 0.0;
        const t = 1 - sm(0, 14, smm);
        r += (0.55 - r) * t * 0.5; gr += (0.5 - gr) * t * 0.5; b += (0.45 - b) * t * 0.5;
      }
      const n = (rnd() - 0.5) * 0.03;
      const o = (y * W + x) * 4;
      d[o] = Math.max(0, Math.min(255, (r + n) * 255));
      d[o + 1] = Math.max(0, Math.min(255, (gr + n) * 255));
      d[o + 2] = Math.max(0, Math.min(255, (b + n) * 255));
      d[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  // grime: brown blotches, bigger near the ends
  for (let i = 0; i < 110; i++) {
    const x = rnd() * W, y = rnd() * H;
    const rr = 6 + rnd() * 40;
    const gr = g.createRadialGradient(x, y, 0, x, y, rr);
    const a = 0.08 + rnd() * 0.2;
    gr.addColorStop(0, `rgba(78,58,38,${a})`);
    gr.addColorStop(1, "rgba(78,58,38,0)");
    g.fillStyle = gr;
    g.save(); g.translate(x, y); g.scale(0.35, 1); g.translate(-x, -y);
    g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    g.restore();
  }
  // chewed end: teeth marks (dark nicks) across the first stretch
  g.strokeStyle = "rgba(60,48,40,0.45)";
  g.lineWidth = 3;
  for (let i = 0; i < 12; i++) {
    const x = rnd() * W, y = H - 2 - rnd() * 30;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 18 + rnd() * 20, y - 3 + rnd() * 6); g.stroke();
  }
  // scuffs along the length
  g.strokeStyle = "rgba(255,255,255,0.35)";
  g.lineWidth = 1.5;
  for (let i = 0; i < 25; i++) {
    const x = rnd() * W, y = rnd() * H;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 14, y + 6 + rnd() * 30); g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function make() {
  // integrate the centre line
  const pts = [];
  let x = 0, z = 0;
  for (let i = 0; i < RINGS.length; i++) {
    const r = RINGS[i];
    if (i > 0) {
      const p = RINGS[i - 1];
      const am = ((p.a + r.a) / 2) * Math.PI / 180;
      const ds = r.s - p.s;
      x += Math.cos(am) * ds;
      z += Math.sin(am) * ds;
    }
    pts.push({ x, z });
  }
  // centre on the middle of the footprint
  let minx = Infinity, maxx = -Infinity, minz = Infinity, maxz = -Infinity;
  pts.forEach(p => { minx = Math.min(minx, p.x); maxx = Math.max(maxx, p.x); minz = Math.min(minz, p.z); maxz = Math.max(maxz, p.z); });
  const cx = (minx + maxx) / 2, cz = (minz + maxz) / 2;

  const pos = [], uv = [], idx = [];
  RINGS.forEach((r, i) => {
    const a = r.a * Math.PI / 180;
    const tx = Math.cos(a), tz = Math.sin(a);
    const nx = -tz, nz = tx;
    const cy = Math.max(r.ry, R);
    const cyy = r.ry < R - 0.5 ? r.ry : (r.ry > R ? r.ry : R);
    for (let k = 0; k <= SIDES; k++) {
      const ph = -Math.PI / 2 + (k / SIDES) * Math.PI * 2;
      const c = Math.cos(ph), s = Math.sin(ph);
      let lift = 0;
      if (i === 0) lift = ((k % 2) ? 0 : 1.6) + (k === 3 ? 1.2 : 0) - (k === 7 ? 0.5 : 0);  // ragged chewed edge
      const px = pts[i].x - cx + nx * r.rx * c + tx * lift;
      const pz = pts[i].z - cz + nz * r.rx * c + tz * lift;
      const py = cyy + r.ry * s;
      pos.push(px * MM, py * MM, pz * MM);
      uv.push(k / SIDES, r.s / LEN);
    }
  });
  const row = SIDES + 1;
  for (let i = 0; i < RINGS.length - 1; i++) {
    for (let k = 0; k < SIDES; k++) {
      const a = i * row + k, b = a + 1, c = a + row, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(), roughness: 0.4, metalness: 0, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "drinking straw";
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
