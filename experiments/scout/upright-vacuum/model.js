import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Upright vacuum, as found: bag split and grey with dust, belt gone, one rear wheel missing, cord cut short.
// Metres. Y up, origin on the ground under the middle, front faces +Z.

// ---------- texture atlas: four 512 px regions in one 1024 canvas ----------
// 0 cream plastic (top-left), 1 dust bag cloth (top-right), 2 dark grey plastic and rubber (bottom-left), 3 dull chrome and rust (bottom-right)
const REG = [[0, 0], [512, 0], [0, 512], [512, 512]];
let seed = 11;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const rr = (a, b) => a + (b - a) * rnd();

function regionUV(reg, u, t) {
  const px = REG[reg][0] + 8 + (1 - u) * 496;
  const py = REG[reg][1] + 8 + (1 - t) * 496;
  return [px / 1024, 1 - py / 1024];
}
function px(reg, u) { return REG[reg][0] + 8 + (1 - u) * 496; }
function py(reg, t) { return REG[reg][1] + 8 + (1 - t) * 496; }

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 1024;
  const g = c.getContext("2d");

  const blob = (x, y, r, col, a) => {
    for (const dx of [-512, 0, 512]) {
      const gr = g.createRadialGradient(x + dx, y, 0, x + dx, y, r);
      gr.addColorStop(0, `rgba(${col},${a})`);
      gr.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = gr;
      g.fillRect(x + dx - r, y - r, r * 2, r * 2);
    }
  };
  const inRegion = (reg, fn) => {
    g.save();
    g.beginPath();
    g.rect(REG[reg][0], REG[reg][1], 512, 512);
    g.clip();
    fn(REG[reg][0], REG[reg][1]);
    g.restore();
  };
  const wrapBlob = (reg, x, y, r, col, a) => {
    // wrap in x inside the region so the seam is clean
    const rx = REG[reg][0];
    for (const dx of [-512, 0, 512]) {
      const gr = g.createRadialGradient(x + dx, y, 0, x + dx, y, r);
      gr.addColorStop(0, `rgba(${col},${a})`);
      gr.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = gr;
      g.fillRect(x + dx - r, y - r, r * 2, r * 2);
    }
  };

  // --- 0: yellowed cream plastic ---
  inRegion(0, (rx, ry) => {
    g.fillStyle = "#c8ba93"; g.fillRect(rx, ry, 512, 512);
    for (let i = 0; i < 160; i++) wrapBlob(0, rx + rnd() * 512, ry + rnd() * 512, rr(20, 70), rnd() < 0.5 ? "176,160,118" : "222,210,172", rr(0.1, 0.25));
    // grime thickens toward the bottom of each part
    for (let i = 0; i < 90; i++) wrapBlob(0, rx + rnd() * 512, ry + 380 + rnd() * 132, rr(25, 60), "92,80,58", rr(0.12, 0.3));
    // faded teal accent band
    g.fillStyle = "rgba(96,140,138,0.55)"; g.fillRect(rx, py(0, 0.16), 512, 22);
    g.fillStyle = "rgba(96,140,138,0.35)"; g.fillRect(rx, py(0, 0.16) + 30, 512, 6);
    // invented label, front and back
    g.fillStyle = "rgba(70,100,100,0.7)"; g.font = "bold 40px sans-serif"; g.textAlign = "center";
    g.fillText("SWIRLAIR", px(0, 0.25), py(0, 0.55));
    g.fillText("SWIRLAIR", px(0, 0.75), py(0, 0.55));
    g.font = "22px sans-serif"; g.fillText("400 UPRIGHT", px(0, 0.25), py(0, 0.55) + 28);
    g.fillText("400 UPRIGHT", px(0, 0.75), py(0, 0.55) + 28);
    // scuffs and scratches
    for (let i = 0; i < 70; i++) {
      g.strokeStyle = rnd() < 0.5 ? "rgba(70,60,44,0.35)" : "rgba(238,230,200,0.4)";
      g.lineWidth = rr(0.6, 1.8);
      const x = rx + rnd() * 512, y = ry + rnd() * 512, l = rr(8, 40), a = rr(-0.5, 0.5);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    // dust settled in the grooves low down
    for (let i = 0; i < 60; i++) wrapBlob(0, rx + rnd() * 512, ry + 440 + rnd() * 72, rr(12, 30), "150,146,136", rr(0.15, 0.35));
  });

  // --- 1: grey dust bag cloth ---
  inRegion(1, (rx, ry) => {
    g.fillStyle = "#8d887c"; g.fillRect(rx, ry, 512, 512);
    for (let i = 0; i < 200; i++) wrapBlob(1, rx + rnd() * 512, ry + rnd() * 512, rr(15, 60), rnd() < 0.5 ? "112,108,98" : "168,164,152", rr(0.12, 0.3));
    // weave
    g.lineWidth = 1;
    for (let y = ry; y < ry + 512; y += 3) { g.strokeStyle = "rgba(60,58,50,0.12)"; g.beginPath(); g.moveTo(rx, y); g.lineTo(rx + 512, y); g.stroke(); }
    for (let x = rx; x < rx + 512; x += 3) { g.strokeStyle = "rgba(190,186,172,0.10)"; g.beginPath(); g.moveTo(x, ry); g.lineTo(x, ry + 512); g.stroke(); }
    // darker dirt toward the bottom, pale dust high up
    for (let i = 0; i < 70; i++) wrapBlob(1, rx + rnd() * 512, ry + 400 + rnd() * 112, rr(25, 55), "64,60,52", rr(0.2, 0.4));
    for (let i = 0; i < 60; i++) wrapBlob(1, rx + rnd() * 512, ry + rnd() * 130, rr(20, 50), "186,182,170", rr(0.15, 0.3));
    // stitched seams
    g.strokeStyle = "rgba(48,44,38,0.55)"; g.setLineDash([5, 4]); g.lineWidth = 1.5;
    for (const t of [0.12, 0.9]) { g.beginPath(); g.moveTo(rx, py(1, t)); g.lineTo(rx + 512, py(1, t)); g.stroke(); }
    for (const u of [0.0, 0.5]) { g.beginPath(); g.moveTo(px(1, u) + 3, ry); g.lineTo(px(1, u) + 3, ry + 512); g.stroke(); }
    g.setLineDash([]);
    // faded printed patch, front
    g.fillStyle = "rgba(120,150,146,0.45)"; g.fillRect(px(1, 0.25) - 70, py(1, 0.92) - 4, 140, 34);
    g.fillStyle = "rgba(60,80,78,0.6)"; g.font = "bold 24px sans-serif"; g.textAlign = "center";
    g.fillText("SWIRLAIR BAG", px(1, 0.25), py(1, 0.92) + 20);
    // the split: a jagged gash up the front, with frayed edges and dust running out
    const x0 = px(1, 0.25), y0 = py(1, 0.45), y1 = py(1, 0.82);
    for (let k = 0; k <= 46; k++) {
      const f = k / 46;
      const x = x0 + Math.sin(f * 9) * 7 + (f - 0.5) * 26;
      const y = y0 + (y1 - y0) * f;
      const w = 4 + Math.sin(f * Math.PI) * 11;
      wrapBlob(1, x, y, w + 4, "176,172,160", 0.6); // fluff halo
    }
    for (let k = 0; k <= 46; k++) {
      const f = k / 46;
      const x = x0 + Math.sin(f * 9) * 7 + (f - 0.5) * 26;
      const y = y0 + (y1 - y0) * f;
      const w = 2 + Math.sin(f * Math.PI) * 8;
      wrapBlob(1, x, y, w + 2, "22,19,16", 0.95);
    }
    for (let k = 0; k < 40; k++) wrapBlob(1, x0 + rr(-22, 22), rr(y0 + 20, y1), rr(2, 6), "200,196,184", rr(0.4, 0.8)); // frayed threads
    for (let k = 0; k < 36; k++) wrapBlob(1, x0 + rr(-8, 30), y0 + rr(0, 110), rr(5, 12), "200,196,184", 0.4); // dust below the split
    for (let k = 0; k < 8; k++) { // streaks
      const sx = x0 + rr(-10, 26);
      for (let j = 0; j < 14; j++) wrapBlob(1, sx, y0 + 10 + j * 9, rr(3, 6), "196,192,180", 0.3);
    }
  });

  // --- 2: dark grey plastic and rubber ---
  inRegion(2, (rx, ry) => {
    g.fillStyle = "#3c3d3f"; g.fillRect(rx, ry, 512, 512);
    for (let i = 0; i < 160; i++) wrapBlob(2, rx + rnd() * 512, ry + rnd() * 512, rr(12, 50), rnd() < 0.5 ? "28,28,30" : "78,78,80", rr(0.15, 0.3));
    for (let i = 0; i < 90; i++) wrapBlob(2, rx + rnd() * 512, ry + rnd() * 512, rr(5, 18), "126,122,112", rr(0.1, 0.25)); // dust
    for (let i = 0; i < 60; i++) {
      g.strokeStyle = "rgba(150,148,140,0.35)"; g.lineWidth = rr(0.6, 1.5);
      const x = rx + rnd() * 512, y = ry + rnd() * 512, l = rr(6, 28), a = rr(-0.6, 0.6);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
  });

  // --- 3: dull chrome with rust haze ---
  inRegion(3, (rx, ry) => {
    g.fillStyle = "#8c8e8c"; g.fillRect(rx, ry, 512, 512);
    for (let i = 0; i < 120; i++) wrapBlob(3, rx + rnd() * 512, ry + rnd() * 512, rr(14, 50), rnd() < 0.5 ? "120,122,120" : "176,178,174", rr(0.12, 0.28));
    // brown haze gathering near the low end (small t), and in a band partway up
    for (let i = 0; i < 90; i++) wrapBlob(3, rx + rnd() * 512, ry + 420 + rnd() * 92, rr(10, 28), "104,70,44", rr(0.15, 0.35));
    for (let i = 0; i < 40; i++) wrapBlob(3, rx + rnd() * 512, ry + 300 + rnd() * 120, rr(6, 16), "112,78,50", rr(0.1, 0.22));
    // thin streaks running down from the haze
    for (let k = 0; k < 18; k++) {
      const sx = rx + rnd() * 512, sy = ry + 330 + rnd() * 120;
      for (let j = 0; j < 12; j++) wrapBlob(3, sx, sy + j * 9, rr(1.5, 3.5), "100,66,40", 0.22 * (1 - j / 12));
    }
    // fine pitting
    for (let i = 0; i < 500; i++) {
      g.fillStyle = rnd() < 0.7 ? "rgba(70,52,38,0.5)" : "rgba(150,100,60,0.4)";
      g.fillRect(rx + rnd() * 512, ry + 380 + rnd() * rnd() * 132, rr(0.8, 2), rr(0.8, 2));
    }
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---------- geometry helpers ----------
function finish(pos, uv, idx) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  // average the normals across the wrap seam
  return geo;
}

// Loft along Y: rings of superellipse sections. ring = {y, cx, cz, w, d, e}
function loft(rings, { sides = 12, reg = 0, capBottom = true, capTop = true, off = 0 } = {}) {
  const pos = [], uv = [], idx = [];
  const n = rings.length;
  for (let j = 0; j < n; j++) {
    const r = rings[j];
    const e = r.e || 2;
    for (let i = 0; i <= sides; i++) {
      const a = (2 * Math.PI * i) / sides + off;
      const c = Math.cos(a), s = Math.sin(a);
      const x = (r.cx || 0) + Math.sign(c) * Math.pow(Math.abs(c), 2 / e) * r.w / 2;
      const z = (r.cz || 0) + Math.sign(s) * Math.pow(Math.abs(s), 2 / e) * r.d / 2;
      pos.push(x, r.y, z);
      uv.push(...regionUV(reg, i / sides, j / (n - 1)));
    }
  }
  const row = sides + 1;
  for (let j = 0; j < n - 1; j++) {
    for (let i = 0; i < sides; i++) {
      const a = j * row + i, b = a + 1, c = a + row, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const addCap = (j, up) => {
    const r = rings[j];
    const ci = pos.length / 3;
    pos.push(r.cx || 0, r.y, r.cz || 0);
    uv.push(...regionUV(reg, 0.5, 0.5));
    const start = pos.length / 3;
    const e = r.e || 2;
    for (let i = 0; i <= sides; i++) {
      const a = (2 * Math.PI * i) / sides + off;
      const c = Math.cos(a), s = Math.sin(a);
      pos.push((r.cx || 0) + Math.sign(c) * Math.pow(Math.abs(c), 2 / e) * r.w / 2, r.y, (r.cz || 0) + Math.sign(s) * Math.pow(Math.abs(s), 2 / e) * r.d / 2);
      uv.push(...regionUV(reg, 0.5 + 0.4 * c, 0.5 + 0.4 * s));
    }
    for (let i = 0; i < sides; i++) {
      if (up) idx.push(ci, start + i + 1, start + i);
      else idx.push(ci, start + i, start + i + 1);
    }
  };
  if (capBottom) addCap(0, false);
  if (capTop) addCap(n - 1, true);
  const geo = finish(pos, uv, idx);
  // smooth across the seam on the side surface
  const nrm = geo.attributes.normal;
  for (let j = 0; j < n; j++) {
    const a = j * row, b = a + sides;
    const nx = nrm.getX(a) + nrm.getX(b), ny = nrm.getY(a) + nrm.getY(b), nz = nrm.getZ(a) + nrm.getZ(b);
    const l = Math.hypot(nx, ny, nz) || 1;
    nrm.setXYZ(a, nx / l, ny / l, nz / l); nrm.setXYZ(b, nx / l, ny / l, nz / l);
  }
  return geo;
}

// Sweep a round tube along a path of points (path stays off the X direction).
function tube(points, radius, { sides = 8, reg = 2, curve = true, samples = 0 } = {}) {
  let pts = points;
  if (curve) pts = new THREE.CatmullRomCurve3(points, false, "catmullrom", 0.5).getPoints(samples || points.length * 2);
  const pos = [], uv = [], idx = [];
  const n = pts.length;
  const X = new THREE.Vector3(1, 0, 0);
  const radii = Array.isArray(radius) ? radius : null;
  for (let j = 0; j < n; j++) {
    const t = new THREE.Vector3().subVectors(pts[Math.min(j + 1, n - 1)], pts[Math.max(j - 1, 0)]).normalize();
    const e1 = X.clone();
    const e2 = new THREE.Vector3().crossVectors(e1, t).normalize();
    const e1b = new THREE.Vector3().crossVectors(t, e2).normalize().negate(); // keep orthogonal
    const rad = radii ? radii[j] : radius;
    for (let i = 0; i <= sides; i++) {
      const a = (2 * Math.PI * i) / sides;
      const p = pts[j].clone().addScaledVector(e1b, Math.cos(a) * rad).addScaledVector(e2, Math.sin(a) * rad);
      pos.push(p.x, p.y, p.z);
      uv.push(...regionUV(reg, i / sides, j / (n - 1)));
    }
  }
  const row = sides + 1;
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < sides; i++) {
    const a = j * row + i, b = a + 1, c = a + row, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const cap = (j, up) => {
    const ci = pos.length / 3;
    pos.push(pts[j].x, pts[j].y, pts[j].z); uv.push(...regionUV(reg, 0.5, 0.5));
    const start = pos.length / 3;
    for (let i = 0; i <= sides; i++) {
      const k = j * row + i;
      pos.push(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]); uv.push(...regionUV(reg, 0.5, 0.5));
    }
    for (let i = 0; i < sides; i++) up ? idx.push(ci, start + i + 1, start + i) : idx.push(ci, start + i, start + i + 1);
  };
  cap(0, false); cap(n - 1, true);
  return finish(pos, uv, idx);
}

// Cylinder-like part along X: build along Y then lay down. ring = {y, r}
function xAxis(rings, x, y, z, opts) {
  const g = loft(rings.map((r) => ({ y: r.y, w: r.r * 2, d: r.r * 2, e: 2 })), opts);
  g.applyMatrix4(new THREE.Matrix4().makeRotationZ(-Math.PI / 2));
  g.translate(x, y, z);
  return g;
}

// ---------- the model ----------
export default function make() {
  seed = 11;
  const parts = [];

  // Floor head: a wide low rounded sled, front at z=+0.15
  const hc = 0.04;
  parts.push(loft([
    { y: 0.006, cz: hc, w: 0.29, d: 0.2, e: 3.5 },
    { y: 0.022, cz: hc, w: 0.318, d: 0.218, e: 4 },
    { y: 0.056, cz: hc, w: 0.32, d: 0.22, e: 4 },
    { y: 0.076, cz: hc - 0.004, w: 0.28, d: 0.19, e: 3.5 },
    { y: 0.09, cz: hc - 0.014, w: 0.2, d: 0.12, e: 3 },
  ], { sides: 16, reg: 0 }));
  // dark bumper band around the head's edge
  parts.push(loft([
    { y: 0.0, cz: hc, w: 0.322, d: 0.222, e: 4 },
    { y: 0.02, cz: hc, w: 0.326, d: 0.226, e: 4 },
    { y: 0.044, cz: hc, w: 0.326, d: 0.226, e: 4 },
  ], { sides: 16, reg: 2, capTop: false, capBottom: true }));
  // the belt cover on top of the head: a dark window where the belt used to run (cover cracked and dull)
  parts.push(loft([
    { y: 0.074, cz: hc + 0.05, w: 0.2, d: 0.07, e: 3 },
    { y: 0.083, cz: hc + 0.048, w: 0.17, d: 0.055, e: 3 },
  ], { sides: 12, reg: 2 }));

  // Housing: one tapering shell leaning back, flowing out of the pivot knuckle up into a motor head and collar
  const H = [
    { y: 0.07, cz: -0.058, w: 0.17, d: 0.12, e: 2.8 },
    { y: 0.16, cz: -0.064, w: 0.205, d: 0.132, e: 2.6 },
    { y: 0.3, cz: -0.074, w: 0.195, d: 0.126, e: 2.6 },
    { y: 0.45, cz: -0.088, w: 0.18, d: 0.12, e: 2.6 },
    { y: 0.55, cz: -0.098, w: 0.17, d: 0.11, e: 2.4 },
    { y: 0.605, cz: -0.102, w: 0.125, d: 0.085, e: 2.2 },
    { y: 0.635, cz: -0.104, w: 0.06, d: 0.05, e: 2 },
  ];
  parts.push(loft(H, { sides: 12, reg: 0, capBottom: false }));

  // Pivot knuckle: a short dark barrel across the base of the housing
  parts.push(xAxis([
    { y: -0.085, r: 0.034 }, { y: -0.075, r: 0.047 }, { y: 0.075, r: 0.047 }, { y: 0.085, r: 0.034 },
  ], 0, 0.088, -0.056, { sides: 12, reg: 2 }));

  // Handle stem and the D grip
  const stem = [new THREE.Vector3(0, 0.62, -0.103), new THREE.Vector3(0, 0.86, -0.115), new THREE.Vector3(0, 1.095, -0.125)];
  parts.push(tube(stem, 0.014, { sides: 8, reg: 3, curve: false }));
  // chrome-ish collar where the stem enters the housing
  parts.push(loft([
    { y: 0.6, cz: -0.103, w: 0.05, d: 0.05, e: 2 },
    { y: 0.62, cz: -0.103, w: 0.044, d: 0.044, e: 2 },
    { y: 0.665, cz: -0.106, w: 0.034, d: 0.034, e: 2 },
  ], { sides: 8, reg: 3, capBottom: false }));
  const hoop = [
    new THREE.Vector3(0, 0.9, -0.118),
    new THREE.Vector3(0, 0.935, -0.07),
    new THREE.Vector3(0, 0.99, -0.037),
    new THREE.Vector3(0, 1.05, -0.04),
    new THREE.Vector3(0, 1.09, -0.075),
    new THREE.Vector3(0, 1.095, -0.125),
  ];
  parts.push(tube(hoop, 0.018, { sides: 8, reg: 2, samples: 11 }));

  // Dust bag: a cloth sack riding on the housing's front, sagging, one lobe slumped
  const B = [
    { y: 0.19, cz: 0.012, w: 0.12, d: 0.07, e: 2.2 },
    { y: 0.25, cz: 0.034, w: 0.2, d: 0.12, e: 2.3 },
    { y: 0.4, cz: 0.044, w: 0.245, d: 0.15, e: 2.4 },
    { y: 0.56, cz: 0.04, w: 0.235, d: 0.152, e: 2.4 },
    { y: 0.68, cz: 0.03, w: 0.2, d: 0.13, e: 2.3 },
    { y: 0.74, cz: 0.012, w: 0.12, d: 0.085, e: 2.1 },
    { y: 0.77, cz: -0.004, w: 0.06, d: 0.05, e: 2 },
  ];
  parts.push(loft(B, { sides: 12, reg: 1 }));
  // dark plastic bag frame ring at the bag's mouth
  parts.push(loft([
    { y: 0.17, cz: 0.012, w: 0.13, d: 0.08, e: 2.4 },
    { y: 0.2, cz: 0.014, w: 0.15, d: 0.095, e: 2.4 },
    { y: 0.225, cz: 0.02, w: 0.17, d: 0.11, e: 2.4 },
  ], { sides: 12, reg: 2, capBottom: false, capTop: false }));
  // bag top clip
  parts.push(loft([
    { y: 0.755, cz: 0.004, w: 0.07, d: 0.06, e: 2 },
    { y: 0.8, cz: -0.008, w: 0.04, d: 0.04, e: 2 },
  ], { sides: 8, reg: 2 }));

  // Axle across the back and the single remaining rear wheel (right side, +X). The left wheel is gone: bare axle stub.
  const ay = 0.04, az = -0.11;
  parts.push(xAxis([{ y: -0.12, r: 0.008 }, { y: 0.125, r: 0.008 }], 0, ay, az, { sides: 8, reg: 3 }));
  // wheel: tyre with a stepped hub
  parts.push(xAxis([
    { y: 0.115, r: 0.02 },
    { y: 0.118, r: 0.038 },
    { y: 0.123, r: 0.04 },
    { y: 0.145, r: 0.04 },
    { y: 0.15, r: 0.036 },
    { y: 0.15, r: 0.018 },
    { y: 0.153, r: 0.012 },
  ], 0, ay, az, { sides: 12, reg: 2 }));
  // wheel bracket on the housing's lower side (both sides: the left one empty)
  parts.push(loft([
    { y: 0.012, cz: az + 0.005, w: 0.03, d: 0.034, e: 2.4 },
    { y: 0.075, cz: az + 0.02, w: 0.03, d: 0.034, e: 2.4 },
  ], { sides: 6, reg: 0 }).translate(0.113, 0, 0));
  parts.push(loft([
    { y: 0.012, cz: az + 0.005, w: 0.03, d: 0.034, e: 2.4 },
    { y: 0.075, cz: az + 0.02, w: 0.03, d: 0.034, e: 2.4 },
  ], { sides: 6, reg: 0 }).translate(-0.113, 0, 0));

  // cord: out of the housing's base, drooping, cut off short (about 150 mm)
  parts.push(tube([
    new THREE.Vector3(0.02, 0.2, -0.125),
    new THREE.Vector3(0.02, 0.19, -0.145),
    new THREE.Vector3(0.025, 0.15, -0.15),
    new THREE.Vector3(0.03, 0.1, -0.145),
  ], 0.0065, { sides: 6, reg: 2, samples: 7 }));

  // Release pedal at the pivot, and a switch plate on the housing's back
  parts.push(loft([
    { y: 0.118, cz: -0.085, w: 0.05, d: 0.04, e: 3 },
    { y: 0.14, cz: -0.095, w: 0.045, d: 0.035, e: 3 },
  ], { sides: 8, reg: 2 }));

  const geo = mergeGeometries(parts, false);
  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(), roughness: 0.82, metalness: 0.0, side: THREE.FrontSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
