import * as THREE from "three";

// Galvanised street can, as found: tapered drum, three pressed beads, rolled rim,
// pressed foot ring, two riveted side bails (one bent), a big dent on the front right.

const W = 1024;
const PXM = 683; // pixels per metre on the outer and inner bands
const N = 16; // sides

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------------------------------------------------------------- texture */
function makeTexture() {
  const rand = mulberry32(20261210);
  const R = (a, b) => a + (b - a) * rand();
  const pick = (arr) => arr[(rand() * arr.length) | 0];
  const cv = document.createElement("canvas");
  cv.width = cv.height = 1024;
  const ctx = cv.getContext("2d");
  const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  const ph = [R(0, 6.28), R(0, 6.28), R(0, 6.28), R(0, 6.28)];
  const TAU = Math.PI * 2;
  const nz = (x, s = 1) =>
    0.5 + 0.5 * (0.45 * Math.sin((x * s * TAU * 3) / W + ph[0]) + 0.3 * Math.sin((x * s * TAU * 7) / W + ph[1]) +
      0.15 * Math.sin((x * s * TAU * 19) / W + ph[2]) + 0.1 * Math.sin((x * s * TAU * 41) / W + ph[3]));

  const region = (y0, h, fn) => { ctx.save(); ctx.beginPath(); ctx.rect(0, y0, W, h); ctx.clip(); fn(); ctx.restore(); };
  const wr = (x, r, fn) => { fn(x); if (x < r) fn(x + W); if (x > W - r) fn(x - W); };
  const dabC = (c, x, y, r, col, a) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0));
    c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
  };
  const dab = (x, y, r, col, a) => wr(x, r, (xx) => dabC(ctx, xx, y, r, col, a));
  const rect = (x, y, w, h, col, a) => wr(x, w, (xx) => { ctx.fillStyle = rgba(col, a); ctx.fillRect(xx, y, w, h); });
  const flake = (x, y, s, col, a) => wr(x, s, (xx) => {
    ctx.fillStyle = rgba(col, a); ctx.beginPath();
    const n = 5; const rot = R(0, TAU);
    for (let i = 0; i < n; i++) {
      const an = rot + (i / n) * TAU; const rr = s * R(0.45, 1);
      const px = xx + Math.cos(an) * rr * 1.3, py = y + Math.sin(an) * rr * 0.8;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath(); ctx.fill();
  });
  const stroke = (x, y, len, ang, w, col, a) => wr(x, len, (xx) => {
    ctx.strokeStyle = rgba(col, a); ctx.lineWidth = w; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(xx, y); ctx.lineTo(xx + Math.cos(ang) * len, y + Math.sin(ang) * len); ctx.stroke();
  });
  const streak = (x, y0, len, w, col, a) => {
    let xx = x; const st = Math.max(2, (len / 3) | 0);
    for (let i = 0; i < st; i++) {
      const t = i / st; const al = a * Math.pow(1 - t, 1.4) * (0.7 + 0.3 * rand()); const ww = w * (1 - 0.55 * t);
      xx += R(-0.35, 0.35);
      wr(xx, 6, (x2) => { ctx.fillStyle = rgba(col, al); ctx.fillRect(x2 - ww / 2, y0 + i * 3, ww, 3.6); });
    }
  };
  const grain = (x0, y0, w, h, n, lo, hi, amax) => {
    for (let i = 0; i < n; i++) {
      const s = 1 + ((rand() * 3) | 0);
      ctx.fillStyle = rand() < 0.5 ? rgba(lo, R(0.08, amax)) : rgba(hi, R(0.08, amax));
      ctx.fillRect((x0 + rand() * w) | 0, (y0 + rand() * h) | 0, s, s);
    }
  };
  const rustCols = [[58, 32, 16], [84, 46, 22], [104, 58, 28], [124, 70, 32]];
  const fleck = [176, 98, 40];
  const rustDab = (x, y, r, a) => {
    dab(x, y, r, pick(rustCols), a);
    if (rand() < 0.07) dab(x + R(-r, r) * 0.5, y + R(-r, r) * 0.5, R(1.5, 3.5), fleck, 0.55);
  };
  const white = [214, 214, 205];
  const dark = [34, 30, 26];
  const pits = (x0, y0, w, h, n) => {
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = rgba([28, 16, 9], R(0.3, 0.7));
      wr(x0 + rand() * w, 3, (xx) => ctx.fillRect(xx | 0, (y0 + rand() * h) | 0, 1 + (rand() * 2 | 0), 1 + (rand() * 2 | 0)));
    }
  };

  // whole sheet: neutral fill so every texel is defined
  ctx.fillStyle = "#6c6d69"; ctx.fillRect(0, 0, W, W);

  /* ===================== A: outer wall, y 0..450 (front at x 512, back seam at x 0) */
  const AH = 450;
  const yc = [0.17, 0.31, 0.45].map((y) => (0.65 - y) * PXM); // bead peaks in px
  const handleX = [256, 768];
  const lugY = [(0.65 - 0.405) * PXM, (0.65 - 0.557) * PXM];
  const dentX = 704, dentY = (0.65 - 0.31) * PXM;

  region(0, AH, () => {
    // 1 base: paler at top, darker low; broad blotches of fade and dirt
    const g = ctx.createLinearGradient(0, 0, 0, AH);
    g.addColorStop(0, "#8c8e89"); g.addColorStop(0.45, "#777974"); g.addColorStop(1, "#585954");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, AH);
    for (let i = 0; i < 170; i++) {
      const c = pick([[190, 192, 184], [190, 192, 184], [52, 54, 52], [52, 54, 52], [104, 88, 70], [100, 112, 108]]);
      dab(R(0, W), R(0, AH), R(30, 110), c, R(0.08, 0.2));
    }
    for (let i = 0; i < 90; i++) streak(R(0, W), R(30, 150), R(60, 260), R(4, 12), [46, 42, 36], R(0.07, 0.16)); // dirty water runs
    // sun on the front
    dab(512, 120, 260, [210, 212, 205], 0.12);
    // 2 spangle of the zinc, mottled
    for (let i = 0; i < 1600; i++) {
      const v = R(85, 158);
      flake(R(0, W), R(0, AH), R(4, 14), [v, v + 2, v - 2], R(0.12, 0.3));
    }
    // white rust: in creases, at the seam, round fittings
    yc.forEach((y) => {
      for (let x = 0; x < W; x += 4) {
        if (nz(x * 1.3 + y) > 0.42) dab(x, y - 12 + R(-3, 3), R(6, 15), white, R(0.1, 0.24));
        if (nz(x * 0.9 + y * 3) > 0.55) dab(x, y + 12 + R(-2, 2), R(4, 9), white, R(0.08, 0.16));
      }
    });
    for (let i = 0; i < 40; i++) {
      const x = R(0, W), y = R(20, 380);
      for (let k = 0; k < 14; k++) dab(x + R(-26, 26), y + R(-14, 14), R(4, 12), white, R(0.08, 0.2));
    }
    for (let y = 0; y < AH; y += 6) dab(R(-8, 8) + (rand() < 0.5 ? 0 : W), y, R(5, 10), white, R(0.1, 0.22));
    // 3 fine grain
    grain(0, 0, W, AH, 15000, [36, 36, 34], [200, 202, 194], 0.16);

    // bead light and shadow, pressed foot ring and rim shading
    yc.forEach((y) => {
      let gg = ctx.createLinearGradient(0, y - 13, 0, y);
      gg.addColorStop(0, "rgba(255,255,248,0)"); gg.addColorStop(1, "rgba(255,255,248,0.2)");
      ctx.fillStyle = gg; ctx.fillRect(0, y - 13, W, 13);
      gg = ctx.createLinearGradient(0, y, 0, y + 14);
      gg.addColorStop(0, "rgba(0,0,0,0)"); gg.addColorStop(1, "rgba(10,8,6,0.42)");
      ctx.fillStyle = gg; ctx.fillRect(0, y, W, 14);
      ctx.fillStyle = "rgba(20,16,12,0.35)"; ctx.fillRect(0, y - 14, W, 2);
      // grime sitting in the upper crease
      for (let x = 0; x < W; x += 5) dab(x, y - 12, R(4, 9), [48, 42, 34], R(0.1, 0.26) * (0.4 + nz(x + y)));
      ctx.fillStyle = "rgba(24,18,12,0.3)"; ctx.fillRect(0, y + 14, W, 2);
    });
    // foot ring: groove above it, ring face, edge
    ctx.fillStyle = "rgba(20,16,12,0.45)"; ctx.fillRect(0, 410, W, 5);
    ctx.fillStyle = "rgba(255,255,248,0.1)"; ctx.fillRect(0, 422, W, 8);
    ctx.fillStyle = "rgba(10,8,6,0.35)"; ctx.fillRect(0, 438, W, 12);
    // rim roll
    ctx.fillStyle = "rgba(255,255,248,0.12)"; ctx.fillRect(0, 4, W, 6);
    ctx.fillStyle = "rgba(10,8,6,0.35)"; ctx.fillRect(0, 17, W, 5);

    // lap seam at the back (wraps across x = 0)
    for (const sx of [0, W]) {
      ctx.fillStyle = "rgba(25,22,18,0.4)"; ctx.fillRect(sx - 4, 20, 2, 410);
      ctx.fillStyle = "rgba(235,235,226,0.28)"; ctx.fillRect(sx - 1, 20, 2, 410);
      ctx.fillStyle = "rgba(25,22,18,0.35)"; ctx.fillRect(sx + 2, 20, 2, 410);
    }

    // label: a paper sticker, torn and bleached, peeling
    const lab = document.createElement("canvas"); lab.width = W; lab.height = AH;
    const lc = lab.getContext("2d");
    lc.fillStyle = "#d8d0b0"; lc.fillRect(120, 252, 96, 62);
    lc.fillStyle = "#92332a"; lc.fillRect(120, 252, 96, 15);
    lc.fillStyle = "#4b4538";
    for (let k = 0; k < 4; k++) lc.fillRect(126, 274 + k * 9, R(40, 80), 2.6);
    lc.fillStyle = "rgba(180,170,140,0.7)"; lc.fillRect(120, 252, 96, 3);
    lc.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 260; i++) {
      const x = 120 + Math.pow(rand(), 0.7) * 96, y = 252 + Math.pow(rand(), 0.6) * 62;
      dabC(lc, x, y, R(3, 13), [0, 0, 0], R(0.5, 1));
    }
    lc.beginPath(); lc.moveTo(216, 252); lc.lineTo(180, 262); lc.lineTo(206, 292); lc.lineTo(216, 300); lc.closePath(); lc.fill();
    lc.beginPath(); lc.moveTo(120, 314); lc.lineTo(150, 314); lc.lineTo(130, 300); lc.closePath(); lc.fill();
    ctx.drawImage(lab, 0, 0);
    for (let i = 0; i < 70; i++) dab(R(112, 222), R(246, 320), R(3, 9), [96, 78, 40], R(0.14, 0.32)); // glue and stain
    for (let i = 0; i < 24; i++) dab(R(118, 218), R(250, 316), R(6, 14), [60, 52, 40], R(0.12, 0.25)); // grime over the paper
    for (let i = 0; i < 12; i++) rustDab(R(116, 218), R(254, 316), R(3, 6), 0.4);
    for (let i = 0; i < 18; i++) streak(R(125, 215), 300, R(20, 60), R(1.5, 3), [92, 56, 26], 0.4);

    // print: faded stencil, chipped all through
    const pc = document.createElement("canvas"); pc.width = W; pc.height = AH;
    const pt = pc.getContext("2d");
    pt.fillStyle = "#dedcce"; pt.font = "bold 50px 'Arial Black', Impact, Helvetica, Arial, sans-serif";
    pt.textAlign = "center"; pt.textBaseline = "alphabetic";
    if (pt.letterSpacing !== undefined) pt.letterSpacing = "5px";
    pt.fillText("REFUSE", 540, 207);
    pt.font = "bold 20px 'Arial Black', Impact, Helvetica, Arial, sans-serif"; if (pt.letterSpacing !== undefined) pt.letterSpacing = "3px";
    pt.fillText("NO. 14", 745, 336); pt.fillText("NO. 14", 745, 336);
    pt.fillRect(420, 220, 250, 3); pt.fillRect(420, 154, 250, 3);
    pt.globalCompositeOperation = "destination-out";
    pt.fillRect(300, 186, 460, 2.6); // stencil bridges
    for (let i = 0; i < 1100; i++) dabC(pt, R(380, 780), R(150, 345), R(1.2, 4.5), [0, 0, 0], R(0.7, 1));
    for (let i = 0; i < 70; i++) dabC(pt, R(380, 780), R(150, 345), R(8, 20), [0, 0, 0], R(0.35, 0.8));
    for (let i = 0; i < 36; i++) { // scrape lines through the print
      pt.strokeStyle = "rgba(0,0,0,0.8)"; pt.lineWidth = R(0.8, 2.2); pt.beginPath();
      const x = R(380, 780), y = R(150, 345); pt.moveTo(x, y); pt.lineTo(x + R(-40, 40), y + R(-8, 8)); pt.stroke();
    }
    ctx.globalAlpha = 0.82; ctx.drawImage(pc, 0, 0); ctx.globalAlpha = 1;

    // 4 grime, lower third and under the rim
    let gg = ctx.createLinearGradient(0, 280, 0, AH);
    gg.addColorStop(0, "rgba(38,32,26,0)"); gg.addColorStop(1, "rgba(38,32,26,0.55)");
    ctx.fillStyle = gg; ctx.fillRect(0, 280, W, AH - 280);
    for (let i = 0; i < 320; i++) dab(R(0, W), R(290, AH), R(10, 50), [44, 38, 30], R(0.06, 0.2));
    // lower third: mottled stains, white rust bloom and rust freckles so it is never one grey
    for (let i = 0; i < 60; i++) { const x = R(0, W), y = R(290, 410); for (let k = 0; k < 8; k++) dab(x + R(-24, 24), y + R(-12, 12), R(4, 11), white, R(0.08, 0.2)); }
    for (let i = 0; i < 26; i++) { const x = R(0, W), y = R(300, 410); for (let k = 0; k < 7; k++) rustDab(x + R(-20, 20), y + R(-10, 10), R(2, 6), R(0.2, 0.45)); }
    for (let i = 0; i < 160; i++) dab(R(0, W), R(280, 410), R(10, 30), pick([[120, 90, 60], [24, 20, 18], [150, 152, 146]]), R(0.07, 0.16));
    for (let i = 0; i < 60; i++) streak(R(0, W), R(290, 380), R(15, 60), R(1, 3), [80, 48, 24], R(0.25, 0.5));
    for (let i = 0; i < 70; i++) dab(R(0, W), R(280, 410), R(14, 40), pick([[110, 96, 72], [30, 26, 22], [96, 100, 96]]), R(0.08, 0.18));
    for (let i = 0; i < 100; i++) dab(R(0, W), R(18, 70), R(10, 40), [50, 44, 36], R(0.05, 0.13));
    for (let i = 0; i < 80; i++) dab(R(0, W), R(70, 300), R(8, 26), [60, 54, 44], R(0.04, 0.1));
    // lug halos: dirt and white rust
    handleX.forEach((hx) => lugY.forEach((ly) => {
      dab(hx, ly, 34, [40, 34, 28], 0.35);
      for (let k = 0; k < 16; k++) dab(hx + R(-22, 22), ly + R(-18, 18), R(4, 10), white, R(0.1, 0.2));
    }));

    // 5 worn rim: broken band of bare steel and rust, mostly rust
    for (let x = 0; x < W; x += 3) {
      const h = 12 + 14 * nz(x * 1.9 + 30) + R(-3, 3);
      for (let t = 0; t < h; t += 4) rustDab(x, t + 1, R(4, 9), 0.5 * (1 - 0.55 * (t / h)));
    }
    for (let i = 0; i < 380; i++) {
      const bare = rand() < 0.5;
      dab(R(0, W), R(1, 14), R(2.5, 7), bare ? [138, 140, 136] : [70, 40, 20], R(0.3, 0.55));
    }
    for (let x = 0; x < W; x += 6) if (nz(x * 2.3) > 0.4) dab(x, R(2, 9), R(3, 7), [182, 184, 178], 0.25); // bright worn zinc on the crest
    // foot ring: mostly rust, ragged top edge
    for (let x = 0; x < W; x += 3) {
      const h = 22 + 36 * nz(x * 1.7 + 200) + R(-4, 4);
      for (let t = 0; t < h; t += 4) rustDab(x, AH - t - 2, R(4, 10), 0.55 * (1 - 0.65 * (t / h)));
    }
    for (let i = 0; i < 260; i++) dab(R(0, W), R(412, 448), R(3, 9), [40, 24, 12], R(0.15, 0.35));
    for (let i = 0; i < 160; i++) dab(R(0, W), R(448 - 6, 450), R(3, 8), [150, 90, 40], R(0.1, 0.22));
    pits(0, 380, W, 70, 900); pits(0, 0, W, 34, 400);
    // worn bead crests: broken band of bare zinc and rust
    yc.forEach((y) => {
      for (let x = 0; x < W; x += 4) {
        if (rand() < 0.5) continue;
        const r = rand();
        if (r < 0.55) rect(x, y - 2 + R(-1.5, 1.5), R(6, 22), R(2, 4), [206, 206, 200], R(0.18, 0.35));
        else if (r < 0.85) dab(x, y + R(-3, 3), R(3, 7), [92, 54, 28], R(0.3, 0.5));
        else dab(x, y + R(-2, 4), R(2, 5), fleck, 0.35);
      }
    });
    // seam rust, with runs
    for (let y = 22; y < 430; y += 5) if (nz(y * 3 + 11) > 0.45) { dab(R(-6, 6) + (rand() < 0.5 ? 0 : W), y, R(5, 10), pick(rustCols), R(0.25, 0.5)); }
    for (let i = 0; i < 14; i++) streak(R(-5, 5) + (rand() < 0.5 ? 0 : W), R(40, 400), R(30, 110), R(1.5, 3.5), [88, 50, 24], 0.4);
    // lug rust halos and runs
    handleX.forEach((hx) => lugY.forEach((ly) => {
      for (let k = 0; k < 22; k++) rustDab(hx + R(-20, 20), ly + R(-15, 15), R(3, 8), R(0.3, 0.55));
      for (let k = 0; k < 12; k++) streak(hx + R(-16, 16), ly + R(0, 12), R(30, 150), R(1.3, 3.2), [86, 48, 22], 0.5);
    }));
    // runs from the rim and the creases: dozens, thin, some long
    for (let i = 0; i < 90; i++) streak(R(0, W), R(10, 26), rand() < 0.2 ? R(130, 260) : R(25, 130), R(1.2, 3.8), [84, 46, 22], R(0.35, 0.6));
    yc.forEach((y) => { for (let i = 0; i < 26; i++) streak(R(0, W), y - 12, R(10, 80), R(1, 2.8), [92, 54, 26], R(0.25, 0.5)); });
    for (let i = 0; i < 30; i++) streak(R(0, W), R(100, 340), R(20, 90), R(1, 2.4), [70, 60, 50], R(0.12, 0.25)); // grey grime runs
    // rust seeping below the creases at the bad spots
    for (let i = 0; i < 24; i++) {
      const y = pick(yc), x = R(0, W);
      for (let k = 0; k < 10; k++) rustDab(x + R(-16, 16), y - 12 + R(-4, 8), R(3, 8), R(0.2, 0.45));
    }

    // dent: bare steel scraped at the ridge, rust and grime in the bowl
    dab(dentX, dentY, 62, [34, 28, 22], 0.3);
    for (let i = 0; i < 46; i++) {
      const a = R(0, TAU), rr = R(30, 62);
      stroke(dentX + Math.cos(a) * rr, dentY + Math.sin(a) * rr * 0.9, R(6, 20), a + Math.PI / 2 + R(-0.4, 0.4), R(1, 2.2), [206, 206, 200], R(0.3, 0.55));
    }
    for (let i = 0; i < 30; i++) { const a = R(0, TAU), rr = R(12, 52); rustDab(dentX + Math.cos(a) * rr, dentY + Math.sin(a) * rr * 0.9 + 6, R(3, 8), R(0.3, 0.55)); }
    for (let i = 0; i < 8; i++) streak(dentX + R(-40, 40), dentY + R(20, 40), R(20, 70), R(1.5, 3), [88, 50, 24], 0.45);

    // 6 scratches and scuffs, most low and on the dragged (dent) side
    for (let i = 0; i < 220; i++) {
      const lowish = rand() < 0.75;
      const x = lowish && rand() < 0.65 ? dentX + R(-190, 130) : R(0, W);
      const y = lowish ? 190 + 255 * Math.pow(rand(), 0.7) : R(20, 200);
      const ang = rand() < 0.6 ? R(-0.35, 0.35) : R(0.9, 2.2);
      const rusty = y > 380 || y < 30;
      stroke(x, y, R(7, 46), ang, R(0.7, 1.5), rusty ? dark : pick([[214, 214, 208], [214, 214, 208], dark]), R(0.25, 0.55));
    }
    for (let i = 0; i < 140; i++) dab(R(0, W), R(20, 400), R(14, 46), pick([[110, 84, 58], [40, 36, 30], [150, 150, 142]]), R(0.05, 0.12));
    // last fade, so even the print is dirty
    for (let i = 0; i < 60; i++) dab(R(0, W), R(20, 400), R(20, 60), [70, 64, 54], R(0.03, 0.07));
  });

  /* ===================== B: inner wall, y 456..870 */
  const B0 = 456, BH = 414;
  region(B0, BH, () => {
    const g = ctx.createLinearGradient(0, B0, 0, B0 + BH);
    g.addColorStop(0, "#66655f"); g.addColorStop(0.3, "#4e4b45"); g.addColorStop(1, "#262320");
    ctx.fillStyle = g; ctx.fillRect(0, B0, W, BH);
    for (let i = 0; i < 120; i++) dab(R(0, W), R(B0, B0 + BH), R(30, 100), pick([[22, 20, 18], [84, 80, 72], [86, 52, 28], [30, 28, 24]]), R(0.06, 0.16));
    for (let i = 0; i < 900; i++) flake(R(0, W), R(B0, B0 + BH), R(4, 11), pick([[120, 120, 114], [60, 58, 54], [96, 90, 80]]), R(0.08, 0.2));
    for (let i = 0; i < 12; i++) { // tide lines
      const y = R(B0 + 40, B0 + BH - 10); const a = R(0.12, 0.26);
      for (let x = 0; x < W; x += 3) rect(x, y + 6 * Math.sin(x * 0.02 + i) + 8 * (nz(x + i * 90) - 0.5), 3, R(1, 2.4), [20, 16, 12], a);
    }
    grain(0, B0, W, BH, 14000, [14, 12, 10], [150, 148, 140], 0.3);
    for (let i = 0; i < 130; i++) streak(R(0, W), B0 + R(0, 40), R(60, 330), R(3, 10), [92, 52, 26], R(0.22, 0.42));
    for (let i = 0; i < 70; i++) streak(R(0, W), B0 + R(0, 120), R(40, 200), R(1.5, 4), [20, 17, 14], R(0.2, 0.35));
    // rim: worn, rust and bare steel
    for (let x = 0; x < W; x += 3) {
      const h = 10 + 22 * nz(x * 1.4 + 70);
      for (let t = 0; t < h; t += 4) rustDab(x, B0 + t + 1, R(4, 9), 0.55 * (1 - 0.5 * t / h));
    }
    for (let i = 0; i < 260; i++) dab(R(0, W), R(B0, B0 + 20), R(2.5, 7), [136, 138, 132], R(0.2, 0.4));
    for (let i = 0; i < 40; i++) { const x = R(0, W), y = R(B0 + 20, B0 + BH - 40); for (let k = 0; k < 10; k++) dab(x + R(-24, 24), y + R(-12, 12), R(4, 12), white, R(0.06, 0.16)); }
    for (let i = 0; i < 30; i++) { const x = R(0, W), y = R(B0 + 40, B0 + BH - 30); for (let k = 0; k < 14; k++) rustDab(x + R(-30, 30), y + R(-16, 16), R(4, 10), R(0.2, 0.4)); }
    // silt and dirt low in the can
    const gg = ctx.createLinearGradient(0, B0 + 220, 0, B0 + BH);
    gg.addColorStop(0, "rgba(18,14,10,0)"); gg.addColorStop(1, "rgba(18,14,10,0.7)");
    ctx.fillStyle = gg; ctx.fillRect(0, B0 + 220, W, BH - 220);
    for (let i = 0; i < 260; i++) dab(R(0, W), R(B0 + 280, B0 + BH), R(8, 30), [56, 46, 34], R(0.1, 0.26));
    for (let i = 0; i < 700; i++) { ctx.fillStyle = rgba(pick([[110, 96, 76], [80, 70, 54], [140, 130, 110]]), R(0.2, 0.5)); ctx.fillRect(R(0, W) | 0, R(B0 + 260, B0 + BH) | 0, 1 + (rand() * 3 | 0), 1 + (rand() * 2 | 0)); }
    pits(0, B0, W, BH, 700);
    for (let i = 0; i < 90; i++) stroke(R(0, W), R(B0 + 40, B0 + BH - 20), R(8, 40), R(-0.4, 0.4), R(0.7, 1.4), rand() < 0.5 ? [170, 170, 164] : [10, 8, 6], R(0.18, 0.4));
  });

  /* ===================== C: swatches, y 884..1024 */
  const C0 = 884, CH = 140;
  region(C0, CH, () => {
    ctx.fillStyle = "#4a443c"; ctx.fillRect(0, C0, W, CH);
    for (let i = 0; i < 40; i++) dab(R(0, W), R(C0, C0 + CH), R(20, 50), pick([[30, 26, 22], [90, 84, 74], [90, 52, 26]]), R(0.1, 0.2));
    grain(0, C0, W, CH, 3000, [20, 18, 14], [150, 146, 136], 0.3);
  });
  // floor swatch: dirt, silt, a few leaf scraps, rust at the edge (x 0..130)
  region(884, 140, () => { ctx.save(); ctx.beginPath(); ctx.rect(0, 884, 132, 140); ctx.clip();
    ctx.fillStyle = "#3a332a"; ctx.fillRect(0, 884, 132, 140);
    for (let i = 0; i < 60; i++) dab(R(0, 132), R(884, 1024), R(8, 26), pick([[22, 18, 14], [86, 70, 50], [100, 56, 28], [60, 56, 48]]), R(0.15, 0.35));
    for (let i = 0; i < 60; i++) flake(R(0, 132), R(884, 1024), R(2, 5), pick([[60, 48, 30], [50, 40, 28], [90, 88, 80]]), R(0.25, 0.5));
    grain(0, 884, 132, 140, 3000, [12, 10, 8], [110, 100, 84], 0.3);
    for (let i = 0; i < 40; i++) dab(65 + R(-60, 60), 949 + R(-60, 60), R(3, 7), [20, 16, 12], 0.5);
    ctx.restore(); });
  // underside swatch (x 140..270): rusty, dirty
  region(884, 140, () => { ctx.save(); ctx.beginPath(); ctx.rect(138, 884, 134, 140); ctx.clip();
    ctx.fillStyle = "#4b3a2c"; ctx.fillRect(138, 884, 134, 140);
    for (let i = 0; i < 90; i++) dab(R(138, 272), R(884, 1024), R(6, 24), pick(rustCols), R(0.25, 0.55));
    for (let i = 0; i < 40; i++) dab(R(138, 272), R(884, 1024), R(6, 20), [120, 122, 118], R(0.1, 0.25));
    grain(138, 884, 134, 140, 3500, [20, 14, 10], [170, 120, 80], 0.5);
    ctx.restore(); });
  // handle strip (x 290..520, y 890..1010): galvanised, rusty near the ends
  region(884, 140, () => { ctx.save(); ctx.beginPath(); ctx.rect(288, 886, 234, 130); ctx.clip();
    ctx.fillStyle = "#5e605f"; ctx.fillRect(288, 886, 234, 130);
    for (let i = 0; i < 200; i++) { const v = R(70, 140); flake(R(288, 522), R(886, 1016), R(3, 8), [v, v, v - 2], R(0.15, 0.3)); }
    for (let i = 0; i < 40; i++) dab(R(288, 522), R(886, 1016), R(8, 20), white, R(0.1, 0.2));
    for (let i = 0; i < 90; i++) dab(pick([R(288, 330), R(480, 522), R(288, 522)]), R(886, 1016), R(5, 14), pick(rustCols), R(0.3, 0.6));
    for (let i = 0; i < 20; i++) dab(R(288, 522), R(886, 1016), R(4, 9), [150, 82, 34], 0.3);
    grain(288, 886, 234, 130, 3500, [24, 20, 16], [210, 210, 202], 0.4);
    for (let i = 0; i < 40; i++) stroke(R(288, 522), R(886, 1016), R(8, 30), R(-0.2, 0.2), 1, [220, 220, 214], 0.35);
    ctx.restore(); });
  // lug plate (x 540..640): riveted, worn and rusty
  region(884, 140, () => { ctx.save(); ctx.beginPath(); ctx.rect(540, 886, 102, 130); ctx.clip();
    ctx.fillStyle = "#6e7070"; ctx.fillRect(540, 886, 102, 130);
    for (let i = 0; i < 90; i++) { const v = R(80, 150); flake(R(540, 642), R(886, 1016), R(3, 7), [v, v, v], R(0.15, 0.3)); }
    for (let i = 0; i < 80; i++) dab(R(540, 642), R(886, 1016), R(5, 12), pick(rustCols), R(0.3, 0.6));
    for (const rx of [566, 616]) {
      dab(rx, 951, 16, [70, 36, 16], 0.6);
      ctx.fillStyle = "#3a3a38"; ctx.beginPath(); ctx.arc(rx, 951, 9, 0, TAU); ctx.fill();
      ctx.fillStyle = "#8a8b86"; ctx.beginPath(); ctx.arc(rx - 2, 949, 5, 0, TAU); ctx.fill();
      dab(rx, 951, 11, [90, 48, 20], 0.35);
    }
    grain(540, 886, 102, 130, 1800, [20, 18, 14], [190, 190, 184], 0.4);
    ctx.restore(); });

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.flipY = true;
  return tex;
}

/* --------------------------------------------------------------- geometry */
function make() {
  const bodyR = (y) => 0.225 + (0.025 * y) / 0.65;
  const AY = (y) => (0.65 - y) * PXM;
  const BY = (y) => 456 + (0.65 - y) * PXM;
  const hash = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

  // dent: inward push, and a lowered, pushed-in rim beside it
  const DENT_DEG = 67.5;
  const dentAt = (thDeg, y) => {
    let d = thDeg - DENT_DEG; d = ((d + 540) % 360) - 180;
    return 0.06 * Math.exp(-0.5 * (d / 24) ** 2) * Math.exp(-0.5 * ((y - 0.31) / 0.09) ** 2) +
      0.03 * Math.exp(-0.5 * (d / 38) ** 2) * Math.exp(-0.5 * ((y - 0.65) / 0.05) ** 2);
  };
  const rimDrop = (thDeg, y) => {
    let d = thDeg - DENT_DEG; d = ((d + 540) % 360) - 180;
    const s = Math.min(1, Math.max(0, (y - 0.6) / 0.05));
    return 0.018 * Math.exp(-0.5 * (d / 30) ** 2) * s;
  };

  // uv helpers: [px, py] on the 1024 sheet
  const A = (y) => (th) => [(th / (2 * Math.PI) + 0.5) * W, AY(y)];
  const Bn = (y) => (th) => [(th / (2 * Math.PI) + 0.5) * W, BY(y)];
  const floorUV = (th, r) => [65 + Math.sin(th) * r * 300, 949 - Math.cos(th) * r * 300];
  const underUV = (th, r) => [205 + Math.sin(th) * r * 300, 949 - Math.cos(th) * r * 300];

  const prof = [];
  const P = (r, y, uvf, seg = true, center = false) => prof.push({ r, y, uvf, seg, center });
  // underside
  P(0, 0.018, (th, r) => underUV(th, 0), false, true);
  P(0.213, 0.0, (th, r) => underUV(th, 0.2));
  // foot ring
  P(0.215, 0.0, A(0.0), false);
  P(0.227, 0.014, A(0.014));
  P(0.227, 0.032, A(0.032));
  P(0.219, 0.044, A(0.044));
  // beads
  for (const yb of [0.17, 0.31, 0.45]) {
    P(bodyR(yb - 0.018), yb - 0.018, A(yb - 0.018));
    P(bodyR(yb) + 0.013, yb, A(yb));
    P(bodyR(yb + 0.018), yb + 0.018, A(yb + 0.018));
  }
  // rolled rim
  P(bodyR(0.625) + 0.001, 0.625, A(0.625));
  P(bodyR(0.638) + 0.014, 0.638, A(0.638));
  P(bodyR(0.65) + 0.008, 0.65, A(0.65));
  P(bodyR(0.644) - 0.003, 0.644, A(0.645));
  // inside
  P(bodyR(0.644) - 0.003, 0.644, Bn(0.644), false);
  P(bodyR(0.6) - 0.012, 0.6, Bn(0.6));
  P(bodyR(0.31) - 0.012, 0.31, Bn(0.31));
  P(bodyR(0.035) - 0.012, 0.035, Bn(0.035));
  P(bodyR(0.035) - 0.012, 0.035, (th, r) => floorUV(th, r), false);
  P(0, 0.03, (th, r) => floorUV(th, 0), true, true);

  const pos = [], uvs = [], idx = [];
  const addV = (x, y, z, px, py) => { pos.push(x, y, z); uvs.push(px / W, 1 - py / 1024); return pos.length / 3 - 1; };
  const rowStart = [];
  prof.forEach((p, i) => {
    rowStart.push(pos.length / 3);
    for (let j = 0; j <= N; j++) {
      const th = -Math.PI + (2 * Math.PI * j) / N;
      const deg = (th * 180) / Math.PI;
      let r = 0, y = p.y;
      if (!p.center) {
        const wob = 1 + 0.006 * (hash((j % N) + 1) - 0.5) * 2 + 0.003 * Math.sin(p.y * 9 + (j % N));
        r = Math.max(0.01, p.r * wob - dentAt(deg, p.y));
        y = p.y - rimDrop(deg, p.y);
      }
      const uv = p.uvf(th, p.r);
      addV(r * Math.sin(th), y, r * Math.cos(th), uv[0], uv[1]);
    }
  });
  for (let i = 1; i < prof.length; i++) {
    if (!prof[i].seg) continue;
    const a0 = rowStart[i - 1], b0 = rowStart[i];
    for (let j = 0; j < N; j++) {
      const a = a0 + j, b = a0 + j + 1, c = b0 + j, d = b0 + j + 1;
      if (!prof[i - 1].center) idx.push(a, b, c);
      if (!prof[i].center) idx.push(b, d, c);
      // when the row i-1 is a centre: (a,b,c) is degenerate, keep (b,d,c); when row i is a centre: keep (a,b,c)
    }
  }
  // fans: the triangle test above keeps the right one: (a,b,c) is dropped when row i-1 is a centre
  // and (b,d,c) is dropped when row i is a centre.
  const bodyVerts = pos.length / 3;

  // bails
  const tubeRings = [];
  const outerYs = [0.044, 0.152, 0.17, 0.188, 0.292, 0.31, 0.328, 0.432, 0.45, 0.468, 0.625, 0.638, 0.65];
  const dentInterp = (deg, y) => {
    let k = 0; while (k < outerYs.length - 2 && outerYs[k + 1] < y) k++;
    const t = (y - outerYs[k]) / (outerYs[k + 1] - outerYs[k]);
    return dentAt(deg, outerYs[k]) * (1 - t) + dentAt(deg, outerYs[k + 1]) * t;
  };
  let curDeg = 0;
  const wallR = (y) => bodyR(y) - dentInterp(curDeg, y);
  const bail = (thDeg, path) => {
    curDeg = thDeg;
    const th = (thDeg * Math.PI) / 180;
    const n = new THREE.Vector3(Math.sin(th), 0, Math.cos(th));
    const tt = new THREE.Vector3(Math.cos(th), 0, -Math.sin(th));
    const pts = path.map(([a, y, t]) => n.clone().multiplyScalar(wallR(y) + a).addScaledVector(tt, t).setY(y));
    const rad = 0.0085;
    const rings = [];
    pts.forEach((p, k) => {
      const d = (pts[Math.min(k + 1, pts.length - 1)].clone().sub(pts[Math.max(k - 1, 0)])).normalize();
      const side = new THREE.Vector3().crossVectors(d, tt).normalize();
      const up = new THREE.Vector3().crossVectors(d, side).normalize();
      const ring = [];
      for (let j = 0; j <= 4; j++) {
        const phi = Math.PI / 4 + (j % 4) * (Math.PI / 2);
        const q = p.clone().addScaledVector(side, Math.cos(phi) * rad).addScaledVector(up, Math.sin(phi) * rad);
        ring.push(addV(q.x, q.y, q.z, 296 + (k / (pts.length - 1)) * 218, 896 + (j / 4) * 100));
      }
      rings.push(ring);
    });
    for (let k = 0; k < rings.length - 1; k++) {
      for (let j = 0; j < 4; j++) {
        const a = rings[k][j], b = rings[k][j + 1], c = rings[k + 1][j], d = rings[k + 1][j + 1];
        idx.push(a, b, c, b, d, c);
      }
    }
    // riveted lug plates at both ends
    [path[0], path[path.length - 1]].forEach(([a, y]) => {
      const c = n.clone().multiplyScalar(wallR(y) + 0.003).setY(y);
      const w = 0.046, h = 0.034;
      const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) =>
        c.clone().addScaledVector(tt, (sx * w) / 2).addScaledVector(new THREE.Vector3(0, 1, 0), (sy * h) / 2));
      const uvq = [[548, 1004], [632, 1004], [632, 900], [548, 900]];
      const ids = q.map((v, m) => addV(v.x, v.y, v.z, uvq[m][0], uvq[m][1]));
      idx.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]);
    });
  };
  // right bail straight, left bail bent
  bail(90, [[0.002, 0.405, 0], [0.04, 0.39, 0], [0.066, 0.43, 0], [0.068, 0.52, 0], [0.04, 0.568, 0], [0.002, 0.557, 0]]);
  bail(-90, [[0.002, 0.405, 0], [0.04, 0.382, 0.008], [0.088, 0.395, 0.024], [0.108, 0.45, 0.05], [0.06, 0.5, 0.066], [0.002, 0.557, 0]]);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  // close the seam shading: average the first and last column of each profile row
  const nrm = geo.attributes.normal;
  prof.forEach((p, i) => {
    const a = rowStart[i], b = rowStart[i] + N;
    const nx = nrm.getX(a) + nrm.getX(b), ny = nrm.getY(a) + nrm.getY(b), nzv = nrm.getZ(a) + nrm.getZ(b);
    const l = Math.hypot(nx, ny, nzv) || 1;
    nrm.setXYZ(a, nx / l, ny / l, nzv / l); nrm.setXYZ(b, nx / l, ny / l, nzv / l);
  });

  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(), roughness: 0.74, metalness: 0.3, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "can";
  const group = new THREE.Group();
  group.name = "metal trash can take 2";
  group.add(mesh);
  return group;
}

export default make;
