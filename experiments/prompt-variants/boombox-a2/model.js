import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Junk boombox: charcoal body, grey faceplate, two cone speakers, cassette door
// (cracked, hanging open a little), bent antenna, missing key and knob, snapped cord.
// One 1024 atlas: A front, B top/sides, C back, D swatches, E metal, FL/FR speaker cones.

const S = 1024;
const W = 0.66, H = 0.28, D = 0.17, Y0 = 0.012, BS = 0.008, FZ = D / 2;
const RA = [0, 0, 1024, 440];
const RB = [0, 448, 512, 704];
const RC = [512, 448, 1024, 688];
const RFL = [512, 720, 768, 996];
const RFR = [768, 720, 1024, 996];
const KX = 1024 / W, KY = 440 / H;
const px = (x) => (x + W / 2) * KX;
const py = (y) => 440 * (1 - (y - Y0) / H);
const sx = (m) => m * KX, sy = (m) => m * KY;

function mulberry(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
  c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
  c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y);
  c.closePath();
}

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const c = cv.getContext("2d");
  const rnd = mulberry(11);
  const R = (a, b) => a + rnd() * (b - a);
  c.fillStyle = "#2b2c2e";
  c.fillRect(0, 0, S, S);

  // grime helpers
  const scratches = (r, n, alpha) => {
    c.lineWidth = 1;
    for (let i = 0; i < n; i++) {
      const x = R(r[0] + 4, r[2] - 40), y = R(r[1] + 4, r[3] - 8);
      c.strokeStyle = `rgba(215,215,210,${R(0.05, alpha)})`;
      c.beginPath(); c.moveTo(x, y);
      c.lineTo(x + R(-30, 30), y + R(-6, 6)); c.stroke();
    }
  };
  const blotches = (r, n, col, a) => {
    for (let i = 0; i < n; i++) {
      const x = R(r[0], r[2]), y = R(r[1], r[3]), rad = R(15, 60);
      const g = c.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, `rgba(${col},${R(a * 0.4, a)})`);
      g.addColorStop(1, `rgba(${col},0)`);
      c.fillStyle = g;
      c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
  };
  const drips = (r, n) => {
    for (let i = 0; i < n; i++) {
      const x = R(r[0], r[2]), y = R(r[1], r[1] + (r[3] - r[1]) * 0.6), len = R(30, 130);
      const g = c.createLinearGradient(0, y, 0, y + len);
      g.addColorStop(0, "rgba(95,55,28,0.35)");
      g.addColorStop(1, "rgba(95,55,28,0)");
      c.fillStyle = g;
      c.fillRect(x, y, R(2, 6), len);
    }
  };

  // ---------- A: front ----------
  c.save();
  c.beginPath(); c.rect(RA[0], RA[1], 1024, 440); c.clip();
  c.fillStyle = "#37393c"; c.fillRect(0, 0, 1024, 440);
  // speaker plates
  for (const s of [-1, 1]) {
    const cx = s * 0.21;
    rr(c, px(cx) - sx(0.098), py(0.277), sx(0.196), sy(0.25), 16);
    c.fillStyle = "#1c1d1f"; c.fill();
    c.strokeStyle = "#4a4c4f"; c.lineWidth = 3; c.stroke();
    for (const [ox, oy] of [[-0.087, 0.113], [0.087, 0.113], [-0.087, -0.113], [0.087, -0.113]]) {
      const X = px(cx + ox), Y = py(0.152 + oy);
      c.fillStyle = "#6a6d70"; c.beginPath(); c.arc(X, Y, 6, 0, 7); c.fill();
      c.strokeStyle = "#202020"; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(X - 4, Y - 1); c.lineTo(X + 4, Y + 2); c.stroke();
    }
  }
  // faceplate
  rr(c, px(-0.106), py(0.286), sx(0.212), sy(0.264), 10);
  const fp = c.createLinearGradient(0, py(0.286), 0, py(0.022));
  fp.addColorStop(0, "#8e9194"); fp.addColorStop(1, "#6f7275");
  c.fillStyle = fp; c.fill();
  c.strokeStyle = "#232426"; c.lineWidth = 3; c.stroke();
  // brushed streaks
  for (let i = 0; i < 90; i++) {
    c.strokeStyle = `rgba(${rnd() < 0.5 ? "255,255,255" : "0,0,0"},0.05)`;
    c.lineWidth = 1;
    const y = R(py(0.285), py(0.023));
    c.beginPath(); c.moveTo(px(-0.104), y); c.lineTo(px(0.104), y); c.stroke();
  }
  // brand and labels
  c.fillStyle = "#1e1f21";
  c.font = "bold 20px Arial"; c.textAlign = "center";
  c.fillText("KALOMAR  S-440", px(0), py(0.268));
  c.font = "11px Arial";
  c.fillStyle = "#2a2b2d";
  c.fillText("STEREO  RADIO  CASSETTE  RECORDER", px(0), py(0.205));
  c.fillText("REC    PLAY    REW    FF    STOP    EJECT", px(0), py(0.031));
  // tuner window
  rr(c, px(-0.07), py(0.254), sx(0.14), sy(0.032), 4);
  const tg = c.createLinearGradient(px(-0.07), 0, px(0.07), 0);
  tg.addColorStop(0, "#5c4d22"); tg.addColorStop(1, "#2b2412");
  c.fillStyle = tg; c.fill();
  c.strokeStyle = "#141414"; c.lineWidth = 3; c.stroke();
  c.strokeStyle = "#d8c88a"; c.lineWidth = 1.5;
  for (let i = 0; i <= 28; i++) {
    const x = px(-0.062 + i * (0.124 / 28));
    c.beginPath(); c.moveTo(x, py(0.2455)); c.lineTo(x, py(i % 4 === 0 ? 0.2575 : 0.2515)); c.stroke();
  }
  c.fillStyle = "#d8c88a"; c.font = "9px Arial";
  ["88", "94", "100", "106"].forEach((t, i) => c.fillText(t, px(-0.062 + i * 0.0413), py(0.239)));
  // knob seats
  for (const x of [-0.088, 0.088]) {
    c.fillStyle = "#26272a"; c.beginPath(); c.arc(px(x), py(0.238), 20, 0, 7); c.fill();
  }
  // dead LED
  c.fillStyle = "#4a1210"; c.beginPath(); c.arc(px(0.06), py(0.2), 4, 0, 7); c.fill();
  // cassette door
  rr(c, px(-0.1), py(0.19), sx(0.2), sy(0.077), 5);
  const dg = c.createLinearGradient(0, py(0.19), 0, py(0.113));
  dg.addColorStop(0, "#686b6e"); dg.addColorStop(1, "#505356");
  c.fillStyle = dg; c.fill();
  c.strokeStyle = "#1f2022"; c.lineWidth = 2.5; c.stroke();
  rr(c, px(-0.078), py(0.182), sx(0.156), sy(0.062), 6);
  c.fillStyle = "#12171a"; c.fill();
  c.strokeStyle = "#2c2f31"; c.lineWidth = 2; c.stroke();
  for (const sxp of [-0.03, 0.03]) {
    const X = px(sxp), Y = py(0.1515);
    c.fillStyle = "#3a3a3c"; c.beginPath(); c.arc(X, Y, sx(0.017), 0, 7); c.fill();
    c.fillStyle = "#bdbdb5"; c.beginPath(); c.arc(X, Y, sx(0.009), 0, 7); c.fill();
    c.fillStyle = "#12171a"; c.beginPath(); c.arc(X, Y, sx(0.005), 0, 7); c.fill();
  }
  c.strokeStyle = "#4a3624"; c.lineWidth = 2;
  c.beginPath(); c.moveTo(px(-0.03), py(0.1685)); c.lineTo(px(0.03), py(0.1685)); c.stroke();
  const gl = c.createLinearGradient(px(-0.078), py(0.182), px(0.0), py(0.12));
  gl.addColorStop(0, "rgba(255,255,255,0.18)"); gl.addColorStop(0.5, "rgba(255,255,255,0.02)");
  c.fillStyle = gl; c.fillRect(px(-0.078), py(0.182), sx(0.156), sy(0.062));
  // crack across the window and a chipped corner
  c.strokeStyle = "rgba(225,232,235,0.85)"; c.lineWidth = 1.6;
  c.beginPath(); c.moveTo(px(0.078), py(0.182)); c.lineTo(px(0.05), py(0.165)); c.lineTo(px(0.058), py(0.15));
  c.lineTo(px(0.02), py(0.136)); c.lineTo(px(0.008), py(0.12)); c.stroke();
  c.beginPath(); c.moveTo(px(0.05), py(0.165)); c.lineTo(px(0.026), py(0.17)); c.stroke();
  c.fillStyle = "#07090a";
  c.beginPath(); c.moveTo(px(-0.078), py(0.12)); c.lineTo(px(-0.052), py(0.12)); c.lineTo(px(-0.066), py(0.133)); c.lineTo(px(-0.078), py(0.136));
  c.closePath(); c.fill();
  // key slots
  for (let k = 0; k < 6; k++) {
    const x = (k - 2.5) * 0.031;
    rr(c, px(x - 0.0145), py(0.0725), sx(0.029), sy(0.0285), 3);
    c.fillStyle = "#17181a"; c.fill();
  }
  // grime on the front
  blotches([0, 0, 1024, 440], 26, "55,38,22", 0.22);
  blotches([0, 0, 1024, 440], 16, "190,190,185", 0.07);
  scratches([0, 0, 1024, 440], 70, 0.22);
  drips([0, 0, 1024, 440], 18);
  const bot = c.createLinearGradient(0, 300, 0, 440);
  bot.addColorStop(0, "rgba(30,22,14,0)"); bot.addColorStop(1, "rgba(30,22,14,0.55)");
  c.fillStyle = bot; c.fillRect(0, 300, 1024, 140);
  c.strokeStyle = "#16171a"; c.lineWidth = 8; c.strokeRect(0, 0, 1024, 440);
  c.restore();

  // ---------- B: top and sides ----------
  c.save();
  c.beginPath(); c.rect(RB[0], RB[1], RB[2] - RB[0], RB[3] - RB[1]); c.clip();
  c.fillStyle = "#313335"; c.fillRect(RB[0], RB[1], 512, 256);
  for (let i = 0; i < 160; i++) {
    c.strokeStyle = `rgba(${rnd() < 0.5 ? "255,255,255" : "0,0,0"},0.04)`;
    const y = R(RB[1], RB[3]);
    c.beginPath(); c.moveTo(RB[0], y); c.lineTo(RB[2], y + R(-2, 2)); c.stroke();
  }
  blotches(RB, 22, "70,50,32", 0.2);
  blotches(RB, 14, "205,205,200", 0.07);
  scratches(RB, 60, 0.25);
  c.restore();

  // ---------- C: back ----------
  c.save();
  c.beginPath(); c.rect(RC[0], RC[1], RC[2] - RC[0], RC[3] - RC[1]); c.clip();
  c.fillStyle = "#2d2e30"; c.fillRect(RC[0], RC[1], 512, 240);
  // vents
  c.fillStyle = "#121315";
  for (let i = 0; i < 9; i++) c.fillRect(RC[0] + 340, RC[1] + 30 + i * 12, 130, 5);
  // battery door gone: open cavity
  rr(c, RC[0] + 80, RC[1] + 45, 220, 140, 8);
  c.fillStyle = "#08090a"; c.fill();
  c.strokeStyle = "#4b4d50"; c.lineWidth = 3; c.stroke();
  c.fillStyle = "#4d5a3a";
  rr(c, RC[0] + 105, RC[1] + 65, 170, 28, 12); c.fill();
  c.fillStyle = "#8a8467"; c.fillRect(RC[0] + 110, RC[1] + 72, 14, 14);
  c.strokeStyle = "#b08a4a"; c.lineWidth = 2;
  c.beginPath(); c.moveTo(RC[0] + 100, RC[1] + 140);
  for (let i = 0; i < 10; i++) c.lineTo(RC[0] + 108 + i * 17, RC[1] + 140 + (i % 2 ? 12 : -12));
  c.stroke();
  c.fillStyle = "#7b4a26"; c.fillRect(RC[0] + 210, RC[1] + 110, 48, 8);
  // label, half torn
  c.fillStyle = "#a9a89b";
  c.beginPath(); c.moveTo(RC[0] + 330, RC[1] + 150); c.lineTo(RC[0] + 485, RC[1] + 150);
  c.lineTo(RC[0] + 485, RC[1] + 215); c.lineTo(RC[0] + 400, RC[1] + 212); c.lineTo(RC[0] + 372, RC[1] + 224); c.lineTo(RC[0] + 330, RC[1] + 218);
  c.closePath(); c.fill();
  c.fillStyle = "#3a3a38";
  for (let i = 0; i < 5; i++) c.fillRect(RC[0] + 342, RC[1] + 160 + i * 11, R(60, 130), 4);
  // cord hole
  c.fillStyle = "#0b0b0c"; c.beginPath(); c.arc(612, 647, 13, 0, 7); c.fill();
  blotches(RC, 22, "70,50,32", 0.22);
  scratches(RC, 40, 0.22);
  c.restore();

  // ---------- D: swatches (4 x 4, 64 px each) ----------
  const sw = ["#1b1b1c", "#35373a", "#a5271f", "#c0a23a",
    "#3d7347", "#a9acaf", "#7a4a2a", "#4c5c6a",
    "#222222", "#4a3624", "#8a8a85", "#101010"];
  sw.forEach((col, i) => {
    const x = (i % 4) * 64, y = 720 + Math.floor(i / 4) * 64;
    c.fillStyle = col; c.fillRect(x, y, 64, 64);
    for (let k = 0; k < 50; k++) {
      c.fillStyle = `rgba(${rnd() < 0.5 ? "255,255,255" : "0,0,0"},${R(0.03, 0.12)})`;
      c.fillRect(x + R(0, 62), y + R(0, 62), R(1, 3), R(1, 3));
    }
  });

  // ---------- E: metal (antenna) ----------
  const eg = c.createLinearGradient(256, 0, 512, 0);
  eg.addColorStop(0, "#5a5d60"); eg.addColorStop(0.3, "#dfe2e4");
  eg.addColorStop(0.55, "#8d9094"); eg.addColorStop(0.8, "#4a4c4f"); eg.addColorStop(1, "#5a5d60");
  c.fillStyle = eg; c.fillRect(256, 720, 256, 256);
  c.save(); c.beginPath(); c.rect(256, 720, 256, 256); c.clip();
  blotches([256, 720, 512, 976], 26, "120,60,28", 0.55);
  c.restore();

  // ---------- F: speaker cones, six bands from the bottom ----------
  [RFL, RFR].forEach((r, which) => {
    const x0 = r[0], x1 = r[2], bandH = 46;
    const band = (k) => r[3] - (k + 1) * bandH;
    c.fillStyle = "#1b1b1c"; c.fillRect(x0, band(0), 256, bandH);
    const bez = c.createLinearGradient(0, band(1), 0, band(1) + bandH);
    bez.addColorStop(0, "#4d5053"); bez.addColorStop(0.5, "#787c80"); bez.addColorStop(1, "#4d5053");
    c.fillStyle = bez; c.fillRect(x0, band(1), 256, bandH);
    c.fillStyle = "#151617"; c.fillRect(x0, band(2), 256, bandH);
    const cone = c.createLinearGradient(0, band(3), 0, band(3) + bandH);
    cone.addColorStop(0, "#262523"); cone.addColorStop(1, "#3b3831");
    c.fillStyle = cone; c.fillRect(x0, band(3), 256, bandH);
    c.fillStyle = "#0c0c0c";
    for (let row = 0; row < 5; row++)
      for (let i = 0; i < 32; i++) {
        c.beginPath(); c.arc(x0 + 4 + i * 8 + (row % 2) * 4, band(3) + 5 + row * 9, 2.2, 0, 7); c.fill();
      }
    c.fillStyle = "#222223"; c.fillRect(x0, band(4), 256, bandH);
    c.fillStyle = "#34343a"; c.fillRect(x0, band(5), 256, bandH);
    c.strokeStyle = "rgba(255,255,255,0.1)"; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x0, band(5) + 10); c.lineTo(x1, band(5) + 10); c.stroke();
    c.save(); c.beginPath(); c.rect(x0, band(0), 256, 276); c.clip();
    blotches([x0, band(3), x1, band(3) + bandH], 10, "110,100,80", 0.2);
    blotches([x0, band(1), x1, band(1) + bandH], 8, "120,60,28", 0.5);
    if (which === 0) {
      // torn cone on the left speaker
      const ty0 = band(3) - 2, ty1 = band(4) + bandH;
      c.fillStyle = "#6a5f4c";
      c.beginPath(); c.moveTo(x0 + 125, ty1 - 4);
      c.lineTo(x0 + 143, ty0 + 8); c.lineTo(x0 + 165, ty0 + 24); c.lineTo(x0 + 191, ty0 + 6);
      c.lineTo(x0 + 211, ty1 - 10); c.lineTo(x0 + 169, ty1 + 2); c.closePath(); c.fill();
      c.fillStyle = "#040404";
      c.beginPath(); c.moveTo(x0 + 133, ty1 - 6);
      c.lineTo(x0 + 147, ty0 + 14); c.lineTo(x0 + 165, ty0 + 30); c.lineTo(x0 + 185, ty0 + 12);
      c.lineTo(x0 + 201, ty1 - 12); c.lineTo(x0 + 169, ty1 - 4); c.closePath(); c.fill();
    }
    c.restore();
  });

  // fine grain over everything
  const id = c.getImageData(0, 0, S, S), d = id.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rnd() - 0.5) * 12;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  c.putImageData(id, 0, 0);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---------- uv helpers ----------
function setUV(g, i, X, Y) {
  g.attributes.uv.setXY(i, X / S, 1 - Y / S);
}
function mapRect(g, r, inset = 0) {
  const uv = g.attributes.uv;
  const w = r[2] - r[0] - 2 * inset, h = r[3] - r[1] - 2 * inset;
  for (let i = 0; i < uv.count; i++) {
    setUV(g, i, r[0] + inset + uv.getX(i) * w, r[1] + inset + (1 - uv.getY(i)) * h);
  }
}
function swatch(g, k) {
  const x = (k % 4) * 64, y = 720 + Math.floor(k / 4) * 64;
  mapRect(g, [x, y, x + 64, y + 64], 20);
}
function metalUV(g) { mapRect(g, [256, 720, 512, 976], 4); }
function frontUV(g) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    setUV(g, i, Math.min(1020, Math.max(3, px(p.getX(i)))), Math.min(436, Math.max(3, py(p.getY(i)))));
  }
}

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function makeBody() {
  const bw = W - 2 * BS, bh = H - 2 * BS, r = 0.022;
  const s = new THREE.Shape();
  s.moveTo(-bw / 2 + r, -bh / 2);
  s.lineTo(bw / 2 - r, -bh / 2); s.quadraticCurveTo(bw / 2, -bh / 2, bw / 2, -bh / 2 + r);
  s.lineTo(bw / 2, bh / 2 - r); s.quadraticCurveTo(bw / 2, bh / 2, bw / 2 - r, bh / 2);
  s.lineTo(-bw / 2 + r, bh / 2); s.quadraticCurveTo(-bw / 2, bh / 2, -bw / 2, bh / 2 - r);
  s.lineTo(-bw / 2, -bh / 2 + r); s.quadraticCurveTo(-bw / 2, -bh / 2, -bw / 2 + r, -bh / 2);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: D - 2 * BS, bevelEnabled: true, bevelThickness: BS, bevelSize: BS, bevelOffset: 0,
    bevelSegments: 1, curveSegments: 3,
  });
  g.translate(0, Y0 + H / 2, -(D - 2 * BS) / 2);
  const p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = n.getZ(i);
    let X, Y;
    if (nz > 0.5) {
      X = clamp(px(x), 3, 1020); Y = clamp(py(y), 3, 436);
    } else if (nz < -0.5) {
      X = clamp(RC[0] + (W / 2 - x) / W * 512, RC[0] + 3, RC[2] - 3);
      Y = clamp(RC[1] + 240 * (1 - (y - Y0) / H), RC[1] + 3, RC[3] - 3);
    } else if (ny >= nx) {
      X = clamp((x + W / 2) / W * 512, 3, 509); Y = clamp(RB[1] + (z + D / 2) / D * 256, RB[1] + 3, RB[3] - 3);
    } else {
      X = clamp((z + D / 2) / D * 512, 3, 509); Y = clamp(RB[1] + (1 - (y - Y0) / H) * 256, RB[1] + 3, RB[3] - 3);
    }
    setUV(g, i, X, Y);
  }
  return g;
}

function speaker(cx, which) {
  const pts = [[0.094, 0], [0.094, 0.014], [0.086, 0.014], [0.084, 0.004], [0.034, 0.012], [0.030, 0.02], [0.0005, 0.024]]
    .map(([r, h]) => new THREE.Vector2(r, h));
  const g = new THREE.LatheGeometry(pts, 20);
  g.rotateX(Math.PI / 2);
  g.translate(cx, Y0 + H / 2, FZ);
  mapRect(g, which < 0 ? RFL : RFR, 0);
  return g;
}

function limb(from, dir, len, r0, r1) {
  const g = new THREE.CylinderGeometry(r1, r0, len, 6, 1, false);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir));
  g.translate(from.x + dir.x * len / 2, from.y + dir.y * len / 2, from.z + dir.z * len / 2);
  metalUV(g);
  return g;
}

export default function make() {
  const plastic = [], metal = [];
  const add = (list, g) => list.push(g.index ? g.toNonIndexed() : g);
  const box = (w, h, d, x, y, z, sw) => {
    const g = new THREE.BoxGeometry(w, h, d);
    g.translate(x, y, z);
    swatch(g, sw);
    add(plastic, g);
    return g;
  };

  // body
  add(plastic, makeBody());

  // speakers
  add(plastic, speaker(-0.21, -1));
  add(plastic, speaker(0.21, 1));

  // cassette door, hanging open at the top from a bad hinge
  {
    const g = new THREE.BoxGeometry(0.2, 0.077, 0.008);
    g.translate(0, 0.1515, FZ + 0.004);
    frontUV(g);
    const hy = 0.113, a = 0.16;
    const m = new THREE.Matrix4().makeTranslation(0, hy, FZ)
      .multiply(new THREE.Matrix4().makeRotationX(a))
      .multiply(new THREE.Matrix4().makeTranslation(0, -hy, -FZ));
    g.applyMatrix4(m);
    add(plastic, g);
  }

  // keys: the fifth is gone, the third is stuck in
  const keySw = [2, 1, 1, 1, 1, 5];
  for (let k = 0; k < 6; k++) {
    if (k === 4) continue;
    const x = (k - 2.5) * 0.031;
    box(0.026, 0.025, 0.012, x, 0.0585, FZ + (k === 2 ? 0.002 : 0.006), keySw[k]);
  }

  // tuner needle
  box(0.0025, 0.03, 0.003, 0.02, 0.238, FZ + 0.0025, 2);

  // knobs: the right one is gone, only the shaft is left
  {
    const g = new THREE.CylinderGeometry(0.011, 0.012, 0.013, 8);
    g.rotateX(Math.PI / 2); g.translate(-0.088, 0.238, FZ + 0.0065); swatch(g, 0); add(plastic, g);
    const s = new THREE.CylinderGeometry(0.0035, 0.0035, 0.01, 6);
    s.rotateX(Math.PI / 2); s.translate(0.088, 0.238, FZ + 0.005); swatch(s, 10); add(plastic, s);
  }

  // feet
  for (const fx of [-0.27, 0.27]) for (const fz of [-0.055, 0.055]) box(0.04, 0.012, 0.04, fx, 0.006, fz, 0);

  // handle: the right end has pulled out of its hinge
  {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.2, 0.284, 0), new THREE.Vector3(-0.2, 0.322, 0),
      new THREE.Vector3(-0.15, 0.352, 0), new THREE.Vector3(0, 0.364, 0),
      new THREE.Vector3(0.15, 0.356, 0), new THREE.Vector3(0.212, 0.33, 0),
      new THREE.Vector3(0.22, 0.30, 0),
    ]);
    const g = new THREE.TubeGeometry(curve, 14, 0.0105, 5, false);
    swatch(g, 0);
    add(plastic, g);
    box(0.036, 0.014, 0.05, -0.2, 0.296, 0, 1);
    box(0.036, 0.014, 0.05, 0.2, 0.296, 0, 1);
  }

  // antenna, bent and half collapsed
  {
    const base = new THREE.Vector3(-0.285, 0.292, -0.05);
    const cy = new THREE.CylinderGeometry(0.009, 0.011, 0.014, 6);
    cy.translate(base.x, base.y + 0.007, base.z); swatch(cy, 1); add(plastic, cy);
    const d1 = new THREE.Vector3(-0.3, 1, -0.28).normalize();
    let p = base.clone().add(new THREE.Vector3(0, 0.014, 0));
    add(metal, limb(p, d1, 0.13, 0.0055, 0.0045)); p = p.clone().addScaledVector(d1, 0.13);
    add(metal, limb(p, d1, 0.12, 0.0042, 0.0034)); p = p.clone().addScaledVector(d1, 0.12);
    const d2 = new THREE.Vector3(-0.85, 0.5, 0.1).normalize();
    add(metal, limb(p, d2, 0.09, 0.0032, 0.0026)); p = p.clone().addScaledVector(d2, 0.09);
    const tip = new THREE.IcosahedronGeometry(0.0065, 0);
    tip.translate(p.x, p.y, p.z); metalUV(tip); add(metal, tip);
  }

  // snapped power cord on the ground
  {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.2, 0.07, -D / 2), new THREE.Vector3(0.2, 0.062, -0.115),
      new THREE.Vector3(0.19, 0.03, -0.145), new THREE.Vector3(0.15, 0.006, -0.17),
      new THREE.Vector3(0.1, 0.005, -0.2), new THREE.Vector3(0.06, 0.005, -0.18),
      new THREE.Vector3(0.03, 0.005, -0.21),
    ]);
    const g = new THREE.TubeGeometry(curve, 10, 0.005, 4, false);
    swatch(g, 8); add(plastic, g);
    const f = new THREE.CylinderGeometry(0.0015, 0.0035, 0.014, 4);
    f.rotateZ(Math.PI / 2); f.rotateY(-0.6); f.translate(0.02, 0.005, -0.22); swatch(f, 6); add(plastic, f);
  }

  const tex = makeTexture();
  const matP = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, metalness: 0.0 });
  const matM = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: 0.35 });
  const group = new THREE.Group();
  group.name = "boombox";
  group.add(new THREE.Mesh(mergeGeometries(plastic), matP));
  group.add(new THREE.Mesh(mergeGeometries(metal), matM));
  return group;
}
