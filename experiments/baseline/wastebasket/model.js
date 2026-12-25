import * as THREE from "three";

// Baseline of the office wastebasket: the same tapered black tub, waist, foot, painted band, dropped rim, crack, print
// and torn liner, on fewer corners. The liner's ragged hems and holes are cut out in its picture, baked from the
// detailed liner onto the new faces. Metres, Y up, front +Z.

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

// ---------- the liner's picture ----------
// The detailed liner is painted into the same place as before, then redrawn onto the baseline's faces: each pixel of
// the new faces looks up what the detailed liner shows at that angle and height, and is left clear past its torn hems.

// ---------- the detailed shape (used for normals, hems and placing) ----------
const ang = (i) => (i * TAU) / NS - Math.PI;
function angDiff(a, b) { let d = a - b; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; }
const DENT_TH = -0.785, CRACK_TH = 1.178;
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

// the detailed liner's sixteen columns
const YB = [0.19, 0.14, 0.22, 0.17, 0.12, 0.21, 0.16, 0.24, 0.18, 0.13, 0.2, 0.23, 0.15, 0.19, 0.25, 0.17];
const INW = [0.004, 0.012, 0.002, 0.018, 0.026, 0.006, 0.015, 0.003, 0.01, 0.022, 0.005, 0.002, 0.016, 0.008, 0.003, 0.012];
const LEN = [0.14, 0.1, 0.05, 0.03, 0.04, 0.06, 0.05, 0.04, 0.03, 0.05, 0.04, 0.06, 0.09, 0.17, 0.23, 0.19];
const LIFT = [0.01, 0.004, 0.012, 0, 0.006, 0.014, 0.003, 0.008, 0, 0.01, 0.004, 0.012, 0.002, 0.016, 0.006, 0.01];
const HEM_R = LEN.map((L, c) => 0.1505 + 0.006 * (c % 2) + 0.05 * L * (0.6 + 0.4 * Math.sin(c * 2.3)));
// a value of the sixteen columns at any angle, straight between neighbours as the detailed faces are
function around(list, th) {
  const f = ((((th + Math.PI) / TAU) % 1) + 1) % 1 * NS, i = Math.floor(f + 1e-6), t = Math.max(0, f - i);
  return lerp(list[i % NS], list[(i + 1) % NS], t);
}
const innerHem = (th) => around(YB, th);
const outerHem = (th) => 0.33 - around(LEN, th);
// the lowest a hem gets between two angles
function lowest(hem, a, b) {
  let y = Math.min(hem(a), hem(b));
  for (let c = -NS; c <= 2 * NS; c++) if (ang(c) > a && ang(c) < b) y = Math.min(y, hem(ang(c)));
  return y;
}
const DEG = Math.PI / 180;
const GAP = [-135 * DEG, -90 * DEG];            // the outside flap is torn away here

// ---------- where the liner's picture goes ----------
const TH0 = -45 * DEG;                           // the liner's first column
const LX = 4, LW = 694;                          // its pixels across one turn
const flapRow = (y) => 782 + (0.342 - y) * 420;  // the flap outside
const innerRow = (y) => 910 + (0.342 - y) * 420; // the hang inside
const TOP = [896, 906];                          // the fold over the rim: inner edge, outer edge

function redrawLiner(tex) {
  const ctx = tex.image.getContext("2d");
  const src = ctx.getImageData(0, LIN.y, LIN.w, LIN.h), out = ctx.createImageData(LIN.w, LIN.h);
  const sample = (x, y, i) => {
    const x0 = Math.min(Math.floor(x), LIN.w - 2), y0 = clamp(Math.floor(y), 0, LIN.h - 2), fx = x - x0, fy = y - y0;
    const at = (a, b) => src.data[(b * LIN.w + a) * 4 + i];
    return lerp(lerp(at(x0, y0), at(x0 + 1, y0), fx), lerp(at(x0, y0 + 1), at(x0 + 1, y0 + 1), fx), fy);
  };
  // straight between the given [value, pixel] pairs, held at the ends
  const along = (pairs, v) => {
    for (let k = 1; k < pairs.length; k++) {
      const [a, pa] = pairs[k - 1], [b, pb] = pairs[k];
      if (v <= b) return lerp(pa, pb, clamp((v - a) / (b - a || 1)));
    }
    return pairs[pairs.length - 1][1];
  };
  const angleAt = (x) => TH0 + ((x - LX) / LW) * TAU;
  const turnOf = (th) => ((((th + Math.PI) / TAU) % 1) + 1) % 1;
  const flapY = (row) => 0.342 - (row - 782) / 420, innerY = (row) => 0.342 - (row - 910) / 420;
  // is this spot past a torn hem?
  const torn = (x, row) => {
    const th = angleAt(x);
    if (row < TOP[0] - 3) {
      const y = flapY(row), a = turnOf(th) * TAU - Math.PI;
      return y < outerHem(th) || (a > GAP[0] && a < GAP[1]);
    }
    return row >= TOP[1] + 2 && innerY(row) < innerHem(th);
  };
  for (let py = 0; py < LIN.h; py++) {
    const row = py + LIN.y + 0.5;
    for (let px = 0; px < LIN.w; px++) {
      const th = angleAt(px + 0.5), turn = turnOf(th);
      let from;
      if (row < TOP[0] - 3) from = along([[outerHem(th), 4], [0.326, 94], [0.342, 106]], flapY(row));
      else if (row < TOP[1] + 2) from = along([[TOP[0], 118], [TOP[1], 94]], row);
      else { const hem = innerHem(th); from = along([[hem, 232], [(hem + 0.32) / 2, 150], [0.321, 118], [0.342, 112]], innerY(row)); }
      const o = (py * LIN.w + px) * 4, x = turn * (LIN.w - 1);
      for (let i = 0; i < 4; i++) out.data[o + i] = sample(x, clamp(from, 0, LIN.h - 1), i);
      // part-covered pixels get part alpha, so a slanting hem is cut clean and not in steps
      let left = 0;
      for (let k = 0; k < 16; k++) if (!torn(px + ((k % 4) + 0.5) / 4, py + LIN.y + (Math.floor(k / 4) + 0.5) / 4)) left++;
      out.data[o + 3] = (out.data[o + 3] * left) / 16;
    }
  }
  ctx.putImageData(out, 0, LIN.y);
}

// ---------- the detailed normals ----------
// The normals a strip of the detailed 16 columns would have: rows of [r, y, th], read back at any angle.
function stripNormals(rows) {
  const p = [], idx = [], W = NS + 1;
  for (const row of rows) for (let c = 0; c <= NS; c++) {
    const [r, y] = row(c % NS), [rr, yy] = r > 1e-6 ? deform(r, y, ang(c % NS)) : [r, y];
    p.push(rr * Math.sin(ang(c % NS)), yy, rr * Math.cos(ang(c % NS)));
  }
  for (let k = 0; k < rows.length - 1; k++) for (let c = 0; c < NS; c++) {
    const a = k * W + c, b = a + 1, cc = a + W, d = cc + 1;
    idx.push(a, b, cc, b, d, cc);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal;
  const at = (k, c) => new THREE.Vector3().fromBufferAttribute(n, k * W + c);
  const table = rows.map((_, k) => Array.from({ length: NS }, (_, c) => (c ? at(k, c) : at(k, 0).add(at(k, NS))).normalize()));
  return (k, th) => {
    const f = ((((th + Math.PI) / TAU) % 1) + 1) % 1 * NS, i = Math.floor(f + 1e-6), t = Math.max(0, f - i);
    return table[k][i % NS].clone().lerp(table[k][(i + 1) % NS], t).normalize().toArray();
  };
}
const smoothRun = (...pts) => stripNormals(pts.map(([r, y]) => () => [r, y]));

// ---------- the baseline ----------
class Part {
  constructor() { this.p = []; this.n = []; this.uv = []; this.i = []; }
  v(p, n, px, py) { this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.uv.push(px / 1024, 1 - py / 1024); return this.p.length / 3 - 1; }
  tri(a, b, c) { this.i.push(a, b, c); }
  // a flat face of any number of corners, zig-zagged across so no corner gathers slivers
  cap(ids, flip) {
    let lo = 0, hi = ids.length - 1, turn = false;
    const t = (a, b, c) => (flip ? this.tri(ids[a], ids[c], ids[b]) : this.tri(ids[a], ids[b], ids[c]));
    while (hi - lo > 1) { if (!turn) { t(lo, lo + 1, hi); lo++; } else { t(lo, hi - 1, hi); hi--; } turn = !turn; }
  }
  mesh(name, mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.i);
    const m = new THREE.Mesh(g, mat); m.name = name; return m;
  }
}
// the radius that gives n sides the average width the detailed 16 had
const widen = (n) => (16 * Math.sin(Math.PI / 16)) / (n * Math.sin(Math.PI / n));

// The columns, in degrees from the front: one down the middle of the dent (-45), and the one nearest the crack moved on
// to it, so that the rim drops where it did.
function columns(N) {
  const list = Array.from({ length: N }, (_, k) => -45 + (360 / N) * k);
  const crack = CRACK_TH / DEG;
  let near = 0;
  list.forEach((d, k) => { if (Math.abs(d - crack) < Math.abs(list[near] - crack)) near = k; });
  list[near] = crack;
  return [...list, 315];
}

// the picture's row on the outer wall for a height, as the detailed model laid it
const WALL_ROWS = [[0, 420], [0.012, 405], [0.034, 377], [0.042, 367], [0.30, 38], [0.308, 28], [0.322, 10], [0.33, 4]];
function wallRow(y) {
  for (let i = 1; i < WALL_ROWS.length; i++) {
    const [a, pa] = WALL_ROWS[i - 1], [b, pb] = WALL_ROWS[i];
    if (y <= b) return lerp(pa, pb, clamp((y - a) / (b - a)));
  }
  return 4;
}

// Rings with different counts are joined by one band. The open rim has more sides than the wall below it.
function buildBody(S) {
  const B = new Part(), M = S.floor;
  const sides = (n) => ({ n, W: widen(n), degs: columns(n) });
  const rim = sides(S.rim), side = sides(S.wall), base = sides(S.foot);
  const pos = (C, k, r, y) => { const t = C.degs[k] * DEG, [rr, yy] = deform(r * C.W, y, t); return [Math.sin(t) * rr, yy, Math.cos(t) * rr]; };
  const footA = smoothRun([0.104, 0], [0.1155, 0.012]), footB = smoothRun([0.1155, 0.012], [0.1165, 0.034]);
  const neck = smoothRun([0.1165, 0.034], [0.112, 0.042]);
  const wall = smoothRun([0.112, 0.042], [rBody(0.10), 0.10], [rBody(0.17), 0.17], [rBody(0.222), 0.222], [rBody(0.232) + 0.0048, 0.232], [rBody(0.243), 0.243], [rBody(0.30), 0.30]);
  const lipUnder = smoothRun([rBody(0.30), 0.30], [0.1425, 0.308]);
  const lipFace = smoothRun([0.1425, 0.308], [0.143, 0.322], [0.141, 0.33]);
  const lipTop = smoothRun([0.141, 0.33], [0.133, 0.33]);
  const inner = smoothRun([0.133, 0.33], [0.1305, 0.318], [0.125, 0.24], [0.119, 0.16], [0.112, 0.07], [0.104, 0.016]);

  // outside: u by angle (the texture wraps), v by the height after the rim's drop, so that the painted band stays level
  // on faces that now run past it in one piece
  const out = (C, k, r, y, normals, n, row = null) => { const p = pos(C, k, r, y); return B.v(p, normals(n, C.degs[k] * DEG), ((C.degs[k] + 180) / 360) * 1024, row ?? wallRow(p[1])); };
  // a ring as [degrees, vertex], its last column a whole turn on from its first
  const ring = (C, r, y, normals, n, row) => C.degs.map((d, k) => [d, out(C, k, r, y, normals, n, row)]);
  const band = (lo, hi) => {
    for (let i = 0, j = 0; i < lo.length - 1 || j < hi.length - 1; ) {
      if (j >= hi.length - 1 || (i < lo.length - 1 && lo[i + 1][0] <= hi[j + 1][0])) { B.tri(lo[i][1], lo[i + 1][1], hi[j][1]); i++; }
      else { B.tri(lo[i][1], hi[j + 1][1], hi[j][1]); j++; }
    }
  };

  // the foot: flared, and drawn in again to the wall
  const FOOT = [0.1163, 0.031];
  band(ring(base, 0.104, 0, footA, 0), ring(base, ...FOOT, footB, 1));
  band(ring(base, ...FOOT, neck, 0), ring(side, 0.112, 0.042, neck, 1));

  // the wall, from the foot to the moulded band, with a corner half-way up each column the dent reaches
  const UNDER_LIP = [rBody(0.30), 0.302], LIP = [0.1428, 0.320], IN = [0.133, 0.33];
  const RIB = { 222: [rBody(0.222), 0.222, 3], 232: [rBody(0.232) + 0.0048, 0.232, 4], 243: [rBody(0.243), 0.243, 5] };
  const rib = S.rib.map((y) => ring(side, RIB[y][0], RIB[y][1], wall, RIB[y][2]));
  {
    const N = side.n, lo = ring(side, 0.112, 0.042, wall, 0).map((v) => v[1]), hi = rib[0].map((v) => v[1]);
    const dent = (k) => out(side, k, rBody(0.15), 0.15, wall, 2);
    const has = (k) => S.dent.includes(side.degs[k % N]);
    for (let k = 0; k < N; k++) {
      const [a, b, c, d] = [lo[k], lo[k + 1], hi[k], hi[k + 1]];
      const m = has(k) ? dent(k) : null, n = has(k + 1) ? dent(k + 1) : null;
      if (m !== null && n !== null) { B.tri(a, b, n); B.tri(a, n, m); B.tri(m, n, d); B.tri(m, d, c); }
      else if (m !== null) { B.tri(a, b, m); B.tri(m, b, d); B.tri(m, d, c); }
      else if (n !== null) { B.tri(a, b, n); B.tri(a, n, c); B.tri(c, n, d); }
      else { B.tri(a, b, c); B.tri(b, d, c); }
    }
  }
  // the moulded band, and on up to the lip, where the sides become the rim's
  for (let i = 1; i < rib.length; i++) band(rib[i - 1], rib[i]);
  band(rib[rib.length - 1], ring(rim, ...UNDER_LIP, wall, 6));
  // the thick lip: out under it, and in over the top
  band(ring(rim, ...UNDER_LIP, lipUnder, 0), ring(rim, ...LIP, lipFace, 1));
  band(ring(rim, ...LIP, lipFace, 2, 14), ring(rim, ...IN, lipTop, 1, 4));
  // inside, lip to floor in one, with one corner for the dent. The floor's edge never makes an outline, so it has M sides.
  // The dent corner is joined to few of the lip's corners, or the wide faces either side of it sag through the liner.
  const irow = (y) => INN.y + INN.h * (1 - y / H);
  const seam = TH0;
  const turn = (a) => (((a - seam) % TAU) + TAU) % TAU;
  const inside = (a, r, y, n, round) => {
    const [rr, yy] = deform(r, y, a);
    return B.v([Math.sin(a) * rr, yy, Math.cos(a) * rr], inner(n, a), ((seam / DEG + 180) / 360) * 1024 + (round / TAU) * 1024, irow(y));
  };
  const top = rim.degs.map((d, k) => { const a = d * DEG, round = turn(a) + (k === rim.n ? TAU : 0); return [round, inside(a, IN[0] * rim.W, IN[1], 0, round)]; });
  const floorA = Array.from({ length: M }, (_, k) => seam + (TAU / M) * k);
  // (the floor is drawn in a little, so the inside wall stays clear of the outside one round the dent)
  const floorR = 0.095, dentR = 0.1173 * rim.W;
  const floorUV = (p) => [FLOOR.cx + (p[0] / 0.104) * FLOOR.rad, FLOOR.cy + (p[2] / 0.104) * FLOOR.rad];
  const floor = floorA.map((a) => { const [r, y] = deform(floorR, 0.016, a), p = [Math.sin(a) * r, y, Math.cos(a) * r]; return B.v(p, [0, 1, 0], ...floorUV(p)); });
  const at = (c, round) => inside(c.a, c.mid ? dentR : floorR, c.mid ? 0.15 : 0.016, c.mid ? 3 : 5, round);
  const edge = [...floorA.slice(1).map((a) => ({ a })), { a: seam, mid: true }].map((c) => ({ ...c, turn: turn(c.a) })).sort((p, q) => p.turn - q.turn);
  const waist = [...edge.map((c) => [c.turn, at(c, c.turn)]), [edge[0].turn + TAU, at(edge[0], edge[0].turn + TAU)]];
  for (let i = 0, j = 0; i < waist.length - 1 || j < top.length - 1; ) {
    if (j >= top.length - 1 || (i < waist.length - 1 && waist[i + 1][0] <= top[j + 1][0] + 0.3)) { B.tri(waist[i][1], top[j][1], waist[i + 1][1]); i++; }
    else { B.tri(waist[i][1], top[j][1], top[j + 1][1]); j++; }
  }
  {
    const corner = (c) => at(c, turn(c.a));
    const low = corner({ a: seam }), mid = corner({ a: seam, mid: true });
    B.tri(low, corner({ a: floorA[M - 1] }), mid); B.tri(low, mid, corner({ a: floorA[1] }));
  }
  // floor and underside: one flat face each, no centre corner
  B.cap(floor, false);
  B.cap(Array.from({ length: base.n }, (_, k) => { const p = pos(base, k, 0.104, 0); return B.v(p, [0, -1, 0], ...floorUV(p)); }), true);
  return B;
}

function buildLiner(N, body) {
  const B = new Part(), degs = columns(N), W = widen(N);
  // the detailed liner's own normals
  const yr = [(c) => [rInner(YB[c]) - 0.003 - INW[c], YB[c]], (c) => { const y = (YB[c] + 0.32) / 2; return [rInner(y) - 0.002 - INW[c] * 0.45, y]; },
    () => [0.1285, 0.321], (c) => [0.1372, 0.334 + LIFT[c] * 0.6], (c) => [0.1458 + 0.002 * (c % 2), 0.326], (c) => [HEM_R[c], 0.33 - LEN[c]]];
  const normals = stripNormals(yr);

  const ray = new THREE.Raycaster(), solid = body.mesh("body", new THREE.MeshBasicMaterial());
  const th = (k) => degs[k] * DEG;
  const span = (k) => [k ? th(k - 1) : th(N - 1) - TAU, k < N ? th(k + 1) : th(1) + TAU];
  const place = (k, r, y) => { const [rr, yy] = deform(r, y, th(k)); return [Math.sin(th(k)) * rr, yy, Math.cos(th(k)) * rr]; };
  // keep a corner of the hang inside the can's wall
  const within = (k, p) => {
    ray.set(new THREE.Vector3(0, p[1], 0), new THREE.Vector3(Math.sin(th(k)), 0, Math.cos(th(k))));
    const hit = ray.intersectObject(solid)[0], r = Math.hypot(p[0], p[2]);
    const s = hit && r > hit.distance - 0.008 ? (hit.distance - 0.008) / r : 1;
    return [p[0] * s, p[1], p[2] * s];
  };
  const u = (k) => LX + ((degs[k] - degs[0]) / 360) * LW;
  const rows = degs.map((_, k) => {
    const [a, b] = span(k), t = th(k);
    const yi = lowest(innerHem, a, b) - 0.002;
    const yo = lowest(outerHem, a, b) - 0.002;
    const lift = around(LIFT, t) * 0.6;
    const fold = [0.147 * W, 0.331 + lift], rOut = around(HEM_R, t) * W;
    const hang = within(k, place(k, rInner(yi) - 0.003 - around(INW, t), yi));
    const inTop = place(k, 0.1305 * W, 0.333), outTop = place(k, ...fold), hem = place(k, rOut, yo);
    // the detailed fold is a soft roll; here it is one flat step, so each edge shares one normal that leans part of the
    // way round the roll, and the light runs across it without a hard line
    const lean = (i, j, f) => new THREE.Vector3(...normals(i, t)).lerp(new THREE.Vector3(...normals(j, t)), f).normalize().toArray();
    const inN = lean(2, 3, 0.35), outN = lean(3, 4, 0.75);
    return {
      a: B.v(hang, normals(0, t), u(k), innerRow(yi)),
      b: B.v(inTop, inN, u(k), innerRow(0.333)),
      c: B.v(inTop, inN, u(k), TOP[0]),
      d: B.v(outTop, outN, u(k), TOP[1]),
      e: B.v(outTop, outN, u(k), flapRow(0.334 + lift)),
      f: B.v(hem, normals(5, t), u(k), flapRow(yo)),
    };
  });
  const quad = (p, q) => (k) => { B.tri(rows[k][p], rows[k + 1][p], rows[k][q]); B.tri(rows[k + 1][p], rows[k + 1][q], rows[k][q]); };
  for (let k = 0; k < N; k++) {
    quad("a", "b")(k);
    quad("c", "d")(k);
    const a = ((th(k) + Math.PI) % TAU + TAU) % TAU - Math.PI, b = a + th(k + 1) - th(k);
    if (!(a >= GAP[0] - 0.01 && b <= GAP[1] + 0.01)) quad("e", "f")(k);
  }
  return B;
}

// sides of the open rim and the liner's fold, the wall below it, the foot and the floor inside; the columns (degrees from
// the front) that get a corner for the dent; the rings of the moulded band (mm up)
const SHAPE = { rim: 14, wall: 10, foot: 12, floor: 6, dent: [279, -45, -9], rib: [222, 232] };
const UNDER = { ...SHAPE, rim: 12 };

export default function make(step) {
  const S = step === "under" ? UNDER : SHAPE;
  const tex = buildTexture();
  redrawLiner(tex);
  tex.wrapS = THREE.RepeatWrapping;               // the faces across the back run past u = 1
  const group = new THREE.Group();
  group.name = "wastebasket";
  const body = buildBody(S);
  group.add(body.mesh("body", new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78, metalness: 0 })));
  group.add(buildLiner(S.rim, body).mesh("liner", new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.5 })));
  return group;
}
