import * as THREE from "three";

// A 1970s bench oscilloscope after years in a shut, dusty classroom.
// Metres, Y up, front +Z, origin on the ground under the middle.

const MM = 0.001;
const ATLAS = 1024;

// ---- sizes in mm ----------------------------------------------------------
const CASE = { w: 316, h: 150, r: 8, y0: 12, zBack: -214, zFront: 196 };
const CY = CASE.y0 + CASE.h / 2; // height of the middle of the case and face
const FRAME = { w: 321, h: 154, r: 10, iw: 302, ih: 134, ir: 4, z0: 193, z1: 208 };
const PZ = 202; // front panel plane
const SCREEN = { x: -80, y: 8, w: 116, h: 92, c: 6, gw: 100, gh: 80, gc: 4, z: 210 };
const COL = [18, 68, 118]; // knob columns
const ROW = { top: 40, mid: 2, low: -43 };

// ---- atlas regions (pixels) -----------------------------------------------
const R = {
  front: { x: 0, y: 0, s: 3, w: 302, h: 134 },
  top: { x: 0, y: 406, s: 1.1, w: 316, h: 410 },
  right: { x: 354, y: 406, s: 1.1, w: 410, h: 150 },
  left: { x: 354, y: 575, s: 1.1, w: 410, h: 150 },
  back: { x: 354, y: 744, s: 1.1, w: 316, h: 150 },
  frame: { x: 0, y: 861, s: 1.05, w: 321, h: 154 },
  glass: { x: 708, y: 744, s: 3, w: 100, h: 80 },
  knobSide: { x: 812, y: 406, s: 1, w: 128, h: 48 },
  cap: { x: 944, y: 406, s: 1, w: 72, h: 72 },
  skirt: { x: 944, y: 482, s: 1, w: 72, h: 72 },
  metal: { x: 812, y: 458, s: 1, w: 128, h: 40 },
  rubber: { x: 812, y: 502, s: 1, w: 64, h: 32 },
  hub: { x: 880, y: 502, s: 1, w: 56, h: 56 },
  handle: { x: 812, y: 620, s: 1, w: 208, h: 48 },
  plain: { x: 812, y: 672, s: 1, w: 96, h: 64 },
  socket: { x: 912, y: 672, s: 1, w: 40, h: 40 },
};

// ---- small maths ------------------------------------------------------------
function hash(x, y) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y) => noise(x, y) * 0.65 + noise(x * 2.3 + 17, y * 2.3 + 5) * 0.35;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const near = (x, y, cx, cy, r0, r1) => 1 - smooth(r0, r1, Math.hypot(x - cx, y - cy));

// ---- colours ----------------------------------------------------------------
const PAINT = [111, 110, 104];
const YELLOW = [120, 113, 90];
const DUST = [154, 146, 128];
const GRIME = [50, 43, 33];
const THIN = [83, 84, 82]; // paint rubbed through to dull primer and metal
const THIN_HI = [126, 124, 116];
const RUST = [118, 74, 44];
const CHAR = [56, 58, 58];
const PRINT = "#cbc6b4";

// painted steel with soft slow variation and a little yellowing
function paint(x, y, seed) {
  let c = mix(PAINT, YELLOW, smooth(0.3, 0.85, fbm(x / 120 + seed, y / 90 + seed)) * 0.55);
  const k = 1 + (fbm(x / 55 + seed * 3, y / 55) - 0.5) * 0.085;
  return [c[0] * k, c[1] * k, c[2] * k];
}

// ---- texture ----------------------------------------------------------------
function makeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = ATLAS;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#67665f";
  ctx.fillRect(0, 0, ATLAS, ATLAS);

  // fill a region from a function of (mm from left, mm from top)
  function shade(r, fn, pad = 3) {
    const x0 = Math.max(0, r.x - pad), y0 = Math.max(0, r.y - pad);
    const x1 = Math.min(ATLAS, Math.ceil(r.x + r.w * r.s) + pad);
    const y1 = Math.min(ATLAS, Math.ceil(r.y + r.h * r.s) + pad);
    const img = ctx.createImageData(x1 - x0, y1 - y0);
    let i = 0;
    for (let py = y0; py < y1; py++) {
      for (let px = x0; px < x1; px++) {
        const c = fn(clamp((px + 0.5 - r.x) / r.s, 0, r.w), clamp((py + 0.5 - r.y) / r.s, 0, r.h));
        const g = (hash(px, py) - 0.5) * 2.4; // only to stop banding
        img.data[i++] = c[0] + g;
        img.data[i++] = c[1] + g;
        img.data[i++] = c[2] + g;
        img.data[i++] = 255;
      }
    }
    ctx.putImageData(img, x0, y0);
  }

  const P = (r, x, y) => [r.x + x * r.s, r.y + y * r.s];
  function dot(r, x, y, rad, fill) {
    ctx.beginPath();
    ctx.arc(...P(r, x, y), rad * r.s, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  }
  function line(r, x0, y0, x1, y1, w, stroke) {
    ctx.beginPath();
    ctx.moveTo(...P(r, x0, y0));
    ctx.lineTo(...P(r, x1, y1));
    ctx.lineWidth = w * r.s;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
  function screw(r, x, y, turn) {
    const g = ctx.createRadialGradient(...P(r, x, y), 2 * r.s, ...P(r, x, y), 6 * r.s);
    g.addColorStop(0, "rgba(112,68,40,0.55)");
    g.addColorStop(1, "rgba(112,68,40,0)");
    dot(r, x, y, 6, g);
    dot(r, x, y + 0.4, 3.4, "#4c473e");
    dot(r, x, y, 2.8, "#8d877a");
    const c = Math.cos(turn) * 2.2, s = Math.sin(turn) * 2.2;
    line(r, x - c, y - s, x + c, y + s, 0.9, "#4a3d31");
    line(r, x + s, y - c, x - s, y + c, 0.9, "#4a3d31");
  }

  // ---- front panel, in panel mm (X right, Y up, from the face's middle)
  {
    const r = R.front;
    const knobs = [
      [COL[0], ROW.top, 7.5], [COL[1], ROW.top, 7.5], [COL[2], ROW.top, 7.5],
      [COL[0], ROW.mid, 17], [COL[1], ROW.mid, 17], [COL[2], ROW.mid, 17],
      [COL[2], ROW.low, 7.5], [-125, -57.5, 6.5], [-98, -57.5, 6.5],
    ];
    const jacks = [[COL[0], ROW.low, 7], [COL[1], ROW.low, 7]];
    shade(r, (u, v) => {
      const X = u - 151, Y = 67 - v;
      const k = 1 + (fbm(X / 45 + 3, Y / 45) - 0.5) * 0.12;
      let c = [CHAR[0] * k, CHAR[1] * k, CHAR[2] * k];
      // grime packed round the knobs
      let g = 0;
      for (const [kx, ky, kr] of [...knobs, ...jacks]) {
        const d = Math.hypot(X - kx, (Y - ky) * (Y < ky ? 0.85 : 1));
        g = Math.max(g, 1 - smooth(kr + 1.5, kr + 8, d));
      }
      c = mix(c, [25, 20, 13], g * (0.7 + 0.3 * noise(X / 5, Y / 5)));
      // dust resting along the foot of the panel and above the screen bezel
      let d = (1 - smooth(-67, -58, Y)) * 0.34;
      const dx = Math.abs(X - SCREEN.x);
      if (dx < 61 && Y > SCREEN.y + 46) d = Math.max(d, (1 - smooth(54, 60, Y)) * 0.18 * (1 - smooth(54, 62, dx)));
      c = mix(c, DUST, d * (0.6 + 0.4 * fbm(X / 14, Y / 7)));
      // screen bezel: black moulding, a soft catch of light on its edges
      const by = Math.abs(Y - SCREEN.y);
      if (dx <= SCREEN.w / 2 && by <= SCREEN.h / 2) {
        let b = [30, 31, 31];
        const edge = Math.min(SCREEN.w / 2 - dx, SCREEN.h / 2 - by);
        b = mix(b, [62, 63, 61], 1 - smooth(0.4, 2.4, edge));
        if (Y > SCREEN.y + SCREEN.gh / 2) b = mix(b, DUST, 0.12 * fbm(X / 12, Y / 6));
        c = b;
      }
      return c;
    });

    const at = (X, Y) => [X + 151, 67 - Y];
    const text = (X, Y, s, size = 3.1, align = "center") => {
      ctx.fillStyle = PRINT;
      ctx.font = `400 ${size * r.s * 1.25}px "Helvetica Neue", Arial, sans-serif`;
      ctx.textAlign = align;
      ctx.textBaseline = "middle";
      ctx.fillText(s, ...P(r, ...at(X, Y)));
    };
    const rule = (X0, Y0, X1, Y1, w = 0.45) =>
      line(r, ...at(X0, Y0), ...at(X1, Y1), w, "rgba(203,198,180,0.45)");

    for (const x of [-9, 43, 93, 143]) rule(x, 64, x, -63);
    text(COL[0], 59, "CH A", 3.6);
    text(COL[1], 59, "CH B", 3.6);
    text(COL[2], 59, "SWEEP", 3.6);
    for (const x of COL) text(x, 51.6, "POSITION", 2.6);
    text(COL[0], -24, "VOLTS/DIV", 2.8);
    text(COL[1], -24, "VOLTS/DIV", 2.8);
    text(COL[2], -24, "TIME/DIV", 2.8);
    text(COL[0], -59.5, "INPUT A", 2.8);
    text(COL[1], -59.5, "INPUT B", 2.8);
    text(COL[2], -60, "TRIG LEVEL", 2.8);
    text(-125, -46.8, "INTENS", 2.5);
    text(-98, -46.8, "FOCUS", 2.5);
    text(-44, -46.8, "POWER", 2.5);
    text(-138, 60, "VELDMAR", 4.4, "left");
    text(-22, 60, "DS-214  DUAL TRACE", 2.7, "right");

    // scales round the three big knobs
    const marks = [
      ["5", "1", ".1", "10m"],
      ["5", "1", ".1", "10m"],
      ["50m", "5m", ".5m", "1µ"],
    ];
    COL.forEach((kx, i) => {
      for (let t = 0; t <= 15; t++) {
        const a = ((-135 + t * 18) * Math.PI) / 180;
        const r0 = 18.6, r1 = t % 3 ? 19.9 : 21;
        rule(kx + Math.sin(a) * r0, ROW.mid + Math.cos(a) * r0,
          kx + Math.sin(a) * r1, ROW.mid + Math.cos(a) * r1, 0.4);
      }
      marks[i].forEach((m, j) => {
        const a = ((-125 + (j * 250) / 3) * Math.PI) / 180;
        text(kx + Math.sin(a) * 23.4, ROW.mid + Math.cos(a) * 22.6, m, 2.3);
      });
    });

    // where the CH B knob used to sit: a paler, cleaner ring of panel
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    const p = P(r, ...at(COL[1], ROW.mid));
    let g = ctx.createRadialGradient(...p, 5 * r.s, ...p, 18 * r.s);
    g.addColorStop(0, "rgba(34,29,22,0.85)");
    g.addColorStop(0.22, "rgba(92,93,90,0.45)");
    g.addColorStop(0.86, "rgba(92,93,90,0.4)");
    g.addColorStop(0.95, "rgba(30,26,20,0.55)");
    g.addColorStop(1, "rgba(30,26,20,0)");
    dot(r, ...at(COL[1], ROW.mid), 18, g);
    ctx.restore();

    // power lamp, dead
    dot(r, ...at(-44, -57), 6.2, "#232220");
    dot(r, ...at(-44, -57), 4.6, "#77736a");
    dot(r, ...at(-44, -57), 3.6, "#4d2620");
    dot(r, ...at(-45.2, -55.8), 1.1, "#86554a");
  }

  // ---- screen glass: dead grey-green with a fine graticule
  {
    const r = R.glass;
    shade(r, (u, v) => {
      let c = [56, 64, 58];
      const d = Math.hypot((u - 50) / 62, (v - 40) / 52);
      c = mix(c, [36, 42, 39], smooth(0.45, 1.15, d));
      const k = 1 + (fbm(u / 30, v / 30 + 9) - 0.5) * 0.07;
      c = [c[0] * k, c[1] * k, c[2] * k];
      return mix(c, [108, 108, 94], smooth(68, 80, v) * 0.28 * (0.5 + fbm(u / 11, v / 5)));
    });
    const col = "rgba(146,158,142,0.32)";
    for (let i = 1; i < 10; i++) line(r, i * 10, 0, i * 10, 80, i === 5 ? 0.45 : 0.28, col);
    for (let j = 1; j < 8; j++) line(r, 0, j * 10, 100, j * 10, j === 4 ? 0.45 : 0.28, col);
    for (let i = 1; i < 50; i++) line(r, i * 2, 39, i * 2, 41, 0.25, col);
    for (let j = 1; j < 40; j++) line(r, 49, j * 2, 51, j * 2, 0.25, col);
  }

  // ---- top: soft dust, heavier toward the back
  {
    const r = R.top;
    shade(r, (u, v) => {
      let c = paint(u, v, 1.3);
      const edge = Math.min(u, r.w - u, r.h - v);
      let d = 0.42 + 0.3 * smooth(0.25, 0.75, fbm(u / 85 + 4, v / 85)) + 0.12 * (1 - v / r.h);
      d *= 0.45 + 0.55 * smooth(0, 22, edge);
      c = mix(c, DUST, d);
      // front corners rubbed
      const w = Math.max(near(u, v, 1, r.h - 2, 1, 9), near(u, v, r.w - 1, r.h - 2, 1, 9));
      return mix(c, THIN, w * smooth(0.25, 0.6, noise(u / 2.6, v / 2.6)) * 0.85);
    });
    screw(r, 22, 26, 0.4);
    screw(r, r.w - 22, 26, 1.1);
  }

  // ---- the two sides, seen from outside
  for (const [r, isRight] of [[R.right, true], [R.left, false]]) {
    const back = (u) => (isRight ? r.w - u : u); // mm from the back end
    const front = (u) => r.w - back(u);
    shade(r, (u, v) => {
      let c = paint(u, v, isRight ? 5.1 : 8.7);
      c = mix(c, DUST, (1 - smooth(0, 16, v)) * 0.55 * (0.7 + 0.3 * fbm(u / 25, v / 9)));
      // grime drawn into the vents
      const b = back(u);
      const gx = smooth(14, 30, b) * (1 - smooth(128, 150, b));
      const gy = smooth(24, 40, v) * (1 - smooth(112, 134, v));
      c = mix(c, GRIME, gx * gy * (0.28 + 0.34 * fbm(u / 16, v / 24)));
      // round the handle's pivot
      const hu = r.w - (HZ - CASE.zBack);
      const hx = isRight ? hu : HZ - CASE.zBack;
      c = mix(c, GRIME, near(u, v, hx, CASE.y0 + CASE.h - HY, 14, 25) * 0.4);
      // the lower edge picks up a little shade and dirt
      c = mix(c, GRIME, smooth(132, 150, v) * 0.22);
      // front corners rubbed thin
      const f = front(u);
      const w = Math.max(near(f, v, 1, 3, 1, 10), near(f, v, 1, r.h - 3, 1, 10));
      c = mix(c, THIN, w * smooth(0.25, 0.6, noise(u / 2.6, v / 2.6)) * 0.9);
      // rust bleeding up from the feet
      const rs = Math.max(near(f, v * 2.2, 14, r.h * 2.2, 2, 14), near(b, v * 2.2, 22, r.h * 2.2, 2, 14));
      return mix(c, RUST, rs * (0.3 + 0.55 * noise(u / 3, v / 3)));
    });
    const U = (b) => (isRight ? r.w - b : b);
    // cover seam
    line(r, 0, 132, r.w, 132, 0.9, "rgba(52,48,40,0.6)");
    line(r, 0, 133.2, r.w, 133.2, 0.7, "rgba(178,172,154,0.35)");
    // vent slots, pressed into the back of each side
    for (let i = 0; i < 9; i++) {
      const x = U(34 + i * 11);
      ctx.lineCap = "round";
      line(r, x + 1.2, 42, x + 1.2, 108, 3.8, "rgba(184,177,156,0.5)");
      line(r, x, 42, x, 108, 3.8, "#24211c");
      ctx.lineCap = "butt";
    }
    screw(r, U(16), 20, 0.2);
    screw(r, U(16), 120, 1.3);
    screw(r, U(r.w - 24), 20, 0.9);
    screw(r, U(r.w - 24), 120, 0.55);
  }

  // ---- back plate
  {
    const r = R.back;
    shade(r, (u, v) => {
      let c = mix(paint(u, v, 2.2), [70, 69, 64], 0.18);
      c = mix(c, DUST, (1 - smooth(0, 14, v)) * 0.4);
      return mix(c, GRIME, near(u, v, 80, 80, 26, 66) * 0.3);
    });
    ctx.lineCap = "round";
    for (let i = 0; i < 7; i++) line(r, 44, 50 + i * 10, 116, 50 + i * 10, 3.6, "#25221d");
    ctx.lineCap = "butt";
    // mains inlet and fuse
    ctx.fillStyle = "#222221";
    ctx.fillRect(...P(r, 220, 82), 42 * r.s, 30 * r.s);
    for (const x of [231, 241, 251]) dot(r, x, x === 241 ? 92 : 101, 2.4, "#8a8476");
    dot(r, 241, 56, 8.5, "#222221");
    line(r, 236, 56, 246, 56, 1.4, "#6a665c");
    ctx.fillStyle = "#34322c";
    ctx.font = `400 ${4 * r.s}px Arial, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText("220 V  50 Hz", ...P(r, 241, 126));
    ctx.fillText("FUSE 0.5 A", ...P(r, 241, 40));
    for (const [x, y, t] of [[14, 14, 0.3], [302, 14, 1.2], [14, 136, 0.8], [302, 136, 0.1]]) screw(r, x, y, t);
  }

  // ---- front frame, seen from the front (its walls take the same colours)
  {
    const r = R.frame;
    shade(r, (u, v) => {
      const X = u - r.w / 2, Y = r.h / 2 - v;
      let c = paint(u, v, 6.4);
      const k = 1.035; // a separate casting, a touch paler
      c = [c[0] * k, c[1] * k, c[2] * k];
      c = mix(c, DUST, (1 - smooth(1, 8, v)) * 0.6 * (0.7 + 0.3 * fbm(u / 18, v / 4)));
      c = mix(c, GRIME, smooth(r.h - 7, r.h, v) * 0.2);
      // paint rubbed thin at the four corners
      const d = Math.hypot(Math.abs(X) - (r.w / 2 - 4), Math.abs(Y) - (r.h / 2 - 4));
      const w = (1 - smooth(2, 10, d)) * smooth(0.22, 0.66, fbm(u / 3.2, v / 3.2));
      c = mix(c, THIN, w);
      return mix(c, THIN_HI, (1 - smooth(1, 4, d)) * smooth(0.45, 0.75, noise(u / 2.4, v / 2.4)) * 0.55);
    });
  }

  // ---- knobs and fittings
  {
    // round the knob: u is the angle from +X, so u = 0.25 faces up
    const r = R.knobSide;
    shade(r, (u, v) => {
      const a = u / r.w;
      let c = [27, 27, 28];
      if (Math.floor(u / 4) % 2) c = [36, 36, 36];
      c = mix(c, DUST, (1 - smooth(0.06, 0.2, Math.abs(a - 0.25))) * 0.3);
      return mix(c, GRIME, smooth(34, 48, v) * 0.55);
    });
  }
  {
    const r = R.cap;
    shade(r, (u, v) => {
      const d = Math.hypot(u - 36, v - 36);
      let c = mix([31, 31, 32], [58, 58, 57], smooth(27, 33, d));
      return mix(c, DUST, (1 - smooth(8, 36, v)) * 0.12);
    });
    ctx.lineCap = "round";
    line(r, 36, 31, 36, 5, 4.2, PRINT);
    ctx.lineCap = "butt";
  }
  {
    const r = R.skirt;
    shade(r, (u, v) => {
      const d = Math.hypot(u - 36, v - 36);
      let c = mix([28, 28, 29], [48, 48, 47], smooth(31, 35, d));
      return mix(c, GRIME, (1 - smooth(25, 31, d)) * 0.5);
    });
  }
  shade(R.metal, (u, v) => {
    const c = mix([158, 154, 144], [128, 122, 110], fbm(u / 9, v / 9));
    return mix(c, [96, 82, 62], smooth(24, 40, v) * 0.5);
  });
  shade(R.rubber, (u, v) => mix([31, 30, 28], RUST, (1 - smooth(1, 9, v)) * 0.55 * noise(u / 5, v / 3)));
  shade(R.hub, (u, v) => mix([46, 47, 47], GRIME, smooth(20, 27, Math.hypot(u - 28, v - 28)) * 0.5));
  screw(R.hub, 28, 28, 0.7);
  {
    // the handle: u runs along it, v round it (0 to 3/8 is its upper, outer side)
    const r = R.handle;
    shade(r, (u, v) => {
      let c = paint(u, v, 9.9);
      const top = v < r.h * 0.375 && u > r.w * 0.3 && u < r.w * 0.7;
      if (top) c = mix(c, DUST, 0.45 * smooth(r.w * 0.3, r.w * 0.38, u) * (1 - smooth(r.w * 0.62, r.w * 0.7, u)));
      const e = Math.min(u, r.w - u);
      const w = (1 - smooth(14, 36, e)) * smooth(0.24, 0.66, fbm(u / 4, v / 4));
      c = mix(c, THIN, w);
      return mix(c, THIN_HI, (1 - smooth(10, 22, e)) * smooth(0.5, 0.72, noise(u / 3, v / 3)) * 0.75);
    });
  }
  shade(R.plain, (u, v) => mix(paint(u, v, 4.4), GRIME, 0.3));
  shade(R.socket, (u, v) => {
    const d = Math.hypot(u - 20, v - 20);
    return d < 6 ? [146, 132, 98] : d < 13 ? [190, 184, 166] : [22, 21, 19];
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// handle pivot: height and depth in mm
const HY = 92;
const HZ = 36;

// ---- geometry ---------------------------------------------------------------
export default function make() {
  const tex = makeTexture();
  const mats = {
    body: new THREE.MeshStandardMaterial({ map: tex, roughness: 0.66, metalness: 0.08 }),
    glass: new THREE.MeshStandardMaterial({ map: tex, roughness: 0.2, metalness: 0.0 }),
    metal: new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42, metalness: 0.7 }),
  };
  const buf = {};
  for (const k in mats) buf[k] = { p: [], n: [], t: [] };

  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  // a vertex: position in mm, normal, uv in atlas pixels
  const vert = (p, n, uv) => ({ p, n: n.clone().normalize(), uv });
  function tri(m, a, b, c) {
    const face = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p));
    const avg = a.n.clone().add(b.n).add(c.n);
    if (face.dot(avg) < 0) [b, c] = [c, b];
    for (const v of [a, b, c]) {
      buf[m].p.push(v.p.x * MM, v.p.y * MM, v.p.z * MM);
      buf[m].n.push(v.n.x, v.n.y, v.n.z);
      buf[m].t.push(v.uv[0] / ATLAS, 1 - v.uv[1] / ATLAS);
    }
  }
  const quad = (m, a, b, c, d) => { tri(m, a, b, c); tri(m, a, c, d); };

  const px = (r, u, v) => [r.x + clamp(u, 0, r.w) * r.s, r.y + clamp(v, 0, r.h) * r.s];
  const uvFront = (p) => px(R.front, p.x + 151, 67 - (p.y - CY));
  const uvFrame = (p) => px(R.frame, p.x + R.frame.w / 2, R.frame.h / 2 - (p.y - CY));
  const mid = (r) => () => px(r, r.w / 2, r.h / 2);

  // rounded rectangle, anticlockwise, with outward normals
  function loop(w, h, r, seg, cx = 0, cy = CY) {
    const out = [];
    const corners = [[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]];
    for (const [sx, sy, a0] of corners) {
      for (let i = 0; i <= seg; i++) {
        const a = ((a0 + (90 * i) / seg) * Math.PI) / 180;
        out.push({
          x: cx + sx * (w / 2 - r) + Math.cos(a) * r,
          y: cy + sy * (h / 2 - r) + Math.sin(a) * r,
          nx: Math.cos(a), ny: Math.sin(a),
        });
      }
    }
    return out;
  }
  // a wall between two matching loops; nz tilts the normal, side -1 faces inward
  function band(m, A, za, B, zb, uv, side = 1) {
    for (let i = 0; i < A.length; i++) {
      const j = (i + 1) % A.length;
      const make1 = (q, z) => {
        const p = V(q.x, q.y, z);
        return vert(p, V(q.nx * side, q.ny * side, 0), uv(p));
      };
      quad(m, make1(A[i], za), make1(A[j], za), make1(B[j], zb), make1(B[i], zb));
    }
  }
  function ring(m, A, B, z, uv) {
    const n = V(0, 0, 1);
    const f = (q) => { const p = V(q.x, q.y, z); return vert(p, n, uv(p)); };
    for (let i = 0; i < A.length; i++) {
      const j = (i + 1) % A.length;
      quad(m, f(A[i]), f(A[j]), f(B[j]), f(B[i]));
    }
  }
  function cap(m, A, z, nz, uv) {
    const n = V(0, 0, nz);
    const f = (q) => { const p = V(q.x, q.y, z); return vert(p, n, uv(p)); };
    for (let i = 1; i < A.length - 1; i++) tri(m, f(A[0]), f(A[i]), f(A[i + 1]));
  }

  // ---- case shell
  {
    const L = loop(CASE.w, CASE.h, CASE.r, 2);
    const D = CASE.zFront - CASE.zBack;
    for (let i = 0; i < L.length; i++) {
      const a = L[i], b = L[(i + 1) % L.length];
      const nx = a.nx + b.nx, ny = a.ny + b.ny;
      let uv;
      if (Math.abs(nx) > Math.abs(ny)) {
        const r = nx > 0 ? R.right : R.left;
        uv = (p) => px(r, nx > 0 ? CASE.zFront - p.z : p.z - CASE.zBack, CASE.y0 + CASE.h - p.y);
      } else if (ny > 0) {
        uv = (p) => px(R.top, p.x + CASE.w / 2, p.z - CASE.zBack);
      } else {
        uv = (p) => px(R.plain, ((p.x + CASE.w / 2) / CASE.w) * R.plain.w, ((p.z - CASE.zBack) / D) * R.plain.h);
      }
      const f = (q, z) => { const p = V(q.x, q.y, z); return vert(p, V(q.nx, q.ny, 0), uv(p)); };
      quad("body", f(a, CASE.zBack), f(b, CASE.zBack), f(b, CASE.zFront), f(a, CASE.zFront));
    }
    cap("body", L, CASE.zBack, -1, (p) => px(R.back, CASE.w / 2 - p.x, CASE.y0 + CASE.h - p.y));
  }

  // ---- front frame and panel
  {
    const O = loop(FRAME.w, FRAME.h, FRAME.r, 2);
    const I = loop(FRAME.iw, FRAME.ih, FRAME.ir, 2);
    band("body", O, FRAME.z0, O, FRAME.z1, uvFrame);
    ring("body", O, I, FRAME.z1, uvFrame);
    band("body", I, PZ, I, FRAME.z1, uvFrame, -1);
    cap("body", I, PZ, 1, uvFront);
  }

  // ---- screen bezel and glass
  {
    const O = loop(SCREEN.w, SCREEN.h, SCREEN.c, 1, SCREEN.x, CY + SCREEN.y);
    const I = loop(SCREEN.gw, SCREEN.gh, SCREEN.gc, 1, SCREEN.x, CY + SCREEN.y);
    band("body", O, PZ, O, SCREEN.z, uvFront);
    ring("body", O, I, SCREEN.z, uvFront);
    band("body", I, PZ + 1.5, I, SCREEN.z, uvFront, -1);
    cap("glass", I, PZ + 1.5, 1, (p) =>
      px(R.glass, p.x - SCREEN.x + 50, CY + SCREEN.y + 40 - p.y));
  }

  // ---- turned parts: rings of [radius, distance along the axis, uv maker]
  function turned(m, origin, axis, sides, profile, capUV, phase = 0) {
    const a = axis.clone().normalize();
    const e1 = Math.abs(a.x) > 0.9 ? V(0, 0, -Math.sign(a.x)) : V(1, 0, 0);
    const e2 = a.clone().cross(e1).normalize();
    const radial = (i) => {
      const t = phase + (i / sides) * Math.PI * 2;
      return e1.clone().multiplyScalar(Math.cos(t)).addScaledVector(e2, Math.sin(t));
    };
    const at = (i, r, d) => origin.clone().addScaledVector(a, d).addScaledVector(radial(i), r);
    for (let k = 0; k < profile.length - 1; k++) {
      const [r0, d0] = profile[k], [r1, d1, uv] = profile[k + 1];
      const nr = d1 - d0, na = r0 - r1;
      for (let i = 0; i < sides; i++) {
        const f = (j, r, d, end) => {
          const n = radial(j).multiplyScalar(nr).addScaledVector(a, na);
          return vert(at(j, r, d), n, uv(j / sides, end, radial(j), r));
        };
        quad(m, f(i, r0, d0, 0), f(i + 1, r0, d0, 0), f(i + 1, r1, d1, 1), f(i, r1, d1, 1));
      }
    }
    if (capUV) {
      const [r, d] = profile[profile.length - 1];
      const f = (i) => vert(at(i, r, d), a, capUV(radial(i), e1, e2));
      for (let i = 1; i < sides - 1; i++) tri(m, f(0), f(i), f(i + 1));
    }
  }

  const sideUV = (u, end) => px(R.knobSide, u * R.knobSide.w, end ? 6 : R.knobSide.h);
  const edgeUV = (u, end) => px(R.knobSide, u * R.knobSide.w, end ? 24 : 36);
  // skirt face, a flat disc seen from the front
  const discUV = (r, full) => (u, end, dir, rad) =>
    px(r, r.w / 2 + dir.x * (rad / full) * (r.w / 2), r.h / 2 - dir.y * (rad / full) * (r.h / 2));
  // knob top, turned so the pointer sits at "deg" clockwise from straight up
  const pointer = (deg) => (dir) => {
    const t = (deg * Math.PI) / 180;
    const x = dir.x * Math.cos(t) - dir.y * Math.sin(t);
    const y = dir.x * Math.sin(t) + dir.y * Math.cos(t);
    return px(R.cap, 36 + x * 35, 36 - y * 35);
  };
  const Z = V(0, 0, 1);

  const smallKnob = (x, y, r, deg) =>
    turned("body", V(x, CY + y, PZ), Z, 14, [[r, 0], [r - 0.9, 14, sideUV]], pointer(deg));
  const bigKnob = (x, y, deg) =>
    turned("body", V(x, CY + y, PZ), Z, 16,
      [[17, 0], [17, 3, edgeUV], [12, 4, discUV(R.skirt, 17)], [11, 18, sideUV]], pointer(deg));

  smallKnob(COL[0], ROW.top, 7.5, 0);
  smallKnob(COL[1], ROW.top, 7.5, 24);
  smallKnob(COL[2], ROW.top, 7.5, -12);
  bigKnob(COL[0], ROW.mid, -27);
  bigKnob(COL[2], ROW.mid, 27);
  smallKnob(COL[2], ROW.low, 7.5, 8);
  smallKnob(-125, -57.5, 6.5, -135);
  smallKnob(-98, -57.5, 6.5, 40);

  // the lost knob: its bushing nut and bare shaft
  {
    const o = V(COL[1], CY + ROW.mid, PZ);
    const metal = (v0, v1) => (u, end) => px(R.metal, u * R.metal.w, end ? v1 : v0);
    const flat = (v) => (dir) => px(R.metal, 64 + dir.x * 14, v - dir.y * 8);
    turned("metal", o, Z, 6, [[6.2, 0], [6.2, 3.5, metal(34, 20)]], flat(26), 0.3);
    turned("metal", o, Z, 8, [[3.2, 3.5], [3.2, 17, metal(22, 4)]], flat(10));
  }

  // input sockets
  for (const x of [COL[0], COL[1]]) {
    const o = V(x, CY + ROW.low, PZ);
    const sock = (dir) => px(R.socket, 20 + dir.x * 13, 20 - dir.y * 13);
    turned("metal", o, Z, 8, [
      [7, 0],
      [6.4, 12, (u, end) => px(R.metal, u * R.metal.w, end ? 6 : 34)],
      [4.2, 12, () => px(R.metal, 20, 8)],
    ], sock);
  }

  // ---- carrying handle: a slim bail pivoting on the sides
  {
    const xa = CASE.w / 2 + 7.5;
    const yt = CASE.y0 + CASE.h + 9;
    const br = 14;
    const path = [{ x: -xa, y: HY, tx: 0, ty: 1 }];
    for (const [cx, a0] of [[-xa + br, 180], [xa - br, 90]]) {
      for (let i = 0; i <= 2; i++) {
        const a = ((a0 - 45 * i) * Math.PI) / 180;
        path.push({ x: cx + Math.cos(a) * br, y: yt - br + Math.sin(a) * br, tx: Math.sin(a), ty: -Math.cos(a) });
      }
    }
    path.push({ x: xa, y: HY, tx: 0, ty: -1 });
    let len = 0;
    path.forEach((q, i) => {
      if (i) len += Math.hypot(q.x - path[i - 1].x, q.y - path[i - 1].y);
      q.s = len;
    });
    // section: [outward, depth]
    const sec = [[3, -6], [3, 6], [1.4, 8], [-1.4, 8], [-3, 6], [-3, -6], [-1.4, -8], [1.4, -8]];
    for (let k = 0; k < sec.length; k++) {
      const a = sec[k], b = sec[(k + 1) % sec.length];
      let no = b[1] - a[1], nz = -(b[0] - a[0]);
      if (no * (a[0] + b[0]) + nz * (a[1] + b[1]) < 0) { no = -no; nz = -nz; }
      for (let i = 0; i < path.length - 1; i++) {
        const f = (q, s, v) => {
          const ox = -q.ty, oy = q.tx;
          return vert(V(q.x + ox * s[0], q.y + oy * s[0], HZ + s[1]), V(ox * no, oy * no, nz),
            px(R.handle, (q.s / len) * R.handle.w, (v / sec.length) * R.handle.h));
        };
        quad("body", f(path[i], a, k), f(path[i + 1], a, k), f(path[i + 1], b, k + 1), f(path[i], b, k + 1));
      }
    }
    // pivot bosses
    for (const s of [-1, 1]) {
      turned("body", V(s * (CASE.w / 2), HY, HZ), V(s, 0, 0), 10, [
        [13, 0],
        [12, 11.5, () => px(R.hub, 5, 28)],
      ], (dir, e1, e2) => px(R.hub, 28 + dir.dot(e1) * 16, 28 - dir.dot(e2) * 16));
    }
  }

  // ---- feet
  for (const x of [-141, 141]) {
    for (const z of [CASE.zFront - 12, CASE.zBack + 22]) {
      turned("body", V(x, CASE.y0, z), V(0, -1, 0), 8, [
        [11.5, 0],
        [10, 12, (u, end) => px(R.rubber, u * R.rubber.w, end ? R.rubber.h : 0)],
      ], null);
    }
  }

  const group = new THREE.Group();
  group.name = "oscilloscope";
  for (const k in mats) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(buf[k].p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(buf[k].n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(buf[k].t, 2));
    const mesh = new THREE.Mesh(g, mats[k]);
    mesh.name = k;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
