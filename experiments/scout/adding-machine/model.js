import * as THREE from "three";

// A printing desk calculator, 210 x 95 x 300 mm, found as junk.
const S = 512;
const W = 0.21, HW = W / 2, CH = 0.0035;

// side profile [z, y], front bottom -> over the top -> back bottom
const PROFILE = [
  [0.150, 0.000], [0.150, 0.024], [0.143, 0.031], [-0.036, 0.050], [-0.066, 0.068],
  [-0.090, 0.068], [-0.094, 0.040], [-0.144, 0.040], [-0.150, 0.034], [-0.150, 0.000],
];
const ARC = [0];
for (let i = 1; i < PROFILE.length; i++)
  ARC.push(ARC[i - 1] + Math.hypot(PROFILE[i][0] - PROFILE[i - 1][0], PROFILE[i][1] - PROFILE[i - 1][1]));

// atlas: the top of the body unrolled, 1.28 px per mm
const K = 1280;
const topPx = (x) => (x + HW) * K;
const topPy = (arc) => 508 - arc * K;

// keyboard frame
const C = PROFILE[2], D = PROFILE[3];
const slopeLen = Math.hypot(D[0] - C[0], D[1] - C[1]);
const along = [0, (D[1] - C[1]) / slopeLen, (D[0] - C[0]) / slopeLen];
const up = [0, -along[2], along[1]];

const COLS = [-0.024, 0.008, 0.040, 0.076];
const ROWS = [0.022, 0.051, 0.080, 0.109, 0.141]; // distance up the slope, front first
const G = "grey", B = "brown";
const KEYS = [
  { c: 0, r: 4, t: "C", k: B }, { c: 1, r: 4, t: "%", k: G }, { c: 2, r: 4, t: "#", k: G }, { c: 3, r: 4, t: "÷", k: B },
  { c: 0, r: 3, t: "7", k: G }, { c: 1, r: 3, t: "8", k: G }, { c: 2, r: 3, t: "9", k: G }, { c: 3, r: 3, t: "×", k: B, gone: true },
  { c: 0, r: 2, t: "4", k: G }, { c: 1, r: 2, t: "5", k: G, gone: true }, { c: 2, r: 2, t: "6", k: G }, { c: 3, r: 2, t: "−", k: B },
  { c: 0, r: 1, t: "1", k: G }, { c: 1, r: 1, t: "2", k: G }, { c: 2, r: 1, t: "3", k: G }, { c: 3, r: 0, t: "+", k: B, tall: true },
  { c: 0, r: 0, t: "0", k: G }, { c: 1, r: 0, t: "00", k: G }, { c: 2, r: 0, t: "•", k: G },
];
const keyS = (k) => (k.tall ? (ROWS[0] + ROWS[1]) / 2 : ROWS[k.r]);
const KA = 0.0118, KB = 0.0095, KH = 0.0085;
const keyHalfS = (k) => (k.tall ? KA + (ROWS[1] - ROWS[0]) / 2 : KA);

function random(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  const R = random(41);
  const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const dab = (x, y, r, rgb, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${rgb},${a})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const clip = (x, y, w, h, fn) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); fn(); g.restore(); };
  // moulded line: dark groove with a light lip under it
  const seam = (x, y, w, h = 1.4) => {
    rect(x, y - 1, w, 1, "rgba(235,228,205,0.35)");
    rect(x, y, w, h, "rgba(55,48,36,0.55)");
    rect(x, y + h, w, 1, "rgba(235,228,205,0.4)");
  };
  const text = (s, x, y, size, color, weight = "bold", align = "center") => {
    g.fillStyle = color;
    g.font = `${weight} ${size}px Arial, Helvetica, sans-serif`;
    g.textAlign = align; g.textBaseline = "middle";
    g.fillText(s, x, y);
  };

  rect(0, 0, S, S, "#a19c8c");

  // ---- top of the body ----
  const seg = (i) => [topPy(ARC[i + 1]), topPy(ARC[i])]; // [upper px, lower px]
  rect(0, 0, 270, 512, "#a39e8e");
  // slow yellowing, strongest on top and toward the back left (the window side)
  clip(0, topPy(ARC[8]), 270, topPy(ARC[1]) - topPy(ARC[8]), () => {
    rect(0, 0, 270, 512, "rgba(172,156,116,0.26)");
    for (let i = 0; i < 70; i++) dab(R() * R() * 270, 40 + R() * R() * 420, 30 + R() * 55, "148,126,80", 0.065);
    for (let i = 0; i < 25; i++) dab(200 + R() * 70, 200 + R() * 300, 30 + R() * 40, "150,150,138", 0.07);
  });

  // keyboard: s metres up the slope from C
  const keyPy = (s) => topPy(ARC[2] + s);
  // shallow panel round the key block
  const px0 = topPx(-0.043), px1 = topPx(0.094), py0 = keyPy(0.160), py1 = keyPy(0.004);
  rect(px0, py0, px1 - px0, py1 - py0, "rgba(90,78,52,0.10)");
  rect(px0, py0, px1 - px0, 1.5, "rgba(55,48,36,0.45)");
  rect(px0, py0, 1.5, py1 - py0, "rgba(55,48,36,0.3)");
  rect(px0, py1, px1 - px0, 1.5, "rgba(235,228,205,0.5)");
  rect(px1, py0, 1.5, py1 - py0, "rgba(235,228,205,0.35)");
  // grime round the keys: many faint dabs hugging each key's edge
  for (const k of KEYS) {
    const cx = topPx(COLS[k.c]), cy = keyPy(keyS(k));
    const hx = KA * K, hy = keyHalfS(k) * K;
    for (let i = 0; i < 90; i++) {
      const e = (R() * 4) | 0, t = R() * 2 - 1, o = R() * 3.5;
      const x = e < 2 ? cx + t * hx : cx + (e === 2 ? -1 : 1) * (hx + o);
      const y = e < 2 ? cy + (e === 0 ? -1 : 1) * (hy + o) : cy + t * hy;
      dab(x, y, 2 + R() * 4.5, "68,52,30", e === 1 ? 0.3 : 0.2);
    }
  }
  for (let i = 0; i < 260; i++) dab(px0 + R() * (px1 - px0), py0 + R() * (py1 - py0), 3 + R() * 7, "76,60,36", 0.085);
  // sockets of the two lost keys
  for (const k of KEYS.filter((k) => k.gone)) {
    const cx = topPx(COLS[k.c]), cy = keyPy(keyS(k)), h = 13.5;
    rect(cx - h, cy - h, h * 2, h * 2, "#4a4336");
    rect(cx - h, cy - h, h * 2, 4, "#27231b");
    rect(cx - h, cy - h, 3, h * 2, "#302b21");
    rect(cx - h, cy + h, h * 2, 1.5, "#d3c9ab");
    for (let i = 0; i < 40; i++) dab(cx + (R() - 0.5) * 22, cy + (R() - 0.3) * 18, 3 + R() * 4, "125,110,80", 0.18);
    // the bare plunger: a round stem with its bore
    const disc = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    disc(cx + 1.5, cy + 3, 7, "#1f1b14");
    disc(cx, cy, 6.5, "#c4bca3");
    disc(cx, cy + 1, 5.5, "#958d76");
    disc(cx, cy + 0.5, 2.4, "#2b261c");
  }

  // two slide switches and labels in the plain left strip
  const slide = (s, label, marks, at) => {
    const x = topPx(-0.092), w = 0.038 * K, y = keyPy(s);
    text(label, x + w / 2, y - 15, 8.5, "#3f3a2e");
    rect(x, y - 4, w, 8, "#34302a");
    rect(x, y + 4, w, 1.2, "#ddd4b8");
    const n = marks.length;
    marks.forEach((m, i) => text(m, x + 5 + (i * (w - 10)) / (n - 1), y + 12, 7.5, "#3f3a2e"));
    const nx = x + 5 + (at * (w - 10)) / (n - 1);
    rect(nx - 4, y - 6, 8, 11, "#77736a");
    rect(nx - 4, y - 6, 8, 2, "#aba594");
    for (let i = 0; i < 16; i++) dab(x + R() * w, y + (R() - 0.5) * 10, 3 + R() * 4, "72,56,32", 0.13);
  };
  slide(0.125, "DECIMAL", ["0", "2", "3", "F"], 1);
  slide(0.088, "PRINT", ["OFF", "ON"], 1);
  text("VARNIC", topPx(-0.073), keyPy(0.024), 13, "#45402f");
  text("212 P", topPx(-0.073), keyPy(0.012), 8, "#5a5443", "normal");
  seam(2, topPy(ARC[2]) + 1, 266);
  seam(2, topPy(ARC[3]), 266, 2);

  // ---- display face ----
  {
    const [a, b] = seg(3);
    const x = topPx(-0.040), w = 0.124 * K, y = a + 8, h = b - a - 15;
    rect(x - 5, y - 5, w + 10, h + 10, "#4b473d");
    rect(x - 5, y - 5, w + 10, 2, "#29261f");
    rect(x - 5, y + h + 4, w + 10, 1.5, "#d6cdaf");
    rect(x, y, w, h, "#28312c");
    clip(x, y, w, h, () => {
      const gr = g.createLinearGradient(0, y, 0, y + h);
      gr.addColorStop(0, "rgba(155,155,135,0.04)");
      gr.addColorStop(0.6, "rgba(155,155,135,0.10)");
      gr.addColorStop(1, "rgba(165,160,138,0.48)");
      rect(x, y, w, h, gr);
      for (let i = 0; i < 70; i++) dab(x + R() * w, y + h - R() * R() * 12, 2 + R() * 6, "170,164,142", 0.11);
      // cracks from the knocked upper right corner, thinning to nothing
      const crack = (pts, width) => {
        const n = pts.length - 1;
        g.lineCap = "round";
        for (let i = 0; i < n; i++) {
          const f = 1 - i / n;
          g.strokeStyle = `rgba(180,191,176,${0.3 + 0.6 * f})`;
          g.lineWidth = 0.35 + width * f;
          g.beginPath();
          g.moveTo(x + w - pts[i][0], y + pts[i][1]);
          g.lineTo(x + w - pts[i + 1][0], y + pts[i + 1][1]);
          g.stroke();
        }
      };
      crack([[0, 0], [11, 6], [19, 8], [32, 15], [40, 16], [52, 22], [66, 24], [78, 29]], 1.9);
      crack([[0, 0], [7, 9], [9, 16], [15, 23], [17, 31]], 1.5);
      crack([[19, 8], [31, 6], [45, 7], [57, 4]], 1.0);
      dab(x + w - 2, y + 2, 7, "190,196,180", 0.45);
    });
    text("MEMORY • TOTAL", topPx(-0.072), (a + b) / 2, 6.5, "#4c4636", "bold");
  }

  // ---- printer cover: tear bar and paper slot ----
  {
    const [a, b] = seg(4);
    const x = topPx(-0.053), w = 0.066 * K;
    const slot = b - 0.011 * K; // z = -0.077
    rect(x - 3, slot - 3, w + 6, 8, "#2a261f");
    rect(x - 3, slot + 5, w + 6, 4, "#77756c");
    for (let i = 0; i < w + 4; i += 4) rect(x - 2 + i, slot + 4, 2, 2, "#8d8a7f");
    rect(x - 3, slot + 9, w + 6, 1, "#4a463a");
    seam(topPx(-0.066), a + 6, 0.092 * K);
    for (let i = 0; i < 5; i++) seam(topPx(0.050), a + 9 + i * 4.5, 40);
  }

  // ---- paper well ----
  {
    const [a, b] = seg(6);
    clip(0, a, 270, b - a, () => {
      rect(0, a, 270, b - a, "rgba(80,72,54,0.16)");
      for (let i = 0; i < 130; i++) dab(R() * 270, b - R() * R() * 26, 3 + R() * 9, "68,54,32", 0.11);
      for (let i = 0; i < 40; i++) dab(R() * 270, a + R() * (b - a), 8 + R() * 14, "165,162,150", 0.09);
    });
    const [c, d] = seg(5);
    for (let i = 0; i < 110; i++) dab(R() * 270, d - R() * R() * 16, 3 + R() * 7, "68,54,32", 0.12);
  }

  // ---- front and back walls ----
  {
    const [a, b] = seg(0);
    seam(2, b - 0.010 * K, 266);
    for (let i = 0; i < 90; i++) dab(R() * 270, b - R() * R() * 9, 2 + R() * 5, "68,56,36", 0.13);
    const [c, d] = seg(8);
    seam(2, d - 0.010 * K, 266);
    rect(topPx(0.040), c + 12, 22, 14, "#3a352a");
    rect(topPx(0.040), c + 26, 22, 1.5, "#d6cdaf");
    for (let i = 0; i < 6; i++) rect(topPx(-0.070) + i * 9, c + 9, 4, 20, "#4a4537");
    for (let i = 0; i < 90; i++) dab(R() * 270, d - R() * R() * 14, 2 + R() * 6, "68,56,36", 0.13);
  }
  // rubbed grime in the two front corners
  for (let i = 0; i < 70; i++) {
    const s = R() < 0.5;
    dab(s ? R() * R() * 26 : 270 - R() * R() * 26, topPy(ARC[1]) + (R() - 0.6) * 30, 3 + R() * 6, "74,60,38", 0.09);
  }

  // ---- sides: greyer than the top ----
  for (let n = 0; n < 2; n++) {
    const y0 = n * 62;
    clip(272, y0, 240, 60, () => {
      rect(272, y0, 240, 60, "#9b978a");
      for (let i = 0; i < 22; i++) dab(272 + R() * 240, y0 + R() * 25, 18 + R() * 26, "156,138,98", 0.09);
      const base = y0 + 58; // ground
      seam(272, base - 9, 240, 1.2);
      // vents near the back: left of the picture on +X, right on -X
      for (let i = 0; i < 6; i++) {
        const vx = n === 0 ? 432 + i * 8 : 312 + i * 8;
        rect(vx, base - 33, 3, 18, "#433f33");
        rect(vx + 3, base - 33, 1, 18, "#cdc5aa");
      }
      for (let i = 0; i < 130; i++) dab(272 + R() * 240, base - R() * R() * 14, 2 + R() * 5, "70,58,38", 0.11);
    });
  }

  // ---- key tops ----
  KEYS.forEach((k, i) => {
    const x = 272 + (i % 6) * 40, y = 124 + ((i / 6) | 0) * 40;
    const base = k.k === G ? "#807d73" : "#94694a";
    clip(x, y, 40, 40, () => {
      rect(x, y, 40, 40, base);
      for (let j = 0; j < 12; j++) dab(x + R() * 40, y + R() * 40, 8 + R() * 10, R() < 0.5 ? "170,160,128" : "60,48,30", 0.1);
      for (let j = 0; j < 34; j++) {
        const e = (R() * 4) | 0, t = R() * 40;
        dab(x + (e < 2 ? t : e === 2 ? 1 : 39), y + (e < 2 ? (e ? 39 : 1) : t), 2 + R() * 5, "58,44,24", 0.17);
      }
      // worn smooth in the middle
      dab(x + 20, y + 22, 13, "200,192,170", 0.1);
      rect(x, y, 40, 2, "rgba(230,222,198,0.35)");
      const ink = k.k === G ? "#24221d" : "#e0d5bc";
      g.save();
      g.translate(x + 20, y + 21);
      if (k.tall) g.scale(1, (2 * KB) / (2 * (keyHalfS(k) - (KA - KB)))); // keep the sign square on the long key
      text(k.t, 0, 0, k.t.length > 1 ? 21 : /[0-9C%#]/.test(k.t) ? 26 : 32, ink);
      g.restore();
    });
  });

  // ---- swatches: key sides, arms, broken plastic ----
  const swatch = (x, top, bottom) => {
    const gr = g.createLinearGradient(0, 286, 0, 302);
    gr.addColorStop(0, top); gr.addColorStop(1, bottom);
    rect(x, 286, 40, 16, gr);
  };
  swatch(272, "#88857a", "#4f493a");
  swatch(314, "#99704f", "#543c27");
  swatch(356, "#b0a78e", "#857c64");
  swatch(398, "#d2cab2", "#c2baa2");

  // ---- the roll: paper browned at both ends ----
  clip(272, 304, 80, 200, () => {
    rect(272, 304, 80, 200, "#bbb39b");
    for (let i = 0; i < 30; i++) dab(272 + R() * 80, 304 + R() * 200, 14 + R() * 24, "168,144,98", 0.08);
    for (let i = 0; i < 460; i++) {
      const left = i & 1, d = R() * R() * R() * 20;
      dab(left ? 272 + d : 352 - d, 304 + R() * 200, 1.5 + R() * 4.5, "122,88,46", 0.17);
    }
    // the loose turn of the paper
    rect(272, 345, 80, 1.3, "rgba(90,74,48,0.35)");
    rect(272, 346.3, 80, 1.3, "rgba(240,232,208,0.45)");
  });
  // roll end: wound layers and the core
  clip(356, 304, 64, 64, () => {
    rect(356, 304, 64, 64, "#bdac85");
    for (let r = 13; r < 31; r += 2.6 + R() * 1.2) {
      g.strokeStyle = `rgba(105,78,42,${0.16 + R() * 0.2})`;
      g.lineWidth = 0.9;
      g.beginPath(); g.arc(388, 336, r, 0, 7); g.stroke();
    }
    for (let i = 0; i < 200; i++) {
      const a = R() * 7, r = 32 - R() * R() * 14;
      dab(388 + Math.cos(a) * r, 336 + Math.sin(a) * r, 2 + R() * 4, "118,82,40", 0.16);
    }
    g.fillStyle = "#806c4c"; g.beginPath(); g.arc(388, 336, 10.5, 0, 7); g.fill();
    g.fillStyle = "#2e271b"; g.beginPath(); g.arc(388, 337, 7.5, 0, 7); g.fill();
  });

  // ---- printed tape: the slot is at the bottom ----
  clip(424, 304, 80, 100, () => {
    rect(424, 304, 80, 100, "#bfb8a1");
    for (let i = 0; i < 260; i++) {
      const d = R() * R() * R() * 14, e = i % 5;
      dab(e === 4 ? 424 + R() * 80 : e & 1 ? 424 + d : 504 - d,
        e === 4 ? 304 + d * 0.7 : 304 + R() * 100, 1.5 + R() * 4, "118,84,42", 0.2);
    }
    const lines = ["12.50 +", "4.75 +", "18.00 +", "2.20 −", "33.05 *", "6.40 +"];
    lines.forEach((s, i) => text(s, 494, 313 + i * 15.5, 11.5, i === 3 ? "rgba(118,62,48,0.85)" : "rgba(58,52,58,0.85)", "bold", "right"));
  });

  // ---- underside ----
  rect(356, 410, 148, 98, "#9d9887");
  for (const [x, y] of [[366, 420], [482, 420], [366, 488], [482, 488]]) {
    rect(x, y, 12, 10, "#3a372f"); rect(x, y + 10, 12, 1.5, "#cdc5aa");
  }
  rect(398, 442, 64, 30, "#b7af98");
  text("MODEL 212 P", 430, 452, 8, "#3f3a2e");
  text("No. 048817", 430, 463, 7, "#3f3a2e", "normal");

  // fine grain over everything
  const img = g.getImageData(0, 0, S, S), p = img.data;
  const noise = random(7);
  const coarse = new Float32Array(257 * 257).map(() => noise() - 0.5);
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4;
      const v = coarse[(y >> 1) * 257 + (x >> 1)] * 9 + (noise() - 0.5) * 6;
      p[i] += v; p[i + 1] += v; p[i + 2] += v;
    }
  g.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---- geometry ----
function builder() {
  const pos = [], nor = [], uv = [];
  // vertices counter-clockwise from outside; uvs in canvas pixels
  function tri(p, t, n) {
    let fn = n;
    if (!fn) {
      const a = new THREE.Vector3(...p[0]);
      const e1 = new THREE.Vector3(...p[1]).sub(a), e2 = new THREE.Vector3(...p[2]).sub(a);
      const c = e1.cross(e2).normalize();
      fn = [c, c, c].map((v) => v.toArray());
    }
    for (let i = 0; i < 3; i++) {
      pos.push(...p[i]);
      nor.push(...fn[i]);
      uv.push(t[i][0] / S, 1 - t[i][1] / S);
    }
  }
  function quad(p, t, n) {
    tri([p[0], p[1], p[2]], [t[0], t[1], t[2]], n && [n[0], n[1], n[2]]);
    tri([p[0], p[2], p[3]], [t[0], t[2], t[3]], n && [n[0], n[2], n[3]]);
  }
  function mesh(name, material) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    const m = new THREE.Mesh(geo, material);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    return m;
  }
  return { tri, quad, mesh };
}

function body(material) {
  const b = builder();
  const N = PROFILE.length;
  // the side outline, pulled in by the chamfer (not at the two ground corners)
  const inward = (i) => {
    const p = PROFILE[i];
    if (i === 0 || i === N - 1) return p;
    const nrm = (a, c) => { // inward normal of the edge a->c in [z, y]
      const dz = c[0] - a[0], dy = c[1] - a[1], l = Math.hypot(dz, dy);
      return [-dy / l, dz / l];
    };
    const n1 = nrm(PROFILE[i - 1], p), n2 = nrm(p, PROFILE[i + 1]);
    const d = 1 + n1[0] * n2[0] + n1[1] * n2[1];
    return [p[0] + (CH * (n1[0] + n2[0])) / d, p[1] + (CH * (n1[1] + n2[1])) / d];
  };
  const Q = PROFILE.map((_, i) => inward(i));
  const P3 = (x, p) => [x, p[1], p[0]];
  const xt = HW - CH;

  // full width at the two ground corners, so the underside closes without slivers
  const wx = (i) => (i === 0 || i === N - 1 ? HW : xt);
  for (let i = 0; i < N - 1; i++) {
    const p = PROFILE[i], q = PROFILE[i + 1], a = topPy(ARC[i]), c = topPy(ARC[i + 1]);
    const u = wx(i), w = wx(i + 1);
    b.quad([P3(-u, p), P3(u, p), P3(w, q), P3(-w, q)],
      [[topPx(-u), a], [topPx(u), a], [topPx(w), c], [topPx(-w), c]]);
    for (const s of [1, -1]) {
      const v = [P3(s * u, p), P3(s * HW, Q[i]), P3(s * HW, Q[i + 1]), P3(s * w, q)];
      const t = [[topPx(s * u), a], [topPx(s * HW), a], [topPx(s * HW), c], [topPx(s * w), c]];
      // one corner drops out where the edge is already at full width
      let ids = [0, 1, 2, 3].filter((k) => !(k === 0 && u === HW) && !(k === 3 && w === HW));
      if (s < 0) ids = ids.reverse();
      if (ids.length === 4) b.quad(ids.map((k) => v[k]), ids.map((k) => t[k]));
      else b.tri(ids.map((k) => v[k]), ids.map((k) => t[k]));
    }
  }
  // underside
  b.quad([[-HW, 0, -0.15], [HW, 0, -0.15], [HW, 0, 0.15], [-HW, 0, 0.15]],
    [[356, 508], [504, 508], [504, 410], [356, 410]]);
  // side walls
  const flat = Q.map((p) => new THREE.Vector2(-p[0], p[1]));
  for (const f of THREE.ShapeUtils.triangulateShape(flat, [])) {
    let [i, j, k] = f;
    const area = (flat[j].x - flat[i].x) * (flat[k].y - flat[i].y) - (flat[k].x - flat[i].x) * (flat[j].y - flat[i].y);
    if (area < 0) [j, k] = [k, j];
    const uvR = (m) => [272 + (0.15 - Q[m][0]) * 800, 58 - Q[m][1] * 800];
    const uvL = (m) => [272 + (0.15 + Q[m][0]) * 800, 120 - Q[m][1] * 800];
    b.tri([P3(HW, Q[i]), P3(HW, Q[j]), P3(HW, Q[k])], [uvR(i), uvR(j), uvR(k)]);
    b.tri([P3(-HW, Q[i]), P3(-HW, Q[k]), P3(-HW, Q[j])], [uvL(i), uvL(k), uvL(j)]);
  }
  return b.mesh("body", material);
}

function keys(material) {
  const b = builder();
  const at = (x, s, h) => [x, C[1] + along[1] * s + up[1] * h, C[0] + along[2] * s + up[2] * h];
  KEYS.forEach((k, i) => {
    if (k.gone) return;
    const x = COLS[k.c], s = keyS(k), hs = keyHalfS(k), ts = hs - (KA - KB);
    const lo = [at(x - KA, s - hs, 0), at(x + KA, s - hs, 0), at(x + KA, s + hs, 0), at(x - KA, s + hs, 0)];
    const hi = [at(x - KB, s - ts, KH), at(x + KB, s - ts, KH), at(x + KB, s + ts, KH), at(x - KB, s + ts, KH)];
    const cx = 272 + (i % 6) * 40, cy = 124 + ((i / 6) | 0) * 40;
    b.quad(hi, [[cx + 2, cy + 38], [cx + 38, cy + 38], [cx + 38, cy + 2], [cx + 2, cy + 2]]);
    const sx = k.k === G ? 276 : 318;
    for (let e = 0; e < 4; e++) {
      const f = (e + 1) % 4;
      b.quad([lo[e], lo[f], hi[f], hi[e]], [[sx, 301], [sx + 30, 301], [sx + 30, 287], [sx, 287]]);
    }
  });
  return b.mesh("keys", material);
}

// the roll, tilted: its right arm is gone, so that end rests on the shelf
const RR = 0.021, RL = 0.058, SIDES = 14, TILT = THREE.MathUtils.degToRad(12);
const ROLL_X = -0.020, ROLL_Z = -0.1235, SHELF = 0.040;
const turn = (x, y, z) => [x * Math.cos(TILT) + y * Math.sin(TILT), -x * Math.sin(TILT) + y * Math.cos(TILT), z];
const ROLL_Y = SHELF + (RL / 2) * Math.sin(TILT) + RR * Math.cos(TILT);
const onRoll = (x, y, z) => { const p = turn(x, y, z); return [p[0] + ROLL_X, p[1] + ROLL_Y, p[2] + ROLL_Z]; };

function roll(material) {
  const b = builder();
  const ang = (k) => (k / SIDES) * Math.PI * 2; // from the bottom, toward the front
  const pt = (x, k) => onRoll(x, -Math.cos(ang(k)) * RR, Math.sin(ang(k)) * RR);
  const nm = (k) => turn(0, -Math.cos(ang(k)), Math.sin(ang(k)));
  const h = RL / 2;
  for (let k = 0; k < SIDES; k++) {
    const v0 = 504 - (k / SIDES) * 200, v1 = 504 - ((k + 1) / SIDES) * 200;
    b.quad([pt(-h, k), pt(h, k), pt(h, k + 1), pt(-h, k + 1)],
      [[273, v0], [351, v0], [351, v1], [273, v1]],
      [nm(k), nm(k), nm(k + 1), nm(k + 1)]);
  }
  const cap = (s, k) => [388 + s * -Math.sin(ang(k)) * 31, 336 + Math.cos(ang(k)) * 31];
  for (let k = 1; k < SIDES - 1; k++) {
    b.tri([pt(h, 0), pt(h, k + 1), pt(h, k)], [cap(1, 0), cap(1, k + 1), cap(1, k)]);
    b.tri([pt(-h, 0), pt(-h, k), pt(-h, k + 1)], [cap(-1, 0), cap(-1, k), cap(-1, k + 1)]);
  }
  return b.mesh("paper_roll", material);
}

function arms(material) {
  const b = builder();
  const swatch = (x) => [[x + 4, 301], [x + 30, 301], [x + 30, 288], [x + 4, 288]];
  // a tapered post standing on the shelf; tops may be jagged
  function post(cx, cz, w0, d0, w1, d1, tops, topSwatch) {
    const lo = [[cx - w0, SHELF, cz + d0], [cx + w0, SHELF, cz + d0], [cx + w0, SHELF, cz - d0], [cx - w0, SHELF, cz - d0]];
    const hi = [[cx - w1, tops[0], cz + d1], [cx + w1, tops[1], cz + d1], [cx + w1, tops[2], cz - d1], [cx - w1, tops[3], cz - d1]];
    for (let e = 0; e < 4; e++) {
      const f = (e + 1) % 4;
      b.quad([lo[e], lo[f], hi[f], hi[e]], swatch(356));
    }
    b.quad(hi, swatch(topSwatch));
  }
  const left = onRoll(-RL / 2, 0, 0), right = onRoll(RL / 2, 0, 0);
  const ax = left[0] - 0.0075, top = left[1] + 0.0135;
  post(ax, ROLL_Z, 0.0036, 0.010, 0.0032, 0.006, [top, top, top, top], 356);
  post(right[0] + 0.0085, ROLL_Z, 0.0032, 0.0085, 0.0030, 0.0075, [0.064, 0.056, 0.048, 0.059], 398);
  // spindle pin from the good arm into the core
  const r = 0.0028, x0 = ax, x1 = left[0] + 0.0015;
  const y0 = left[1] + (left[0] - x0) * Math.tan(TILT), y1 = left[1] - (x1 - left[0]) * Math.tan(TILT);
  const ring = (x, y) => [[x, y + r, ROLL_Z], [x, y, ROLL_Z + r], [x, y - r, ROLL_Z], [x, y, ROLL_Z - r]];
  const a = ring(x0, y0), c = ring(x1, y1);
  for (let e = 0; e < 4; e++) {
    const f = (e + 1) % 4;
    b.quad([a[e], c[e], c[f], a[f]], swatch(272));
  }
  return b.mesh("roll_arms", material);
}

function tape(material) {
  const b = builder();
  const path = [[-0.077, 0.068], [-0.078, 0.081], [-0.083, 0.090], [-0.0915, 0.0950], [-0.101, 0.0950], [-0.109, 0.0900]];
  const len = [0];
  for (let i = 1; i < path.length; i++)
    len.push(len[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  const L = len[len.length - 1];
  const norms = path.map((_, i) => {
    const a = path[Math.max(0, i - 1)], c = path[Math.min(path.length - 1, i + 1)];
    const dz = c[0] - a[0], dy = c[1] - a[1], l = Math.hypot(dz, dy);
    return [0, -dz / l, dy / l];
  });
  const cx = ROLL_X - 0.001, h = 0.027;
  // the free end leans a little, as curled paper does
  const skew = (i) => (len[i] / L) ** 2 * 0.004;
  for (let i = 0; i < path.length - 1; i++) {
    const v0 = 404 - (len[i] / L) * 100, v1 = 404 - (len[i + 1] / L) * 100;
    const P = (x, j) => [x + skew(j), path[j][1] - (x > cx ? skew(j) * 0.7 : 0), path[j][0]];
    b.quad([P(cx - h, i), P(cx + h, i), P(cx + h, i + 1), P(cx - h, i + 1)],
      [[425, v0], [503, v0], [503, v1], [425, v1]],
      [norms[i], norms[i], norms[i + 1], norms[i + 1]]);
  }
  // the feed running from the roll into the printer
  const k = 3, a = (k / SIDES) * Math.PI * 2;
  const rl = onRoll(-RL / 2 + 0.0015, -Math.cos(a) * RR, Math.sin(a) * RR);
  const rr = onRoll(RL / 2 - 0.0015, -Math.cos(a) * RR, Math.sin(a) * RR);
  const wall = (x, y) => [x, y, -0.090 - 0.004 * ((0.068 - y) / 0.028)];
  b.quad([rl, wall(rl[0], 0.060), wall(rr[0], 0.050), rr],
    [[427, 306], [427, 311], [501, 311], [501, 306]]);
  return b.mesh("paper_tape", material);
}

export default function make() {
  const map = paint();
  const plastic = new THREE.MeshStandardMaterial({ map, roughness: 0.68, metalness: 0 });
  const paper = new THREE.MeshStandardMaterial({ map, roughness: 0.92, metalness: 0, side: THREE.DoubleSide });
  const group = new THREE.Group();
  group.name = "adding_machine";
  group.add(body(plastic), keys(plastic), arms(plastic), roll(plastic), tape(paper));
  return group;
}
