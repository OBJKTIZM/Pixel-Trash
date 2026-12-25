import * as THREE from "three";

// An open four-post server rack, 600 x 800 x 1200, side panels gone.

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- noise ----------
function hash(x, y, s) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 2147483629)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function vnoise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * fx + (c - a + (a - b - c + d) * fx) * fy;
}
const fbm = (x, y, s) => vnoise(x, y, s) * 0.55 + vnoise(x * 2.3, y * 2.3, s + 1) * 0.3 + vnoise(x * 5.1, y * 5.1, s + 2) * 0.15;
const sm = (a, b, t) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------- atlas ----------
const R = {}; // name: {x,y,w,h (px), W,H (mm)}
function region(name, x, y, w, h, W, H) { R[name] = { x, y, w, h, W, H }; }

const WATER = 0.268;   // tide line, world height (m)
const WATER_LOW = 0.170;

// machines, bottom to top
const MACHINES = [
  { name: "server_1", y: 0.117, h: 0.088, front: 0.376, depth: 0.56, face: "fp0", side: "sideA", rear: "rearA", handles: true },
  { name: "server_2", y: 0.211, h: 0.132, front: 0.356, depth: 0.56, face: "fp1", side: "sideB", rear: "rearB", handles: true },
  { name: "server_3", y: 0.475, h: 0.044, front: 0.314, depth: 0.42, face: "fp2", side: "side", rear: "rear", handles: false },
  { name: "server_4_pulled", y: 0.640, h: 0.088, front: 0.545, depth: 0.40, face: "fp3", side: "sideSlide", rear: "rear", handles: true },
  { name: "server_5", y: 0.832, h: 0.088, front: 0.388, depth: 0.56, face: "fp4", side: "side", rear: "rear", handles: true },
  { name: "server_6", y: 0.944, h: 0.088, front: 0.346, depth: 0.50, face: "fp5", side: "side", rear: "rear", handles: true },
];
const EMPTY_SLOTS = [0.385, 1.085];

function layout() {
  region("postF", 2, 2, 56, 1020, 56, 1055);
  region("postS", 62, 2, 44, 1020, 45, 1055);
  let y = 2;
  MACHINES.forEach((m) => {
    const hp = Math.round(m.h * 1000 * 1.3);
    region(m.face, 112, y, 606, hp, 456, m.h * 1000);
    y += hp + 6;
  });
  region("baseSide", 112, 726, 606, 56, 770, 70);
  region("frameTop", 112, 788, 606, 66, 770, 82);
  region("frameSide", 112, 860, 606, 40, 770, 50);
  region("frameDark", 112, 906, 606, 30, 770, 50);
  region("rail", 112, 942, 606, 24, 640, 24);
  region("foot", 112, 972, 60, 40, 40, 25);
  region("silver", 180, 972, 60, 40, 60, 40);
  region("cableA", 248, 972, 60, 40, 60, 40);
  region("cableB", 316, 972, 60, 40, 60, 40);
  region("cableC", 384, 972, 60, 40, 60, 40);
  region("cut", 452, 972, 40, 40, 20, 20);

  region("side", 724, 2, 296, 48, 560, 88);
  region("sideA", 724, 56, 296, 48, 560, 88);
  region("sideB", 724, 110, 296, 72, 560, 132);
  region("sideSlide", 724, 188, 296, 58, 420, 88);
  region("rear", 724, 252, 296, 58, 456, 88);
  region("rearA", 724, 316, 296, 58, 456, 88);
  region("rearB", 724, 380, 296, 86, 456, 132);
  region("top", 724, 472, 296, 360, 456, 560);
}

function paintAtlas() {
  layout();
  const cv = document.createElement("canvas");
  cv.width = cv.height = 1024;
  const g = cv.getContext("2d", { willReadFrequently: true });
  g.fillStyle = "#333434"; g.fillRect(0, 0, 1024, 1024);

  // per-pixel pass over a region (with 2 px bleed); fn(xmm, ymm, px, py) -> [r,g,b,a] | null
  function pass(name, fn) {
    const r = R[name];
    const x0 = r.x - 2, y0 = r.y - 2, w = r.w + 4, h = r.h + 4;
    const img = g.getImageData(x0, y0, w, h), d = img.data;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const c = fn(((i - 2 + 0.5) / r.w) * r.W, ((j - 2 + 0.5) / r.h) * r.H, x0 + i, y0 + j);
      if (!c || c[3] <= 0) continue;
      const k = (j * w + i) * 4, a = Math.min(1, c[3]);
      d[k] += (c[0] - d[k]) * a; d[k + 1] += (c[1] - d[k + 1]) * a; d[k + 2] += (c[2] - d[k + 2]) * a;
    }
    g.putImageData(img, x0, y0);
  }
  // base colour with fine grain and a slow unevenness
  function base(name, col, seed, amt = 1) {
    const r = R[name];
    g.fillStyle = col; g.fillRect(r.x - 2, r.y - 2, r.w + 4, r.h + 4);
    pass(name, (mx, my, px, py) => {
      const n = (vnoise(px / 1.6, py / 1.6, seed) - 0.5) * 0.17 + (fbm(mx / 70, my / 70, seed + 7) - 0.5) * 0.2;
      const t = n * amt;
      return t > 0 ? [205, 204, 196, t] : [8, 8, 8, -t * 1.4];
    });
  }
  function mm(name, fn) {
    const r = R[name];
    g.save(); g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip();
    g.translate(r.x, r.y); g.scale(r.w / r.W, r.h / r.H);
    fn(r.W, r.H); g.restore();
  }
  const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const rr = (x, y, w, h, rad, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, rad); g.fill(); };
  const disc = (x, y, rad, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill(); };
  // recess: light edge above, dark edge below
  function slot(x, y, w, h, c = "#17191a", rad = 1) {
    rr(x, y - 1.3, w, h, rad, "rgba(215,216,208,0.38)");
    rr(x, y + 1.3, w, h, rad, "rgba(0,0,0,0.55)");
    rr(x, y, w, h, rad, c);
  }
  // raised panel
  function panel(x, y, w, h, c, rad = 1.5) {
    rr(x - 2, y - 2, w + 4, h + 4, rad + 1.5, "#1b1d1e");
    rr(x, y - 0.5, w, h, rad, "rgba(225,226,218,0.55)");
    rr(x, y + 1.2, w, h - 0.7, rad, "rgba(0,0,0,0.45)");
    rr(x, y + 0.8, w, h - 1.8, rad, c);
  }
  function screw(x, y, r = 3.4) {
    disc(x, y - 0.8, r, "rgba(220,220,212,0.45)"); disc(x, y + 0.8, r, "rgba(0,0,0,0.5)");
    disc(x, y, r * 0.85, "#5d605f"); g.fillStyle = "#222"; g.fillRect(x - r * 0.55, y - 0.6, r * 1.1, 1.2);
  }
  function text(s, x, y, size, c, align = "left", bold = true) {
    g.font = `${bold ? "bold " : ""}${size}px Helvetica, Arial, sans-serif`;
    g.textAlign = align; g.textBaseline = "middle"; g.fillStyle = c; g.fillText(s, x, y);
  }
  function holes(x, y, w, h, step, r) {
    for (let j = 0, yy = y + r; yy <= y + h - r; yy += step * 0.87, j++)
      for (let xx = x + r + (j % 2) * step * 0.5; xx <= x + w - r; xx += step) {
        disc(xx, yy - 0.9, r, "rgba(215,216,208,0.33)");
        disc(xx, yy + 0.3, r, "#141516");
      }
  }
  // drive door with vent holes, latch and a number
  function drive(x, y, w, h, col, n, upright) {
    panel(x, y, w, h, col);
    if (upright) {
      for (let k = 0; k < 5; k++) slot(x + 4, y + 9 + k * 8.2, w - 8, 3.6);
      slot(x + 4, y + h - 21, w - 8, 12, "#3a3d3e", 2);
      rect(x + 5.5, y + h - 19, w - 11, 2.5, "#8d908b");
      text(n, x + w / 2, y + h - 4.5, 6.5, "#c3c2b6", "center");
    } else {
      holes(x + 5, y + 4, w - 38, h - 8, 8.2, 2.7);
      slot(x + w - 29, y + 4, 23, h - 8, "#35383a", 2);
      rect(x + w - 25, y + 6, 4, h - 12, "#8d908b");
      text(n, x + w - 13, y + h / 2 + 0.5, 8, "#c3c2b6", "center");
    }
  }
  function ears(W, H) {
    for (const x of [8, W - 8]) { screw(x, 9); screw(x, H - 9); }
    for (const x of [18, W - 18]) rect(x - 0.6, 3, 1.2, H - 6, "rgba(0,0,0,0.45)");
  }
  function edge(W, H) {
    rect(0, 0, W, 3.6, "rgba(228,228,220,0.34)");
    rect(0, H - 3.6, W, 3.6, "rgba(0,0,0,0.38)");
  }
  function led(x, y, c) { disc(x, y + 0.6, 3.2, "rgba(220,220,210,0.35)"); disc(x, y, 3, "#1a1b1b"); disc(x, y, 2, c); }
  function button(x, y, r) {
    disc(x, y, r + 2.2, "#1a1c1d"); disc(x, y - 0.8, r, "rgba(225,226,218,0.6)"); disc(x, y + 0.9, r, "rgba(0,0,0,0.55)");
    disc(x, y, r * 0.88, "#6c6f6d");
    g.strokeStyle = "#c9c9be"; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, r * 0.42, -1.1, 4.25); g.stroke();
    rect(x - 0.6, y - r * 0.62, 1.2, r * 0.6, "#c9c9be");
  }

  const SILVER = "#92948e", GREY = "#43474a", DOOR = "#55595c";

  // ---- front plates ----
  base("fp0", GREY, 11);
  mm("fp0", (W, H) => {
    edge(W, H); ears(W, H);
    slot(28, 11, 228, 66, "#2b2e30", 4); holes(32, 14, 220, 60, 11, 3.9);
    drive(268, 12, 68, 64, "#787c7c", "0", false);
    drive(342, 12, 68, 64, "#787c7c", "1", false);
    button(424, 30, 8); led(419, 55, "#4f6650"); led(431, 55, "#7a6134");
    text("NORVANE", 424, 71, 7.5, "#cbcabd", "center");
  });
  base("fp1", SILVER, 21);
  mm("fp1", (W, H) => {
    edge(W, H); ears(W, H);
    let n = 0;
    for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++)
      drive(27 + c * 101, 8 + r * 40.5, 95, 35, DOOR, String(n++), false);
  });
  base("fp2", GREY, 31);
  mm("fp2", (W, H) => {
    edge(W, H); ears(W, H);
    for (let i = 0; i < 16; i++) {
      const x = 28 + i * 17 + Math.floor(i / 8) * 8;
      for (const y of [8, 24]) { slot(x, y, 13, 11, "#111213"); rect(x + 3.5, y + (y < 20 ? 0 : 8), 6, 3, "#2f3132"); }
    }
    for (let i = 0; i < 5; i++) slot(330 + i * 9, 9, 4, 27);
    text("NV-16", 402, 15, 10, "#d0cfc2", "center");
    led(388, 30, "#4f6650"); led(400, 30, "#4f6650"); led(412, 30, "#3c3f3e");
  });
  base("fp3", SILVER, 41);
  mm("fp3", (W, H) => {
    edge(W, H); ears(W, H);
    for (let i = 0; i < 8; i++) drive(27 + i * 38, 7, 33, 74, DOOR, String(i), true);
    slot(338, 10, 62, 68, "#303335", 3); holes(341, 13, 56, 62, 9.5, 3.2);
    button(421, 27, 8.5);
    text("POWER", 421, 44, 7, "#2a2c2c", "center");
    led(415, 56, "#4f6650"); led(427, 56, "#7a6134");
    text("NORVANE", 421, 73, 7.5, "#2a2c2c", "center");
  });
  base("fp4", GREY, 51);
  mm("fp4", (W, H) => {
    edge(W, H); ears(W, H);
    for (let i = 0; i < 4; i++) drive(27 + i * 81, 8, 75, 34, DOOR, String(i), false);
    for (let i = 0; i < 4; i++) drive(27 + i * 81, 47, 75, 34, DOOR, String(i + 4), false);
    for (let i = 0; i < 6; i++) slot(356, 12 + i * 11.5, 48, 5, "#17191a", 2.5);
    button(423, 28, 8); led(417, 52, "#4f6650"); led(429, 52, "#3c3f3e");
    text("SYS 2", 423, 69, 8, "#cbcabd", "center");
  });
  base("fp5", SILVER, 61);
  mm("fp5", (W, H) => {
    edge(W, H); ears(W, H);
    for (let i = 0; i < 15; i++) slot(30 + i * 12.6, 12, 6, 64, "#1b1d1e", 3);
    panel(228, 14, 92, 44, "#777a76");
    slot(234, 20, 80, 30, "#28342f", 2);
    for (let i = 0; i < 4; i++) button(234 + i * 26, 72, 5);
    text("NORVANE", 374, 30, 13, "#282a2a", "center");
    text("ARRAY 200", 374, 46, 8, "#282a2a", "center", false);
    for (let i = 0; i < 2; i++) { slot(344 + i * 34, 58, 26, 20, "#2c2f30", 2); rect(348 + i * 34, 72, 18, 3, "#83867f"); }
    button(422, 28, 8); led(422, 52, "#4f6650");
  });

  // ---- machine sides ----
  function sideDetail(name, seed, slide) {
    base(name, "#545857", seed);
    mm(name, (W, H) => {
      rect(0, 0, W, 4, "rgba(225,226,218,0.3)"); rect(0, H - 4, W, 4, "rgba(0,0,0,0.3)");
      if (slide) {
        panel(12, H * 0.34, W - 24, H * 0.32, "#8b8e89", 3);
        for (let x = 40; x < W - 30; x += 62) slot(x, H * 0.46, 26, 8, "#232526", 4);
      } else {
        slot(16, H * 0.5 - 3, W - 32, 6, "#4b4f4f", 3);
      }
      for (let x = 30; x < W; x += (W - 60) / 3) { screw(x, H * 0.18, 4.5); screw(x, H * 0.82, 4.5); }
    });
  }
  sideDetail("side", 71); sideDetail("sideA", 72); sideDetail("sideB", 73); sideDetail("sideSlide", 74, true);

  // ---- machine backs ----
  function rearDetail(name, seed) {
    base(name, "#505453", seed);
    mm(name, (W, H) => {
      edge(W, H);
      const s = H / 88;
      for (const x of [14, 116]) {
        panel(x, 10 * s, 94, H - 20 * s, "#7b7e7a");
        disc(x + 32, H / 2, 27, "#17191a");
        g.strokeStyle = "#868983"; g.lineWidth = 2.2;
        for (let r = 8; r < 27; r += 8) { g.beginPath(); g.arc(x + 32, H / 2, r, 0, 7); g.stroke(); }
        slot(x + 66, H / 2 - 12, 21, 24, "#111", 4);
      }
      for (let i = 0; i < 4; i++) slot(226 + i * 24, H * 0.62, 18, 15);
      slot(330, H * 0.62, 36, 14, "#111", 5);
      for (let i = 0; i < 5; i++) slot(226, 9 + i * 8, 210, 4, "#1d1f20", 2);
      for (let i = 0; i < 3; i++) slot(380 + i * 22, H * 0.56, 14, H * 0.34);
    });
  }
  rearDetail("rear", 81); rearDetail("rearA", 82); rearDetail("rearB", 83);

  // ---- machine top: cover seam, latch, label, dust ----
  base("top", "#484b4c", 91);
  mm("top", (W, H) => {
    rect(0, H * 0.6, W, 2.5, "rgba(0,0,0,0.55)"); rect(0, H * 0.6 - 2, W, 2, "rgba(225,226,218,0.35)");
    slot(W / 2 - 40, H * 0.66, 80, 26, "#3d4142", 6);
    for (const x of [14, W - 14]) for (const y of [20, H * 0.4, H - 24]) screw(x, y, 5);
    rect(70, H * 0.74, 150, 70, "#aaa899");
    text("NORVANE SYSTEMS", 80, H * 0.74 + 14, 11, "#3b3c38");
    for (let x = 80; x < 205; x += 3 + (hash(x, 1, 4) * 5 | 0)) rect(x, H * 0.74 + 26, 1 + hash(x, 2, 4) * 2.5, 28, "#2c2d2a");
    text("SN 40718-22", 80, H * 0.74 + 62, 9, "#3b3c38");
  });
  pass("top", (x, y, px, py) => {
    const n = fbm(x / 170, y / 170, 93), grain = vnoise(px / 1.5, py / 1.5, 94);
    let a = 0.36 + sm(0.25, 0.75, n) * 0.22 + 0.12 * (1 - sm(0, 90, y));
    a *= 1 - 0.6 * sm(0.55, 0.85, fbm(x / 110 + 9, y / 140, 95)) * sm(R.top.H * 0.45, R.top.H, y);
    return [146, 146, 139, a + (grain - 0.5) * 0.14];
  });

  // ---- rack steel ----
  const BLACK = "#222425";
  base("postF", BLACK, 101, 0.8);
  mm("postF", (W, H) => {
    rect(0, 0, 3.5, H, "rgba(200,200,194,0.2)"); rect(W - 3, 0, 3, H, "rgba(0,0,0,0.4)");
    let u = 0;
    for (let y = H - 6; y > 0; y -= 44.45, u++) {
      for (const dy of [6.35, 22.2, 38.1]) {
        const yy = y - dy - 5;
        rect(26, yy - 1.6, 11, 11, "rgba(190,192,186,0.55)");
        rect(26, yy + 1.4, 11, 11, "#000");
        rect(26, yy, 11, 11, "#0b0c0c");
      }
      rect(3, y - 0.6, 13, 1.2, "rgba(185,184,174,0.55)");
      text(String(u + 1), 11, y - 22, 9.5, "rgba(185,184,174,0.8)", "center");
    }
  });
  base("postS", BLACK, 102, 0.8);
  mm("postS", (W, H) => {
    rect(0, 0, 2.5, H, "rgba(200,200,194,0.2)"); rect(W - 2.5, 0, 2.5, H, "rgba(0,0,0,0.4)");
    for (let y = 40; y < H - 30; y += 88.9) slot(W / 2 - 6, y, 12, 34, "#0e0f0f", 6);
  });
  base("frameDark", "#1d1e1f", 103, 0.6);
  base("frameSide", BLACK, 104);
  mm("frameSide", (W, H) => {
    rect(0, 0, W, 5, "rgba(190,192,186,0.25)"); rect(0, H - 4, W, 4, "rgba(0,0,0,0.4)");
    for (const x of [30, 182, 418, 570, 740]) screw(x, H * 0.52, 7);
  });
  base("frameTop", BLACK, 105);
  pass("frameTop", (x, y, px, py) => {
    const n = fbm(x / 150, y / 80, 106), grain = vnoise(px / 1.5, py / 1.5, 107);
    let a = 0.46 + sm(0.3, 0.7, n) * 0.2;
    a *= 1 - 0.5 * sm(0.62, 0.85, fbm(x / 130 + 3, y / 90, 108));
    a *= 0.6 + 0.4 * sm(0, 9, Math.min(y, 82 - y) + (n - 0.5) * 8);
    return [146, 146, 139, a + (grain - 0.5) * 0.16];
  });
  base("baseSide", BLACK, 109);
  mm("baseSide", (W, H) => {
    rect(0, 0, W, 5, "rgba(190,192,186,0.3)");
    for (const x of [30, 182, 418, 570, 740]) screw(x, H * 0.4, 7);
  });
  base("foot", "#4a4038", 110);
  base("rail", "#35383a", 111);
  pass("rail", (x, y, px, py) => [146, 146, 139, 0.22 + sm(0.35, 0.75, fbm(x / 90, y / 20, 112)) * 0.2 + (vnoise(px / 1.5, py / 1.5, 113) - 0.5) * 0.12]);
  base("silver", "#8b8d88", 114);
  mm("silver", (W, H) => { rect(0, 0, W, H * 0.25, "rgba(235,235,228,0.25)"); rect(0, H * 0.75, W, H * 0.25, "rgba(0,0,0,0.22)"); });
  base("cableA", "#232425", 115, 0.6);
  base("cableB", "#4b5864", 116, 0.6);
  base("cableC", "#77776f", 117, 0.6);
  base("cut", "#8a6c4c", 118);
  mm("cut", () => { disc(10, 10, 5, "#55432f"); });

  // ---- rust ----
  // ragged continuous band: amount from a height profile with noisy edge and soft fringe
  function rust(name, seed, reach) {
    pass(name, (x, y, px, py) => {
      const r = R[name];
      const fromBottom = r.H - y;
      const hgt = reach(x, r) * (0.45 + 1.1 * fbm(x / 34, 0.5, seed));
      const n = (fbm(x / 9, y / 9, seed + 3) - 0.5) * 15;
      const d = hgt + n - fromBottom;
      const streak = sm(0.55, 0.85, fbm(x / 7, y / 55, seed + 9)) * sm(hgt * 1.9, hgt, fromBottom) * 0.35;
      let a = Math.max(sm(-7, 8, d) * 0.93, streak);
      a *= 0.82 + 0.18 * vnoise(px / 1.4, py / 1.4, seed + 4);
      if (a <= 0.01) return null;
      const t = fbm(x / 16, y / 11, seed + 5), pit = vnoise(px / 1.8, py / 1.8, seed + 6) > 0.74 ? 0.78 : 1;
      const k = sm(0.35, 0.65, t);
      return [(80 + 32 * k) * pit, (56 + 20 * k) * pit, (41 + 11 * k) * pit, a];
    });
  }
  const corners = (lo, hi, span) => (x, r) => lo + hi * (1 - sm(0, span, Math.min(x, r.W - x)));
  rust("baseSide", 201, (x, r) => 24 + 34 * (1 - sm(0, 120, Math.min(x, r.W - x))) + 18 * sm(0.55, 0.8, fbm(x / 110, 3, 202)));
  rust("fp0", 211, corners(15, 38, 95));
  rust("sideA", 221, corners(24, 30, 110));
  rust("rearA", 231, corners(22, 30, 90));
  pass("foot", (x, y) => [104, 70, 46, sm(0.35, 0.65, fbm(x / 8, y / 8, 240)) * 0.8]);

  // ---- tide ----
  function tide(name, wy, hgt, seed) {
    pass(name, (x, y, px, py) => {
      const r = R[name];
      const world = wy + hgt * (1 - y / r.H);
      let out = null;
      for (const [level, strength] of [[WATER, 1], [WATER_LOW, 0.4]]) {
        if (level > wy + hgt + 0.02 || level < wy - 0.01) continue;
        const lv = level + (fbm(x / 95, 1.7, seed) - 0.5) * 0.010 + (vnoise(x / 9, y / 9, seed + 1) - 0.5) * 0.004;
        const d = (world - lv) * 1000; // mm above the line
        const wid = 2 + 10 * fbm(x / 40, 4.2, seed + 2);
        const crust = Math.exp(-Math.pow((d + 1) / (d > 0 ? 1.8 : wid), 2));
        const a = crust * (sm(0.25, 0.75, fbm(x / 26, y / 12, seed + 3)) * 0.72 + 0.14) * strength;
        if (a > 0.02 && (!out || a > out[3])) out = [160, 153, 132, a];
      }
      return out;
    });
  }
  function silt(name, wy, hgt, seed) {
    pass(name, (x, y) => {
      const r = R[name];
      const world = wy + hgt * (1 - y / r.H);
      const d = (WATER + (fbm(x / 95, 1.7, seed) - 0.5) * 0.010 - world) * 1000;
      if (d < 0) return null;
      const n = fbm(x / 45, y / 30, seed + 5);
      const blot = fbm(x / 17, y / 13, seed + 6) - 0.5;
      return [70, 60, 45, (0.3 + 0.3 * n + blot * 0.25) * (0.65 + 0.35 * sm(45, 0, d)) * sm(0, 3, d)];
    });
  }
  const [m1, m2] = MACHINES;
  for (const [n, m] of [["fp0", m1], ["sideA", m1], ["rearA", m1], ["fp1", m2], ["sideB", m2], ["rearB", m2]]) {
    silt(n, m.y, m.h, 301);
    tide(n, m.y, m.h, 301);
  }
  return cv;
}

// ---------- geometry ----------
class Builder {
  constructor() { this.p = []; this.n = []; this.uv = []; }
  uvOf(name, u, v) { // u,v 0..1, v up
    const r = R[name];
    return [(r.x + u * r.w) / 1024, 1 - (r.y + (1 - v) * r.h) / 1024];
  }
  tri(a, b, c, ua, ub, uc, na, nb, nc) {
    this.p.push(...a.toArray(), ...b.toArray(), ...c.toArray());
    this.uv.push(...ua, ...ub, ...uc);
    let f;
    if (!na) f = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    this.n.push(...(na || f).toArray(), ...(nb || f).toArray(), ...(nc || f).toArray());
  }
  // corners in order; flipped so the face looks along `out`
  quad(name, pts, uvs, out) {
    let [a, b, c, d] = pts, [ua, ub, uc, ud] = uvs.map(([u, v]) => this.uvOf(name, u, v));
    const n = c.clone().sub(a).cross(d.clone().sub(b));
    if (n.dot(out) < 0) { [b, d] = [d, b]; [ub, ud] = [ud, ub]; }
    this.tri(a, b, c, ua, ub, uc);
    this.tri(a, c, d, ua, uc, ud);
  }
  mesh(name, mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    const m = new THREE.Mesh(g, mat);
    m.name = name; m.castShadow = m.receiveShadow = true;
    return m;
  }
  // tube along a path with `sides` sides; rings mitred
  tube(name, path, rad, sides, endCap, smoothBends) {
    const dirs = [];
    for (let i = 0; i < path.length - 1; i++) dirs.push(path[i + 1].clone().sub(path[i]).normalize());
    let ref = Math.abs(dirs[0].x) < 0.9 ? V(1, 0, 0) : V(0, 1, 0);
    let u = ref.clone().sub(dirs[0].clone().multiplyScalar(ref.dot(dirs[0]))).normalize();
    let prevDir = dirs[0];
    const rings = [];
    for (let i = 0; i < path.length; i++) {
      const din = dirs[Math.max(0, i - 1)], dout = dirs[Math.min(dirs.length - 1, i)];
      const t = din.clone().add(dout).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(prevDir, t);
      u.applyQuaternion(q); prevDir = t;
      const w = t.clone().cross(u).normalize();
      const stretch = Math.min(1.5, 1 / Math.max(0.5, t.dot(dout)));
      const bend = dout.clone().sub(din);
      if (bend.lengthSq() > 1e-6) bend.normalize();
      const ring = [];
      for (let k = 0; k < sides; k++) {
        const a = (k / sides) * Math.PI * 2;
        const o = u.clone().multiplyScalar(Math.cos(a)).add(w.clone().multiplyScalar(Math.sin(a)));
        const off = o.clone().multiplyScalar(rad);
        if (bend.lengthSq() > 1e-6) off.addScaledVector(bend, off.dot(bend) * (stretch - 1));
        ring.push({ p: path[i].clone().add(off), n: o });
      }
      rings.push(ring);
    }
    for (let i = 0; i < path.length - 1; i++) for (let k = 0; k < sides; k++) {
      const k1 = (k + 1) % sides;
      const a = rings[i][k], b = rings[i][k1], c = rings[i + 1][k1], d = rings[i + 1][k];
      const u0 = this.uvOf(name, k / sides, i / (path.length - 1)), u1 = this.uvOf(name, (k + 1) / sides, i / (path.length - 1));
      const u2 = this.uvOf(name, (k + 1) / sides, (i + 1) / (path.length - 1)), u3 = this.uvOf(name, k / sides, (i + 1) / (path.length - 1));
      const nrm = (v) => (smoothBends ? v.n : v.n.clone().sub(dirs[i].clone().multiplyScalar(v.n.dot(dirs[i]))).normalize());
      this.tri(a.p, b.p, c.p, u0, u1, u2, nrm(a), nrm(b), nrm(c));
      this.tri(a.p, c.p, d.p, u0, u2, u3, nrm(a), nrm(c), nrm(d));
    }
    if (endCap) {
      const r = rings[rings.length - 1];
      for (let k = 1; k < sides - 1; k++)
        this.tri(r[0].p, r[k].p, r[k + 1].p, this.uvOf(endCap, 0.5, 0.9), this.uvOf(endCap, 0.1, 0.2), this.uvOf(endCap, 0.9, 0.2));
    }
  }
}

const FULL = [[0, 0], [1, 0], [1, 1], [0, 1]];
const X = 0.300, Z = 0.400;            // half width, half depth
const PX0 = 0.240, PX1 = 0.296;        // post, across
const FZ0 = 0.322, FZ1 = 0.367;        // front post, along depth
const BZ0 = -0.386, BZ1 = -0.341;      // rear post

// rectangular frame ring
function frame(b, y0, y1, ch, sideName) {
  const xi = 0.236, zi = 0.320;
  const rect = (x, z, y) => [V(-x, y, z), V(x, y, z), V(x, y, -z), V(-x, y, -z)];
  const o0 = rect(X, Z, y0), o1 = rect(X, Z, y1 - ch), t = rect(X - ch, Z - ch, y1);
  const i0 = rect(xi, zi, y0), i1 = rect(xi, zi, y1);
  const out = [V(0, 0, 1), V(1, 0, 0), V(0, 0, -1), V(-1, 0, 0)];
  for (let s = 0; s < 4; s++) {
    const e = (s + 1) % 4;
    const len = s % 2 ? 1 : (2 * X) / (2 * Z);
    const off = s % 2 ? 0 : (s === 0 ? 0 : 1 - len);
    const k = (y1 - ch - y0) / (y1 - y0);
    b.quad(sideName, [o0[s], o0[e], o1[e], o1[s]], [[off, 0], [off + len, 0], [off + len, k], [off, k]], out[s]);
    if (ch > 0) b.quad(sideName, [o1[s], o1[e], t[e], t[s]], [[off, k], [off + len, k], [off + len, 1], [off, 1]], out[s].clone().add(V(0, 1, 0)));
    b.quad("frameTop", [t[s], t[e], i1[e], i1[s]], [[off, 0], [off + len, 0], [off + len * 0.9, 1], [off + len * 0.1, 1]], V(0, 1, 0));
    b.quad("frameDark", [i0[s], i0[e], i1[e], i1[s]], FULL, out[s].clone().negate());
    b.quad("frameDark", [o0[s], o0[e], i0[e], i0[s]], FULL, V(0, -1, 0));
  }
}

function box(b, name, x0, x1, y0, y1, z0, z1, faces) {
  const p = (x, y, z) => V(x, y, z);
  if (faces.includes("f")) b.quad(name.f || name, [p(x0, y0, z1), p(x1, y0, z1), p(x1, y1, z1), p(x0, y1, z1)], FULL, V(0, 0, 1));
  if (faces.includes("b")) b.quad(name.b || name, [p(x1, y0, z0), p(x0, y0, z0), p(x0, y1, z0), p(x1, y1, z0)], FULL, V(0, 0, -1));
  if (faces.includes("r")) b.quad(name.s || name, [p(x1, y0, z1), p(x1, y0, z0), p(x1, y1, z0), p(x1, y1, z1)], FULL, V(1, 0, 0));
  if (faces.includes("l")) b.quad(name.s || name, [p(x0, y0, z0), p(x0, y0, z1), p(x0, y1, z1), p(x0, y1, z0)], FULL, V(-1, 0, 0));
  if (faces.includes("d")) b.quad(name.d || name, [p(x0, y0, z0), p(x1, y0, z0), p(x1, y0, z1), p(x0, y0, z1)], FULL, V(0, -1, 0));
}

function machine(m, idx, mat) {
  const b = new Builder();
  const hw = 0.228, ch = 0.005, h = m.h;
  // built with origin at the middle of its bottom face, front plane at z = 0
  const P = (x, y, z) => V(x, y, z);
  const inner = [P(-hw + ch, ch, 0), P(hw - ch, ch, 0), P(hw - ch, h - ch, 0), P(-hw + ch, h - ch, 0)];
  const outer = [P(-hw, 0, -ch), P(hw, 0, -ch), P(hw, h, -ch), P(-hw, h, -ch)];
  const uv = (v) => [(v.x + hw) / (2 * hw), v.y / h];
  b.quad(m.face, inner, inner.map(uv), V(0, 0, 1));
  const dirs = [V(0, -1, 1), V(1, 0, 1), V(0, 1, 1), V(-1, 0, 1)];
  for (let s = 0; s < 4; s++) {
    const e = (s + 1) % 4, q = [outer[s], outer[e], inner[e], inner[s]];
    b.quad(m.face, q, q.map(uv), dirs[s]);
  }
  const z0 = -m.depth, z1 = -ch;
  b.quad(m.side, [P(hw, 0, z1), P(hw, 0, z0), P(hw, h, z0), P(hw, h, z1)], FULL, V(1, 0, 0));
  b.quad(m.side, [P(-hw, 0, z0), P(-hw, 0, z1), P(-hw, h, z1), P(-hw, h, z0)], FULL, V(-1, 0, 0));
  const tv = Math.min(1, m.depth / 0.56);
  b.quad("top", [P(-hw, h, z1), P(hw, h, z1), P(hw, h, z0), P(-hw, h, z0)], [[0, 0], [1, 0], [1, tv], [0, tv]], V(0, 1, 0));
  b.quad("frameDark", [P(-hw, 0, z0), P(hw, 0, z0), P(hw, 0, z1), P(-hw, 0, z1)], FULL, V(0, -1, 0));
  b.quad(m.rear, [P(hw, 0, z0), P(-hw, 0, z0), P(-hw, h, z0), P(hw, h, z0)], FULL, V(0, 0, -1));

  if (m.handles) {
    const margin = Math.min(0.016, h * 0.16), out = 0.030;
    for (const s of [-1, 1]) {
      const x = s * (hw - 0.017), ya = margin, yb = h - margin;
      let path = [V(x, ya, 0), V(x, ya, out), V(x, yb, out), V(x, yb, 0)];
      if (idx === 4 && s === 1) // the bent one: grip kicked sideways and crushed in
        path = [V(x, ya, 0), V(x + 0.003, ya + 0.002, 0.033), V(x + 0.033, h * 0.44, 0.018), V(x + 0.008, yb - 0.008, 0.040), V(x, yb, 0)];
      b.tube("silver", path, 0.0062, 3, null, false);
    }
  }
  return b.mesh(m.name, mat);
}

export default function make() {
  const tex = new THREE.CanvasTexture(paintAtlas());
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.64, metalness: 0.18 });
  mat.name = "rack_paint";
  const sheet = mat.clone(); sheet.side = THREE.DoubleSide; sheet.name = "rack_sheet";

  const group = new THREE.Group();
  group.name = "server_rack";

  // ---- the rack ----
  const b = new Builder();
  const yLo = 0.095, yHi = 1.150;
  frame(b, 0.025, yLo, 0.006, "baseSide");
  frame(b, yHi, 1.200, 0.009, "frameSide");
  for (const s of [-1, 1]) for (const [z0, z1] of [[FZ0, FZ1], [BZ0, BZ1]]) {
    const x0 = s < 0 ? -PX1 : PX0, x1 = s < 0 ? -PX0 : PX1;
    box(b, { f: "postF", b: "postF", s: "postS" }, x0, x1, yLo, yHi, z0, z1, "fblr");
  }
  // levelling feet
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * 0.262, z = sz * 0.360;
    box(b, "foot", x - 0.022, x + 0.022, 0, 0.025, z - 0.022, z + 0.022, "fblrd");
  }
  group.add(b.mesh("frame", mat));

  // ---- rails: thin angle sheets between the posts ----
  const r = new Builder();
  const slots = [...MACHINES.map((m) => m.y), ...EMPTY_SLOTS];
  slots.forEach((y, i) => {
    for (const s of [-1, 1]) {
      const xo = s * PX0, xi = s * 0.212;
      r.quad("rail", [V(xo, y, FZ0), V(xo, y, BZ1), V(xi, y, BZ1), V(xi, y, FZ0)], FULL, V(0, 1, 0));
      r.quad("rail", [V(xo, y - 0.022, FZ0), V(xo, y - 0.022, BZ1), V(xo, y, BZ1), V(xo, y, FZ0)], FULL, V(-s, 0, 0));
    }
  });
  group.add(r.mesh("rails", sheet));

  // ---- machines ----
  MACHINES.forEach((m, i) => {
    const mesh = machine(m, i, mat);
    if (m.name === "server_4_pulled") {
      // half out, caught on the end of its right-hand rail: nose down, one side dropped
      const pivot = new THREE.Group();
      pivot.name = "server_4_pivot";
      pivot.position.set(0, m.y + 0.008, FZ0);
      pivot.rotation.set(THREE.MathUtils.degToRad(7), 0, THREE.MathUtils.degToRad(-2.2));
      mesh.position.set(0, 0, m.front - FZ0);
      pivot.add(mesh);
      group.add(pivot);
    } else {
      mesh.position.set(0, m.y + 0.001, m.front);
      group.add(mesh);
    }
  });

  // ---- cut cables hanging at the back ----
  const c = new Builder();
  const zb5 = MACHINES[4].front - MACHINES[4].depth, zb6 = MACHINES[5].front - MACHINES[5].depth;
  const knot = V(0.135, 0.755, -0.345);
  // out of the back panel, sagging over into the tie, then hanging with a slack curve
  const cables = [
    ["cableA", V(0.02, 0.878, zb5), [-0.012, 0.004], V(0.085, 0.555, -0.378), V(0.030, 0.375, -0.352)],
    ["cableB", V(0.10, 0.990, zb6), [0.010, 0.006], V(0.180, 0.565, -0.398), V(0.192, 0.410, -0.416)],
    ["cableA", V(0.18, 0.868, zb5), [0.012, -0.010], V(0.142, 0.430, -0.354), V(0.182, 0.262, -0.374)],
  ];
  for (const [name, start, off, mid, end] of cables) {
    const k = knot.clone().add(V(off[0], 0, off[1]));
    const sag = V(start.x + (k.x - start.x) * 0.35, start.y - 0.022, -0.292);
    const over = V(start.x + (k.x - start.x) * 0.8, k.y + (start.y - k.y) * 0.45, -0.345);
    c.tube(name, [start, sag, over, k, mid, end], 0.0085, 3, "cut", true);
  }
  // a shorter grey one, cut close under the tie
  c.tube("cableC", [V(-0.03, 0.972, zb6), V(0.055, 0.915, -0.320), knot.clone().add(V(-0.008, 0, -0.012)), V(0.085, 0.605, -0.368)], 0.0085, 3, "cut", true);
  // the tie round the bundle
  c.tube("cableA", [knot.clone().add(V(0.001, 0.012, -0.002)), knot.clone().add(V(-0.001, -0.014, 0.001))], 0.026, 3, null, true);
  group.add(c.mesh("cables", mat));

  return group;
}
