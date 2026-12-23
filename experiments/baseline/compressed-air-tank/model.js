import * as THREE from "three";

// Baseline of the compressed air tank: the same domed tank lying on two feet, its raised welds, dent, bent handle,
// brass valve with hand wheel, gauge, cut hose, label and rust, on fewer corners.

const GAUGE_R = 0.0325;    // the rim
const GAUGE_FACE = 0.027;
const S = 1024;
const RB = 0.11; // body radius
const AY = 0.14; // axis height
const HL = 0.225; // half length of the straight part
const DD = 0.055; // dome depth
const SRC_SIDES = 18;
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

function paintGaugeAndRim(g) {
  const rc = RECT.gauge, face = document.createElement("canvas");
  face.width = face.height = 256;
  const f = face.getContext("2d");
  f.translate(-rc.x, -rc.y); paintGauge(f);
  g.save(); g.beginPath(); g.rect(rc.x, rc.y, rc.w, rc.h); g.clip();
  g.drawImage(g.canvas, RECT.brass.x, RECT.brass.y, RECT.brass.w, RECT.brass.h, rc.x, rc.y, rc.w, rc.h);
  const c = rc.x + 128, m = rc.y + 128, R = 128 * GAUGE_FACE / GAUGE_R;
  g.save(); g.beginPath(); g.arc(c, m, R, 0, 6.283); g.clip(); g.drawImage(face, c - R, m - R, 2 * R, 2 * R); g.restore();
  // the rim stood a hair proud: a dark line inside it and a light one on it
  g.lineWidth = 3; g.strokeStyle = "rgba(20,14,6,0.55)"; g.beginPath(); g.arc(c, m, R + 1, 0, 6.283); g.stroke();
  g.lineWidth = 2.5; g.strokeStyle = "rgba(240,215,150,0.35)"; g.beginPath(); g.arc(c, m, R + 6, 2.2, 5.2); g.stroke();
  g.restore();
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  g.fillStyle = "#3a2a22"; g.fillRect(0, 0, S, S);
  paintBody(g); paintHandle(g); paintBrass(g); paintGaugeAndRim(g); paintHose(g); paintFoot(g);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}


// ---------- the detailed tank, to put corners on and take shading from ----------

const TAU = Math.PI * 2;
// the lathe of the detailed model: 18 columns, one row for each profile point, the dent pushed in
function sourceTank() {
  const P = PROF.pts.length, N = SRC_SIDES;
  const geo = new THREE.LatheGeometry(PROF.pts.map((p) => new THREE.Vector2(p[0], p[1])), N);
  geo.rotateZ(-Math.PI / 2); geo.translate(0, AY, 0);
  const pos = geo.attributes.position;
  const c = new THREE.Vector3(-0.12, AY - 0.046, 0.1), rad = 0.065, depth = 0.016, v = new THREE.Vector3();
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
  const at = (attr, i, j) => new THREE.Vector3().fromBufferAttribute(attr, i * P + j);
  const normal = (i, j) => {
    if (j === 0) return new THREE.Vector3(-1, 0, 0);
    if (j === P - 1) return new THREE.Vector3(1, 0, 0);
    const n = at(nrm, i % N, j);
    if (i % N === 0) n.add(at(nrm, N, j));
    return n.normalize();
  };
  // phi: angle round the axis (0 at the front, growing downward); row: profile row, may be between two
  const sample = (phi, row) => {
    const f = (((phi / TAU) % 1) + 1) % 1 * N, i = Math.floor(f), t = f - i, j = Math.min(P - 2, Math.floor(row)), s = row - j;
    const mix = (get) => get(i, j).multiplyScalar((1 - t) * (1 - s)).addScaledVector(get(i + 1, j), t * (1 - s))
      .addScaledVector(get(i, j + 1), (1 - t) * s).addScaledVector(get(i + 1, j + 1), t * s);
    return { p: mix((a, b) => at(pos, a % N, b)), n: mix(normal).normalize() };
  };
  // the row (with a fraction) at a place along the axis, on the straight wall
  const rowAt = (x) => { let j = 1; while (j < P - 2 && PROF.pts[j + 1][1] < x) j++; return j + (x - PROF.pts[j][1]) / (PROF.pts[j + 1][1] - PROF.pts[j][1]); };
  return { sample, rowAt, P };
}

// ---------- building ----------

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const GX = 0.315; // fittings column

function builder() {
  let pos = [], nrm = [], uv = [], idx = [];
  const add = (p, n, u, v) => { pos.push(p.x, p.y, p.z); nrm.push(n.x, n.y, n.z); uv.push(u, v); return pos.length / 3 - 1; };
  const tri = (a, b, c) => idx.push(a, b, c);
  // a place inside one patch of the texture: u and v run 0 to 1, v upward
  const at = (rc, u, v, inset = 3) => [(rc.x + inset + u * (rc.w - 2 * inset)) / S, 1 - (rc.y + inset + (1 - v) * (rc.h - 2 * inset)) / S];
  const take = () => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    pos = []; nrm = []; uv = []; idx = [];
    return geo;
  };
  // a flat polygon, corners counter-clockwise seen from outside, given with their picture places
  const face = (pts, uvs, normal) => {
    const n = normal || new THREE.Vector3().crossVectors(pts[1].clone().sub(pts[0]), pts[2].clone().sub(pts[0])).normalize();
    const ids = pts.map((p, k) => add(p, n, uvs[k][0], uvs[k][1]));
    let lo = 0, hi = ids.length - 1;
    while (hi - lo > 1) { tri(ids[lo], ids[lo + 1], ids[hi]); lo++; if (hi - lo > 1) { tri(ids[lo], ids[hi - 1], ids[hi]); hi--; } }
  };
  // a round post from a to b, n sides, each end capped or left open (where it is buried)
  const post = (a, b, r, n, rc, { caps = [false, false], turn = 0, lean = 0.3, inset = 3 } = {}) => {
    const axis = b.clone().sub(a).normalize();
    const side = new THREE.Vector3().crossVectors(axis, Math.abs(axis.y) > 0.9 ? V(0, 0, 1) : V(0, 1, 0)).normalize();
    const up = new THREE.Vector3().crossVectors(axis, side);
    const dir = (k) => { const t = turn + (k / n) * TAU; return side.clone().multiplyScalar(Math.cos(t)).addScaledVector(up, Math.sin(t)); };
    for (let k = 0; k < n; k++) {
      const flat = dir(k + 0.5);
      const ids = [[a, k, 0], [a, k + 1, 0], [b, k + 1, 1], [b, k, 1]].map(([p, j, v]) => add(p.clone().addScaledVector(dir(j), r), dir(j).lerp(flat, lean).normalize(), ...at(rc, j / n, v, inset)));
      tri(ids[0], ids[1], ids[2]); tri(ids[0], ids[2], ids[3]);
    }
    [a, b].forEach((p, e) => {
      if (!caps[e]) return;
      const order = Array.from({ length: n }, (_, k) => (e ? k : n - 1 - k));
      face(order.map((k) => p.clone().addScaledVector(dir(k), r)),
        order.map((k) => { const t = turn + (k / n) * TAU; return at(rc, 0.5 + 0.5 * Math.cos(t), 0.5 + 0.5 * Math.sin(t) * (e ? 1 : -1), inset); }),
        axis.clone().multiplyScalar(e ? 1 : -1));
    });
  };
  // a three-sided tube along a path, the bends cut on the slant; its flat face turns to `ref`
  const wire = (path, R, ref, rc, { capEnd = false, lean = 0.4, turn = -Math.PI / 2 } = {}) => {
    const n = path.length;
    const rings = path.map((p, i) => {
      const before = i ? p.clone().sub(path[i - 1]).normalize() : null, after = i < n - 1 ? path[i + 1].clone().sub(p).normalize() : null;
      const T = (before || after).clone().add(after || before).normalize();
      const N = new THREE.Vector3().crossVectors(T, ref).normalize(), B = new THREE.Vector3().crossVectors(T, N).normalize();
      const stretch = before && after ? Math.min(1.35, 1 / Math.cos(before.angleTo(after) / 2)) : 1;
      // which way the path turns here: the cut is stretched only along that
      const bend = before && after ? after.clone().sub(before).normalize() : V(0, 0, 0);
      return [0, 1, 2].map((k) => {
        const t = (k / 3) * TAU + turn, d = N.clone().multiplyScalar(Math.cos(t)).addScaledVector(B, Math.sin(t));
        const off = d.clone().multiplyScalar(R); off.addScaledVector(bend, off.dot(bend) * (stretch - 1));
        return { p: p.clone().add(off), d, N, B };
      });
    });
    for (let k = 0; k < 3; k++) {
      const mid = ((k + 0.5) / 3) * TAU + turn;
      const ids = rings.map((r, i) => [0, 1].map((e) => {
        const c = r[(k + e) % 3], flat = c.N.clone().multiplyScalar(Math.cos(mid)).addScaledVector(c.B, Math.sin(mid));
        return add(c.p, c.d.clone().lerp(flat, lean).normalize(), ...at(rc, (k + e) / 3, i / (n - 1)));
      }));
      for (let i = 0; i < n - 1; i++) { tri(ids[i][0], ids[i][1], ids[i + 1][1]); tri(ids[i][0], ids[i + 1][1], ids[i + 1][0]); }
    }
    if (capEnd) face(rings[n - 1].map((c) => c.p), [at(rc, 0.3, 0.3), at(rc, 0.7, 0.3), at(rc, 0.5, 0.7)], path[n - 1].clone().sub(path[n - 2]).normalize());
  };
  return { add, tri, at, take, face, post, wire };
}

export default function make(step) {
  const under = step === "under";
  const SIDES = under ? 10 : 12;
  const B = builder(), src = sourceTank();
  const material = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.82, metalness: 0.2, side: THREE.DoubleSide });
  const group = new THREE.Group();
  group.name = "compressed air tank";
  const part = (name) => { const geo = B.take(); geo.translate(-0.0225, 0, 0); const m = new THREE.Mesh(geo, material); m.name = name; group.add(m); };

  /* ---------- the tank ---------- */
  // columns start at the front, where the picture wraps round, so one falls on the dent; a polygon stands a little outside the circle, so its average width stays the same
  const PHI = 0, grow = 0.5 + 0.5 * (Math.PI / SIDES) / Math.sin(Math.PI / SIDES);
  const P = src.P, len = PROF.cum;
  // where a point of the body sits in the picture: by its distance along the profile
  const vOf = (row) => { const j = Math.min(P - 2, Math.floor(row)), s = row - j; return 1 - ((len[j] + (len[j + 1] - len[j]) * s) / PROF.total) * (614 / S); };
  const uOf = (phi) => (phi / TAU) * (768 / S);
  const corner = (phi, row, move) => {
    const s = src.sample(phi, row), p = s.p;
    p.y = AY + (p.y - AY) * grow; p.z *= grow;
    if (move) move(p);
    return B.add(p, s.n, uOf(phi), vOf(row));
  };
  const phiOf = (j) => PHI + (j / SIDES) * TAU;
  // one end, row by row from the pole: the dome, its shoulder, the peak of the weld, the foot of the weld
  const weldPeak = (sign) => (p) => { p.x = sign * 0.2228; const r = Math.hypot(p.y - AY, p.z), k = 0.1155 * grow / r; p.y = AY + (p.y - AY) * k; p.z *= k; };
  const end = (sign) => {
    const row = (j) => (sign < 0 ? j : P - 1 - j);
    const rows = [[row(1.1), null], [row(2.2), null], [row(4.5), weldPeak(sign)], [row(6), null]];
    return rows.map(([r, move]) => Array.from({ length: SIDES + 1 }, (_, j) => corner(phiOf(j), r, move)));
  };
  const left = end(-1), right = end(1);
  const band = (a, b) => { for (let j = 0; j < SIDES; j++) { B.tri(a[j], b[j + 1], b[j]); B.tri(a[j], a[j + 1], b[j + 1]); } };
  // the two poles: one corner in the middle of each dome, so the end stays round seen from the side
  for (const [sign, ring] of [[-1, left[0]], [1, right[0]]]) {
    const x = sign * (HL + DD);
    for (let j = 0; j < SIDES; j++) {
      const c = B.add(V(x, AY, 0), V(sign, 0, 0), uOf(phiOf(j + 0.5)), vOf(sign < 0 ? 0 : P - 1));
      if (sign < 0) B.tri(c, ring[j + 1], ring[j]); else B.tri(c, ring[j], ring[j + 1]);
    }
  }
  for (let i = 0; i < 3; i++) { band(left[i], left[i + 1]); band(right[i + 1], right[i]); }
  // the straight wall between the welds, one long face a side; one column gets three more corners for the dent
  const a = left[3], b = right[3], dentAt = [-0.172, -0.122, -0.06];
  const columns = a.map((foot, j) => {
    // the front column (the texture seam, so first and last) has a little of the dent too
    const front = j === 0 || j === SIDES;
    const x = j === 1 ? dentAt : front ? [-0.122] : [];
    // the dent's column sits where the detailed model's dent is deepest, not on the even spacing
    const phi = j === 1 ? ((under ? 27 : 21) * Math.PI) / 180 : phiOf(j);
    return { id: [foot, ...x.map((at) => corner(phi, src.rowAt(at))), b[j]], t: [-0.213, ...x, 0.213] };
  });
  for (let j = 0; j < SIDES; j++) {
    const low = columns[j], high = columns[j + 1];
    let i = 0, k = 0;
    while (i < low.id.length - 1 || k < high.id.length - 1) {
      const up = k === high.id.length - 1 || (i < low.id.length - 1 && low.t[i] + low.t[i + 1] <= high.t[k] + high.t[k + 1]);
      if (up) { B.tri(low.id[i], high.id[k], low.id[i + 1]); i++; }
      else { B.tri(low.id[i], high.id[k], high.id[k + 1]); k++; }
    }
  }
  part("tank");

  /* ---------- the handle, arched end to end, bent down toward the valve end, on two saddles ---------- */
  const hp = [[-0.2, 0.243], [-0.186, 0.278], [-0.158, 0.293], [0.04, 0.293], [0.158, 0.293], [0.186, 0.278], [0.2, 0.243]];
  const path = hp.map(([x, y]) => { const s = Math.pow(Math.max(0, (x + 0.03) / 0.23), 1.6); return V(x, y - 0.013 * s + (y > 0.27 ? 0.002 : 0), 0.02 * s); });
  B.wire(path, 0.0085, V(0, 0, 1), RECT.handle, { turn: 0 });
  for (const x of [-0.2, 0.2]) {
    const x0 = x - 0.0175, x1 = x + 0.0175, y0 = 0.2465, y1 = 0.2585, z = 0.025;
    const q = (pts) => B.face(pts.map((p) => V(...p)), [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => B.at(RECT.handle, u, v)));
    q([[x0, y1, z], [x1, y1, z], [x1, y1, -z], [x0, y1, -z]]);
    q([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]]);
    q([[x1, y0, -z], [x0, y0, -z], [x0, y1, -z], [x1, y1, -z]]);
    q([[x1, y0, z], [x1, y0, -z], [x1, y1, -z], [x1, y1, z]]);
    q([[x0, y0, -z], [x0, y0, z], [x0, y1, z], [x0, y1, -z]]);
  }
  part("handle");

  /* ---------- the two feet: flared blocks, their tops inside the tank ---------- */
  for (const [x, name] of [[-0.14, "left foot"], [0.14, "right foot"]]) {
    const bx = 0.0325, bz = 0.078, tx = 0.0212, tz = 0.0509, h = 0.058;
    const lo = [V(x - bx, 0, bz), V(x + bx, 0, bz), V(x + bx, 0, -bz), V(x - bx, 0, -bz)];
    const hi = [V(x - tx, h, tz), V(x + tx, h, tz), V(x + tx, h, -tz), V(x - tx, h, -tz)];
    for (let k = 0; k < 4; k++) {
      const l = (k + 1) % 4;
      B.face([lo[k], lo[l], hi[l], hi[k]], [[k / 4, 0], [(k + 1) / 4, 0], [(k + 1) / 4, 1], [k / 4, 1]].map(([u, v]) => B.at(RECT.foot, u, v)));
    }
    B.face([lo[3], lo[2], lo[1], lo[0]], [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => B.at(RECT.foot, u, v)));
    part(name);
  }

  /* ---------- the valve end: stub, hex nut, tee, pipe to the gauge, stem and hand wheel ---------- */
  B.post(V(0.27, AY, 0), V(0.32, AY, 0), 0.0175, 3, RECT.brass);
  B.post(V(0.277, AY, 0), V(0.289, AY, 0), 0.024, 6, RECT.brass, { caps: [false, true], lean: 0 });
  B.post(V(GX, AY - 0.025, 0), V(GX, AY + 0.025, 0), 0.0166, 4, RECT.brass, { caps: [true, true] });
  B.post(V(GX, AY, 0.01), V(GX, AY, 0.05), 0.012, 3, RECT.brass, { turn: Math.PI / 2 });
  B.post(V(GX, 0.16, 0), V(GX, 0.212, 0), 0.0085, 3, RECT.brass);
  B.post(V(GX, 0.2105, 0), V(GX, 0.2155, 0), 0.0226, 8, RECT.handle, { caps: [false, true] });
  part("valve");

  /* ---------- the gauge: one drum, its face and rim painted on the front ---------- */
  const GN = 10, z0 = 0.048, z1 = 0.0695, gr = GAUGE_R * 1.008;
  const gp = (k, z) => { const t = ((k + 0.5) / GN) * TAU; return V(GX + gr * Math.cos(t), AY + gr * Math.sin(t), z); };
  B.post(V(GX, AY, z0), V(GX, AY, z1), gr, GN, RECT.brass, { turn: Math.PI / GN, inset: 40 });
  const order = Array.from({ length: GN }, (_, k) => k);
  B.face(order.map((k) => gp(k, z1)), order.map((k) => { const t = ((k + 0.5) / GN) * TAU; return B.at(RECT.gauge, 0.5 + 0.5 * Math.cos(t) * gr / GAUGE_R, 0.5 + 0.5 * Math.sin(t) * gr / GAUGE_R, 0); }), V(0, 0, 1));
  const rev = [...order].reverse();
  B.face(rev.map((k) => gp(k, z0)), rev.map((k) => { const t = ((k + 0.5) / GN) * TAU; return B.at(RECT.brass, 0.5 + 0.3 * Math.cos(t), 0.5 + 0.3 * Math.sin(t), 40); }), V(0, 0, -1));
  part("gauge");

  /* ---------- the hose nipple, its clamp, and the cut hose ---------- */
  B.post(V(GX, AY, -0.003), V(GX, AY, -0.048), 0.0105, 3, RECT.brass, { turn: Math.PI / 2 });
  B.post(V(GX, AY, -0.046), V(GX, AY, -0.054), 0.013, 6, RECT.brass, { caps: [true, true] });
  part("hose fitting");
  const hose = [V(GX, AY, -0.05), V(GX, 0.133, -0.077), V(GX - 0.003, 0.109, -0.097), V(GX - 0.008, 0.074, -0.103)];
  B.wire(hose, 0.0097, V(1, 0, 0), RECT.hose, { capEnd: true, turn: 0 });
  part("hose");
  return group;
}
