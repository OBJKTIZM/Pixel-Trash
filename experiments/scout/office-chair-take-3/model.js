import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Office chair, junked: swivelled seat, back leaning, one arm snapped, one leg bent with no caster.
// Metres. Y up, +Z front, origin on the ground under the gas lift.

const ATLAS = 1024;
// cells in the atlas (pixels: x, y, w, h)
const CELL = {
  seat: [0, 0, 512, 512],
  back: [512, 0, 512, 512],
  plastic: [0, 512, 256, 256],
  metal: [256, 512, 256, 256],
  rubber: [512, 512, 256, 256],
  foam: [768, 512, 256, 256],
  pad: [0, 768, 256, 256],
};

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

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = ATLAS;
  const g = c.getContext("2d");
  const R = rng(7);
  g.fillStyle = "#222";
  g.fillRect(0, 0, ATLAS, ATLAS);

  const noise = (x, y, w, h, n, size, light, dark, a) => {
    for (let i = 0; i < n; i++) {
      const v = R();
      g.fillStyle = v > 0.5 ? light : dark;
      g.globalAlpha = a * Math.abs(v - 0.5) * 2 + 0.02;
      g.fillRect(x + R() * w, y + R() * h, size * (0.5 + R()), size * (0.5 + R()));
    }
    g.globalAlpha = 1;
  };
  const blot = (cx, cy, r, color, a) => {
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, r);
    gr.addColorStop(0, color);
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.globalAlpha = a;
    g.fillStyle = gr;
    g.fillRect(cx - r, cy - r, r * 2, r * 2);
    g.globalAlpha = 1;
  };
  const clip = (cell, fn) => {
    g.save();
    g.beginPath();
    g.rect(cell[0], cell[1], cell[2], cell[3]);
    g.clip();
    fn(cell[0], cell[1], cell[2], cell[3]);
    g.restore();
  };
  const weave = (x, y, w, h, step) => {
    g.globalAlpha = 0.1;
    g.fillStyle = "#000";
    for (let i = 0; i < w; i += step) g.fillRect(x + i, y, 1, h);
    for (let j = 0; j < h; j += step) g.fillRect(x, y + j, w, 1);
    g.globalAlpha = 1;
  };
  const tear = (cx, cy, rw, rh, seed) => {
    const r2 = rng(seed);
    const pts = [];
    const n = 14;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const k = 0.55 + r2() * 0.6;
      pts.push([cx + Math.cos(a) * rw * k, cy + Math.sin(a) * rh * k]);
    }
    const path = (s) => {
      g.beginPath();
      pts.forEach((p, i) => {
        const x = cx + (p[0] - cx) * s;
        const y = cy + (p[1] - cy) * s;
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      });
      g.closePath();
    };
    path(1.18);
    g.fillStyle = "#1c1a16";
    g.fill();
    path(1.08);
    g.fillStyle = "#74663f";
    g.fill();
    path(0.82);
    g.fillStyle = "#9a8756";
    g.fill();
    path(0.5);
    g.fillStyle = "#2a2118";
    g.fill();
    // frayed threads
    g.strokeStyle = "rgba(180,185,190,0.5)";
    g.lineWidth = 1;
    for (let i = 0; i < 22; i++) {
      const a = r2() * 6.28;
      const d = rw * (0.9 + r2() * 0.35);
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d * (rh / rw));
      g.lineTo(cx + Math.cos(a) * (d + 8 + r2() * 12), cy + Math.sin(a) * (d + 8 + r2() * 12) * (rh / rw));
      g.stroke();
    }
  };

  // ---- seat fabric (top of cell = front of seat)
  clip(CELL.seat, (x, y, w, h) => {
    g.fillStyle = "#3f5663";
    g.fillRect(x, y, w, h);
    noise(x, y, w, h, 26000, 2.2, "#7d95a1", "#1e2a31", 0.35);
    weave(x, y, w, h, 3);
    blot(x + w * 0.5, y + h * 0.5, 190, "#8a9aa0", 0.45); // worn middle
    blot(x + w * 0.3, y + h * 0.7, 70, "#2b1f14", 0.5);
    blot(x + w * 0.72, y + h * 0.35, 55, "#3a2a1a", 0.4);
    blot(x + w * 0.62, y + h * 0.78, 100, "#241a12", 0.35);
    // water ring
    g.strokeStyle = "rgba(40,28,16,0.45)";
    g.lineWidth = 3;
    g.beginPath();
    g.ellipse(x + w * 0.66, y + h * 0.6, 52, 46, 0.3, 0, 6.28);
    g.stroke();
    // cigarette burns
    for (const [bx, by] of [[0.45, 0.28], [0.52, 0.31], [0.38, 0.55]]) {
      blot(x + w * bx, y + h * by, 7, "#0b0907", 0.95);
    }
    // mildew speckle
    for (let i = 0; i < 90; i++) {
      g.fillStyle = "rgba(150,165,120,0.4)";
      g.fillRect(x + R() * w, y + R() * h, 2 + R() * 3, 2 + R() * 3);
    }
    tear(x + w * 0.28, y + h * 0.3, 62, 40, 11);
    // grimy edges: sides of the cushion read from the cell's border
    const eg = g.createLinearGradient(x, y, x + 34, y);
    eg.addColorStop(0, "rgba(10,8,6,0.75)");
    eg.addColorStop(1, "rgba(10,8,6,0)");
    g.fillStyle = eg;
    g.fillRect(x, y, 34, h);
    g.save();
    g.translate(x + w, y);
    g.scale(-1, 1);
    g.fillStyle = eg;
    g.fillRect(0, 0, 34, h);
    g.restore();
    const eg2 = g.createLinearGradient(x, y + h, x, y + h - 34);
    eg2.addColorStop(0, "rgba(10,8,6,0.75)");
    eg2.addColorStop(1, "rgba(10,8,6,0)");
    g.fillStyle = eg2;
    g.fillRect(x, y + h - 34, w, 34);
    const eg3 = g.createLinearGradient(x, y, x, y + 34);
    eg3.addColorStop(0, "rgba(10,8,6,0.6)");
    eg3.addColorStop(1, "rgba(10,8,6,0)");
    g.fillStyle = eg3;
    g.fillRect(x, y, w, 34);
  });

  // ---- back fabric (top of cell = top of back)
  clip(CELL.back, (x, y, w, h) => {
    g.fillStyle = "#425a67";
    g.fillRect(x, y, w, h);
    noise(x, y, w, h, 26000, 2.2, "#809aa6", "#1f2c33", 0.35);
    weave(x, y, w, h, 3);
    // stitched channels
    for (const t of [0.33, 0.67]) {
      const sx = x + w * t;
      g.fillStyle = "rgba(10,14,18,0.55)";
      g.fillRect(sx - 3, y + 30, 6, h - 60);
      g.fillStyle = "rgba(190,200,205,0.55)";
      for (let j = 34; j < h - 34; j += 10) g.fillRect(sx - 1, y + j, 2, 5);
    }
    // lean-worn lumbar band, lower is dirtier
    const gd = g.createLinearGradient(0, y, 0, y + h);
    gd.addColorStop(0, "rgba(20,15,10,0.0)");
    gd.addColorStop(0.6, "rgba(20,15,10,0.1)");
    gd.addColorStop(1, "rgba(20,12,6,0.55)");
    g.fillStyle = gd;
    g.fillRect(x, y, w, h);
    blot(x + w * 0.5, y + h * 0.55, 120, "#8d9ca2", 0.3);
    // drip stain from top-left
    for (let i = 0; i < 4; i++) {
      g.fillStyle = "rgba(45,30,16,0.35)";
      g.fillRect(x + w * 0.12 + i * 9, y + 20, 5 + R() * 4, 80 + R() * 130);
    }
    blot(x + w * 0.2, y + 40, 60, "#33231a", 0.4);
    // rip near the top right showing foam
    tear(x + w * 0.76, y + h * 0.18, 52, 60, 5);
    for (let i = 0; i < 70; i++) {
      g.fillStyle = "rgba(150,165,120,0.35)";
      g.fillRect(x + R() * w, y + R() * h, 2 + R() * 3, 2 + R() * 3);
    }
    // grimy edges
    for (const e of [0, 1]) {
      const eg = g.createLinearGradient(e ? x + w : x, 0, e ? x + w - 30 : x + 30, 0);
      eg.addColorStop(0, "rgba(10,8,6,0.7)");
      eg.addColorStop(1, "rgba(10,8,6,0)");
      g.fillStyle = eg;
      g.fillRect(e ? x + w - 30 : x, y, 30, h);
    }
    const t1 = g.createLinearGradient(0, y, 0, y + 30);
    t1.addColorStop(0, "rgba(10,8,6,0.6)");
    t1.addColorStop(1, "rgba(10,8,6,0)");
    g.fillStyle = t1;
    g.fillRect(x, y, w, 30);
  });

  // ---- black plastic
  clip(CELL.plastic, (x, y, w, h) => {
    g.fillStyle = "#26282b";
    g.fillRect(x, y, w, h);
    noise(x, y, w, h, 5000, 2, "#4b4e52", "#111", 0.4);
    g.strokeStyle = "rgba(150,150,150,0.35)";
    for (let i = 0; i < 30; i++) {
      g.beginPath();
      const sx = x + R() * w, sy = y + R() * h;
      g.moveTo(sx, sy);
      g.lineTo(sx + (R() - 0.5) * 50, sy + (R() - 0.5) * 50);
      g.stroke();
    }
    blot(x + 60, y + 190, 60, "#6a655a", 0.3);
    blot(x + 190, y + 80, 50, "#5a544a", 0.3);
    g.fillStyle = "rgba(120,120,115,0.25)"; // dust
    g.fillRect(x, y + h - 60, w, 60);
  });

  // ---- rusty chrome
  clip(CELL.metal, (x, y, w, h) => {
    g.fillStyle = "#8b9094";
    g.fillRect(x, y, w, h);
    noise(x, y, w, h, 3500, 2, "#c4c8ca", "#555a5e", 0.5);
    for (let i = 0; i < 14; i++) blot(x + R() * w, y + R() * h, 25 + R() * 45, R() > 0.5 ? "#8a4720" : "#6a3418", 0.65);
    noise(x, y, w, h, 700, 2.5, "#b2632c", "#4a2410", 0.6);
    g.strokeStyle = "rgba(40,40,40,0.4)";
    for (let i = 0; i < 20; i++) {
      g.beginPath();
      const sx = x + R() * w, sy = y + R() * h;
      g.moveTo(sx, sy);
      g.lineTo(sx + (R() - 0.5) * 60, sy + (R() - 0.5) * 12);
      g.stroke();
    }
  });

  // ---- rubber
  clip(CELL.rubber, (x, y, w, h) => {
    g.fillStyle = "#181818";
    g.fillRect(x, y, w, h);
    noise(x, y, w, h, 4000, 2, "#5a5a58", "#080808", 0.4);
    blot(x + 128, y + 128, 90, "#4d4638", 0.25);
  });

  // ---- foam
  clip(CELL.foam, (x, y, w, h) => {
    g.fillStyle = "#b99a50";
    g.fillRect(x, y, w, h);
    noise(x, y, w, h, 6000, 3, "#e0c880", "#6d5628", 0.6);
  });

  // ---- armrest pad: cracked grey vinyl
  clip(CELL.pad, (x, y, w, h) => {
    g.fillStyle = "#2c2d2f";
    g.fillRect(x, y, w, h);
    noise(x, y, w, h, 5000, 2, "#555", "#101010", 0.4);
    g.strokeStyle = "rgba(0,0,0,0.7)";
    g.lineWidth = 1.5;
    for (let i = 0; i < 14; i++) {
      g.beginPath();
      let px = x + R() * w, py = y + R() * h;
      g.moveTo(px, py);
      for (let k = 0; k < 4; k++) {
        px += (R() - 0.5) * 40;
        py += (R() - 0.5) * 40;
        g.lineTo(px, py);
      }
      g.stroke();
    }
    blot(x + 128, y + 128, 90, "#7a766a", 0.25);
    // a worn/peeled patch
    g.fillStyle = "#4a4740";
    g.fillRect(x + 150, y + 90, 40, 30);
  });
  g.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---------------------------------------------------------------- geometry helpers
const parts = [];
const SWIVEL = 0.38; // the seat has twisted on its lift

function toCell(geom, cell, mode) {
  const inset = 5;
  const pos = geom.attributes.position;
  const uv = geom.attributes.uv;
  geom.computeBoundingBox();
  const bb = geom.boundingBox;
  for (let i = 0; i < pos.count; i++) {
    let t, s;
    if (mode === "xz") {
      t = (pos.getX(i) - bb.min.x) / (bb.max.x - bb.min.x);
      s = (bb.max.z - pos.getZ(i)) / (bb.max.z - bb.min.z);
    } else if (mode === "xy") {
      t = (pos.getX(i) - bb.min.x) / (bb.max.x - bb.min.x);
      s = (bb.max.y - pos.getY(i)) / (bb.max.y - bb.min.y);
    } else {
      t = uv.getX(i);
      s = 1 - uv.getY(i);
    }
    const px = cell[0] + inset + t * (cell[2] - 2 * inset);
    const py = cell[1] + inset + s * (cell[3] - 2 * inset);
    uv.setXY(i, px / ATLAS, 1 - py / ATLAS);
  }
}

function add(geom, cell, mode = "own", upper = false) {
  let g = geom.index ? geom.toNonIndexed() : geom;
  if (!g.attributes.uv) throw new Error("no uv");
  toCell(g, CELL[cell], mode);
  if (upper) g.applyMatrix4(new THREE.Matrix4().makeRotationY(SWIVEL));
  for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(k)) g.deleteAttribute(k);
  parts.push(g);
}

const UP = new THREE.Vector3(0, 1, 0);
function limb(a, b, r0, r1, seg, square = false) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const len = A.distanceTo(B);
  const g = new THREE.CylinderGeometry(r1, r0, len, seg, 1, false);
  if (square) g.rotateY(Math.PI / 4);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, B.clone().sub(A).normalize()));
  const m = A.clone().add(B).multiplyScalar(0.5);
  g.translate(m.x, m.y, m.z);
  return g;
}

function box(w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
  g.translate(x, y, z);
  return g;
}

// rounded polygon: points [x, y, radius], y is "back" in the XY plane before laying it flat
function roundedShape(pts) {
  const s = new THREE.Shape();
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const [x, y, r] = pts[i];
    const [px, py] = pts[(i + n - 1) % n];
    const [nx, ny] = pts[(i + 1) % n];
    const d1 = Math.hypot(px - x, py - y), d2 = Math.hypot(nx - x, ny - y);
    const a = [x + ((px - x) / d1) * r, y + ((py - y) / d1) * r];
    const b = [x + ((nx - x) / d2) * r, y + ((ny - y) / d2) * r];
    if (i === 0) s.moveTo(a[0], a[1]);
    else s.lineTo(a[0], a[1]);
    s.quadraticCurveTo(x, y, b[0], b[1]);
  }
  s.closePath();
  return s;
}

function slab(pts, depth, bevel, segs = 1) {
  return new THREE.ExtrudeGeometry(roundedShape(pts), {
    depth,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: segs,
    curveSegments: 3,
    steps: 1,
  });
}

// ---------------------------------------------------------------- the chair
export default function make() {
  parts.length = 0;
  const seatTop = 0.49;

  // --- five-star base: 5 legs, one back, two front, one (front right) bent with its caster gone
  const legR = 0.32;
  for (let k = 0; k < 5; k++) {
    const a = (36 + 72 * k) * (Math.PI / 180);
    const dx = Math.sin(a), dz = Math.cos(a);
    const P = (r, y) => [dx * r, y, dz * r];
    if (k === 4) {
      // bent leg, caster torn off
      add(limb(P(0.03, 0.155), P(0.22, 0.118), 0.034, 0.02, 4, true), "plastic", "own");
      add(limb(P(0.22, 0.118), P(0.305, 0.03), 0.02, 0.016, 4, true), "plastic", "own");
      add(limb(P(0.3, 0.05), P(0.305, 0.02), 0.01, 0.007, 5), "metal", "own"); // sheared stem
    } else {
      add(limb(P(0.03, 0.155), P(legR, 0.108), 0.034, 0.016, 4, true), "plastic", "own");
      // caster, with its own swivel direction
      const phi = a + [0.2, -0.9, 0.5, 1.3][k % 4];
      const place = (g) => {
        g.applyMatrix4(new THREE.Matrix4().makeRotationY(phi));
        g.translate(dx * legR, 0, dz * legR);
        return g;
      };
      add(place(limb([0, 0.1, 0], [0, 0.074, 0], 0.01, 0.01, 6)), "metal", "own");
      add(place(box(0.038, 0.012, 0.05, 0, 0.068, 0)), "plastic", "own");
      add(place(box(0.006, 0.05, 0.036, 0.0145, 0.04, 0)), "plastic", "own");
      add(place(box(0.006, 0.05, 0.036, -0.0145, 0.04, 0)), "plastic", "own");
      const wheel = new THREE.CylinderGeometry(0.03, 0.03, 0.022, 8);
      wheel.rotateZ(Math.PI / 2);
      wheel.translate(0, 0.03, 0);
      add(place(wheel), "rubber", "own");
    }
  }
  // hub
  add(new THREE.CylinderGeometry(0.052, 0.062, 0.06, 8).translate(0, 0.15, 0), "plastic", "own");
  // gas lift: black sleeve, rusty chrome rod
  add(limb([0, 0.17, 0], [0, 0.31, 0], 0.04, 0.03, 8), "plastic", "own");
  add(limb([0, 0.3, 0], [0, 0.42, 0], 0.019, 0.019, 6), "metal", "own");

  // --- seat (all of it swivelled with the upper assembly)
  // shape y == -z (front is -y), laid flat afterwards
  const seatPts = [
    [-0.23, 0.22, 0.05],
    [0.23, 0.22, 0.05],
    [0.25, -0.1, 0.03],
    [0.215, -0.26, 0.07],
    [-0.215, -0.26, 0.07],
    [-0.25, -0.1, 0.03],
  ];
  const flat = (g, y, z = 0) => {
    g.rotateX(-Math.PI / 2);
    g.translate(0, y, z);
    return g;
  };
  // fabric cushion, worn: y 0.43..0.49 (a sag-less pillow)
  add(flat(slab(seatPts, 0.04, 0.011), seatTop - 0.06, 0.02), "seat", "xz", true);
  // plastic pan under it
  const panPts = seatPts.map(([x, y, r]) => [x * 0.9, y * 0.93, r * 0.9]);
  add(flat(slab(panPts, 0.014, 0.004, 1), 0.416, 0.02), "plastic", "xz", true);
  // tilt mechanism
  add(box(0.17, 0.05, 0.2, 0, 0.385, -0.02), "plastic", "own", true);
  // height lever
  add(limb([0.08, 0.385, 0.05], [0.2, 0.37, 0.09], 0.006, 0.006, 5), "metal", "own", true);
  add(limb([0.2, 0.37, 0.09], [0.235, 0.368, 0.1], 0.013, 0.013, 5), "plastic", "own", true);

  // --- backrest: back-spine from the mechanism, plastic shell, fabric cushion; leans back and to one side
  const backM = new THREE.Matrix4()
    .makeTranslation(0.01, 0.57, -0.26)
    .multiply(new THREE.Matrix4().makeRotationZ(0.05))
    .multiply(new THREE.Matrix4().makeRotationX(-0.3));
  add(limb([0, 0.385, -0.1], [0.01, 0.6, -0.28], 0.026, 0.02, 4, true), "plastic", "own", true);
  const backPts = [
    [-0.205, 0.0, 0.035],
    [0.205, 0.0, 0.035],
    [0.235, 0.4, 0.1],
    [-0.235, 0.4, 0.1],
  ];
  const cush = slab(backPts, 0.04, 0.012);
  cush.applyMatrix4(backM);
  add(cush, "back", "xy", true);
  const shellPts = backPts.map(([x, y, r]) => [x * 0.93, 0.02 + y * 0.93, r * 0.8]);
  const shell = slab(shellPts, 0.012, 0.006, 1);
  shell.translate(0, 0, -0.04);
  shell.applyMatrix4(backM);
  add(shell, "plastic", "xz", true);
  // little mount where the spine meets the back
  const mount = box(0.09, 0.07, 0.03, 0, 0.1, -0.05);
  mount.applyMatrix4(backM);
  add(mount, "plastic", "own", true);

  // --- armrests: right one intact but cocked, left snapped off
  for (const s of [1, -1]) {
    const x = 0.265 * s;
    add(limb([0.1 * s, 0.4, -0.03], [x, 0.4, -0.03], 0.013, 0.013, 5), "plastic", "own", true);
    if (s === 1) {
      add(box(0.024, 0.25, 0.05, x, 0.52, -0.03, 0, 0, -0.04), "plastic", "own", true);
      const pad = slab(
        [
          [-0.032, 0.12, 0.028],
          [0.032, 0.12, 0.028],
          [0.034, -0.12, 0.03],
          [-0.034, -0.12, 0.03],
        ],
        0.016,
        0.008,
        1
      );
      pad.rotateX(-Math.PI / 2);
      pad.applyMatrix4(
        new THREE.Matrix4()
          .makeTranslation(x - 0.012, 0.636, -0.03 - 0.02)
          .multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.05, 0, -0.1)))
      );
      add(pad, "pad", "xz", true);
    } else {
      add(box(0.024, 0.15, 0.05, x, 0.475, -0.03), "plastic", "own", true);
      // jagged broken stub
      add(limb([x, 0.545, -0.03], [x - 0.012, 0.615, -0.034], 0.016, 0.003, 4, true), "plastic", "own", true);
    }
  }

  // --- merge
  const geom = mergeGeometries(parts, false);
  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(),
    roughness: 0.82,
    metalness: 0.08,
  });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.name = "office-chair";
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
