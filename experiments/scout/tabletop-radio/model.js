// Tabletop radio: an old wooden table set, left as junk. Built in millimetres, output in metres.
import * as THREE from "three";

const S = 1024;
// case
const HW = 165, YB = 9, TOP = 220, R = 62, ZF = 80, ZB = -92, C = 7;
const CX = HW - R, CY = TOP - R;
// grille opening (corners concentric with the shoulders)
const GR = 36, GB = 86, GD = 10;
const BARS = [113, 140, 167], BH = 9;
// lower band
const KY = 54, KX = 113, KR = 21;
const DW = 75, DB = 27, DT = 74, DR = 17;

// ---------------------------------------------------------------- noise
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash(x, y) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.3 + 17, y * 2.3 + 5) * 0.3 + noise(x * 5.1 + 3, y * 5.1 + 29) * 0.15;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

// ---------------------------------------------------------------- shapes in 2D
function profile(i) {
  const p = [{ x: -HW + i, y: YB + i }, { x: HW - i, y: YB + i }];
  for (const [cx, a0] of [[CX, 0], [-CX, 90]])
    for (let k = 0; k <= 5; k++) {
      const a = (a0 + k * 18) * Math.PI / 180;
      p.push({ x: cx + (R - i) * Math.cos(a), y: CY + (R - i) * Math.sin(a), nx: Math.cos(a), ny: Math.sin(a) });
    }
  return p;
}
function roundTop(hw, yb, cx, cy, r, seg) {
  const p = [{ x: -hw, y: yb }, { x: hw, y: yb }];
  for (const [ox, a0] of [[cx, 0], [-cx, 90]])
    for (let k = 0; k <= seg; k++) {
      const a = (a0 + k * 90 / seg) * Math.PI / 180;
      p.push({ x: ox + r * Math.cos(a), y: cy + r * Math.sin(a), nx: Math.cos(a), ny: Math.sin(a) });
    }
  return p;
}
const grille = roundTop(CX + GR, GB, CX, CY, GR, 3);

// signed distance (mm, positive inside) of the case outline
function inOutline(x, y) {
  const ax = Math.abs(x);
  if (ax > CX && y > CY) return R - Math.hypot(ax - CX, y - CY);
  return Math.min(HW - ax, TOP - y);
}
function inGrille(x, y) {
  const ax = Math.abs(x);
  if (ax > CX && y > CY) return Math.min(GR - Math.hypot(ax - CX, y - CY), y - GB);
  return Math.min(CX + GR - ax, CY + GR - y, y - GB);
}

// ---------------------------------------------------------------- texture
const WOOD = [90, 62, 43], GREY = [128, 116, 102], RAW = [150, 128, 98], DUST = [152, 147, 138];

function veneer(u, v) { // u runs along the grain, mm
  const warp = fbm(u * 0.012, v * 0.03) * 14;
  const lines = fbm(u * 0.008, (v + warp) * 0.16) - 0.5;
  const fine = noise(u * 0.09, (v + warp) * 0.85) - 0.5;
  const slow = fbm(u * 0.017 + 9, v * 0.017 + 4) - 0.5;
  return mul(WOOD, 1 + lines * 0.34 + fine * 0.11 + slow * 0.24);
}
// greyed, lifting veneer along the bottom; h = height above the case bottom, u = along the edge
function weatherFoot(col, u, h) {
  const reach = 18 + 32 * smooth(0.35, 0.85, fbm(u * 0.022 + 3, 0.7)) + (fbm(u * 0.16, h * 0.1) - 0.5) * 14;
  const g = smooth(reach + 5, reach - 9, h);
  if (g <= 0) return col;
  const tone = mul(GREY, 0.86 + 0.28 * fbm(u * 0.09, h * 0.11));
  col = mix(col, tone, g * clamp(0.6 + 0.5 * fbm(u * 0.09 + 5, h * 0.09)));
  // thin splits along the grain, soft ended
  const split = smooth(0.68, 0.82, noise(u * 0.085 + 11, h * 0.55)) * smooth(0.4, 0.7, noise(u * 0.03 + 2, h * 0.13));
  col = mul(col, 1 - 0.34 * split * g);
  // patches where the veneer has gone, down at the very edge
  const bare = smooth(0.56, 0.66, fbm(u * 0.055 + 40, h * 0.11)) * smooth(17, 4, h);
  col = mix(col, mul(RAW, 0.68 + 0.2 * noise(u * 0.5, h * 0.12)), bare * 0.7);
  return col;
}
// exposed core where the shoulder veneer has broken off; m = 0..1 mask, a along, b across
function stripped(col, m, edge, a, b) {
  if (m <= 0) return col;
  const t = 0.88 + 0.22 * noise(a * 0.05, b * 0.55) + 0.1 * (noise(a * 0.4, b * 0.4) - 0.5);
  let raw = mul(RAW, t);
  raw = mix(raw, [112, 90, 64], smooth(0.52, 0.72, fbm(a * 0.04 + 8, b * 0.09)) * 0.7); // old glue
  return mix(col, mix(raw, [46, 31, 22], edge * 0.55), m);
}

function region(ctx, x0, y0, w, h, fn) {
  const img = ctx.createImageData(w, h), d = img.data;
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const c = fn(i + 0.5, j + 0.5);
      const g = 1 + (noise((x0 + i) * 0.62, (y0 + j) * 0.62) - 0.5) * 0.09 + (hash(x0 + i, y0 + j) - 0.5) * 0.045;
      const k = (j * w + i) * 4;
      d[k] = c[0] * g; d[k + 1] = c[1] * g; d[k + 2] = c[2] * g; d[k + 3] = 255;
    }
  ctx.putImageData(img, x0, y0);
}
function dabs(ctx, rand, n, place, rgb, alpha, r0, r1) {
  for (let i = 0; i < n; i++) {
    const p = place(rand);
    ctx.fillStyle = `rgba(${rgb},${alpha * (0.4 + 0.6 * rand())})`;
    ctx.beginPath();
    ctx.ellipse(p[0], p[1], r0 + (r1 - r0) * rand(), (r0 + (r1 - r0) * rand()) * 0.8, rand() * 3, 0, 7);
    ctx.fill();
  }
}

// atlas placements
const FS = 2.4; // front px per mm
const WS = 1.44, WX = 4, WY = 540; // wrap strip
const BS = 0.92, BY = 814; // back
const UX = 312, UY = 814, US = 0.88; // underside
const DX = 606, DY = 814, DS = 3; // dial glass

function makeTexture(sArc) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  const rand = rng(52);
  g.fillStyle = "#4a3426"; g.fillRect(0, 0, S, S);

  // ---- front face and grille cloth
  region(g, 0, 0, 792, 528, (px, py) => {
    const x = px / FS - HW, y = TOP - py / FS;
    const gi = inGrille(x, y);
    if (gi > 0) {
      // woven tan cloth
      const weave = ((Math.floor(px / 3) + Math.floor(py / 3)) % 2 ? 1.05 : 0.95)
        * (0.94 + 0.12 * noise(px * 0.02, py * 0.45)) * (0.95 + 0.1 * noise(px * 0.45, py * 0.02));
      let c = mul([158, 136, 101], weave * (0.9 + 0.2 * fbm(x * 0.025, y * 0.025)));
      c = mix(c, [104, 87, 64], smooth(0.5, 0.85, fbm(x * 0.022 + 30, y * 0.035)) * 0.55);
      c = mix(c, [96, 82, 62], smooth(24, 0, y - GB + (fbm(x * 0.09, y * 0.09) - 0.5) * 22) * 0.6); // damp foot
      let sh = 1 - 0.38 * smooth(11, 0, gi) - 0.3 * smooth(12, 0, CY + GR - y);
      for (const b of BARS) { const d = b - BH / 2 - y; if (d > 0 && d < 9) sh -= 0.3 * (1 - d / 9); }
      return mul(c, sh);
    }
    let c = veneer(x + 500, y);
    // frame edges: light on lips facing up, shade on lips facing down
    const lip = inGrille(x, y);
    if (lip > -2.6) c = y < GB + 1 ? mix(c, [178, 144, 108], 0.55) : mul(c, 0.66);
    c = weatherFoot(c, x, y - YB);
    // water and damp have dulled the veneer a little just above the grey
    // strip of veneer gone from the left shoulder, seen on the front as a sliver
    if (x < -CX + 34) {
      const ang = Math.atan2(y - CY, -CX - x); // 0 = side, PI/2 = top
      const depth = inOutline(x, y) - C;
      const along = smooth(-0.1, 0.16, ang) * smooth(1.55, 1.22, ang);
      const wide = 14 * along + (fbm(ang * 9, 2.2) - 0.5) * 9 + (noise(ang * 30, depth * 0.3) - 0.5) * 3;
      const m = smooth(wide + 0.8, wide - 0.8, depth) * (along > 0.02 ? 1 : 0);
      c = stripped(c, m, smooth(wide - 4, wide, depth), ang * 60, depth);
    }
    // grime settled round the knobs; clean dark ring where the right knob sat
    for (const kx of [-KX, KX]) {
      const d = Math.hypot(x - kx, y - KY);
      c = mix(c, [44, 33, 25], smooth(34, 21, d + (fbm(x * 0.15, y * 0.15) - 0.5) * 12) * 0.4);
      if (kx > 0) {
        c = mix(c, [66, 40, 25], smooth(20.6, 19.6, d));
        c = mix(c, [130, 114, 94], smooth(2.6, 0, Math.abs(d - 21.5 + (noise(x * 0.3, y * 0.3) - 0.5) * 2)) * 0.3);
        c = mix(c, [30, 21, 15], smooth(8, 6, d));
        c = mix(c, [112, 76, 48], smooth(8, 4, Math.hypot(x - kx, y - KY + 6)) * 0.35);
      }
    }
    // soft shadow ground under the dial bezel
    if (Math.abs(x) < DW + 5 && y > DB - 6 && y < DT) c = mul(c, 0.86);
    return c;
  });

  // small plain print on the front, faded
  g.textAlign = "center"; g.textBaseline = "middle";
  const P = (x, y) => [(x + HW) * FS, (TOP - y) * FS];
  g.fillStyle = "rgba(198,176,128,0.82)";
  g.font = "600 27px Georgia, serif";
  g.fillText("O R V A N E", ...P(0, 207));
  g.font = "600 17px Helvetica, Arial, sans-serif";
  g.fillText("VOLUME", ...P(-KX, 20.5));
  g.fillText("TUNING", ...P(KX, 20.5));
  // the print is rubbed thin
  dabs(g, rand, 260, r => P(-32 + r() * 66 + (r() - 0.5) * 8, 203 + r() * 9), "90,62,43", 0.5, 1, 4);
  dabs(g, rand, 120, r => P((r() < 0.5 ? -KX : KX) - 17 + r() * 34, 17.5 + r() * 6), "90,62,43", 0.45, 1, 3);

  // finger-sized tear in the cloth: ragged slit, gaping low down
  const tear = [[-92, 118], [-83, 123], [-76, 125], [-70, 133], [-61, 136], [-57, 144], [-49, 155], [-55, 148], [-59, 143], [-52, 134], [-48, 124], [-44, 110], [-42, 99], [-49, 110], [-56, 119], [-65, 117.5], [-74, 120], [-83, 118]];
  const path = (pts, jit) => {
    g.beginPath();
    pts.forEach((p, i) => {
      const q = P(p[0] + (rand() - 0.5) * jit, p[1] + (rand() - 0.5) * jit);
      i ? g.lineTo(...q) : g.moveTo(...q);
    });
    g.closePath();
  };
  g.fillStyle = "rgba(84,66,46,0.55)"; path(tear.map(([x, y]) => [-63 + (x + 63) * 1.16, 124 + (y - 124) * 1.18]), 3); g.fill();
  g.fillStyle = "#1d1611"; path(tear, 1.5); g.fill();
  g.lineCap = "round";
  for (let i = 0; i < 90; i++) { // frayed threads
    const k = Math.floor(rand() * tear.length), a = tear[k], b = tear[(k + 1) % tear.length], t = rand();
    const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
    g.strokeStyle = `rgba(${rand() < 0.65 ? "190,170,132" : "95,78,56"},${0.5 + rand() * 0.4})`;
    g.lineWidth = 1 + rand() * 1.4;
    g.beginPath(); g.moveTo(...P(x, y));
    g.lineTo(...P(x + (rand() - 0.5) * 7, y + (rand() - 0.5) * 6)); g.stroke();
  }

  // ---- wrap: right side, shoulders, top, left side
  const ww = 1016, wh = 258;
  const [sRa, sTopA, sTopB, sLb, sEnd] = sArc; // arc starts and ends along the strip
  const topMid = (sTopA + sTopB) / 2;
  region(g, WX, WY, ww, wh, (px, py) => {
    const s = px / WS, d = py / WS; // d = back from the front edge, mm
    let c = veneer(s + 40, d * 1.0 + 300);
    const h = Math.min(s, sEnd - s); // height above the bottom on the two sides
    c = weatherFoot(c, d * 1.2 + (s < sEnd / 2 ? 260 : -270), h);
    // veneer strip missing at the left shoulder
    const a = (s - sTopB) / (sLb - sTopB); // 0 top end .. 1 side end of the left shoulder
    if (a > -0.25 && a < 1.2 && d < 70) {
      const along = smooth(-0.22, 0.14, a) * smooth(1.16, 0.82, a);
      const wide = 40 * along + (fbm(s * 0.07, 3.1) - 0.5) * 22 + (noise(s * 0.3, d * 0.08) - 0.5) * 7;
      const m = along > 0.02 ? smooth(wide + 0.8, wide - 0.8, d) : 0;
      c = stripped(c, m, smooth(wide - 5, wide, d), s, d);
      c = mix(c, [150, 122, 88], smooth(2.5, 0, Math.abs(d - wide - 1.5)) * 0.35 * along);
    }
    // on top: thin grey dust, gathered at the back and left in drifts
    if (s > sRa && s < sLb) {
      const onTop = smooth(sTopA - 45, sTopA + 25, s) * smooth(sTopB + 45, sTopB - 25, s);
      const drift = fbm(s * 0.017 + 2, d * 0.022);
      const haze = onTop * clamp(smooth(20, 165, d + (drift - 0.5) * 130) * 0.66 + smooth(0.55, 0.8, drift) * 0.2);
      c = mix(c, mul(DUST, 0.92 + 0.16 * noise(s * 0.35, d * 0.35)), haze);
      // pale water ring, where a wet glass stood
      const rx = s - (topMid - 38), ry = d - 84, rr = Math.hypot(rx, ry * 1.04);
      const ang = Math.atan2(ry, rx);
      const rad = 37 + (fbm(rx * 0.04 + 7, ry * 0.04) - 0.5) * 13;
      const strength = 1.25 * smooth(0.22, 0.7, fbm(Math.cos(ang) * 1.7 + 5, Math.sin(ang) * 1.7 + 5)) + 0.18;
      const e = rr - rad;
      const ring = Math.exp(-Math.pow(e / (e > 0 ? 2.0 : 5.2), 2)) * strength;
      const inner = smooth(rad, rad - 8, rr) * (0.1 + 0.16 * fbm(rx * 0.07, ry * 0.07));
      const e2 = Math.hypot(rx - 13, ry + 7) - 35;
      const second = Math.exp(-e2 * e2 / 9) * smooth(0.1, 0.8, Math.cos(ang + 0.5)) * 0.4;
      c = mix(c, [172, 154, 131], clamp(ring * (0.4 + 0.8 * fbm(rx * 0.2, ry * 0.2)) + inner + second) * 0.8);
    }
    return c;
  });

  // ---- back: brown fibreboard panel let into the wooden rim
  region(g, 0, BY, 304, 203, (px, py) => {
    const x = HW - px / BS, y = TOP - py / BS;
    let c = veneer(x + 900, y);
    const inside = Math.min(HW - 17 - Math.abs(x), y - YB - 14, TOP - 24 - y);
    if (inside > 0) {
      c = mul([126, 101, 72], 0.9 + 0.2 * fbm(x * 0.03, y * 0.03) + 0.08 * (noise(x * 0.5, y * 0.5) - 0.5));
      c = mix(c, [88, 70, 52], smooth(0.5, 0.75, fbm(x * 0.02 + 14, y * 0.03)) * 0.6);
      if (inside < 2.2) c = mul(c, 0.55);
    }
    return weatherFoot(c, x + 70, y - YB);
  });
  const B = (x, y) => [(HW - x) * BS, BY + (TOP - y) * BS];
  for (let r = 0; r < 5; r++)
    for (let k = 0; k < 9; k++) {
      const x = -100 + k * 25, y = 172 - r * 17;
      const [px, py] = B(x + 8, y);
      g.fillStyle = "#1c140e"; g.beginPath(); g.roundRect(px, py, 16 * BS, 6 * BS, 3); g.fill();
      g.fillStyle = "rgba(196,170,130,0.5)"; g.fillRect(px + 2, py + 6 * BS, 16 * BS - 4, 1.5);
    }
  for (const [x, y] of [[-138, 186], [138, 186], [-138, 34], [138, 34]]) {
    const [px, py] = B(x, y);
    dabs(g, rand, 24, r => [px + (r() - 0.5) * 9, py + r() * 9], "94,62,38", 0.35, 1, 3);
    g.fillStyle = "#6f665c"; g.beginPath(); g.arc(px, py, 4.5, 0, 7); g.fill();
    g.strokeStyle = "#2c241d"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(px - 3, py - 2); g.lineTo(px + 3, py + 2); g.stroke();
  }
  { // paper label and the cord's grommet
    const [px, py] = B(30, 72);
    g.fillStyle = "#a99e85"; g.fillRect(px, py, 84, 30);
    g.fillStyle = "#3b3128"; g.font = "bold 10px Helvetica, Arial, sans-serif";
    g.fillText("ORVANE  MODEL 52", px + 42, py + 10);
    g.font = "8px Helvetica, Arial, sans-serif"; g.fillText("110 VOLTS  A.C.  35 W", px + 42, py + 21);
    dabs(g, rand, 60, r => [px + r() * 84, py + 18 + r() * 13], "112,90,64", 0.3, 2, 6);
    const q = B(-95, 40);
    g.fillStyle = "#17100b"; g.beginPath(); g.arc(q[0], q[1], 7, 0, 7); g.fill();
  }

  // ---- underside: raw dull wood
  region(g, UX, UY, 292, 160, (px, py) => {
    const u = px / US, v = py / US;
    return mix(mul(veneer(u + 1300, v), 0.95), [106, 92, 76], smooth(0.4, 0.75, fbm(u * 0.025, v * 0.025)));
  });

  // ---- dial glass: cream card behind dusty glass
  const dw = 414, dh = 135;
  region(g, DX, DY, dw, dh, (px, py) => {
    let c = mul([198, 186, 150], 0.92 + 0.16 * fbm(px * 0.015, py * 0.015));
    c = mix(c, [150, 126, 88], smooth(0.52, 0.82, fbm(px * 0.012 + 50, py * 0.02)) * 0.55);
    return c;
  });
  const D = (x, y) => [DX + (x + DW - 6) * DS, DY + (DT - 5 - y) * DS];
  g.strokeStyle = "#4a3a2a"; g.fillStyle = "#43342a";
  g.lineWidth = 2;
  g.beginPath(); g.moveTo(...D(-59, 50)); g.lineTo(...D(59, 50)); g.stroke();
  for (let i = 0; i <= 40; i++) {
    const x = -59 + i * 2.95, l = i % 5 ? 3 : 5.5;
    g.lineWidth = i % 5 ? 1.5 : 2.5;
    g.beginPath(); g.moveTo(...D(x, 50)); g.lineTo(...D(x, 50 + l)); g.stroke();
  }
  g.font = "bold 20px Helvetica, Arial, sans-serif";
  ["55", "60", "70", "85", "100", "130", "160"].forEach((t, i) => g.fillText(t, ...D(-54 + i * 18, 60.5)));
  g.font = "13px Helvetica, Arial, sans-serif";
  g.fillText("KILOCYCLES", ...D(0, 43));
  g.fillText("BROADCAST", ...D(0, 35.5));
  g.strokeStyle = "rgba(20,12,8,0.25)"; g.lineWidth = 4;
  g.beginPath(); g.moveTo(...D(-17, 33)); g.lineTo(...D(-17, 68)); g.stroke();
  g.strokeStyle = "#7c3a2c"; g.lineWidth = 3.5;
  g.beginPath(); g.moveTo(...D(-19, 32)); g.lineTo(...D(-19, 68)); g.stroke();
  // shade under the bezel, dust lying along the bottom of the glass
  let gr = g.createLinearGradient(0, DY, 0, DY + 24);
  gr.addColorStop(0, "rgba(40,28,18,0.55)"); gr.addColorStop(1, "rgba(40,28,18,0)");
  g.fillStyle = gr; g.fillRect(DX, DY, dw, 24);
  g.save(); g.beginPath(); g.rect(DX, DY, dw, dh); g.clip();
  dabs(g, rand, 800, r => [DX + r() * dw, DY + dh - Math.pow(r(), 2.2) * 62], "132,122,105", 0.14, 3, 10);
  dabs(g, rand, 160, r => [DX + Math.pow(r(), 2) * 90, DY + dh - r() * 90], "112,90,62", 0.12, 4, 12);
  g.restore();

  // ---- knob face: dark bakelite with a worn brass cap
  region(g, 800, 0, 220, 216, (px, py) => {
    const dx = px - 110, dy = py - 108, d = Math.hypot(dx, dy) / 100;
    let c = mul([52, 37, 28], 0.9 + 0.3 * fbm(px * 0.03, py * 0.03));
    if (d > 0.66 && d < 0.78) c = mul(c, dy < 0 ? 1.55 : 0.6); // turned step
    if (d < 0.46) {
      c = mul([142, 119, 78], 0.8 + 0.34 * fbm(px * 0.04 + 9, py * 0.04) - 0.16 * (dy / 46));
      if (d > 0.4) c = mul(c, dy < 0 ? 1.2 : 0.62);
    }
    return mix(c, DUST, smooth(0.0, -0.95, dy / 100 + (fbm(px * 0.05, py * 0.05) - 0.5)) * 0.28);
  });
  // pointer mark
  g.fillStyle = "#bfae84"; g.beginPath(); g.ellipse(910, 108 - 77, 5, 10, 0, 0, 7); g.fill();
  // ---- knob side: fine flutes
  region(g, 800, 220, 220, 60, (px, py) => {
    const f = (px / 220 * 48) % 1;
    return mul([54, 38, 28], (f < 0.35 ? 1.45 : f < 0.65 ? 1 : 0.62) * (0.9 + 0.2 * fbm(px * 0.05, py * 0.05)));
  });
  // ---- grille bar: the same walnut, the top lip rubbed
  region(g, 800, 290, 220, 42, (px, py) => {
    let c = veneer(px * 1.6 + 200, py * 0.25 + 700);
    c = mul(c, py < 6 ? 1.5 : py > 36 ? 0.72 : 1.06);
    return mix(c, GREY, smooth(0.62, 0.82, fbm(px * 0.03, py * 0.05)) * 0.4);
  });
  // ---- dial bezel: tarnished brass
  region(g, 800, 340, 220, 42, (px, py) => {
    let c = mul([138, 115, 74], 0.82 + 0.36 * fbm(px * 0.04, py * 0.08));
    return mix(c, [78, 70, 52], smooth(0.48, 0.75, fbm(px * 0.03 + 4, py * 0.06)) * 0.7);
  });
  // ---- dark wood for reveals and feet
  region(g, 800, 390, 220, 42, (px, py) => mul(veneer(px + 60, py + 90), 0.66));
  // ---- lifted veneer: greyed face, and a splintered pale tip
  region(g, 800, 440, 100, 80, (px, py) => {
    const t = py / 80; // 0 hinge .. 1 free edge
    let c = mix(veneer(px + 20, py * 0.5), mul(GREY, 0.7 + 0.35 * fbm(px * 0.06, py * 0.06)), smooth(0.05, 0.55, t) * 0.72);
    return mix(c, mul(RAW, 0.86), smooth(0.86, 0.97, t + (noise(px * 0.2, 1) - 0.5) * 0.18));
  });
  // ---- back of the torn cloth
  region(g, 910, 440, 50, 80, (px, py) => mul([139, 121, 91], ((Math.floor(px / 3) + Math.floor(py / 3)) % 2 ? 1.06 : 0.9) * (0.85 + 0.3 * noise(px * 0.12, py * 0.1))));
  // ---- steel shaft, rusted toward the root
  region(g, 970, 440, 44, 40, (px, py) => mix([122, 116, 106], [96, 67, 46], smooth(8, 36, py + (noise(px * 0.2, py * 0.2) - 0.5) * 18)));
  // ---- cloth-covered cord, and its cut copper end
  region(g, 970, 490, 44, 30, (px, py) => mul([62, 50, 40], 0.85 + 0.3 * (((px + py * 2) / 5 | 0) % 2)));
  region(g, 970, 524, 20, 12, () => [142, 100, 66]);

  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------------------------------------------------------------- mesh building
class Build {
  constructor() { this.p = []; this.n = []; this.u = []; }
  // corners: [pos[x,y,z] mm, uv[px,py], normal?]; face is turned to agree with `out`
  tri(a, b, c, out) {
    const e1 = new THREE.Vector3(...b[0]).sub(new THREE.Vector3(...a[0]));
    const e2 = new THREE.Vector3(...c[0]).sub(new THREE.Vector3(...a[0]));
    const fn = e1.cross(e2).normalize();
    if (out && fn.dot(new THREE.Vector3(...out)) < 0) { [b, c] = [c, b]; fn.negate(); }
    for (const v of [a, b, c]) {
      this.p.push(v[0][0] / 1000, v[0][1] / 1000, v[0][2] / 1000);
      this.u.push(v[1][0] / S, 1 - v[1][1] / S);
      const n = v[2] ? new THREE.Vector3(...v[2]).normalize() : fn;
      this.n.push(n.x, n.y, n.z);
    }
  }
  quad(a, b, c, d, out) { this.tri(a, b, c, out); this.tri(a, c, d, out); }
  mesh(mat, name) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2));
    const m = new THREE.Mesh(g, mat);
    m.name = name; m.castShadow = m.receiveShadow = true;
    return m;
  }
}

export default function make() {
  const full = profile(0), inset = profile(C);
  // strip coordinate: starts at the bottom of the right side and runs over the top
  const s = new Array(15).fill(0);
  for (let i = 1; i < 14; i++) {
    const a = full[i], b = full[(i + 1) % 14];
    s[i + 1] = s[i] + Math.hypot(b.x - a.x, b.y - a.y);
  }
  // s[2] right arc start, s[7] top start, s[8] top end, s[13] left arc end, s[14] bottom of left side
  const tex = makeTexture([s[2], s[7], s[8], s[13], s[14]]);
  const wood = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.68, metalness: 0 });
  const glass = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.28, metalness: 0 });
  const sheet = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, side: THREE.DoubleSide });

  const front = (x, y) => [(x + HW) * FS, (TOP - y) * FS];
  const back = (x, y) => [(HW - x) * BS, BY + (TOP - y) * BS];
  const under = (x, d) => [UX + (x + HW) * US, UY + d * US];
  const sw = (x, y) => [x, y];

  const body = new Build();
  // ---- shell: front chamfer, sides, back chamfer
  const dc = C * Math.SQRT2;
  const rings = [
    { pr: inset, z: ZF, d: 0, cap: 1 },
    { pr: full, z: ZF - C, d: dc },
    { pr: full, z: ZB + C, d: dc + (ZF - ZB - 2 * C) },
    { pr: inset, z: ZB, d: 2 * dc + (ZF - ZB - 2 * C), cap: -1 },
  ];
  for (let i = 0; i < 14; i++) {
    const j = (i + 1) % 14;
    const nrm = k => {
      if (i === 0) return [0, -1, 0];
      if (i === 13) return [-1, 0, 0];
      const q = full[k];
      return q.nx === undefined ? [1, 0, 0] : [q.nx, q.ny, 0];
    };
    const mid = i === 0 ? [0, -1, 0] : [(nrm(i)[0] + nrm(j)[0]) / 2, (nrm(i)[1] + nrm(j)[1]) / 2, 0];
    for (let r = 0; r < 3; r++) {
      const A = rings[r], Bq = rings[r + 1];
      const v = (R_, k, sk) => {
        const q = R_.pr[k];
        const uv = i === 0 ? under(q.x, R_.d) : [WX + s[sk] * WS, WY + R_.d * WS];
        return [[q.x, q.y, R_.z], uv, R_.cap ? [0, 0, R_.cap] : nrm(k)];
      };
      const out = [mid[0], mid[1], r === 0 ? 1 : r === 2 ? -1 : 0];
      body.quad(v(A, i, i), v(A, j, i + 1), v(Bq, j, i + 1), v(Bq, i, i), out);
    }
  }
  // ---- back face
  const v2 = pts => pts.map(q => new THREE.Vector2(q.x, q.y));
  for (const f of THREE.ShapeUtils.triangulateShape(v2(inset), []))
    body.tri(...f.map(k => [[inset[k].x, inset[k].y, ZB], back(inset[k].x, inset[k].y)]), [0, 0, -1]);
  // ---- front face, with the grille opening
  const all = [...inset, ...grille];
  for (const f of THREE.ShapeUtils.triangulateShape(v2(inset), [v2(grille)]))
    body.tri(...f.map(k => [[all[k].x, all[k].y, ZF], front(all[k].x, all[k].y)]), [0, 0, 1]);
  // ---- reveal walls and cloth
  const N = grille.length;
  let run = 0;
  for (let i = 0; i < N; i++) {
    const a = grille[i], b = grille[(i + 1) % N];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    let nx = -(b.y - a.y) / len, ny = (b.x - a.x) / len; // into the opening
    const nA = i > 1 && a.nx !== undefined && i !== N - 1 ? [-a.nx, -a.ny, 0] : [nx, ny, 0];
    const nB = i > 1 && b.nx !== undefined && i !== N - 1 ? [-b.nx, -b.ny, 0] : [nx, ny, 0];
    const u0 = 800 + (run % 200), u1 = u0 + Math.min(len, 20);
    run += len;
    const flat = i === 0; // the sill catches light
    const t0 = flat ? [800, 294] : [u0, 392], t1 = flat ? [1018, 294] : [u1, 392];
    const t2 = flat ? [1018, 322] : [u1, 430], t3 = flat ? [800, 322] : [u0, 430];
    body.quad([[a.x, a.y, ZF], t0, nA], [[b.x, b.y, ZF], t1, nB], [[b.x, b.y, ZF - GD], t2, nB], [[a.x, a.y, ZF - GD], t3, nA], [nx, ny, 0]);
  }
  for (const f of THREE.ShapeUtils.triangulateShape(v2(grille), []))
    body.tri(...f.map(k => [[grille[k].x, grille[k].y, ZF - GD], front(grille[k].x, grille[k].y)]), [0, 0, 1]);
  // ---- three wooden bars, ends let into the frame
  const xAt = y => { // right edge of the opening at height y
    let best = CX + GR;
    for (let i = 1; i < N - 1; i++) {
      const a = grille[i], b = grille[i + 1];
      if (a.x >= 0 && b.x >= 0 && (y - a.y) * (y - b.y) <= 0 && a.y !== b.y) best = a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y);
    }
    return best;
  };
  for (const yc of BARS) {
    const y0 = yc - BH / 2, y1 = yc + BH / 2, x0 = xAt(y0), x1 = xAt(y1), zf = ZF - 1.5, zb = ZF - GD;
    const L = 800, Rr = 1020;
    body.quad([[-x0, y0, zf], [L, 330]], [[x0, y0, zf], [Rr, 330]], [[x1, y1, zf], [Rr, 291]], [[-x1, y1, zf], [L, 291]], [0, 0, 1]);
    body.quad([[-x1, y1, zf], [L, 292]], [[x1, y1, zf], [Rr, 292]], [[x1, y1, zb], [Rr, 300]], [[-x1, y1, zb], [L, 300]], [0, 1, 0]);
    body.quad([[-x0, y0, zf], [L, 322]], [[x0, y0, zf], [Rr, 322]], [[x0, y0, zb], [Rr, 330]], [[-x0, y0, zb], [L, 330]], [0, -1, 0]);
  }
  // ---- two runner feet (the faces they stand on are kept)
  for (const cx of [-122, 122]) {
    const x0 = cx - 16, x1 = cx + 16, za = ZB + 12, zc = ZF - 14, y1 = YB;
    const t = (a, b) => [a, b];
    const q = (p0, p1, p2, p3, out) => body.quad([p0, t(804, 392)], [p1, t(1014, 392)], [p2, t(1014, 430)], [p3, t(804, 430)], out);
    q([x0, y1, zc], [x1, y1, zc], [x1, 0, zc], [x0, 0, zc], [0, 0, 1]);
    q([x0, y1, za], [x1, y1, za], [x1, 0, za], [x0, 0, za], [0, 0, -1]);
    q([x0, y1, za], [x0, y1, zc], [x0, 0, zc], [x0, 0, za], [-1, 0, 0]);
    q([x1, y1, za], [x1, y1, zc], [x1, 0, zc], [x1, 0, za], [1, 0, 0]);
    q([x0, 0, za], [x1, 0, za], [x1, 0, zc], [x0, 0, zc], [0, -1, 0]);
  }
  // ---- dial bezel, bevelled down to the glass
  const outer = roundTop(DW, DB, DW - DR, DT - DR, DR, 2);
  const inner = roundTop(DW - 6, DB + 5, DW - DR, DT - DR, DR - 5, 2);
  const M = outer.length;
  for (let i = 0; i < M; i++) {
    const j = (i + 1) % M, a = outer[i], b = outer[j], c = inner[j], d = inner[i];
    const len = Math.hypot(b.x - a.x, b.y - a.y), ox = (b.y - a.y) / len, oy = -(b.x - a.x) / len;
    const u1 = 804 + Math.max(30, len * 1.4);
    body.quad([[a.x, a.y, ZF], [804, 370]], [[b.x, b.y, ZF], [u1, 370]], [[b.x, b.y, ZF + 6], [u1, 344]], [[a.x, a.y, ZF + 6], [804, 344]], [ox, oy, 0]);
    body.quad([[a.x, a.y, ZF + 6], [804, 342]], [[b.x, b.y, ZF + 6], [u1, 342]], [[c.x, c.y, ZF + 2.5], [u1, 358]], [[d.x, d.y, ZF + 2.5], [804, 358]], [0, 0, 1]);
  }

  const dial = new Build();
  const dialUV = (x, y) => [DX + (x + DW - 6) * DS, DY + (DT - 5 - y) * DS];
  for (const f of THREE.ShapeUtils.triangulateShape(v2(inner), []))
    dial.tri(...f.map(k => [[inner[k].x, inner[k].y, ZF + 2.5], dialUV(inner[k].x, inner[k].y)]), [0, 0, 1]);

  // ---- the one knob left
  const knob = new Build();
  const SIDES = 12;
  const kr = [{ r: KR, z: 0 }, { r: KR - 1.2, z: 14 }, { r: KR - 5, z: 18.5 }];
  const ang = i => i / SIDES * Math.PI * 2 + Math.PI / 12;
  const kp = (ring, i) => [-KX + kr[ring].r * Math.cos(ang(i)), KY + kr[ring].r * Math.sin(ang(i)), ZF + kr[ring].z];
  for (let i = 0; i < SIDES; i++) {
    const ca = Math.cos(ang(i)), sa = Math.sin(ang(i)), cb = Math.cos(ang(i + 1)), sb = Math.sin(ang(i + 1));
    const u0 = 800 + i * 220 / SIDES, u1 = 800 + (i + 1) * 220 / SIDES;
    const mx = (ca + cb) / 2, my = (sa + sb) / 2;
    knob.quad([kp(0, i), [u0, 278], [ca, sa, 0.08]], [kp(0, i + 1), [u1, 278], [cb, sb, 0.08]], [kp(1, i + 1), [u1, 222], [cb, sb, 0.2]], [kp(1, i), [u0, 222], [ca, sa, 0.2]], [mx, my, 0]);
    const f = (p, c, sn) => [910 + c * p, 108 - sn * p];
    knob.quad([kp(1, i), f(100, ca, sa), [ca, sa, 0.7]], [kp(1, i + 1), f(100, cb, sb), [cb, sb, 0.7]], [kp(2, i + 1), f(78, cb, sb), [cb * 0.35, sb * 0.35, 1]], [kp(2, i), f(78, ca, sa), [ca * 0.35, sa * 0.35, 1]], [mx, my, 1]);
  }
  const capUV = i => [910 + 78 * Math.cos(ang(i)), 108 - 78 * Math.sin(ang(i))];
  for (let i = 1; i < SIDES - 1; i++)
    knob.tri([kp(2, 0), capUV(0)], [kp(2, i), capUV(i)], [kp(2, i + 1), capUV(i + 1)], [0, 0, 1]);

  // ---- bare steel shaft where the other knob was, with its flat
  const sh = [0, 60, 120, 180, 240, 300].map(a => {
    const t = a * Math.PI / 180;
    return [KX + 4.2 * Math.cos(t), KY + 4.2 * Math.sin(t)];
  });
  for (let i = 0; i < 6; i++) {
    const a = sh[i], b = sh[(i + 1) % 6];
    body.quad([[a[0], a[1], ZF], [972, 478]], [[b[0], b[1], ZF], [1012, 478]], [[b[0], b[1], ZF + 14], [1012, 442]], [[a[0], a[1], ZF + 14], [972, 442]],
      [(a[0] + b[0]) / 2 - KX, (a[1] + b[1]) / 2 - KY, 0]);
  }
  for (let i = 1; i < 5; i++)
    body.tri(...[sh[0], sh[i], sh[i + 1]].map(p => [[p[0], p[1], ZF + 14], [992 + (p[0] - KX) * 3, 448 - (p[1] - KY) * 3]]), [0, 0, 1]);

  // ---- cord, cut short, hanging from the back
  const path = [new THREE.Vector3(-95, 40, ZB), new THREE.Vector3(-95, 32, ZB - 8), new THREE.Vector3(-91, -0 + 4, ZB - 7)];
  const tube = path.map((p, i) => {
    const d = (path[Math.min(i + 1, 2)].clone().sub(path[Math.max(i - 1, 0)])).normalize();
    const a = new THREE.Vector3(1, 0, 0).sub(d.clone().multiplyScalar(d.x)).normalize();
    const b = d.clone().cross(a);
    return [0, 1, 2].map(k => {
      const t = k / 3 * Math.PI * 2;
      const n = a.clone().multiplyScalar(Math.cos(t)).add(b.clone().multiplyScalar(Math.sin(t)));
      return { p: p.clone().addScaledVector(n, 3.6).toArray(), n: n.toArray() };
    });
  });
  for (let r = 0; r < 2; r++)
    for (let k = 0; k < 3; k++) {
      const a = tube[r][k], b = tube[r][(k + 1) % 3], c = tube[r + 1][(k + 1) % 3], d = tube[r + 1][k];
      body.quad([a.p, [972, 492], a.n], [b.p, [1010, 492], b.n], [c.p, [1010, 518], c.n], [d.p, [972, 518], d.n],
        [a.n[0] + b.n[0], a.n[1] + b.n[1], a.n[2] + b.n[2]]);
    }
  body.tri([tube[2][0].p, [974, 526]], [tube[2][1].p, [988, 526]], [tube[2][2].p, [981, 534]], [0, -1, 0]);

  // ---- veneer peeling along the bottom, and the torn flap of cloth
  const flaps = new Build();
  const veneerFlap = (h0, h1, f1, f0, out) =>
    flaps.quad([h0, [802, 442]], [h1, [898, 442]], [f1, [898, 518]], [f0, [802, 518]], out);
  veneerFlap([16, 24.5, ZF + 0.4], [72, 22, ZF + 0.4], [76, 13, ZF + 7], [30, 17.5, ZF + 3], [0, 0.6, 1]);
  veneerFlap([HW + 0.4, 34, 44], [HW + 0.4, 30, -18], [HW + 8, 15, -10], [HW + 4, 19, 30], [1, 0.6, 0]);
  veneerFlap([-HW - 0.4, 32, -8], [-HW - 0.4, 27, 56], [-HW - 7, 14, 50], [-HW - 3, 20, 8], [-1, 0.6, 0]);
  // the cloth flap folds out and down from the torn upper edge
  flaps.tri([[-75, 125, ZF - GD + 0.4], [912, 442]], [[-61, 135.5, ZF - GD + 0.4], [958, 442]], [[-61, 120, ZF - 3], [935, 518]], [0, 0, 1]);

  const group = new THREE.Group();
  group.name = "tabletop radio";
  group.add(body.mesh(wood, "case"), dial.mesh(glass, "dial"), knob.mesh(wood, "knob"), flaps.mesh(sheet, "peeling veneer"));
  return group;
}
