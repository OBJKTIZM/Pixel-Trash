import * as THREE from "three";

// A faded lavender bendy drinking straw, lying on the ground. Units: metres, 1 mm = 0.001.
// Walking from the chewed mouth end (s = 0): short arm, a corrugated bend 40 mm in, a long arm to s = 215.
const MM = 0.001;
const ARM_R = 4.33;      // 8-sided arm, 8 mm across the flats
const RIDGE_R = 4.6;     // 6-sided ribs: ridge ...
const GROOVE_R = 3.7;    // ... and groove
const RIBS = 10;         // ridges; a groove between each pair
const BEND_DEG = 80;
const BEND_LEN = 18;     // centre-line length of the corrugated part, mm
const RHO = BEND_LEN / (BEND_DEG * Math.PI / 180); // radius of the bend's centre line, mm
const LEN = 215;

function makeTexture() {
  const W = 512, H = 512;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d");
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const img = g.createImageData(W, H);
  const d = img.data;
  for (let y = 0; y < H; y++) {
    const smm = (1 - (y + 0.5) / H) * LEN;
    for (let x = 0; x < W; x++) {
      const u = (x + 0.5) / W;          // 0 underneath .. 1 on top (see the model: u = 0.5 + 0.5 sin)
      // one colour: pale dusty lavender, sun-faded more on top, a little greyer underneath
      let r = 0.70 + 0.04 * u, gg = 0.65 + 0.04 * u, b = 0.79 + 0.03 * u;
      // the corrugation: a darker groove every 2 mm, between the ridges
      if (smm > 38 && smm < 60) {
        const ph = ((smm - 40) / 2) % 1;           // 0 at a ridge, 0.5 at a groove
        const gv = Math.pow(Math.sin(Math.PI * ph), 2);
        const k = 1 - 0.2 * gv;
        r *= k; gg *= k; b *= k;
      }
      // chewed end: whitened, stressed plastic
      if (smm < 14) {
        const t = 1 - sm(0, 14, smm);
        const w = t * 0.35 * (0.6 + 0.4 * Math.sin(smm * 2.1 + u * 9));
        r += (0.9 - r) * w; gg += (0.88 - gg) * w; b += (0.92 - b) * w;
      }
      const n = (rnd() - 0.5) * 0.025;
      const o = (y * W + x) * 4;
      d[o] = Math.max(0, Math.min(255, (r + n) * 255));
      d[o + 1] = Math.max(0, Math.min(255, (gg + n) * 255));
      d[o + 2] = Math.max(0, Math.min(255, (b + n) * 255));
      d[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const ymm = s => (1 - s / LEN) * H;
  // sun-bleached long streaks (lighter), and dust (greyer), soft
  for (let i = 0; i < 40; i++) {
    const x = rnd() * W, y = rnd() * H, rr = 10 + rnd() * 50;
    const gr = g.createRadialGradient(x, y, 0, x, y, rr);
    const light = rnd() < 0.5;
    const a = 0.05 + rnd() * 0.08;
    gr.addColorStop(0, light ? `rgba(235,228,245,${a})` : `rgba(110,100,95,${a})`);
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr;
    g.save(); g.translate(x, y); g.scale(0.5, 1); g.translate(-x, -y);
    g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    g.restore();
  }
  // grime on the underside (u near 0) and the ends
  for (let i = 0; i < 40; i++) {
    const x = rnd() * W * 0.3, y = rnd() * H, rr = 8 + rnd() * 34;
    const gr = g.createRadialGradient(x, y, 0, x, y, rr);
    gr.addColorStop(0, `rgba(88,74,60,${0.1 + rnd() * 0.12})`);
    gr.addColorStop(1, "rgba(88,74,60,0)");
    g.fillStyle = gr;
    g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
  }
  // dirt in the grooves of the bend
  g.fillStyle = "rgba(92,78,70,0.12)";
  for (let j = 0; j < RIBS - 1; j++) {
    const y = ymm(41 + j * 2);
    g.fillRect(0, y - 1.5, W, 3);
  }
  // chewed end: tooth dents and pale crease lines
  g.lineWidth = 2;
  for (let i = 0; i < 16; i++) {
    const x = rnd() * W, y = ymm(1 + rnd() * 11);
    g.strokeStyle = "rgba(70,58,60,0.4)";
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4 + rnd() * 8, y + (rnd() - 0.5) * 3); g.stroke();
    g.strokeStyle = "rgba(250,246,252,0.35)";
    g.beginPath(); g.moveTo(x, y + 2); g.lineTo(x + 4 + rnd() * 10, y + 2 + (rnd() - 0.5) * 3); g.stroke();
  }
  // faint scuffs
  g.lineWidth = 1;
  g.strokeStyle = "rgba(250,246,252,0.3)";
  for (let i = 0; i < 40; i++) {
    const x = rnd() * W, y = rnd() * H;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 10, y + 4 + rnd() * 22); g.stroke();
  }
  // far end: a thin dirty rim
  g.fillStyle = "rgba(100,86,76,0.25)";
  g.fillRect(0, 0, W, 5);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function make() {
  const rad = Math.PI / 180;
  // bend centre at the origin of a flat frame (x, z in mm); centre line at angle th, radius RHO
  const th0 = -170, th1 = th0 + BEND_DEG;      // heading = th + 90: from -80 to 0 degrees
  const centre = th => ({ x: RHO * Math.cos(th * rad), z: RHO * Math.sin(th * rad) });
  const tang = th => ({ x: -Math.sin(th * rad), z: Math.cos(th * rad) });
  const radial = th => ({ x: Math.cos(th * rad), z: Math.sin(th * rad) });

  // a ring: centre on the line, lateral axis e (outward from the bend), tangent t; polygon of n sides
  function ring(cx, cz, th, n, off, rx, ry, cy, s, extra) {
    const e = radial(th), t = tang(th);
    const verts = [];
    for (let k = 0; k < n; k++) {
      const a = (off + 360 * k / n) * rad;
      const w = rx * Math.cos(a), h = ry * Math.sin(a);
      let lift = extra ? extra[k] : 0;
      verts.push({
        x: cx + e.x * w + t.x * lift, y: cy + h, z: cz + e.z * w + t.z * lift,
        a: off + 360 * k / n, u: 0.5 + 0.5 * Math.sin(a), s,
      });
    }
    return verts;
  }

  const rings = [];
  const c0 = centre(th0), c1 = centre(th1), t0 = tang(th0), t1 = tang(th1);
  const at = (c, t, dist) => ({ x: c.x + t.x * dist, z: c.z + t.z * dist });
  // short arm: ragged flattened mouth, a step up to round
  let p;
  const ragged = [0, 1.9, 0.5, 2.4, 0.2, 1.6, 0.8, 2.1];
  p = at(c0, t0, -40);                 rings.push(ring(p.x, p.z, th0, 8, 22.5, 5.0, 1.4, 1.5, 0, ragged));
  p = at(c0, t0, -30);                 rings.push(ring(p.x, p.z, th0, 8, 22.5, 4.8, 2.4, 2.5, 10));
  p = at(c0, t0, -2);                  rings.push(ring(p.x, p.z, th0, 8, 22.5, ARM_R, ARM_R, ARM_R * 0.9239, 38));
  // the corrugated bend: ridge, groove, ridge ... with rings radial about the bend centre
  const steps = (RIBS - 1) * 2;
  for (let i = 0; i <= steps; i++) {
    const th = th0 + BEND_DEG * i / steps;
    const c = centre(th);
    const rr = i % 2 === 0 ? RIDGE_R : GROOVE_R;
    rings.push(ring(c.x, c.z, th, 6, 0, rr, rr, ARM_R * 0.9239, 40 + i * BEND_LEN / steps));
  }
  // long arm
  p = at(c1, t1, 2);                   rings.push(ring(p.x, p.z, th1, 8, 22.5, ARM_R, ARM_R, ARM_R * 0.9239, 60));
  p = at(c1, t1, 157);                 rings.push(ring(p.x, p.z, th1, 8, 22.5, ARM_R, ARM_R, ARM_R * 0.9239, 215));

  // centre on the footprint
  let minx = 1e9, maxx = -1e9, minz = 1e9, maxz = -1e9;
  rings.forEach(r => r.forEach(v => { minx = Math.min(minx, v.x); maxx = Math.max(maxx, v.x); minz = Math.min(minz, v.z); maxz = Math.max(maxz, v.z); }));
  const ox = (minx + maxx) / 2, oz = (minz + maxz) / 2;

  const pos = [], uv = [], idx = [];
  const base = [];
  rings.forEach(r => {
    base.push(pos.length / 3);
    r.forEach(v => {
      pos.push((v.x - ox) * MM, v.y * MM, (v.z - oz) * MM);
      uv.push(v.u, v.s / LEN);
    });
  });
  // stitch consecutive rings, whatever their side counts, by walking round the angle
  for (let i = 0; i < rings.length - 1; i++) {
    const A = rings[i], B = rings[i + 1], a0 = base[i], b0 = base[i + 1];
    const na = A.length, nb = B.length;
    const ang = (R, k, n) => R[k % n].a + 360 * Math.floor(k / n);
    let ia = 0, ib = 0;
    while (ia < na || ib < nb) {
      const nextA = ia < na ? ang(A, ia + 1, na) : Infinity;
      const nextB = ib < nb ? ang(B, ib + 1, nb) : Infinity;
      const va = a0 + (ia % na), vb = b0 + (ib % nb);
      const va2 = a0 + ((ia + 1) % na), vb2 = b0 + ((ib + 1) % nb);
      if (Math.abs(nextA - nextB) < 1e-6) {          // same angle: a plain quad
        idx.push(va, vb, va2, va2, vb, vb2); ia++; ib++;
      } else if (nextA < nextB) { idx.push(va, vb, va2); ia++; }
      else { idx.push(vb, vb2, va); ib++; }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(), roughness: 0.38, metalness: 0, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "drinking straw";
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
