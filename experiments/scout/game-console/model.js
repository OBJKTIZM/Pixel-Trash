import * as THREE from "three";

// An invented home game console, found as junk. Units here are millimetres;
// the group is in metres. One 1024 canvas texture, painted from world position.

const TEX = 1024, PAD = 4, HX = 145, IX = 141, SEAM = 34;

// ---------- noise ----------
const hash = (x, y, z) => {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const sm = t => t * t * (3 - 2 * t);
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const a = sm(x - i), b = sm(y - j), c = sm(z - k);
  const L = (p, q, t) => p + (q - p) * t;
  return L(
    L(L(hash(i, j, k), hash(i + 1, j, k), a), L(hash(i, j + 1, k), hash(i + 1, j + 1, k), a), b),
    L(L(hash(i, j, k + 1), hash(i + 1, j, k + 1), a), L(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), a), b), c);
}
const fbm = (p, s) => noise(p[0] / s, p[1] / s, p[2] / s) * 0.6 + noise(p[0] / s * 2.7 + 9, p[1] / s * 2.7, p[2] / s * 2.7) * 0.28 + noise(p[0] / s * 7 + 3, p[1] / s * 7, p[2] / s * 7) * 0.12;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ramp = (a, b, v) => sm(clamp((v - a) / (b - a)));
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

const PAPER = [171, 168, 156], OCHRE = [152, 137, 98], LOWER = [76, 76, 76],
  BRICK = [130, 76, 64], DUST = [164, 162, 154], GRIME = [88, 79, 66];

const SOCKETS = [-36, 36]; // centres, x
const SW = { x0: -108, x1: -76, z: 52 };

// ---------- charts: O origin, U right, V down (in the picture), size in mm ----------
const charts = {};
function chart(name, O, U, V, w, h, paint, k = 1) { charts[name] = { name, O, U, V, w, h, paint, k }; }

function shellColour(p, up) {
  const [x, y, z] = p;
  let c = y < SEAM ? LOWER : PAPER;
  if (y >= 39.5 && y <= 46.5) c = BRICK;
  // one slow yellowing across the top, strongest at the back left
  if (up) {
    const t = ramp(1.05, -0.15, (x + 145) / 290 * 0.55 + (z + 115) / 230 * 0.65 + (noise(x / 90, 3, z / 90) - 0.5) * 0.2);
    c = mix(mul(c, 1.025), y >= 39.5 && y <= 46.5 ? [146, 112, 96] : OCHRE, t * 0.72);
  }
  // slow unevenness
  c = mul(c, 1 + (fbm(p, 42) - 0.5) * (y < SEAM ? 0.16 : 0.09));
  // grime: the seam between the halves, the foot, the foot of the step
  const n = fbm(p, 9), n2 = fbm(p, 24);
  const seam = Math.exp(-Math.abs(y - SEAM) / (y > SEAM ? 2.2 + 7 * n2 * n2 : 1.8));
  c = mix(c, GRIME, clamp(seam * (0.35 + 1.1 * n)));
  const foot = ramp(5 + 20 * n2 * n2, 0, y);
  c = mix(c, y < SEAM ? [112, 102, 86] : GRIME, foot * 0.5 * (0.4 + n));
  if (up && y < 52 && z < 30) c = mix(c, GRIME, ramp(10 + 9 * n2, 0, z - 4) * (0.55 + n * 0.45) * 0.78);
  // seam line with a lit lip under it
  if (Math.abs(y - SEAM) < 0.8) c = mul(c, 0.52);
  else if (y < SEAM - 0.8 && y > SEAM - 2.0) c = mix(c, [165, 162, 154], 0.28);
  return c;
}

chart("front", [-145, 52, 115], [1, 0, 0], [0, -1, 0], 290, 52, p => shellColour(p, false));
chart("deck", [-145, 50, 1], [1, 0, 0], [0, 0, 1], 290, 100, p => {
  let c = shellColour(p, true);
  const n = fbm(p, 12);
  // grime round the switches
  const dx = Math.max(0, Math.abs(p[0] - (SW.x0 + SW.x1) / 2) - 27), dz = Math.max(0, Math.abs(p[2] - SW.z) - 16);
  c = mix(c, GRIME, ramp(7, 0, Math.hypot(dx, dz)) * n * 0.55);
  return c;
});
chart("step", [-145, 67, 0], [1, 0, 0], [0, -1, 0], 290, 18, p => {
  let c = shellColour(p, true);
  return mix(c, GRIME, ramp(61, 50, p[1]) * (0.2 + fbm(p, 10)) * 0.7);
});
chart("top", [-145, 66, -113], [1, 0, 0], [0, 0, 1], 290, 109, p => {
  let c = shellColour(p, true);
  // dust thicker toward the back and in the slot's surround
  c = mix(c, DUST, ramp(-72, -112, p[2]) * (0.25 + 0.2 * fbm(p, 30)));
  const dx = Math.max(0, Math.abs(p[0]) - 73), dz = Math.max(0, Math.abs(p[2] + 54) - 24);
  c = mix(c, GRIME, ramp(5, 0, Math.hypot(dx, dz)) * (0.15 + fbm(p, 8)) * 0.6);
  return c;
});
chart("back", [145, 67, -115], [-1, 0, 0], [0, -1, 0], 290, 68, p => mix(shellColour(p, false), DUST, 0.1 + ramp(38, 66, p[1]) * 0.08));
chart("right", [145, 67, 116], [0, 0, -1], [0, -1, 0], 232, 68, p => shellColour(p, false));
chart("left", [-145, 67, -116], [0, 0, 1], [0, -1, 0], 232, 68, p => shellColour(p, false));
chart("bottom", [-145, 0, 112], [1, 0, 0], [0, 0, -1], 290, 224, p => mul(LOWER, 0.9 + (fbm(p, 40) - 0.5) * 0.25), 0.22);

// flap: painted in its own flat coordinates (x across, z back to front)
const FW = 148, FD = 54;
chart("flapTop", [0, 0, 0], [1, 0, 0], [0, 0, 1], FW, FD, p => {
  const q = [p[0] - 74, 69, p[2] - 81];
  let c = shellColour(q, true);
  c = mul(c, 0.93);
  return mix(c, GRIME, ramp(7, 0, Math.min(p[0], FW - p[0], p[2], FD - p[2])) * (0.15 + fbm(p, 7)) * 0.65);
}, 1.15);
chart("flapUnder", [0, 0, 0], [1, 0, 0], [0, 0, 1], FW, FD, p => mix(mul(PAPER, 0.72 + (fbm(p, 30) - 0.5) * 0.1), GRIME, 0.15 + 0.25 * fbm(p, 14)), 0.5);

// the slot's well: floor plan, dusty and dim
chart("well", [-75, 52, -79], [1, 0, 0], [0, 0, 1], 150, 50, p => {
  const e = Math.min(p[0] + 73, 73 - p[0], p[2] + 78, -30 - p[2]);
  let c = mul(LOWER, 1.02 + (fbm(p, 20) - 0.5) * 0.2);
  c = mix(c, DUST, 0.2 + ramp(14, 0, e) * 0.35 * (0.5 + fbm(p, 9)));
  return c;
});
chart("wall", [0, 14, 0], [1, 0, 0], [0, -1, 0], 150, 14, p => mix(mul(PAPER, 0.42 + p[1] / 14 * 0.28), DUST, ramp(7, 0, p[1]) * 0.25 + (fbm(p, 8) - 0.5) * 0.15));
chart("conn", [0, 0, 0], [1, 0, 0], [0, 0, 1], 108, 16, p => mix(mul([66, 66, 68], 1 + (fbm(p, 9) - 0.5) * 0.3), DUST, 0.22 + 0.2 * fbm(p, 16)));
chart("socket", [0, 0, 0], [1, 0, 0], [0, 1, 0], 28, 24, p => mix([50, 49, 48], DUST, ramp(12, 24, p[1]) * 0.28 + (fbm(p, 5) - 0.5) * 0.2), 1.5);
chart("sockWall", [0, 0, 0], [1, 0, 0], [0, 1, 0], 28, 9, p => mix(mul([62, 61, 60], 1.15 - p[1] / 9 * 0.45), DUST, (fbm(p, 4)) * 0.18), 0.8);
chart("swRed", [0, 0, 0], [1, 0, 0], [0, 1, 0], 24, 30, p => mix(mul(BRICK, 1.04 + (fbm(p, 14) - 0.5) * 0.14), GRIME, ramp(5, 0, Math.min(p[0], 24 - p[0], p[1], 30 - p[1])) * fbm(p, 5) * 0.7), 1.2);
chart("swDark", [0, 0, 0], [1, 0, 0], [0, 1, 0], 24, 30, p => mix(mul([90, 89, 88], 1.02 + (fbm(p, 14) - 0.5) * 0.16), DUST, ramp(5, 0, Math.min(p[0], 24 - p[0], p[1], 30 - p[1])) * fbm(p, 5) * 0.6), 1.2);
chart("stub", [0, 0, 0], [1, 0, 0], [0, 1, 0], 14, 10, p => mix(mul(PAPER, 0.8 + (fbm(p, 4) - 0.5) * 0.2), GRIME, 0.2));
// broken edge and cavity: v follows height, so both halves keep their colour
chart("rim", [0, 52, 0], [1, 0, 0], [0, -1, 0], 60, 52, p => {
  const y = p[1];
  const c = y < SEAM ? [90, 89, 86] : (y >= 39.5 && y <= 46.5 ? [134, 88, 76] : [170, 165, 150]);
  return mul(c, 0.94 + (fbm(p, 4) - 0.5) * 0.2);
}, 1.2);
chart("cavity", [0, 52, 0], [1, 0, 0], [0, -1, 0], 60, 42, p => {
  const c = p[1] < SEAM ? [52, 51, 49] : [108, 103, 90];
  return mix(mul(c, 0.6 + p[1] / 52 * 0.45), DUST, ramp(30, 12, p[1]) * 0.22 + (fbm(p, 9) - 0.5) * 0.14);
});
chart("board", [72, 26, 52], [1, 0, 0], [0, 0, 1], 72, 62, p => {
  let c = mul([78, 104, 76], 0.98 + (fbm(p, 14) - 0.5) * 0.25);
  return mix(c, DUST, 0.18 + 0.26 * fbm(p, 22));
}, 1.5);
chart("chip", [0, 0, 0], [1, 0, 0], [0, 1, 0], 24, 18, p => mix([46, 46, 48], DUST, 0.16 + (fbm(p, 6) - 0.5) * 0.2), 1.3);
chart("cap", [0, 0, 0], [1, 0, 0], [0, 1, 0], 16, 16, p => mix([142, 140, 132], GRIME, fbm(p, 5) * 0.45));

// ---------- pack ----------
function pack(S) {
  const list = Object.values(charts).map(c => ({ c, s: S * c.k, W: Math.ceil(c.w * S * c.k), H: Math.ceil(c.h * S * c.k) }))
    .sort((a, b) => b.H - a.H);
  const free = [{ x: 0, y: 0, w: TEX, h: TEX }];
  for (const r of list) {
    const W = r.W + PAD * 2, H = r.H + PAD * 2;
    let best = -1;
    for (let i = 0; i < free.length; i++) {
      const f = free[i];
      if (f.w >= W && f.h >= H && (best < 0 || f.y < free[best].y || (f.y === free[best].y && f.x < free[best].x))) best = i;
    }
    if (best < 0) return false;
    const f = free.splice(best, 1)[0];
    r.x = f.x + PAD; r.y = f.y + PAD;
    free.push({ x: f.x + W, y: f.y, w: f.w - W, h: H }, { x: f.x, y: f.y + H, w: f.w, h: f.h - H });
  }
  for (const r of list) Object.assign(r.c, { x: r.x, y: r.y, W: r.W, H: r.H, s: r.s });
  return true;
}

// ---------- texture ----------
function paintTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d", { willReadFrequently: true });
  g.fillStyle = "#77746a"; g.fillRect(0, 0, TEX, TEX);
  const img = g.getImageData(0, 0, TEX, TEX), d = img.data;
  for (const c of Object.values(charts)) {
    for (let j = -PAD; j < c.H + PAD; j++) for (let i = -PAD; i < c.W + PAD; i++) {
      const u = clamp((i + 0.5) / c.s, 0, c.w), v = clamp((j + 0.5) / c.s, 0, c.h);
      const p = [c.O[0] + c.U[0] * u + c.V[0] * v, c.O[1] + c.U[1] * u + c.V[1] * v, c.O[2] + c.U[2] * u + c.V[2] * v];
      const col = c.paint(p);
      const X = c.x + i, Y = c.y + j;
      const gr = 1 + (noise(X / 1.7, Y / 1.7, 5) - 0.5) * 0.085;
      const o = (Y * TEX + X) * 4;
      if (X < 0 || Y < 0 || X >= TEX || Y >= TEX) continue;
      d[o] = col[0] * gr; d[o + 1] = col[1] * gr; d[o + 2] = col[2] * gr; d[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);

  // details, drawn in each chart's millimetres
  const on = (name, fn) => {
    const c = charts[name];
    g.save(); g.beginPath(); g.rect(c.x, c.y, c.W, c.H); g.clip();
    g.setTransform(c.s, 0, 0, c.s, c.x, c.y);
    const at = (x, y, z) => {
      const q = [x - c.O[0], y - c.O[1], z - c.O[2]];
      return [q[0] * c.U[0] + q[1] * c.U[1] + q[2] * c.U[2], q[0] * c.V[0] + q[1] * c.V[1] + q[2] * c.V[2]];
    };
    fn(at); g.restore();
  };
  const box = (x, y, w, h, r, fill) => { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  // a moulded slot: lit lip below, dark inside, dust lying in it
  const slot = (x, y, w, h, dust = 0.35) => {
    const r = Math.min(w, h) / 2;
    box(x + 0.5, y + 0.9, w, h, r, "rgba(232,228,212,0.5)");
    box(x, y, w, h, r, "rgba(34,31,28,0.88)");
    box(x + w * 0.18, y + h * 0.56, w * 0.64, h * 0.4, r * 0.6, `rgba(160,157,146,${dust})`);
  };
  const groove = (x1, y1, x2, y2, wid = 1) => {
    g.lineCap = "round";
    g.lineWidth = wid; g.strokeStyle = "rgba(40,35,28,0.55)";
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
    g.lineWidth = wid * 0.7; g.strokeStyle = "rgba(235,232,218,0.38)";
    g.beginPath(); g.moveTo(x1, y1 + wid); g.lineTo(x2, y2 + wid); g.stroke();
  };
  // soft dabs of dirt around a point
  const dabs = (x, y, rx, ry, n, rgb, a, seed) => {
    for (let i = 0; i < n; i++) {
      const t = hash(seed, i, 1) * 6.283, q = Math.sqrt(hash(seed, i, 2));
      g.fillStyle = `rgba(${rgb},${a * (0.4 + hash(seed, i, 3))})`;
      g.beginPath(); g.arc(x + Math.cos(t) * rx * q, y + Math.sin(t) * ry * q, 0.5 + hash(seed, i, 4) * 1.8, 0, 6.29); g.fill();
    }
  };
  const words = (t, x, y, size, colour, spacing = 0, weight = 700) => {
    g.font = `${weight} ${size}px "Helvetica Neue", Arial, sans-serif`;
    g.letterSpacing = spacing + "px";
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = colour; g.fillText(t, x, y);
    g.letterSpacing = "0px";
  };

  on("top", at => {
    // vents: two banks of ribs along the back
    for (const x0 of [-126, 36]) for (let i = 0; i < 10; i++) {
      const [u, v] = at(x0 + i * 9.6, 66, -108);
      slot(u, v, 4.4, 21, 0.45);
      dabs(u + 2, v + 19, 4, 4, 14, "158,155,145", 0.22, i + x0);
    }
    let [u, v] = at(-138, 66, -84); groove(u, v, u + 276, v, 0.9);
    // shadowed lip round the well
    [u, v] = at(-74.5, 66, -79.5);
    g.lineWidth = 2; g.strokeStyle = "rgba(48,42,34,0.6)"; g.strokeRect(u, v, 149, 51);
  });
  on("back", at => {
    for (let i = 0; i < 22; i++) {
      const [u, v] = at(108 - i * 10.2, 62, -115);
      slot(u, v, 4.6, 15, 0.4);
    }
    for (const [x, w] of [[84, 22], [46, 12], [-78, 16]]) {
      const [u, v] = at(x, 27, -115);
      box(u, v, w, 13, 2, "rgba(30,28,27,0.85)"); box(u + 3, v + 4, w - 6, 5, 2, "rgba(128,124,112,0.6)");
    }
  });
  for (const side of ["right", "left"]) on(side, at => {
    for (let i = 0; i < 6; i++) {
      const [u, v] = at(side === "right" ? 145 : -145, 29, -96 + i * 9);
      slot(u - 2, v, 4.2, 19, 0.3);
      dabs(u, v + 18, 3, 3, 8, "150,146,134", 0.2, 40 + i);
    }
  });
  on("front", at => {
    SOCKETS.forEach((sx, i) => {
      const [u, v] = at(sx - 14, 31, 115);
      g.lineWidth = 2.4; g.strokeStyle = "rgba(150,146,136,0.7)"; g.strokeRect(u - 2.4, v - 2.4, 32.8, 28.8);
      g.lineWidth = 1; g.strokeStyle = "rgba(20,18,16,0.75)"; g.strokeRect(u - 0.6, v - 0.6, 29.2, 25.2);
      dabs(u + 14, v + 26, 19, 2.5, 46, "118,104,84", 0.2, 7 + i);
      words(String(i + 1), u + (i ? 36 : -8), v + 13, 12, "rgba(196,191,174,0.82)");
    });
    // grime in the corners of the shell
    for (const x of [-138, 138]) { const [u, v] = at(x, 34, 115); dabs(u, v, 7, 3, 40, "80,68,52", 0.22, x); }
  });
  on("deck", at => {
    for (const x of [SW.x0, SW.x1]) {
      const [u, v] = at(x - 12, 50, SW.z - 16);
      box(u - 1.5, v - 1, 27, 35, 3, "rgba(235,232,215,0.45)");
      box(u - 1.5, v - 2, 27, 34, 3, "rgba(42,37,30,0.8)");
      dabs(u + 12, v + 33, 15, 3, 34, "90,78,60", 0.22, x);
    }
    const ink = "rgba(56,53,49,0.88)";
    let [u, v] = at(SW.x0, 50, 79); words("POWER", u, v, 8.4, ink);
    [u, v] = at(SW.x1, 50, 79); words("RESET", u, v, 8.4, ink);
    // power lamp, dead
    [u, v] = at(-48, 50, SW.z);
    g.fillStyle = "rgba(48,40,34,0.8)"; g.beginPath(); g.arc(u, v, 4.6, 0, 6.29); g.fill();
    g.fillStyle = "rgba(132,82,70,0.95)"; g.beginPath(); g.arc(u, v - 0.3, 3.2, 0, 6.29); g.fill();
    [u, v] = at(-138, 50, 90); groove(u, v, u + 200, v, 0.9);
    // one hairline crack running out from the break, thinning to nothing
    const pts = [[86, 83], [75, 80.5], [68, 75], [58, 73.5], [50, 69], [43, 68.5]];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = at(pts[i][0], 50, pts[i][1]), b = at(pts[i + 1][0], 50, pts[i + 1][1]);
      g.lineWidth = 1.1 * (1 - i / pts.length); g.strokeStyle = `rgba(52,44,34,${0.85 - i * 0.1})`;
      g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke();
    }
  });
  on("flapTop", () => {
    words("HEARTH 8", FW / 2, 20, 21, "rgba(62,57,52,0.92)", 1.6, 800);
    box(22, 33.5, FW - 44, 3.2, 1.6, "rgba(140,84,70,0.85)");
    for (let i = 0; i < 3; i++) groove(46, 43 + i * 3.6, FW - 46, 43 + i * 3.6, 1.2);
    // wear: a few soft pale breaks in the print
    dabs(100, 20, 14, 9, 26, "182,172,140", 0.3, 91);
    dabs(FW - 8, 46, 9, 7, 40, "96,84,64", 0.16, 92);
  });
  on("conn", () => {
    box(5, 4.5, 98, 7, 2, "rgba(14,13,12,0.95)");
    for (let i = 0; i < 24; i++) box(8 + i * 3.9, 6.4, 1.8, 3.2, 0.5, "rgba(148,128,86,0.75)");
    dabs(78, 9, 30, 5, 70, "162,159,148", 0.18, 12);
  });
  on("socket", () => {
    box(3, 6, 22, 12, 3, "rgba(12,11,11,0.95)");
    for (let i = 0; i < 5; i++) box(5.5 + i * 3.8, 8.5, 1.7, 2.4, 0.5, "rgba(160,146,110,0.85)");
    for (let i = 0; i < 4; i++) box(7.4 + i * 3.8, 13.2, 1.7, 2.4, 0.5, "rgba(160,146,110,0.85)");
  });
  on("board", at => {
    g.lineCap = "round"; g.lineJoin = "round";
    const run = (pts, w) => {
      g.lineWidth = w; g.strokeStyle = "rgba(150,154,116,0.55)"; g.beginPath();
      pts.forEach((q, i) => i ? g.lineTo(...at(q[0], 26, q[1])) : g.moveTo(...at(q[0], 26, q[1]))); g.stroke();
      for (const q of [pts[0], pts[pts.length - 1]]) {
        const [u, v] = at(q[0], 26, q[1]);
        g.fillStyle = "rgba(166,156,128,0.8)"; g.beginPath(); g.arc(u, v, 1.6, 0, 6.29); g.fill();
      }
    };
    for (let i = 0; i < 5; i++) run([[90 + i * 3.6, 108], [90 + i * 3.6, 100 - i], [99 + i * 3.6, 91 - i], [99 + i * 3.6, 72]], 1.1);
    for (let i = 0; i < 4; i++) run([[136, 100 - i * 4], [122 - i, 100 - i * 4], [116 - i, 94 - i * 4], [88, 94 - i * 4]], 1.1);
    for (let i = 0; i < 6; i++) { const [u, v] = at(121 + i * 3.4, 26, 79); box(u, v, 2, 6, 0.8, i % 2 ? "rgba(150,108,80,0.95)" : "rgba(176,166,134,0.95)"); }
  });
  on("board", at => {
    for (const [x, z, s] of [[131, 68, 1], [90, 72, 2], [134, 106, 3], [112, 80, 4]]) { const [u, v] = at(x, 26, z); dabs(u, v, 11, 9, 60, "166,162,150", 0.14, 200 + s); }
  });
  on("chip", () => {
    for (let i = 0; i < 6; i++) { box(2 + i * 3.6, 0, 1.6, 2.6, 0, "rgba(166,162,148,0.9)"); box(2 + i * 3.6, 15.4, 1.6, 2.6, 0, "rgba(166,162,148,0.9)"); }
    words("H8-02", 12, 9, 5, "rgba(170,168,158,0.75)");
  });
  on("cap", () => { groove(3, 8, 13, 8, 1); });

  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------- geometry ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function builder() {
  const pos = [], uv = [], rounds = [];
  // smooth the side faces added from here on round an upright axis
  const round = (cx, cz, add) => { const from = pos.length; add(); rounds.push([from, pos.length, cx, cz]); };
  const put = (p, t) => { pos.push(p.x / 1000, p.y / 1000, p.z / 1000); uv.push(t[0], t[1]); };
  const texel = (name, u, v) => {
    const c = charts[name];
    return [(c.x + clamp(u, 0, c.w) * c.s) / TEX, 1 - (c.y + clamp(v, 0, c.h) * c.s) / TEX];
  };
  const proj = (name, p) => {
    const c = charts[name], q = [p.x - c.O[0], p.y - c.O[1], p.z - c.O[2]];
    return texel(name, q[0] * c.U[0] + q[1] * c.U[1] + q[2] * c.U[2], q[0] * c.V[0] + q[1] * c.V[1] + q[2] * c.V[2]);
  };
  const tri = (a, b, c, ta, tb, tc, want) => {
    const n = b.clone().sub(a).cross(c.clone().sub(a));
    if (n.lengthSq() < 1e-3) return;
    if (n.dot(want) < 0) { put(a, ta); put(c, tc); put(b, tb); }
    else { put(a, ta); put(b, tb); put(c, tc); }
  };
  // planar polygon with optional holes, facing `want`
  const poly = (pts, want, name, holes = [], uvs = null) => {
    const ax = Math.abs(want.x), ay = Math.abs(want.y), az = Math.abs(want.z);
    const flat = p => ax >= ay && ax >= az ? new THREE.Vector2(p.z, p.y) : ay >= az ? new THREE.Vector2(p.x, p.z) : new THREE.Vector2(p.x, p.y);
    const all = pts.concat(...holes);
    const t = uvs ? uvs.map(q => texel(name, q[0], q[1])) : all.map(p => proj(name, p));
    for (const f of THREE.ShapeUtils.triangulateShape(pts.map(flat), holes.map(h => h.map(flat))))
      tri(all[f[0]], all[f[1]], all[f[2]], t[f[0]], t[f[1]], t[f[2]], want);
  };
  // a box from 8 corners: bottom a b c d (back-left, back-right, front-right, front-left), top the same
  const block = (B, T, top, side, under = null) => {
    const mid = [...B, ...T].reduce((s, p) => s.add(p), V(0, 0, 0)).multiplyScalar(1 / 8);
    const face = (q, name) => {
      const c = charts[name];
      const want = q.reduce((s, p) => s.add(p), V(0, 0, 0)).multiplyScalar(1 / 4).sub(mid);
      const n = q[1].clone().sub(q[0]).cross(q[3].clone().sub(q[0]));
      if (n.dot(want) < 0) n.negate();
      poly(q, n, name, [], [[0, 0], [c.w, 0], [c.w, c.h], [0, c.h]]);
    };
    face([T[0], T[1], T[2], T[3]], top);
    for (let i = 0; i < 4; i++) face([T[(i + 1) % 4], T[i], B[i], B[(i + 1) % 4]].reverse().map((p, k, a) => a[(k + 2) % 4]), side);
    if (under) face([B[0], B[1], B[2], B[3]], under);
  };
  const geometry = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    const P = g.attributes.position, No = g.attributes.normal;
    for (const [from, to, cx, cz] of rounds) for (let i = from / 3; i < to / 3; i++) {
      const dx = P.getX(i) * 1000 - cx, dz = P.getZ(i) * 1000 - cz, l = Math.hypot(dx, dz);
      No.setXYZ(i, dx / l, 0, dz / l);
    }
    return g;
  };
  return { poly, tri, block, round, geometry, texel, proj };
}

const rect = (x0, x1, z0, z1, y) => [V(x0, y, z0), V(x1, y, z0), V(x1, y, z1), V(x0, y, z1)];

export default function make() {
  let S = 2.6;
  while (!pack(S)) S -= 0.02;

  const material = new THREE.MeshStandardMaterial({ map: paintTexture(), roughness: 0.66, metalness: 0 });
  const group = new THREE.Group();
  group.name = "game console";
  const add = (b, name) => {
    const m = new THREE.Mesh(b.geometry(), material);
    m.name = name; m.castShadow = m.receiveShadow = true;
    group.add(m);
  };

  const body = builder();
  const { poly, tri, block } = body;

  // side profile (z, y), and the same pulled in 4 mm for the side faces
  const P = [[111, 0], [115, 4], [115, 38], [99, 50], [4, 50], [-6, 66], [-111, 66], [-115, 62], [-115, 4], [-111, 0]];
  const N = P.length;
  const lines = P.map((a, i) => {
    const b = P[(i + 1) % N], dz = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dz, dy);
    // inward normal for this winding
    let nz = -dy / l, ny = dz / l;
    return { z: a[0] + nz * 4, y: a[1] + ny * 4, dz, dy };
  });
  const Q = P.map((_, i) => {
    const a = lines[(i + N - 1) % N], b = lines[i];
    const t = ((b.z - a.z) * b.dy - (b.y - a.y) * b.dz) / (a.dz * b.dy - a.dy * b.dz);
    return [a.z + a.dz * t, a.y + a.dy * t];
  });
  const Pv = (i, x) => V(x, P[i][1], P[i][0]);
  const Qv = (i, x) => V(x, Q[i][1], Q[i][0]);

  // the broken front right corner: outline on the shell, and the inward direction at each point
  const loop = [
    [122, 17, 115, 0, 0, -1], [101, 23, 115, 0, 0, -1], [90, 34, 115, 0, 0, -1], [96, 38, 115, 0, -.32, -.95],
    [83, 44, 107, 0, -.8, -.6], [92, 50, 99, 0, -.95, -.32], [85, 50, 83, 0, -1, 0], [103, 50, 69, 0, -1, 0],
    [120, 50, 72, 0, -1, 0], [141, 50, 56, -.5, -.87, 0], [145, 46, 56, -1, 0, 0], [145, 34, 70, -1, 0, 0],
    [145, 29, 89, -1, 0, 0], [145, 21, 111, -1, 0, -.3], [141, 19, 115, -.6, 0, -.8],
  ];
  const L = loop.map(a => V(a[0], a[1], a[2]));
  const up = V(0, 1, 0), fwd = V(0, 0, 1);

  // front face, with the two sockets cut through
  const holes = SOCKETS.map(x => [V(x - 14, 7, 115), V(x + 14, 7, 115), V(x + 14, 31, 115), V(x - 14, 31, 115)]);
  poly([V(-IX, 4, 115), V(IX, 4, 115), L[14], L[0], L[1], L[2], L[3], V(-IX, 38, 115)], fwd, "front", holes);
  poly([V(-IX, 38, 115), L[3], L[4], L[5], V(-IX, 50, 99)], V(0, .8, .6), "front");
  poly([V(-IX, 50, 99), L[5], L[6], L[7], L[8], L[9], V(IX, 50, 4), V(-IX, 50, 4)], up, "deck");
  const quadSeg = (i, want, name, hole) => poly([Pv(i, -IX), Pv(i, IX), Pv((i + 1) % N, IX), Pv((i + 1) % N, -IX)], want, name);
  quadSeg(0, V(0, -1, 1), "front");
  quadSeg(4, V(0, .5, .85), "step");
  poly([Pv(5, -IX), Pv(5, IX), Pv(6, IX), Pv(6, -IX)], up, "top", [rect(-73, 73, -78, -30, 66)]);
  quadSeg(6, V(0, 1, -1), "back");
  quadSeg(7, V(0, 0, -1), "back");
  quadSeg(8, V(0, -1, -1), "back");
  quadSeg(9, V(0, -1, 0), "bottom");

  // side bevels and side faces
  for (const s of [-1, 1]) {
    const name = s > 0 ? "right" : "left";
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      const dz = P[j][0] - P[i][0], dy = P[j][1] - P[i][1], l = Math.hypot(dz, dy);
      const want = V(s, -dz / l, dy / l);
      let q = [Pv(i, s * IX), Pv(j, s * IX), Qv(j, s * HX), Qv(i, s * HX)];
      if (s > 0) {
        if (i === 1) q = [Pv(1, IX), L[14], L[13], Qv(1, HX)];
        if (i === 2) continue;
        if (i === 3) q = [L[9], Pv(4, IX), Qv(4, HX), L[10]];
      }
      poly(q, want, name);
    }
    let face = Q.map((_, i) => Qv(i, s * HX));
    if (s > 0) face = [Qv(0, HX), Qv(1, HX), L[13], L[12], L[11], L[10], ...[4, 5, 6, 7, 8, 9].map(i => Qv(i, HX))];
    poly(face, V(s, 0, 0), name);
  }

  // socket recesses
  for (const x of SOCKETS) {
    const f = [V(x - 14, 7, 115), V(x + 14, 7, 115), V(x + 14, 31, 115), V(x - 14, 31, 115)];
    const k = f.map(p => V(p.x, p.y, 106));
    const mid = V(x, 19, 111);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, q = [f[i], f[j], k[j], k[i]];
      const want = mid.clone().sub(q[0].clone().add(q[2]).multiplyScalar(.5));
      poly(q, want, "sockWall", [], [[0, 0], [28, 0], [28, 9], [0, 9]]);
    }
    poly(k, fwd, "socket", [], [[0, 24], [28, 24], [28, 0], [0, 0]]);
  }

  // the well under the flap, with the cartridge connector in it
  const wt = rect(-73, 73, -78, -30, 66), wb = rect(-73, 73, -78, -30, 52);
  const wm = V(0, 59, -54);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, q = [wt[i], wt[j], wb[j], wb[i]];
    const w = wt[i].distanceTo(wt[j]);
    const want = wm.clone().sub(q[0].clone().add(q[2]).multiplyScalar(.5));
    want.y = 0; if (i % 2) want.z = 0; else want.x = 0;
    poly(q, want, "wall", [], [[0, 0], [w, 0], [w, 14], [0, 14]]);
  }
  poly(wb, up, "well");
  block(rect(-54, 54, -64, -46, 52), rect(-52, 52, -62, -48, 58), "conn", "socket");

  // hinge: the left boss still holds, the right one is a snapped stub
  block(rect(-75, -63, -87, -79, 66), rect(-75, -63, -86, -80, 69.5), "stub", "stub");
  const st = [V(64, 68.6, -86), V(73, 67, -86), V(73, 69.6, -80), V(64, 66.8, -80)];
  block(rect(64, 73, -87, -79, 66), st, "stub", "stub");

  // ---- broken corner: the 3 mm wall, then the dim space behind it ----
  const inner = loop.map((a, i) => L[i].clone().add(V(a[3], a[4], a[5]).normalize().multiplyScalar(3.2)));
  const floor = inner.map(p => V(clamp(p.x, 86, 136), 14, clamp(p.z, 64, 108)));
  const centre = V(112, 34, 93);
  const strip = (A, B, name, u) => {
    const quads = A.map((_, i) => { const j = (i + 1) % A.length; return [A[i], A[j], B[j], B[i]]; });
    // one winding for the whole strip, so no face is turned the wrong way
    let vote = 0;
    const normal = q => q[2].clone().sub(q[0]).cross(q[3].clone().sub(q[1]));
    for (const q of quads) vote += normal(q).dot(centre.clone().sub(q[0].clone().add(q[1]).add(q[2]).add(q[3]).multiplyScalar(.25)));
    const sign = vote > 0 ? 1 : -1;
    quads.forEach((q, i) => {
      const want = normal(q).multiplyScalar(sign);
      const c = charts[name];
      const u0 = (i * u) % (c.w - u), t = q.map((p, k) => body.texel(name, u0 + (k === 1 || k === 2 ? u : 0), 52 - p.y));
      const put = (a, b, d) => {
        const n = q[b].clone().sub(q[a]).cross(q[d].clone().sub(q[a]));
        if (n.lengthSq() > 1e-3) tri(q[a], q[b], q[d], t[a], t[b], t[d], n.dot(want) < 0 && n.dot(want) / n.length() < -0.05 * want.length() ? n.clone().negate() : n);
      };
      // keep the strip's own winding
      const flip = sign < 0;
      for (const [a, b, d] of [[0, 1, 2], [0, 2, 3]]) {
        const [i0, i1, i2] = flip ? [a, d, b] : [a, b, d];
        const n = q[i1].clone().sub(q[i0]).cross(q[i2].clone().sub(q[i0]));
        tri(q[i0], q[i1], q[i2], t[i0], t[i1], t[i2], n);
      }
    });
  };
  strip(L, inner, "rim", 14);
  strip(inner, floor, "cavity", 14);
  // close the bottom of the space
  const fl = floor.filter((p, i) => p.distanceTo(floor[(i + 1) % floor.length]) > 0.5);
  poly(fl, up, "cavity", [], fl.map(p => [(p.x - 86) * .8, 38 + (p.z - 64) / 16]));

  // circuit board, wider than the hole so its edges are never seen
  poly(rect(74, 142, 54, 112, 26), up, "board");
  poly([V(74, 26, 112), V(142, 26, 112), V(142, 23.6, 112), V(74, 23.6, 112)], fwd, "board", [], [[2, 60], [70, 60], [70, 62], [2, 62]]);
  block(rect(105, 127, 88, 102, 26), rect(105, 127, 88, 102, 31.5), "chip", "sockWall");
  // one capacitor, ten sided and smooth
  const ring = y => Array.from({ length: 10 }, (_, i) => V(100 + Math.cos(i * Math.PI / 5) * 4.6, y, 78 + Math.sin(i * Math.PI / 5) * 4.6));
  const r0 = ring(26), r1 = ring(36);
  body.round(100, 78, () => {
    for (let i = 0; i < 10; i++) {
      const j = (i + 1) % 10, q = [r1[i], r1[j], r0[j], r0[i]];
      const want = q[0].clone().add(q[1]).multiplyScalar(.5).sub(V(100, 36, 78));
      poly(q, want, "cap", [], [[i * 1.6, 0], [i * 1.6 + 1.6, 0], [i * 1.6 + 1.6, 16], [i * 1.6, 16]]);
    }
  });
  poly(r1, up, "cap", [], r1.map(p => [p.x - 92, p.z - 70]));
  add(body, "body");

  // ---- switches ----
  [[SW.x0, "swRed", 57, 61.5, "power switch"], [SW.x1, "swDark", 59.5, 55, "reset switch"]].forEach(([x, name, yb, yf, label]) => {
    const b = builder();
    const z0 = SW.z - 13, z1 = SW.z + 13;
    b.block(rect(x - 10, x + 10, z0, z1, 50),
      [V(x - 8.5, yb, z0 + 2), V(x + 8.5, yb, z0 + 2), V(x + 8.5, yf, z1 - 2), V(x - 8.5, yf, z1 - 2)], name, name);
    add(b, label);
  });

  // ---- flap: hangs from the left hinge, its right end dropped into the well ----
  const O = V(-74, 67.6, -81);
  const U = V(70, 60.8, -55).sub(O).normalize();
  const Vd = V(-83.5, 78.5, -28).sub(O);
  Vd.addScaledVector(U, -Vd.dot(U)).normalize();
  const n = Vd.clone().cross(U).normalize();
  if (n.y < 0) n.negate();
  const F = (u, v, t = 0) => O.clone().addScaledVector(U, u).addScaledVector(Vd, v).addScaledVector(n, t);
  const flap = builder();
  const outline = [[0, 0], [FW, 0], [FW, FD - 7], [FW - 7, FD], [7, FD], [0, FD - 7]];
  const hi = outline.map(a => F(a[0], a[1], 3.4)), lo = outline.map(a => F(a[0], a[1], 0));
  flap.poly(hi, n, "flapTop", [], outline);
  flap.poly(lo, n.clone().negate(), "flapUnder", [], outline);
  const mid = F(FW / 2, FD / 2, 1.7);
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6, q = [hi[i], hi[j], lo[j], lo[i]];
    const want = q[0].clone().add(q[2]).multiplyScalar(.5).sub(mid);
    const e = hi[j].clone().sub(hi[i]).cross(n);
    if (e.dot(want) < 0) e.negate();
    const a = outline[i], c = outline[j], len = Math.hypot(c[0] - a[0], c[1] - a[1]);
    flap.poly(q, e, "stub", [], [[0, 2], [14, 2], [14, 8], [0, 8]]);
  }
  add(flap, "flap");

  return group;
}
