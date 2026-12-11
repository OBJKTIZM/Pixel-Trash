import * as THREE from "three";

// ---------- small helpers ----------
const TAU = Math.PI * 2;
const NS = 16; // sides
const H = 0.33;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
function smooth(a, b, x) { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }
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
function makeNoise(R, gx, gy) {
  const g = new Float32Array(gx * gy);
  for (let i = 0; i < g.length; i++) g[i] = R();
  return (u, v) => {
    const x = (u - Math.floor(u)) * gx, y = clamp(v) * (gy - 1);
    const x0 = Math.floor(x), y0 = Math.min(Math.floor(y), gy - 2);
    const fx = x - x0, fy = y - y0;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const xa = x0 % gx, xb = (x0 + 1) % gx;
    const a = g[y0 * gx + xa], b = g[y0 * gx + xb], c = g[(y0 + 1) * gx + xa], d = g[(y0 + 1) * gx + xb];
    return lerp(lerp(a, b, sx), lerp(c, d, sx), sy);
  };
}
function blob(ctx, x, y, rx, ry, col, a) {
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, `rgba(${col},${a})`);
  g.addColorStop(1, `rgba(${col},0)`);
  ctx.save(); ctx.translate(x, y); ctx.scale(rx, ry);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1, 0, TAU); ctx.fill(); ctx.restore();
}
function wrapped(ctx, w, fn) { for (const dx of [-w, 0, w]) { ctx.save(); ctx.translate(dx, 0); fn(); ctx.restore(); } }
function region(ctx, x, y, w, h, fn) {
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.translate(x, y); fn(); ctx.restore();
}
function speck(ctx, R, w, h, n, light, dark, maxs = 3) {
  for (let k = 0; k < n; k++) {
    const x = R() * w, y = R() * h, s = 1 + Math.floor(R() * maxs);
    ctx.fillStyle = R() < 0.5 ? `rgba(${light},${0.05 + R() * 0.14})` : `rgba(${dark},${0.08 + R() * 0.17})`;
    ctx.fillRect(x, y, s, s * (R() < 0.3 ? 2 : 1));
  }
}
function crack(ctx, R, x, y0, y1, width) {
  const pts = [[x, y0]];
  let cx = x;
  for (let y = y0; y < y1;) { y += 5 + R() * 9; cx += (R() - 0.5) * 9; cx = lerp(cx, x, 0.12); pts.push([cx, y]); }
  const path = (dx) => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0] + dx, p[1]) : ctx.moveTo(p[0] + dx, p[1]))); ctx.stroke(); };
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(190,190,184,0.4)"; ctx.lineWidth = 1.5; path(2.5);
  ctx.strokeStyle = "rgba(235,235,228,0.18)"; ctx.lineWidth = 6; path(0);
  ctx.strokeStyle = "rgba(6,6,6,0.95)"; ctx.lineWidth = width; path(0);
  // branches and fine crazing round it
  for (let k = 0; k < 9; k++) {
    const p = pts[1 + Math.floor(R() * (pts.length - 2))];
    ctx.strokeStyle = "rgba(8,8,8,0.7)"; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(p[0], p[1]);
    let bx = p[0], by = p[1]; const dir = R() < 0.5 ? -1 : 1;
    for (let s = 0; s < 3; s++) { bx += dir * (5 + R() * 9); by += (R() - 0.3) * 10; ctx.lineTo(bx, by); }
    ctx.stroke();
  }
  for (let k = 0; k < 40; k++) {
    const p = pts[Math.floor(R() * pts.length)];
    const sx = p[0] + (R() - 0.5) * 50, sy = p[1] + (R() - 0.5) * 24;
    ctx.strokeStyle = `rgba(10,10,10,${0.2 + R() * 0.3})`; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + (R() - 0.5) * 16, sy + (R() - 0.5) * 12); ctx.stroke();
  }
}

// ---------- texture atlas (one 1024 canvas) ----------
// outer wall   x0..1024 y0..420     (strip 1024 px = 0.785 m round the body)
// inner wall   x0..1024 y430..770
// liner        x0..700  y780..1024
// floor / base x720..920 y770..970  (disc)
const OUT = { y: 0, h: 420 }, INN = { y: 430, h: 340 }, LIN = { y: 780, w: 700, h: 244 };
const FLOOR = { cx: 820, cy: 870, rad: 95 };

function buildTexture() {
  const R = rng(1187);
  const cv = document.createElement("canvas");
  cv.width = cv.height = 1024;
  const ctx = cv.getContext("2d");
  ctx.fillStyle = "rgb(30,30,32)"; ctx.fillRect(0, 0, 1024, 1024);
  paintOuter(ctx, R);
  paintInner(ctx, R);
  paintLiner(ctx, R);
  paintFloor(ctx, R);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function paintOuter(ctx, R) {
  const w = 1024, h = OUT.h;
  const img = ctx.createImageData(w, h), d = img.data;
  const n1 = makeNoise(R, 5, 4), n2 = makeNoise(R, 14, 7), n3 = makeNoise(R, 60, 24), n4 = makeNoise(R, 120, 50);
  for (let py = 0; py < h; py++) {
    const t = 1 - py / h;
    for (let x = 0; x < w; x++) {
      const u = x / w, f = 0.5 + 0.5 * Math.cos((u - 0.5) * TAU);
      const a = n1(u, t), b = n2(u, t), c = n3(u, t), e = n4(u, t);
      // 1: base colour faded, paler in the sun (top, front)
      const fade = clamp(0.14 + 0.6 * t * (0.35 + 0.65 * f) + 0.5 * (a - 0.5) + 0.3 * (b - 0.5), 0, 1);
      let r = lerp(50, 150, fade), g = lerp(51, 152, fade), bl = lerp(54, 153, fade);
      // 3: grime and stain low down
      const low = smooth(0.55, 0.0, t);
      const gm = low * (0.35 + 0.65 * b);
      r = lerp(r, 70, gm * 0.55); g = lerp(g, 60, gm * 0.55); bl = lerp(bl, 46, gm * 0.55);
      const dk = 1 - 0.28 * low;
      const grain = (c - 0.5) * 20 + (e - 0.5) * 16;
      const i = (py * w + x) * 4;
      d[i] = clamp(r * dk + grain, 0, 255); d[i + 1] = clamp(g * dk + grain, 0, 255); d[i + 2] = clamp(bl * dk + grain, 0, 255); d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, OUT.y);
  region(ctx, 0, OUT.y, w, h, () => {
    // broad soft blotches of fade and dirt
    wrapped(ctx, w, () => {
      for (let k = 0; k < 26; k++) {
        const light = R() < 0.55, y = R() * h;
        blob(ctx, R() * w, y, 40 + R() * 120, 20 + R() * 50, light ? "170,172,172" : "20,18,16", (light ? 0.07 : 0.1) + R() * 0.08);
      }
    });
    // 7: a faded stencil on the front, and a torn label
    ctx.save();
    ctx.font = "bold 50px Impact, 'Arial Black', Arial, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    try { ctx.letterSpacing = "5px"; } catch (e) { /* ok */ }
    ctx.fillStyle = "rgba(205,203,190,0.62)";
    ctx.fillText("PAPER", 512, 188);
    ctx.font = "bold 20px Arial, sans-serif"; ctx.fillStyle = "rgba(205,203,190,0.5)";
    ctx.fillText("OFFICE  4", 512, 226);
    ctx.restore();
    // chip the print all through: paint the plastic back over it
    for (let k = 0; k < 900; k++) {
      const x = 400 + R() * 225, y = 150 + R() * 100, s = 1 + R() * 5;
      const px = ctx.getImageData(Math.round(clamp(x + 14 + R() * 30, 0, 1023)), Math.round(clamp(y + 10 + R() * 20, 0, 419)), 1, 1).data;
      ctx.fillStyle = `rgba(${px[0]},${px[1]},${px[2]},${0.55 + R() * 0.4})`;
      ctx.fillRect(x, y, s * (R() < 0.3 ? 3 : 1), s);
    }
    for (let k = 0; k < 14; k++) { // scrapes through the print
      const x = 410 + R() * 200, y = 160 + R() * 70;
      ctx.strokeStyle = `rgba(80,80,82,${0.4 + R() * 0.4})`; ctx.lineWidth = 1 + R() * 2;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 10 + R() * 40, y + (R() - 0.5) * 8); ctx.stroke();
    }
    // torn, bleached sticker on the left of the front
    ctx.save();
    ctx.translate(318, 238);
    ctx.fillStyle = "rgba(196,186,140,0.85)";
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(70, 2); ctx.lineTo(66, 14); ctx.lineTo(74, 24); ctx.lineTo(60, 32); ctx.lineTo(64, 44);
    ctx.lineTo(30, 48); ctx.lineTo(24, 38); ctx.lineTo(12, 46); ctx.lineTo(0, 44); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(90,82,60,0.55)"; ctx.lineWidth = 2;
    for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(8, 9 + k * 9); ctx.lineTo(48 - k * 6, 9 + k * 9); ctx.stroke(); }
    ctx.fillStyle = "rgba(60,54,40,0.35)"; ctx.fillRect(0, 36, 22, 8); // glue dirt
    ctx.strokeStyle = "rgba(240,236,205,0.6)"; ctx.lineWidth = 1.5; // lifted edge
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(70, 2); ctx.stroke();
    for (let k = 0; k < 120; k++) { ctx.fillStyle = `rgba(70,66,56,${0.2 + R() * 0.3})`; ctx.fillRect(R() * 74, R() * 48, 1 + R() * 3, 1 + R() * 2); }
    ctx.restore();

    // 2: fine grain all over
    speck(ctx, R, w, h, 16000, "196,198,200", "8,8,8", 3);

    // 3: grime in seams, under the lip, at the rib and foot groove
    const band = (y0, y1, a, col) => {
      const g = ctx.createLinearGradient(0, y0, 0, y1);
      g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(0.4, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = g; ctx.fillRect(0, y0, w, y1 - y0);
    };
    band(26, 66, 0.42, "12,10,8");      // under the lip
    band(125, 146, 0.4, "12,10,8");     // under the rib
    band(362, 380, 0.5, "14,10,6");     // foot groove
    band(380, 420, 0.38, "40,32,22");   // foot, splashed
    // rib catches light on its top edge
    ctx.fillStyle = "rgba(190,192,192,0.26)"; ctx.fillRect(0, 117, w, 6);
    ctx.fillStyle = "rgba(190,192,192,0.14)"; ctx.fillRect(0, 12, w, 12);
    // runs: dark drips from the lip and rib, with rain-cleaned pale tracks
    for (let k = 0; k < 150; k++) {
      const x = R() * w, y = (R() < 0.6 ? 36 : 128) + R() * 10, len = 30 + R() * (R() < 0.2 ? 280 : 110), wd = 0.8 + R() * 2.4;
      const g = ctx.createLinearGradient(0, y, 0, y + len);
      const dark = R() < 0.72;
      g.addColorStop(0, dark ? `rgba(28,22,16,${0.22 + R() * 0.25})` : "rgba(200,200,196,0.16)");
      g.addColorStop(1, dark ? "rgba(28,22,16,0)" : "rgba(200,200,196,0)");
      ctx.fillStyle = g; ctx.fillRect(x, y, wd, len);
    }
    // 4: worn edges: lip, rib, foot ring scuffed pale in broken bands
    const wear = (y0, y1, n, col, a) => {
      for (let k = 0; k < n; k++) {
        const x = R() * w, y = y0 + R() * (y1 - y0), len = 4 + R() * 30;
        ctx.strokeStyle = `rgba(${col},${a * (0.4 + R() * 0.6)})`; ctx.lineWidth = 0.8 + R() * 2.2;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y + (R() - 0.5) * 2); ctx.stroke();
      }
    };
    wear(8, 30, 420, "206,206,200", 0.55);
    wear(112, 130, 220, "196,198,196", 0.4);
    wear(378, 408, 340, "200,196,184", 0.5);
    wear(396, 418, 160, "30,24,16", 0.4);
    // chalky sun patches, top and front
    wrapped(ctx, w, () => { for (let k = 0; k < 14; k++) blob(ctx, 420 + R() * 200, 20 + R() * 150, 30 + R() * 60, 14 + R() * 30, "215,215,210", 0.08 + R() * 0.07); });
    // algae-free, but wet green-brown stain low on the back-left
    wrapped(ctx, w, () => { blob(ctx, 120, 360, 90, 40, "54,56,34", 0.3); blob(ctx, 880, 340, 70, 44, "60,50,34", 0.28); });
    // 6: scratches and scuffs, most low and on the dragged (left-front) side
    for (let k = 0; k < 280; k++) {
      const low = R() < 0.7;
      const x = low ? 170 + R() * 330 : R() * w, y = low ? 180 + R() * 230 : R() * h;
      const len = 8 + R() * 44, ang = (R() - 0.5) * 0.9, pale = R() < 0.72;
      ctx.strokeStyle = pale ? `rgba(200,202,204,${0.22 + R() * 0.4})` : `rgba(8,8,8,${0.25 + R() * 0.4})`;
      ctx.lineWidth = 0.7 + R() * 1.5;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len); ctx.stroke();
    }
    // the crack, from the drooping rim down the front right
    wrapped(ctx, w, () => {
      blob(ctx, 704, 130, 22, 100, "190,190,186", 0.12); // stress-whitened plastic
      crack(ctx, R, 704, 22, 300, 3.2);
    });
  });
}

function paintInner(ctx, R) {
  const w = 1024, h = INN.h;
  const img = ctx.createImageData(w, h), d = img.data;
  const n1 = makeNoise(R, 5, 4), n2 = makeNoise(R, 14, 7), n3 = makeNoise(R, 70, 30);
  for (let py = 0; py < h; py++) {
    const t = 1 - py / h; // 1 at the rim
    for (let x = 0; x < w; x++) {
      const u = x / w, a = n1(u, t), b = n2(u, t), c = n3(u, t);
      const fade = clamp(0.1 + 0.25 * smooth(0.5, 1, t) + 0.35 * (a - 0.5), 0, 1);
      let r = lerp(30, 76, fade), g = lerp(31, 77, fade), bl = lerp(33, 78, fade);
      const low = smooth(0.7, 0.0, t) * (0.4 + 0.6 * b);
      r = lerp(r, 48, low); g = lerp(g, 38, low); bl = lerp(bl, 28, low);
      const grain = (c - 0.5) * 16;
      const i = (py * w + x) * 4;
      d[i] = clamp(r + grain, 0, 255); d[i + 1] = clamp(g + grain, 0, 255); d[i + 2] = clamp(bl + grain, 0, 255); d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, INN.y);
  region(ctx, 0, INN.y, w, h, () => {
    wrapped(ctx, w, () => { for (let k = 0; k < 24; k++) blob(ctx, R() * w, R() * h, 40 + R() * 100, 20 + R() * 60, R() < 0.5 ? "8,8,8" : "90,76,56", 0.12 + R() * 0.12); });
    speck(ctx, R, w, h, 9000, "150,148,142", "4,4,4", 3);
    // dark grime pooled at the bottom, tide marks up the wall
    const g = ctx.createLinearGradient(0, h - 120, 0, h);
    g.addColorStop(0, "rgba(20,14,8,0)"); g.addColorStop(1, "rgba(20,14,8,0.6)");
    ctx.fillStyle = g; ctx.fillRect(0, h - 120, w, 120);
    for (let k = 0; k < 40; k++) { // tide lines
      const y = h - 30 - R() * 140, x = R() * w, len = 20 + R() * 90;
      ctx.strokeStyle = `rgba(110,92,64,${0.1 + R() * 0.2})`; ctx.lineWidth = 1 + R() * 2;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y + (R() - 0.5) * 4); ctx.stroke();
    }
    // runs down from the rim
    for (let k = 0; k < 110; k++) {
      const x = R() * w, y = 8 + R() * 10, len = 30 + R() * 200;
      const gg = ctx.createLinearGradient(0, y, 0, y + len);
      gg.addColorStop(0, `rgba(86,76,58,${0.2 + R() * 0.2})`); gg.addColorStop(1, "rgba(86,76,58,0)");
      ctx.fillStyle = gg; ctx.fillRect(x, y, 1 + R() * 2.5, len);
    }
    // rim edge worn pale, inside
    for (let k = 0; k < 300; k++) {
      const x = R() * w, y = R() * 10, len = 4 + R() * 22;
      ctx.strokeStyle = `rgba(170,172,170,${0.12 + R() * 0.35})`; ctx.lineWidth = 1 + R() * 1.5;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y + (R() - 0.5) * 2); ctx.stroke();
    }
    for (let k = 0; k < 120; k++) { // scuffs
      const x = R() * w, y = 20 + R() * (h - 40), len = 8 + R() * 36;
      ctx.strokeStyle = `rgba(150,150,148,${0.1 + R() * 0.25})`; ctx.lineWidth = 0.8 + R();
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y + (R() - 0.5) * 12); ctx.stroke();
    }
    // the crack seen from inside
    wrapped(ctx, w, () => crack(ctx, R, 704, 10, 190, 3));
  });
}

function paintLiner(ctx, R) {
  const w = LIN.w, h = LIN.h;
  region(ctx, 0, LIN.y, w, h, () => {
    ctx.fillStyle = "rgb(146,146,138)"; ctx.fillRect(0, 0, w, h);
    const n1 = makeNoise(R, 6, 4);
    for (let k = 0; k < 60; k++) { // milky, uneven film
      const light = R() < 0.5;
      blob(ctx, R() * w, R() * h, 30 + R() * 90, 14 + R() * 40, light ? "196,196,188" : "84,84,76", 0.2 + R() * 0.18);
    }
    // grime: heavier on the inside (bottom of the region) and along the bottom edges
    const g = ctx.createLinearGradient(0, h * 0.4, 0, h);
    g.addColorStop(0, "rgba(70,56,38,0)"); g.addColorStop(1, "rgba(70,56,38,0.55)");
    ctx.fillStyle = g; ctx.fillRect(0, h * 0.4, w, h * 0.6);
    for (let k = 0; k < 30; k++) blob(ctx, R() * w, 120 + R() * 120, 20 + R() * 50, 12 + R() * 30, "58,46,28", 0.18 + R() * 0.2);
    for (let k = 0; k < 18; k++) blob(ctx, R() * w, R() * 60, 15 + R() * 40, 8 + R() * 20, "90,74,50", 0.15 + R() * 0.15); // outside, lower edge
    // creases in the film: long thin lines, mostly down the hang
    for (let k = 0; k < 110; k++) {
      const x = R() * w, y = R() * h, len = 15 + R() * 80, ang = Math.PI / 2 + (R() - 0.5) * 0.9;
      ctx.strokeStyle = R() < 0.5 ? `rgba(215,215,206,${0.12 + R() * 0.2})` : `rgba(50,50,44,${0.12 + R() * 0.22})`;
      ctx.lineWidth = 0.8 + R() * 1.8;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len); ctx.stroke();
    }
    speck(ctx, R, w, h, 5000, "220,220,212", "40,36,30", 2);
    // rim line where it was pulled over the lip: a darker, dirty band
    ctx.fillStyle = "rgba(60,54,44,0.3)"; ctx.fillRect(0, 100, w, 14);
    // torn holes (transparent), ragged
    const holes = [[262, 140], [430, 150], [606, 130], [90, 160], [520, 30], [300, 38]];
    ctx.globalCompositeOperation = "destination-out";
    for (const [hx, hy] of holes) {
      const n = 9, rad = 10 + R() * 14;
      ctx.beginPath();
      for (let k = 0; k < n; k++) {
        const a = (k / n) * TAU, rr = rad * (0.5 + R() * 0.9);
        ctx.lineTo(hx + Math.cos(a) * rr * 1.2, hy + Math.sin(a) * rr);
      }
      ctx.closePath(); ctx.fillStyle = "#000"; ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
  });
}

function paintFloor(ctx, R) {
  const { cx, cy, rad } = FLOOR;
  region(ctx, cx - 100, cy - 100, 200, 200, () => {
    ctx.fillStyle = "rgb(24,24,25)"; ctx.fillRect(0, 0, 200, 200);
    for (let k = 0; k < 30; k++) blob(ctx, R() * 200, R() * 200, 20 + R() * 50, 20 + R() * 50, R() < 0.5 ? "70,56,36" : "4,4,4", 0.2 + R() * 0.25);
    speck(ctx, R, 200, 200, 3500, "130,124,110", "2,2,2", 3);
    for (let k = 0; k < 60; k++) { // loose dirt, bits of grit and paper
      const x = 100 + (R() - 0.5) * 150, y = 100 + (R() - 0.5) * 150, s = 1 + R() * 4;
      ctx.fillStyle = R() < 0.2 ? `rgba(150,146,130,${0.3 + R() * 0.3})` : `rgba(${70 + R() * 30},${56 + R() * 20},38,${0.4 + R() * 0.4})`;
      ctx.fillRect(x, y, s * (1 + R()), s);
    }
    for (let k = 0; k < 40; k++) { // scuffs under the foot
      const x = R() * 200, y = R() * 200;
      ctx.strokeStyle = `rgba(140,138,132,${0.1 + R() * 0.25})`; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (R() - 0.5) * 30, y + (R() - 0.5) * 30); ctx.stroke();
    }
  });
}

// ---------- geometry ----------
const ang = (i) => (i * TAU) / NS - Math.PI; // column 0 is the back, column 8 the front (+Z)
function angDiff(a, b) { let d = a - b; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; }
const DENT_TH = -0.785, CRACK_TH = 1.178;
// damage: a dent pushed into the wall, a slightly squashed top, the rim dropped and pushed in at the crack
function deform(r, y, th) {
  const dent = 0.021 * Math.exp(-Math.pow(angDiff(th, DENT_TH) / 0.6, 2)) * Math.exp(-Math.pow((y - 0.15) / 0.09, 2));
  r -= dent * Math.min(1, r / 0.1);
  r *= 1 + 0.011 * (y / H) * Math.cos(2 * (th - 0.6));
  const g = Math.exp(-Math.pow(angDiff(th, CRACK_TH) / 0.27, 2)) * smooth(0.27, 0.31, y);
  y -= 0.021 * g; r -= 0.0055 * g;
  return [r, y];
}
function rBody(y) { return 0.1125 + 0.0802 * (y - 0.042); }
// inner wall profile (y, r), for the liner to follow
const INNER = [[0.016, 0.104], [0.07, 0.112], [0.16, 0.119], [0.24, 0.125], [0.318, 0.1305]];
function rInner(y) {
  for (let i = 0; i < INNER.length - 1; i++) {
    const a = INNER[i], b = INNER[i + 1];
    if (y <= b[0]) return lerp(a[1], b[1], clamp((y - a[0]) / (b[0] - a[0])));
  }
  return INNER[INNER.length - 1][1];
}

function makeBuilder() {
  const pos = [], uv = [], idx = [], seams = [];
  const vtx = (r, y, th, u, py, doDeform = true) => {
    let rr = r, yy = y;
    if (doDeform) [rr, yy] = deform(r, y, th);
    pos.push(rr * Math.sin(th), yy, rr * Math.cos(th));
    uv.push(u, 1 - py / 1024);
  };
  // rows: [{py, at:(c)=>[r,y]}]; atlas x range [ux, ux+uw] in px
  function chain(rows, ux, uw, skip) {
    const base = pos.length / 3;
    rows.forEach((row) => {
      for (let c = 0; c <= NS; c++) {
        const [r, y] = row.at(c % NS);
        vtx(r, y, ang(c % NS), (ux + (c / NS) * uw) / 1024, row.py);
      }
      const rb = pos.length / 3 - (NS + 1);
      seams.push([rb, rb + NS]);
    });
    for (let k = 0; k < rows.length - 1; k++) {
      for (let c = 0; c < NS; c++) {
        if (skip && skip(k, c)) continue;
        const a = base + k * (NS + 1) + c, b = a + 1, cc = a + NS + 1, d = cc + 1;
        idx.push(a, b, cc, b, d, cc);
      }
    }
  }
  function fan(r, y, down) {
    const base = pos.length / 3;
    for (let c = 0; c <= NS; c++) {
      const th = ang(c % NS);
      vtx(r, y, th, (FLOOR.cx + (Math.sin(th) * r / 0.104) * FLOOR.rad) / 1024, FLOOR.cy + (Math.cos(th) * r / 0.104) * FLOOR.rad);
    }
    // vtx pushed uv with py as given; fix: py above is already the pixel row
    const centre = pos.length / 3;
    vtx(0, y, 0, FLOOR.cx / 1024, FLOOR.cy, false);
    for (let c = 0; c < NS; c++) (down ? idx.push(base + c, centre, base + c + 1) : idx.push(base + c, base + c + 1, centre));
  }
  function finish() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const n = g.attributes.normal;
    for (const [a, b] of seams) {
      const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b);
      const l = Math.hypot(x, y, z) || 1;
      n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l);
    }
    return g;
  }
  return { chain, fan, finish };
}
const row = (r, y, py) => ({ py: OUT.y + py, at: () => [r, y] });
const irow = (r, y) => ({ py: INN.y + INN.h * (1 - y / H), at: () => [r, y] });

function buildBody() {
  const b = makeBuilder();
  const bodyRow = (y, py, extra = 0) => row(rBody(y) + extra, y, py);
  // outer wall, lip and rim top
  b.chain([row(0.104, 0, 420), row(0.1155, 0.012, 405)], 0, 1024);
  b.chain([row(0.1155, 0.012, 405), row(0.1165, 0.034, 377)], 0, 1024);
  b.chain([row(0.1165, 0.034, 377), row(0.112, 0.042, 367)], 0, 1024);
  b.chain([
    row(0.112, 0.042, 367), bodyRow(0.10, 293), bodyRow(0.17, 204), bodyRow(0.222, 137),
    bodyRow(0.232, 125, 0.0048), bodyRow(0.243, 111), bodyRow(0.30, 38),
  ], 0, 1024);
  b.chain([bodyRow(0.30, 38), row(0.1425, 0.308, 28)], 0, 1024);
  b.chain([row(0.1425, 0.308, 28), row(0.143, 0.322, 10), row(0.141, 0.33, 4)], 0, 1024);
  b.chain([row(0.141, 0.33, 4), row(0.133, 0.33, 14)], 0, 1024);
  // inner wall
  b.chain([
    irow(0.133, 0.33), irow(0.1305, 0.318), irow(0.125, 0.24), irow(0.119, 0.16), irow(0.112, 0.07), irow(0.104, 0.016),
  ], 0, 1024);
  b.fan(0.104, 0.016, false); // floor
  b.fan(0.104, 0, true);      // underside
  return b.finish();
}

function buildLiner() {
  const b = makeBuilder();
  const yb = [0.19, 0.14, 0.22, 0.17, 0.12, 0.21, 0.16, 0.24, 0.18, 0.13, 0.2, 0.23, 0.15, 0.19, 0.25, 0.17];
  const inw = [0.004, 0.012, 0.002, 0.018, 0.026, 0.006, 0.015, 0.003, 0.01, 0.022, 0.005, 0.002, 0.016, 0.008, 0.003, 0.012];
  const L = [0.14, 0.1, 0.05, 0.03, 0.04, 0.06, 0.05, 0.04, 0.03, 0.05, 0.04, 0.06, 0.09, 0.17, 0.23, 0.19];
  const lift = [0.01, 0.004, 0.012, 0, 0.006, 0.014, 0.003, 0.008, 0, 0.01, 0.004, 0.012, 0.002, 0.016, 0.006, 0.01];
  const py = (v) => LIN.y + v; // local py inside the liner region
  const rows = [
    { py: py(232), at: (c) => [rInner(yb[c]) - 0.003 - inw[c], yb[c]] },
    { py: py(150), at: (c) => { const y = (yb[c] + 0.32) / 2; return [rInner(y) - 0.002 - inw[c] * 0.45, y]; } },
    { py: py(118), at: () => [0.1285, 0.321] },
    { py: py(106), at: (c) => [0.1372, 0.334 + lift[c] * 0.6] },
    { py: py(94), at: (c) => [0.1458 + 0.002 * (c % 2), 0.326] },
    { py: py(4), at: (c) => [0.1485 + 0.006 * (c % 2) + 0.002 + 0.05 * L[c] * (0.6 + 0.4 * Math.sin(c * 2.3)), 0.33 - L[c]] },
  ];
  // the outside is torn away between columns 2 and 4; the inside is torn at 13..14 near the rim
  const skip = (k, c) => (k === 4 && (c === 2 || c === 3));
  b.chain(rows, 0, LIN.w, skip);
  return b.finish();
}

export default function make() {
  const tex = buildTexture();
  const group = new THREE.Group();
  group.name = "wastebasket";
  const body = new THREE.Mesh(
    buildBody(),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78, metalness: 0 })
  );
  body.name = "body";
  const liner = new THREE.Mesh(
    buildLiner(),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.5 })
  );
  liner.name = "liner";
  group.add(body, liner);
  return group;
}
