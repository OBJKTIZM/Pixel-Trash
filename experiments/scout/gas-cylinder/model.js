import * as THREE from "three";

// Gas cylinder, found junk. 0.23 m across, 1.4 m tall with its cap.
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

function makeGeometry() {
  const pts = PROFILE.map(([r, y]) => new THREE.Vector2(r, y));
  const g = new THREE.LatheGeometry(pts, SEG);
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  const np = pts.length;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const ang = Math.atan2(v.x, v.z);          // 0 at +Z
    let r = Math.hypot(v.x, v.z);
    let y = v.y;
    let x = v.x, z = v.z;
    if (r > 1e-5) {
      const nx = x / r, nz = z / r;
      // dent in the body, low down on the dragged side (front-left)
      const a1 = ang - 0.55;
      const dy1 = (y - 0.40) / 0.13, da1 = (a1 * 0.115) / 0.09;
      const d1 = Math.exp(-(dy1 * dy1 + da1 * da1));
      // shallower dent on the shoulder, other side
      const a2 = ang + 2.2;
      const dy2 = (y - 1.12) / 0.07, da2 = (a2 * 0.11) / 0.06;
      const d2 = Math.exp(-(dy2 * dy2 + da2 * da2));
      let rr = r - 0.026 * d1 - 0.014 * d2;
      // crushed cap: front-right side pushed in
      if (y > 1.30) {
        const a3 = ang - 0.9;
        const dy3 = (y - 1.36) / 0.045, da3 = (a3 * 0.058) / 0.035;
        const d3 = Math.exp(-(dy3 * dy3 + da3 * da3));
        rr -= 0.013 * d3;
      }
      x = nx * rr; z = nz * rr;
    }
    // bent cap: the top leans to one side
    if (y > 1.29) {
      const t = (y - 1.29) / 0.11;
      x += 0.010 * t * t;
      z += -0.006 * t * t;
    }
    pos.setXYZ(i, x, y, z);
    // UV: u around (front at 0.5), v by height
    const col = Math.floor(i / np);
    uv.setXY(i, (col / SEG + 0.5) % 1 + (col === SEG ? 0.5 * 0 : 0), y / H);
  }
  // seam columns: col 0 -> u .5 ; col SEG -> u 1.5 (wrap) so the seam stays continuous
  for (let i = 0; i < pos.count; i++) {
    const col = Math.floor(i / np);
    uv.setX(i, col / SEG + 0.5);
  }
  g.computeVertexNormals();
  // blend normals across the lathe seam
  const nrm = g.attributes.normal;
  for (let j = 0; j < np; j++) {
    const a = j, b = SEG * np + j;
    const nx = nrm.getX(a) + nrm.getX(b), ny = nrm.getY(a) + nrm.getY(b), nz = nrm.getZ(a) + nrm.getZ(b);
    const l = Math.hypot(nx, ny, nz) || 1;
    nrm.setXYZ(a, nx / l, ny / l, nz / l);
    nrm.setXYZ(b, nx / l, ny / l, nz / l);
  }
  return g;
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
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

export default function make() {
  const group = new THREE.Group();
  group.name = "gas cylinder";
  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(),
    roughness: 0.78,
    metalness: 0.25,
  });
  const mesh = new THREE.Mesh(makeGeometry(), mat);
  mesh.name = "cylinder";
  group.add(mesh);
  return group;
}
