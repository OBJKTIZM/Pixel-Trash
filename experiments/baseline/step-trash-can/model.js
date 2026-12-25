import * as THREE from "three";

// Baseline of the pedal bin: the same steel drum, rusty rim and foot, dent, half-open lid, bent pedal, torn liner and
// painting, on fewer corners. Metres, Y up, front +Z.

const HINGE_Y = 0.408, HINGE_Z = -0.162;
const LID_CZ = 0.158;       // lid centre in lid space (z)
const TAU = Math.PI * 2;

function rng(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let R = rng(20261210);      // started again by every make(), so each version is painted alike
const gauss = () => (R() + R() + R() - 1.5) * 1.6;
const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function mkCanvas(w, h) {
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas"); c.width = w; c.height = h; return c;
  }
  return new OffscreenCanvas(w, h);
}

// ---------- painting helpers ----------
function blot(ctx, x, y, r, c, a, W) {
  const d = (xx) => {
    const g = ctx.createRadialGradient(xx, y, 0, xx, y, r);
    g.addColorStop(0, rgba(c, a)); g.addColorStop(1, rgba(c, 0));
    ctx.fillStyle = g; ctx.fillRect(xx - r, y - r, 2 * r, 2 * r);
  };
  d(x);
  if (W) { if (x < r) d(x + W); if (x > W - r) d(x - W); }
}
function region(ctx, x, y, w, h, fn) {
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.translate(x, y); fn(w, h); ctx.restore();
}
function specks(ctx, w, h, n) {
  for (let i = 0; i < n; i++) {
    const s = 1 + Math.floor(R() * 4), l = R() < 0.5 ? 255 : 0;
    ctx.fillStyle = `rgba(${l},${l},${l},${0.04 + R() * 0.12})`;
    ctx.fillRect(R() * w, R() * h, s, s * (R() < 0.3 ? 2 : 1));
  }
}
function brushed(ctx, w, h, n, lenMax = 140) {
  for (let i = 0; i < n; i++) {
    const l = R() < 0.5 ? 255 : 0, len = 15 + R() * lenMax;
    ctx.fillStyle = `rgba(${l},${l},${l},${0.04 + R() * 0.07})`;
    ctx.fillRect(R() * w, R() * h, len, 1);
  }
}
function blotches(ctx, w, h, n, W, rmin = 30, rmax = 150) {
  for (let i = 0; i < n; i++) {
    const pale = R() < 0.5;
    blot(ctx, R() * w, R() * h, rmin + R() * (rmax - rmin), pale ? [200, 200, 192] : [52, 50, 44], 0.07 + R() * 0.1, W);
  }
}
function run(ctx, x, y, len, w, c, a, W) {
  for (let i = 0; i < len; i += 2) {
    const t = i / len, ww = Math.max(1, w * (1 - 0.65 * t));
    ctx.fillStyle = rgba(c, a * Math.pow(1 - t, 1.3) * (0.7 + R() * 0.5));
    const xx = x + Math.sin(i * 0.07 + x) * 0.8;
    ctx.fillRect(xx - ww / 2, y + i, ww, 2);
    if (W && xx < 4) ctx.fillRect(xx - ww / 2 + W, y + i, ww, 2);
  }
}
function rustCloud(ctx, cx, cy, sx, sy, n, W, k = 1) {
  for (let i = 0; i < n; i++) {
    const x = cx + gauss() * sx, y = cy + gauss() * sy, r = 3 + R() * 12, t = R();
    if (t < 0.6) blot(ctx, x, y, r, [72, 38, 18], (0.1 + R() * 0.14) * k, W);
    else if (t < 0.88) blot(ctx, x, y, r * 0.8, [112, 62, 28], 0.08 + R() * 0.1, W);
    else if (t < 0.95) blot(ctx, x, y, r * 0.3 + 1, [168, 98, 40], 0.25, W);
    else { ctx.fillStyle = "rgba(28,14,8,.55)"; ctx.fillRect(x, y, 1 + R() * 2, 1 + R() * 2); }
  }
}
function scratches(ctx, w, h, n, bias, W) {
  for (let i = 0; i < n; i++) {
    const x = R() * w, y = h * (1 - Math.pow(R(), bias));
    const a = (R() - 0.5) * 0.9 + (R() < 0.2 ? 1.2 : 0), len = 8 + R() * 55;
    const pale = R() < 0.6;
    ctx.strokeStyle = pale ? `rgba(215,215,208,${0.18 + R() * 0.25})` : `rgba(26,24,22,${0.2 + R() * 0.3})`;
    ctx.lineWidth = 0.6 + R() * 0.9;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); ctx.stroke();
  }
}
function wornBand(ctx, w, y0, hMax, W, pale = [190, 188, 180], rust = true) {
  let v = 0.5;
  for (let x = 0; x < w; x += 2) {
    v = clamp(v + (R() - 0.5) * 0.35, 0, 1);
    if (v > 0.42) {
      const hh = 3 + R() * hMax * v;
      ctx.fillStyle = rgba(pale, 0.35 + R() * 0.3);
      ctx.fillRect(x, y0 + R() * 3, 2, hh);
      if (rust && R() < 0.7) {
        ctx.fillStyle = rgba([84, 44, 20], 0.35 + R() * 0.3);
        ctx.fillRect(x, y0 + R() * 4 + hh * 0.3, 2, hh * 0.9);
      }
    }
  }
}

// ---------- the atlas ----------
function paintAtlas() {
  const S = 1024;
  const cv = mkCanvas(S, S), ctx = cv.getContext("2d");
  ctx.fillStyle = "#46443f"; ctx.fillRect(0, 0, S, S);

  // === A: body strip 1024 x 448 (row(y) = (0.415 - y) * 1080) ===
  region(ctx, 0, 0, 1024, 448, (W, H) => {
    let g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "rgb(160,162,157)"); g.addColorStop(0.4, "rgb(140,141,136)"); g.addColorStop(1, "rgb(98,96,90)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    blotches(ctx, W, H, 90, W);
    blotches(ctx, W, H, 40, W, 60, 200);
    for (let i = 0; i < 40; i++) blot(ctx, R() * W, R() * H, 30 + R() * 90, [112, 92, 66], 0.12 + R() * 0.1, W);
    blot(ctx, 520, 90, 220, [210, 210, 202], 0.14, W);       // sun-faded front
    brushed(ctx, W, H, 3200);
    specks(ctx, W, H, 14000);
    // grime: low, under the rim, grooves
    g = ctx.createLinearGradient(0, H * 0.5, 0, H);
    g.addColorStop(0, "rgba(34,28,20,0)"); g.addColorStop(1, "rgba(34,28,20,0.6)");
    ctx.fillStyle = g; ctx.fillRect(0, H * 0.5, W, H * 0.5);
    g = ctx.createLinearGradient(0, 18, 0, 70);
    g.addColorStop(0, "rgba(40,34,26,0.45)"); g.addColorStop(1, "rgba(40,34,26,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 18, W, 52);
    for (let i = 0; i < 130; i++) {
      const x = R() * W;
      run(ctx, x, 20 + R() * 80, 60 + R() * 260, 2 + R() * 5, [44, 36, 26], 0.08 + R() * 0.1, W);
    }
    ctx.fillStyle = "rgba(20,16,12,.65)"; ctx.fillRect(0, 404, W, 4);     // groove above the foot ring
    ctx.fillStyle = "rgba(20,16,12,.5)"; ctx.fillRect(0, 21, W, 3);       // under the bead
    ctx.fillStyle = "rgba(210,210,200,.18)"; ctx.fillRect(0, 408, W, 2);
    // water line / dent grime
    blot(ctx, 512 - 125, 205, 90, [30, 24, 18], 0.4, W);
    blot(ctx, 512 - 125, 195, 60, [20, 16, 12], 0.3, W);
    // worn edges
    wornBand(ctx, W, 2, 20, W, [196, 195, 188], true);               // rim bead
    wornBand(ctx, W, 408, 14, W, [180, 178, 170], true);             // foot ring top
    wornBand(ctx, W, 440, 8, W, [150, 130, 110], true);
    // rust: foot ring mostly, rim mostly
    ctx.fillStyle = "rgba(66,34,16,.5)";
    let top = 421;
    for (let x = 0; x < W; x += 5) { top = clamp(top + (R() - 0.5) * 7, 410, 432); ctx.fillRect(x, top, 5, H - top); }
    for (let i = 0; i < 2800; i++) {
      const y = H - Math.pow(R(), 1.9) * 120;
      rustCloud(ctx, R() * W, y, 4, 4, 1, W, 1.1);
    }
    rustCloud(ctx, 520, 410, 360, 14, 400, W);
    for (let i = 0; i < 1500; i++) rustCloud(ctx, R() * W, Math.pow(R(), 1.8) * 60, 3, 3, 1, W, 1.0);
    ctx.fillStyle = "rgba(78,40,18,.3)";
    top = 14; for (let x = 0; x < W; x += 4) { top = clamp(top + (R() - 0.5) * 6, 5, 22); ctx.fillRect(x, 0, 4, top); }
    // seam (weld at the back) and a long dent-side seam
    for (const sx of [3, 1020, 700]) {
      rustCloud(ctx, sx, 210, 3, 170, 120, W, 0.7);
    }
    // runs from rim, groove, chips
    for (let i = 0; i < 80; i++) run(ctx, R() * W, 12 + R() * 14, 40 + R() * 280, 2 + R() * 5, [86, 46, 20], 0.35 + R() * 0.25, W);
    for (let i = 0; i < 40; i++) run(ctx, R() * W, 395 + R() * 12, 15 + R() * 40, 2 + R() * 4, [70, 36, 16], 0.5, W);
    for (let i = 0; i < 46; i++) {   // chips: low down, near the seams, round the dent
      const x = R() < 0.5 ? R() * W : 350 + gauss() * 70, y = 120 + Math.pow(R(), 0.6) * 280;
      rustCloud(ctx, x, y, 5, 3, 22, W, 0.9);
      run(ctx, x, y + 3, 20 + R() * 120, 2 + R() * 3, [90, 48, 22], 0.4, W);
    }
    // faded spray tag on the right side
    ctx.save(); ctx.strokeStyle = "rgba(52,92,120,.38)"; ctx.lineWidth = 7; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath(); let px = 690, py = 190; ctx.moveTo(px, py);
    for (let i = 0; i < 26; i++) { px += 8 + R() * 8; py = 190 + Math.sin(i * 0.9) * 40 + (R() - 0.5) * 30; ctx.lineTo(px, py); }
    ctx.stroke();
    ctx.lineWidth = 3; ctx.strokeStyle = "rgba(52,92,120,.3)";
    ctx.beginPath(); ctx.arc(760, 215, 44, 0.3, 5.5); ctx.stroke(); ctx.restore();
    for (let i = 0; i < 260; i++) blot(ctx, 640 + R() * 220, 140 + R() * 120, 3 + R() * 6, [150, 150, 142], 0.18, W);  // chips through the tag
    // sticker on the front
    const sw = 250, sh = 170, sc = mkCanvas(sw, sh), sx = sc.getContext("2d");
    sx.fillStyle = "rgb(204,198,172)"; sx.fillRect(0, 0, sw, sh);
    sx.fillStyle = "rgb(150,58,46)"; sx.fillRect(0, 0, sw, 46);
    sx.fillStyle = "rgb(232,226,206)"; sx.font = "bold 30px sans-serif"; sx.textBaseline = "middle"; sx.fillText("TIDYSTEP", 14, 24);
    sx.fillStyle = "rgb(62,54,48)"; sx.font = "bold 22px sans-serif"; sx.fillText("PEDAL BIN  20 L", 14, 76);
    sx.font = "15px sans-serif"; sx.fillText("PRESS PEDAL TO OPEN", 14, 104);
    sx.fillText("KEEP LID CLEAN", 14, 126);
    sx.fillStyle = "rgb(150,58,46)"; sx.beginPath(); sx.moveTo(190, 96); sx.lineTo(230, 96); sx.lineTo(210, 140); sx.fill();
    sx.fillStyle = "rgba(190,186,170,.4)"; sx.fillRect(0, 0, sw, sh);
    for (let i = 0; i < 700; i++) { sx.fillStyle = `rgba(${R() < 0.5 ? 255 : 30},${R() < 0.5 ? 255 : 30},${R() < 0.5 ? 255 : 30},.12)`; sx.fillRect(R() * sw, R() * sh, 1 + R() * 3, 1 + R() * 3); }
    for (let i = 0; i < 90; i++) { sx.fillStyle = "rgba(90,70,40,.25)"; sx.fillRect(R() * sw, R() * sh, 1 + R() * 2, 1 + R() * 2); }
    for (let i = 0; i < 90; i++) blot(sx, R() * sw, R() * sh, 8 + R() * 25, R() < 0.6 ? [90, 76, 50] : [210, 205, 190], 0.15, 0);
    sx.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 160; i++) {  // chipped through, thicker toward the edges
      const e = R() < 0.6, x = e ? (R() < 0.5 ? R() * 25 : sw - R() * 25) : R() * sw, y = e && R() < 0.5 ? R() * sh : R() * sh;
      const g2 = sx.createRadialGradient(x, y, 0, x, y, 4 + R() * 12); g2.addColorStop(0, "rgba(0,0,0,1)"); g2.addColorStop(1, "rgba(0,0,0,0)");
      sx.fillStyle = g2; sx.fillRect(x - 20, y - 20, 40, 40);
    }
    sx.beginPath(); sx.moveTo(0, sh); sx.lineTo(0, sh - 70); sx.lineTo(55, sh - 10); sx.lineTo(95, sh); sx.fill();   // peeled corner
    sx.beginPath(); sx.moveTo(sw, 0); sx.lineTo(sw - 60, 0); sx.lineTo(sw - 14, 40); sx.lineTo(sw, 52); sx.fill();
    sx.globalCompositeOperation = "source-over";
    sx.strokeStyle = "rgba(235,232,215,.7)"; sx.lineWidth = 2;
    sx.beginPath(); sx.moveTo(0, sh - 70); sx.lineTo(55, sh - 10); sx.lineTo(95, sh); sx.stroke();
    ctx.save(); ctx.translate(512 - sw / 2, 120); ctx.drawImage(sc, 0, 0); ctx.restore();
    run(ctx, 400, 288, 100, 4, [84, 44, 20], 0.4, W); run(ctx, 470, 292, 140, 3, [60,40,30], 0.35, W); run(ctx, 590, 288, 90, 4, [84, 44, 20], 0.4, W);
    rustCloud(ctx, 400, 285, 20, 10, 40, W);
    scratches(ctx, W, H, 260, 2.2, W);
    scratches(ctx, 400, H, 90, 1.6, W);
    specks(ctx, W, H, 3000);
  });

  // === B: lid top (384 x 384 planar), ox 0 oy 448 ===
  region(ctx, 0, 448, 384, 384, (W, H) => {
    ctx.fillStyle = "rgb(96,92,84)"; ctx.fillRect(0, 0, W, H);
    const g = ctx.createRadialGradient(192, 192, 20, 192, 192, 190);
    g.addColorStop(0, "rgb(168,170,166)"); g.addColorStop(0.7, "rgb(140,141,136)"); g.addColorStop(1, "rgb(104,100,92)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(192, 192, 190, 0, 7); ctx.fill();
    blotches(ctx, W, H, 40, 0, 20, 90);
    brushed(ctx, W, H, 1500, 100);
    specks(ctx, W, H, 6000);
    ctx.strokeStyle = "rgba(25,22,18,.45)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(192, 192, 118, 0, 7); ctx.stroke();
    ctx.strokeStyle = "rgba(220,220,212,.25)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(192, 192, 122, 0, 7); ctx.stroke();
    for (let i = 0; i < 18; i++) { ctx.strokeStyle = `rgba(40,36,30,${0.04 + R() * 0.08})`; ctx.lineWidth = 6 + R() * 12; ctx.beginPath(); ctx.arc(192 + gauss() * 14, 192 + gauss() * 14, 40 + R() * 140, 0, 7); ctx.stroke(); }
    // grime ring where water sat at the plateau edge, and dirt toward the rim
    ctx.strokeStyle = "rgba(34,28,20,.3)"; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(192, 192, 112, 0, 7); ctx.stroke();
    for (let i = 0; i < 90; i++) blot(ctx, 192 + Math.cos(i) * (150 + R() * 36), 192 + Math.sin(i * 1.7) * (150 + R() * 36), 10 + R() * 22, [40, 32, 24], 0.14, 0);
    // worn, rusted rolled edge (ring r 168..190)
    for (let a = 0; a < 6.283; a += 0.012) {
      if (R() < 0.75) {
        const rr = 176 + R() * 14, x = 192 + Math.cos(a) * rr, y = 192 + Math.sin(a) * rr;
        rustCloud(ctx, x, y, 3, 3, 3, 0, 1.2);
        if (R() < 0.3) { ctx.fillStyle = "rgba(200,198,190,.45)"; ctx.fillRect(192 + Math.cos(a) * 168, 192 + Math.sin(a) * 168, 3, 3); }
      }
    }
    // rust at the hinge side (top of tile) and runs inward
    rustCloud(ctx, 192, 12, 70, 14, 300, 0);
    for (let i = 0; i < 40; i++) {
      const a = R() * 6.283, x0 = 192 + Math.cos(a) * 172, y0 = 192 + Math.sin(a) * 172;
      for (let j = 0; j < 40; j++) { ctx.fillStyle = rgba([84, 46, 22], 0.3 * (1 - j / 40)); ctx.fillRect(x0 - Math.cos(a) * j * 1.5, y0 - Math.sin(a) * j * 1.5, 2.5, 2.5); }
    }
    // bird mess, dent grime
    blot(ctx, 255, 230, 18, [210, 208, 198], 0.55, 0); blot(ctx, 262, 240, 9, [230, 228, 218], 0.6, 0); blot(ctx, 236, 248, 6, [200, 198, 188], 0.5, 0);
    blot(ctx, 290, 150, 45, [30, 24, 18], 0.4, 0);
    scratches(ctx, W, H, 180, 1.2, 0);
    specks(ctx, W, H, 1500);
  });

  // === C: lid underside (384 x 384), ox 384 oy 448 ===
  region(ctx, 384, 448, 384, 384, (W, H) => {
    ctx.fillStyle = "rgb(58,54,48)"; ctx.fillRect(0, 0, W, H);
    blotches(ctx, W, H, 50, 0, 20, 100);
    specks(ctx, W, H, 6000); brushed(ctx, W, H, 600, 80);
    for (let i = 0; i < 40; i++) blot(ctx, R() * W, R() * H, 20 + R() * 50, [22, 18, 14], 0.3, 0);
    rustCloud(ctx, 192, 192, 80, 80, 260, 0, 0.7);
    for (let a = 0; a < 6.283; a += 0.02) rustCloud(ctx, 192 + Math.cos(a) * 178, 192 + Math.sin(a) * 178, 3, 3, 3, 0, 1.2);
    rustCloud(ctx, 192, 10, 60, 12, 200, 0);
    for (let i = 0; i < 30; i++) run(ctx, 30 + R() * 320, 40 + R() * 280, 20 + R() * 80, 2 + R() * 3, [100, 54, 24], 0.3, 0);
    scratches(ctx, W, H, 90, 1.0, 0);
  });

  // === D: pedal (256 x 320), ox 768 oy 448; px=(x+.04)/.08*256, py=(z-.128)/.1*320 ===
  region(ctx, 768, 448, 256, 320, (W, H) => {
    ctx.fillStyle = "rgb(120,120,114)"; ctx.fillRect(0, 0, W, H);          // steel arm at the back
    ctx.fillStyle = "rgb(40,40,38)"; ctx.fillRect(10, 95, W - 20, H - 105);  // rubber pad
    brushed(ctx, W, H, 400, 60); specks(ctx, W, H, 3500);
    for (let y = 105; y < H - 10; y += 11) { ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fillRect(14, y, W - 28, 3); ctx.fillStyle = "rgba(160,160,150,.14)"; ctx.fillRect(14, y + 3, W - 28, 1); }
    blotches(ctx, W, H, 24, 0, 15, 70);
    wornBand(ctx, W, 96, 18, 0, [150, 146, 138], false);
    for (let i = 0; i < 30; i++) blot(ctx, 20 + R() * 215, 120 + R() * 190, 6 + R() * 20, [120, 116, 108], 0.2, 0); // chalky wear on the pad
    rustCloud(ctx, 128, 40, 60, 40, 220, 0);
    rustCloud(ctx, 128, H, 110, 18, 160, 0, 0.8);
    blot(ctx, 128, 300, 100, [20, 16, 12], 0.4, 0);
    scratches(ctx, W, H, 100, 1.1, 0);
  });

  // === E: liner (512 x 192), ox 0 oy 832 ===
  region(ctx, 0, 832, 512, 192, (W, H) => {
    ctx.fillStyle = "rgb(168,168,154)"; ctx.fillRect(0, 0, W, H);
    blotches(ctx, W, H, 70, 0, 20, 90);
    for (let i = 0; i < 40; i++) blot(ctx, R() * W, R() * H, 20 + R() * 60, [92, 78, 54], 0.22, 0);
    for (let i = 0; i < 34; i++) {  // creases and folds
      const x = R() * W, y = R() * H, a = (R() - 0.5) * 2, l = 30 + R() * 90;
      ctx.strokeStyle = R() < 0.5 ? "rgba(255,255,250,.35)" : "rgba(90,92,84,.28)"; ctx.lineWidth = 1 + R() * 2;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a + 1.4) * l, y + Math.sin(a + 1.4) * l); ctx.stroke();
    }
    specks(ctx, W, H, 4000);
    for (let i = 0; i < 25; i++) blot(ctx, R() * W, 60 + R() * 130, 8 + R() * 30, R() < 0.5 ? [96,72,44] : [60,70,50], 0.3, 0);   // stains
    blot(ctx, 256, 190, 200, [60, 46, 30], 0.35, 0);
    ctx.globalCompositeOperation = "destination-out";   // the tear: jagged lower edge and a slit
    ctx.fillStyle = "#000"; ctx.beginPath(); ctx.moveTo(0, H);
    let ty = 150; ctx.lineTo(0, ty);
    for (let x = 0; x <= W; x += 24) { ty = clamp(ty + (R() - 0.5) * 50, 112, 182); ctx.lineTo(x, ty); if (R() < 0.3) ctx.lineTo(x + 8, ty - 22 * R()); }
    ctx.lineTo(W, H); ctx.fill();
    ctx.beginPath(); ctx.moveTo(330, 60); ctx.lineTo(372, 64); ctx.lineTo(390, 90); ctx.lineTo(350, 84); ctx.lineTo(316, 74); ctx.fill();
    ctx.globalCompositeOperation = "source-over";
  });

  // === F: interior (512 x 192), ox 512 oy 832 ===
  region(ctx, 512, 832, 512, 192, (W, H) => {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "rgb(78,72,64)"); g.addColorStop(0.5, "rgb(48,44,38)"); g.addColorStop(1, "rgb(22,19,15)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    blotches(ctx, W, H, 50, W, 20, 80);
    specks(ctx, W, H, 6000);
    for (let i = 0; i < 70; i++) run(ctx, R() * W, R() * 80, 30 + R() * 120, 3 + R() * 6, [20, 16, 12], 0.25, W);
    for (let i = 0; i < 40; i++) run(ctx, R() * W, R() * 20, 20 + R() * 70, 2 + R() * 4, [98, 56, 26], 0.3, W);
    rustCloud(ctx, 256, 4, 180, 5, 160, W);
    rustCloud(ctx, 256, 190, 200, 14, 200, W, 0.8);
    for (let i = 0; i < 30; i++) blot(ctx, R() * W, 120 + R() * 70, 6 + R() * 12, [120, 100, 70], 0.2, W); // loose dirt
    ctx.fillStyle = "rgba(8,6,4,.5)"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgb(12,10,8)"; ctx.fillRect(0, H - 12, W, 12);
  });

  // mid-grey for the little hinge block (px 0..48, y 960..1024 of body strip is covered; use dedicated patch in region A? use lid-top texel patch)
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}


// ---------- the detailed shape, to take corners and shading from ----------
function bodyDisp(x, y, z) {
  const th = Math.atan2(x, z);
  let k = 1, dy = 0;
  const d1 = Math.exp(-(((th + 0.785) / 0.45) ** 2) - (((y - 0.2) / 0.11) ** 2));      // dented side
  k -= 0.24 * d1;
  const w = clamp((y - 0.37) / 0.035, 0, 1);
  const d2 = Math.exp(-(((th + 0.39) / 0.4) ** 2)) * w;                                    // crushed rim
  k -= 0.075 * d2; dy -= 0.014 * d2;
  const d3 = Math.exp(-(((th - 2.2) / 0.5) ** 2)) * w;                                     // bump at the back right
  dy -= 0.005 * d3;
  k *= 1 + 0.004 * Math.sin(th * 3 + y * 25);
  return [x * k, y + dy, z * k];
}
function lidDisp(x, y, z) {
  const th = Math.atan2(x, z), r = Math.hypot(x, z);
  let k = 1, dy = 0.004 * Math.sin(2 * th);
  const dd = Math.exp(-(((th - 0.9) / 0.55) ** 2));
  const dome = Math.exp(-(((r - 0.105) / 0.06) ** 2));
  dy -= 0.013 * dd * dome;
  const edge = Math.exp(-(((r - 0.158) / 0.02) ** 2));
  k -= 0.045 * dd * edge; dy -= 0.005 * dd * edge;
  const e2 = Math.exp(-(((th + 2.4) / 0.35) ** 2)) * edge; k -= 0.03 * e2;   // second knock near the hinge
  return [x * k, y + dy, z * k];
}

// Smooth normals of one of the detailed model's turned surfaces: rows of [radius, height], 16 sides.
// Gives back (ring, angle) -> normal.
function turnedNormals(rows, disp, flip = false, off = 0) {
  const N = 16, p = [], idx = [];
  for (const [r, y] of rows) for (let i = 0; i <= N; i++) {
    const a = Math.PI + (TAU * i) / N;
    p.push(...disp(r * Math.sin(a), y - off, r * Math.cos(a)));
  }
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < N; i++) {
    const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1, t = [];
    if (rows[j][0] < 1e-6) t.push([b, d, c]); else if (rows[j + 1][0] < 1e-6) t.push([a, b, c]); else t.push([a, b, c], [b, d, c]);
    for (const [x, y, z] of t) idx.push(...(flip ? [x, z, y] : [x, y, z]));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal;
  const at = (j, i) => new THREE.Vector3().fromBufferAttribute(n, j * (N + 1) + i);
  const table = rows.map((row, j) => Array.from({ length: N }, (_, i) => (i ? at(j, i) : at(j, 0).add(at(j, N))).normalize()));
  if (rows[rows.length - 1][0] < 1e-6) {           // a pole has one normal
    const v = new THREE.Vector3(); table[rows.length - 1].forEach((q) => v.add(q)); v.normalize();
    table[rows.length - 1] = table[rows.length - 1].map(() => v.clone());
  }
  return (ring, th) => {
    const f = ((((th - Math.PI) / TAU) % 1) + 1) % 1 * N, i = Math.floor(f + 1e-6), t = Math.max(0, f - i);
    return table[ring][i % N].clone().lerp(table[ring][(i + 1) % N], t).normalize();
  };
}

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
  // a flat face with corners given in any turn, faced away from "inside"
  flat(pts, uvs, inside) {
    const v = pts.map((p) => new THREE.Vector3(...p));
    const n = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).normalize();
    const flip = n.dot(v[0].clone().sub(new THREE.Vector3(...inside))) < 0;
    if (flip) n.negate();
    const ids = pts.map((p, k) => this.v(p, n.toArray(), uvs[k][0], uvs[k][1]));
    for (let k = 1; k < ids.length - 1; k++) flip ? this.tri(ids[0], ids[k + 1], ids[k]) : this.tri(ids[0], ids[k], ids[k + 1]);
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
const bodyRow = (y) => clamp((0.415 - y) * 1080, 3, 445);
const intRow = (y) => 832 + 3 + ((0.4125 - y) / 0.375) * 180;

// the columns of a ring, in degrees from the front, each ring from the dent's column round to it again
const columns = (n) => Array.from({ length: n }, (_, k) => -45 + (360 / n) * k);
// the wall's: the two beside the dent stand close to it, so the faces that fall into it are narrow and the label beside
// them stays in view; the rest are spread evenly
function wallColumns(n, beside) {
  const step = (360 - 2 * beside) / (n - 2);
  return [-45, ...Array.from({ length: n - 1 }, (_, k) => -45 + beside + step * k)];
}

// the rim's: even, with the one nearest the back moved on to the hinge, so the rim meets the lid there
function rimColumns(n) {
  const list = columns(n);
  list[Math.round(225 / (360 / n))] = 180;
  return list;
}

// The rim has more sides than the wall below it, and the foot its own count; one band joins each pair.
function buildBody(S) {
  const B = new Part(), M = S.floor;
  const low = turnedNormals([[0.14, 0], [0.146, 0.008], [0.148, 0.034], [0.142, 0.039]], bodyDisp);
  const wallN = turnedNormals([[0.142, 0.039], [0.144, 0.06], [0.149, 0.2], [0.15, 0.34], [0.15, 0.395]], bodyDisp);
  const rimN = turnedNormals([[0.15, 0.395], [0.1535, 0.402], [0.1535, 0.408], [0.148, 0.4125], [0.141, 0.4115]], bodyDisp);
  const inN = turnedNormals([[0.141, 0.4115], [0.138, 0.385], [0.137, 0.22], [0.13, 0.045], [0, 0.04]], bodyDisp);

  const rimD = rimColumns(S.rim), wallD = wallColumns(S.wall, S.beside), footD = columns(S.foot);
  const th = (d) => (d * Math.PI) / 180;
  const pos = (d, n, r, y) => bodyDisp(Math.sin(th(d)) * r * widen(n), y, Math.cos(th(d)) * r * widen(n));
  // outside: u by angle (the texture wraps), v by the height before any dent
  const out = (d, n, r, y, normals, row = bodyRow(y)) => B.v(pos(d, n, r, y), normals.toArray(), ((d + 180) / 360) * 1024, row);
  // a ring as [degrees, vertex], closed: the first column is met again a whole turn further on
  const ring = (list, r, y, nf, nr, row) => [...list, list[0] + 360].map((d) => [d, out(d, list.length, r, y, nf(nr, th(d)), row)]);
  // joins two rings of any counts
  const band = (lo, hi) => {
    for (let i = 0, j = 0; i < lo.length - 1 || j < hi.length - 1; ) {
      if (j >= hi.length - 1 || (i < lo.length - 1 && lo[i + 1][0] <= hi[j + 1][0])) { B.tri(lo[i][1], lo[i + 1][1], hi[j][1]); i++; }
      else { B.tri(lo[i][1], hi[j + 1][1], hi[j][1]); j++; }
    }
  };
  const ground = ring(footD, 0.1432, 0, low, 1);
  const foot = ring(footD, 0.148, 0.034, low, 2);
  band(ground, foot);
  band(foot, ring(wallD, 0.1434, 0.039, low, 3));

  // wall: groove to the rim's crest in one. The dent's column and the one outboard of it get a corner half-way up:
  // without the second, that column's straight edge hides the dent from the outline
  {
    const lo = ring(wallD, 0.1434, 0.039, wallN, 0), hi = ring(rimD, 0.153, 0.41, wallN, 4);
    const mid = (d) => out(d, S.wall, 0.149, 0.2, wallN(2, th(d)));
    const a = mid(-45), b = mid(315), n = lo.length - 1, m = hi.length - 1;
    const left = mid(wallD[n - 1]);
    B.tri(lo[0][1], lo[1][1], a); B.tri(a, lo[1][1], hi[1][1]); B.tri(a, hi[1][1], hi[0][1]);
    B.tri(lo[n - 1][1], lo[n][1], b); B.tri(lo[n - 1][1], b, left); B.tri(left, b, hi[m - 1][1]); B.tri(hi[m - 1][1], b, hi[m][1]);
    // the rest of the way round, bending in to that second corner where it meets it
    const from = B.i.length;
    band(lo.slice(1, n), hi.slice(1, m));
    const fold = (p, q, c) => {                   // splits the band's triangle on the edge p-q so that it passes through c
      for (let t = from; t < B.i.length; t += 3) for (let k = 0; k < 3; k++) {
        const u = B.i[t + k], v = B.i[t + ((k + 1) % 3)], w = B.i[t + ((k + 2) % 3)];
        if ((u === p && v === q) || (u === q && v === p)) { B.i.splice(t, 3, u, c, w); B.tri(c, v, w); return; }
      }
    };
    fold(lo[n - 1][1], hi[m - 1][1], left);
  }

  // the rusty rim: crest to inner lip
  band(ring(rimD, 0.153, 0.41, rimN, 2), ring(rimD, 0.141, 0.4125, rimN, 4));

  // inside, lip to floor in one, with one corner for the dent. The floor's edge never makes an outline, so it has M sides.
  // The picture starts at the column nearest the back and is narrowed a little, so a corner that runs past a whole turn
  // still lands in it.
  const seamTh = th(rimD.reduce((best, d) => (Math.abs(d - 180) < Math.abs(best - 180) ? d : best)));
  const turn = (a) => (((a - seamTh) % TAU) + TAU) % TAU;      // how far round from the seam
  const inside = (a, r, y, nr, round) => B.v(bodyDisp(Math.sin(a) * r, y, Math.cos(a) * r), inN(nr, a).toArray(), 514 + (round / TAU) * 430, intRow(y));
  // one ring as [how far round, vertex], closed: the first corner is met again at the end, a turn further on
  const closed = (list, r, y, nr) => {
    const v = list.map((a) => [turn(a), inside(a, r, y, nr, turn(a) % TAU)]).sort((p, q) => p[0] - q[0]);
    const first = list.find((a) => Math.abs(turn(a) - v[0][0]) < 1e-9);
    v.push([v[0][0] + TAU, inside(first, r, y, nr, v[0][0] + TAU)]);
    return v;
  };
  const top = closed(rimD.map(th), 0.141 * widen(S.rim), 0.4125, 0);
  const dentA = -Math.PI / 4;
  const floorA = Array.from({ length: M }, (_, k) => dentA + (TAU / M) * k);
  const floorR = 0.131 * widen(M), dentR = 0.137 * widen(S.rim);
  const floor = floorA.map((a) => { const p = bodyDisp(Math.sin(a) * floorR, 0.045, Math.cos(a) * floorR); return B.v(p, [0, 1, 0], 640 + p[0] * 250, 1009 + p[2] * 50); });
  // the wall's lower edge: the floor's corners, with the dent's corner (0.2 m up) in place of the one under it
  const at = (c, round) => inside(c.a, c.mid ? dentR : floorR, c.mid ? 0.2 : 0.045, 2, round);
  const edge = [...floorA.slice(1).map((a) => ({ a })), { a: dentA, mid: true }].map((c) => ({ ...c, turn: turn(c.a) })).sort((p, q) => p.turn - q.turn);
  const waist = [...edge.map((c) => [c.turn, at(c, c.turn)]), [edge[0].turn + TAU, at(edge[0], edge[0].turn + TAU)]];
  for (let i = 0, j = 0; i < waist.length - 1 || j < top.length - 1; ) {
    if (j >= top.length - 1 || (i < waist.length - 1 && waist[i + 1][0] <= top[j + 1][0])) { B.tri(waist[i][1], top[j][1], waist[i + 1][1]); i++; }
    else { B.tri(waist[i][1], top[j][1], top[j + 1][1]); j++; }
  }
  // below the dent's corner: two faces from the floor corner under it
  {
    const corner = (c) => at(c, turn(c.a));
    const under = corner({ a: dentA }), mid = corner({ a: dentA, mid: true });
    B.tri(under, corner({ a: floorA[M - 1] }), mid); B.tri(under, mid, corner({ a: floorA[1] }));
  }
  // floor and underside: one flat face each, no centre corner
  B.cap(floor, false);
  B.cap(footD.map((d) => B.v(pos(d, S.foot, 0.1432, 0), [0, -1, 0], 20, 20)), true);

  // hinge: a flat block tucked in under the rim's edge, the bracket and its barrel in one
  {
    const x = 0.036, y0 = 0.392, y1 = 0.4115, z0 = HINGE_Z - 0.0065, z1 = -0.152;
    const mid = [0, (y0 + y1) / 2, (z0 + z1) / 2];
    const face = (pts) => B.flat(pts, pts.map((p) => [300 + (p[0] + 0.04) * 200, 436 + ((p[1] - y0) / (y1 - y0)) * 9]), mid);
    face([[-x, y1, z1], [x, y1, z1], [x, y1, z0], [-x, y1, z0]]);      // top
    face([[-x, y1, z0], [x, y1, z0], [x, y0, z0], [-x, y0, z0]]);      // back
    for (const s of [-x, x]) face([[s, y0, z0], [s, y1, z0], [s, y1, z1], [s, y0, z1]]);
  }
  return B;
}

function buildLid(N, M) {
  const B = new Part(), W = widen(N);
  const nf = turnedNormals([[0.158, 0.4], [0.158, 0.411], [0.152, 0.417], [0.105, 0.435], [0.098, 0.442], [0, 0.45]], lidDisp, false, HINGE_Y);
  // columns: one down the dent on the dome, and two at the back, 30 mm either side of the middle, so the back edge is
  // straight and fills the corner beside the hinge as the detailed lid's tab does; the rest are spread evenly
  const pins = [0.9, Math.PI - 0.19, Math.PI + 0.19], gaps = pins.map((a, i) => (pins[(i + 1) % 3] - a + TAU) % TAU), parts = [1, 1, 1];
  for (let k = 3; k < N; k++) { let w = 0; [0, 2].forEach((i) => { if (gaps[i] / parts[i] > gaps[w] / parts[w]) w = i; }); parts[w]++; }
  const angles = pins.flatMap((a, i) => Array.from({ length: parts[i] }, (_, k) => a + (gaps[i] * k) / parts[i]));
  const th = (k) => angles[k % N];
  const pos = (k, r, y) => { const p = lidDisp(Math.sin(th(k)) * r, y - HINGE_Y, Math.cos(th(k)) * r); return [p[0] * W, p[1], p[2] * W + LID_CZ]; };
  const uvf0 = (a, r, ox = 0) => [ox + ((Math.sin(a) * r + 0.165) / 0.33) * 384, 448 + ((Math.cos(a) * r + 0.165) / 0.33) * 384];
  const uvf = (k, r, ox) => uvf0(th(k), r, ox);
  const ring = (r, y, ur, n) => Array.from({ length: N }, (_, k) => B.v(pos(k, r, y), n(k).toArray(), ...uvf(k, ur, 0)));
  const band = (lo, hi) => { for (let k = 0; k < N; k++) { const j = (k + 1) % N; B.tri(lo[k], lo[j], hi[k]); B.tri(lo[j], hi[j], hi[k]); } };
  const edge = ring(0.158, 0.4, 0.158, (k) => nf(0, th(k)));
  const rim = ring(0.1565, 0.415, 0.152, (k) => nf(2, th(k)));
  // the pressed ring never makes much of an outline, so it can have fewer sides (M) than the rim
  const tp = (k) => 0.9 + (TAU / M) * k;
  const press = Array.from({ length: M }, (_, k) => {
    const p = lidDisp(Math.sin(tp(k)) * 0.101, 0.4405 - HINGE_Y, Math.cos(tp(k)) * 0.101), w = widen(M);
    return B.v([p[0] * w, p[1], p[2] * w + LID_CZ], nf(3, tp(k)).add(nf(4, tp(k))).normalize().toArray(), ...uvf0(tp(k), 0.101));
  });
  band(edge, rim);
  for (let i = 0, j = 0; i < N || j < M; ) {
    if (j >= M || (i < N && (i + 1 < N ? th(i + 1) - 0.9 : TAU) <= ((j + 1) * TAU) / M + 1e-9)) { B.tri(rim[i % N], rim[(i + 1) % N], press[j % M]); i++; }
    else { B.tri(press[j % M], rim[i % N], press[(j + 1) % M]); j++; }
  }
  const tip = B.v([0, lidDisp(0, 0.449 - HINGE_Y, 0)[1], LID_CZ], nf(5, 0).toArray(), ...uvf0(0, 0));
  for (let k = 0; k < M; k++) B.tri(press[k], press[(k + 1) % M], tip);
  // the dark underside: one face
  B.cap(Array.from({ length: N }, (_, k) => B.v(pos(k, 0.158, 0.4), [0, -1, 0], ...uvf(k, 0.158, 384))), true);
  // the catch on the front edge: a thin plate, bent down at its right end to the lid, seen from both sides
  {
    const x = 0.022, yl = -0.004, y1 = 0.012, z0 = 0.312, z1 = 0.332;
    const inside = [0, yl, (z0 + z1) / 2];
    const face = (pts, across) => B.flat(pts, pts.map((p) => [150 + across(p) * 80, 458 + ((p[2] - z0) / (z1 - z0)) * 20]), inside);
    face([[-x, y1, z0], [x, y1, z0], [x, y1, z1], [-x, y1, z1]], (p) => ((p[0] + x) / (2 * x)) * 0.8);      // top
    face([[x, y1, z0], [x, yl, z0], [x, yl, z1], [x, y1, z1]], (p) => 0.8 + ((y1 - p[1]) / (y1 - yl)) * 0.2);      // the bent end
  }
  return B;
}

function buildPedal() {
  const p = [], uv = [], idx = [];
  const pu = (x, z) => [768 + clamp((x + 0.04) / 0.08, 0, 1) * 254 + 1, 448 + clamp((z - 0.128) / 0.1, 0, 1) * 318 + 1];
  const V = (x, y, z) => { const [u, v] = pu(x, z); p.push(x, y, z); uv.push(u / 1024, 1 - v / 1024); return p.length / 3 - 1; };
  const quad = (a, b, c, d) => idx.push(a, b, c, a, c, d);
  const yt = 0.034, yb = 0.026;
  // corners: back-left, back-right, front-right, front-left; the front-left is bent down and in
  const t = [[-0.018, yt, 0.128], [0.018, yt, 0.128], [0.033, yt - 0.003, 0.222], [-0.029, yt - 0.017, 0.214]];
  const b = t.map(([x, y, z]) => [x, y - 0.008, z]);
  const T = t.map((q) => V(...q)), Bt = b.map((q) => V(...q));
  quad(T[0], T[3], T[2], T[1]);                // top
  quad(Bt[0], Bt[1], Bt[2], Bt[3]);            // bottom
  quad(Bt[3], Bt[2], T[2], T[3]);              // front
  quad(Bt[2], Bt[1], T[1], T[2]);              // right
  quad(Bt[0], Bt[3], T[3], T[0]);              // left
  // pivot bracket under the back of the plate
  const k = [[-0.026, 0, 0.138], [0.026, 0, 0.138], [0.026, 0, 0.17], [-0.026, 0, 0.17]];
  const kt = k.map(([x, , z]) => V(x, yb, z)), kb = k.map(([x, , z]) => V(x, 0.0, z));
  quad(kb[3], kb[2], kt[2], kt[3]);
  quad(kb[2], kb[1], kt[1], kt[2]);
  quad(kb[0], kb[3], kt[3], kt[0]);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// The torn liner: the detailed one's corners, fewer of them. Columns are places along its six.
const LINER_ROWS = [[0.122, 0.3], [0.135, 0.404], [0.156, 0.427], [0.168, 0.392], [0.174, 0.27]];
function linerCorner(j, i, out = 0) {
  const th = 0.1 + (1.65 * i) / 6;
  const wob = j >= 2 ? Math.sin(i * 2.3 + j) * 0.006 : 0;
  const lift = j === 2 ? Math.sin(i * 1.7) * 0.007 + (i === 3 ? 0.012 : 0) : 0;
  const r = LINER_ROWS[j][0] + wob + (j === 4 ? 0.006 * Math.sin(i * 3.1) : 0) + (j === 2 ? out : 0);
  return new THREE.Vector3(Math.sin(th) * r, LINER_ROWS[j][1] + lift, Math.cos(th) * r);
}
// The fold's outer row (3) is left out, so its picture is moved to sit where it did: the short piece from the fold to
// that row gets the share of the texture that its length is of the straight run from the fold to the bottom.
function fitLinerPicture(canvas, share) {
  const c = mkCanvas(512, 192), g = c.getContext("2d");
  g.drawImage(canvas, 0, 832, 512, 192, 0, 0, 512, 192);
  const row = (j) => 4 + (j / 4) * 184, at = row(2) + share * (row(4) - row(2)), ctx = canvas.getContext("2d");
  ctx.clearRect(0, 832 + row(2), 512, 192 - row(2));
  ctx.drawImage(c, 0, row(2), 512, row(3) - row(2), 0, 832 + row(2), 512, at - row(2));
  ctx.drawImage(c, 0, row(3), 512, 192 - row(3), 0, 832 + at, 512, 192 - at);
}
function buildLiner(cols) {
  const B = new Part();
  // the detailed liner's smooth normals
  const all = [], idx = [];
  for (let j = 0; j < 5; j++) for (let i = 0; i <= 6; i++) all.push(...linerCorner(j, i).toArray());
  for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { const a = j * 7 + i; idx.push(a, a + 1, a + 8, a, a + 8, a + 7); }
  const src = new THREE.BufferGeometry();
  src.setAttribute("position", new THREE.Float32BufferAttribute(all, 3)); src.setIndex(idx); src.computeVertexNormals();
  const sn = (j, i) => new THREE.Vector3().fromBufferAttribute(src.attributes.normal, j * 7 + i);
  const at = (fn, j, i) => { const a = Math.floor(i), b = Math.min(6, a + 1); return fn(j, a).lerp(fn(j, b), i - a); };
  // without the fold's outer row, the fold itself stands a little further out, so the droop over the rim keeps its width
  const rows = [0, 1, 2, 4], out = 0.005;
  const ids = rows.map((j) => cols.map((i) => B.v(at((r, c) => linerCorner(r, c, out), j, i).toArray(), at(sn, j, i).normalize().toArray(), 10 + (i / 6) * 492, 836 + (j / 4) * 184)));
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < cols.length - 1; i++) {
    B.tri(ids[j][i], ids[j][i + 1], ids[j + 1][i + 1]); B.tri(ids[j][i], ids[j + 1][i + 1], ids[j + 1][i]);
  }
  return B;
}

// sides of the open rim, the wall below it, the foot, the floor inside, the lid's edge and its pressed ring; how far from
// the dent's column its two neighbours stand, in degrees; liner corners along the detailed one's six
const SHAPE = { rim: 14, wall: 10, foot: 12, floor: 6, beside: 22, lid: 14, press: 8, liner: [0, 1, 3, 5, 6] };
const UNDER = { ...SHAPE, rim: 12, lid: 12 };

export default function make(step) {
  const S = step === "under" ? UNDER : SHAPE;
  R = rng(20261210);
  const tex = paintAtlas();
  fitLinerPicture(tex.image, 0.23);
  tex.wrapS = THREE.RepeatWrapping;          // the faces across the back run past u = 1
  // (two-sided for the catch on the lid, which is a single thin strip)
  const steel = new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, metalness: 0.28, roughness: 0.62 });
  const linerMat = new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, alphaTest: 0.5, roughness: 0.85, metalness: 0 });

  const g = new THREE.Group();
  g.name = "step-trash-can";
  g.add(buildBody(S).mesh("body", steel));
  const pedal = new THREE.Mesh(buildPedal(), steel); pedal.name = "pedal"; g.add(pedal);
  g.add(buildLiner(S.liner).mesh("liner", linerMat));
  const lid = buildLid(S.lid, S.press).mesh("lid", steel);
  lid.position.set(0, HINGE_Y, HINGE_Z);
  lid.rotation.set(-0.88, 0.0, 0.05);     // stuck half open
  g.add(lid);
  return g;
}
