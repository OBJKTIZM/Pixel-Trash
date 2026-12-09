import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Junked 5 lb dry-chemical fire extinguisher. Real size in metres, about 0.45 m tall.
// One 1024 px atlas: top part wraps the body (label on the front), bottom part holds
// small swatches for the head, hose, metal and the gauge dial.

const S = 1024;
const WRAP_END = 632; // body wrap uses rows 0..632
const BODY_TOP = 0.384; // y where the body wrap ends (top of the neck)
const CELL_W = 256, CELL_H = 188, CELL_Y = 648, INS = 10;
const cellRect = (i) => ({ x: (i % 4) * CELL_W, y: CELL_Y + Math.floor(i / 4) * CELL_H });
// cells: 0 red paint, 1 rubber, 2 brass, 3 rust steel, 4 gauge dial, 5 zinc, 6 dark steel
const rowOfY = (y) => 4 + ((BODY_TOP - Math.min(Math.max(y, 0), BODY_TOP)) / BODY_TOP) * (WRAP_END - 8);

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeTexture() {
  const rand = rng(20261209);
  const R = (a = 0, b = 1) => a + (b - a) * rand();
  const cv = typeof document !== "undefined" ? document.createElement("canvas") : new OffscreenCanvas(S, S);
  cv.width = S; cv.height = S;
  const ctx = cv.getContext("2d");

  const blob = (x, y, r, color, alpha) => {
    ctx.globalAlpha = alpha; ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(x, y, r, r * R(0.5, 1), R(0, 3), 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
  };
  const wrapBlob = (x, y, r, color, alpha) => {
    blob(x, y, r, color, alpha);
    if (x < r) blob(x + S, y, r, color, alpha);
    if (x > S - r) blob(x - S, y, r, color, alpha);
  };
  const clipRect = (x, y, w, h) => { ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); };

  // ---------------- body wrap ----------------
  clipRect(0, 0, S, WRAP_END);
  const g = ctx.createLinearGradient(0, 0, 0, WRAP_END);
  g.addColorStop(0, "#ae3127"); g.addColorStop(0.55, "#9c2820"); g.addColorStop(1, "#6a291b");
  ctx.fillStyle = g; ctx.fillRect(0, 0, S, WRAP_END);
  for (let i = 0; i < 80; i++) {
    const light = rand() < 0.5;
    wrapBlob(R(0, S), R(0, WRAP_END), R(20, 90), light ? "#cc6552" : "#4a1410", R(0.06, 0.16));
  }
  for (let i = 0; i < 3500; i++) {
    ctx.globalAlpha = R(0.1, 0.35);
    ctx.fillStyle = rand() < 0.5 ? "#2b0e0a" : "#d98a76";
    const s = R(1, 3); ctx.fillRect(R(0, S), R(0, WRAP_END), s, s);
  }
  ctx.globalAlpha = 1;
  // rust blooms, thicker near the bottom
  for (let i = 0; i < 110; i++) {
    const y = WRAP_END * (1 - Math.pow(rand(), 2.2));
    wrapBlob(R(0, S), y, R(5, 26), rand() < 0.5 ? "#7a3b1a" : "#a35a22", R(0.35, 0.8));
  }
  // rust drips from the shoulder and the label edges
  for (let i = 0; i < 46; i++) {
    const x = R(0, S), y0 = R(110, 520), len = R(40, 170), w = R(2, 6);
    const dg = ctx.createLinearGradient(0, y0, 0, y0 + len);
    dg.addColorStop(0, "rgba(120,58,26,0.55)"); dg.addColorStop(1, "rgba(120,58,26,0)");
    ctx.fillStyle = dg; ctx.fillRect(x, y0, w, len);
  }
  // rusty foot ring
  const skirt = rowOfY(0.045);
  ctx.fillStyle = "#4a2a18"; ctx.fillRect(0, skirt, S, WRAP_END - skirt);
  for (let i = 0; i < 260; i++) wrapBlob(R(0, S), R(skirt, WRAP_END), R(3, 14), rand() < 0.5 ? "#7c3f1c" : "#241510", R(0.3, 0.7));
  // dust at the bottom
  const dust = ctx.createLinearGradient(0, WRAP_END - 190, 0, WRAP_END);
  dust.addColorStop(0, "rgba(110,95,72,0)"); dust.addColorStop(1, "rgba(110,95,72,0.5)");
  ctx.fillStyle = dust; ctx.fillRect(0, WRAP_END - 190, S, 190);
  // soot burn on the right side
  const sx = 790, sy = 330;
  const sg = ctx.createRadialGradient(sx, sy, 5, sx, sy, 120);
  sg.addColorStop(0, "rgba(10,8,8,0.8)"); sg.addColorStop(1, "rgba(10,8,8,0)");
  ctx.fillStyle = sg; ctx.fillRect(sx - 130, sy - 130, 260, 260);
  // side data plate
  ctx.fillStyle = "#b9b39c"; ctx.fillRect(170, 250, 96, 60);
  ctx.strokeStyle = "#333"; ctx.lineWidth = 3; ctx.strokeRect(170, 250, 96, 60);
  ctx.fillStyle = "#3b372c";
  for (let i = 0; i < 5; i++) ctx.fillRect(180, 260 + i * 10, R(40, 76), 4);
  blob(220, 280, 30, "#7a3b1a", 0.5);
  // faded white tube-line near the shoulder
  ctx.fillStyle = "rgba(20,12,10,0.35)"; ctx.fillRect(0, rowOfY(0.318), S, 5);

  // ---- front label (centre at x=512), design space 350 x 376 squeezed into 244 rows ----
  ctx.save();
  ctx.translate(337, 189); ctx.scale(1, 244 / 376);
  const W = 350, H = 376;
  ctx.fillStyle = "#d8cfae"; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#1d1b19"; ctx.fillRect(0, 0, W, 86);
  ctx.fillStyle = "#e8e0c8"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = "bold 44px Arial, Helvetica, sans-serif"; ctx.fillText("EMBERLOCK", W / 2, 32);
  ctx.font = "bold 16px Arial, Helvetica, sans-serif"; ctx.fillText("DRY CHEMICAL FIRE EXTINGUISHER", W / 2, 66);
  ctx.fillStyle = "#a3241b"; ctx.fillRect(0, 86, W, 10);
  // class symbols
  ctx.fillStyle = "#2c7a3a"; ctx.beginPath(); ctx.moveTo(70, 108); ctx.lineTo(36, 172); ctx.lineTo(104, 172); ctx.fill();
  ctx.fillStyle = "#b02a20"; ctx.fillRect(143, 112, 64, 64);
  ctx.fillStyle = "#2a4f9a"; ctx.beginPath(); ctx.arc(280, 144, 32, 0, 7); ctx.fill();
  ctx.fillStyle = "#f1ead4"; ctx.font = "bold 30px Arial, Helvetica, sans-serif";
  ctx.fillText("A", 70, 154); ctx.fillText("B", 175, 146); ctx.fillText("C", 280, 146);
  ctx.fillStyle = "#1d1b19"; ctx.font = "bold 34px Arial, Helvetica, sans-serif"; ctx.fillText("5 LB  2.3 KG", W / 2, 208);
  ctx.font = "bold 15px Arial, Helvetica, sans-serif"; ctx.fillText("MULTI-PURPOSE  A-B-C", W / 2, 236);
  // instruction boxes
  ctx.lineWidth = 2; ctx.strokeStyle = "#1d1b19";
  for (let i = 0; i < 4; i++) {
    const bx = 18 + i * 80;
    ctx.fillStyle = "#ece4c9"; ctx.fillRect(bx, 252, 72, 64); ctx.strokeRect(bx, 252, 72, 64);
    ctx.fillStyle = "#1d1b19"; ctx.beginPath(); ctx.arc(bx + 12, 264, 9, 0, 7); ctx.fill();
    ctx.fillStyle = "#ece4c9"; ctx.font = "bold 12px Arial"; ctx.fillText(String(i + 1), bx + 12, 265);
    ctx.strokeStyle = "#1d1b19"; ctx.lineWidth = 3; ctx.beginPath();
    if (i === 0) { ctx.arc(bx + 44, 290, 10, 0, 7); ctx.moveTo(bx + 34, 290); ctx.lineTo(bx + 14, 300); }
    if (i === 1) { ctx.moveTo(bx + 14, 270); ctx.lineTo(bx + 56, 304); ctx.moveTo(bx + 56, 304); ctx.lineTo(bx + 42, 304); ctx.moveTo(bx + 56, 304); ctx.lineTo(bx + 56, 290); }
    if (i === 2) { ctx.moveTo(bx + 14, 296); ctx.lineTo(bx + 58, 296); ctx.moveTo(bx + 14, 282); ctx.lineTo(bx + 58, 290); }
    if (i === 3) { ctx.arc(bx + 36, 276, 24, 0.5, 2.6); }
    ctx.stroke(); ctx.lineWidth = 2;
  }
  ctx.fillStyle = "#1d1b19"; ctx.font = "bold 11px Arial";
  ["PULL", "AIM", "SQUEEZE", "SWEEP"].forEach((t, i) => ctx.fillText(t, 54 + i * 80, 330));
  ctx.fillStyle = "#6b6450";
  for (let i = 0; i < 3; i++) ctx.fillRect(22, 344 + i * 9, R(150, 300), 4);
  ctx.strokeStyle = "#2a251c"; ctx.lineWidth = 5; ctx.strokeRect(2, 2, W - 4, H - 4);
  // label weathering: torn corners, stains, scratches
  ctx.fillStyle = "#7f2820";
  ctx.beginPath(); ctx.moveTo(0, 290); ctx.lineTo(70, H); ctx.lineTo(0, H); ctx.fill();
  ctx.beginPath(); ctx.moveTo(W - 70, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 55); ctx.lineTo(W - 30, 30); ctx.fill();
  ctx.strokeStyle = "#6b3a1c"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, 290); ctx.lineTo(70, H); ctx.stroke();
  for (let i = 0; i < 22; i++) blob(R(0, W), R(0, H), R(10, 50), rand() < 0.6 ? "#6b4a28" : "#2a1c10", R(0.08, 0.25));
  blob(60, 340, 50, "#7a3b1a", 0.5);
  ctx.strokeStyle = "rgba(250,240,220,0.5)"; ctx.lineWidth = 1.5;
  for (let i = 0; i < 12; i++) { const x = R(0, W), y = R(0, H); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + R(-60, 60), y + R(-40, 40)); ctx.stroke(); }
  ctx.fillStyle = "rgba(200,190,160,0.12)"; ctx.fillRect(0, 0, W, H);
  ctx.restore();
  // rust bleeding through below the label
  for (let i = 0; i < 14; i++) {
    const x = R(340, 690), y0 = R(380, 430), len = R(40, 140), w = R(2, 5);
    const dg = ctx.createLinearGradient(0, y0, 0, y0 + len);
    dg.addColorStop(0, "rgba(130,62,26,0.6)"); dg.addColorStop(1, "rgba(130,62,26,0)");
    ctx.fillStyle = dg; ctx.fillRect(x, y0, w, len);
  }
  // chipped paint down to bare steel
  for (let i = 0; i < 34; i++) {
    const x = rand() < 0.6 ? R(40, 330) : R(0, S), y = R(60, WRAP_END - 40), r = R(3, 13);
    wrapBlob(x, y, r + 2, "#5a2e18", 0.8);
    wrapBlob(x, y, r, rand() < 0.5 ? "#8d8b86" : "#6b6a66", 0.9);
  }
  // long scrape and scratches
  ctx.strokeStyle = "rgba(150,148,140,0.7)"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(700, 160); ctx.lineTo(760, 350); ctx.stroke();
  ctx.lineWidth = 1.5; ctx.strokeStyle = "rgba(220,200,180,0.35)";
  for (let i = 0; i < 40; i++) { const x = R(0, S), y = R(0, WRAP_END); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + R(-90, 90), y + R(-50, 50)); ctx.stroke(); }
  ctx.restore();

  // ---------------- swatch cells ----------------
  const cell = (i, base, fn) => {
    const { x, y } = cellRect(i);
    clipRect(x, y, CELL_W, CELL_H);
    ctx.fillStyle = base; ctx.fillRect(x, y, CELL_W, CELL_H);
    fn(x, y);
    ctx.restore();
  };
  const specks = (x, y, n, cols, rmax, a) => {
    for (let i = 0; i < n; i++) blob(x + R(0, CELL_W), y + R(0, CELL_H), R(2, rmax), cols[Math.floor(rand() * cols.length)], R(a * 0.5, a));
  };
  cell(0, "#972a21", (x, y) => {
    specks(x, y, 40, ["#c9604f", "#4a1410"], 30, 0.2);
    specks(x, y, 40, ["#8d8b86", "#7a3b1a"], 8, 0.8);
    specks(x, y, 100, ["#2b0e0a", "#d98a76"], 2, 0.4);
  });
  cell(1, "#1c1b1a", (x, y) => {
    specks(x, y, 120, ["#3a3836", "#0a0a0a", "#4a4036"], 4, 0.6);
    specks(x, y, 20, ["#6b6050"], 18, 0.2);
  });
  cell(2, "#8a7a40", (x, y) => {
    specks(x, y, 50, ["#6d7a5a", "#4a4630", "#b0a060"], 20, 0.35);
    specks(x, y, 40, ["#3b2c18", "#c9bc80"], 3, 0.6);
  });
  cell(3, "#5c3a28", (x, y) => {
    specks(x, y, 60, ["#a35a22", "#7a3b1a", "#33211a"], 18, 0.5);
    specks(x, y, 80, ["#d08a40"], 3, 0.5);
  });
  cell(4, "#222", (x, y) => {
    const cx = x + 128, cy = y + 94, Rr = 86;
    ctx.fillStyle = "#2b2a28"; ctx.beginPath(); ctx.arc(cx, cy, Rr, 0, 7); ctx.fill();
    ctx.fillStyle = "#d6d0b8"; ctx.beginPath(); ctx.arc(cx, cy, Rr - 8, 0, 7); ctx.fill();
    const rad = (d) => (d * Math.PI) / 180;
    ctx.lineWidth = 14; ctx.lineCap = "butt";
    const arc = (a0, a1, c) => { ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(cx, cy, 58, rad(a0), rad(a1)); ctx.stroke(); };
    arc(135, 172, "#b02a20"); arc(172, 368, "#2f7a3c"); arc(368, 405, "#b02a20");
    ctx.strokeStyle = "#1d1b19"; ctx.lineWidth = 2;
    for (let d = 135; d <= 405; d += 22.5) {
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(rad(d)) * 66, cy + Math.sin(rad(d)) * 66); ctx.lineTo(cx + Math.cos(rad(d)) * 74, cy + Math.sin(rad(d)) * 74); ctx.stroke();
    }
    ctx.fillStyle = "#1d1b19"; ctx.font = "bold 16px Arial"; ctx.textAlign = "center"; ctx.fillText("PSI", cx, cy + 36);
    ctx.fillStyle = "#b02a20"; ctx.fillText("EMPTY", cx - 30, cy + 62);
    // needle resting in the red: empty
    ctx.strokeStyle = "#151515"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(rad(152)) * 62, cy + Math.sin(rad(152)) * 62); ctx.stroke();
    ctx.fillStyle = "#151515"; ctx.beginPath(); ctx.arc(cx, cy, 7, 0, 7); ctx.fill();
    // dirt and a crack across the glass
    blob(cx + 20, cy - 30, 30, "#6b5a38", 0.3); blob(cx - 40, cy + 30, 24, "#3a2c18", 0.3);
    ctx.strokeStyle = "rgba(255,255,255,0.7)"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(cx + 10, cy - 70); ctx.lineTo(cx - 6, cy - 10); ctx.lineTo(cx + 30, cy + 40); ctx.moveTo(cx - 6, cy - 10); ctx.lineTo(cx - 50, cy + 10); ctx.stroke();
  });
  cell(5, "#8e8c7e", (x, y) => {
    specks(x, y, 50, ["#7a3b1a", "#a35a22", "#5a5a52"], 12, 0.5);
  });
  cell(6, "#3a3a38", (x, y) => {
    specks(x, y, 60, ["#222", "#6b6a66", "#5c3a28"], 14, 0.4);
  });

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

// ---------------- geometry helpers ----------------
function finish(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(k)) g.deleteAttribute(k);
  return g;
}

function place(geo, { pos = [0, 0, 0], rot = [0, 0, 0] } = {}) {
  geo.applyMatrix4(new THREE.Matrix4().compose(
    new THREE.Vector3(...pos),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),
    new THREE.Vector3(1, 1, 1)
  ));
  return geo;
}

// planar swatch mapping: each vertex projects along its dominant normal axis into a cell
function toCell(geo, cell) {
  const { x: cx, y: cy } = cellRect(cell);
  geo.computeBoundingBox();
  const b = geo.boundingBox, s = new THREE.Vector3(); b.getSize(s);
  const P = geo.attributes.position, N = geo.attributes.normal, UV = geo.attributes.uv;
  for (let i = 0; i < P.count; i++) {
    const nx = Math.abs(N.getX(i)), ny = Math.abs(N.getY(i)), nz = Math.abs(N.getZ(i));
    const x = P.getX(i) - b.min.x, y = P.getY(i) - b.min.y, z = P.getZ(i) - b.min.z;
    let t1, t2;
    if (ny >= nx && ny >= nz) { t1 = x / (s.x || 1); t2 = z / (s.z || 1); }
    else if (nx >= nz) { t1 = z / (s.z || 1); t2 = y / (s.y || 1); }
    else { t1 = x / (s.x || 1); t2 = y / (s.y || 1); }
    const px = cx + INS + t1 * (CELL_W - 2 * INS), py = cy + INS + t2 * (CELL_H - 2 * INS);
    UV.setXY(i, px / S, 1 - py / S);
  }
  return geo;
}

function bodyGeometry() {
  const prof = [
    [0.0, 0.018], [0.044, 0.018], [0.048, 0.0], [0.054, 0.0], [0.056, 0.016], [0.052, 0.026],
    [0.060, 0.040], [0.0635, 0.065], [0.065, 0.09], [0.065, 0.14], [0.065, 0.19], [0.065, 0.24],
    [0.065, 0.27], [0.0635, 0.30], [0.058, 0.33], [0.046, 0.352], [0.030, 0.364], [0.024, 0.372],
    [0.024, BODY_TOP],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const seg = 18;
  const geo = new THREE.LatheGeometry(prof, seg);
  geo.rotateY(Math.PI); // label (u = 0.5) faces +Z

  // dent on the right-front
  const P = geo.attributes.position;
  const az = 0.95, yc = 0.19, sigma = 0.028, depth = 0.009;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    const r = Math.hypot(x, z); if (r < 0.05) continue;
    let da = Math.atan2(x, z) - az; da = Math.atan2(Math.sin(da), Math.cos(da));
    const arc = da * r, dy = y - yc;
    const k = 1 - (depth * Math.exp(-(arc * arc + dy * dy) / (2 * sigma * sigma))) / r;
    P.setX(i, x * k); P.setZ(i, z * k);
  }
  geo.computeVertexNormals();
  // close the normal seam
  const N = geo.attributes.normal, np = prof.length;
  for (let j = 0; j < np; j++) {
    const a = j, b = seg * np + j;
    const nx = N.getX(a) + N.getX(b), ny = N.getY(a) + N.getY(b), nz = N.getZ(a) + N.getZ(b);
    const l = Math.hypot(nx, ny, nz) || 1;
    N.setXYZ(a, nx / l, ny / l, nz / l); N.setXYZ(b, nx / l, ny / l, nz / l);
  }
  // wrap UVs: u around, v from height
  const UV = geo.attributes.uv;
  for (let i = 0; i < P.count; i++) UV.setXY(i, UV.getX(i), 1 - rowOfY(P.getY(i)) / S);
  return finish(geo);
}

function extrude(points, depth) {
  const sh = new THREE.Shape();
  points.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
  sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false });
  g.translate(0, 0, -depth / 2);
  return g;
}

export default function make() {
  const tex = makeTexture();
  const paint = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, metalness: 0.12 });
  const metal = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.35 });
  const rubber = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, metalness: 0.0 });

  const paintParts = [bodyGeometry()];
  const metalParts = [];
  const rubberParts = [];

  // fixed carry handle and lever (red paint)
  paintParts.push(toCell(finish(extrude([
    [-0.034, 0.418], [-0.034, 0.440], [-0.012, 0.452], [0.060, 0.449], [0.098, 0.436],
    [0.104, 0.424], [0.092, 0.422], [0.058, 0.434], [-0.004, 0.437], [-0.004, 0.418],
  ], 0.028)), 0));
  {
    const lev = extrude([
      [-0.020, 0.400], [-0.020, 0.417], [0.030, 0.416], [0.088, 0.409],
      [0.094, 0.402], [0.084, 0.398], [0.030, 0.404], [0.0, 0.400],
    ], 0.024);
    lev.translate(0.01, -0.4, 0); lev.rotateZ(-0.09); lev.translate(-0.01, 0.4, 0);
    paintParts.push(toCell(finish(lev), 0));
  }

  // valve head (brass)
  const cyl = (rt, rb, h, seg, pos, rot) => finish(place(new THREE.CylinderGeometry(rt, rb, h, seg), { pos, rot }));
  metalParts.push(toCell(cyl(0.033, 0.033, 0.012, 10, [0, 0.382, 0]), 2));
  metalParts.push(toCell(cyl(0.030, 0.030, 0.040, 10, [0, 0.404, 0]), 2));
  metalParts.push(toCell(cyl(0.022, 0.022, 0.012, 8, [0, 0.430, 0]), 2));
  metalParts.push(toCell(cyl(0.013, 0.013, 0.065, 8, [-0.0525, 0.408, 0], [0, 0, Math.PI / 2]), 2));
  metalParts.push(toCell(cyl(0.0165, 0.0165, 0.012, 8, [-0.079, 0.408, 0], [0, 0, Math.PI / 2]), 5));

  // pressure gauge: steel body, dial face with the needle in the red
  metalParts.push(toCell(cyl(0.0215, 0.0215, 0.014, 12, [-0.004, 0.404, 0.036], [Math.PI / 2, 0, 0]), 6));
  {
    const face = new THREE.CircleGeometry(0.0185, 12);
    face.translate(-0.004, 0.404, 0.0437);
    const f = finish(face);
    const { x: cx, y: cy } = cellRect(4);
    const UV = f.attributes.uv;
    for (let i = 0; i < UV.count; i++) {
      const px = cx + 128 + (UV.getX(i) - 0.5) * 2 * 84, py = cy + 94 - (UV.getY(i) - 0.5) * 2 * 84;
      UV.setXY(i, px / S, 1 - py / S);
    }
    metalParts.push(f);
  }

  // safety pin and its ring (zinc)
  metalParts.push(toCell(cyl(0.0035, 0.0035, 0.058, 6, [0.036, 0.4265, 0.004], [Math.PI / 2, 0, 0]), 5));
  metalParts.push(toCell(finish(place(new THREE.TorusGeometry(0.013, 0.0026, 4, 10), { pos: [0.040, 0.414, 0.036], rot: [0.15, 0.6, 0.1] })), 5));

  // hose (rubber) hugging the left side, ending in a flared horn
  const R1 = (y, ang, r) => new THREE.Vector3(-r * Math.cos(ang), y, r * Math.sin(ang));
  const pts = [
    new THREE.Vector3(-0.082, 0.408, 0.0),
    new THREE.Vector3(-0.104, 0.400, 0.004),
    new THREE.Vector3(-0.098, 0.362, 0.012),
    R1(0.31, 0.25, 0.082),
    R1(0.25, 0.42, 0.080),
    R1(0.19, 0.72, 0.082),
    R1(0.13, 1.00, 0.084),
  ];
  const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  rubberParts.push(toCell(finish(new THREE.TubeGeometry(curve, 16, 0.0095, 5, false)), 1));
  {
    const end = curve.getPoint(1);
    const dir = curve.getTangent(1).normalize();
    const len = 0.07;
    const horn = new THREE.CylinderGeometry(0.0105, 0.018, len, 8);
    horn.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir));
    horn.translate(end.x + dir.x * len / 2, end.y + dir.y * len / 2, end.z + dir.z * len / 2);
    rubberParts.push(toCell(finish(horn), 1));
  }

  const group = new THREE.Group();
  group.name = "fire extinguisher";
  for (const [parts, mat, name] of [[paintParts, paint, "paint"], [metalParts, metal, "metal"], [rubberParts, rubber, "hose"]]) {
    const mesh = new THREE.Mesh(mergeGeometries(parts, false), mat);
    mesh.name = name; mesh.castShadow = true; mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
