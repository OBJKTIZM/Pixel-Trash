import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Weathered 5 kg dry-powder fire extinguisher, found junk. Metres, Y up, front +Z.
// One 1024 px atlas: body wrap + label, red head paint, black rubber, brass, gauge dial, steel.

const TEX = 1024;
const R = {
  body: { x0: 0, y0: 0, x1: 640, y1: 640 },
  red: { x0: 0, y0: 640, x1: 640, y1: 1024 },
  rubber: { x0: 640, y0: 0, x1: 1024, y1: 256 },
  brass: { x0: 640, y0: 256, x1: 1024, y1: 512 },
  gauge: { x0: 640, y0: 512, x1: 896, y1: 768 },
  steel: { x0: 640, y0: 768, x1: 1024, y1: 1024 },
};
const BODY_TOP = 0.436; // y of the top of the neck, maps to v = 1 in the body region

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function flame(ctx, cx, cy, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx + 0.1 * s, cy - s);
  ctx.bezierCurveTo(cx + 0.2 * s, cy - 0.5 * s, cx + 0.9 * s, cy - 0.2 * s, cx + 0.7 * s, cy + 0.4 * s);
  ctx.bezierCurveTo(cx + 0.6 * s, cy + 0.9 * s, cx + 0.2 * s, cy + s, cx, cy + s);
  ctx.bezierCurveTo(cx - 0.6 * s, cy + s, cx - 0.9 * s, cy + 0.5 * s, cx - 0.6 * s, cy);
  ctx.bezierCurveTo(cx - 0.5 * s, cy + 0.25 * s, cx - 0.3 * s, cy + 0.3 * s, cx - 0.25 * s, cy + 0.1 * s);
  ctx.bezierCurveTo(cx - 0.2 * s, cy - 0.4 * s, cx + 0.05 * s, cy - 0.5 * s, cx + 0.1 * s, cy - s);
  ctx.fill();
}

// weathered red paint over a rect, drawn inside a clip so blobs wrap cleanly
function paintRed(ctx, rect, rand, wrap) {
  const w = rect.x1 - rect.x0, h = rect.y1 - rect.y0;
  ctx.save();
  ctx.beginPath();
  ctx.rect(rect.x0, rect.y0, w, h);
  ctx.clip();
  ctx.translate(rect.x0, rect.y0);
  ctx.fillStyle = "#aa1d16";
  ctx.fillRect(0, 0, w, h);
  const blob = (x, y, r, col) => {
    const offs = wrap ? [-w, 0, w] : [0];
    for (const o of offs) {
      const g = ctx.createRadialGradient(x + o, y, 0, x + o, y, r);
      g.addColorStop(0, col);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x + o - r, y - r, r * 2, r * 2);
    }
  };
  for (let i = 0; i < 160; i++) {
    const light = rand() < 0.5;
    blob(rand() * w, rand() * h, 20 + rand() * 70, light ? "rgba(210,60,40,0.10)" : "rgba(60,5,5,0.12)");
  }
  // vertical streaks, dirt runs
  for (let i = 0; i < 50; i++) {
    const x = rand() * w, y = rand() * h, len = 30 + rand() * 160;
    ctx.fillStyle = `rgba(35,15,8,${0.06 + rand() * 0.12})`;
    ctx.fillRect(x, y, 1 + rand() * 4, len);
  }
  ctx.restore();
}

function speckle(ctx, rect, rand, n, cols) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(rect.x0, rect.y0, rect.x1 - rect.x0, rect.y1 - rect.y0);
  ctx.clip();
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = cols[(rand() * cols.length) | 0];
    const s = 1 + rand() * 2.5;
    ctx.fillRect(rect.x0 + rand() * (rect.x1 - rect.x0), rect.y0 + rand() * (rect.y1 - rect.y0), s, s);
  }
  ctx.restore();
}

function rustPatch(ctx, x, y, r, rand) {
  const halo = ctx.createRadialGradient(x, y, 0, x, y, r * 1.3);
  halo.addColorStop(0, "rgba(90,45,20,0.4)");
  halo.addColorStop(1, "rgba(90,45,20,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(x - r * 1.3, y - r * 1.3, r * 2.6, r * 2.6);
  const cols = ["rgba(100,46,18,0.7)", "rgba(135,68,26,0.65)", "rgba(72,32,14,0.75)", "rgba(150,88,38,0.5)"];
  for (let i = 0; i < 46; i++) {
    const a = rand() * Math.PI * 2, d = Math.pow(rand(), 1.3) * r;
    const cx = x + Math.cos(a) * d, cy = y + Math.sin(a) * d;
    const rr = 1.5 + rand() * r * 0.16;
    ctx.fillStyle = cols[(rand() * cols.length) | 0];
    ctx.beginPath();
    const n = 6 + ((rand() * 3) | 0);
    for (let k = 0; k < n; k++) {
      const ang = (k / n) * Math.PI * 2, rad = rr * (0.45 + rand() * 0.9);
      const px = cx + Math.cos(ang) * rad * 1.3, py = cy + Math.sin(ang) * rad;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }
}

function drawBody(ctx, rand) {
  const rect = R.body;
  paintRed(ctx, rect, rand, true);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, 640, 640);
  ctx.clip();

  // worn yellow band near the shoulder
  ctx.fillStyle = "#c9a21e";
  ctx.fillRect(0, 112, 640, 20);
  ctx.fillStyle = "rgba(40,20,5,0.35)";
  ctx.fillRect(0, 112, 640, 2);
  ctx.fillRect(0, 130, 640, 2);
  for (let i = 0; i < 60; i++) {
    ctx.fillStyle = `rgba(150,25,15,${0.4 + rand() * 0.5})`;
    ctx.fillRect(rand() * 640, 112 + rand() * 16, 2 + rand() * 10, 2 + rand() * 6);
  }

  // label panel, front centre
  const lx = 230, ly = 195, lw = 181, lh = 240;
  ctx.fillStyle = "#e2d9bd";
  ctx.fillRect(lx, ly, lw, lh);
  ctx.fillStyle = "#16120f";
  ctx.fillRect(lx, ly, lw, 54);
  flame(ctx, lx + 24, ly + 27, 17, "#e04a1c");
  ctx.fillStyle = "#f1e8d0";
  ctx.font = "bold 23px Arial, Helvetica, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("EMBERSTOP", lx + 46, ly + 35);
  ctx.fillStyle = "#16120f";
  ctx.textAlign = "center";
  ctx.font = "bold 20px Arial, Helvetica, sans-serif";
  ctx.fillText("DRY POWDER", lx + lw / 2, ly + 80);
  ctx.font = "bold 46px Arial, Helvetica, sans-serif";
  ctx.fillText("A B C", lx + lw / 2, ly + 128);
  // class squares
  const sq = [["A", "#2f8a3c"], ["B", "#c4281d"], ["C", "#2358a8"]];
  sq.forEach((s, i) => {
    const x = lx + 14 + i * 56;
    ctx.fillStyle = s[1];
    ctx.fillRect(x, ly + 140, 46, 36);
    ctx.fillStyle = "#f4efe0";
    ctx.font = "bold 24px Arial, Helvetica, sans-serif";
    ctx.fillText(s[0], x + 23, ly + 166);
  });
  // small print
  ctx.fillStyle = "rgba(30,25,20,0.8)";
  for (let i = 0; i < 4; i++) ctx.fillRect(lx + 12, ly + 188 + i * 11, lw - 24 - (i % 2) * 30 - rand() * 30, 4);
  ctx.font = "bold 18px Arial, Helvetica, sans-serif";
  ctx.fillStyle = "#16120f";
  ctx.fillText("5 kg", lx + lw / 2 - 8, ly + 214);
  ctx.fillStyle = "#c4281d";
  ctx.fillRect(lx + 10, ly + 224, 56, 5);

  // label wear: stains, torn lower right corner, scratches
  for (let i = 0; i < 14; i++) {
    const x = lx + rand() * lw, y = ly + rand() * lh;
    const g = ctx.createRadialGradient(x, y, 0, x, y, 22 + rand() * 22);
    g.addColorStop(0, "rgba(70,45,20,0.28)");
    g.addColorStop(1, "rgba(70,45,20,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - 50, y - 50, 100, 100);
  }
  ctx.fillStyle = "#8f1a14";
  ctx.beginPath();
  ctx.moveTo(lx + lw - 58, ly + lh);
  ctx.lineTo(lx + lw, ly + lh - 70);
  ctx.lineTo(lx + lw, ly + lh);
  ctx.fill();
  rustPatch(ctx, lx + lw - 12, ly + lh - 14, 22, rand);
  ctx.strokeStyle = "rgba(220,215,200,0.55)";
  ctx.lineWidth = 1;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    const x = lx + rand() * lw, y = ly + rand() * lh;
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 60, y + (rand() - 0.5) * 60);
    ctx.stroke();
  }

  // rust: heavy at the foot, around the dent, a few chips elsewhere
  const foot = ctx.createLinearGradient(0, 500, 0, 640);
  foot.addColorStop(0, "rgba(30,18,10,0)");
  foot.addColorStop(1, "rgba(30,18,10,0.65)");
  ctx.fillStyle = foot;
  ctx.fillRect(0, 500, 640, 140);
  for (let i = 0; i < 16; i++) rustPatch(ctx, rand() * 640, 560 + rand() * 80, 30 + rand() * 30, rand);
  rustPatch(ctx, 454, 346, 46, rand); // dent
  rustPatch(ctx, 120, 180, 14, rand);
  rustPatch(ctx, 560, 120, 12, rand);
  // chipped paint showing bare steel
  for (let i = 0; i < 40; i++) {
    const x = rand() * 640, y = 150 + rand() * 450;
    ctx.fillStyle = rand() < 0.5 ? "rgba(120,118,112,0.8)" : "rgba(90,50,25,0.8)";
    ctx.fillRect(x, y, 2 + rand() * 7, 2 + rand() * 4);
  }
  // scratches
  ctx.strokeStyle = "rgba(200,190,180,0.35)";
  for (let i = 0; i < 30; i++) {
    const x = rand() * 640, y = rand() * 640;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 90, y + (rand() - 0.5) * 30);
    ctx.stroke();
  }
  ctx.restore();
  speckle(ctx, rect, rand, 4000, ["rgba(20,10,5,0.25)", "rgba(230,200,170,0.12)"]);
}

function drawRubber(ctx, rand) {
  const r = R.rubber;
  ctx.fillStyle = "#1d1d1f";
  ctx.fillRect(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0);
  for (let i = 0; i < 20; i++) {
    const x = r.x0 + rand() * 384, y = r.y0 + rand() * 256;
    const g = ctx.createRadialGradient(x, y, 0, x, y, 50);
    g.addColorStop(0, "rgba(90,85,78,0.22)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - 50, y - 50, 100, 100);
  }
  speckle(ctx, r, rand, 1200, ["rgba(120,115,105,0.35)", "rgba(0,0,0,0.4)"]);
}

function drawBrass(ctx, rand) {
  const r = R.brass;
  ctx.fillStyle = "#8c7233";
  ctx.fillRect(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0);
  for (let i = 0; i < 30; i++) {
    const x = r.x0 + rand() * 384, y = r.y0 + rand() * 256;
    const g = ctx.createRadialGradient(x, y, 0, x, y, 30 + rand() * 30);
    g.addColorStop(0, rand() < 0.5 ? "rgba(70,100,80,0.45)" : "rgba(50,35,15,0.4)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - 70, y - 70, 140, 140);
  }
  speckle(ctx, r, rand, 1500, ["rgba(210,185,110,0.4)", "rgba(40,30,12,0.4)", "rgba(70,110,90,0.4)"]);
}

function drawSteel(ctx, rand) {
  const r = R.steel;
  ctx.fillStyle = "#808286";
  ctx.fillRect(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0);
  ctx.save();
  ctx.beginPath();
  ctx.rect(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0);
  ctx.clip();
  for (let i = 0; i < 12; i++) rustPatch(ctx, r.x0 + rand() * 384, r.y0 + rand() * 256, 22 + rand() * 20, rand);
  ctx.restore();
  speckle(ctx, r, rand, 1200, ["rgba(200,200,205,0.35)", "rgba(40,40,45,0.35)"]);
}

function drawGauge(ctx, rand) {
  const r = R.gauge;
  const cx = r.x0 + 128, cy = r.y0 + 128;
  ctx.fillStyle = "#222";
  ctx.fillRect(r.x0, r.y0, 256, 256);
  ctx.fillStyle = "#d8d4c2";
  ctx.beginPath();
  ctx.arc(cx, cy, 120, 0, Math.PI * 2);
  ctx.fill();
  // zones: low red, green, over-pressure red (sweep from 135 to 405 deg)
  const a0 = Math.PI * 0.75, span = Math.PI * 1.5;
  const arc = (f0, f1, col) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = 20;
    ctx.beginPath();
    ctx.arc(cx, cy, 92, a0 + span * f0, a0 + span * f1);
    ctx.stroke();
  };
  arc(0, 0.2, "#b3261a");
  arc(0.2, 0.85, "#2c8a3d");
  arc(0.85, 1, "#b3261a");
  ctx.strokeStyle = "#1a1a1a";
  ctx.lineWidth = 3;
  for (let i = 0; i <= 10; i++) {
    const a = a0 + (span * i) / 10;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 70, cy + Math.sin(a) * 70);
    ctx.lineTo(cx + Math.cos(a) * 80, cy + Math.sin(a) * 80);
    ctx.stroke();
  }
  ctx.fillStyle = "#1a1a1a";
  ctx.font = "bold 22px Arial, Helvetica, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("BAR", cx, cy + 56);
  // needle resting in the low red zone: lost its pressure
  const na = a0 + span * 0.04;
  ctx.strokeStyle = "#111";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(na) * 84, cy + Math.sin(na) * 84);
  ctx.stroke();
  ctx.fillStyle = "#111";
  ctx.beginPath();
  ctx.arc(cx, cy, 10, 0, Math.PI * 2);
  ctx.fill();
  // cracked glass and grime
  ctx.strokeStyle = "rgba(255,255,255,0.7)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx + 40, cy - 100);
  ctx.lineTo(cx + 10, cy - 30);
  ctx.lineTo(cx - 40, cy + 20);
  ctx.moveTo(cx + 10, cy - 30);
  ctx.lineTo(cx + 60, cy + 10);
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const x = cx + (rand() - 0.5) * 220, y = cy + (rand() - 0.5) * 220;
    const g = ctx.createRadialGradient(x, y, 0, x, y, 30);
    g.addColorStop(0, "rgba(60,50,35,0.3)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - 30, y - 30, 60, 60);
  }
}

function makeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = TEX;
  canvas.height = TEX;
  const ctx = canvas.getContext("2d");
  const rand = rng(1337);
  ctx.fillStyle = "#666";
  ctx.fillRect(0, 0, TEX, TEX);
  drawBody(ctx, rand);
  paintRed(ctx, R.red, rand, false);
  // chips on the head paint
  for (let i = 0; i < 60; i++) {
    ctx.fillStyle = rand() < 0.5 ? "rgba(120,118,112,0.85)" : "rgba(95,50,22,0.85)";
    ctx.fillRect(R.red.x0 + rand() * 640, R.red.y0 + rand() * 384, 2 + rand() * 8, 2 + rand() * 5);
  }
  speckle(ctx, R.red, rand, 2500, ["rgba(20,10,5,0.25)", "rgba(230,200,170,0.12)"]);
  drawRubber(ctx, rand);
  drawBrass(ctx, rand);
  drawGauge(ctx, rand);
  drawSteel(ctx, rand);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// map a geometry's 0..1 uvs into an atlas region
function remap(geo, r, pad = 4) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    const px = r.x0 + pad + u * (r.x1 - r.x0 - 2 * pad);
    const py = r.y0 + pad + (1 - v) * (r.y1 - r.y0 - 2 * pad);
    uv.setXY(i, px / TEX, 1 - py / TEX);
  }
  return geo;
}

function buildBody() {
  const prof = [
    [0.0, 0.018], [0.045, 0.014], [0.06, 0.0], [0.069, 0.012], [0.073, 0.04],
    [0.073, 0.11], [0.073, 0.17], [0.073, 0.23], [0.073, 0.29], [0.073, 0.34],
    [0.071, 0.375], [0.062, 0.398], [0.048, 0.414], [0.034, 0.424], [0.03, 0.428], [0.03, BODY_TOP],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const segs = 20;
  const geo = new THREE.LatheGeometry(prof, segs, -Math.PI, Math.PI * 2);
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  // a dent on the right side, low on the barrel (centre angle 76 deg from front toward +X)
  const dentPhi = (76 * Math.PI) / 180, dentY = 0.2, sigma = 0.032;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.05 && y > 0.1 && y < 0.3) {
      let d = Math.atan2(x, z) - dentPhi;
      d = Math.atan2(Math.sin(d), Math.cos(d)) * r;
      const k = 0.0075 * Math.exp(-(d * d + (y - dentY) * (y - dentY)) / (2 * sigma * sigma));
      pos.setXYZ(i, x * (1 - k / r), y, z * (1 - k / r));
    }
    uv.setY(i, Math.min(1, pos.getY(i) / BODY_TOP));
  }
  geo.computeVertexNormals();
  // join the seam normals
  const n = geo.attributes.normal, np = prof.length;
  for (let j = 0; j < np; j++) {
    const a = j, b = segs * np + j;
    const nx = n.getX(a) + n.getX(b), ny = n.getY(a) + n.getY(b), nz = n.getZ(a) + n.getZ(b);
    const l = Math.hypot(nx, ny, nz) || 1;
    n.setXYZ(a, nx / l, ny / l, nz / l);
    n.setXYZ(b, nx / l, ny / l, nz / l);
  }
  return remap(geo, R.body, 0);
}

export default function make() {
  const tex = makeTexture();
  const paintMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0.12 });
  const rubberMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0.0 });
  const metalMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: 0.55 });
  const buckets = { paint: [], rubber: [], metal: [] };

  const add = (bucket, geo, region, { pos = [0, 0, 0], rotX = 0, rotY = 0, rotZ = 0 } = {}) => {
    if (region) remap(geo, region);
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(...pos),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rotX, rotY, rotZ)),
      new THREE.Vector3(1, 1, 1)
    );
    geo.applyMatrix4(m);
    buckets[bucket].push(geo);
  };

  // cylinder body, dented and rusty
  buckets.paint.push(buildBody());

  // valve head: collar, cross body, hose coupling
  add("metal", new THREE.CylinderGeometry(0.032, 0.032, 0.04, 10), R.brass, { pos: [0, 0.445, 0] });
  add("metal", new THREE.CylinderGeometry(0.022, 0.022, 0.1, 10).rotateZ(Math.PI / 2), R.brass, { pos: [0, 0.465, 0] });
  add("metal", new THREE.CylinderGeometry(0.012, 0.012, 0.022, 8).rotateZ(Math.PI / 2), R.brass, { pos: [-0.058, 0.463, 0] });

  // carry handle and squeeze lever, red steel
  add("paint", new THREE.BoxGeometry(0.024, 0.011, 0.13), R.red, { pos: [0, 0.505, 0.025], rotX: 0.05 });
  add("paint", new THREE.BoxGeometry(0.024, 0.04, 0.02), R.red, { pos: [0, 0.488, -0.035] });
  add("paint", new THREE.BoxGeometry(0.024, 0.028, 0.011), R.red, { pos: [0, 0.495, 0.087], rotX: -0.2 });
  add("paint", new THREE.BoxGeometry(0.024, 0.01, 0.125), R.red, { pos: [0, 0.46, 0.04], rotX: 0.14 });
  add("paint", new THREE.BoxGeometry(0.024, 0.028, 0.014), R.red, { pos: [0, 0.472, -0.018] });

  // pressure gauge on the right, needle on the low red mark
  add("metal", new THREE.CylinderGeometry(0.024, 0.024, 0.014, 12, 1, true).rotateZ(Math.PI / 2), R.steel, { pos: [0.057, 0.465, 0] });
  add("paint", new THREE.CircleGeometry(0.0225, 12).rotateY(Math.PI / 2), R.gauge, { pos: [0.0645, 0.465, 0] });

  // safety pin and ring
  add("metal", new THREE.CylinderGeometry(0.0025, 0.0025, 0.075, 6).rotateZ(Math.PI / 2), R.steel, { pos: [0.02, 0.473, 0.055] });
  add("metal", new THREE.TorusGeometry(0.017, 0.0028, 5, 12).rotateY(Math.PI / 2), R.steel, { pos: [0.062, 0.456, 0.055] });

  // hose looped down the left side, nozzle horn clipped near the foot
  const curve = new THREE.CatmullRomCurve3(
    [
      [-0.05, 0.463, 0.0], [-0.08, 0.465, 0.004], [-0.104, 0.445, 0.01], [-0.1, 0.4, 0.014],
      [-0.09, 0.34, 0.016], [-0.088, 0.28, 0.016], [-0.087, 0.205, 0.016],
    ].map((p) => new THREE.Vector3(...p)),
    false, "centripetal"
  );
  add("rubber", new THREE.TubeGeometry(curve, 16, 0.0095, 6, false), R.rubber);
  add("rubber", new THREE.CylinderGeometry(0.009, 0.016, 0.075, 8), R.rubber, { pos: [-0.087, 0.1625, 0.016] });
  add("metal", new THREE.CylinderGeometry(0.0125, 0.0125, 0.016, 8), R.brass, { pos: [-0.087, 0.208, 0.016] });
  add("metal", new THREE.BoxGeometry(0.02, 0.018, 0.02), R.steel, { pos: [-0.082, 0.3, 0.016] });

  const group = new THREE.Group();
  group.name = "fire extinguisher";
  const mats = { paint: paintMat, rubber: rubberMat, metal: metalMat };
  for (const k of Object.keys(buckets)) {
    const merged = mergeGeometries(buckets[k], false);
    const mesh = new THREE.Mesh(merged, mats[k]);
    mesh.name = k;
    group.add(mesh);
  }
  return group;
}
