import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Pressure washer, as found: bent-tube cart frame, flat tyre, bent handle, rusted paint chips.
// Metres. Y up, front +Z, wheels and handle at the back (-Z).

const TEX = 1024;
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

// cells in the atlas: x, y, w, h (canvas pixels, y down)
const CELL = {
  frame: [0, 0, 256, 1024],
  motor: [256, 0, 512, 256],
  pump: [256, 256, 512, 256],
  tyre: [256, 512, 256, 256],
  tape: [512, 512, 256, 256],
  cord: [768, 512, 256, 256],
  box: [256, 768, 256, 256],
  brass: [512, 768, 256, 256],
};

function mapCell(geo, name) {
  const [x, y, w, h] = CELL[name];
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    const px = x + 3 + u * (w - 6);
    const py = y + 3 + (1 - v) * (h - 6);
    uv.setXY(i, px / TEX, 1 - py / TEX);
  }
  return geo;
}

// sweep a 6-sided tube along a path; returns geometry and arclength of each ring
function sweep(points, radius, sides = 6) {
  const n = points.length;
  const pos = [], uvs = [], idx = [];
  const lens = [0];
  for (let i = 1; i < n; i++) lens.push(lens[i - 1] + points[i].distanceTo(points[i - 1]));
  const total = lens[n - 1];
  let nrm = null;
  for (let i = 0; i < n; i++) {
    const a = points[Math.max(i - 1, 0)], b = points[Math.min(i + 1, n - 1)];
    const t = b.clone().sub(a).normalize();
    if (!nrm) {
      nrm = Math.abs(t.x) < 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    }
    nrm = nrm.clone().sub(t.clone().multiplyScalar(nrm.dot(t))).normalize();
    const bin = new THREE.Vector3().crossVectors(t, nrm);
    let s = 1;
    if (i > 0 && i < n - 1) {
      const d1 = points[i].clone().sub(points[i - 1]).normalize();
      const d2 = points[i + 1].clone().sub(points[i]).normalize();
      s = 1 / Math.max(Math.cos(Math.acos(Math.min(1, d1.dot(d2))) / 2), 0.6);
    }
    for (let k = 0; k <= sides; k++) {
      const an = (k / sides) * Math.PI * 2;
      const c = Math.cos(an), sn = Math.sin(an);
      pos.push(
        points[i].x + (nrm.x * c + bin.x * sn) * radius * s,
        points[i].y + (nrm.y * c + bin.y * sn) * radius * s,
        points[i].z + (nrm.z * c + bin.z * sn) * radius * s
      );
      uvs.push(k / sides, lens[i] / total);
    }
  }
  for (let i = 0; i < n - 1; i++) {
    for (let k = 0; k < sides; k++) {
      const a = i * (sides + 1) + k, b = a + 1, c = a + sides + 1, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return { geo: g, lens, total };
}

// round the corners of a polyline: each corner becomes three points
function rounded(pts, cuts) {
  const out = [pts[0].clone()];
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i], a = pts[i - 1], b = pts[i + 1];
    const d = cuts[i] ?? 0.04;
    const p1 = p.clone().add(a.clone().sub(p).normalize().multiplyScalar(d));
    const p2 = p.clone().add(b.clone().sub(p).normalize().multiplyScalar(d));
    const m = p1.clone().add(p.clone().multiplyScalar(2)).add(p2).multiplyScalar(0.25);
    out.push(p1, m, p2);
  }
  out.push(pts[pts.length - 1].clone());
  return out;
}

function lathe(profile, seg = 12) {
  return new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), seg);
}
function cyl(r0, r1, len, seg = 6) {
  return new THREE.CylinderGeometry(r1, r0, len, seg, 1, false);
}

// ---------- texture ----------
function makeTexture(info) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d");
  const R = rng(7);
  const gauss = () => (R() + R() + R() + R() - 2) / 0.58;

  const fill = (name, col) => {
    const [x, y, w, h] = CELL[name];
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
  };
  const grime = (name, n, cols, rmin, rmax, alpha) => {
    const [x, y, w, h] = CELL[name];
    for (let i = 0; i < n; i++) {
      g.globalAlpha = alpha * (0.4 + R() * 0.6);
      g.fillStyle = cols[(R() * cols.length) | 0];
      g.beginPath();
      g.arc(x + R() * w, y + R() * h, rmin + R() * (rmax - rmin), 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
  };

  // frame: drawn in millimetres (u across 69 mm, s along the tube)
  fill("frame", "#c6bc95");
  grime("frame", 500, ["#a89f7c", "#d3cba8", "#9c9479", "#b8ad88"], 2, 9, 0.12);
  g.save();
  g.beginPath();
  g.rect(...CELL.frame);
  g.clip();
  const L = info.total * 1000;
  const U = 69.1;
  g.setTransform(256 / U, 0, 0, -1024 / L, 0, 1024);
  const dab = (u, s, r, col, a) => {
    g.globalAlpha = a;
    g.fillStyle = col;
    for (let k = -1; k <= 1; k++) {
      g.beginPath();
      g.arc(u + k * U, s, r, 0, 7);
      g.fill();
    }
  };
  const dark = ["#3f2616", "#4e2f1b", "#5d3a22", "#6d4527"];
  const rustPatch = (s, u, rad, dir, stretch = 1.5) => {
    rad *= 1.7;
    // pale lifted paint edge
    for (let i = 0; i < 70; i++) {
      const a = R() * 6.283, d = 0.8 + R() * 0.5;
      dab(u + Math.cos(a) * rad * d * 0.9, s + Math.sin(a) * rad * d * stretch, 0.7 + R() * 1.4, "#e8e1c6", 0.35);
    }
    // wide soft brown haze
    for (let i = 0; i < 120; i++) {
      dab(u + gauss() * rad * 0.5, s + gauss() * rad * 0.6 * stretch, 1.5 + R() * 3, "#6d4527", 0.07);
    }
    // body of the rust
    for (let i = 0; i < 360; i++) {
      const x = gauss() * rad * 0.42, y = gauss() * rad * 0.5 * stretch;
      const e = Math.hypot(x / rad, y / (rad * stretch));
      const col = e < 0.45 ? dark[(R() * 2) | 0] : dark[2 + ((R() * 2) | 0)];
      dab(u + x, s + y, 0.6 + R() * 2.2, col, 0.12 + R() * 0.14);
      if (e > 0.5 && R() < 0.12) dab(u + x, s + y, 0.4 + R() * 0.8, "#b4642a", 0.45);
    }
    // pitting
    for (let i = 0; i < 40; i++) dab(u + gauss() * rad * 0.4, s + gauss() * rad * 0.5 * stretch, 0.3 + R() * 0.5, "#24150c", 0.7);
    // streaks running down
    for (let k = 0; k < 6; k++) {
      let x = u + gauss() * rad * 0.4, y = s + dir * rad * 0.5 * stretch;
      const len = 40 + R() * 110, w = 0.8 + R() * 1.5;
      for (let t = 0; t < len; t += 4) {
        x += (R() - 0.5) * 0.6;
        y += dir * 4;
        dab(x, y, w, "#5b3a24", 0.17 * (1 - t / len));
      }
    }
  };
  const chip = (s, u, r) => {
    for (let i = 0; i < 10; i++) dab(u + gauss() * r * 0.5, s + gauss() * r, r * 0.3 + R(), "#e8e1c6", 0.4);
    for (let i = 0; i < 20; i++) dab(u + gauss() * r * 0.35, s + gauss() * r * 0.8, r * 0.2 + R() * 0.7, dark[(R() * 4) | 0], 0.4);
  };
  const S = info.keys; // arclengths in mm of the original corners
  // left side: foot, bend at the base, bend by the axle
  rustPatch(S.A + 25, 8, 14, -1, 1.2);
  rustPatch(S.B, 40, 20, -1, 1.7);
  rustPatch(S.C + 20, 20, 24, -1, 1.8);
  rustPatch(S.C + 150, 52, 10, -1, 2.2);
  // right side
  rustPatch(S.A2 - 25, 30, 18, 1, 1.2);
  rustPatch(S.B2, 6, 24, 1, 1.7);
  rustPatch(S.C2 - 20, 44, 18, 1, 1.8);
  // the bend in the handle, where it was bent: chipped paint
  rustPatch(S.K, 20, 11, 1, 1.4);
  chip(S.K + 60, 55, 5);
  chip(S.E2 + 70, 10, 4);
  // chips along the handle bar and top corners
  chip(S.F + 5, 30, 4);
  chip(S.F2 - 5, 60, 4);
  chip((S.F + S.F2) / 2 + 60, 5, 3.5);
  chip(S.E + 200, 62, 4);
  g.restore();
  g.globalAlpha = 1;

  // motor shell: aged grey-cream with a faded teal ring and vent slots
  fill("motor", "#85816f");
  grime("motor", 600, ["#8e8a7d", "#bdb9ab", "#7c786b", "#c5c1b3"], 3, 14, 0.1);
  {
    const [x, y, w, h] = CELL.motor;
    // end discs: darker
    g.fillStyle = "#8a8679";
    g.fillRect(x, y + h * (8 / 9), w, h / 9);
    g.fillRect(x, y, w, h / 9);
    // teal faded ring (the ring flat)
    g.globalAlpha = 0.85;
    g.fillStyle = "#6f8a86";
    g.fillRect(x, y + h * (4 / 9), w, h / 9);
    g.globalAlpha = 1;
    // vent slots on both body bands
    for (const band of [2, 6]) {
      for (let i = 0; i < 16; i++) {
        g.fillStyle = "#2a2822";
        g.fillRect(x + (i / 16) * w + 8, y + h * (1 - (band + 0.65) / 9), w / 64, h / 9 * 0.3);
      }
    }
    // dirt streaks and a rust chip on the corner of the end disc
    for (let i = 0; i < 60; i++) {
      g.globalAlpha = 0.06 + R() * 0.07;
      g.fillStyle = "#4a3f33";
      g.fillRect(x + R() * w, y + h * 0.1 + R() * h * 0.5, 2 + R() * 4, 20 + R() * 80);
    }
    g.globalAlpha = 1;
    for (let i = 0; i < 120; i++) {
      g.globalAlpha = 0.14 + R() * 0.12;
      g.fillStyle = dark[(R() * 4) | 0];
      g.beginPath();
      g.arc(x + 70 + gauss() * 14, y + h * 0.9 + gauss() * 4, 0.8 + R() * 2.2, 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
  }

  // pump: dull chrome, fine pitting, brown haze at the edges
  fill("pump", "#6f7276");
  grime("pump", 500, ["#76797d", "#a2a5a8", "#6c6f72"], 2, 10, 0.12);
  {
    const [x, y, w, h] = CELL.pump;
    for (let i = 0; i < 500; i++) {
      const edge = R() < 0.5 ? R() * 0.16 : 1 - R() * 0.16;
      g.globalAlpha = 0.07 + R() * 0.12;
      g.fillStyle = ["#6a4a30", "#7d5a3a", "#55392a"][(R() * 3) | 0];
      g.beginPath();
      g.arc(x + R() * w, y + edge * h, 1 + R() * 3.5, 0, 7);
      g.fill();
    }
    g.globalAlpha = 0.8;
    for (let i = 0; i < 300; i++) {
      g.fillStyle = "#3b2c22";
      g.fillRect(x + R() * w, y + R() * h, 1, 1);
    }
    g.globalAlpha = 1;
  }

  // wheel: hub on the bottom 2/7, tyre above
  {
    const [x, y, w, h] = CELL.tyre;
    g.fillStyle = "#1e1e1c";
    g.fillRect(x, y, w, h);
    g.fillStyle = "#8d8f8b";
    g.fillRect(x, y + h * (5 / 7), w, h * (2 / 7));
    grime("tyre", 300, ["#34332f", "#12120f", "#47453e"], 2, 8, 0.25);
    for (let i = 0; i < 90; i++) {
      g.globalAlpha = 0.1 + R() * 0.15;
      g.fillStyle = ["#6d4527", "#5d3a22", "#7d4a26"][(R() * 3) | 0];
      g.beginPath();
      g.arc(x + R() * w, y + h * (5 / 7) - 1 + gauss() * 8, 1 + R() * 3, 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
    // tread marks
    g.fillStyle = "#0e0e0c";
    for (let i = 0; i < 16; i++) g.fillRect(x + (i / 16) * w, y + h * 0.18, 5, h * 0.3);
  }

  // tape on the grip
  {
    const [x, y, w, h] = CELL.tape;
    g.fillStyle = "#2b2a27";
    g.fillRect(x, y, w, h);
    g.strokeStyle = "#454239";
    g.lineWidth = 2;
    for (let i = -6; i < 26; i++) {
      g.beginPath();
      g.moveTo(x, y + i * 12);
      g.lineTo(x + w, y + i * 12 + 40);
      g.stroke();
    }
    grime("tape", 200, ["#555146", "#1a1917", "#6a6558"], 1, 5, 0.25);
  }

  fill("cord", "#262522");
  grime("cord", 120, ["#3a3935", "#171715"], 1, 5, 0.3);

  // junction box with an invented label
  fill("box", "#b7af98");
  grime("box", 300, ["#9a9279", "#c9c1a9", "#8a826c"], 2, 12, 0.14);
  {
    const [x, y, w, h] = CELL.box;
    g.fillStyle = "#d8d1bb";
    g.fillRect(x + 22, y + 60, w - 44, h - 120);
    g.fillStyle = "#6f8a86";
    g.fillRect(x + 22, y + 60, w - 44, 30);
    g.fillStyle = "#3c3a34";
    g.font = "bold 26px sans-serif";
    g.textAlign = "center";
    g.fillText("AQUAJET", x + w / 2, y + 140);
    g.font = "bold 18px sans-serif";
    g.fillText("1700 PSI", x + w / 2, y + 172);
    g.fillStyle = "#8a4a34";
    g.beginPath();
    g.moveTo(x + w / 2, y + 186);
    g.lineTo(x + w / 2 + 14, y + 210);
    g.lineTo(x + w / 2 - 14, y + 210);
    g.fill();
    grime("box", 160, ["#7b735d", "#a89f84"], 2, 9, 0.18);
  }

  fill("brass", "#9b8446");
  grime("brass", 300, ["#7f6c38", "#b09a58", "#5f5a3c"], 2, 8, 0.2);
  {
    const [x, y, w, h] = CELL.brass;
    for (let i = 0; i < 300; i++) {
      g.globalAlpha = 0.1 + R() * 0.15;
      g.fillStyle = ["#4f6a55", "#5a4a2c"][(R() * 2) | 0];
      g.fillRect(x + R() * w, y + R() * h, 2 + R() * 3, 2 + R() * 3);
    }
    g.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function make() {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const matG = [], metG = [];
  const add = (list, geo, cell) => list.push(mapCell(geo, cell));

  // --- frame: one bent tube, foot to foot over the handle ---
  const X = 0.12;
  const orig = {
    A: V(-X, 0.035, 0.18), B: V(-X, 0.035, -0.03), C: V(-X, 0.12, -0.115), E: V(-X, 0.5, -0.15),
    F: V(-X, 0.883, -0.17), F2: V(X, 0.875, -0.19), K: V(X + 0.006, 0.66, -0.168),
    E2: V(X, 0.5, -0.15), C2: V(X, 0.12, -0.115), B2: V(X, 0.035, -0.03), A2: V(X, 0.035, 0.18),
  };
  const order = ["A", "B", "C", "E", "F", "F2", "K", "E2", "C2", "B2", "A2"];
  const cuts = [0, 0.045, 0.05, 0.06, 0.04, 0.04, 0.05, 0.06, 0.05, 0.045, 0];
  const raw = order.map((k) => orig[k]);
  const path = rounded(raw, cuts);
  const fr = sweep(path, 0.011, 6);
  // arclength (mm) of each original corner, measured on the unrounded line
  const keys = {};
  let acc = 0;
  const cum = order.map((k, i) => (acc += i > 0 ? raw[i].distanceTo(raw[i - 1]) : 0));
  order.forEach((k, i) => (keys[k] = (cum[i] / acc) * fr.total * 1000));
  add(matG, fr.geo, "frame");

  // front cross bar and feet
  add(matG, cyl(0.011, 0.011, 2 * X + 0.02).rotateZ(Math.PI / 2).translate(0, 0.035, 0.18), "frame");
  for (const sx of [-1, 1]) add(matG, new THREE.BoxGeometry(0.04, 0.022, 0.05).translate(sx * X, 0.011, 0.17), "cord");
  // mid cross bar
  add(matG, cyl(0.009, 0.009, 2 * X).rotateZ(Math.PI / 2).translate(0, 0.42, -0.136), "frame");
  // motor skid plate
  add(matG, new THREE.BoxGeometry(0.23, 0.01, 0.2).translate(0, 0.05, 0.02), "cord");

  // --- grips: tape wrapped on the bar, ragged and one bulging ---
  add(matG, cyl(0.017, 0.017, 0.1, 8).rotateZ(Math.PI / 2).translate(-0.065, 0.8795, -0.18), "tape");
  add(matG, cyl(0.0145, 0.0145, 0.07, 8).rotateZ(Math.PI / 2).translate(0.07, 0.8765, -0.18), "tape");

  // --- motor: horizontal, axis along x, low between the rails ---
  const motor = lathe([[0, -0.07], [0.055, -0.07], [0.07, -0.055], [0.07, -0.015], [0.078, -0.01], [0.078, 0.01], [0.07, 0.015], [0.07, 0.055], [0.055, 0.07], [0, 0.07]], 12)
    .rotateZ(-Math.PI / 2).translate(-0.045, 0.135, 0.02);
  add(matG, motor, "motor");

  // --- pump at the motor's side ---
  const pump = lathe([[0, 0], [0.05, 0], [0.056, 0.01], [0.056, 0.05], [0.042, 0.066], [0, 0.066]], 12)
    .rotateZ(-Math.PI / 2).translate(0.025, 0.135, 0.02);
  add(metG, pump, "pump");
  add(metG, new THREE.BoxGeometry(0.07, 0.045, 0.07).translate(0.06, 0.2, 0.02), "pump");
  // outlet and inlet fittings, hose gone
  add(metG, cyl(0.011, 0.011, 0.05, 6).rotateX(Math.PI / 2).translate(0.045, 0.2, 0.07), "brass");
  add(metG, cyl(0.014, 0.014, 0.012, 6).rotateX(Math.PI / 2).translate(0.045, 0.2, 0.098), "brass");
  add(metG, cyl(0.0135, 0.0135, 0.04, 6).rotateX(Math.PI / 2).translate(0.082, 0.2, 0.065), "brass");

  // --- junction box on the mid bar, with a cut cord stub ---
  add(matG, new THREE.BoxGeometry(0.1, 0.07, 0.05).translate(-0.05, 0.395, -0.1), "box");
  const cordPts = [V(-0.08, 0.36, -0.1), V(-0.085, 0.32, -0.095), V(-0.07, 0.28, -0.08), V(-0.05, 0.255, -0.065)];
  add(matG, sweep(cordPts, 0.0055, 6).geo, "cord");

  // --- wheels: back, outside the rails; the right tyre is flat ---
  const wheelProfile = [[0, 0.022], [0.04, 0.022], [0.05, 0.017], [0.089, 0.019], [0.099, 0.009], [0.099, -0.009], [0.089, -0.019], [0.05, -0.017]];
  for (const sx of [-1, 1]) {
    const w = lathe(wheelProfile, 12).rotateZ(-sx * Math.PI / 2);
    if (sx === 1) {
      const p = w.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const r = Math.hypot(p.getY(i), p.getZ(i));
        if (r > 0.045 && p.getY(i) < -0.079) p.setY(i, -0.079);
      }
      w.computeVertexNormals();
    }
    w.translate(sx * 0.155, 0.1, -0.087);
    add(matG, w, "tyre");
  }

  const tex = makeTexture({ total: fr.total, keys });
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0.0, side: THREE.DoubleSide });
  const metal = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.25, side: THREE.DoubleSide });

  const group = new THREE.Group();
  group.name = "pressure washer";
  group.add(new THREE.Mesh(mergeGeometries(matG), mat));
  group.add(new THREE.Mesh(mergeGeometries(metG), metal));
  return group;
}
