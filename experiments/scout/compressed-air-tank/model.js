import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Compressed air tank, lying down. Axis along X, front +Z, origin on the ground under the middle.
const S = 1024;
const RB = 0.11; // body radius
const AY = 0.14; // axis height
const HL = 0.225; // half length of the straight part
const DD = 0.055; // dome depth
const SIDES = 18;
const RECT = {
  body: { x: 0, y: 0, w: 768, h: 614 },
  gauge: { x: 768, y: 0, w: 256, h: 256 },
  handle: { x: 768, y: 256, w: 256, h: 128 },
  brass: { x: 768, y: 384, w: 256, h: 128 },
  hose: { x: 768, y: 512, w: 256, h: 128 },
  foot: { x: 768, y: 640, w: 256, h: 256 },
};

function rand(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function dab(g, r, x, y, s, col, a) {
  g.fillStyle = `rgba(${col},${a})`;
  g.beginPath();
  g.ellipse(x, y, s, s * (0.5 + r() * 0.6), r() * 3.14, 0, 6.283);
  g.fill();
}
function blob(g, r, x, y, rad, fill) {
  g.beginPath();
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * 6.283, rr = rad * (0.6 + r() * 0.7);
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * 0.8;
    k ? g.lineTo(px, py) : g.moveTo(px, py);
  }
  g.closePath();
  g.fillStyle = fill;
  g.fill();
}
const pick = (r, a) => a[(r() * a.length) | 0];
const RUSTS = ["70,32,14", "96,48,22", "120,62,28", "84,40,18"];

// ---------- profile of the body ----------
function bodyProfile() {
  const L = [];
  for (const t of [0, 0.55, 1.05, 1.35]) L.push([RB * Math.sin(t), -(HL + DD * Math.cos(t))]);
  L.push([RB + 0.005, -0.226], [RB + 0.005, -0.219], [RB, -0.213]);
  const pts = L.slice();
  for (let k = 0; k < 8; k++) pts.push([RB, -0.175 + k * 0.05]);
  for (let i = L.length - 1; i >= 0; i--) pts.push([L[i][0], -L[i][1]]);
  const cum = [0];
  for (let j = 1; j < pts.length; j++)
    cum.push(cum[j - 1] + Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]));
  return { pts, cum, total: cum[cum.length - 1] };
}
const PROF = bodyProfile();
function tOfY(y) {
  const { pts, cum, total } = PROF;
  for (let j = 1; j < pts.length; j++) {
    if (y <= pts[j][1] + 1e-9) {
      const f = (y - pts[j - 1][1]) / (pts[j][1] - pts[j - 1][1] || 1);
      return (cum[j - 1] + f * (cum[j] - cum[j - 1])) / total;
    }
  }
  return 1;
}

// ---------- texture ----------
function paintBody(g) {
  const W = 768, H = 614, r = rand(7);
  const yPx = (y) => tOfY(y) * H;
  const wrap = (fn) => { for (const dx of [-W, 0, W]) { g.save(); g.translate(dx, 0); fn(); g.restore(); } };
  const noise = (x) => 0.5 + 0.25 * Math.sin(x * 0.05) + 0.25 * Math.sin(x * 0.13 + 1);
  g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip();
  // 1 base, faded by the sun on top, darker below
  for (let x = 0; x < W; x++) {
    const sun = 0.5 + 0.5 * Math.cos(((x / W) - 0.75) * 6.2832);
    g.fillStyle = `rgb(${Math.round(98 + sun * 58)},${Math.round(30 + sun * 36)},${Math.round(26 + sun * 30)})`;
    g.fillRect(x, 0, 1, H);
  }
  const blots = ["196,120,100", "48,18,16", "130,98,70", "170,70,56", "70,40,30"];
  for (let i = 0; i < 90; i++) {
    const x = r() * W, y = r() * H, rad = 25 + r() * 95, c = pick(r, blots), a = 0.05 + r() * 0.1;
    wrap(() => {
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    });
  }
  // 2 grain
  for (let i = 0; i < 22000; i++) {
    const x = r() * W, y = r() * H, s = 1 + ((r() * 3) | 0);
    g.fillStyle = r() < 0.5 ? `rgba(235,190,170,${0.06 + r() * 0.2})` : `rgba(10,4,2,${0.08 + r() * 0.25})`;
    g.fillRect(x, y, s, s * (r() < 0.3 ? 2 : 1));
  }
  // warning label on the front, above the axis; art is transposed to follow the tank's length
  g.save(); g.translate(683, 130); g.transform(0, 1, 1, 0, 0, 0);
  g.fillStyle = "#cdc5a6"; g.fillRect(0, 0, 172, 77);
  g.fillStyle = "#7a1d16"; g.fillRect(0, 0, 172, 17);
  g.fillStyle = "#e6dcc0"; g.font = "bold 12px sans-serif"; g.textBaseline = "middle"; g.fillText("WARNING", 8, 9);
  g.fillText("AIR RECEIVER", 92, 9);
  g.fillStyle = "#2a2620"; g.font = "bold 16px sans-serif"; g.fillText("COMPRESSED AIR", 8, 33);
  g.font = "bold 11px sans-serif"; g.fillText("MAX 150 PSI / 1000 kPa", 8, 50);
  g.font = "9px sans-serif"; g.fillText("DRAIN DAILY. BLEED BEFORE MOVING.", 8, 66);
  // bleached and torn
  for (let i = 0; i < 40; i++) dab(g, r, r() * 172, r() * 77, 3 + r() * 9, "220,205,170", 0.08 + r() * 0.1);
  for (let i = 0; i < 28; i++) { const x = r() < 0.5 ? r() * 172 : 140 + r() * 32, y = r() * 77; blob(g, r, x, y, 3 + r() * 9, `rgba(${r() < 0.5 ? "96,38,24" : "120,56,38"},0.9)`); }
  g.fillStyle = "rgba(100,40,28,0.95)";
  g.beginPath(); g.moveTo(172, 40); g.lineTo(150, 77); g.lineTo(172, 77); g.fill();
  g.strokeStyle = "rgba(230,215,190,0.7)"; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(172, 40); g.lineTo(158, 56); g.lineTo(150, 77); g.stroke();
  g.restore();
  // 3 grime
  for (let x = 0; x < W; x++) {
    const d = Math.abs(x / W - 0.25), a = Math.max(0, 1 - d / 0.2);
    if (a > 0) { g.fillStyle = `rgba(30,22,16,${a * a * 0.5})`; g.fillRect(x, 0, 1, H); }
  }
  for (let i = 0; i < 900; i++) dab(g, r, W * (0.04 + r() * 0.42), r() * H, 5 + r() * 16, "40,28,18", 0.05 + r() * 0.1);
  const welds = [yPx(-0.2225), yPx(0.2225)];
  const feet = [yPx(-0.14), yPx(0.14)];
  for (const wy of welds) {
    for (let i = 0; i < 1100; i++) dab(g, r, r() * W, wy + (r() - 0.5) * 46 * r(), 2 + r() * 7, "28,18,12", 0.05 + r() * 0.1);
  }
  for (let i = 0; i < 500; i++) dab(g, r, r() * W, H - r() * 90, 3 + r() * 10, "20,14,10", 0.08 + r() * 0.12); // oil near the fittings
  // 4+5 worn welds, bare steel, rust
  for (const wy of welds) {
    for (let i = 0; i < 1300; i++) {
      const x = r() * W; if (noise(x) < 0.4) continue;
      dab(g, r, x, wy + (r() - 0.5) * 14, 1 + r() * 3.5, r() < 0.5 ? "128,122,114" : "96,92,88", 0.25 + r() * 0.4);
    }
    for (let i = 0; i < 2000; i++) {
      const x = r() * W, k = Math.abs(Math.sin(x * 0.031) + Math.sin(x * 0.077 + 2));
      dab(g, r, x, wy + (r() - 0.5) * (16 + k * 14), 1 + r() * 3.5, r() < 0.08 ? "176,96,44" : pick(r, RUSTS), 0.2 + r() * 0.35);
    }
  }
  // feet and underside: mostly rust
  for (const fy of feet) {
    for (let i = 0; i < 1300; i++) {
      const x = W * 0.25 + (r() - 0.5) * 150 * (0.4 + r()), y = fy + (r() - 0.5) * 80 * (0.3 + r());
      dab(g, r, x, y, 1 + r() * 4, r() < 0.07 ? "176,96,44" : pick(r, RUSTS), 0.2 + r() * 0.4);
    }
  }
  // scraped and dented spot on the front-low side
  const dy = yPx(-0.12);
  for (let i = 0; i < 900; i++) {
    const x = 55 + (r() - 0.5) * 120, y = dy + (r() - 0.5) * 100;
    const d = Math.hypot((x - 55) / 60, (y - dy) / 50); if (d > 1) continue;
    const q = r();
    dab(g, r, x, y, 1 + r() * 3.5, q < 0.45 ? "120,114,106" : q < 0.9 ? pick(r, RUSTS) : "40,36,32", 0.25 + r() * 0.4);
  }
  // chips, with a pale lifted edge and rust inside
  const chipSpots = [];
  for (let i = 0; i < 95; i++) {
    const kind = r();
    let x, y;
    if (kind < 0.35) { x = W * (0.05 + r() * 0.4); y = r() * H; }
    else if (kind < 0.7) { x = r() * W; y = pick(r, welds) + (r() - 0.5) * 40; }
    else if (kind < 0.85) { x = W * (0.7 + r() * 0.1); y = pick(r, [yPx(-0.2), yPx(0.2)]) + (r() - 0.5) * 40; }
    else { x = r() * W; y = r() * H; }
    chipSpots.push([x, y]);
    const rad = 3 + r() * 9;
    blob(g, r, x, y, rad * 1.2, "rgba(205,175,155,0.35)");
    blob(g, r, x, y, rad, "rgba(84,42,20,0.85)");
    for (let k = 0; k < 6; k++) dab(g, r, x + (r() - 0.5) * rad, y + (r() - 0.5) * rad, 1 + r() * 2, r() < 0.3 ? "176,96,44" : "120,62,28", 0.4);
  }
  // rust runs from every weld, chip and fitting
  const srcs = [...welds, yPx(-0.2), yPx(0.2), yPx(-0.14), yPx(0.14), yPx(0.26)];
  for (let k = 0; k < 130; k++) {
    let x0, y0;
    if (k < 60) { y0 = pick(r, srcs) + (r() - 0.5) * 30; x0 = W * (0.5 + r() * 0.45); }
    else { const c = chipSpots[(r() * chipSpots.length) | 0]; x0 = c[0]; y0 = c[1]; }
    const dir = (x0 / W) < 0.75 && (x0 / W) > 0.25 ? -1 : (x0 / W) >= 0.75 ? 1 : 1;
    const len = 40 + r() * 200 * (r() < 0.2 ? 1.6 : 1), wid = 1 + r() * 2.5;
    for (let d = 0; d < len; d += 1.5) {
      const a = 0.42 * Math.pow(1 - d / len, 1.3) * (0.5 + r() * 0.5);
      const x = (((x0 + dir * d) % W) + W) % W;
      dab(g, r, x, y0 + Math.sin(d * 0.08 + k) * 1.2, wid * (0.6 + r() * 0.6), "88,44,20", a);
    }
  }
  // 6 scratches, mostly low and on the dragged side
  for (let i = 0; i < 190; i++) {
    const x = r() < 0.75 ? W * (0.02 + r() * 0.45) : r() * W, y = r() * H;
    const ang = r() < 0.7 ? (r() - 0.5) * 0.5 + Math.PI / 2 : r() * 6.283, len = 8 + r() * 34;
    g.strokeStyle = r() < 0.5 ? `rgba(215,195,175,${0.2 + r() * 0.25})` : `rgba(18,10,8,${0.25 + r() * 0.3})`;
    g.lineWidth = 0.7 + r() * 0.9;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len); g.stroke();
  }
  // final fine grain
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = r() < 0.5 ? `rgba(240,210,190,${0.05 + r() * 0.1})` : `rgba(0,0,0,${0.06 + r() * 0.12})`;
    g.fillRect(r() * W, r() * H, 1 + ((r() * 2) | 0), 1 + ((r() * 2) | 0));
  }
  g.restore();
}

function begin(g, rc) { g.save(); g.beginPath(); g.rect(rc.x, rc.y, rc.w, rc.h); g.clip(); }
function basePart(g, rc, base, r, blotCols, specks) {
  g.fillStyle = `rgb(${base})`; g.fillRect(rc.x, rc.y, rc.w, rc.h);
  for (let i = 0; i < 40; i++) {
    const x = rc.x + r() * rc.w, y = rc.y + r() * rc.h, rad = 12 + r() * 40, c = pick(r, blotCols), a = 0.08 + r() * 0.14;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let i = 0; i < specks; i++) {
    g.fillStyle = r() < 0.5 ? `rgba(230,200,180,${0.06 + r() * 0.2})` : `rgba(8,4,2,${0.08 + r() * 0.25})`;
    g.fillRect(rc.x + r() * rc.w, rc.y + r() * rc.h, 1 + ((r() * 2) | 0), 1 + ((r() * 2) | 0));
  }
}

function paintHandle(g) {
  const rc = RECT.handle, r = rand(21); begin(g, rc);
  basePart(g, rc, "112,34,28", r, ["170,80,60", "50,18,14", "100,70,50"], 6000);
  // bare worn steel where the hand grips, in the middle
  for (let i = 0; i < 1500; i++) dab(g, r, rc.x + r() * rc.w, rc.y + 40 + r() * 48, 1 + r() * 3.5, r() < 0.6 ? "132,126,118" : "92,88,84", 0.25 + r() * 0.4);
  // rust at both ends and in chips
  for (let i = 0; i < 2200; i++) {
    const y = rc.y + (r() < 0.5 ? r() * r() * 46 : rc.h - r() * r() * 46);
    dab(g, r, rc.x + r() * rc.w, y, 1 + r() * 3.5, r() < 0.08 ? "176,96,44" : pick(r, RUSTS), 0.25 + r() * 0.4);
  }
  for (let i = 0; i < 20; i++) { const x = rc.x + r() * rc.w, y = rc.y + r() * rc.h; blob(g, r, x, y, 2 + r() * 5, "rgba(88,42,20,0.8)"); }
  for (let i = 0; i < 40; i++) {
    const x = rc.x + r() * rc.w, y = rc.y + r() * rc.h;
    g.strokeStyle = r() < 0.5 ? "rgba(210,190,170,0.35)" : "rgba(15,8,6,0.4)"; g.lineWidth = 0.8;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 12, y + (r() - 0.5) * 12); g.stroke();
  }
  g.restore();
}
function paintBrass(g) {
  const rc = RECT.brass, r = rand(33); begin(g, rc);
  basePart(g, rc, "142,112,56", r, ["80,86,52", "30,26,18", "176,150,84"], 5000);
  for (let i = 0; i < 700; i++) dab(g, r, rc.x + r() * rc.w, rc.y + r() * rc.h, 2 + r() * 8, r() < 0.5 ? "40,52,34" : "22,18,12", 0.1 + r() * 0.15);
  for (let i = 0; i < 400; i++) dab(g, r, rc.x + r() * rc.w, rc.y + r() * rc.h, 1 + r() * 3, pick(r, RUSTS), 0.2 + r() * 0.3);
  g.restore();
}
function paintHose(g) {
  const rc = RECT.hose, r = rand(45); begin(g, rc);
  basePart(g, rc, "30,30,32", r, ["70,70,72", "10,10,10", "90,86,80"], 5000);
  g.strokeStyle = "rgba(120,120,116,0.35)"; g.lineWidth = 1;
  for (let i = 0; i < 70; i++) { const x = rc.x + r() * rc.w, y = rc.y + r() * rc.h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 14, y + (r() - 0.5) * 4); g.stroke(); }
  for (let i = 0; i < 300; i++) dab(g, r, rc.x + r() * rc.w, rc.y + r() * rc.h, 2 + r() * 8, "110,100,88", 0.05 + r() * 0.08);
  g.restore();
}
function paintFoot(g) {
  const rc = RECT.foot, r = rand(57); begin(g, rc);
  basePart(g, rc, "88,40,28", r, ["60,26,16", "130,64,30", "36,26,20"], 9000);
  for (let i = 0; i < 3500; i++) dab(g, r, rc.x + r() * rc.w, rc.y + r() * rc.h, 1 + r() * 4, r() < 0.08 ? "176,96,44" : pick(r, RUSTS), 0.2 + r() * 0.4);
  for (let i = 0; i < 500; i++) dab(g, r, rc.x + r() * rc.w, rc.y + r() * rc.h, 3 + r() * 10, "24,18,12", 0.08 + r() * 0.1);
  g.restore();
}
function paintGauge(g) {
  const rc = RECT.gauge, r = rand(63), c = 128;
  g.save(); g.translate(rc.x, rc.y);
  const gr = g.createRadialGradient(c, c, 10, c, c, 128);
  gr.addColorStop(0, "#d9d2bb"); gr.addColorStop(0.75, "#b9ae8e"); gr.addColorStop(1, "#5e533c");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  const pol = (f, rad) => { const a = ((225 - f * 270) * Math.PI) / 180; return [c + Math.cos(a) * rad, c - Math.sin(a) * rad]; };
  // red zone
  g.strokeStyle = "rgba(150,30,22,0.85)"; g.lineWidth = 8; g.beginPath();
  for (let k = 0; k <= 12; k++) { const p = pol(0.8 + 0.2 * (k / 12), 92); k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }
  g.stroke();
  g.strokeStyle = "#2a251c"; g.fillStyle = "#2a251c"; g.font = "bold 15px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  for (let k = 0; k <= 40; k++) {
    const major = k % 10 === 0, a = pol(k / 40, 104), b = pol(k / 40, major ? 84 : 94);
    g.lineWidth = major ? 3 : 1.5; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
    if (major) { const t = pol(k / 40, 66); g.fillText(String(k * 5), t[0], t[1]); }
  }
  g.font = "bold 14px sans-serif"; g.fillText("PSI", c, c + 44);
  g.font = "9px sans-serif"; g.fillText("AIR", c, c - 30);
  // needle
  const n = pol(0.1, 80), t = pol(0.1 + 0.5, 22);
  g.strokeStyle = "#1c1814"; g.lineWidth = 4; g.beginPath(); g.moveTo(t[0], t[1]); g.lineTo(n[0], n[1]); g.stroke();
  g.fillStyle = "#1c1814"; g.beginPath(); g.arc(c, c, 9, 0, 6.283); g.fill();
  // dirt
  for (let i = 0; i < 700; i++) dab(g, r, r() * 256, r() * 256, 2 + r() * 9, r() < 0.6 ? "60,48,30" : "30,24,18", 0.05 + r() * 0.1);
  for (let i = 0; i < 4000; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,250,230,0.12)" : "rgba(0,0,0,0.12)"; g.fillRect(r() * 256, r() * 256, 1 + ((r() * 2) | 0), 1); }
  // cracked, hazy glass
  const cx = 150, cy = 100;
  const haze = g.createRadialGradient(cx, cy, 0, cx, cy, 70); haze.addColorStop(0, "rgba(240,238,228,0.45)"); haze.addColorStop(1, "rgba(240,238,228,0)");
  g.fillStyle = haze; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 9; k++) {
    let x = cx, y = cy, a = (k / 9) * 6.283 + r() * 0.4;
    g.strokeStyle = "rgba(250,250,245,0.85)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y);
    for (let s = 0; s < 5; s++) { a += (r() - 0.5) * 0.6; x += Math.cos(a) * (14 + r() * 22); y += Math.sin(a) * (14 + r() * 22); g.lineTo(x, y); }
    g.stroke();
    g.strokeStyle = "rgba(30,26,20,0.4)"; g.lineWidth = 0.8; g.stroke();
  }
  g.restore();
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  g.fillStyle = "#3a2a22"; g.fillRect(0, 0, S, S);
  paintBody(g); paintGauge(g); paintHandle(g); paintBrass(g); paintHose(g); paintFoot(g);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---------- geometry helpers ----------
function remap(geo, rc, inset = 3) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    uv.setXY(i, (rc.x + inset + u * (rc.w - 2 * inset)) / S, 1 - (rc.y + inset + (1 - v) * (rc.h - 2 * inset)) / S);
  }
  return geo;
}
function tube(points, radius, sides, ref, capEnd) {
  const n = points.length, pos = [], nor = [], uv = [], idx = [];
  const ring = sides + 1;
  for (let i = 0; i < n; i++) {
    const T = points[Math.min(i + 1, n - 1)].clone().sub(points[Math.max(i - 1, 0)]).normalize();
    const N = new THREE.Vector3().crossVectors(T, ref).normalize();
    const B = new THREE.Vector3().crossVectors(T, N).normalize();
    for (let s = 0; s <= sides; s++) {
      const a = (s / sides) * Math.PI * 2;
      const d = N.clone().multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a));
      const p = points[i].clone().addScaledVector(d, radius);
      pos.push(p.x, p.y, p.z); nor.push(d.x, d.y, d.z); uv.push(s / sides, i / (n - 1));
    }
  }
  for (let i = 0; i < n - 1; i++) for (let s = 0; s < sides; s++) {
    const a = i * ring + s, b = a + 1, c = a + ring + 1, d = a + ring;
    idx.push(a, b, d, b, c, d);
  }
  // fix winding against the analytic normal
  const p0 = new THREE.Vector3(pos[idx[0] * 3], pos[idx[0] * 3 + 1], pos[idx[0] * 3 + 2]);
  const p1 = new THREE.Vector3(pos[idx[1] * 3], pos[idx[1] * 3 + 1], pos[idx[1] * 3 + 2]);
  const p2 = new THREE.Vector3(pos[idx[2] * 3], pos[idx[2] * 3 + 1], pos[idx[2] * 3 + 2]);
  const fn = new THREE.Vector3().crossVectors(p1.clone().sub(p0), p2.clone().sub(p0));
  const vn = new THREE.Vector3(nor[idx[0] * 3], nor[idx[0] * 3 + 1], nor[idx[0] * 3 + 2]);
  const flip = fn.dot(vn) < 0;
  if (flip) for (let k = 0; k < idx.length; k += 3) { const t = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = t; }
  if (capEnd) {
    const last = points[n - 1], T = last.clone().sub(points[n - 2]).normalize();
    const ci = pos.length / 3;
    pos.push(last.x, last.y, last.z); nor.push(T.x, T.y, T.z); uv.push(0.5, 0.5);
    for (let s = 0; s < sides; s++) {
      const a = (n - 1) * ring + s, b = a + 1;
      // reuse ring positions with cap normals via new vertices
      const base = pos.length / 3;
      for (const q of [a, b]) { pos.push(pos[q * 3], pos[q * 3 + 1], pos[q * 3 + 2]); nor.push(T.x, T.y, T.z); uv.push(0.5, 0.5); }
      idx.push(ci, base, base + 1);
    }
    // orient the cap outward
    const tri = idx.length - sides * 3;
    const q0 = new THREE.Vector3(pos[idx[tri] * 3], pos[idx[tri] * 3 + 1], pos[idx[tri] * 3 + 2]);
    const q1 = new THREE.Vector3(pos[idx[tri + 1] * 3], pos[idx[tri + 1] * 3 + 1], pos[idx[tri + 1] * 3 + 2]);
    const q2 = new THREE.Vector3(pos[idx[tri + 2] * 3], pos[idx[tri + 2] * 3 + 1], pos[idx[tri + 2] * 3 + 2]);
    if (new THREE.Vector3().crossVectors(q1.clone().sub(q0), q2.clone().sub(q0)).dot(T) < 0)
      for (let k = tri; k < idx.length; k += 3) { const t = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = t; }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  return geo;
}

function buildBody() {
  const P = PROF.pts.length;
  const geo = new THREE.LatheGeometry(PROF.pts.map((p) => new THREE.Vector2(p[0], p[1])), SIDES);
  const uv = geo.attributes.uv;
  for (let i = 0; i <= SIDES; i++) for (let j = 0; j < P; j++) {
    const t = PROF.cum[j] / PROF.total;
    uv.setXY(i * P + j, (i / SIDES) * (768 / S), 1 - (t * 614) / S);
  }
  geo.rotateZ(-Math.PI / 2);
  geo.translate(0, AY, 0);
  // dent low on the front, near the left end
  const pos = geo.attributes.position;
  const c = new THREE.Vector3(-0.12, AY - 0.046, 0.1), rad = 0.065, depth = 0.016;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const d = v.distanceTo(c);
    if (d < rad) {
      const f = 0.5 * (1 + Math.cos((Math.PI * d) / rad));
      const dir = new THREE.Vector3(0, v.y - AY, v.z); const l = dir.length();
      if (l > 1e-6) { dir.divideScalar(l); v.addScaledVector(dir, -depth * f); pos.setXYZ(i, v.x, v.y, v.z); }
    }
  }
  geo.computeVertexNormals();
  const nrm = geo.attributes.normal;
  for (let j = 0; j < P; j++) {
    const a = j, b = SIDES * P + j;
    const nx = nrm.getX(a) + nrm.getX(b), ny = nrm.getY(a) + nrm.getY(b), nz = nrm.getZ(a) + nrm.getZ(b);
    const l = Math.hypot(nx, ny, nz) || 1;
    nrm.setXYZ(a, nx / l, ny / l, nz / l); nrm.setXYZ(b, nx / l, ny / l, nz / l);
  }
  for (let i = 0; i <= SIDES; i++) {
    nrm.setXYZ(i * P, -1, 0, 0);
    nrm.setXYZ(i * P + P - 1, 1, 0, 0);
  }
  return geo;
}

export default function make() {
  const parts = [buildBody()];
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const GX = 0.315; // fittings column

  // handle, arched end to end, bent down and askew toward the valve end
  const hp = [[-0.2, 0.243], [-0.186, 0.278], [-0.158, 0.293], [-0.08, 0.293], [0, 0.293], [0.08, 0.293], [0.158, 0.293], [0.186, 0.278], [0.2, 0.243]];
  const hpts = hp.map(([x, y]) => { const s = Math.pow(Math.max(0, (x + 0.03) / 0.23), 1.6); return V(x, y - 0.013 * s, 0.02 * s); });
  parts.push(remap(tube(hpts, 0.007, 7, V(0, 0, 1), false), RECT.handle));
  for (const x of [-0.2, 0.2]) parts.push(remap(new THREE.BoxGeometry(0.035, 0.012, 0.05).translate(x, 0.2525, 0), RECT.handle));

  // feet
  for (const x of [-0.14, 0.14]) {
    const f = new THREE.CylinderGeometry(0.03, 0.046, 0.058, 4, 1);
    f.rotateY(Math.PI / 4); f.scale(1, 1, 2.4); f.translate(x, 0.029, 0);
    parts.push(remap(f, RECT.foot));
  }

  // valve end: stub, hex nut, tee, gauge, valve, hose
  parts.push(remap(new THREE.CylinderGeometry(0.017, 0.017, 0.05, 8).rotateZ(-Math.PI / 2).translate(0.295, AY, 0), RECT.brass));
  parts.push(remap(new THREE.CylinderGeometry(0.024, 0.024, 0.012, 6).rotateZ(-Math.PI / 2).translate(0.283, AY, 0), RECT.brass));
  parts.push(remap(new THREE.CylinderGeometry(0.016, 0.016, 0.05, 8).translate(GX, AY, 0), RECT.brass));
  parts.push(remap(new THREE.CylinderGeometry(0.01, 0.01, 0.05, 6).rotateX(Math.PI / 2).translate(GX, AY, 0.03), RECT.brass));
  // gauge
  parts.push(remap(new THREE.CylinderGeometry(0.031, 0.031, 0.02, 12).rotateX(Math.PI / 2).translate(GX, AY, 0.058), RECT.brass));
  parts.push(remap(new THREE.RingGeometry(0.026, 0.0335, 12).translate(GX, AY, 0.0695), RECT.brass, 40));
  parts.push(remap(new THREE.CircleGeometry(0.027, 16).translate(GX, AY, 0.0688), RECT.gauge, 0));
  // valve with a hand wheel
  parts.push(remap(new THREE.CylinderGeometry(0.007, 0.007, 0.05, 6).translate(GX, 0.19, 0), RECT.brass));
  parts.push(remap(new THREE.CylinderGeometry(0.022, 0.022, 0.005, 8).translate(GX, 0.213, 0), RECT.handle));
  // hose nipple, clamp, and a hose cut a hand's length from the fitting
  parts.push(remap(new THREE.CylinderGeometry(0.009, 0.009, 0.042, 6).rotateX(Math.PI / 2).translate(GX, AY, -0.024), RECT.brass));
  parts.push(remap(new THREE.CylinderGeometry(0.0125, 0.0125, 0.008, 8).rotateX(Math.PI / 2).translate(GX, AY, -0.05), RECT.brass));
  const hose = [V(GX, AY, -0.046), V(GX, 0.136, -0.07), V(GX - 0.001, 0.12, -0.092), V(GX - 0.004, 0.096, -0.1), V(GX - 0.008, 0.074, -0.103)];
  parts.push(remap(tube(hose, 0.008, 8, V(1, 0, 0), true), RECT.hose));

  const geo = mergeGeometries(parts, false);
  geo.translate(-0.0225, 0, 0); // centre the whole thing, fittings included
  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.82, metalness: 0.2, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = mesh.receiveShadow = true;
  const group = new THREE.Group();
  group.name = "compressed air tank";
  group.add(mesh);
  return group;
}
