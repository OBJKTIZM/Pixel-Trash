import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Produce crate, as found: 0.50 long (X), 0.30 wide (Z), 0.25 tall (Y). Front faces +Z.
// Atlas 1024: wood strips in 6 rows of 128 px (y 0..768), label art at (0,768) 512x256,
// galvanised wire swatch at (512..1024, 768..1024).
const PX_PER_M = 2048; // a 1024 px strip covers 0.5 m

function rngMaker(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeTexture() {
  const rnd = rngMaker(7);
  const c = document.createElement("canvas");
  c.width = c.height = 1024;
  const g = c.getContext("2d");
  g.fillStyle = "#777";
  g.fillRect(0, 0, 1024, 1024);

  const bases = [[170, 152, 122], [152, 140, 122], [180, 162, 130], [142, 133, 118], [162, 146, 120], [112, 98, 80]];
  for (let r = 0; r < 6; r++) {
    const y0 = r * 128;
    const b = bases[r];
    g.fillStyle = `rgb(${b[0]},${b[1]},${b[2]})`;
    g.fillRect(0, y0, 1024, 128);
    // bleached and grimy patches
    for (let i = 0; i < 26; i++) {
      const x = rnd() * 1024, y = y0 + rnd() * 128, rx = 40 + rnd() * 140, ry = 8 + rnd() * 28;
      const light = rnd() < 0.5;
      g.fillStyle = light ? `rgba(215,205,185,${0.06 + rnd() * 0.1})` : `rgba(70,58,44,${0.05 + rnd() * 0.1})`;
      g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill();
    }
    // grain lines
    for (let i = 0; i < 170; i++) {
      const y = y0 + rnd() * 128, amp = 0.5 + rnd() * 2.2, ph = rnd() * 6, fr = 0.004 + rnd() * 0.012;
      g.strokeStyle = rnd() < 0.8 ? `rgba(60,46,30,${0.07 + rnd() * 0.16})` : `rgba(225,215,195,${0.08 + rnd() * 0.12})`;
      g.lineWidth = 0.6 + rnd() * 1.4;
      g.beginPath();
      const x0 = rnd() * 400, x1 = x0 + 250 + rnd() * 700;
      for (let x = x0; x <= Math.min(x1, 1024); x += 12) {
        const yy = y + Math.sin(x * fr + ph) * amp;
        x === x0 ? g.moveTo(x, yy) : g.lineTo(x, yy);
      }
      g.stroke();
    }
    // knots
    const nk = r === 5 ? 1 : 1 + Math.floor(rnd() * 2);
    for (let k = 0; k < nk; k++) {
      const x = 80 + rnd() * 860, y = y0 + 34 + rnd() * 60;
      for (let q = 5; q > 0; q--) {
        g.strokeStyle = `rgba(55,38,24,${0.12 + 0.07 * (6 - q)})`;
        g.lineWidth = 1.5;
        g.beginPath(); g.ellipse(x, y, q * 5, q * 2.6, 0, 0, 7); g.stroke();
      }
      g.fillStyle = "rgba(45,30,18,0.7)";
      g.beginPath(); g.ellipse(x, y, 5, 2.6, 0, 0, 7); g.fill();
    }
    // grime on the long edges
    let gr = g.createLinearGradient(0, y0, 0, y0 + 128);
    gr.addColorStop(0, "rgba(40,32,24,0.28)");
    gr.addColorStop(0.1, "rgba(40,32,24,0)");
    gr.addColorStop(0.9, "rgba(40,32,24,0)");
    gr.addColorStop(1, "rgba(40,32,24,0.28)");
    g.fillStyle = gr; g.fillRect(0, y0, 1024, 128);
    // darker at both ends of the strip (grime near nails)
    for (const sx of [0, 1]) {
      gr = g.createLinearGradient(sx ? 1024 : 0, 0, sx ? 940 : 84, 0);
      gr.addColorStop(0, "rgba(35,28,20,0.3)");
      gr.addColorStop(1, "rgba(35,28,20,0)");
      g.fillStyle = gr; g.fillRect(sx ? 940 : 0, y0, 84, 128);
    }
    // nail heads and stains at the ends
    for (const nx of [20, 1004, 18, 1006]) {
      const ny = y0 + 40 + rnd() * 48;
      g.fillStyle = "rgba(40,30,25,0.8)";
      g.beginPath(); g.arc(nx, ny, 3.2, 0, 7); g.fill();
      g.fillStyle = "rgba(90,60,40,0.3)";
      g.fillRect(nx - 1.5, ny + 3, 3, 14 + rnd() * 18);
    }
    // shine of rust-free weather checks
    for (let i = 0; i < 6; i++) {
      g.strokeStyle = "rgba(40,30,20,0.35)"; g.lineWidth = 0.8;
      const x = rnd() * 900, y = y0 + 10 + rnd() * 108;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 40 + rnd() * 90, y + (rnd() - 0.5) * 3); g.stroke();
    }
  }

  // Label art 512x256 at (0,768): sun-bleached paper
  g.save();
  g.translate(0, 768);
  g.fillStyle = "#e4dcc6"; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 60; i++) {
    g.fillStyle = `rgba(150,125,85,${0.03 + rnd() * 0.06})`;
    g.beginPath(); g.ellipse(rnd() * 512, rnd() * 256, 20 + rnd() * 70, 10 + rnd() * 30, 0, 0, 7); g.fill();
  }
  g.strokeStyle = "rgba(120,110,120,0.55)"; g.lineWidth = 6; g.strokeRect(14, 14, 484, 228);
  g.lineWidth = 2; g.strokeRect(24, 24, 464, 208);
  g.fillStyle = "rgba(150,90,80,0.45)"; g.fillRect(30, 30, 452, 50);
  g.fillStyle = "rgba(235,225,205,0.8)"; g.font = "bold 40px sans-serif"; g.textAlign = "center";
  g.fillText("VALE ORCHARD", 256, 68);
  g.fillStyle = "rgba(90,95,110,0.55)"; g.font = "bold 66px sans-serif"; g.fillText("PEARS", 256, 148);
  g.font = "bold 26px sans-serif"; g.fillText("GRADE B   NET 18 LB", 256, 190);
  g.font = "20px monospace"; g.fillText("LOT 0412-C", 256, 220);
  // stains and a sun-faded band
  g.fillStyle = "rgba(255,250,235,0.35)"; g.fillRect(300, 0, 212, 256);
  for (let i = 0; i < 9; i++) {
    g.fillStyle = `rgba(110,85,50,${0.05 + rnd() * 0.07})`;
    g.beginPath(); g.ellipse(rnd() * 512, 150 + rnd() * 100, 25 + rnd() * 50, 6 + rnd() * 16, 0, 0, 7); g.fill();
  }
  g.restore();

  // Galvanised wire swatch
  const wg = g.createLinearGradient(512, 768, 1024, 1024);
  wg.addColorStop(0, "#9a9c9a"); wg.addColorStop(1, "#6e706f");
  g.fillStyle = wg; g.fillRect(512, 768, 512, 256);
  for (let i = 0; i < 80; i++) {
    g.fillStyle = `rgba(${rnd() < 0.5 ? "230,230,225" : "60,55,50"},${0.05 + rnd() * 0.1})`;
    g.fillRect(512 + rnd() * 512, 768 + rnd() * 256, 2 + rnd() * 30, 2 + rnd() * 6);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const rnd = rngMaker(99);

function woodBox(w, h, d, x, y, z, row, rot = [0, 0, 0]) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let f = 0; f < 6; f++) {
    const i0 = f * 4;
    const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (let i = 0; i < 4; i++) {
      const p = [pos.getX(i0 + i), pos.getY(i0 + i), pos.getZ(i0 + i)];
      for (let a = 0; a < 3; a++) { mn[a] = Math.min(mn[a], p[a]); mx[a] = Math.max(mx[a], p[a]); }
    }
    const ext = mx.map((v, a) => v - mn[a]);
    const axes = [0, 1, 2].filter((a) => ext[a] > 1e-6).sort((a, b) => ext[b] - ext[a]);
    const L = axes[0], S = axes[1];
    const uOff = Math.max(0, 1000 - ext[L] * PX_PER_M) * rnd();
    const vOff = Math.max(0, 124 - ext[S] * PX_PER_M) * rnd();
    for (let i = 0; i < 4; i++) {
      const p = [pos.getX(i0 + i), pos.getY(i0 + i), pos.getZ(i0 + i)];
      const u = 12 + uOff + (p[L] - mn[L]) * PX_PER_M;
      const v = row * 128 + 2 + vOff + (p[S] - mn[S]) * PX_PER_M;
      uv.setXY(i0 + i, u / 1024, 1 - v / 1024);
    }
  }
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0], rot[1], rot[2])),
    new THREE.Vector3(1, 1, 1)
  );
  geo.applyMatrix4(m);
  return geo;
}

function wireSeg(a, b, t) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const len = A.distanceTo(B);
  const mid = A.clone().add(B).multiplyScalar(0.5);
  const geo = new THREE.BoxGeometry(t, t, len);
  const dir = B.clone().sub(A).normalize();
  const up = Math.abs(dir.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(B, A, up));
  // lookAt(eye=B, target=A) makes local +Z point from A toward B
  geo.applyMatrix4(new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1)));
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.75, 0.125);
  return geo;
}

export default function make() {
  const tex = makeTexture();
  const woodMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, metalness: 0 });
  const wireMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.35 });
  const labelMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, metalness: 0 });

  const wood = [];
  const wire = [];

  // Slat layout shared by the sides and ends
  const y0 = 0.004, H = 0.246, n = 5, h = 0.043;
  const gap = (H - n * h) / (n - 1);
  const slatY = (i) => y0 + h / 2 + i * (h + gap);

  // End blocks (four square posts)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    wood.push(woodBox(0.03, 0.25, 0.03, sx * 0.227, 0.125, sz * 0.127, 2 + ((sx + sz + 4) % 3)));
  }

  // Side slats, nailed outside the blocks
  for (const sz of [-1, 1]) for (let i = 0; i < n; i++) {
    const tilt = (rnd() - 0.5) * 0.006;
    const len = i === 3 && sz === 1 ? 0.5 : 0.5 - rnd() * 0.004;
    wood.push(woodBox(len, h - (i === 1 ? 0.004 : 0), 0.008, 0, slatY(i), sz * 0.146, (i + (sz > 0 ? 1 : 3)) % 5, [0, 0, tilt]));
  }

  // End slats: -X end has all five (label end); +X end lost its middle one
  for (const sx of [-1, 1]) for (let i = 0; i < n; i++) {
    if (sx === 1 && i === 2) {
      // a splintered stub is all that is left, still nailed to one block
      wood.push(woodBox(0.008, h, 0.07, 0.246, slatY(i), 0.107, 1, [0, 0, 0.0]));
      wood.push(woodBox(0.008, h * 0.7, 0.03, 0.246, slatY(i) - 0.006, 0.057, 4, [0.0, 0, 0.0]));
      continue;
    }
    wood.push(woodBox(0.008, h, 0.284, sx * 0.246, slatY(i), 0, (i + 2 + (sx > 0 ? 1 : 0)) % 5));
  }

  // Floor slats running across, resting between the end blocks
  const fx = [-0.18, -0.09, 0, 0.09, 0.18];
  fx.forEach((x, i) => {
    wood.push(woodBox(0.05, 0.008, 0.284, x, 0.004 + 0.004, 0, 5, [0, (i === 3 ? 0.03 : (rnd() - 0.5) * 0.02), 0]));
  });

  // Wire bands round the outside, near each end
  const t = 0.006, zo = 0.1535;
  // intact band at -X
  {
    const x = -0.15;
    wire.push(wireSeg([x, 0.0025, -zo], [x, 0.0025, zo], t));
    wire.push(wireSeg([x, 0, -zo], [x, 0.25, -zo], t));
    wire.push(wireSeg([x, 0, zo], [x, 0.25, zo], t));
    wire.push(wireSeg([x - 0.008, 0.25, -zo], [x + 0.008, 0.25, -zo - 0.012], t)); // twisted ends over the rim
    wire.push(wireSeg([x - 0.008, 0.25, zo], [x + 0.008, 0.25, zo + 0.012], t));
  }
  // band at +X: snapped on the +Z side and sprung out in a curl
  {
    const x = 0.15;
    wire.push(wireSeg([x, 0.0025, -zo], [x, 0.0025, zo], t));
    wire.push(wireSeg([x, 0, -zo], [x, 0.25, -zo], t));
    wire.push(wireSeg([x - 0.008, 0.25, -zo], [x + 0.008, 0.25, -zo - 0.012], t));
    const pts = [
      [x, 0, zo], [x, 0.07, zo + 0.002], [x + 0.01, 0.115, zo + 0.014], [x + 0.025, 0.15, zo + 0.032],
      [x + 0.04, 0.185, zo + 0.044], [x + 0.052, 0.222, zo + 0.04], [x + 0.04, 0.24, zo + 0.026], [x + 0.022, 0.232, zo + 0.02],
    ];
    for (let i = 0; i < pts.length - 1; i++) wire.push(wireSeg(pts[i], pts[i + 1], t));
  }

  // Torn paper label pasted on the -X end
  const lab = [
    [-0.07, -0.045], [0.0, -0.045], [0.07, -0.045], [0.07, -0.004], [0.052, 0.012], [0.058, 0.026],
    [0.036, 0.034], [0.034, 0.045], [-0.01, 0.045], [-0.07, 0.045], [-0.07, 0.012],
  ];
  const lp = [], luv = [], li = [];
  const cy = 0.135, lx = -0.2515;
  lp.push(lx, cy, 0); luv.push(0.5 * 512 / 1024, 1 - (768 + 128) / 1024);
  lab.forEach(([z, y]) => {
    lp.push(lx, cy + y, z);
    luv.push(((z + 0.07) / 0.14 * 512) / 1024, 1 - (768 + (0.045 - y) / 0.09 * 256) / 1024);
  });
  for (let i = 0; i < lab.length; i++) li.push(0, 1 + i, 1 + ((i + 1) % lab.length));
  const lg = new THREE.BufferGeometry();
  lg.setAttribute("position", new THREE.Float32BufferAttribute(lp, 3));
  lg.setAttribute("uv", new THREE.Float32BufferAttribute(luv, 2));
  lg.setIndex(li);
  lg.computeVertexNormals();

  const group = new THREE.Group();
  group.name = "produce crate";
  const m1 = new THREE.Mesh(mergeGeometries(wood), woodMat);
  const m2 = new THREE.Mesh(mergeGeometries(wire), wireMat);
  const m3 = new THREE.Mesh(lg, labelMat);
  group.add(m1, m2, m3);
  return group;
}
