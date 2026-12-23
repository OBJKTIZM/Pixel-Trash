import * as THREE from "three";

// Baseline of the gas cylinder: the same bottle, foot ring, dents, neck collar and crushed leaning cap, on fewer corners.
// One shell. The wall is one long face per side, with more corners only round the low dent; the cap's ribs are painted.

const H = 1.4;
const SEG = 20;

// Profile: [radius, height] from the middle of the base up to the top of the cap.
const PROFILE = [
  [0.0, 0.034], [0.05, 0.030], [0.082, 0.016], [0.094, 0.0],        // domed base inside the foot ring
  [0.101, 0.0], [0.103, 0.030], [0.101, 0.046],                      // foot ring (flat foot, worn lip)
  [0.108, 0.052], [0.1135, 0.075], [0.115, 0.115],                   // base rounds out into the wall
  [0.115, 0.30], [0.115, 0.50], [0.115, 0.70], [0.115, 0.90], [0.115, 1.03], // body
  [0.1125, 1.08], [0.106, 1.13], [0.095, 1.18], [0.079, 1.22],       // round shoulder
  [0.060, 1.248], [0.050, 1.258],                                    // narrowing into the neck
  [0.054, 1.262], [0.060, 1.272], [0.060, 1.292], [0.052, 1.298],    // neck collar
  [0.056, 1.304], [0.058, 1.318], [0.0585, 1.332], [0.0575, 1.340],  // cap skirt with thread ribs
  [0.0585, 1.348], [0.0575, 1.356], [0.0585, 1.364], [0.058, 1.372],
  [0.052, 1.388], [0.036, 1.397], [0.0, 1.400],                      // rounded cap top
];

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeTexture() {
  const W = 1024;
  const c = document.createElement("canvas");
  c.width = W; c.height = W;
  const ctx = c.getContext("2d");
  const Y = (y) => (1 - y / H) * W;                 // metres -> canvas y
  const U = (a) => (a / (Math.PI * 2) + 0.5) * W;   // not used for raw, kept for clarity
  const PXM = W / (Math.PI * 2 * 0.115);            // px per metre round the body
  const ISO = (W / H) / PXM;                        // y squash so round things stay round

  // draw fn three times (-W, 0, +W) with the same seed so the wrap at the back matches
  const wrapped = (seed, fn) => {
    for (const dx of [-W, 0, W]) {
      ctx.save();
      ctx.translate(dx, 0);
      fn(mulberry(seed));
      ctx.restore();
    }
  };
  const dab = (x, y, rx, ry, rot, col, a) => {
    ctx.globalAlpha = a;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
    ctx.fill();
  };

  const poly = (R, x, y, r, stretch = 1) => {
    ctx.beginPath();
    const n = 12 + (R() * 6 | 0);
    let rr = 1;
    for (let i = 0; i < n; i++) {
      rr = Math.max(0.35, Math.min(1.5, rr + (R() - 0.5) * 1.0));
      const a = i / n * 6.283;
      const px = x + Math.cos(a) * r * rr, py = y + Math.sin(a) * r * rr * stretch;
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.closePath();
  };
  // a paint chip: pale lifted edge, rust inside with a dark grainy heart
  const chip = (R, x, y, r, stretch = 1, base = "#4a2412") => {
    poly(R, x, y, r * 1.18, stretch);
    ctx.globalAlpha = 0.5; ctx.fillStyle = "#c3ab98"; ctx.fill();
    const st = R() * 1e9 | 0;
    poly(mulberry(st), x, y, r, stretch);
    ctx.globalAlpha = 0.92; ctx.fillStyle = base; ctx.fill();
    for (let i = 0; i < r * 3; i++) {
      ctx.globalAlpha = 0.25 + R() * 0.3;
      ctx.fillStyle = R() < 0.7 ? "#6b3518" : (R() < 0.5 ? "#2a140b" : "#a8602a");
      ctx.fillRect(x + (R() - 0.5) * r * 1.6, y + (R() - 0.5) * r * 1.6 * stretch, 0.8 + R() * 1.4, 0.8 + R() * 1.4);
    }
  };

  // 1. base paint, faded: paler at the top and shoulder, darker low down
  const grad = ctx.createLinearGradient(0, 0, 0, W);
  grad.addColorStop(0.00, "#6e3a33");
  grad.addColorStop(0.12, "#7a423a");
  grad.addColorStop(0.45, "#703630");
  grad.addColorStop(0.80, "#5e2b27");
  grad.addColorStop(1.00, "#3f1d1a");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, W);
  // sun-faded side: pale broad blotches, more on the front (centre of the map)
  wrapped(11, (R) => {
    for (let i = 0; i < 90; i++) {
      const x = W * (0.5 + (R() - 0.5) * 0.9), y = R() * W;
      const s = 30 + R() * 80;
      const pale = R() < 0.6;
      dab(x, y, s, s * (1.2 + R()), 0, pale ? "#b08272" : "#2a1014", 0.08 + R() * 0.10);
    }
  });
  wrapped(12, (R) => {
    for (let i = 0; i < 140; i++) {
      const x = R() * W, y = R() * W, s = 12 + R() * 50;
      dab(x, y, s, s * 1.6, 0, R() < 0.5 ? "#8a5646" : "#2a1214", 0.05 + R() * 0.06);
    }
  });

  // sun-chalked top half, grimy darker lower third
  const chalk = ctx.createLinearGradient(0, 0, 0, W);
  chalk.addColorStop(0.0, "rgba(190,150,130,0.38)");
  chalk.addColorStop(0.45, "rgba(190,150,130,0.26)");
  chalk.addColorStop(0.62, "rgba(190,150,130,0.0)");
  chalk.addColorStop(0.75, "rgba(20,12,8,0.14)");
  chalk.addColorStop(1.0, "rgba(20,12,8,0.42)");
  ctx.globalAlpha = 1; ctx.fillStyle = chalk; ctx.fillRect(0, 0, W, W);
  wrapped(13, (R) => {
    for (let i = 0; i < 2600; i++) {
      const x = R() * W, y = R() * W * 0.62;
      ctx.globalAlpha = 0.05 + R() * 0.08;
      ctx.fillStyle = "#cfb3a2";
      ctx.fillRect(x, y, 1 + R() * 3, 1 + R() * 3);
    }
  });

  // painted shoulder band: one worn band of cream with large chipped-away areas
  const bandTop = Y(1.215), bandBot = Y(1.045);
  ctx.globalAlpha = 0.95;
  ctx.fillStyle = "#c4b48e";
  ctx.fillRect(0, bandTop, W, bandBot - bandTop);
  ctx.globalAlpha = 0.25;  // dirt on the cream
  ctx.fillStyle = "#6a5a3a";
  ctx.fillRect(0, bandBot - 24, W, 24);
  wrapped(21, (R) => {
    for (let i = 0; i < 16; i++) {
      const x = R() * W, y = bandTop + R() * (bandBot - bandTop);
      const r = 14 + R() * 26;
      poly(R, x, y, r * 1.15, 0.7); ctx.globalAlpha = 0.6; ctx.fillStyle = "#d9cca8"; ctx.fill();
      poly(R, x, y, r, 0.7); ctx.globalAlpha = 0.95; ctx.fillStyle = R() < 0.75 ? "#68302b" : "#4a2320"; ctx.fill();
      for (let k = 0; k < r * 3; k++) {
        ctx.globalAlpha = 0.2 + R() * 0.3;
        ctx.fillStyle = R() < 0.6 ? "#7a3a1e" : "#3a1c10";
        ctx.fillRect(x + (R() - 0.5) * r * 1.5, y + (R() - 0.5) * r, 1 + R() * 2, 1 + R() * 2);
      }
    }
    // nibbled top and bottom edges
    for (let i = 0; i < 40; i++) {
      const x = R() * W, edge = R() < 0.5 ? bandTop : bandBot;
      poly(R, x, edge, 5 + R() * 12, 0.6); ctx.globalAlpha = 0.95; ctx.fillStyle = "#68302b"; ctx.fill();
    }
  });
  ctx.globalAlpha = 1;

  // neck, collar and cap: duller steel-grey paint over the maroon (cap painted differently)
  const capBot = Y(1.296);
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = "#4b4a44";
  ctx.fillRect(0, 0, W, capBot);
  ctx.globalAlpha = 1;

  // 2. fine grain over everything
  wrapped(31, (R) => {
    for (let i = 0; i < 9000; i++) {
      const x = R() * W, y = R() * W, s = 0.6 + R() * 1.8;
      const light = R() < 0.5;
      ctx.globalAlpha = 0.10 + R() * 0.2;
      ctx.fillStyle = light ? "#b08878" : "#1d0d0c";
      ctx.fillRect(x, y, s, s * (0.5 + R()));
    }
  });
  // fine vertical streak grain (brush / drag direction)
  wrapped(32, (R) => {
    for (let i = 0; i < 700; i++) {
      const x = R() * W, y = R() * W;
      ctx.globalAlpha = 0.05 + R() * 0.07;
      ctx.fillStyle = R() < 0.5 ? "#c09a88" : "#1a0b0a";
      ctx.fillRect(x, y, 1, 10 + R() * 40);
    }
  });

  // stencilled print: invented, chipped. Drawn at real proportions on the front.
  ctx.save();
  ctx.translate(W * 0.5, Y(0.78));
  ctx.scale(1, ISO);
  ctx.fillStyle = "#c9bd9a";
  ctx.textAlign = "center";
  ctx.globalAlpha = 0.72;
  ctx.font = "bold 56px Arial, Helvetica, sans-serif";
  ctx.fillText("VELDRA", 0, 0);
  ctx.font = "bold 34px Arial, Helvetica, sans-serif";
  ctx.fillText("NITRO-MIX 4", 0, 52);
  ctx.font = "bold 22px Arial, Helvetica, sans-serif";
  ctx.fillText("WATER CAP 47 L   TARE 61.2 KG", 0, 92);
  ctx.globalAlpha = 0.6;
  ctx.fillRect(-120, 106, 240, 4);
  ctx.restore();
  // a stamped data plate near the shoulder: small rows of numbers
  ctx.save();
  ctx.translate(W * 0.5 + 95, Y(1.0));
  ctx.scale(1, ISO);
  ctx.fillStyle = "#b8ad8a";
  ctx.globalAlpha = 0.55;
  ctx.font = "bold 18px monospace";
  ctx.fillText("PT 230", 0, 0);
  ctx.fillText("07/3  VX9", 0, 22);
  ctx.restore();
  ctx.globalAlpha = 1;
  // chip the print: maroon-brown dabs across the lettering area
  wrapped(41, (R) => {
    for (let i = 0; i < 380; i++) {
      const x = W * 0.5 + (R() - 0.5) * 520, y = Y(0.78) + (R() - 0.4) * 160;
      const s = 0.8 + R() * 2.2;
      dab(x, y, s * 1.2, s * 0.6, R() * 3, R() < 0.7 ? "#6c3730" : "#40201c", 0.55 + R() * 0.4);
    }
  });

  // 3. grime: lower third, under the shoulder, round the collar and cap
  wrapped(51, (R) => {
    for (let i = 0; i < 160; i++) {
      const x = R() * W, y = Y(0.0) - R() * R() * W * 0.40;
      const s = 14 + R() * 38;
      dab(x, y, s, s * 0.9, R(), R() < 0.5 ? "#21150f" : "#3a2a1c", 0.06 + R() * 0.11);
    }
    for (let i = 0; i < 70; i++) {
      const x = R() * W, y = Y(1.04) + R() * 22;
      dab(x, y, 14 + R() * 20, 4 + R() * 10, 0, "#1c1410", 0.07 + R() * 0.09);
    }
    for (let i = 0; i < 60; i++) {   // round collar and cap thread
      const x = R() * W, y = Y(1.27) + R() * 60;
      dab(x, y, 6 + R() * 18, 3 + R() * 5, 0, "#15110e", 0.12 + R() * 0.15);
    }
  });
  // dried water / dust runs down the whole body
  wrapped(52, (R) => {
    for (let i = 0; i < 80; i++) {
      const x = R() * W, y0 = R() * W * 0.8, len = 40 + R() * 220;
      const g2 = ctx.createLinearGradient(0, y0, 0, y0 + len);
      g2.addColorStop(0, "rgba(40,28,20,0.20)");
      g2.addColorStop(1, "rgba(40,28,20,0)");
      ctx.globalAlpha = 1;
      ctx.fillStyle = g2;
      ctx.fillRect(x, y0, 1.5 + R() * 3, len);
    }
  });

  // rust helpers
  const rustPatch = (R, x, y, size, squash = 1, stretch = 1) => {
    // a cloud of tiny low-opacity dabs: dense dark heart, thinning to orange flecks
    const n = Math.max(30, size * size * 1.2 | 0);
    for (let i = 0; i < n; i++) {
      const a = R() * 6.283, d = Math.pow(R(), 0.7) * size;
      const f = d / size;
      const px = x + Math.cos(a) * d * squash + (R() - 0.5) * 3, py = y + Math.sin(a) * d * stretch + (R() - 0.5) * 3;
      const sz = 0.6 + R() * 1.6;
      let col;
      if (f < 0.4) col = R() < 0.7 ? "#34190e" : "#4a2514";
      else if (f < 0.8) col = R() < 0.85 ? "#613216" : "#7a4020";
      else col = R() < 0.9 ? "#8a5a3c" : "#b4672a";
      ctx.globalAlpha = (f < 0.8 ? 0.16 : 0.10) + R() * 0.14;
      ctx.fillStyle = col;
      ctx.fillRect(px, py, sz, sz * (0.6 + R()));
    }
  };
  const rustRun = (R, x, y, len, wd) => {
    const g3 = ctx.createLinearGradient(0, y, 0, y + len);
    g3.addColorStop(0, "rgba(95,46,18,0.55)");
    g3.addColorStop(0.5, "rgba(80,40,18,0.28)");
    g3.addColorStop(1, "rgba(80,40,18,0)");
    ctx.globalAlpha = 1;
    ctx.fillStyle = g3;
    let cx = x;
    for (let yy = 0; yy < len; yy += 6) {
      cx += (R() - 0.5) * 1.2;
      ctx.save();
      ctx.beginPath();
      ctx.rect(cx - wd / 2 * (1 - yy / len * 0.5), y + yy, wd * (1 - yy / len * 0.5), 7);
      ctx.clip();
      ctx.fillRect(cx - wd, y + yy, wd * 2, 7);
      ctx.restore();
    }
  };

  // 4 + 5. worn edges and rust: foot, collar, cap rim, shoulder seam, top of body
  wrapped(61, (R) => {
    // foot: mostly rust, up to the first hand's width
    for (let i = 0; i < 90; i++) {
      const x = R() * W, y = Y(0.0) - R() * 52;
      rustPatch(R, x, y, 10 + R() * 26, 1.3, 0.8);
    }
    for (let i = 0; i < 260; i++) {   // bare worn band at the lip of the foot ring
      const x = R() * W, y = Y(0.0) - 2 - R() * 18;
      dab(x, y, 5 + R() * 12, 2 + R() * 5, 0, R() < 0.5 ? "#5b2f1a" : "#2a1710", 0.55);
    }
    // the weld ring and the base curve
    for (let i = 0; i < 38; i++) {
      const x = R() * W, y = Y(0.1) + (R() - 0.5) * 30;
      rustPatch(R, x, y, 6 + R() * 14, 1.3, 0.8);
    }
    // collar and the cap's lower edge / thread, shoulder seam
    for (let i = 0; i < 46; i++) {
      const x = R() * W, y = Y(1.27) + (R() - 0.3) * 70;
      rustPatch(R, x, y, 4 + R() * 10, 1.4, 0.7);
    }
    for (let i = 0; i < 24; i++) {
      const x = R() * W, y = Y(1.395) + R() * 18;   // top of the cap
      rustPatch(R, x, y, 3 + R() * 7, 1.4, 0.7);
    }
    for (let i = 0; i < 26; i++) {
      const x = R() * W, y = Y(1.04) + (R() - 0.5) * 24;  // where body meets shoulder
      rustPatch(R, x, y, 4 + R() * 11, 1.3, 0.8);
    }
  });
  // rust runs: from the foot upward fade, and down from the collar, cap, shoulder seam
  wrapped(62, (R) => {
    for (let i = 0; i < 70; i++) rustRun(R, R() * W, Y(0.14) - R() * 40, 40 + R() * 90, 2 + R() * 4);   // wicking up from the foot
    for (let i = 0; i < 34; i++) rustRun(R, R() * W, Y(1.04) + R() * 8, 40 + R() * 190, 2 + R() * 5);
    for (let i = 0; i < 42; i++) rustRun(R, R() * W, Y(1.30) + R() * 30, 25 + R() * 130, 2 + R() * 4);
    for (let i = 0; i < 20; i++) rustRun(R, R() * W, Y(1.2) + R() * 50, 60 + R() * 280, 2 + R() * 4);
  });

  // abraded patches: broad, irregular, worn to dull grey steel with rust in it
  const patch = (R, cx, cy, hw, len) => {
    const rows = [];
    let l = -hw, r = hw;
    for (let y = 0; y < len; y += 2) {
      l += (R() - 0.5) * 9; r += (R() - 0.5) * 9;
      const env = Math.sin(y / len * 3.14159) ** 0.5;          // blunt but uneven ends
      const wob = 0.65 + 0.35 * Math.sin(y * 0.031 + hw) + 0.25 * Math.sin(y * 0.083 + cx);
      l = Math.max(-hw * 1.6, Math.min(-hw * 0.3, l)) ; r = Math.min(hw * 1.6, Math.max(hw * 0.3, r));
      l *= wob * (0.4 + env * 0.6); r *= (1.5 - wob) * (0.4 + env * 0.6) + 0.1;
      // ragged bites into the edge
      const bl = R() < 0.25 ? R() * 14 : 0, br = R() < 0.25 ? R() * 14 : 0;
      rows.push([y, l + bl, r - br]);
    }
    for (const [y, a2, b2] of rows) {
      const yy = cy + y;
      // pale lifted edge
      ctx.globalAlpha = 0.5; ctx.fillStyle = "#c3ab98";
      ctx.fillRect(cx + a2 - 2.5, yy, 2.5, 2.2); ctx.fillRect(cx + b2, yy, 2.5, 2.2);
      // dull grey steel
      ctx.globalAlpha = 0.9; ctx.fillStyle = "#5d5a55";
      ctx.fillRect(cx + a2, yy, b2 - a2, 2.2);
      for (let k = 0; k < (b2 - a2) * 0.5; k++) {
        const t = R();
        ctx.globalAlpha = 0.25 + R() * 0.35;
        ctx.fillStyle = t < 0.45 ? "#7b7770" : (t < 0.75 ? "#3d3a36" : (t < 0.93 ? "#5a2e16" : "#8a4a22"));
        ctx.fillRect(cx + a2 + R() * (b2 - a2), yy + R() * 2, 0.8 + R() * 2, 0.8 + R() * 1.5);
      }
    }
    // brown rust clouds inside, tiny dabs
    for (let i = 0; i < 16; i++) rustPatch(R, cx + (R() - 0.5) * hw * 1.4, cy + R() * len, 10 + R() * 20, 1, 1.8);
    // dark rust along the ragged edge
    for (const [y, a2, b2] of rows) if (R() < 0.5) {
      ctx.globalAlpha = 0.3; ctx.fillStyle = "#4a2412";
      ctx.fillRect(cx + (R() < 0.5 ? a2 : b2 - 3) , cy + y, 3 + R() * 3, 2);
    }
    // a few long straight scratches through it, running the length
    for (let k = 0; k < 4; k++) {
      const sx = cx + (R() - 0.5) * hw * 1.6, sl = len * (0.5 + R() * 0.5), s0 = R() * len * 0.3;
      ctx.globalAlpha = 0.6; ctx.strokeStyle = R() < 0.5 ? "#a39c92" : "#262320"; ctx.lineWidth = 0.8 + R() * 0.8;
      ctx.beginPath(); ctx.moveTo(sx, cy + s0); ctx.lineTo(sx + (R() - 0.5) * 6, cy + s0 + sl); ctx.stroke();
    }
  };
  wrapped(71, (R) => {
    patch(R, W * 0.44, Y(0.95), 48, 300);
    patch(R, W * 0.38, Y(0.62), 28, 260);
    patch(R, W * 0.50, Y(0.52), 48, 330);
    patch(R, W * 0.57, Y(0.36), 30, 240);
    patch(R, W * 0.42, Y(0.30), 36, 200);
    // small paint chips over the whole body, many more low down
    for (let i = 0; i < 260; i++) {
      const hgt = Math.pow(R(), 1.7);          // bias to low
      const y = Y(0.08 + hgt * 1.05), x = R() * W;
      chip(R, x, y, 2 + R() * 4.5, 1.2 + R() * 0.8);
    }
    for (let i = 0; i < 40; i++) chip(R, R() * W, Y(1.0 + R() * 0.2), 2 + R() * 3, 1.2);
  });
  // grime and rust runs under the collar and the shoulder seam
  wrapped(73, (R) => {
    for (let i = 0; i < 70; i++) {
      const x = R() * W, y = Y(1.265) + R() * 6, len = 40 + R() * 110;
      rustRun(R, x, y, len, 2 + R() * 4);
    }
    for (let i = 0; i < 50; i++) rustRun(R, R() * W, Y(1.045) + R() * 6, 40 + R() * 140, 2 + R() * 5);
    for (let i = 0; i < 400; i++) {
      const x = R() * W, y = Y(1.27) + R() * 40;
      ctx.globalAlpha = 0.1 + R() * 0.15; ctx.fillStyle = "#17110d";
      ctx.fillRect(x, y, 1 + R() * 3, 1 + R() * 3);
    }
    // foot ring mostly rust
    for (let i = 0; i < 700; i++) {
      const x = R() * W, y = Y(0.0) - R() * 34;
      ctx.globalAlpha = 0.35 + R() * 0.4;
      const t = R();
      ctx.fillStyle = t < 0.5 ? "#4a2412" : (t < 0.8 ? "#6b3518" : (t < 0.93 ? "#2a1710" : "#a85d28"));
      ctx.fillRect(x, y, 1 + R() * 4, 1 + R() * 3);
    }
  });
  // rust gathered round the two dents, then short runs below
  wrapped(72, (R) => {
    const dx = W * (0.5 + 0.55 / (Math.PI * 2));
    for (let i = 0; i < 5; i++) rustPatch(R, dx + (R() - 0.5) * 50, Y(0.40) + (R() - 0.5) * 60, 22 + R() * 14, 1.1, 1.2);
    for (let i = 0; i < 14; i++) rustRun(R, dx + (R() - 0.5) * 70, Y(0.40) + (R() - 0.3) * 40, 40 + R() * 100, 1.5 + R() * 2.5);
    const sx = W * (0.5 - 2.2 / (Math.PI * 2));
    for (let i = 0; i < 4; i++) rustPatch(R, sx + (R() - 0.5) * 40, Y(1.12) + (R() - 0.5) * 30, 14 + R() * 10, 1.2, 1);
    for (let i = 0; i < 8; i++) rustRun(R, sx + (R() - 0.5) * 50, Y(1.12) + R() * 20, 30 + R() * 80, 1.5 + R() * 2);
  });

  // 6. scratches: pale on paint, dark where bare; mostly low, along the length
  wrapped(81, (R) => {
    for (let i = 0; i < 130; i++) {
      const x = W * (0.5 + (R() - 0.5) * (R() < 0.7 ? 0.55 : 1.0));
      const y = Y(0.1 + Math.pow(R(), 1.5) * 1.2);
      const len = 8 + R() * 50;
      const ang = Math.PI / 2 + (R() - 0.5) * 0.5;
      ctx.globalAlpha = 0.25 + R() * 0.4;
      ctx.strokeStyle = R() < 0.65 ? "#c8aea0" : "#1c110d";
      ctx.lineWidth = 0.6 + R() * 1.2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      ctx.stroke();
    }
  });

  // final pass: dust in the top fade so no area is flat, a light overall noise
  wrapped(99, (R) => {
    for (let i = 0; i < 6000; i++) {
      const x = R() * W, y = R() * W;
      ctx.globalAlpha = 0.07 + R() * 0.12;
      ctx.fillStyle = R() < 0.5 ? "#7e5a4a" : "#140b0a";
      ctx.fillRect(x, y, 1 + R() * 2.5, 1 + R() * 2.5);
    }
  });
  // the cap's thread ribs, now flat: a soft light edge on each crest and a dark one in each groove
  for (const [y, col, a] of [[1.318, "#d8c0b0", 0.03], [1.325, "#140b0a", 0.05], [1.332, "#d8c0b0", 0.03], [1.340, "#140b0a", 0.05],
    [1.348, "#d8c0b0", 0.03], [1.356, "#140b0a", 0.05], [1.364, "#d8c0b0", 0.03]]) {
    ctx.globalAlpha = a; ctx.fillStyle = col; ctx.fillRect(0, Y(y) - 1.5, W, 3);
  }
  // the narrow groove above the neck collar, now flat: the shadow it held
  for (const [y, a, h] of [[1.3015, 0.2, 5]]) {
    ctx.globalAlpha = a; ctx.fillStyle = "#140b0a"; ctx.fillRect(0, Y(y) - h / 2, W, h);
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}


// ---------- the detailed surface, to put corners on and take shading from ----------

const TAU = Math.PI * 2;
// one point of the detailed lathe: profile radius and height, pushed in by the two dents and the crush, the cap leaning
// (the cap's top takes only part of the crush: on eight corners all of it reads as a slot)
function displaced(r, y0, ang) {
  const da = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const d1 = Math.exp(-(((y0 - 0.40) / 0.13) ** 2 + (da(ang - 0.55) * 0.115 / 0.09) ** 2));
  const d2 = Math.exp(-(((y0 - 1.12) / 0.07) ** 2 + (da(ang + 2.2) * 0.11 / 0.06) ** 2));
  let rr = r - 0.026 * d1 - 0.014 * d2;
  if (y0 > 1.30) rr -= (y0 > 1.395 ? 0.005 : 0.013) * Math.exp(-(((y0 - 1.36) / 0.045) ** 2 + (da(ang - 0.9) * 0.058 / 0.035) ** 2));
  const t = Math.max(0, (y0 - 1.29) / 0.11);
  return new THREE.Vector3(rr * Math.sin(ang) + 0.010 * t * t, y0, rr * Math.cos(ang) - 0.006 * t * t);
}
// a point of the detailed model's straight wall, which runs in straight lines from one of its rows to the next
const WALL = [0.115, 0.30, 0.50, 0.70, 0.90, 1.03];
function onWall(y, ang, grow) {
  let k = 0; while (k < WALL.length - 2 && WALL[k + 1] < y) k++;
  const t = Math.min(1, Math.max(0, (y - WALL[k]) / (WALL[k + 1] - WALL[k])));
  const p = displaced(0.115 * grow, WALL[k], ang).lerp(displaced(0.115 * grow, WALL[k + 1], ang), t);
  p.y = y;
  return p;
}

// the detailed model's smooth normals: 36 profile rows by 20 columns
function sourceNormals() {
  const pos = [], idx = [], N = 20, np = PROFILE.length;
  for (let j = 0; j <= N; j++) for (const [r, y] of PROFILE) {
    const p = displaced(r, y, (j % N) / N * TAU);
    pos.push(p.x, p.y, p.z);
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < np - 1; i++) {
    const a = j * np + i, b = a + np, c = b + 1, d = a + 1;
    idx.push(a, b, d, c, d, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal;
  const at = (i, j) => {
    const v = new THREE.Vector3().fromBufferAttribute(n, (j % N) * np + i);
    if (j % N === 0) v.add(new THREE.Vector3().fromBufferAttribute(n, N * np + i));
    return v.normalize();
  };
  // rows: a list of profile row numbers to average
  return (rows, ang) => {
    const f = ((ang / TAU) % 1 + 1) % 1 * N, j = Math.floor(f), t = f - j, v = new THREE.Vector3();
    for (const i of rows) v.addScaledVector(at(i, j), 1 - t).addScaledVector(at(i, j + 1), t);
    return v.normalize();
  };
}

// ---------- the baseline's corners ----------

export default function make(step) {
  const under = step === "under";
  // sides of the body, of the neck and cap, of the cap's flat top, and of the edge the bottle stands on
  const BODY = under ? 10 : 12, NECK = under ? 10 : 12, TOP = 8, BOTTOM = under ? 10 : 16;
  const normalAt = sourceNormals();
  const pos = [], nrm = [], uv = [], idx = [];
  const add = (p, n, u, v) => { pos.push(p.x, p.y, p.z); nrm.push(n.x, n.y, n.z); uv.push(u, v); return pos.length / 3 - 1; };
  const uOf = (ang) => ang / TAU + 0.5;
  // a polygon's corners stand a little outside the circle, so its average width stays the same
  const grow = (n) => 0.5 + 0.5 * (Math.PI / n) / Math.sin(Math.PI / n);

  // the rounded top of the cap is shaded as a smooth dome: the crush's own normals break up on so few corners
  const dome = (ang, out) => new THREE.Vector3(out * Math.sin(ang), Math.sqrt(1 - out * out), out * Math.cos(ang));
  // a ring of n corners, the first at angle from; t is the angle, used to stitch rings of unlike counts
  const ring = (n, from, r, y, rows) => Array.from({ length: n + 1 }, (_, j) => {
    const ang = from + (j / n) * TAU;
    let nn = normalAt(rows, ang);
    if (y > 1.395) nn = dome(ang, 0);
    else if (y > 1.38) nn = dome(ang, 0.7);
    return { i: add(displaced(r * grow(n), y, ang), nn, uOf(ang), y / H), t: ang };
  });
  // stitch two chains of corners, the second above (rings) or to the right of (columns) the first
  const stitch = (A, B, tri) => {
    let i = 0, j = 0;
    while (i < A.length - 1 || j < B.length - 1) {
      const stepA = j === B.length - 1 || (i < A.length - 1 && A[i + 1].t + A[i].t <= B[j + 1].t + B[j].t);
      if (stepA) { tri(A[i].i, A[i + 1].i, B[j].i); i++; }
      else { tri(A[i].i, B[j + 1].i, B[j].i); j++; }
    }
  };
  const band = (a, b) => stitch(a, b, (p, q, r) => idx.push(p, q, r));

  // foot ring, up to where the straight wall starts. Body columns start on the low dent.
  const F = 0.55;
  const foot = [
    ring(BOTTOM, F, 0.101, 0.0, [4]),
    ring(BODY, F, 0.1017, 0.046, [6]),
    ring(BODY, F, 0.1093, 0.056, [7, 8]),
  ];
  for (let i = 1; i < foot.length; i++) band(foot[i - 1], foot[i]);

  // the wall: one long face per column, with more corners only where the low dent is
  const wallTop = 1.03, wallFoot = 0.094;
  const columns = Array.from({ length: BODY + 1 }, (_, j) => {
    const k = j % BODY, ang = F + (j / BODY) * TAU;
    const near = Math.min(k, BODY - k);   // columns away from the dent's middle
    const ys = [wallFoot, ...(near <= 1 ? [0.30, 0.50, 0.70] : []), wallTop];
    return ys.map((y) => ({ i: add(onWall(y, ang, grow(BODY)), normalAt(y === wallFoot ? [9] : y === wallTop ? [14] : y < 0.45 ? [10] : y < 0.6 ? [11] : [12], ang), uOf(ang), y / H), t: y }));
  });
  // foot to wall: the column feet are the next ring
  const wallRing = (end) => columns.map((c, j) => ({ i: c.at(end).i, t: F + (j / BODY) * TAU }));
  band(foot.at(-1), wallRing(0));
  // columns run upward, so stitching two of them turns the other way from two rings
  for (let j = 0; j < BODY; j++) stitch(columns[j], columns[j + 1], (p, q, r) => idx.push(p, r, q));

  // round shoulder, then the neck collar and the cap on fewer sides
  const C = 0.9;   // neck and cap columns start on the crush
  const rows = [
    wallRing(-1),
    ring(BODY, F, 0.1077, 1.12, [16]),
    ring(BODY, F, 0.0944, 1.183, [17]),
    ring(BODY, F, 0.0775, 1.223, [18]),
    ring(NECK, C, 0.0510, 1.257, [20]),
    ring(NECK, C, 0.0605, 1.271, [22]),
    ring(NECK, C, 0.0602, 1.293, [23]),
    ring(NECK, C, 0.0570, 1.307, [25, 26]),
    ring(NECK, C, 0.0580, 1.372, [32]),
    ring(NECK, C, 0.0525, 1.388, [33]),
    ring(TOP, C, 0.0340, 1.399, [34]),
  ];
  for (let i = 1; i < rows.length; i++) band(rows[i - 1], rows[i]);

  // the flat faces: the top of the cap and the underside, each one polygon with no centre corner
  const flatFace = (n, from, r, y, up, uMid, vMid, vScale) => {
    const ids = Array.from({ length: n }, (_, j) => {
      const ang = from + (j / n) * TAU, p = displaced(r * grow(n), y, ang);
      const nn = up ? dome(ang, 0) : new THREE.Vector3(0, -1, 0);
      // flat from above: the picture laid straight down on it, inside the rows that already hold this colour
      return add(p, nn, uMid + (r * Math.sin(ang)) / (TAU * 0.115), vMid - (r * Math.cos(ang) * vScale) / H);
    });
    let lo = 0, hi = n - 1;
    const tri = (a, b, c) => (up ? idx.push(ids[a], ids[b], ids[c]) : idx.push(ids[a], ids[c], ids[b]));
    while (hi - lo > 1) { tri(lo, lo + 1, hi); lo++; if (hi - lo > 1) { tri(lo, hi - 1, hi); hi--; } }
  };
  flatFace(TOP, C, 0.0340, 1.399, true, 0.5, 1.385 / H, 0.3);
  flatFace(BOTTOM, F, 0.101, 0.0, false, 0.995, 0.024 / H, 0.4);   // the underside: the rustiest, plainest patch, low at the back

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const group = new THREE.Group();
  group.name = "gas cylinder";
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.78, metalness: 0.25 }));
  mesh.name = "cylinder";
  group.add(mesh);
  return group;
}
