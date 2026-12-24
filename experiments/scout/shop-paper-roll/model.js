import * as THREE from "three";

// Shop paper roll: a squat workshop roll of grey-blue wiper paper, standing on end.
// Angles run from +Z (front) towards +X, in degrees.

const H = 0.280;       // height of the roll
const R = 0.131;       // outside of the roll
const R_UNDER = 0.128; // the layer beneath the peeling sheet
const R_CORE = 0.040;  // hole of the cardboard core
const CORE_Y = 0.150;  // floor of the hole
const ROOT = 26;       // where the loose sheet leaves the roll, peeling back to the left
const SEAM = ROOT - 72; // first column of the body and of its texture

// columns round the body: closer under the peeling sheet, then even
const COLS = [SEAM, SEAM + 18, SEAM + 36, SEAM + 54, ...Array.from({ length: 10 }, (_, i) => ROOT + i * 28.8)];
const RAD = [0.1295, R_UNDER, R_UNDER, R_UNDER, R, R, 0.1315, 0.132, 0.1315, R, 0.1305, 0.131, R, R];
// how far the outer layers sag at the top edge, column by column
const SAG = [0.006, 0.0045, 0.0055, 0.007, 0.005, 0.008, 0.006, 0.0045, 0.0065, 0.008, 0.005, 0.004, 0.007, 0.0055];

// the loose sheet, row by row from the floor: its width up to the torn edge,
// how far that edge stands off the roll, and how far it droops
const ROWS = [
  { y: 0.000, w: 30, lift: 0.004, droop: 0.000 },
  { y: 0.062, w: 41, lift: 0.007, droop: 0.000 },
  { y: 0.124, w: 57, lift: 0.019, droop: 0.008 },
  { y: 0.182, w: 68, lift: 0.035, droop: 0.040 },
  { y: 0.232, w: 68, lift: 0.042, droop: 0.072 },
  { y: H, w: 58, lift: 0.044, droop: 0.094 },
];

const S = 512;
const SIDE = { x: 0, y: 0, w: 512, h: 180 };     // once round the roll
const TOP = { cx: 128, cy: 318, s: 256 / 0.29 }; // top face, planar
const FLAP = { x: 266, y: 190, w: 128, h: 176 };
const COREW = { x: 400, y: 190, w: 112, h: 80 };
const FLOOR = { x: 400, y: 280, w: 56, h: 56 };
const BASE = { cx: 330, cy: 440, s: 120 / 0.29 };

const rad = THREE.MathUtils.degToRad;
const P = (a, r, y) => new THREE.Vector3(Math.sin(rad(a)) * r, y, Math.cos(rad(a)) * r);
const UV = (x, y) => [x / S, 1 - y / S];
const sideUV = (a, y) => UV(SIDE.x + ((a - SEAM) / 360) * SIDE.w, SIDE.y + SIDE.h * (1 - y / H));
const topUV = (v) => UV(TOP.cx + v.x * TOP.s, TOP.cy + v.z * TOP.s);

// ---------------------------------------------------------------- texture
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function valueNoise(seed, cell) {
  const r = rng(seed), n = Math.ceil(S / cell) + 2;
  const g = Array.from({ length: n * n }, () => r() * 2 - 1);
  const sm = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const ix = Math.floor(x / cell), iy = Math.floor(y / cell);
    const fx = sm(x / cell - ix), fy = sm(y / cell - iy);
    const at = (i, j) => g[(j % n) * n + (i % n)];
    const a = at(ix, iy) + (at(ix + 1, iy) - at(ix, iy)) * fx;
    const b = at(ix, iy + 1) + (at(ix + 1, iy + 1) - at(ix, iy + 1)) * fx;
    return a + (b - a) * fy;
  };
}

function dab(c, x, y, r, rgb, a) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  g.addColorStop(0.55, `rgba(${rgb},${a * 0.65})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

function clip(c, box, draw) {
  c.save();
  c.beginPath();
  c.rect(box.x, box.y, box.w, box.h);
  c.clip();
  draw();
  c.restore();
}

// the torn edge's angle at a height
function tearAngle(y) {
  for (let i = 0; i < ROWS.length - 1; i++) {
    const a = ROWS[i], b = ROWS[i + 1];
    if (y <= b.y) return ROOT - a.w - (b.w - a.w) * ((y - a.y) / (b.y - a.y));
  }
  return ROOT - ROWS[ROWS.length - 1].w;
}

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const c = cv.getContext("2d", { willReadFrequently: true });
  const r = rng(27);
  const between = (a, b) => a + (b - a) * r();

  c.fillStyle = "#6d777f";
  c.fillRect(0, 0, S, S);

  const TIDE = "110,101,84", RIM = "84,77,62", OIL = "50,42,33", PALE = "158,170,177";
  const sx = (a) => ((a - SEAM) / 360) * SIDE.w;
  const sy = (y) => SIDE.h * (1 - y / H);

  // ---- round the side
  clip(c, SIDE, () => {
    // beneath the peeling sheet: the same paper, a little fresher
    c.save();
    c.filter = "blur(4px)";
    c.fillStyle = "rgba(92,124,150,0.65)";
    c.beginPath();
    c.moveTo(sx(ROOT - 4), sy(-0.02));
    for (let y = 0; y <= H + 0.001; y += 0.02) c.lineTo(sx(Math.max(SEAM, tearAngle(y) - 13 + between(-1.5, 1.5))), sy(y));
    c.lineTo(sx(ROOT - 4), sy(H + 0.02));
    c.fill();
    c.restore();
    // the lifted edge's soft shadow
    for (let y = 0; y < 0.15; y += 0.0022) {
      const x = sx(tearAngle(y));
      dab(c, x - between(1, 4), sy(y), between(4, 7), "34,46,58", 0.14 * Math.min(1, (0.15 - y) / 0.05));
    }

    // the gap behind the drooping sheet, shading the paper just above it
    const top = ROWS[ROWS.length - 1];
    for (let i = 0; i <= 120; i++) {
      const u = i / 120, x = sx(ROOT - top.w * u), y = H - 0.006 - top.droop * Math.pow(u, 2.2);
      dab(c, x + between(-2, 2), sy(y + 0.009), between(6, 10), "30,42,54", 0.09 * Math.min(1, u * 2.5));
    }

    // one perforation line, sheet to sheet
    for (let y = 3; y < 180; y += 6.5) {
      const x = sx(36) + Math.sin(y * 0.02) * 2;
      dab(c, x, y, 2.3, "44,54,64", 0.33);
      dab(c, x + 1.8, y, 2, PALE, 0.2);
    }

    // damp: a pale tide soaked down from part of the top edge
    const wobble = valueNoise(21, 23), ragged = valueNoise(22, 7);
    const x0 = sx(66), x1 = sx(192);
    const line = [];
    for (let x = x0; x <= x1; x += 3) {
      const t = (x - x0) / (x1 - x0);
      const depth = Math.pow(Math.sin(Math.PI * t), 0.55) * (0.064 + 0.026 * Math.sin(t * 8.5 + 1))
        + 0.012 * wobble(x, 40) + 0.004 * ragged(x, 9);
      line.push([x, sy(H - Math.max(0, depth))]);
    }
    c.save();
    c.filter = "blur(1.5px)";
    c.fillStyle = `rgba(${TIDE},0.62)`;
    c.beginPath();
    c.moveTo(x0, -6);
    for (const [x, y] of line) c.lineTo(x, y);
    c.lineTo(x1, -6);
    c.fill();
    c.restore();
    const rim = (pts) => {
      c.save();
      c.filter = "blur(0.8px)";
      for (let i = 1; i < pts.length; i++) {
        c.strokeStyle = `rgba(${RIM},${between(0.3, 0.7)})`;
        c.lineWidth = between(1.4, 2.4);
        c.beginPath();
        c.moveTo(...pts[i - 1]);
        c.lineTo(...pts[i]);
        c.stroke();
      }
      c.restore();
    };
    rim(line);

    // a little floor grime
    for (let i = 0; i < 420; i++) {
      dab(c, r() * 512, sy(Math.pow(r(), 2.6) * 0.024), between(3, 8), "84,80,68", 0.08);
    }

    // one greasy hand, half printed, dragged as it left
    const hc = document.createElement("canvas");
    hc.width = hc.height = 200;
    const h = hc.getContext("2d");
    h.lineCap = "round";
    const stroke = (x0, y0, x1, y1, w, a0, a1) => {
      const g = h.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, `rgba(${OIL},${a0})`);
      g.addColorStop(1, `rgba(${OIL},${a1})`);
      h.strokeStyle = g;
      h.lineWidth = w;
      h.beginPath();
      h.moveTo(x0, y0);
      h.lineTo(x1, y1);
      h.stroke();
    };
    h.filter = "blur(1.3px)";
    // heel and finger pads, hollow left faint
    for (let i = 0; i < 190; i++) {
      const t = between(-0.5, 3.6), q = between(14, 27);
      dab(h, 100 + Math.cos(t) * q * 1.05, 124 + Math.sin(t) * q * 0.85, between(5, 11), OIL, 0.23);
    }
    for (let i = 0; i < 40; i++) dab(h, between(82, 116), between(102, 128), between(7, 13), OIL, 0.07);
    stroke(86, 104, 73, 66, 13, 0.7, 0.92);   // first finger
    stroke(101, 100, 99, 53, 13.5, 0.65, 0.95);
    stroke(115, 105, 122, 86, 12, 0.7, 0.2);  // third, barely touching
    stroke(78, 128, 52, 108, 15, 0.8, 0.45);  // thumb
    // drags trailing off the fingertips and heel
    h.filter = "blur(3px)";
    stroke(74, 70, 46, 28, 10, 0.75, 0);
    stroke(99, 58, 76, 10, 11, 0.8, 0);
    stroke(121, 88, 102, 44, 8, 0.4, 0);
    stroke(112, 136, 46, 154, 20, 0.72, 0);
    stroke(104, 122, 44, 128, 10, 0.5, 0);
    // soaked unevenly into the paper
    h.filter = "none";
    h.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 360; i++) dab(h, between(30, 150), between(20, 170), between(2, 6), "0,0,0", 0.22);
    c.globalAlpha = 0.96;
    c.drawImage(hc, sx(70) - 100, sy(0.088) - 110);
    c.globalAlpha = 1;
    // the oil spreading into the paper round it, and a wipe lower down
    for (let i = 0; i < 70; i++) {
      dab(c, sx(70) + between(-30, 26), sy(0.070) + between(-22, 30), between(6, 14), OIL, 0.055);
    }
    for (let i = 0; i < 90; i++) {
      const t = i / 89;
      dab(c, sx(52) + t * 86 + between(-3, 3), sy(0.024) - Math.sin(t * 2.6) * 7 + between(-4, 4),
        between(3, 8), OIL, 0.13 * Math.sin(Math.PI * t));
    }
  });

  // ---- top face: the wound layers, core to edge
  clip(c, { x: 0, y: 182, w: 258, h: 270 }, () => {
    const ring = (rr, width, rgb, alpha, phase) => {
      const off = between(0, 7);
      c.lineWidth = width;
      for (let a = 0; a < 360; a += 6) {
        const at = (b) => {
          const q = (rr + 0.0011 * Math.sin(rad(b * 2) + phase) + 0.0007 * Math.sin(rad(b * 5) + off)
            + 0.0016 * (b / 360)) * TOP.s;
          return [TOP.cx + Math.sin(rad(b)) * q, TOP.cy + Math.cos(rad(b)) * q];
        };
        c.strokeStyle = `rgba(${rgb},${alpha * (0.72 + 0.28 * Math.sin(rad(a * 3) + off))})`;
        c.beginPath();
        c.moveTo(...at(a));
        c.lineTo(...at(a + 6.6));
        c.stroke();
      }
    };
    for (let rr = 0.049; rr < 0.131; rr += between(0.0042, 0.0064)) {
      const phase = between(0, 7);
      ring(rr, between(1.1, 2.2), "34,48,60", between(0.2, 0.6), phase);
      ring(rr + 0.0022, between(1.2, 1.8), "168,182,190", between(0.18, 0.4), phase);
    }
    for (let i = 0; i < 700; i++) {
      const a = r() * Math.PI * 2, q = between(0.049, 0.131) * TOP.s;
      dab(c, TOP.cx + Math.sin(a) * q, TOP.cy + Math.cos(a) * q, between(1.5, 3.2),
        r() < 0.6 ? "109,119,127" : "170,180,186", 0.5);
    }
    // three layers standing proud or sunk
    c.save();
    c.filter = "blur(1px)";
    for (const [rr, up] of [[0.068, 1], [0.094, -1], [0.115, 1]]) {
      const phase = between(0, 7);
      ring(rr - 0.002 * up, 3.8, "188,202,210", 0.65, phase);
      ring(rr + 0.002 * up, 4.6, "26,38,50", 0.65, phase);
    }
    c.restore();
    // the same damp, come in from the edge
    const inner = valueNoise(23, 17);
    const stain = [];
    for (let a = 66; a <= 192; a += 3) {
      const t = (a - 66) / 126;
      const q = 0.138 - Math.pow(Math.sin(Math.PI * t), 0.55) * (0.042 + 0.012 * Math.sin(t * 9)) - 0.007 * inner(a, 5);
      stain.push([TOP.cx + Math.sin(rad(a)) * q * TOP.s, TOP.cy + Math.cos(rad(a)) * q * TOP.s]);
    }
    c.save();
    c.filter = "blur(1.5px)";
    c.fillStyle = `rgba(${TIDE},0.6)`;
    c.beginPath();
    c.moveTo(...stain[0]);
    for (const p of stain) c.lineTo(...p);
    for (let a = 192; a >= 66; a -= 6) {
      c.lineTo(TOP.cx + Math.sin(rad(a)) * 0.142 * TOP.s, TOP.cy + Math.cos(rad(a)) * 0.142 * TOP.s);
    }
    c.fill();
    c.restore();
    c.save();
    c.filter = "blur(0.8px)";
    c.strokeStyle = "rgba(84,77,62,0.5)";
    c.lineWidth = 1.8;
    c.beginPath();
    c.moveTo(...stain[0]);
    for (const p of stain) c.lineTo(...p);
    c.stroke();
    c.restore();
    // cardboard core end
    c.fillStyle = "#827462";
    c.beginPath();
    c.arc(TOP.cx, TOP.cy, 0.0475 * TOP.s, 0, Math.PI * 2);
    c.fill();
    for (let i = 0; i < 150; i++) {
      const a = r() * Math.PI * 2, q = between(0.039, 0.047) * TOP.s;
      dab(c, TOP.cx + Math.sin(a) * q, TOP.cy + Math.cos(a) * q, between(1.5, 4),
        r() < 0.5 ? "62,50,38" : "152,138,118", 0.22);
    }
  });

  // ---- the loose sheet: u from the roll to the torn edge
  clip(c, FLAP, () => {
    const fy = (y) => FLAP.y + FLAP.h * (1 - y / H);
    for (let i = 0; i < 300; i++) {
      dab(c, FLAP.x + r() * FLAP.w, fy(Math.pow(r(), 2.6) * 0.024), between(3, 8), "84,80,68", 0.08);
    }
  });
  // cut the torn edge out of the sheet, with a margin so no border texel shows
  {
    const right = FLAP.x + FLAP.w;
    const wave = valueNoise(31, 13), tooth = valueNoise(32, 3);
    for (let py = FLAP.y - 9; py < FLAP.y + FLAP.h + 9; py++) {
      const down = Math.max(0, py - FLAP.y);
      const corner = Math.max(0, 64 - down);
      const inset = 5 + 2.5 * wave(3, Math.max(0, py)) + 2.5 * tooth(9, Math.max(0, py))
        + 0.6 * (64 - Math.sqrt(64 * 64 - corner * corner));
      const edge = right - inset;
      // pale, fuzzy, torn fibres
      dab(c, edge - 2.5, py, between(2.5, 4.5), PALE, between(0.2, 0.42));
      c.clearRect(edge, py, right - edge + 6, 1);
      if (r() < 0.22) {
        c.fillStyle = `rgb(${PALE})`;
        c.fillRect(edge - 1, py, between(1, 2.5), 1.4);
      }
    }
  }

  // ---- inside the core: cardboard sinking into dark
  clip(c, COREW, () => {
    const g = c.createLinearGradient(0, COREW.y, 0, COREW.y + COREW.h);
    g.addColorStop(0, "#776a59");
    g.addColorStop(0.45, "#3f362b");
    g.addColorStop(1, "#1b1713");
    c.fillStyle = g;
    c.fillRect(COREW.x, COREW.y, COREW.w, COREW.h);
    for (let i = 0; i < 90; i++) {
      const x = COREW.x + r() * COREW.w, y = COREW.y + r() * r() * COREW.h;
      dab(c, x, y, between(2, 7), r() < 0.6 ? "38,30,22" : "140,124,102", 0.18);
    }
  });
  c.fillStyle = "#171310";
  c.fillRect(FLOOR.x - 4, FLOOR.y - 4, FLOOR.w + 8, FLOOR.h + 8);

  // ---- the foot it stands on
  clip(c, { x: BASE.cx - 62, y: BASE.cy - 62, w: 124, h: 124 }, () => {
    for (let i = 0; i < 420; i++) {
      const a = r() * Math.PI * 2, q = Math.sqrt(r()) * 62;
      dab(c, BASE.cx + Math.cos(a) * q, BASE.cy + Math.sin(a) * q, between(3, 10), "74,68,56", 0.14);
    }
  });

  // ---- grain, slow unevenness, and the quilted emboss on the paper
  const img = c.getImageData(0, 0, S, S), d = img.data;
  const fine = valueNoise(3, 2), slow = valueNoise(5, 46), mid = valueNoise(6, 17);
  const q = (Math.PI * 2) / 11;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4;
      let k = 1 + 0.038 * fine(x, y) + 0.05 * slow(x, y) + 0.028 * mid(x, y);
      const paper = y < SIDE.h || (x >= FLAP.x && x < FLAP.x + FLAP.w && y >= FLAP.y && y < FLAP.y + FLAP.h);
      if (paper) {
        const u = Math.sin((x + y) * q * 0.5), v = Math.sin((x - y) * q * 0.5);
        k += 0.052 * (Math.abs(u * v) - 0.4) + 0.012 * u * v;
      }
      const w = slow(x + 210, y + 90) * 2.5;
      d[i] = d[i] * k + w;
      d[i + 1] = d[i + 1] * k;
      d[i + 2] = d[i + 2] * k - w;
    }
  }
  c.putImageData(img, 0, 0);

  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------------------------------------------------------------- geometry
export default function make() {
  const pos = [], nor = [], uv = [];
  // a vertex is { p, n, uv }
  const tri = (...v) => {
    for (const k of v) {
      pos.push(k.p.x, k.p.y, k.p.z);
      nor.push(k.n.x, k.n.y, k.n.z);
      uv.push(...k.uv);
    }
  };
  const quad = (a, b, d, e) => { tri(a, b, d); tri(a, d, e); };
  const UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0);
  const radial = (a) => P(a, 1, 0);

  const n = COLS.length;
  const col = (i) => ({ a: COLS[i % n] + (i >= n ? 360 : 0), r: RAD[i % n], top: H - SAG[i % n] });
  const wall = (c, y) => ({ p: P(c.a, c.r, y), n: radial(c.a), uv: sideUV(c.a, y) });
  const topv = (a, r, y, normal) => { const p = P(a, r, y); return { p, n: normal, uv: topUV(p) }; };

  // body, and the soft shoulder where the outer layers have sagged
  const IN = R - 0.014;
  for (let i = 0; i < n; i++) {
    const a = col(i), b = col(i + 1);
    quad(wall(a, 0), wall(b, 0), wall(b, b.top), wall(a, a.top));
    quad(topv(a.a, a.r, a.top, radial(a.a)), topv(b.a, b.r, b.top, radial(b.a)),
      topv(b.a, IN, H, UP), topv(a.a, IN, H, UP));
  }

  // flat top, from the shoulder to the core
  const coreA = Array.from({ length: 10 }, (_, i) => SEAM + i * 36);
  {
    const O = [...COLS, SEAM + 360], I = [...coreA, SEAM + 360];
    const o = (i) => topv(O[i], IN, H, UP), c = (j) => topv(I[j], R_CORE, H, UP);
    let i = 0, j = 0;
    while (i < O.length - 1 || j < I.length - 1) {
      if (j >= I.length - 1 || (i < O.length - 1 && O[i + 1] <= I[j + 1])) { tri(c(j), o(i), o(i + 1)); i++; }
      else { tri(c(j), o(i), c(j + 1)); j++; }
    }
  }

  // inside of the core, open on top
  const bore = (k, y) => {
    const a = SEAM + k * 36;
    return { p: P(a, R_CORE, y), n: radial(a).negate(),
      uv: UV(COREW.x + (k / 10) * COREW.w, COREW.y + ((H - y) / (H - CORE_Y)) * COREW.h) };
  };
  for (let k = 0; k < 10; k++) quad(bore(k + 1, CORE_Y), bore(k, CORE_Y), bore(k, H), bore(k + 1, H));
  const floor = coreA.map((a) => {
    const p = P(a, R_CORE, CORE_Y);
    return { p, n: UP, uv: UV(FLOOR.x + FLOOR.w / 2 + p.x * 500, FLOOR.y + FLOOR.h / 2 + p.z * 500) };
  });
  for (let k = 1; k < 9; k++) tri(floor[0], floor[k], floor[k + 1]);

  // the face it stands on
  const foot = COLS.map((a, i) => {
    const p = P(a, RAD[i], 0);
    return { p, n: DOWN, uv: UV(BASE.cx + p.x * BASE.s, BASE.cy - p.z * BASE.s) };
  });
  for (let k = 1; k < n - 1; k++) tri(foot[0], foot[k + 1], foot[k]);

  // ---- the peeling sheet: thin, one surface, curving away and drooping
  const NU = 4;
  const rimY = (a) => {
    for (let i = 0; i < n; i++) {
      const p = col(i), q = col(i + 1);
      if (a <= q.a) return p.top + (q.top - p.top) * ((a - p.a) / (q.a - p.a));
    }
    return H;
  };
  const grid = ROWS.map((row, j) => Array.from({ length: NU + 1 }, (_, i) => {
    const u = i / NU, a = ROOT - row.w * u;
    const y0 = j === ROWS.length - 1 ? rimY(a) : row.y;
    return {
      p: P(a, R + row.lift * Math.pow(u, 1.8), y0 - row.droop * Math.pow(u, 2.2)),
      n: new THREE.Vector3(),
      uv: UV(FLAP.x + FLAP.w * u, FLAP.y + FLAP.h * (1 - row.y / H)),
    };
  }));
  const faces = [];
  for (let j = 0; j < ROWS.length - 1; j++) {
    for (let i = 0; i < NU; i++) {
      const a = grid[j][i], b = grid[j][i + 1], d = grid[j + 1][i + 1], e = grid[j + 1][i];
      faces.push([a, d, b], [a, e, d]); // wound for a sheet running leftwards
    }
  }
  for (const [a, b, d] of faces) {
    const normal = new THREE.Vector3().subVectors(b.p, a.p).cross(new THREE.Vector3().subVectors(d.p, a.p));
    for (const v of [a, b, d]) v.n.add(normal);
  }
  grid.forEach((row) => {
    row.forEach((v) => v.n.normalize());
    row[0].n.copy(radial(ROOT)); // leaves the roll without a crease
  });
  for (const f of faces) tri(...f);

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.rotateY(rad(14)); // the peeling sheet squarely to the front

  const mat = new THREE.MeshStandardMaterial({
    map: paint(), roughness: 0.95, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.5,
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.name = "roll";
  const group = new THREE.Group();
  group.name = "shop paper roll";
  group.add(mesh);
  return group;
}
