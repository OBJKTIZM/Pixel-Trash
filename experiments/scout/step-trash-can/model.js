import * as THREE from "three";

// Step trash can (pedal bin), found junk. Metres, Y up, front +Z.
// Brushed steel gone dull: dented side, crushed rim, bent pedal, lid stuck half open, torn liner.

const N = 16;               // sides
const HINGE_Y = 0.408, HINGE_Z = -0.162;
const LID_CZ = 0.158;       // lid centre in lid space (z)

function rng(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const R = rng(20261210);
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

// ---------- geometry helpers ----------
class Builder {
  constructor() { this.p = []; this.uv = []; this.i = []; this.rings = []; }
  v(x, y, z, px, py) { this.p.push(x, y, z); this.uv.push(px / 1024, 1 - py / 1024); return this.p.length / 3 - 1; }
  quad(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.i);
    g.computeVertexNormals();
    const n = g.attributes.normal;
    for (const ring of this.rings) {
      const set = ring.pole ? ring.ids : [ring.ids[0], ring.ids[ring.ids.length - 1]];
      let x = 0, y = 0, z = 0;
      for (const id of set) { x += n.getX(id); y += n.getY(id); z += n.getZ(id); }
      const l = Math.hypot(x, y, z) || 1;
      for (const id of set) n.setXYZ(id, x / l, y / l, z / l);
    }
    return g;
  }
}
// lathe: points {r,y}, uvf(pt,i,x,z) -> [px,py] (undisplaced x,z), disp(x,y,z)->[x,y,z]
function lathe(B, pts, uvf, o = {}) {
  const { flip = false, cx = 0, cy = 0, cz = 0, disp = null } = o;
  const rows = [];
  for (const pt of pts) {
    const ids = [];
    for (let i = 0; i <= N; i++) {
      const a = Math.PI + (2 * Math.PI * i) / N;
      let x = pt.r * Math.sin(a), y = pt.y, z = pt.r * Math.cos(a);
      const [px, py] = uvf(pt, i, x, z);
      if (disp) [x, y, z] = disp(x, y, z);
      ids.push(B.v(x + cx, y + cy, z + cz, px, py));
    }
    B.rings.push({ ids, pole: pt.r < 1e-6 });
    rows.push(ids);
  }
  for (let j = 0; j < pts.length - 1; j++) {
    const r0 = pts[j].r < 1e-6, r1 = pts[j + 1].r < 1e-6;
    for (let i = 0; i < N; i++) {
      const a = rows[j][i], b = rows[j][i + 1], c = rows[j + 1][i], d = rows[j + 1][i + 1];
      const t = [];
      if (r0) t.push([b, d, c]);
      else if (r1) t.push([a, b, c]);
      else t.push([a, b, c], [b, d, c]);
      for (const [x, y, z] of t) B.i.push(...(flip ? [x, z, y] : [x, y, z]));
    }
  }
}

// ---------- the can ----------
const bodyRow = (y) => clamp((0.415 - y) * 1080, 3, 445);
function bodyUV(pt, i) { return [(i / N) * 1022 + 1, bodyRow(pt.y)]; }
function intUV(pt, i) { return [512 + 2 + (i / N) * 508, 832 + 3 + ((0.4125 - pt.y) / 0.375) * 180]; }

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

function buildBody() {
  const B = new Builder();
  const P = (r, y) => ({ r, y });
  lathe(B, [P(0.14, 0), P(0.146, 0.008), P(0.148, 0.034), P(0.142, 0.039)], bodyUV, { disp: bodyDisp });
  lathe(B, [P(0.142, 0.039), P(0.144, 0.06), P(0.149, 0.2), P(0.15, 0.34), P(0.15, 0.395)], bodyUV, { disp: bodyDisp });
  lathe(B, [P(0.15, 0.395), P(0.1535, 0.402), P(0.1535, 0.408), P(0.148, 0.4125), P(0.141, 0.4115)], bodyUV, { disp: bodyDisp });
  lathe(B, [P(0.141, 0.4115), P(0.138, 0.385), P(0.137, 0.22), P(0.13, 0.045), P(0, 0.04)], intUV, { disp: bodyDisp });
  lathe(B, [P(0.14, 0), P(0, 0)], () => [20, 20], { flip: true });
  // hinge: bracket on the back and a hex barrel
  const hy = HINGE_Y, hz = HINGE_Z;
  const bx = [-0.032, 0.032], by0 = 0.392, by1 = 0.4115, bz0 = hz - 0.006, bz1 = -0.146;
  const hu = (x, y) => [300 + (x + 0.04) * 200, 436 + y * 20];
  const bv = (x, y, z) => { const [u, v] = hu(x, z); return B.v(x, y, z, u, v); };
  const c = (xi, yi, zi) => bv(bx[xi], yi ? by1 : by0, zi ? bz1 : bz0);
  B.quad(c(0, 1, 0), c(0, 1, 1), c(1, 1, 1), c(1, 1, 0));    // top
  B.quad(c(0, 0, 0), c(0, 0, 1), c(0, 1, 1), c(0, 1, 0));    // left (-x)
  B.quad(c(1, 0, 1), c(1, 0, 0), c(1, 1, 0), c(1, 1, 1));    // right
  B.quad(c(1, 0, 0), c(0, 0, 0), c(0, 1, 0), c(1, 1, 0));    // back
  const ring = [];
  for (const x of [-0.04, 0.04]) {
    const ids = [];
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      ids.push(B.v(x, hy + Math.sin(a) * 0.0075, hz + Math.cos(a) * 0.0075, 330 + (x + 0.04) * 100, 436 + k * 2));
    }
    ring.push(ids);
  }
  for (let k = 0; k < 6; k++) {
    const k2 = (k + 1) % 6;
    B.quad(ring[0][k], ring[1][k], ring[1][k2], ring[0][k2]);
  }
  return B.geo();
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

function buildLid() {
  const B = new Builder();
  const P = (r, y) => ({ r, y: y - HINGE_Y });
  const uvf = (pt, i, x, z) => [(x + 0.165) / 0.33 * 384, 448 + (z + 0.165) / 0.33 * 384];
  const uvu = (pt, i, x, z) => [384 + (x + 0.165) / 0.33 * 384, 448 + (z + 0.165) / 0.33 * 384];
  lathe(B, [P(0.158, 0.4), P(0.158, 0.411), P(0.152, 0.417), P(0.105, 0.435), P(0.098, 0.442), P(0, 0.45)], uvf,
    { disp: lidDisp, cz: LID_CZ });
  lathe(B, [P(0.1575, 0.4005), P(0, 0.404)], uvu, { disp: lidDisp, cz: LID_CZ, flip: true });
  // hinge tab at the lid's back edge
  const tx = [-0.03, 0.03], ty = [-0.008, 0.004], tz = [0.0, 0.03];
  const tv = (xi, yi, zi) => B.v(tx[xi], ty[yi], tz[zi], 160 + xi * 60, 452 + zi * 20);
  B.quad(tv(0, 1, 0), tv(0, 1, 1), tv(1, 1, 1), tv(1, 1, 0));
  B.quad(tv(0, 0, 0), tv(0, 0, 1), tv(0, 1, 1), tv(0, 1, 0));
  B.quad(tv(1, 0, 1), tv(1, 0, 0), tv(1, 1, 0), tv(1, 1, 1));
  // thumb lip on the front edge
  const lx = [-0.022, 0.022];
  const lv = (xi, yi, zi) => B.v(lx[xi], [-0.008, 0.012][yi], [0.316, 0.332][zi], 150 + xi * 80, 458 + zi * 20);
  B.quad(lv(0, 1, 1), lv(0, 1, 0), lv(1, 1, 0), lv(1, 1, 1));
  B.quad(lv(0, 0, 1), lv(0, 1, 1), lv(1, 1, 1), lv(1, 0, 1));
  B.quad(lv(0, 0, 0), lv(0, 0, 1), lv(0, 1, 1), lv(0, 1, 0));
  B.quad(lv(1, 0, 1), lv(1, 0, 0), lv(1, 1, 0), lv(1, 1, 1));
  return B.geo();
}

function buildPedal() {
  const B = new Builder();
  const pu = (x, z) => [768 + clamp((x + 0.04) / 0.08, 0, 1) * 254 + 1, 448 + clamp((z - 0.128) / 0.1, 0, 1) * 318 + 1];
  const V = (x, y, z) => { const [u, v] = pu(x, z); return B.v(x, y, z, u, v); };
  const yt = 0.034, yb = 0.026;
  // corners: back-left, back-right, front-right, front-left; the front-left is bent down and in
  const t = [[-0.018, yt, 0.128], [0.018, yt, 0.128], [0.033, yt - 0.003, 0.222], [-0.029, yt - 0.017, 0.214]];
  const b = t.map(([x, y, z]) => [x, y - 0.008, z]);
  const T = t.map((p) => V(...p)), Bt = b.map((p) => V(...p));
  B.quad(T[0], T[3], T[2], T[1]);                // top
  B.quad(Bt[0], Bt[1], Bt[2], Bt[3]);            // bottom
  B.quad(Bt[3], Bt[2], T[2], T[3]);              // front
  B.quad(Bt[2], Bt[1], T[1], T[2]);              // right
  B.quad(Bt[0], Bt[3], T[3], T[0]);              // left
  // pivot bracket under the back of the plate, sitting on the foot ring
  const k = [[-0.026, 0, 0.138], [0.026, 0, 0.138], [0.026, 0, 0.17], [-0.026, 0, 0.17]];
  const kt = k.map(([x, , z]) => V(x, yb, z)), kb = k.map(([x, , z]) => V(x, 0.0, z));
  B.quad(kb[3], kb[2], kt[2], kt[3]);
  B.quad(kb[2], kb[1], kt[1], kt[2]);
  B.quad(kb[0], kb[3], kt[3], kt[0]);
  return B.geo();
}

function buildLiner() {
  const B = new Builder();
  const cols = 6, th0 = 0.1, th1 = 1.75;
  const rowsDef = [
    [0.122, 0.3], [0.135, 0.404], [0.156, 0.427], [0.168, 0.392], [0.174, 0.27],
  ];
  const ids = [];
  for (let j = 0; j < rowsDef.length; j++) {
    const row = [];
    for (let i = 0; i <= cols; i++) {
      const th = th0 + ((th1 - th0) * i) / cols;
      const wob = j >= 2 ? Math.sin(i * 2.3 + j) * 0.006 : 0;
      const lift = j === 2 ? Math.sin(i * 1.7) * 0.007 + (i === 3 ? 0.012 : 0) : 0;
      const r = rowsDef[j][0] + wob + (j === 4 ? 0.006 * Math.sin(i * 3.1) : 0);
      row.push(B.v(Math.sin(th) * r, rowsDef[j][1] + lift, Math.cos(th) * r, 3 + (i / cols) * 506, 836 + (j / (rowsDef.length - 1)) * 184));
    }
    ids.push(row);
  }
  for (let j = 0; j < rowsDef.length - 1; j++) for (let i = 0; i < cols; i++) {
    B.quad(ids[j][i], ids[j][i + 1], ids[j + 1][i + 1], ids[j + 1][i]);
  }
  return B.geo();
}

export default function make() {
  const tex = paintAtlas();
  const steel = new THREE.MeshStandardMaterial({ map: tex, metalness: 0.28, roughness: 0.62 });
  const linerMat = new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, alphaTest: 0.5, roughness: 0.85, metalness: 0 });

  const g = new THREE.Group();
  g.name = "step-trash-can";
  const body = new THREE.Mesh(buildBody(), steel); body.name = "body"; g.add(body);
  const pedal = new THREE.Mesh(buildPedal(), steel); pedal.name = "pedal"; g.add(pedal);
  const liner = new THREE.Mesh(buildLiner(), linerMat); liner.name = "liner"; g.add(liner);
  const lid = new THREE.Mesh(buildLid(), steel); lid.name = "lid";
  lid.position.set(0, HINGE_Y, HINGE_Z);
  lid.rotation.set(-0.88, 0.0, 0.05);     // stuck half open
  g.add(lid);
  return g;
}
