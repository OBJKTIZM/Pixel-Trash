import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Boombox, found junk. Metres, Y up, origin on the ground under the middle, front +Z.
const S = 1024;
const W = 0.64, H = 0.235, D = 0.18, BY = 0.012; // body size and height of its underside
const ZF = D / 2;

// ---- atlas rectangles (pixels) ----
const RECT = {
  front: { x: 0, y: 0, w: 600, h: 410 },
  back: { x: 0, y: 420, w: 600, h: 240 },
  grilleA: { x: 620, y: 0, w: 256, h: 256 },
  grilleB: { x: 0, y: 670, w: 256, h: 256 },
  plastic: { x: 620, y: 270, w: 400, h: 300 },
  metal: { x: 620, y: 590, w: 100, h: 100 },
  rubber: { x: 730, y: 590, w: 100, h: 100 },
  knob: { x: 840, y: 590, w: 100, h: 100 },
  handle: { x: 950, y: 590, w: 70, h: 100 },
};

function rng(seed) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const c = cv.getContext("2d");
  const rand = rng(7);
  c.fillStyle = "#222";
  c.fillRect(0, 0, S, S);

  const rr = (x, y, w, h, r, fill, stroke, lw) => {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 1; c.stroke(); }
  };
  const speckle = (r, n, cols, size) => {
    for (let i = 0; i < n; i++) {
      c.fillStyle = cols[(rand() * cols.length) | 0];
      c.fillRect(r.x + rand() * r.w, r.y + rand() * r.h, size * (0.5 + rand()), size * (0.5 + rand()));
    }
  };
  const scratches = (r, n, col, len) => {
    c.strokeStyle = col; c.lineWidth = 1;
    for (let i = 0; i < n; i++) {
      const x = r.x + rand() * r.w, y = r.y + rand() * r.h, a = rand() * Math.PI;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * len * rand(), y + Math.sin(a) * len * rand()); c.stroke();
    }
  };
  const clip = (r) => { c.save(); c.beginPath(); c.rect(r.x, r.y, r.w, r.h); c.clip(); };

  // ---- plastic shell: dark warm grey, grime, scratches ----
  {
    const r = RECT.plastic; clip(r);
    c.fillStyle = "#44474b"; c.fillRect(r.x, r.y, r.w, r.h);
    speckle(r, 2500, ["#2a2c2f", "#3d4044", "#2f3135", "#45484c"], 2);
    for (let i = 0; i < 14; i++) { // grime streaks
      const g = c.createLinearGradient(0, r.y, 0, r.y + r.h);
      g.addColorStop(0, "rgba(70,60,45,0)"); g.addColorStop(0.5, "rgba(70,60,45,0.12)"); g.addColorStop(1, "rgba(70,60,45,0)");
      c.fillStyle = g; c.fillRect(r.x + rand() * r.w, r.y, 6 + rand() * 24, r.h);
    }
    scratches(r, 90, "rgba(150,150,150,0.22)", 40);
    scratches(r, 40, "rgba(10,10,10,0.35)", 30);
    c.restore();
  }
  // ---- solids ----
  const solid = (r, base, dots, n) => { c.fillStyle = base; c.fillRect(r.x, r.y, r.w, r.h); speckle(r, n, dots, 2); };
  solid(RECT.metal, "#8c8f90", ["#a8aaab", "#6a6c6d", "#7a5a3c"], 220);
  solid(RECT.rubber, "#161616", ["#222", "#0c0c0c"], 150);
  solid(RECT.knob, "#1d1e20", ["#2a2b2d", "#111"], 150);
  solid(RECT.handle, "#202022", ["#2c2c2e", "#111"], 120);

  // ---- speaker grilles ----
  const grille = (r, damaged) => {
    clip(r);
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2, R = r.w / 2;
    c.fillStyle = "#101010"; c.fillRect(r.x, r.y, r.w, r.h);
    // punched metal mesh
    c.fillStyle = "#4b4d4f";
    const step = 8;
    for (let yy = -R; yy < R; yy += step) {
      for (let xx = -R; xx < R; xx += step) {
        const ox = ((yy / step) & 1) ? step / 2 : 0;
        const px = xx + ox, py = yy;
        const d = Math.hypot(px, py);
        if (d > R * 0.9 || d < R * 0.22) continue;
        c.beginPath(); c.arc(cx + px, cy + py, 2.1, 0, 6.283); c.fill();
      }
    }
    // rim bands
    c.strokeStyle = "#6e7173"; c.lineWidth = 8; c.beginPath(); c.arc(cx, cy, R * 0.93, 0, 6.283); c.stroke();
    c.strokeStyle = "#202122"; c.lineWidth = 4; c.beginPath(); c.arc(cx, cy, R * 0.97, 0, 6.283); c.stroke();
    c.strokeStyle = "#5b5e60"; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, R * 0.22, 0, 6.283); c.stroke();
    c.fillStyle = "#3b3d3f"; c.beginPath(); c.arc(cx, cy, R * 0.2, 0, 6.283); c.fill();
    // rust
    for (let i = 0; i < 160; i++) {
      const a = rand() * 6.283, d = R * (0.3 + rand() * 0.62);
      c.fillStyle = `rgba(${130 + rand() * 40},${60 + rand() * 30},20,${0.15 + rand() * 0.3})`;
      c.fillRect(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 2 + rand() * 4, 2 + rand() * 4);
    }
    if (damaged) {
      // caved-in patch: bright bent edges and torn cloth showing through
      c.fillStyle = "#2c2318";
      c.beginPath(); c.moveTo(cx + R * 0.1, cy - R * 0.55); c.lineTo(cx + R * 0.55, cy - R * 0.2); c.lineTo(cx + R * 0.38, cy + R * 0.3); c.lineTo(cx - R * 0.05, cy + R * 0.05); c.closePath(); c.fill();
      c.strokeStyle = "#c9cbcc"; c.lineWidth = 3;
      for (let i = 0; i < 9; i++) {
        c.beginPath(); c.moveTo(cx + R * (0.1 + rand() * 0.4), cy - R * (0.5 - rand() * 0.8));
        c.lineTo(cx + R * (-0.3 + rand() * 0.2), cy + R * (-0.2 + rand() * 0.8)); c.stroke();
      }
      c.strokeStyle = "#0a0a0a"; c.lineWidth = 3;
      c.beginPath(); c.moveTo(cx + R * 0.3, cy - R * 0.4); c.lineTo(cx + R * 0.15, cy + R * 0.2); c.stroke();
    }
    c.restore();
  };
  grille(RECT.grilleA, false);
  grille(RECT.grilleB, true);

  // ---- front panel (brushed silver deck) ----
  {
    const r = RECT.front; clip(r);
    c.translate(r.x, r.y);
    const g = c.createLinearGradient(0, 0, 0, 410);
    g.addColorStop(0, "#b9bcbc"); g.addColorStop(1, "#8f9393");
    c.fillStyle = g; c.fillRect(0, 0, 600, 410);
    for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(${rand() < 0.5 ? "255,255,255" : "0,0,0"},${rand() * 0.07})`; c.fillRect(0, rand() * 410, 600, 1); }
    // display window
    rr(80, 12, 440, 94, 6, "#17191a");
    rr(90, 20, 420, 78, 3, "#26332d");
    c.fillStyle = "rgba(255,255,255,0.05)"; c.fillRect(90, 20, 420, 22);
    c.fillStyle = "#d8dccb"; c.font = "bold 13px monospace";
    c.fillText("FM", 98, 38); c.fillText("MW", 98, 82);
    c.strokeStyle = "#cfd3c3"; c.lineWidth = 1;
    for (let i = 0; i <= 40; i++) {
      const x = 140 + i * 9; const tall = i % 5 === 0;
      c.beginPath(); c.moveTo(x, 44); c.lineTo(x, tall ? 56 : 51); c.stroke();
      if (i % 10 === 0) c.fillText(String(88 + i / 2), x - 9, 70 - 0);
    }
    for (let i = 0; i <= 28; i++) { const x = 140 + i * 13; c.beginPath(); c.moveTo(x, 84); c.lineTo(x, i % 4 === 0 ? 92 : 88); c.stroke(); }
    c.fillStyle = "#d33a2a"; c.fillRect(268, 28, 3, 64); // needle
    c.fillStyle = "#e0482a"; c.beginPath(); c.arc(480, 34, 4, 0, 6.283); c.fill();
    c.fillStyle = "#6c7a62"; c.beginPath(); c.arc(480, 56, 4, 0, 6.283); c.fill();
    // dirt on glass
    c.strokeStyle = "rgba(255,255,255,0.25)"; c.beginPath(); c.moveTo(430, 20); c.lineTo(505, 96); c.stroke();
    // knobs sit on the silver: shadow rings
    for (const kx of [45, 555]) { c.fillStyle = "rgba(0,0,0,0.25)"; c.beginPath(); c.arc(kx, 60, 32, 0, 6.283); c.fill(); }
    // little labels
    c.fillStyle = "#2b2c2d"; c.font = "bold 10px sans-serif";
    c.fillText("VOLUME", 22, 108); c.fillText("TUNING", 530, 108);

    // cassette door (30..570 x 115..300)
    rr(30, 112, 540, 190, 10, "#141516");
    rr(36, 118, 528, 178, 8, "#1d1f20", "#34373a", 2);
    rr(70, 128, 460, 120, 8, "#0c0e0e");
    rr(76, 134, 448, 108, 6, "#2d3a35");
    // cassette inside
    rr(130, 146, 340, 84, 5, "#cbbf9e", "#7b7357", 2);
    rr(160, 152, 280, 30, 3, "#e9e4cf");
    c.strokeStyle = "#5f5a48"; c.lineWidth = 1;
    for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(168, 160 + i * 4.5); c.lineTo(300 + rand() * 120, 160 + i * 4.5); c.stroke(); }
    for (const cxr of [215, 385]) {
      c.fillStyle = "#4a3a2c"; c.beginPath(); c.arc(cxr, 205, 21, 0, 6.283); c.fill();
      c.fillStyle = "#eee"; c.beginPath(); c.arc(cxr, 205, 11, 0, 6.283); c.fill();
      c.fillStyle = "#222";
      for (let k = 0; k < 6; k++) { const a = k * 1.047; c.fillRect(cxr + Math.cos(a) * 7 - 1.5, 205 + Math.sin(a) * 7 - 1.5, 3, 3); }
    }
    c.fillStyle = "#8c8468"; c.fillRect(268, 214, 64, 14);
    // cracked glass
    c.strokeStyle = "rgba(235,240,235,0.75)"; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(400, 128); c.lineTo(372, 170); c.lineTo(392, 198); c.lineTo(350, 242); c.stroke();
    c.beginPath(); c.moveTo(372, 170); c.lineTo(318, 160); c.lineTo(290, 182); c.stroke();
    c.beginPath(); c.moveTo(392, 198); c.lineTo(450, 210); c.stroke();
    c.fillStyle = "rgba(255,255,255,0.07)"; c.beginPath(); c.moveTo(76, 134); c.lineTo(260, 134); c.lineTo(150, 242); c.lineTo(76, 242); c.fill();
    c.fillStyle = "#b8bcbc"; c.font = "bold 14px sans-serif"; c.fillText("STEREO CASSETTE", 78, 276);
    c.fillStyle = "#e0482a"; c.fillRect(420, 264, 14, 14);
    c.fillStyle = "#99a"; c.font = "bold 11px sans-serif"; c.fillText("HI-TONE 2000", 458, 276);
    // rust seep
    for (let i = 0; i < 160; i++) { c.fillStyle = `rgba(${120 + rand() * 40},${60 + rand() * 30},25,${rand() * 0.28})`; c.fillRect(rand() * 600, rand() * 110 + (rand() < 0.5 ? 300 : 0), 2 + rand() * 6, 2 + rand() * 6); }

    // keys (30 + i*92 .. +80, 322..392)
    const sym = [
      (x, y) => { c.beginPath(); c.moveTo(x - 7, y - 10); c.lineTo(x + 11, y); c.lineTo(x - 7, y + 10); c.fill(); },
      (x, y) => { c.beginPath(); c.moveTo(x + 2, y - 9); c.lineTo(x - 10, y); c.lineTo(x + 2, y + 9); c.fill(); c.beginPath(); c.moveTo(x + 14, y - 9); c.lineTo(x + 2, y); c.lineTo(x + 14, y + 9); c.fill(); },
      (x, y) => { c.beginPath(); c.moveTo(x - 14, y - 9); c.lineTo(x - 2, y); c.lineTo(x - 14, y + 9); c.fill(); c.beginPath(); c.moveTo(x - 2, y - 9); c.lineTo(x + 10, y); c.lineTo(x - 2, y + 9); c.fill(); },
      (x, y) => { c.fillRect(x - 9, y - 9, 18, 18); },
      (x, y) => { c.beginPath(); c.moveTo(x - 10, y + 6); c.lineTo(x, y - 8); c.lineTo(x + 10, y + 6); c.fill(); c.fillRect(x - 10, y + 9, 20, 4); },
      (x, y) => { c.beginPath(); c.arc(x, y, 9, 0, 6.283); c.fill(); },
    ];
    for (let i = 0; i < 6; i++) {
      const kx = 30 + i * 92;
      const col = i === 5 ? "#8e2824" : i === 3 ? "#d9b13a" : "#3b3d40";
      rr(kx, 322, 80, 70, 5, col, "#111", 2);
      c.fillStyle = "rgba(255,255,255,0.12)"; c.fillRect(kx + 3, 325, 74, 8);
      c.fillStyle = i === 3 ? "#222" : "#e5e5e0"; sym[i](kx + 40, 360);
      speckle({ x: kx, y: 322, w: 80, h: 70 }, 30, ["rgba(0,0,0,0.3)", "rgba(255,255,255,0.15)"], 2);
    }
    c.restore();
  }

  // ---- back panel ----
  {
    const r = RECT.back; clip(r);
    c.translate(r.x, r.y);
    c.fillStyle = "#2f3134"; c.fillRect(0, 0, 600, 240);
    speckle({ x: 0, y: 0, w: 600, h: 240 }, 1500, ["#26282a", "#3b3e41", "#2d2f32"], 2);
    scratches({ x: 0, y: 0, w: 600, h: 240 }, 50, "rgba(160,160,160,0.2)", 40);
    // vents
    for (const vx of [20, 480]) for (let i = 0; i < 12; i++) rr(vx, 24 + i * 16, 100, 8, 4, "#0a0a0a");
    // battery bay, door missing
    rr(150, 26, 300, 188, 8, "#202224", "#111", 3);
    rr(162, 38, 276, 164, 4, "#0b0b0b");
    for (let i = 0; i < 4; i++) {
      const bx = 172 + i * 66;
      rr(bx, 52, 58, 136, 18, i === 2 ? "#20241f" : "#2a2b2c", "#444", 2);
      c.fillStyle = i === 1 ? "#d0b13a" : "#555"; c.fillRect(bx + 4, 60, 50, 10);
      c.fillStyle = "#777"; c.font = "bold 14px sans-serif"; c.fillText("D", bx + 25, 130);
    }
    // corrosion crust
    for (let i = 0; i < 140; i++) { c.fillStyle = `rgba(${200 + rand() * 40},${220 + rand() * 30},${200 + rand() * 30},${0.3 + rand() * 0.4})`; c.fillRect(300 + rand() * 80, 150 + rand() * 40, 2 + rand() * 4, 2 + rand() * 3); }
    c.fillStyle = "#b8b6a0"; c.fillRect(150, 26, 40, 6); // hinge stub of missing door
    c.fillRect(410, 26, 40, 6);
    // label sticker
    c.save(); c.translate(572, 140); c.rotate(0.05);
    rr(-80, -20, 100, 80, 3, "#c9c5b0"); c.restore();
    c.fillStyle = "#4a4a44"; for (let i = 0; i < 6; i++) c.fillRect(498, 128 + i * 10, 70 - (i % 3) * 14, 3);
    c.fillStyle = "#111"; c.beginPath(); c.arc(20, 218, 6, 0, 6.283); c.fill();
    c.fillStyle = "#9aa"; c.font = "bold 11px sans-serif"; c.fillText("DC 9V", 30, 222);
    c.restore();
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---- uv helpers ----
const uvRect = (r) => ({ u0: r.x / S, u1: (r.x + r.w) / S, v0: 1 - (r.y + r.h) / S, v1: 1 - r.y / S });
function setConst(geo, ids, r) {
  const q = uvRect(r), uv = geo.attributes.uv, u = (q.u0 + q.u1) / 2, v = (q.v0 + q.v1) / 2;
  for (const i of ids) uv.setXY(i, u, v);
}
function mapUnit(geo, ids, r) {
  const q = uvRect(r), uv = geo.attributes.uv;
  for (const i of ids) uv.setXY(i, q.u0 + uv.getX(i) * (q.u1 - q.u0), q.v0 + uv.getY(i) * (q.v1 - q.v0));
}
function groupIds(geo, g) {
  const s = new Set(); const idx = geo.index;
  for (let i = g.start; i < g.start + g.count; i++) s.add(idx.getX(i));
  return [...s];
}
function allIds(geo) { return [...Array(geo.attributes.position.count).keys()]; }

function plasticPlanar(geo) {
  const q = uvRect(RECT.plastic), pos = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv;
  const ppm = RECT.plastic.w / W / S; // uv per metre
  const cu = (q.u0 + q.u1) / 2, cv = (q.v0 + q.v1) / 2;
  for (let i = 0; i < pos.count; i++) {
    const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i)), nz = Math.abs(nor.getZ(i));
    let a, b;
    if (nz >= nx && nz >= ny) { a = pos.getX(i); b = pos.getY(i) - 0.13; }
    else if (ny >= nx) { a = pos.getX(i); b = pos.getZ(i); }
    else { a = pos.getZ(i) * 2.2; b = pos.getY(i) - 0.13; }
    uv.setXY(i, cu + a * ppm, cv + b * ppm);
  }
}

// box with the front (+Z) face mapped to a rect, other faces plain
function boxG(w, h, d, frontRect, sideRect = RECT.plastic, backRect) {
  const g = new THREE.BoxGeometry(w, h, d);
  for (let f = 0; f < 6; f++) {
    const ids = [f * 4, f * 4 + 1, f * 4 + 2, f * 4 + 3];
    if (f === 4 && frontRect) mapUnit(g, ids, frontRect);
    else if (f === 5 && backRect) mapUnit(g, ids, backRect);
    else setConst(g, ids, sideRect);
  }
  return g;
}
// cylinder along +Z, front cap mapped to capRect (round), the rest solid
function cylG(rTop, rBot, len, seg, capRect, sideRect, open = false) {
  const g = new THREE.CylinderGeometry(rTop, rBot, len, seg, 1, open);
  g.groups.forEach((gr, i) => {
    const ids = groupIds(g, gr);
    if (i === 1 && capRect) mapUnit(g, ids, capRect); else setConst(g, ids, sideRect);
  });
  g.rotateX(Math.PI / 2);
  return g;
}
function tubeBetween(p0, p1, r0, r1, seg, rect) {
  const dir = new THREE.Vector3().subVectors(p1, p0);
  const len = dir.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, seg, 1, true);
  setConst(g, allIds(g), rect);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  g.applyMatrix4(new THREE.Matrix4().compose(p0.clone().add(p1).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)));
  return g;
}

export default function make() {
  const parts = [];
  const add = (g, x = 0, y = 0, z = 0) => { g.translate(x, y, z); parts.push(g); };

  // ---- shell: chamfered rounded box ----
  {
    const w = W - 0.012, h = H - 0.012, r = 0.022, x = -w / 2, y = -h / 2;
    const s = new THREE.Shape();
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    const dep = D - 0.016;
    const g = new THREE.ExtrudeGeometry(s, { depth: dep, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.006, bevelSegments: 1, curveSegments: 3 });
    g.translate(0, BY + H / 2, -dep / 2);
    plasticPlanar(g);
    add(g);
  }

  // ---- centre deck ----
  const PW = 0.29, PH = 0.2, PY = 0.235 - 0.1; // panel centre y
  const px2x = (px) => (px - 300) / 600 * PW;
  const py2y = (py) => 0.235 - py / 410 * PH;
  const sub = (x, y, w, h) => ({ x, y, w, h });
  add(boxG(PW, PH, 0.006, RECT.front), 0, PY, ZF + 0.001);
  // cassette door, standing proud
  {
    const rc = sub(30, 112, 540, 190);
    const w = 540 / 600 * PW, h = 190 / 410 * PH;
    add(boxG(w, h, 0.012, rc), px2x(300), py2y(112 + 95), ZF + 0.004);
  }
  // keys
  for (let i = 0; i < 6; i++) {
    const kx = 30 + i * 92;
    add(boxG(80 / 600 * PW, 70 / 410 * PH, 0.016, sub(kx, 322, 80, 70)), px2x(kx + 40), py2y(357), ZF + 0.006);
  }
  // knobs
  for (const kx of [45, 555]) {
    add(cylG(0.0125, 0.014, 0.014, 8, RECT.knob, RECT.knob), px2x(kx), py2y(60), ZF + 0.008);
    add(boxG(0.003, 0.012, 0.002, null, RECT.metal), px2x(kx), py2y(60) + 0.003, ZF + 0.016); // pointer
  }

  // ---- speakers ----
  for (const sx of [-1, 1]) {
    const cx = sx * 0.232, cy = 0.116;
    const gr = sx > 0 ? RECT.grilleA : RECT.grilleB;
    add(cylG(0.075, 0.077, 0.006, 20, RECT.metal, RECT.metal), cx, cy, ZF + 0.002); // trim ring
    add(cylG(0.066, 0.066, 0.012, 20, gr, RECT.rubber), cx, cy, ZF + 0.006); // grille disc
    add(cylG(0.012, 0.014, 0.008, 10, RECT.metal, RECT.metal), cx, cy, ZF + 0.014); // hub
    // tweeter
    add(cylG(0.016, 0.017, 0.005, 12, RECT.metal, RECT.metal), cx, 0.222, ZF + 0.0015);
    add(cylG(0.0125, 0.0125, 0.008, 12, RECT.grilleA, RECT.rubber), cx, 0.222, ZF + 0.004);
  }

  // ---- back ----
  add(boxG(0.5, 0.2, 0.004, null, RECT.plastic, RECT.back), 0, 0.135, -ZF - 0.0005);
  // feet
  for (const fx of [-0.26, 0.26]) for (const fz of [-0.06, 0.06]) add(boxG(0.05, 0.014, 0.03, null, RECT.rubber), fx, 0.007, fz);

  // ---- handle (pivot sits on the shell top; left hinge sheared so it leans back) ----
  {
    const pts = [[-0.22, 0], [-0.22, 0.03], [-0.208, 0.056], [-0.18, 0.066], [0.18, 0.066], [0.208, 0.056], [0.22, 0.03], [0.22, 0]]
      .map(([x, u]) => new THREE.Vector3(x, u, 0));
    const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
    const g = new THREE.TubeGeometry(curve, 12, 0.0075, 6, false);
    setConst(g, allIds(g), RECT.handle);
    const m = new THREE.Matrix4().makeTranslation(0, BY + H + 0.003, -0.03)
      .multiply(new THREE.Matrix4().makeRotationX(-0.28));
    g.applyMatrix4(m); parts.push(g);
    const grip = new THREE.CylinderGeometry(0.0115, 0.0115, 0.2, 8, 1, false);
    setConst(grip, allIds(grip), RECT.rubber);
    grip.rotateZ(Math.PI / 2); grip.translate(0, 0.066, 0);
    grip.applyMatrix4(m); parts.push(grip);
    for (const hx of [-0.22, 0.22]) add(boxG(0.034, 0.012, 0.034, null, RECT.plastic), hx, BY + H + 0.004, -0.03);
  }

  // ---- antenna: telescoping, bent at the second joint ----
  {
    const p0 = new THREE.Vector3(0.28, BY + H, -0.062);
    const p1 = p0.clone().add(new THREE.Vector3(0.035, 0.17, -0.01));
    const p2 = p1.clone().add(new THREE.Vector3(0.03, 0.125, 0.0));
    const p3 = p2.clone().add(new THREE.Vector3(0.075, 0.07, 0.025));
    add(cylG(0.009, 0.011, 0.014, 8, RECT.rubber, RECT.rubber), p0.x, p0.y + 0.005, p0.z); // swivel rotated below
    parts[parts.length - 1].rotateX(0); // base stays a short stub
    parts.push(tubeBetween(p0, p1, 0.0055, 0.0042, 5, RECT.metal));
    parts.push(tubeBetween(p1, p2, 0.0042, 0.0032, 5, RECT.metal));
    parts.push(tubeBetween(p2, p3, 0.0032, 0.0024, 5, RECT.metal));
    const tip = new THREE.SphereGeometry(0.006, 6, 4); setConst(tip, allIds(tip), RECT.metal);
    tip.translate(p3.x, p3.y, p3.z); parts.push(tip);
  }

  const geos = parts.map((g) => {
    let n = g.index ? g.toNonIndexed() : g;
    for (const k of Object.keys(n.attributes)) if (!["position", "normal", "uv"].includes(k)) n.deleteAttribute(k);
    n.clearGroups();
    return n;
  });
  const geo = mergeGeometries(geos, false);

  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.62, metalness: 0.08 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "boombox";
  const group = new THREE.Group();
  group.name = "boombox";
  group.add(mesh);
  return group;
}
