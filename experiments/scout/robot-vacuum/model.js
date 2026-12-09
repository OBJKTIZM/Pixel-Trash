import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const TW = 1024;
const K = 256 / 0.18; // px per metre on the top and bottom discs
const PI = Math.PI;

function rng(seed) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}
const vOf = (py) => 1 - py / TW;
const topUV = (x, z) => [(256 + x * K) / TW, vOf(256 + z * K)];
const botUV = (x, z) => [(768 + x * K) / TW, vOf(256 + z * K)];
const patchUV = (i) => [(i * 64 + 32) / TW, vOf(792)];

// Lathe a profile (bottom-outer, up, then inward) round Y between angles a0..a1.
// Angle t runs from +Z toward +X. uvf(x, y, z, t) gives the uv from the undisplaced point.
function lathe(profile, a0, a1, seg, uvf, o = {}) {
  const { dr = 0, dy = 0, cx = 0, cz = 0 } = o;
  const pos = [], uv = [], idx = [];
  const n = profile.length;
  for (let j = 0; j <= seg; j++) {
    const t = a0 + ((a1 - a0) * j) / seg;
    const s = Math.sin(t), c = Math.cos(t);
    for (let i = 0; i < n; i++) {
      const [r, y] = profile[i];
      const rr = r > 0 ? r + dr : 0;
      pos.push(rr * s + cx, y + dy, rr * c + cz);
      uv.push(...uvf(r * s, y, r * c, t));
    }
  }
  for (let j = 0; j < seg; j++) {
    for (let i = 0; i < n - 1; i++) {
      const a = j * n + i, b = a + 1, c = (j + 1) * n + i, d = c + 1;
      if (profile[i][0] !== 0) idx.push(a, c, b);
      if (profile[i + 1][0] !== 0) idx.push(b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function tris(verts, faces, uv) {
  const pos = [], uvs = [], idx = [];
  verts.forEach((v) => { pos.push(...v); uvs.push(...uv); });
  faces.forEach((f) => idx.push(...f));
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TW;
  const ctx = cv.getContext("2d");
  const R = rng(77);
  const rr = (a, b) => a + (b - a) * R();
  const clip = (x, y, w, h) => { ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); };
  const blob = (x, y, rad, col, al) => {
    const gr = ctx.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, col); gr.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = al * 1.6; ctx.fillStyle = gr;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rr(0, PI)); ctx.scale(1, rr(0.45, 1)); ctx.translate(-x, -y);
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2); ctx.restore();
  };
  const line = (x1, y1, x2, y2, col, al, w) => {
    ctx.globalAlpha = al; ctx.strokeStyle = col; ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  };
  ctx.fillStyle = "#555"; ctx.fillRect(0, 0, TW, TW);

  // ---------- top lid (0,0,512,512), +Z is up in the picture ----------
  ctx.save(); clip(0, 0, 512, 512);
  ctx.globalAlpha = 1; ctx.fillStyle = "#d3c8aa"; ctx.fillRect(0, 0, 512, 512);
  let g = ctx.createRadialGradient(230, 220, 10, 256, 256, 250);
  g.addColorStop(0, "rgba(255,248,225,0.35)"); g.addColorStop(1, "rgba(120,100,60,0.0)");
  ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 512);
  // seams
  ctx.lineWidth = 2; ctx.strokeStyle = "#8d856d"; ctx.globalAlpha = 0.6;
  ctx.beginPath(); ctx.arc(256, 256, 0.15 * K, 0, 2 * PI); ctx.stroke();
  ctx.beginPath(); ctx.arc(256, 256, 0.092 * K, 0, 2 * PI); ctx.stroke();
  // hatch at the rear with a finger dip
  ctx.beginPath(); ctx.roundRect(256 - 78, 66, 156, 150, 10); ctx.stroke();
  ctx.globalAlpha = 0.5; ctx.fillStyle = "#a79f86";
  ctx.beginPath(); ctx.roundRect(256 - 24, 200, 48, 14, 7); ctx.fill();
  // faded teal ring round the pod
  ctx.globalAlpha = 0.85; ctx.strokeStyle = "#6f8b88"; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(256, 256, 0.057 * K, 0, 2 * PI); ctx.stroke();
  // pod rim and top
  ctx.globalAlpha = 1; ctx.fillStyle = "#c9bfa2";
  ctx.beginPath(); ctx.arc(256, 256, 0.046 * K, 0, 2 * PI); ctx.fill();
  ctx.strokeStyle = "#9b927a"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(256, 256, 0.045 * K, 0, 2 * PI); ctx.stroke();
  ctx.fillStyle = "#6c8987"; ctx.beginPath(); ctx.arc(256, 256, 30, 0, 2 * PI); ctx.fill();
  ctx.fillStyle = "#587371"; ctx.beginPath(); ctx.arc(256, 256, 21, 0, 2 * PI); ctx.fill();
  ctx.strokeStyle = "#e6e0cc"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(256, 256, 11, 0.7, 5.6); ctx.stroke();
  line(256, 243, 256, 256, "#e6e0cc", 1, 3);
  ctx.fillStyle = "#5d5b55";
  ctx.beginPath(); ctx.arc(256 - 47, 256, 6, 0, 2 * PI); ctx.fill();
  ctx.beginPath(); ctx.arc(256 + 47, 256, 6, 0, 2 * PI); ctx.fill();
  // invented print near the front
  ctx.fillStyle = "#8f8977"; ctx.font = "bold 24px sans-serif"; ctx.textAlign = "center";
  ctx.fillText("D U S T R A", 256, 410);
  ctx.font = "13px sans-serif"; ctx.fillText("AUTO SWEEP  Q5", 256, 432);
  // grime, heavier toward the rim
  for (let i = 0; i < 420; i++) {
    const th = rr(0, 2 * PI), f = i % 3 ? 0.55 + 0.45 * R() : R();
    const d = 0.17 * K * f;
    blob(256 + Math.cos(th) * d, 256 + Math.sin(th) * d, rr(4, 22), i % 5 ? "#5c4b32" : "#3e3a30", rr(0.03, 0.09));
  }
  for (let i = 0; i < 160; i++) {
    const th = rr(0, 2 * PI), d = 0.17 * K * Math.sqrt(R());
    blob(256 + Math.cos(th) * d, 256 + Math.sin(th) * d, rr(3, 14), "#a8a49a", rr(0.04, 0.1));
  }
  for (let i = 0; i < 6; i++) blob(rr(150, 360), rr(150, 380), rr(30, 55), "#6d5c40", 0.06);
  // scratches
  for (let i = 0; i < 140; i++) {
    const x = rr(70, 440), y = rr(70, 440), a = rr(-0.6, 0.2) + (i % 4 === 0 ? 1.4 : 0), l = rr(18, 110);
    line(x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, i % 3 ? "#f2ecd8" : "#5f5642", i % 3 ? 0.4 : 0.28, rr(0.7, 1.5));
  }
  for (let i = 0; i < 7; i++) {
    const d = rr(0.07, 0.14) * K, a0 = rr(0, 6), a1 = a0 + rr(0.3, 1.1);
    ctx.globalAlpha = 0.35; ctx.strokeStyle = i % 2 ? "#f4eedb" : "#5b5240"; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.arc(256, 256, d, a0, a1); ctx.stroke();
  }
  // dark rim
  g = ctx.createRadialGradient(256, 256, 0.14 * K, 256, 256, 0.172 * K);
  g.addColorStop(0, "rgba(70,55,35,0)"); g.addColorStop(1, "rgba(70,55,35,0.5)");
  ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 512);
  ctx.restore();

  // ---------- underside (512,0,512,512) ----------
  ctx.save(); clip(512, 0, 512, 512);
  ctx.globalAlpha = 1; ctx.fillStyle = "#4c4b47"; ctx.fillRect(512, 0, 512, 512);
  const bx = (x) => 768 + x * K, bz = (z) => 256 + z * K;
  const rect = (x, z, w, h, col, rad) => {
    ctx.globalAlpha = 1; ctx.fillStyle = col; ctx.beginPath();
    ctx.roundRect(bx(x) - (w * K) / 2, bz(z) - (h * K) / 2, w * K, h * K, rad); ctx.fill();
  };
  rect(0, 0.005, 0.12, 0.03, "#232322", 8);       // main brush slot
  rect(0, 0.005, 0.1, 0.012, "#3a3a38", 4);
  rect(-0.095, -0.01, 0.034, 0.056, "#202020", 6); // wheel wells
  rect(0.095, -0.01, 0.034, 0.056, "#202020", 6);
  rect(0, -0.09, 0.1, 0.075, "#55544f", 6);       // battery door
  ctx.strokeStyle = "#2c2b29"; ctx.lineWidth = 2; ctx.globalAlpha = 1;
  ctx.beginPath(); ctx.roundRect(bx(0) - 0.05 * K, bz(-0.09) - 0.0375 * K, 0.1 * K, 0.075 * K, 6); ctx.stroke();
  ctx.fillStyle = "#222"; ctx.beginPath(); ctx.arc(bx(0), bz(0.105), 0.016 * K, 0, 2 * PI); ctx.fill();
  rect(-0.04, 0.135, 0.02, 0.006, "#a79f88", 2);   // charge contacts
  rect(0.04, 0.135, 0.02, 0.006, "#a79f88", 2);
  ctx.fillStyle = "#171717";
  [[-0.1, 0.11], [0.1, 0.11], [-0.06, 0.135], [0.06, 0.135]].forEach(([x, z]) => { // cliff sensors
    ctx.beginPath(); ctx.arc(bx(x), bz(z), 6, 0, 2 * PI); ctx.fill();
  });
  ctx.strokeStyle = "#2a2a28"; ctx.lineWidth = 3;
  [[-0.092, 0.077], [0.092, 0.077]].forEach(([x, z]) => {
    ctx.beginPath(); ctx.arc(bx(x), bz(z), 15, 0, 2 * PI); ctx.stroke();
  });
  for (let i = 0; i < 260; i++) {
    const th = rr(0, 2 * PI), d = rr(0, 0.16) * K;
    blob(768 + Math.cos(th) * d, 256 + Math.sin(th) * d, rr(4, 18), i % 4 ? "#2e2a22" : "#8a8678", rr(0.05, 0.12));
  }
  ctx.restore();

  // ---------- bumper strip (0,530,1024,95): x = angle -90..90, y = 0.068 down to 0.022 ----------
  ctx.save(); clip(0, 530, 1024, 95);
  ctx.globalAlpha = 1; ctx.fillStyle = "#5a5853"; ctx.fillRect(0, 530, 1024, 95);
  g = ctx.createLinearGradient(0, 530, 0, 625);
  g.addColorStop(0, "rgba(255,250,235,0.14)"); g.addColorStop(0.5, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,0.3)");
  ctx.fillStyle = g; ctx.fillRect(0, 530, 1024, 95);
  line(0, 541, 1024, 541, "#2f2e2b", 0.7, 2);
  ctx.fillStyle = "#2b2c2e"; ctx.globalAlpha = 1; // smoked sensor window
  ctx.beginPath(); ctx.roundRect(372, 560, 280, 34, 15); ctx.fill();
  ctx.fillStyle = "#151617";
  [412, 512, 612].forEach((x) => { ctx.beginPath(); ctx.arc(x, 577, 9, 0, 2 * PI); ctx.fill(); });
  ctx.fillStyle = "#74827f"; ctx.globalAlpha = 0.8; ctx.fillRect(250, 598, 524, 5); // faded teal stripe
  for (let i = 0; i < 260; i++) blob(rr(0, 1024), rr(535, 622), rr(3, 14), i % 3 ? "#2e2a22" : "#9d988c", rr(0.05, 0.14));
  for (let i = 0; i < 70; i++) { const x = rr(0, 1024), y = rr(545, 618); line(x, y, x + rr(20, 120), y + rr(-2, 2), "#a8a396", rr(0.12, 0.3), rr(1, 2.5)); }
  // the crack, where the bumper is split at 35 degrees (x about 711)
  let cx = 704, cy = 541;
  ctx.globalAlpha = 1; ctx.strokeStyle = "#171615"; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(cx, cy);
  const pts = [[cx]];
  for (let k = 1; k <= 9; k++) { cx = 711 + rr(-9, 9); cy = 541 + k * 9.5; ctx.lineTo(cx, cy); }
  ctx.stroke();
  ctx.globalAlpha = 0.45; ctx.strokeStyle = "#cfc9b6"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(706, 541);
  for (let k = 1; k <= 9; k++) ctx.lineTo(716 + rr(-8, 8), 541 + k * 9.5);
  ctx.stroke();
  ctx.globalAlpha = 0.9; ctx.strokeStyle = "#1c1b1a"; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(709, 575); ctx.lineTo(676, 566); ctx.lineTo(652, 572); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(722, 590); ctx.lineTo(752, 598); ctx.lineTo(775, 594); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(318, 541); ctx.lineTo(322, 556); ctx.lineTo(312, 571); ctx.stroke();
  ctx.restore();

  // ---------- rear skirt strip (0,635,1024,90): x = angle 90..270, y = 0.068 down to 0.022 ----------
  ctx.save(); clip(0, 635, 1024, 90);
  ctx.globalAlpha = 1; ctx.fillStyle = "#d1c6a8"; ctx.fillRect(0, 635, 1024, 90);
  g = ctx.createLinearGradient(0, 635, 0, 725);
  g.addColorStop(0, "rgba(255,250,235,0.18)"); g.addColorStop(0.6, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(60,45,25,0.42)");
  ctx.fillStyle = g; ctx.fillRect(0, 635, 1024, 90);
  line(0, 646, 1024, 646, "#8d856d", 0.6, 2);
  ctx.fillStyle = "#6f8b88"; ctx.globalAlpha = 0.8; ctx.fillRect(0, 700, 1024, 5);
  ctx.fillStyle = "#4a463d"; ctx.globalAlpha = 0.95;
  for (let i = -5; i <= 5; i++) { ctx.beginPath(); ctx.roundRect(512 + i * 17 - 3, 662, 6, 28, 3); ctx.fill(); }
  line(310, 646, 310, 725, "#8d856d", 0.5, 2); line(714, 646, 714, 725, "#8d856d", 0.5, 2);
  for (let i = 0; i < 280; i++) blob(rr(0, 1024), rr(640, 724), rr(3, 15), i % 3 ? "#5c4b32" : "#3e3a30", rr(0.04, 0.12));
  for (let i = 0; i < 60; i++) { const x = rr(0, 1024), y = rr(650, 720); line(x, y, x + rr(15, 90), y + rr(-2, 2), i % 2 ? "#f0eadb" : "#5f5642", 0.25, rr(0.8, 1.6)); }
  ctx.restore();

  // ---------- flat colour patches (y 760..824) ----------
  const patch = (i, col) => { ctx.globalAlpha = 1; ctx.fillStyle = col; ctx.fillRect(i * 64, 760, 64, 64); };
  patch(0, "#5c5b57"); patch(1, "#566770"); patch(2, "#bbb39a"); patch(3, "#8f918c"); patch(4, "#2f2f2e");
  ctx.save(); clip(0, 760, 320, 64);
  for (let i = 0; i < 150; i++) blob(rr(0, 320), rr(760, 824), rr(2, 8), i % 2 ? "#2e2a22" : "#9a9588", 0.12);
  ctx.restore();
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function make() {
  const grp = new THREE.Group();
  grp.name = "robot vacuum";
  const tex = paint();
  const main = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0.04 });
  const thin = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, metalness: 0, side: THREE.DoubleSide });

  const parts = [];
  const bumperUV = (x, y, z, t) => [(t + PI / 2) / PI, vOf(620 - ((y - 0.022) / 0.046) * 80)];
  const skirtUV = (x, y, z, t) => [(t - PI / 2) / PI, vOf(725 - ((y - 0.022) / 0.046) * 85)];
  const top = (x, y, z) => topUV(x, z);
  const bot = (x, y, z) => botUV(x, z);
  const flat = (i) => () => patchUV(i);

  // underside plate and the dark chassis wall
  parts.push(lathe([[0, 0.014], [0.14, 0.014], [0.156, 0.02]], 0, 2 * PI, 24, bot));
  parts.push(lathe([[0.156, 0.02], [0.162, 0.03], [0.162, 0.038]], 0, 2 * PI, 24, flat(0)));
  // rear skirt (cream) and the front bumper band (grey), same outline
  const skirtP = [[0.158, 0.022], [0.168, 0.024], [0.17, 0.034], [0.17, 0.058], [0.167, 0.066]];
  parts.push(lathe(skirtP, PI / 2, 1.5 * PI, 12, skirtUV));
  const bumpP = [[0.158, 0.022], [0.168, 0.024], [0.172, 0.034], [0.172, 0.058], [0.168, 0.066], [0.158, 0.068]];
  parts.push(lathe(bumpP, -PI / 2, (35 * PI) / 180, 8, bumperUV));
  parts.push(lathe(bumpP, (35 * PI) / 180, PI / 2, 4, bumperUV, { dr: 0.004, dy: -0.003 })); // the cracked-off piece
  // lid: a low dome, then the button pod
  parts.push(lathe([[0.167, 0.064], [0.166, 0.071], [0.152, 0.077], [0.12, 0.081], [0.07, 0.083], [0, 0.0835]], 0, 2 * PI, 24, top));
  parts.push(lathe([[0.045, 0.082], [0.045, 0.0885], [0.04, 0.09], [0, 0.09]], 0, 2 * PI, 16, top));
  // wheels and caster, hidden under the rim
  const wheel = (rad, w, x, y, z, seg) => {
    const gw = lathe([[0, -w / 2], [rad, -w / 2], [rad, w / 2], [0, w / 2]], 0, 2 * PI, seg, flat(4));
    gw.rotateZ(PI / 2); gw.translate(x, y, z); return gw;
  };
  parts.push(wheel(0.022, 0.026, -0.095, 0.022, -0.01, 10));
  parts.push(wheel(0.022, 0.026, 0.095, 0.022, -0.01, 10));
  parts.push(wheel(0.011, 0.016, 0, 0.011, 0.105, 8));
  // side brush on the left, the right one gone (spindle left)
  const bAng = (-50 * PI) / 180, hx = 0.13 * Math.sin(bAng), hz = 0.13 * Math.cos(bAng);
  parts.push(lathe([[0, 0.008], [0.009, 0.008], [0.009, 0.014]], 0, 2 * PI, 8, flat(2), { cx: hx, cz: hz }));
  parts.push(lathe([[0, 0.007], [0.004, 0.007], [0.004, 0.014]], 0, 2 * PI, 6, flat(3), { cx: -hx, cz: hz }));
  const arms = [];
  for (let k = 0; k < 3; k++) {
    const a = bAng + (k * 2 * PI) / 3 + 0.45, dx = Math.sin(a), dz = Math.cos(a), px = dz, pz = -dx;
    const len = k === 2 ? 0.044 : 0.058;
    const P = (d, w, y) => [hx + dx * d + px * w, y, hz + dz * d + pz * w];
    const v = [P(0.008, 0, 0.0135), P(len, 0, 0.0115), P(len, -0.007, 0.008), P(0.008, -0.004, 0.0095), P(0.008, 0.004, 0.0095), P(len, 0.007, 0.008)];
    arms.push(tris(v, [[0, 1, 2], [0, 2, 3], [0, 4, 5], [0, 5, 1], [1, 5, 2]], patchUV(1)));
  }
  const body = mergeGeometries(parts);
  const brush = mergeGeometries(arms);
  grp.add(new THREE.Mesh(body, main));
  grp.add(new THREE.Mesh(brush, thin));
  return grp;
}
