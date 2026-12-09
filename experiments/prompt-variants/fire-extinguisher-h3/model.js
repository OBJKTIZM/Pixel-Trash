import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Weathered 2.5 kg dry-chemical fire extinguisher, about 0.5 m tall.
// +Z is the front (label side), the handle points to -X, the hose hangs on +X.

const TEX = 1024;
const H_BODY = 0.426; // body profile height (metres)

// ---------- helpers ----------
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// body texture row (pixel) for a height in metres; body wrap lives in the top half
function pxY(y) {
  return 512 * (0.99 - 0.98 * (y / H_BODY));
}

// Regions of the atlas (pixels): [x0, y0, x1, y1]
const RED = [0, 520, 256, 776];
const METAL = [256, 520, 512, 776];
const BLACK = [512, 520, 768, 776];
const GAUGE = [768, 520, 1024, 776];
const BRASS = [0, 784, 256, 1024];

function mapUV(geo, rect) {
  const uv = geo.attributes.uv;
  let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
  for (let i = 0; i < uv.count; i++) {
    u0 = Math.min(u0, uv.getX(i)); u1 = Math.max(u1, uv.getX(i));
    v0 = Math.min(v0, uv.getY(i)); v1 = Math.max(v1, uv.getY(i));
  }
  const ins = 10;
  const [x0, y0, x1, y1] = rect;
  for (let i = 0; i < uv.count; i++) {
    const u = (uv.getX(i) - u0) / (u1 - u0 || 1);
    const v = (uv.getY(i) - v0) / (v1 - v0 || 1);
    const px = x0 + ins + u * (x1 - x0 - 2 * ins);
    const py = y0 + ins + (1 - v) * (y1 - y0 - 2 * ins);
    uv.setXY(i, px / TEX, 1 - py / TEX);
  }
  return geo;
}

// ---------- texture ----------
function makeCanvas() {
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = c.height = TEX;
    return c;
  }
  return new OffscreenCanvas(TEX, TEX);
}

function rustBlotch(ctx, R, x, y, r, a = 0.55) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(122,56,22,${a})`);
  g.addColorStop(0.6, `rgba(150,78,30,${a * 0.6})`);
  g.addColorStop(1, "rgba(150,78,30,0)");
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  for (let i = 0; i < r * 1.4; i++) {
    const a2 = R() * Math.PI * 2, d = Math.sqrt(R()) * r;
    ctx.fillStyle = R() < 0.5 ? "rgba(96,42,16,0.7)" : "rgba(176,98,40,0.6)";
    ctx.fillRect(x + Math.cos(a2) * d, y + Math.sin(a2) * d, 1 + R() * 2.5, 1 + R() * 2.5);
  }
}

function speckle(ctx, R, rect, cols, n, size) {
  const [x0, y0, x1, y1] = rect;
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = cols[(R() * cols.length) | 0];
    ctx.fillRect(x0 + R() * (x1 - x0), y0 + R() * (y1 - y0), 1 + R() * size, 1 + R() * size);
  }
}

function makeTexture() {
  const c = makeCanvas();
  const ctx = c.getContext("2d");
  const R = rng(1187);

  // --- body wrap (top half): front is the middle, back is the two edges ---
  let g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, "#7e1b17");
  g.addColorStop(0.35, "#a5261e");
  g.addColorStop(1, "#8a211b");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, TEX, 512);

  // fine paint grain and vertical streaks
  speckle(ctx, R, [0, 0, TEX, 512], ["#b3382c", "#8c2019", "#6f1914", "#9f2b22"], 9000, 2.2);
  for (let i = 0; i < 140; i++) {
    const x = R() * TEX, y = R() * 400;
    ctx.fillStyle = `rgba(${R() < 0.5 ? "20,10,8" : "190,90,70"},${0.04 + R() * 0.06})`;
    ctx.fillRect(x, y, 1 + R() * 2, 40 + R() * 160);
  }

  // dark band under the shoulder with a pale rule
  ctx.fillStyle = "#231a17";
  ctx.fillRect(0, pxY(0.352), TEX, pxY(0.336) - pxY(0.352));
  ctx.fillStyle = "#cbbf9a";
  ctx.fillRect(0, pxY(0.352) - 4, TEX, 3);

  // foot ring and base: dull bare steel under flaking black paint
  const ringTop = pxY(0.024);
  ctx.fillStyle = "#2c2a29";
  ctx.fillRect(0, ringTop, TEX, 512 - ringTop);
  speckle(ctx, R, [0, ringTop, TEX, 512], ["#4a4642", "#1c1b1a", "#6c4a2c"], 900, 3);
  ctx.fillStyle = "#4b4540";
  ctx.fillRect(0, ringTop - 1, TEX, 2);

  // ---- label (front, centred on x = 512) ----
  const lx = 336, ly = 148, lw = 352, lh = 228;
  ctx.fillStyle = "#d3c9a6";
  ctx.fillRect(lx, ly, lw, lh);
  ctx.strokeStyle = "#2a0f0b";
  ctx.lineWidth = 5;
  ctx.strokeRect(lx + 2, ly + 2, lw - 4, lh - 4);

  // title strip
  ctx.fillStyle = "#17110f";
  ctx.fillRect(lx + 5, ly + 5, lw - 10, 44);
  ctx.fillStyle = "#e9e1c6";
  ctx.font = "bold 30px Arial, Helvetica, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("DRY CHEMICAL", lx + lw / 2, ly + 28);

  // flame pictogram
  ctx.fillStyle = "#a8261c";
  ctx.fillRect(lx + 14, ly + 58, 76, 76);
  ctx.fillStyle = "#f0e6c8";
  ctx.beginPath();
  ctx.moveTo(lx + 52, ly + 66);
  ctx.bezierCurveTo(lx + 80, ly + 92, lx + 82, ly + 110, lx + 70, ly + 124);
  ctx.bezierCurveTo(lx + 64, ly + 130, lx + 40, ly + 130, lx + 34, ly + 118);
  ctx.bezierCurveTo(lx + 28, ly + 104, lx + 42, ly + 96, lx + 44, ly + 84);
  ctx.bezierCurveTo(lx + 48, ly + 90, lx + 50, ly + 92, lx + 52, ly + 66);
  ctx.fill();

  // class icons A B C
  const icons = [["A", "#2f6b34", 0], ["B", "#9c2118", 1], ["C", "#1f4a86", 2]];
  for (const [ch, col, k] of icons) {
    const ix = lx + 112 + k * 76, iy = ly + 62;
    ctx.fillStyle = col;
    if (k === 0) { ctx.beginPath(); ctx.moveTo(ix + 30, iy); ctx.lineTo(ix + 62, iy + 62); ctx.lineTo(ix - 2, iy + 62); ctx.fill(); }
    else if (k === 1) ctx.fillRect(ix, iy, 60, 62);
    else { ctx.beginPath(); ctx.arc(ix + 30, iy + 31, 31, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = "#efe7cb";
    ctx.font = "bold 30px Arial, Helvetica, sans-serif";
    ctx.fillText(ch, ix + 30, iy + (k === 0 ? 46 : 33));
  }

  // four-step instructions
  const steps = ["PULL", "AIM", "SQUEEZE", "SWEEP"];
  for (let i = 0; i < 4; i++) {
    const sx = lx + 14 + i * 83, sy = ly + 146;
    ctx.fillStyle = "#2a1a14";
    ctx.fillRect(sx, sy, 74, 44);
    ctx.fillStyle = "#e4d9b4";
    ctx.font = "bold 26px Arial, Helvetica, sans-serif";
    ctx.fillText(String(i + 1), sx + 14, sy + 23);
    ctx.fillStyle = "#e4d9b4";
    if (i === 0) { ctx.beginPath(); ctx.arc(sx + 50, sy + 22, 11, 0, Math.PI * 2); ctx.lineWidth = 4; ctx.strokeStyle = "#e4d9b4"; ctx.stroke(); }
    if (i === 1) { ctx.fillRect(sx + 34, sy + 20, 30, 5); ctx.fillRect(sx + 56, sy + 12, 5, 20); }
    if (i === 2) { ctx.fillRect(sx + 36, sy + 12, 26, 6); ctx.fillRect(sx + 36, sy + 26, 26, 6); }
    if (i === 3) { ctx.fillRect(sx + 34, sy + 14, 28, 4); ctx.fillRect(sx + 40, sy + 22, 22, 4); ctx.fillRect(sx + 34, sy + 30, 28, 4); }
    ctx.fillStyle = "#2a1a14";
    ctx.font = "bold 15px Arial, Helvetica, sans-serif";
    ctx.fillText(steps[i], sx + 37, sy + 58);
  }

  // bottom line
  ctx.fillStyle = "#2a1a14";
  ctx.font = "bold 18px Arial, Helvetica, sans-serif";
  ctx.fillText("2.5 KG   ·   ABC   ·   RECHARGE AFTER USE", lx + lw / 2, ly + lh - 14);

  // inspection tag on the back (wraps over the seam)
  ctx.fillStyle = "#cfc4a2";
  ctx.fillRect(TEX - 54, 190, 54, 120);
  ctx.fillRect(0, 190, 54, 120);
  ctx.fillStyle = "#2b2018";
  for (let r = 0; r < 6; r++) for (let q = 0; q < 4; q++) ctx.fillRect(TEX - 48 + q * 26 + (q > 1 ? 0 : 0) - 0, 198 + r * 18, 18, 3);
  for (let r = 0; r < 6; r++) ctx.fillRect(4, 198 + r * 18, 40, 3);

  // ---- ageing on the body ----
  // flaked paint: bare steel showing, heavier low down and at the shoulder
  for (let i = 0; i < 60; i++) {
    const x = R() * TEX, y = R() < 0.6 ? 380 + R() * 120 : R() * 480;
    const w = 2 + R() * 10 * R(), h = 2 + R() * 9 * R();
    ctx.fillStyle = R() < 0.5 ? "#6a5a4c" : R() < 0.5 ? "#4e3a2c" : "#7a4a2a";
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, R() * 3, 0, Math.PI * 2);
    ctx.fill();
    if (R() < 0.45) rustBlotch(ctx, R, x, y, 8 + R() * 14, 0.6);
  }
  // rust creeping from the foot and a long drip stain
  for (let i = 0; i < 14; i++) rustBlotch(ctx, R, R() * TEX, ringTop - 6 + R() * 18, 16 + R() * 24, 0.7);
  for (let i = 0; i < 9; i++) {
    const x = R() * TEX, y0 = 230 + R() * 190;
    const g2 = ctx.createLinearGradient(0, y0, 0, y0 + 120);
    g2.addColorStop(0, "rgba(108,52,20,0.5)");
    g2.addColorStop(1, "rgba(108,52,20,0)");
    ctx.fillStyle = g2;
    ctx.fillRect(x, y0, 3 + R() * 6, 120);
  }
  // grime, darker toward the ground
  g = ctx.createLinearGradient(0, 120, 0, 512);
  g.addColorStop(0, "rgba(40,28,18,0)");
  g.addColorStop(1, "rgba(30,22,14,0.55)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 120, TEX, 392);
  // soot smear on one side
  g = ctx.createRadialGradient(780, 190, 0, 780, 190, 150);
  g.addColorStop(0, "rgba(14,12,10,0.55)");
  g.addColorStop(1, "rgba(14,12,10,0)");
  ctx.fillStyle = g;
  ctx.fillRect(600, 40, 360, 300);

  // label ageing: torn corner, scratches, stains
  ctx.fillStyle = "#8f211b";
  ctx.beginPath();
  ctx.moveTo(lx + lw + 2, ly - 2);
  ctx.lineTo(lx + lw - 70, ly - 2);
  ctx.lineTo(lx + lw - 56, ly + 14);
  ctx.lineTo(lx + lw - 38, ly + 10);
  ctx.lineTo(lx + lw - 30, ly + 34);
  ctx.lineTo(lx + lw - 10, ly + 38);
  ctx.lineTo(lx + lw + 2, ly + 60);
  ctx.fill();
  ctx.fillStyle = "rgba(60,40,22,0.35)";
  ctx.fillRect(lx, ly + 130, lw, lh - 130);
  rustBlotch(ctx, R, lx + 60, ly + lh - 20, 46, 0.55);
  rustBlotch(ctx, R, lx + lw - 90, ly + lh - 6, 38, 0.5);
  for (let i = 0; i < 26; i++) {
    ctx.strokeStyle = R() < 0.6 ? "rgba(214,200,170,0.45)" : "rgba(20,12,8,0.4)";
    ctx.lineWidth = 1 + R();
    const x = 250 + R() * 520, y = 120 + R() * 330;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (R() - 0.5) * 90, y + (R() - 0.5) * 30);
    ctx.stroke();
  }

  // --- flat paint for handle (red) ---
  const flat = (rect, base, cols, n, size) => {
    ctx.fillStyle = base;
    ctx.fillRect(rect[0], rect[1], rect[2] - rect[0], rect[3] - rect[1]);
    speckle(ctx, R, rect, cols, n, size);
  };
  flat(RED, "#971f19", ["#b8362b", "#7a1813", "#4a3a32"], 3500, 2.4);
  for (let i = 0; i < 16; i++) rustBlotch(ctx, R, RED[0] + R() * 256, RED[1] + R() * 256, 10 + R() * 14, 0.6);

  // zinc / dull steel head
  flat(METAL, "#6f6e68", ["#8a887e", "#55544e", "#4b3b2e", "#9c9a90"], 4500, 2.2);
  for (let i = 0; i < 22; i++) rustBlotch(ctx, R, METAL[0] + R() * 256, METAL[1] + R() * 256, 10 + R() * 18, 0.65);

  // black rubber / plastic
  flat(BLACK, "#1d1b1a", ["#2d2a28", "#121110", "#3a3633", "#4d4a46"], 3500, 2);
  ctx.strokeStyle = "rgba(90,86,80,0.6)";
  ctx.lineWidth = 1;
  for (let i = 0; i < 40; i++) {
    const x = BLACK[0] + 10 + R() * 236, y = BLACK[1] + 10 + R() * 236;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (R() - 0.5) * 30, y + (R() - 0.5) * 6); ctx.stroke();
  }

  // pressure gauge face (circle inscribed in the region)
  ctx.fillStyle = "#4a4640";
  ctx.fillRect(GAUGE[0], GAUGE[1], 256, 256);
  const gcx = GAUGE[0] + 128, gcy = GAUGE[1] + 128;
  ctx.fillStyle = "#cfc8b4";
  ctx.beginPath(); ctx.arc(gcx, gcy, 112, 0, Math.PI * 2); ctx.fill();
  const arc = (a0, a1, col) => {
    ctx.strokeStyle = col; ctx.lineWidth = 24;
    ctx.beginPath(); ctx.arc(gcx, gcy, 80, a0, a1); ctx.stroke();
  };
  arc(Math.PI * 0.75, Math.PI * 1.0, "#a82a1e");
  arc(Math.PI * 1.0, Math.PI * 1.75, "#3d7a3c");
  arc(Math.PI * 1.75, Math.PI * 2.25, "#a82a1e");
  ctx.strokeStyle = "#16110e"; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(gcx, gcy); ctx.lineTo(gcx - 26, gcy - 70); ctx.stroke();
  ctx.fillStyle = "#16110e"; ctx.beginPath(); ctx.arc(gcx, gcy, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(60,48,30,0.35)"; ctx.beginPath(); ctx.arc(gcx + 30, gcy + 40, 60, 0, Math.PI * 2); ctx.fill();

  // brass for pin and ring
  flat(BRASS, "#a98a3c", ["#c9a94e", "#80652a", "#6a5a3a"], 3000, 2);
  for (let i = 0; i < 10; i++) rustBlotch(ctx, R, BRASS[0] + R() * 256, BRASS[1] + R() * 240, 10 + R() * 14, 0.4);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---------- body (revolved profile with one dent) ----------
function makeBody() {
  // [radius, height, hard-edge?]
  const P = [
    [0.0, 0.010],
    [0.059, 0.0],
    [0.066, 0.0, true],
    [0.067, 0.022, true],
    [0.0745, 0.045],
    [0.075, 0.075],
    [0.075, 0.2],
    [0.075, 0.335],
    [0.0735, 0.364],
    [0.062, 0.389],
    [0.040, 0.404],
    [0.0325, 0.410, true],
    [0.0325, 0.426],
  ];
  const SEG = 16;

  const segN = [];
  for (let i = 0; i < P.length - 1; i++) {
    const dr = P[i + 1][0] - P[i][0], dy = P[i + 1][1] - P[i][1];
    segN.push(0);
  }
  // build entries (hard-edge points are duplicated, with no link between the pair)
  const entries = [];
  for (let i = 0; i < P.length; i++) {
    const [r, y, hard] = P[i];
    entries.push({ r, y, link: true, i });
    if (hard) {
      entries[entries.length - 1].link = false;
      entries.push({ r, y, link: true, i });
    }
  }
  const W = SEG + 1;
  const pos = [], uv = [];
  const dentPhi = 1.15, dentY = 0.2;
  for (const e of entries) {
    for (let j = 0; j < W; j++) {
      const u = j / SEG;
      const phi = (u - 0.5) * Math.PI * 2;
      let r = e.r;
      if (Math.abs(e.y - dentY) < 1e-6) {
        let d = Math.atan2(Math.sin(phi - dentPhi), Math.cos(phi - dentPhi));
        r -= 0.0105 * Math.exp(-(d * d) / 0.11);
      }
      pos.push(r * Math.sin(phi), e.y, r * Math.cos(phi));
      const v = 0.5 + 0.5 * (0.01 + 0.98 * (e.y / H_BODY));
      uv.push(u, v);
    }
  }
  const idx = [];
  for (let k = 0; k < entries.length - 1; k++) {
    if (!entries[k].link) continue;
    for (let j = 0; j < SEG; j++) {
      const a = k * W + j, b = a + 1, c = (k + 1) * W + j, d = c + 1;
      if (entries[k].r > 0) idx.push(a, b, c);
      if (entries[k + 1].r > 0) idx.push(b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  // join the normals across the seam at the back
  const n = geo.attributes.normal;
  for (let k = 0; k < entries.length; k++) {
    const a = k * W, b = k * W + SEG;
    const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b);
    const l = Math.hypot(x, y, z) || 1;
    n.setXYZ(a, x / l, y / l, z / l);
    n.setXYZ(b, x / l, y / l, z / l);
    if (entries[k].r === 0) { n.setXYZ(a, 0, -1, 0); n.setXYZ(b, 0, -1, 0); for (let j = 1; j < SEG; j++) n.setXYZ(a + j, 0, -1, 0); }
  }
  return geo;
}

// ---------- the model ----------
export default function make() {
  const parts = [];
  const add = (geo) => parts.push(geo.index ? geo.toNonIndexed() : geo);

  add(makeBody());

  // valve head: tapered block, locking collar, hose outlet
  add(mapUV(new THREE.CylinderGeometry(0.030, 0.036, 0.072, 10, 1).translate(0, 0.462, 0), METAL));
  add(mapUV(new THREE.CylinderGeometry(0.043, 0.043, 0.014, 10, 1).translate(0, 0.431, 0), METAL));
  add(mapUV(new THREE.CylinderGeometry(0.0135, 0.0135, 0.062, 8, 1).rotateZ(-Math.PI / 2).translate(0.058, 0.452, 0), METAL));

  // handle (fixed) and lever (drooping a little, spring gone)
  const handle = new THREE.Shape();
  [[-0.018, 0.502], [-0.08, 0.504], [-0.125, 0.496], [-0.148, 0.480], [-0.151, 0.462],
   [-0.137, 0.460], [-0.128, 0.472], [-0.09, 0.481], [-0.018, 0.481]]
    .forEach(([x, y], i) => (i ? handle.lineTo(x, y) : handle.moveTo(x, y)));
  add(mapUV(new THREE.ExtrudeGeometry(handle, { depth: 0.03, bevelEnabled: false }).translate(0, 0, -0.015), RED));

  const lever = new THREE.Shape();
  [[-0.020, 0.467], [-0.07, 0.457], [-0.115, 0.439], [-0.131, 0.427], [-0.127, 0.419],
   [-0.108, 0.425], [-0.07, 0.439], [-0.020, 0.447]]
    .forEach(([x, y], i) => (i ? lever.lineTo(x, y) : lever.moveTo(x, y)));
  const leverGeo = new THREE.ExtrudeGeometry(lever, { depth: 0.026, bevelEnabled: false }).translate(0, 0, -0.013);
  leverGeo.translate(0.02, -0.457, 0).rotateZ(0.09).translate(-0.02, 0.457, 0);
  add(mapUV(leverGeo, BLACK));

  // gauge on the front of the head
  add(mapUV(new THREE.CylinderGeometry(0.0225, 0.0225, 0.026, 12, 1, true).rotateX(Math.PI / 2).translate(0, 0.45, 0.04), METAL));
  add(mapUV(new THREE.CircleGeometry(0.0205, 12).translate(0, 0.45, 0.0532), GAUGE));

  // safety pin and pull ring
  add(mapUV(new THREE.CylinderGeometry(0.0035, 0.0035, 0.075, 5, 1).rotateX(Math.PI / 2).translate(-0.056, 0.4705, 0.0), BRASS));
  add(mapUV(new THREE.TorusGeometry(0.016, 0.0028, 4, 10).rotateX(-0.35).translate(-0.056, 0.455, 0.04), BRASS));

  // hose looping down the right side, nozzle hanging loose
  const hosePts = [
    [0.088, 0.452, 0.0], [0.112, 0.446, 0.0], [0.122, 0.415, 0.004], [0.122, 0.35, 0.012],
    [0.118, 0.28, 0.03], [0.108, 0.22, 0.062], [0.098, 0.185, 0.095],
  ].map((p) => new THREE.Vector3(...p));
  const curve = new THREE.CatmullRomCurve3(hosePts);
  add(mapUV(new THREE.TubeGeometry(curve, 14, 0.0105, 5, false), BLACK));

  const dir = curve.getTangentAt(1).normalize();
  const tip = hosePts[hosePts.length - 1].clone();
  const nz = new THREE.CylinderGeometry(0.017, 0.0115, 0.07, 6, 1);
  nz.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir));
  nz.translate(...tip.clone().addScaledVector(dir, 0.034).toArray());
  add(mapUV(nz, BLACK));

  const merged = mergeGeometries(parts, false);
  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.72, metalness: 0.22 });
  const mesh = new THREE.Mesh(merged, mat);
  mesh.name = "fire-extinguisher";
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  const group = new THREE.Group();
  group.name = "fire extinguisher";
  group.add(mesh);
  return group;
}
