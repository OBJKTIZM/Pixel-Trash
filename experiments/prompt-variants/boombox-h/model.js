import * as THREE from "three";

import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Boombox, junk. 0.62 m wide, 0.25 m body, front faces +Z, origin on the ground under the middle.
export default function make() {
  const S = 1024;
  // atlas regions [x0,y0,x1,y1] in pixels
  const R = {
    plastic: [0, 0, 512, 256],
    trim: [512, 0, 1024, 256],
    woofL: [0, 256, 256, 512],
    woofR: [256, 256, 512, 512],
    tweet: [512, 256, 768, 512],
    metal: [768, 256, 1024, 512],
    dial: [0, 512, 512, 640],
    cass: [0, 640, 512, 896],
    btn: [[512, 512, 640, 640], [640, 512, 768, 640], [768, 512, 896, 640], [896, 512, 1024, 640]],
    rubber: [512, 640, 768, 768],
    batt: [768, 640, 1024, 768],
  };

  // ---------- texture ----------
  let seed = 90210;
  const rnd = () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const rr = (a, b) => a + (b - a) * rnd();
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const c = cv.getContext("2d");

  const clipTo = (r) => { c.save(); c.beginPath(); c.rect(r[0], r[1], r[2] - r[0], r[3] - r[1]); c.clip(); };
  const speckle = (r, n, cols, sz = [1, 3], al = [0.1, 0.4]) => {
    for (let i = 0; i < n; i++) {
      c.globalAlpha = rr(al[0], al[1]);
      c.fillStyle = cols[(rnd() * cols.length) | 0];
      c.fillRect(rr(r[0], r[2]), rr(r[1], r[3]), rr(sz[0], sz[1]), rr(sz[0], sz[1]));
    }
    c.globalAlpha = 1;
  };
  const scratches = (r, n, col, len = [8, 40], al = [0.15, 0.5]) => {
    c.lineWidth = 1;
    for (let i = 0; i < n; i++) {
      const x = rr(r[0], r[2]), y = rr(r[1], r[3]), a = rr(-0.5, 0.5), l = rr(len[0], len[1]);
      c.globalAlpha = rr(al[0], al[1]);
      c.strokeStyle = col;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
    }
    c.globalAlpha = 1;
  };
  const grime = (r, frac, col, a) => {
    const g = c.createLinearGradient(0, r[3], 0, r[3] - (r[3] - r[1]) * frac);
    g.addColorStop(0, col); g.addColorStop(1, "rgba(0,0,0,0)");
    c.globalAlpha = a; c.fillStyle = g; c.fillRect(r[0], r[1], r[2] - r[0], r[3] - r[1]); c.globalAlpha = 1;
  };
  const rust = (r, n, rad = [6, 22]) => {
    for (let i = 0; i < n; i++) {
      const x = rr(r[0], r[2]), y = rr(r[1], r[3]), rd = rr(rad[0], rad[1]);
      const g = c.createRadialGradient(x, y, 0, x, y, rd);
      g.addColorStop(0, "rgba(120,58,22,0.85)"); g.addColorStop(0.6, "rgba(150,80,30,0.4)"); g.addColorStop(1, "rgba(150,80,30,0)");
      c.fillStyle = g; c.fillRect(x - rd, y - rd, rd * 2, rd * 2);
    }
  };

  // body plastic: charcoal, scuffed, dirty at the bottom
  { const r = R.plastic; clipTo(r);
    c.fillStyle = "#363a40"; c.fillRect(...[r[0], r[1], r[2] - r[0], r[3] - r[1]]);
    speckle(r, 2600, ["#4a4f56", "#2a2d32", "#5a5f66"], [1, 3], [0.15, 0.45]);
    scratches(r, 90, "#9aa0a6", [8, 44], [0.15, 0.5]);
    scratches(r, 40, "#15171a", [10, 50], [0.2, 0.5]);
    grime(r, 0.45, "#4a3a28", 0.75);
    rust(r, 2, [6, 14]);
    // faded paint chips showing lighter plastic
    for (let i = 0; i < 14; i++) { c.globalAlpha = 0.5; c.fillStyle = "#6a6f75"; const x = rr(r[0], r[2]), y = rr(r[1], r[3]); c.fillRect(x, y, rr(3, 12), rr(2, 5)); }
    c.globalAlpha = 1; c.restore(); }

  // trim: pale grey plastic
  { const r = R.trim; clipTo(r);
    c.fillStyle = "#6d7276"; c.fillRect(r[0], r[1], r[2] - r[0], r[3] - r[1]);
    speckle(r, 2200, ["#858a8e", "#575b5f", "#8e8f86"], [1, 3], [0.15, 0.4]);
    scratches(r, 70, "#3a3d40", [8, 40], [0.2, 0.5]);
    grime(r, 0.6, "#4d3c24", 0.8);
    rust(r, 3, [6, 16]);
    c.restore(); }

  // metal: worn chrome with rust
  { const r = R.metal; clipTo(r);
    const g = c.createLinearGradient(r[0], 0, r[2], 0);
    g.addColorStop(0, "#9fa5aa"); g.addColorStop(0.5, "#c4c9cd"); g.addColorStop(1, "#8b9196");
    c.fillStyle = g; c.fillRect(r[0], r[1], r[2] - r[0], r[3] - r[1]);
    for (let i = 0; i < 160; i++) { c.globalAlpha = rr(0.05, 0.25); c.fillStyle = rnd() < 0.5 ? "#ffffff" : "#40454a"; c.fillRect(r[0], rr(r[1], r[3]), r[2] - r[0], 1); }
    c.globalAlpha = 1;
    rust(r, 26, [5, 20]);
    speckle(r, 400, ["#4b2c16", "#6b3a1a"], [1, 3], [0.3, 0.7]);
    c.restore(); }

  // rubber
  { const r = R.rubber; clipTo(r);
    c.fillStyle = "#1c1c1e"; c.fillRect(r[0], r[1], r[2] - r[0], r[3] - r[1]);
    speckle(r, 900, ["#2f2f33", "#101011", "#3d3d40"], [1, 3], [0.2, 0.5]);
    scratches(r, 30, "#55555a", [8, 30], [0.15, 0.4]);
    c.restore(); }

  // buttons
  const bcol = ["#a8382d", "#cfc9b2", "#3b5c88", "#c9a22f"];
  R.btn.forEach((r, i) => { clipTo(r);
    c.fillStyle = bcol[i]; c.fillRect(r[0], r[1], r[2] - r[0], r[3] - r[1]);
    speckle(r, 260, ["#00000033".slice(0, 7), "#ffffff", "#5a4a30"], [1, 3], [0.1, 0.3]);
    scratches(r, 10, "#ffffff", [6, 20], [0.2, 0.5]);
    grime(r, 0.5, "#3a2c1a", 0.45);
    c.restore(); });

  // woofer (concentric: bezel > grille > dust cap)
  const paintWoof = (r, damaged) => {
    clipTo(r);
    const cx = (r[0] + r[2]) / 2, cy = (r[1] + r[3]) / 2, Rr = (r[2] - r[0]) / 2;
    c.fillStyle = "#6c7176"; c.fillRect(r[0], r[1], r[2] - r[0], r[3] - r[1]);
    speckle(r, 800, ["#8a9094", "#4d5156"], [1, 2], [0.2, 0.5]);
    // grille disc
    c.fillStyle = "#979da1"; c.beginPath(); c.arc(cx, cy, Rr * 0.80, 0, 7); c.fill();
    c.fillStyle = "#14161a";
    const sp = 9;
    for (let row = -16; row <= 16; row++) for (let col = -16; col <= 16; col++) {
      const px = cx + (col + (row & 1 ? 0.5 : 0)) * sp, py = cy + row * sp * 0.87, d = Math.hypot(px - cx, py - cy);
      if (d < Rr * 0.78 && d > Rr * 0.34) { c.beginPath(); c.arc(px, py, 2.6, 0, 7); c.fill(); }
    }
    // dust cap
    c.fillStyle = "#2b2d30"; c.beginPath(); c.arc(cx, cy, Rr * 0.34, 0, 7); c.fill();
    c.strokeStyle = "#5b6064"; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, Rr * 0.28, 0, 7); c.stroke();
    // grime and wear
    c.globalAlpha = 0.35; c.fillStyle = "#4a3a24"; c.beginPath(); c.arc(cx, cy, Rr * 0.8, 0, 7); c.arc(cx, cy, Rr * 0.5, 0, 7, true); c.fill(); c.globalAlpha = 1;
    scratches(r, 40, "#e8eaec", [8, 36], [0.15, 0.45]);
    if (damaged) {
      // torn grille: jagged hole exposing a dark ripped cone
      c.fillStyle = "#130e0b"; c.beginPath();
      const a0 = -2.3, a1 = -0.55, pts = [];
      for (let i = 0; i <= 14; i++) { const a = a0 + (a1 - a0) * i / 14; pts.push([cx + Math.cos(a) * Rr * rr(0.62, 0.8), cy + Math.sin(a) * Rr * rr(0.62, 0.8)]); }
      pts.push([cx + Math.cos(a1) * Rr * 0.3, cy + Math.sin(a1) * Rr * 0.3]);
      pts.push([cx + Math.cos(a0) * Rr * 0.3, cy + Math.sin(a0) * Rr * 0.3]);
      c.moveTo(pts[0][0], pts[0][1]); pts.forEach(p => c.lineTo(p[0], p[1])); c.closePath(); c.fill();
      c.strokeStyle = "#3a2c22"; c.lineWidth = 1;
      for (let i = 0; i < 70; i++) { const a = rr(a0, a1), d = rr(0.3, 0.75) * Rr; c.globalAlpha = 0.6; c.beginPath(); c.moveTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d); c.lineTo(cx + Math.cos(a + rr(-0.2, 0.2)) * (d + rr(4, 14)), cy + Math.sin(a + rr(-0.2, 0.2)) * (d + rr(4, 14))); c.stroke(); }
      c.globalAlpha = 1;
      // dent shading and rust
      c.fillStyle = "rgba(0,0,0,0.35)"; c.beginPath(); c.ellipse(cx + Rr * 0.35, cy + Rr * 0.4, Rr * 0.28, Rr * 0.18, 0.5, 0, 7); c.fill();
      rust([cx - Rr, cy - Rr, cx + Rr, cy + Rr], 14, [6, 18]);
    }
    c.restore();
  };
  paintWoof(R.woofL, false);
  paintWoof(R.woofR, true);

  // tweeter
  { const r = R.tweet; clipTo(r);
    const cx = (r[0] + r[2]) / 2, cy = (r[1] + r[3]) / 2, Rr = 128;
    c.fillStyle = "#70757a"; c.fillRect(r[0], r[1], 256, 256);
    c.fillStyle = "#9aa0a4"; c.beginPath(); c.arc(cx, cy, Rr * 0.72, 0, 7); c.fill();
    c.fillStyle = "#14161a";
    for (let row = -12; row <= 12; row++) for (let col = -12; col <= 12; col++) {
      const px = cx + (col + (row & 1 ? 0.5 : 0)) * 11, py = cy + row * 9.5, d = Math.hypot(px - cx, py - cy);
      if (d < Rr * 0.7) { c.beginPath(); c.arc(px, py, 3, 0, 7); c.fill(); }
    }
    c.fillStyle = "#26282b"; c.beginPath(); c.arc(cx, cy, Rr * 0.22, 0, 7); c.fill();
    speckle(r, 400, ["#4d5156", "#a8adb0"], [1, 2], [0.2, 0.5]);
    scratches(r, 20, "#e8eaec", [8, 30], [0.2, 0.5]);
    c.globalAlpha = 0.3; c.fillStyle = "#4a3a24"; c.fillRect(r[0], r[1] + 150, 256, 106); c.globalAlpha = 1;
    c.restore(); }

  // radio dial
  { const r = R.dial; clipTo(r);
    const w = r[2] - r[0], h = r[3] - r[1];
    c.fillStyle = "#2a2c2f"; c.fillRect(r[0], r[1], w, h);
    const g = c.createLinearGradient(r[0], r[1], r[0], r[3]);
    g.addColorStop(0, "#d8c27c"); g.addColorStop(1, "#b8984a");
    c.fillStyle = g; c.fillRect(r[0] + 12, r[1] + 12, w - 24, h - 24);
    c.strokeStyle = "#3a2d12"; c.fillStyle = "#3a2d12"; c.font = "bold 16px sans-serif"; c.textAlign = "center";
    for (let i = 0; i <= 40; i++) { const x = r[0] + 30 + i * (w - 60) / 40; c.lineWidth = i % 5 ? 1.5 : 2.5; c.beginPath(); c.moveTo(x, r[1] + h - 18); c.lineTo(x, r[1] + h - (i % 5 ? 32 : 44)); c.stroke(); if (i % 5 === 0) c.fillText(String(88 + i / 5 * 4), x, r[1] + h - 50); }
    c.font = "bold 14px sans-serif"; c.textAlign = "left"; c.fillText("FM STEREO", r[0] + 24, r[1] + 30); c.textAlign = "right"; c.fillText("MHz", r[2] - 24, r[1] + 30);
    c.strokeStyle = "#b42218"; c.lineWidth = 3; c.beginPath(); c.moveTo(r[0] + 280, r[1] + 14); c.lineTo(r[0] + 280, r[3] - 14); c.stroke();
    speckle(r, 500, ["#2e2410", "#6a5a30"], [1, 3], [0.2, 0.5]);
    c.strokeStyle = "rgba(255,255,255,0.7)"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(r[0] + 330, r[1] + 12); c.lineTo(r[0] + 372, r[1] + 50); c.lineTo(r[0] + 360, r[1] + 70); c.lineTo(r[0] + 395, r[3] - 12); c.stroke();
    c.restore(); }

  // cassette door
  { const r = R.cass; clipTo(r);
    const w = r[2] - r[0], h = r[3] - r[1];
    c.fillStyle = "#4f5358"; c.fillRect(r[0], r[1], w, h);
    speckle(r, 1000, ["#6a6f74", "#35383c"], [1, 3], [0.2, 0.5]);
    // window
    c.fillStyle = "#0e0f11"; c.fillRect(r[0] + 34, r[1] + 26, w - 68, 138);
    // cassette inside
    c.fillStyle = "#2c2a26"; c.fillRect(r[0] + 70, r[1] + 40, w - 140, 106);
    c.fillStyle = "#d8cfae"; c.fillRect(r[0] + 100, r[1] + 48, w - 200, 44);
    c.fillStyle = "#6a1a14"; c.fillRect(r[0] + 100, r[1] + 48, w - 200, 8);
    c.fillStyle = "#2a2a2a"; c.font = "bold 14px sans-serif"; c.textAlign = "center"; c.fillText("MIX 90", r[0] + w / 2, r[1] + 78);
    for (const dx of [-60, 60]) { c.fillStyle = "#0c0c0c"; c.beginPath(); c.arc(r[0] + w / 2 + dx, r[1] + 118, 20, 0, 7); c.fill(); c.fillStyle = "#e6e6e6"; c.beginPath(); c.arc(r[0] + w / 2 + dx, r[1] + 118, 11, 0, 7); c.fill(); c.fillStyle = "#222"; for (let k = 0; k < 6; k++) { const a = k * 1.047; c.fillRect(r[0] + w / 2 + dx + Math.cos(a) * 6 - 1, r[1] + 118 + Math.sin(a) * 6 - 1, 2, 2); } }
    // glass reflection, dirt, crack
    c.globalAlpha = 0.12; c.fillStyle = "#fff"; c.beginPath(); c.moveTo(r[0] + 34, r[1] + 26); c.lineTo(r[0] + 190, r[1] + 26); c.lineTo(r[0] + 100, r[1] + 164); c.lineTo(r[0] + 34, r[1] + 164); c.fill(); c.globalAlpha = 1;
    speckle([r[0] + 34, r[1] + 26, r[2] - 34, r[1] + 164], 300, ["#8a8070", "#000"], [1, 3], [0.15, 0.4]);
    c.strokeStyle = "rgba(235,235,235,0.85)"; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(r[0] + 330, r[1] + 26); c.lineTo(r[0] + 300, r[1] + 70); c.lineTo(r[0] + 318, r[1] + 100); c.lineTo(r[0] + 280, r[1] + 164); c.stroke();
    c.beginPath(); c.moveTo(r[0] + 300, r[1] + 70); c.lineTo(r[0] + 250, r[1] + 82); c.stroke();
    // window frame, labels
    c.strokeStyle = "#25272a"; c.lineWidth = 6; c.strokeRect(r[0] + 34, r[1] + 26, w - 68, 138);
    c.fillStyle = "#c9c4b4"; c.font = "bold 20px sans-serif"; c.textAlign = "left"; c.fillText("VELDRA 440", r[0] + 36, r[1] + 202);
    c.font = "bold 14px sans-serif"; c.textAlign = "right"; c.fillText("STEREO  CASSETTE", r[2] - 36, r[1] + 202);
    c.fillStyle = "#1e2023"; c.fillRect(r[0] + 36, r[1] + 220, w - 72, 4);
    scratches(r, 40, "#cfd2d4", [8, 40], [0.15, 0.4]);
    grime(r, 0.3, "#4a3a28", 0.6);
    c.restore(); }

  // battery door
  { const r = R.batt; clipTo(r);
    const w = r[2] - r[0], h = r[3] - r[1];
    c.fillStyle = "#3b3f44"; c.fillRect(r[0], r[1], w, h);
    speckle(r, 800, ["#50555a", "#2a2d30"], [1, 3], [0.2, 0.5]);
    c.strokeStyle = "#25272a"; c.lineWidth = 2;
    for (let i = 0; i < 9; i++) { const x = r[0] + 24 + i * 6; c.beginPath(); c.moveTo(x, r[1] + 20); c.lineTo(x, r[1] + 108); c.stroke(); }
    c.fillStyle = "#1f2124"; c.fillRect(r[0] + 150, r[1] + 44, 70, 40);
    c.fillStyle = "#b9b4a2"; c.font = "bold 13px sans-serif"; c.textAlign = "left"; c.fillText("8 x D", r[0] + 90, r[1] + 40); c.fillText("PUSH", r[0] + 160, r[1] + 68);
    // peeling tape
    c.save(); c.translate(r[0] + 70, r[1] + 70); c.rotate(-0.4); c.globalAlpha = 0.85; c.fillStyle = "#b8b08a"; c.fillRect(-60, -10, 140, 18); c.globalAlpha = 1; c.restore();
    grime(r, 0.4, "#4a3a28", 0.7);
    scratches(r, 20, "#9aa0a6", [8, 30], [0.15, 0.4]);
    c.restore(); }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  // ---------- geometry helpers ----------
  const remap = (g, rect, mode) => {
    g.computeBoundingBox();
    const bb = g.boundingBox, pos = g.attributes.position, nor = g.attributes.normal;
    const dx = (bb.max.x - bb.min.x) || 1, dy = (bb.max.y - bb.min.y) || 1, dz = (bb.max.z - bb.min.z) || 1;
    const uv = new Float32Array(pos.count * 2), pad = 4;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) - bb.min.x, y = pos.getY(i) - bb.min.y, z = pos.getZ(i) - bb.min.z;
      let m = mode;
      if (mode === "box") {
        const nx = nor.getX(i), ny = nor.getY(i), nz = nor.getZ(i);
        const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
        m = az >= ax && az >= ay ? (nz >= 0 ? "z" : "-z") : ax >= ay ? "x" : "y";
      }
      let tu, tv;
      if (m === "z") { tu = x / dx; tv = y / dy; }
      else if (m === "-z") { tu = 1 - x / dx; tv = y / dy; }
      else if (m === "x") { tu = z / dz; tv = y / dy; }
      else { tu = x / dx; tv = 1 - z / dz; }
      const px = rect[0] + pad + tu * (rect[2] - rect[0] - 2 * pad);
      const py = rect[1] + pad + (1 - tv) * (rect[3] - rect[1] - 2 * pad);
      uv[i * 2] = px / S; uv[i * 2 + 1] = 1 - py / S;
    }
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  };
  const plasticList = [], metalList = [];
  const put = (g, rect, mode, o = {}) => {
    remap(g, rect, mode);
    if (o.rot) { g.rotateX(o.rot[0] || 0); g.rotateY(o.rot[1] || 0); g.rotateZ(o.rot[2] || 0); }
    if (o.pos) g.translate(o.pos[0], o.pos[1], o.pos[2]);
    (o.metal ? metalList : plasticList).push(g);
  };
  const box = (w, h, d, rect, pos, o = {}) => put(new THREE.BoxGeometry(w, h, d), rect, "box", { ...o, pos });
  const rod = (p, q, r0, r1, segs, rect, metal = true) => {
    const a = new THREE.Vector3(...p), b = new THREE.Vector3(...q), dir = b.clone().sub(a), len = dir.length();
    const g = new THREE.CylinderGeometry(r1, r0, len, segs, 1, true);
    remap(g, rect, "x");
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
    const m = a.clone().add(b).multiplyScalar(0.5);
    g.translate(m.x, m.y, m.z);
    (metal ? metalList : plasticList).push(g);
  };

  // ---------- parts ----------
  const FZ = 0.085;           // front face
  const Y0 = 0.008;           // body bottom (feet lift it)
  const BH = 0.25;
  const CY = Y0 + BH / 2;

  // body
  {
    const b = 0.012, W = 0.62, D = 0.17;
    const sh = new THREE.Shape();
    sh.moveTo(-(W / 2 - b), -(BH / 2 - b)); sh.lineTo(W / 2 - b, -(BH / 2 - b)); sh.lineTo(W / 2 - b, BH / 2 - b); sh.lineTo(-(W / 2 - b), BH / 2 - b); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: D - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 1, steps: 1 });
    g.translate(0, 0, -(D - 2 * b) / 2);
    put(g, R.plastic, "box", { pos: [0, CY, 0] });
  }
  // top plate and handle hinge blocks
  box(0.58, 0.008, 0.15, R.trim, [0, Y0 + BH + 0.004, 0]);
  box(0.044, 0.016, 0.04, R.trim, [-0.19, Y0 + BH + 0.012, 0]);
  box(0.044, 0.016, 0.04, R.trim, [0.19, Y0 + BH + 0.012, 0]);
  // feet strips
  box(0.52, 0.008, 0.02, R.rubber, [0, 0.004, 0.056]);
  box(0.52, 0.008, 0.02, R.rubber, [0, 0.004, -0.056]);

  // woofers (bezel, dished cone, dust cap in one lathe); right one has a torn grille and a pit
  const woofer = (x, y, region, torn) => {
    const pts = torn
      ? [[0.086, 0.014], [0.068, 0.012], [0.032, 0.006], [0.02, 0.0], [0.0, -0.002]]
      : [[0.086, 0.014], [0.068, 0.012], [0.032, 0.004], [0.024, 0.01], [0.0, 0.013]];
    const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), 16);
    remap(g, region, "y");
    g.rotateX(Math.PI / 2);
    if (torn) g.rotateZ(0.0);
    g.translate(x, y, FZ);
    plasticList.push(g);
  };
  woofer(-0.2, 0.12, R.woofL, false);
  woofer(0.2, 0.12, R.woofR, true);

  // tweeters
  const tweeter = (x, y) => {
    const g = new THREE.LatheGeometry([[0.027, 0.0], [0.027, 0.008], [0.0, 0.004]].map(p => new THREE.Vector2(p[0], p[1])), 12);
    remap(g, R.tweet, "y"); g.rotateX(Math.PI / 2); g.translate(x, y, FZ); plasticList.push(g);
  };
  tweeter(-0.2, 0.23);
  tweeter(0.2, 0.23);

  // centre panel: dial, tuning knob, cassette door, button strip with buttons (one missing)
  box(0.14, 0.034, 0.008, R.dial, [-0.015, 0.215, FZ + 0.003]);
  put(new THREE.CylinderGeometry(0.015, 0.016, 0.014, 10), R.metal, "box", { rot: [Math.PI / 2, 0, 0], pos: [0.073, 0.215, FZ + 0.006], metal: true });
  box(0.17, 0.085, 0.01, R.cass, [0, 0.128, FZ + 0.004]);
  box(0.17, 0.026, 0.006, R.rubber, [0, 0.053, FZ + 0.002]);
  [-0.064, -0.032, 0, 0.064].forEach((x, i) => box(0.026, 0.018, 0.014, R.btn[[0, 1, 1, 3][i]], [x, 0.053, FZ + 0.006]));
  // the button at x=0.032 is missing: only a dark slot is left there

  // back: battery door and cord strain relief
  box(0.22, 0.1, 0.006, R.batt, [0.05, 0.14, -0.085 - 0.002]);
  box(0.02, 0.02, 0.016, R.rubber, [-0.2, 0.075, -0.093]);

  // carry handle: two leaning legs and a rubber grip; bar is slightly bent
  const hy = Y0 + BH + 0.008;
  box(0.016, 0.088, 0.02, R.metal, [-0.1775, hy + 0.045, 0], { rot: [0, 0, -0.30], metal: true });
  box(0.016, 0.088, 0.02, R.metal, [0.1775, hy + 0.045, 0], { rot: [0, 0, 0.30], metal: true });
  box(0.37, 0.018, 0.024, R.metal, [0, hy + 0.088, 0], { rot: [0, 0, 0.02], metal: true });
  box(0.2, 0.026, 0.032, R.rubber, [0, hy + 0.088, 0], { rot: [0, 0, 0.02] });

  // telescopic antenna, bent at the tip
  box(0.024, 0.014, 0.024, R.trim, [0.255, Y0 + BH + 0.009, -0.055]);
  const A0 = [0.255, 0.275, -0.055], A1 = [0.285, 0.395, -0.07], A2 = [0.302, 0.49, -0.085], A3 = [0.345, 0.53, -0.09];
  rod(A0, A1, 0.0048, 0.0042, 6, R.metal);
  rod(A1, A2, 0.0036, 0.0032, 6, R.metal);
  rod(A2, A3, 0.0026, 0.0022, 6, R.metal);

  // power cord, lying on the ground
  const cord = [[-0.2, 0.075, -0.1], [-0.2, 0.02, -0.15], [-0.17, 0.006, -0.22], [-0.09, 0.006, -0.28], [-0.06, 0.006, -0.35]];
  for (let i = 0; i < cord.length - 1; i++) rod(cord[i], cord[i + 1], 0.0055, 0.0055, 5, R.rubber, false);
  rod([-0.2, 0.075, -0.093], cord[0], 0.0055, 0.0055, 5, R.rubber, false);

  // ---------- assemble ----------
  const merge = (list) => mergeGeometries(list.map(g => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (!["position", "normal", "uv"].includes(k)) n.deleteAttribute(k); return n; }));
  const group = new THREE.Group();
  group.name = "boombox";
  const mPlastic = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, metalness: 0.0 });
  const mMetal = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: 0.35 });
  const body = new THREE.Mesh(merge(plasticList), mPlastic); body.name = "body";
  const metal = new THREE.Mesh(merge(metalList), mMetal); metal.name = "metal";
  group.add(body, metal);
  return group;
}
