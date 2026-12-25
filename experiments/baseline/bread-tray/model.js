import * as THREE from "three";

// Bread tray, baseline. 650 (X) x 560 (Z) x 150 mm. Front faces +Z.
// Each wall is an outer face, an inner face and a top strip, with grid, band, rail and slot in one picture.
// The painting below is the detailed model's own; composeTexture() lays it out again for the new faces.

const N = 1024;
const S = 787.7; // px per metre for walls and solid plastic
const K = 1575; // px per metre for band strips
const F = 700; // px per metre for the floor
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const REG = {
  bandOut: { x: 0, y: 0, w: 1024, h: 72 },
  bandEnd: { x: 0, y: 72, w: 1024, h: 72 },
  bandIn: { x: 0, y: 144, w: 1024, h: 72 },
  floorTop: { x: 0, y: 216, w: 455, h: 392 },
  floorBot: { x: 0, y: 608, w: 455, h: 392 },
  wallOut: { x: 512, y: 216, w: 512, h: 72 },
  wallIn: { x: 512, y: 288, w: 512, h: 72 },
  crackOut: { x: 512, y: 360, w: 512, h: 72 },
  crackIn: { x: 512, y: 432, w: 512, h: 72 },
  solidOut: { x: 512, y: 504, w: 512, h: 120 },
  solidIn: { x: 512, y: 624, w: 512, h: 120 },
};

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// ---------------------------------------------------------------- texture
function paintSource() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = N;
  const c = cv.getContext("2d", { willReadFrequently: true });
  const mk = document.createElement("canvas");
  mk.width = mk.height = N;
  const m = mk.getContext("2d", { willReadFrequently: true });
  m.fillStyle = "#000";
  m.fillRect(0, 0, N, N);
  const rnd = rng(11);

  const GREEN = [104, 138, 106];
  const GREEN_D = [78, 108, 82];
  const GREEN_L = [152, 178, 150];
  const INNER = [52, 68, 55];
  const GRIME = [50, 44, 32];
  const WHITE = [226, 231, 222];
  const rgba = (col, a) => `rgba(${col[0]},${col[1]},${col[2]},${a})`;
  const clip = (r) => {
    c.beginPath();
    c.rect(r.x, r.y, r.w, r.h);
    c.clip();
  };
  const base = (r, c0, c1) => {
    c.save();
    clip(r);
    const g = c.createLinearGradient(0, r.y, 0, r.y + r.h);
    g.addColorStop(0, rgba(c0, 1));
    g.addColorStop(1, rgba(c1, 1));
    c.fillStyle = g;
    c.fillRect(r.x, r.y, r.w, r.h);
    c.restore();
  };
  const speck = (r, n, cols, a) => {
    c.save();
    clip(r);
    for (let i = 0; i < n; i++) {
      c.fillStyle = rgba(cols[(rnd() * cols.length) | 0], a * (0.4 + rnd() * 0.6));
      c.fillRect(r.x + rnd() * r.w, r.y + rnd() * r.h, 1 + rnd() * 2, 1 + rnd() * 2);
    }
    c.restore();
  };
  const blot = (r, n, col, r0, r1, a, zone) => {
    c.save();
    clip(r);
    const z = zone || r;
    for (let i = 0; i < n; i++) {
      const x = z.x + rnd() * z.w;
      const y = z.y + rnd() * z.h;
      const rad = r0 + rnd() * (r1 - r0);
      const g = c.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, rgba(col, a * (0.5 + rnd() * 0.5)));
      g.addColorStop(1, rgba(col, 0));
      c.fillStyle = g;
      c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    c.restore();
  };
  const scuff = (r, zone, n, len, col, a) => {
    c.save();
    clip(r);
    c.lineCap = "round";
    for (let i = 0; i < n; i++) {
      const x = zone.x + rnd() * zone.w;
      const y = zone.y + rnd() * zone.h;
      const ang = rnd() * Math.PI;
      const l = len * (0.3 + rnd() * 0.7);
      c.strokeStyle = rgba(col, a * (0.4 + rnd() * 0.6));
      c.lineWidth = 0.6 + rnd() * 0.9;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + Math.cos(ang) * l, y + Math.sin(ang) * l * 0.6);
      c.stroke();
    }
    c.restore();
  };
  const rr = (ctx, x, y, w, h, rad) => {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, rad);
  };
  // punch holes in the mask and shade the bars around them
  const punch = (holes, ox, oy, rad) => {
    for (const [x, y, w, h] of holes) {
      m.fillStyle = "#fff";
      rr(m, ox + x, oy + y, w, h, rad);
      m.fill();
      c.fillStyle = "rgba(205,225,200,0.30)";
      c.fillRect(ox + x, oy + y + h, w, 1.2); // lit lower bar
      c.fillStyle = "rgba(20,35,24,0.40)";
      c.fillRect(ox + x, oy + y - 1.4, w, 1.4); // shadowed upper bar
      c.fillStyle = "rgba(20,35,24,0.22)";
      c.fillRect(ox + x - 1.2, oy + y, 1.2, h);
    }
  };
  const ear = (cx, cy, s, fill, shadow, light) => {
    for (const [dx, dy, col] of [[1.2, 1.2, shadow], [-1, -1, light], [0, 0, fill]]) {
      c.save();
      c.translate(cx + dx, cy + dy);
      c.strokeStyle = col;
      c.fillStyle = col;
      c.lineWidth = 2 * s;
      c.beginPath();
      c.moveTo(0, 28 * s);
      c.lineTo(0, -22 * s);
      c.stroke();
      for (let i = 0; i < 4; i++) {
        const y = 16 * s - i * 9 * s;
        for (const side of [-1, 1]) {
          c.save();
          c.translate(side * 3 * s, y);
          c.rotate(side * 0.7);
          c.beginPath();
          c.ellipse(0, -6 * s, 3 * s, 7 * s, 0, 0, Math.PI * 2);
          c.fill();
          c.restore();
        }
      }
      c.beginPath();
      c.ellipse(0, -26 * s, 3 * s, 7 * s, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
  };
  const mould = (txt, x, y, size, fill) => {
    c.font = `bold ${size}px "Arial Narrow", "Helvetica Neue", Arial, sans-serif`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.letterSpacing = "3px";
    c.fillStyle = "rgba(28,48,32,0.6)";
    c.fillText(txt, x + 1.5, y + 1.5);
    c.fillStyle = "rgba(196,214,190,0.55)";
    c.fillText(txt, x - 1, y - 1);
    c.fillStyle = fill;
    c.fillText(txt, x, y);
    c.letterSpacing = "0px";
  };

  // ------- bands (outer, long sides)
  {
    const r = REG.bandOut;
    base(r, [118, 150, 118], [96, 128, 98]);
    speck(r, 5000, [GREEN_L, GREEN_D, WHITE], 0.10);
    blot(r, 14, GREEN_L, 30, 90, 0.16);
    c.fillStyle = "rgba(190,210,185,0.35)";
    c.fillRect(r.x, r.y, r.w, 3);
    c.fillStyle = "rgba(25,45,30,0.4)";
    c.fillRect(r.x, r.y + r.h - 4, r.w, 4);
    mould("WESTLARK BAKERS", 512, r.y + 36, 40, "rgba(112,146,114,1)");
    ear(296, r.y + 36, 0.9, "rgba(112,146,114,1)", "rgba(28,48,32,0.6)", "rgba(196,214,190,0.55)");
    ear(728, r.y + 36, 0.9, "rgba(112,146,114,1)", "rgba(28,48,32,0.6)", "rgba(196,214,190,0.55)");
    scuff(r, { x: 0, y: r.y, w: 1024, h: 9 }, 60, 18, WHITE, 0.22);
    scuff(r, { x: 0, y: r.y + 60, w: 1024, h: 12 }, 40, 14, WHITE, 0.18);
    scuff(r, { x: 20, y: r.y, w: 120, h: 72 }, 16, 14, WHITE, 0.22);
    scuff(r, { x: 880, y: r.y, w: 120, h: 72 }, 16, 14, WHITE, 0.22);
    blot(r, 8, GRIME, 14, 40, 0.18, { x: 0, y: r.y + 52, w: 1024, h: 20 });
  }
  // ------- bands (outer, ends)
  {
    const r = REG.bandEnd;
    base(r, [116, 148, 116], [94, 126, 96]);
    speck(r, 5000, [GREEN_L, GREEN_D, WHITE], 0.10);
    blot(r, 12, GREEN_L, 30, 90, 0.15);
    c.fillStyle = "rgba(190,210,185,0.35)";
    c.fillRect(r.x, r.y, r.w, 3);
    c.fillStyle = "rgba(25,45,30,0.4)";
    c.fillRect(r.x, r.y + r.h - 4, r.w, 4);
    mould("No.14", 250, r.y + 36, 38, "rgba(110,144,112,1)");
    ear(776, r.y + 36, 0.9, "rgba(110,144,112,1)", "rgba(28,48,32,0.6)", "rgba(196,214,190,0.55)");
    scuff(r, { x: 0, y: r.y, w: 1024, h: 9 }, 50, 18, WHITE, 0.22);
    scuff(r, { x: 0, y: r.y + 60, w: 1024, h: 12 }, 35, 14, WHITE, 0.18);
    scuff(r, { x: 380, y: r.y, w: 260, h: 72 }, 30, 12, WHITE, 0.25); // thumb wear round the slot
  }
  // ------- bands (inner)
  {
    const r = REG.bandIn;
    base(r, [66, 84, 66], [48, 58, 44]);
    speck(r, 5000, [GREEN, GRIME, WHITE], 0.10);
    blot(r, 22, GRIME, 14, 50, 0.30);
    blot(r, 10, WHITE, 10, 30, 0.08);
    c.fillStyle = "rgba(160,190,150,0.25)";
    c.fillRect(r.x, r.y, r.w, 3);
  }

  // ------- wall grid strips
  const wallHoles = [];
  for (let i = 0; i < 22; i++) {
    const px = i * (512 / 22);
    for (const [y, h] of [[3, 27], [34, 27]]) wallHoles.push([px + 2.4, y, 512 / 22 - 4.8, h]);
  }
  const crackLine = [[471, 0], [466, 9], [473, 17], [464, 27], [469, 36], [459, 45], [465, 54], [457, 64]];
  const wallStrip = (r, inner, crack) => {
    if (inner) {
      base(r, [62, 80, 63], [46, 56, 42]);
      speck(r, 3000, [GREEN, GRIME, WHITE], 0.10);
      blot(r, 14, GRIME, 10, 30, 0.35);
    } else {
      base(r, [112, 146, 114], [96, 128, 98]);
      speck(r, 3000, [GREEN_L, GREEN_D, WHITE], 0.10);
      blot(r, 8, GREEN_L, 20, 60, 0.14);
      scuff(r, { x: r.x, y: r.y, w: r.w, h: r.h }, 14, 10, WHITE, 0.15);
    }
    punch(wallHoles.map(([x, y, w, h]) => [x, y, w, h]), r.x, r.y, 3);
    if (crack) {
      m.strokeStyle = "#fff";
      m.lineWidth = 3;
      m.lineJoin = "round";
      m.beginPath();
      crackLine.forEach(([x, y], i) => (i ? m.lineTo(r.x + x, r.y + y) : m.moveTo(r.x + x, r.y + y)));
      m.stroke();
      m.fillStyle = "#fff";
      m.beginPath();
      m.moveTo(r.x + 476, r.y);
      m.lineTo(r.x + 492, r.y);
      m.lineTo(r.x + 492, r.y + 24);
      m.lineTo(r.x + 483, r.y + 19);
      m.lineTo(r.x + 480, r.y + 10);
      m.fill();
      c.save();
      clip(r);
      c.lineWidth = 1.2;
      for (const [off, col] of [[2.5, "rgba(235,242,230,0.55)"], [-2.5, "rgba(15,28,18,0.45)"]]) {
        c.strokeStyle = col;
        c.beginPath();
        crackLine.forEach(([x, y], i) => (i ? c.lineTo(r.x + x + off, r.y + y) : c.moveTo(r.x + x + off, r.y + y)));
        c.stroke();
      }
      c.restore();
    }
  };
  wallStrip(REG.wallOut, false, false);
  wallStrip(REG.wallIn, true, false);
  wallStrip(REG.crackOut, false, true);
  wallStrip(REG.crackIn, true, true);

  // ------- floor grid
  const floorHoles = [];
  for (let i = 0; i < 20; i++) {
    for (let j = 0; j < 17; j++) {
      const x = i * 22.75 + 2.8;
      const y = j * 23.06 + 2.8;
      if (x < 9 || x + 17.1 > 446 || y < 9 || y + 17.4 > 384) continue;
      floorHoles.push([x, y, 17.1, 17.4]);
    }
  }
  {
    let r = REG.floorTop;
    base(r, [58, 74, 60], [44, 54, 42]);
    speck(r, 9000, [GREEN, GRIME, WHITE], 0.10);
    blot(r, 40, GRIME, 14, 50, 0.32);
    punch(floorHoles, r.x, r.y, 2.5);
    r = REG.floorBot;
    base(r, [104, 136, 106], [90, 120, 92]);
    speck(r, 9000, [GREEN_L, GREEN_D, GRIME], 0.12);
    blot(r, 24, GRIME, 14, 40, 0.20);
    scuff(r, r, 50, 10, WHITE, 0.15);
    punch(floorHoles, r.x, r.y, 2.5);
  }

  // ------- solid plastic (elevation of the whole tray, 650 x 150 mm)
  {
    let r = REG.solidOut;
    base(r, [124, 156, 124], [90, 120, 92]);
    speck(r, 7000, [GREEN_L, GREEN_D, WHITE], 0.10);
    blot(r, 16, GREEN_L, 30, 80, 0.15);
    blot(r, 14, GRIME, 14, 40, 0.28, { x: r.x, y: r.y + 85, w: r.w, h: 35 });
    scuff(r, { x: r.x, y: r.y + 96, w: r.w, h: 24 }, 60, 14, WHITE, 0.22);
    scuff(r, { x: r.x, y: r.y, w: 34, h: 120 }, 35, 12, WHITE, 0.25);
    scuff(r, { x: r.x + 410, y: r.y, w: 102, h: 120 }, 50, 12, WHITE, 0.25);
    scuff(r, { x: r.x, y: r.y, w: r.w, h: 8 }, 25, 14, WHITE, 0.2);
    r = REG.solidIn;
    base(r, [70, 90, 70], [46, 56, 44]);
    speck(r, 7000, [GREEN, GRIME, WHITE], 0.10);
    blot(r, 24, GRIME, 14, 44, 0.32);
  }

  return { cv, mk };
}

// ---------------------------------------------------------------- the new atlas
const KX = 0.925, KY = 1.04, ROW = 154; // px per mm along and up the walls, row height
const PX = 325, PZ = 280, POST = 28, TOP = 144; // mm
const LONG = 594, END = 504;
const FLOOR = { top: { x: 0, y: 616 }, bot: { x: 455, y: 616 } };
const PATCH = {
  postOut: { x: 912, y: 616, w: 40, h: 148 },
  postIn: { x: 960, y: 616, w: 40, h: 148 },
  top: { x: 912, y: 772, w: 110, h: 40 },
  runner: { x: 912, y: 820, w: 110, h: 24 },
};

// s runs along a wall from the viewer's left, seen from outside
const WALLS = [
  { name: "front", len: LONG, R: [1, 0, 0], Nn: [0, 0, 1], D: PZ, col: 0, row: 0, off: 28, band: "bandOut", crack: true, chip: "right",
    grid: (s) => (s + 28) * S, rail: (s) => (s + 28) * S },
  { name: "back", len: LONG, R: [-1, 0, 0], Nn: [0, 0, -1], D: PZ, col: 0, row: 1, off: 28, band: "bandOut",
    grid: (s) => (594 - s) * S, rail: (s) => (622 - s) * S },
  { name: "right", len: END, R: [0, 0, -1], Nn: [1, 0, 0], D: PX, col: 1, row: 0, off: 73, band: "bandEnd", crack: true, chip: "left", slot: true,
    grid: (s) => 489000 - s * S, rail: (s) => (532 - s) * S },
  { name: "left", len: END, R: [0, 0, 1], Nn: [-1, 0, 0], D: PX, col: 1, row: 1, off: 73, band: "bandEnd", slot: true,
    grid: (s) => s * S, rail: (s) => (s + 28) * S },
];
// S, K, F in the painting code are per metre; here lengths are in mm
const faceRect = (w, inner) => ({ x: w.col ? 556 : 2, y: 2 + (w.row + (inner ? 2 : 0)) * ROW });

function composeTexture() {
  const src = paintSource();
  const mkCanvas = (fill) => {
    const cv = document.createElement("canvas");
    cv.width = cv.height = N;
    const c = cv.getContext("2d", { willReadFrequently: true });
    c.fillStyle = fill;
    c.fillRect(0, 0, N, N);
    c.imageSmoothingQuality = "high";
    return c;
  };
  const c = mkCanvas("rgb(92,122,94)");
  const m = mkCanvas("#000");

  // copy a source rectangle (sx at left and right, sy at top and bottom) onto a destination rectangle
  const blit = (dx0, dy0, dx1, dy1, sx0, sy0, sx1, sy1, withMask) => {
    for (const [ctx, img] of withMask ? [[c, src.cv], [m, src.mk]] : [[c, src.cv]]) {
      const a = (dx1 - dx0) / (sx1 - sx0), d = (dy1 - dy0) / (sy1 - sy0);
      ctx.save();
      ctx.beginPath();
      ctx.rect(dx0, dy0, dx1 - dx0, dy1 - dy0);
      ctx.clip();
      ctx.setTransform(a, 0, 0, d, dx0 - a * sx0, dy0 - d * sy0);
      const x = Math.max(0, Math.min(sx0, sx1) - 3), y = sy0;
      const wdt = Math.min(N - x, Math.abs(sx1 - sx0) + 6);
      ctx.drawImage(img, x, y, wdt, sy1 - sy0, x, y, wdt, sy1 - sy0);
      ctx.restore();
    }
  };

  const Sm = S / 1000, Km = K / 1000; // px per mm in the source
  for (const w of WALLS) {
    for (const inner of [false, true]) {
      const r = faceRect(w, inner);
      const X = (s) => r.x + s * KX;
      const Y = (y) => r.y + (TOP - y) * KY;
      const srcX = (fn, s) => fn(s) / 1000;
      // band
      const band = REG[inner ? "bandIn" : w.band];
      blit(X(0) - 2, Y(TOP) - 2, X(w.len) + 2, Y(99), (w.off - 2 / KX) * Km, band.y, (w.off + w.len + 2 / KX) * Km, band.y + 45 * Km, true);
      // grid
      const g = REG[(w.crack ? "crack" : "wall") + (inner ? "In" : "Out")];
      blit(X(0), Y(99), X(w.len), Y(20), g.x + srcX(w.grid, 0), g.y + 1 * Sm, g.x + srcX(w.grid, w.len), g.y + 80 * Sm, true);
      // bottom rail
      const sol = REG[inner ? "solidIn" : "solidOut"];
      blit(X(0) - 2, Y(20), X(w.len) + 2, Y(0) + 2, sol.x + srcX(w.rail, -2 / KX), sol.y + 102, sol.x + srcX(w.rail, w.len + 2 / KX), sol.y + 119, false);
      if (!inner) {
        c.fillStyle = "rgba(190,210,185,0.30)";
        c.fillRect(X(0), Y(20), w.len * KX, 2);
      }
      if (w.slot) {
        const pill = (ctx, dy, fill) => {
          ctx.fillStyle = fill;
          ctx.beginPath();
          ctx.roundRect(X(w.len / 2 - 65), Y(132.5) + dy, 130 * KX, 22 * KY, 11 * KX);
          ctx.fill();
        };
        pill(c, -2.5, "rgba(20,35,24,0.55)");
        pill(c, 2.5, inner ? "rgba(150,180,145,0.55)" : "rgba(196,214,190,0.75)");
        pill(c, 0, "rgb(84,112,86)");
        pill(m, 0, "#fff");
      }
    }
  }

  // floor, one for one, with the top of the bottom rail painted round the upper side
  for (const [key, reg] of [["top", REG.floorTop], ["bot", REG.floorBot]]) {
    const f = FLOOR[key];
    blit(f.x, f.y, f.x + reg.w, f.y + reg.h, reg.x, reg.y, reg.x + reg.w, reg.y + reg.h, true);
  }
  {
    const f = FLOOR.top;
    c.fillStyle = "rgb(92,120,92)";
    c.fillRect(f.x, f.y, 455, 8.5);
    c.fillRect(f.x, f.y + 383.5, 455, 8.5);
    c.fillRect(f.x, f.y, 8.5, 392);
    c.fillRect(f.x + 446.5, f.y, 8.5, 392);
  }

  // plain plastic for posts, top edges, pegs and runners
  const so = REG.solidOut, si = REG.solidIn;
  for (const [p, reg] of [[PATCH.postOut, so], [PATCH.postIn, si]]) blit(p.x - 3, p.y - 2, p.x + p.w + 3, p.y + p.h + 2, reg.x + 468, reg.y + 5, reg.x + 512, reg.y + 119, false);
  blit(PATCH.top.x - 2, PATCH.top.y - 2, PATCH.top.x + PATCH.top.w, PATCH.top.y + PATCH.top.h + 2, so.x, so.y + 30, so.x + 512, so.y + 62, false);
  for (const [k, row] of [[0, 34], [1, 86]]) {
    const y = PATCH.runner.y + k * 12;
    blit(PATCH.runner.x - 2, y, PATCH.runner.x + PATCH.runner.w, y + 12, so.x, so.y + row - 6, so.x + 512, so.y + row + 6, false);
  }

  // holes become alpha 0 (colour kept), upload as a data texture
  const data = new Uint8Array(c.getImageData(0, 0, N, N).data);
  const mask = m.getImageData(0, 0, N, N).data;
  for (let i = 0; i < N * N; i++) data[i * 4 + 3] = mask[i * 4] > 127 ? 0 : 255;
  const tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 8;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

// ---------------------------------------------------------------- mesh building (points in mm, uv in px)
function builder() {
  const pos = [], nrm = [], uv = [];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // pts: three points, uvs: three uvs, out: rough outward direction
  const tri = (pts, uvs, out, normal) => {
    let order = [0, 1, 2];
    let n = cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]));
    if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) {
      order = [0, 2, 1];
      n = n.map((v) => -v);
    }
    const nn = normal || n;
    const l = Math.hypot(...nn);
    for (const i of order) {
      pos.push(pts[i][0] / 1000, pts[i][1] / 1000, pts[i][2] / 1000);
      nrm.push(nn[0] / l, nn[1] / l, nn[2] / l);
      uv.push(uvs[i][0] / N, uvs[i][1] / N);
    }
  };
  const quad = (p, t, out, normal) => {
    tri([p[0], p[1], p[2]], [t[0], t[1], t[2]], out, normal);
    tri([p[0], p[2], p[3]], [t[0], t[2], t[3]], out, normal);
  };
  const geometry = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return g;
  };
  return { tri, quad, geometry };
}

function wall(b, w) {
  const L = w.len;
  // the top edge from left to right, with the jagged bite beside the broken post
  let top = [[0, TOP], [L, TOP]];
  if (w.chip === "right") top = [[0, TOP], [L - 34, TOP], [L - 26, 133], [L - 10, 130], [L - 14, 121], [L, 113]];
  if (w.chip === "left") top = [[0, 113], [14, 121], [10, 130], [26, 133], [34, TOP], [L, TOP]];
  const outline = [[0, 0], [L, 0], ...top.slice().reverse()];
  const faces = THREE.ShapeUtils.triangulateShape(outline.map(([s, y]) => new THREE.Vector2(s, y)), []);
  const inAt = (y) => w.D - 2 - (10 * y) / TOP; // inner face: 12 mm in at the top, 2 mm at the floor
  const P = (s, y, d) => [w.R[0] * (s - L / 2) + w.Nn[0] * d, y, w.R[2] * (s - L / 2) + w.Nn[2] * d];
  for (const inner of [false, true]) {
    const r = faceRect(w, inner);
    const out = inner ? w.Nn.map((v) => -v) : w.Nn;
    for (const f of faces) {
      const q = f.map((i) => outline[i]);
      b.tri(q.map(([s, y]) => P(s, y, inner ? inAt(y) : w.D)), q.map(([s, y]) => [r.x + s * KX, r.y + (TOP - y) * KY]), out, out);
    }
  }
  const t = PATCH.top;
  for (let i = 0; i + 1 < top.length; i++) {
    const [s0, y0] = top[i], [s1, y1] = top[i + 1];
    const n = [-(y1 - y0) * w.R[0], s1 - s0, -(y1 - y0) * w.R[2]];
    const u0 = t.x + 2 + (s0 / L) * (t.w - 4), u1 = t.x + 2 + (s1 / L) * (t.w - 4);
    b.quad([P(s0, y0, w.D), P(s1, y1, w.D), P(s1, y1, inAt(y1)), P(s0, y0, inAt(y0))],
      [[u0, t.y + 4], [u1, t.y + 4], [u1, t.y + t.h - 4], [u0, t.y + t.h - 4]], n);
  }
  if (w.slot) {
    // the floor of the hand slot, which is seen from above
    const s0 = L / 2 - 59, s1 = L / 2 + 59, y = 110.5;
    b.quad([P(s0, y, w.D), P(s1, y, w.D), P(s1, y, inAt(y)), P(s0, y, inAt(y))],
      [[t.x + 2, t.y + 4], [t.x + t.w - 2, t.y + 4], [t.x + t.w - 2, t.y + 20], [t.x + 2, t.y + 20]], [0, 1, 0]);
  }
}

// five-sided post: only the outer corner is chamfered
function post(b, sx, sz, chip) {
  const h = POST / 2, ch = 6;
  const cx = sx * (PX - h), cz = sz * (PZ - h);
  const ring = [[-h, h], [h - ch, h], [h, h - ch], [h, -h], [-h, -h]]; // (outward x, outward z)
  const yTop = chip ? [TOP, 116, 98, TOP, TOP] : [TOP, TOP, TOP, TOP, TOP];
  const P = (i, y) => [cx + sx * ring[i][0], y, cz + sz * ring[i][1]];
  for (let i = 0; i < 5; i++) {
    const j = (i + 1) % 5;
    const ex = ring[j][0] - ring[i][0], ez = ring[j][1] - ring[i][1];
    const out = [-ez * sx, 0, ex * sz]; // the ring runs clockwise seen as (x, z)
    const reg = i >= 3 ? PATCH.postIn : PATCH.postOut;
    const u = (k) => reg.x + 2 + (k ? reg.w - 4 : 0);
    const v = (y) => reg.y + 2 + (TOP - y) * ((reg.h - 4) / TOP);
    b.quad([P(i, 0), P(j, 0), P(j, yTop[j]), P(i, yTop[i])], [[u(0), v(0)], [u(1), v(0)], [u(1), v(yTop[j])], [u(0), v(yTop[i])]], out);
  }
  const t = PATCH.top;
  const tuv = (i) => [t.x + 40 + ring[i][0], t.y + 20 + ring[i][1]];
  for (const f of [[0, 1, 2], [2, 3, 4], [2, 4, 0]]) b.tri(f.map((i) => P(i, yTop[i])), f.map(tuv), [0, 1, 0]);
  for (const f of [[0, 1, 2], [0, 2, 3], [0, 3, 4]]) b.tri(f.map((i) => P(i, 0)), f.map(tuv), [0, -1, 0]);
}

function peg(b, sx, sz) {
  const cx = sx * (PX - POST / 2), cz = sz * (PZ - POST / 2), h = 8;
  const t = PATCH.top;
  const c = [[-h, -h], [h, -h], [h, h], [-h, h]];
  const P = (i, y) => [cx + c[i][0], y, cz + c[i][1]];
  const uvs = [[t.x + 60, t.y + 8], [t.x + 76, t.y + 8], [t.x + 76, t.y + 20], [t.x + 60, t.y + 20]];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    b.quad([P(i, TOP), P(j, TOP), P(j, TOP + 6), P(i, TOP + 6)], uvs, [c[i][0] + c[j][0], 0, c[i][1] + c[j][1]]);
  }
  b.quad([0, 1, 2, 3].map((i) => P(i, TOP + 6)), uvs, [0, 1, 0]);
}

// ---------------------------------------------------------------- model
export default function make(step) {
  if (step === "under") return null;
  const mat = new THREE.MeshStandardMaterial({
    map: composeTexture(),
    roughness: 0.62,
    metalness: 0,
    side: THREE.DoubleSide,
    alphaTest: 0.5,
  });
  const group = new THREE.Group();
  group.name = "bread tray";
  const add = (name, fill) => {
    const b = builder();
    fill(b);
    const mesh = new THREE.Mesh(b.geometry(), mat);
    mesh.name = name;
    group.add(mesh);
  };
  const corners = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  const broken = (sx, sz) => sx === 1 && sz === 1;

  add("walls", (b) => WALLS.forEach((w) => wall(b, w)));
  add("posts", (b) => corners.forEach(([sx, sz]) => post(b, sx, sz, broken(sx, sz))));
  add("pegs", (b) => corners.filter(([sx, sz]) => !broken(sx, sz)).forEach(([sx, sz]) => peg(b, sx, sz)));
  add("floor", (b) => {
    const hx = 321, hz = 276;
    for (const [f, y, ny] of [[FLOOR.top, 17.5, 1], [FLOOR.bot, 15.5, -1]]) {
      const p = [[-hx, y, -hz], [hx, y, -hz], [hx, y, hz], [-hx, y, hz]];
      b.quad(p, p.map(([x, , z]) => [f.x + (x + PX) * (F / 1000), f.y + (z + PZ) * (F / 1000)]), [0, ny, 0], [0, ny, 0]);
    }
  });
  add("runners", (b) => {
    const t = PATCH.runner;
    for (const [z, v] of [[-130, t.y + 2], [130, t.y + 14]]) {
      b.quad([[-321, 14.5, z - 11], [321, 14.5, z - 11], [321, 14.5, z + 11], [-321, 14.5, z + 11]],
        [[t.x + 1, v], [t.x + t.w - 2, v], [t.x + t.w - 2, v + 8], [t.x + 1, v + 8]], [0, 1, 0]);
    }
  });
  return group;
}
