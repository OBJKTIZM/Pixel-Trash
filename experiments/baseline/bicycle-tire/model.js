import * as THREE from "three";

// Bicycle tire, baseline. The detailed model's painting code and ring shape, on far fewer corners:
// an open U of five faces (inner wall, shoulder, tread, shoulder, inner wall) and a dark liner.
// The walls and the lower shoulder have 20 sides, with two more at the crease. The bead edges round
// the hole and the upper shoulder keep all 40 columns; that shoulder goes in and out in turn, so the
// knobs still step the outline.

const N = 40, M = 8, STRIPS = 4, COLS = N / STRIPS;
const TS = 1024, SH = 256, W = STRIPS * TS;
const R0 = 305, A = 29, B = 23;
const TH0 = Math.PI / 4;
const TW = 1.2; // where the wave sits

function rngMaker(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function angDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
}

// ---------- shape ----------
function centre(th) {
  const dd = angDiff(th, TW);
  const step = 0.5 * (1 + Math.tanh(dd / 0.09));          // a crease: it flips over within one column
  const tail = Math.exp(-Math.pow(Math.max(dd, 0) / 0.5, 2));
  const f = step * tail;
  return {
    R: R0 * (1 + 0.011 * Math.cos(2 * (th - 0.8))) - 8 * f,
    y: 7 * f + 2.5 * Math.sin(th - 1.9) + 2.2 * Math.sin(11 * dd) * f,
    roll: 0.9 * f,
    pinch: 1 - 0.38 * Math.exp(-Math.pow(dd / 0.11, 2)),
  };
}

// a point of column i, given in the section's own frame: dr out from the ring, dy up
function secAt(i, dr, dy) {
  const th = TH0 + (2 * Math.PI * i) / N;
  const c = centre(th);
  const rx = Math.cos(th), rz = Math.sin(th);
  const ca = Math.cos(c.roll), sa = Math.sin(c.roll);
  dy *= c.pinch;
  const dr2 = dr * ca - dy * sa, dy2 = dr * sa + dy * ca;
  const cen = new THREE.Vector3(c.R * rx, c.y, c.R * rz);
  return { p: new THREE.Vector3(cen.x + rx * dr2, cen.y + dy2, cen.z + rz * dr2), cen };
}

// the detailed model's grid: for its origin and its smooth normals
function fullGrid() {
  const P = [], C = [];
  for (let i = 0; i < N; i++) {
    const row = [];
    let cen;
    for (let j = 0; j <= M; j++) {
      const phi = ((200 + j * 40) * Math.PI) / 180;
      let dr = A * Math.cos(phi), dy = B * Math.sin(phi);
      if (j === 4) dr = A * 0.97;
      if (j === 3 || j === 5) { if (i % 2 === 0) { dr = A + 2.5; dy *= 1.04; } else dr *= 1.02; }
      const r = secAt(i, dr, dy);
      row.push(r.p); cen = r.cen;
    }
    P.push(row); C.push(cen);
  }
  const box = new THREE.Box3();
  P.forEach(r => r.forEach(p => box.expandByPoint(p)));
  const off = new THREE.Vector3(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
  P.forEach(r => r.forEach(p => p.add(off)));
  C.forEach(p => p.add(off));
  return { P, C, off };
}

// ---------- shared texture features ----------
const PITCH = W / 108;
function knobList() {
  const rng = rngMaker(77), out = [];
  for (let k = 0; k < 108; k++) {
    const jit = () => (rng() - 0.5) * 3;
    out.push({ x: k * PITCH + jit(), y0: 70, y1: 108, w: 20 + jit(), s: -8, worn: false, bite: rng() < 0.08 });
    out.push({ x: k * PITCH + PITCH * 0.25 + jit(), y0: 118, y1: 138, w: 11, s: 0, worn: true, bite: false });
    out.push({ x: k * PITCH + PITCH * 0.75 + jit(), y0: 118, y1: 138, w: 11, s: 0, worn: true, bite: false });
    out.push({ x: k * PITCH + PITCH / 2 + jit(), y0: 148, y1: 186, w: 20 + jit(), s: 8, worn: false, bite: rng() < 0.08 });
  }
  // the mesh lugs, painted as big blocks where the shoulder vertices stand out
  for (let i = 0; i < N; i++) {
    const x = (i * W) / N - 20;
    if (i % 2 === 0) {
      out.push({ x, y0: 146, y1: 186, w: 40, s: 0, worn: false, bite: false, lug: true });
      out.push({ x, y0: 70, y1: 110, w: 40, s: 0, worn: false, bite: false, lug: true });
    }
  }
  return out;
}
const KNOBS = knobList();

const CRACKS = (() => {
  const rng = rngMaker(501), out = [];
  const zone = () => {
    const r = rng();
    if (r < 0.4) return 194 + rng() * 54;    // upper amber wall
    if (r < 0.65) return 6 + rng() * 54;     // lower amber wall
    return 66 + rng() * 120;                 // tread grooves
  };
  for (let i = 0; i < 300; i++) {
    const x = rng() * W, y = zone(), len = 8 + rng() * 30;
    const ang = rng() < 0.65 ? (rng() - 0.5) * 0.5 : (rng() - 0.5) * 2.4;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const pts = [[0, 0]];
    for (let k = 1; k <= 4; k++) {
      const t = (len * k) / 4, w = (rng() - 0.5) * 3;
      pts.push([ca * t - sa * w, sa * t + ca * w]);
    }
    out.push({ x, y, pts, a: 0.2 + rng() * 0.35 });
  }
  return out;
})();

const TEXTS = [
  { x: 2560, y: 220, t: "TRAILFANG", font: "bold 27px Arial, Helvetica, sans-serif", sx: 1.4, ls: 3 },
  { x: 2560, y: 238, t: "ALL TERRAIN  26 x 2.10", font: "bold 12px Arial, Helvetica, sans-serif", sx: 1.4, ls: 2 },
  { x: 3584, y: 226, t: "26 x 2.10   54-559", font: "bold 17px Arial, Helvetica, sans-serif", sx: 1.4, ls: 2 },
];

function knobPath(ctx, k, g) {
  const x = k.x, w = k.w;
  ctx.beginPath();
  ctx.moveTo(x - g, k.y1 + g);
  ctx.lineTo(x + w + g, k.y1 + g);
  ctx.lineTo(x + w + k.s + g, k.y0 - g);
  ctx.lineTo(x + k.s - g, k.y0 - g);
  ctx.closePath();
}

// run fn(x) at x and its wrapped copy, only where it lands in strip s's window
function stripper(s) {
  const lo = s * TS;
  return (x, r, fn) => {
    for (const off of [0, -W, W]) {
      const xx = x + off;
      if (xx > lo - r && xx < lo + TS + r) fn(xx);
    }
  };
}

function startStrip(ctx, s) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, s * SH, TS, SH);
  ctx.clip();
  ctx.translate(-s * TS, s * SH);
}

function drawText(ctx, T, put, style) {
  put(T.x, 200, xx => {
    ctx.save();
    ctx.translate(xx, T.y);
    ctx.scale(T.sx, 1);
    ctx.font = T.font;
    ctx.textAlign = "center";
    if ("letterSpacing" in ctx) ctx.letterSpacing = T.ls + "px";
    style(ctx, T);
    ctx.restore();
  });
}

// ---------- colour ----------
function paintColor(ctx, s) {
  startStrip(ctx, s);
  const put = stripper(s);
  const lo = s * TS;
  const rng = rngMaker(9001);

  // 1 base: gum-rubber walls, amber-brown, paler where the sun hits; black tread over the shoulders
  const g = ctx.createLinearGradient(0, 0, 0, SH);
  g.addColorStop(0, "#41291a");
  g.addColorStop(0.1, "#523520");
  g.addColorStop(0.2, "#5f4023");
  g.addColorStop(0.235, "#4a3220");
  g.addColorStop(0.25, "#1e1b19");
  g.addColorStop(0.74, "#1e1b19");
  g.addColorStop(0.765, "#6a4526");
  g.addColorStop(0.88, "#765029");
  g.addColorStop(0.96, "#5b3d25");
  g.addColorStop(1, "#503620");
  ctx.fillStyle = g;
  ctx.fillRect(lo, 0, TS, SH);

  // 2 broad blotches: chalk, grey stain, brown dirt
  for (let n = 0; n < 190; n++) {
    const x = rng() * W, y = rng() * SH, r = 18 + rng() * 80, kind = rng();
    const onTread = y > 62 && y < 190;
    let col;
    if (onTread) col = kind < 0.5 ? "58,53,44" : "14,13,12";
    else if (kind < 0.2) col = "178,146,106";
    else if (kind < 0.65) col = "112,98,82";
    else col = "56,36,20";
    const a = 0.16 + rng() * 0.3;
    put(x, r, xx => {
      const rg = ctx.createRadialGradient(xx, y, 0, xx, y, r);
      rg.addColorStop(0, `rgba(${col},${a})`);
      rg.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = rg;
      ctx.fillRect(xx - r, y - r, 2 * r, 2 * r);
    });
  }
  // 3 tread: dust-filled grooves, charcoal knobs, worn centre
  ctx.fillStyle = "#3a352d";
  ctx.fillRect(lo, 64, TS, 126);
  for (const k of KNOBS) {
    put(k.x, 60, xx => {
      const kk = { ...k, x: xx };
      knobPath(ctx, kk, 1.5);
      ctx.fillStyle = "#121110";
      ctx.fill();
      knobPath(ctx, kk, 0);
      ctx.fillStyle = k.worn ? "#34322f" : k.lug ? "#262421" : "#201f1c";
      ctx.fill();
      // dusty top edge
      ctx.strokeStyle = k.worn ? "rgba(120,116,104,0.35)" : "rgba(110,102,86,0.3)";
      ctx.lineWidth = 1;
      ctx.stroke();
      if (k.bite) {
        ctx.fillStyle = "#3a352d";
        ctx.beginPath();
        ctx.arc(xx + k.w * 0.5 + k.s * 0.5, k.y0 + 2, 5 + rng() * 3, 0, 7);
        ctx.fill();
      }
    });
  }
  // the scalloped edge: the detailed model gets it from shading over its lugs, here it is paint
  for (let i = 0; i < N; i += 2) {
    put((i * W) / N, 60, xx => {
      ctx.fillStyle = "rgba(36,28,22,0.9)";
      ctx.fillRect(xx - 44, 186, 88, 28);
      ctx.fillStyle = "rgba(100,66,38,0.55)";
      ctx.fillRect(xx - 30, 193, 46, 11);
    });
  }
  // slick worn stripe down the crown
  for (let n = 0; n < 260; n++) {
    const x = rng() * W, y = 120 + rng() * 16, l = 10 + rng() * 40;
    put(x, l, xx => {
      ctx.fillStyle = `rgba(110,108,102,${0.08 + rng() * 0.1})`;
      ctx.fillRect(xx, y, l, 1 + rng() * 2);
    });
  }
  // black rubber showing where the tan wall has worn off, at the tread edges
  for (let n = 0; n < 150; n++) {
    const x = rng() * W, up = rng() < 0.5;
    const y = up ? 180 + rng() * 14 : 56 + rng() * 14, r = 4 + rng() * 14;
    put(x, r, xx => {
      ctx.fillStyle = `rgba(24,22,20,${0.4 + rng() * 0.4})`;
      ctx.beginPath();
      ctx.ellipse(xx, y, r * 1.8, r * 0.6, 0, 0, 7);
      ctx.fill();
    });
  }

  // 4 fine grain, all over
  for (let n = 0; n < 26000; n++) {
    const x = rng() * W, y = rng() * SH, sz = 1 + rng() * 2.6;
    const light = rng() < 0.5;
    const a = 0.08 + rng() * 0.22;
    const v = light ? 205 : 20;
    put(x, 4, xx => {
      ctx.fillStyle = `rgba(${v},${v - (light ? 32 : 4)},${v - (light ? 66 : 10)},${a})`;
      ctx.fillRect(xx, y, sz, sz);
    });
  }

  // 5 grime: low on the lower wall, at both beads, at the foot of the knobs
  const gg = ctx.createLinearGradient(0, 0, 0, 40);
  gg.addColorStop(0, "rgba(28,22,15,0.55)");
  gg.addColorStop(1, "rgba(28,22,15,0)");
  ctx.fillStyle = gg;
  ctx.fillRect(lo, 0, TS, 40);
  const gg2 = ctx.createLinearGradient(0, SH, 0, SH - 34);
  gg2.addColorStop(0, "rgba(34,28,20,0.5)");
  gg2.addColorStop(1, "rgba(34,28,20,0)");
  ctx.fillStyle = gg2;
  ctx.fillRect(lo, SH - 34, TS, 34);
  for (let n = 0; n < 90; n++) { // dried mud
    const x = rng() * W, y = rng() < 0.45 ? rng() * 60 : 70 + rng() * 110, r = 6 + rng() * 22;
    put(x, r, xx => {
      const rg = ctx.createRadialGradient(xx, y, 0, xx, y, r);
      rg.addColorStop(0, "rgba(78,62,44,0.5)");
      rg.addColorStop(1, "rgba(78,62,44,0)");
      ctx.fillStyle = rg;
      ctx.fillRect(xx - r, y - r, 2 * r, 2 * r);
    });
  }

  // 6 bead edges worn through to black rubber and pale cord threads, a broken band
  for (let n = 0; n < 260; n++) {
    const x = rng() * W, top = rng() < 0.5;
    const y = top ? rng() * 14 : SH - rng() * 14, r = 3 + rng() * 12;
    put(x, r, xx => {
      ctx.fillStyle = `rgba(26,22,18,${0.35 + rng() * 0.45})`;
      ctx.beginPath();
      ctx.ellipse(xx, y, r * 1.6, r * 0.5, 0, 0, 7);
      ctx.fill();
    });
  }
  for (let n = 0; n < 420; n++) {
    const x = rng() * W, top = rng() < 0.5;
    const y = top ? rng() * 16 : SH - rng() * 16, l = 4 + rng() * 14;
    put(x, l, xx => {
      ctx.strokeStyle = `rgba(220,200,160,${0.25 + rng() * 0.4})`;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(xx, y);
      ctx.lineTo(xx + l, y + (rng() - 0.5) * 3);
      ctx.stroke();
    });
  }

  // 7 print: moulded, reads by its dusty edge and a shadow, chipped and bleached
  for (const T of TEXTS) {
    drawText(ctx, T, put, (c, t) => {
      c.fillStyle = "rgba(30,24,16,0.45)";
      c.fillText(t.t, 1.2, 1.6);
      c.fillStyle = "rgba(196,150,98,0.7)";
      c.fillText(t.t, 0, 0);
      c.strokeStyle = "rgba(226,190,140,0.24)";
      c.lineWidth = 0.6;
      c.strokeText(t.t, -0.5, -0.5);
    });
    const chips = rngMaker(T.x);
    for (let n = 0; n < 90; n++) {
      const cx = T.x + (chips() - 0.5) * 260, cy = T.y - 20 + chips() * 30, r = 1 + chips() * 5;
      put(cx, r, xx => {
        ctx.fillStyle = `rgba(140,98,56,${0.4 + chips() * 0.4})`;
        ctx.beginPath();
        ctx.ellipse(xx, cy, r * 1.4, r, 0, 0, 7);
        ctx.fill();
      });
    }
  }

  // 8 crazing, and cracks in the groove bottoms
  for (const c of CRACKS) {
    put(c.x, 90, xx => {
      ctx.strokeStyle = `rgba(22,16,10,${c.a})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      c.pts.forEach((p, i) => (i ? ctx.lineTo(xx + p[0], c.y + p[1]) : ctx.moveTo(xx + p[0], c.y + p[1])));
      ctx.stroke();
      ctx.strokeStyle = `rgba(200,160,110,${c.a * 0.3})`;
      ctx.beginPath();
      c.pts.forEach((p, i) => (i ? ctx.lineTo(xx + p[0], c.y + p[1] + 1.2) : ctx.moveTo(xx + p[0], c.y + p[1] + 1.2)));
      ctx.stroke();
    });
  }

  // 9 scratches and scuffs, most on the low side it was dragged on
  for (let n = 0; n < 330; n++) {
    const x = rng() * W, low = rng() < 0.6;
    const y = low ? rng() * 96 : rng() * SH, l = 4 + rng() * 22, ang = (rng() - 0.5) * 0.9;
    const tread = y > 62 && y < 190;
    put(x, l, xx => {
      ctx.strokeStyle = tread ? `rgba(120,116,104,${0.2 + rng() * 0.25})` : rng() < 0.55 ? `rgba(214,176,132,${0.25 + rng() * 0.3})` : `rgba(26,20,14,${0.25 + rng() * 0.3})`;
      ctx.lineWidth = 0.7 + rng() * 0.8;
      ctx.beginPath();
      ctx.moveTo(xx, y);
      ctx.lineTo(xx + Math.cos(ang) * l, y + Math.sin(ang) * l);
      ctx.stroke();
    });
  }
  ctx.restore();
}

// ---------- height (becomes the normal map) ----------
function paintHeight(ctx, s) {
  startStrip(ctx, s);
  const put = stripper(s);
  const lo = s * TS;
  const rng = rngMaker(4242);

  ctx.fillStyle = "rgb(128,128,128)";
  ctx.fillRect(lo, 0, TS, SH);
  ctx.fillStyle = "rgb(84,84,84)"; // grooves
  ctx.fillRect(lo, 64, TS, 126);

  // ridges: shoulder lines and the bead guide line
  for (const [y, h, v] of [[60, 4, 170], [190, 4, 170], [8, 5, 168], [240, 5, 176]]) {
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(lo, y, TS, h);
  }
  // micro grain
  for (let n = 0; n < 30000; n++) {
    const x = rng() * W, y = rng() * SH, sz = 1 + rng() * 1.8, v = 90 + rng() * 80;
    put(x, 3, xx => {
      ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
      ctx.fillRect(xx, y, sz, sz);
    });
  }
  // knobs: a skirt then a core; the crown ones are worn low
  for (const k of KNOBS) {
    put(k.x, 60, xx => {
      const kk = { ...k, x: xx };
      knobPath(ctx, kk, 2);
      ctx.fillStyle = k.worn ? "rgb(122,122,122)" : "rgb(150,150,150)";
      ctx.fill();
      knobPath(ctx, kk, 0);
      ctx.fillStyle = k.worn ? "rgb(150,150,150)" : k.lug ? "rgb(210,210,210)" : "rgb(232,232,232)";
      ctx.fill();
      if (k.bite) {
        ctx.fillStyle = "rgb(95,95,95)";
        ctx.beginPath();
        ctx.arc(xx + k.w * 0.5 + k.s * 0.5, k.y0 + 2, 6, 0, 7);
        ctx.fill();
      }
    });
  }
  // bald patches smoothing the knobs
  for (let n = 0; n < 40; n++) {
    const x = rng() * W, y = 100 + rng() * 60, r = 10 + rng() * 22;
    put(x, r, xx => {
      ctx.fillStyle = "rgba(150,150,150,0.5)";
      ctx.beginPath();
      ctx.ellipse(xx, y, r * 1.5, r * 0.6, 0, 0, 7);
      ctx.fill();
    });
  }
  // moulded print, raised
  for (const T of TEXTS) {
    drawText(ctx, T, put, (c, t) => {
      c.fillStyle = "rgb(205,205,205)";
      c.fillText(t.t, 0, 0);
    });
  }
  // cracks sunk in
  for (const c of CRACKS) {
    put(c.x, 90, xx => {
      ctx.strokeStyle = `rgba(30,30,30,${0.4 + c.a})`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      c.pts.forEach((p, i) => (i ? ctx.lineTo(xx + p[0], c.y + p[1]) : ctx.moveTo(xx + p[0], c.y + p[1])));
      ctx.stroke();
    });
  }
  ctx.restore();
}

function normalFromHeight(hc, strength) {
  const hctx = hc.getContext("2d");
  const src = hctx.getImageData(0, 0, TS, TS).data;
  const out = document.createElement("canvas");
  out.width = out.height = TS;
  const octx = out.getContext("2d");
  const img = octx.createImageData(TS, TS);
  const H = (x, y, s) => {
    const xx = (x + TS) % TS;
    const yy = Math.min(Math.max(y, s * SH), s * SH + SH - 1);
    return src[(yy * TS + xx) * 4];
  };
  for (let y = 0; y < TS; y++) {
    const s = Math.floor(y / SH);
    for (let x = 0; x < TS; x++) {
      const nx = (H(x - 1, y, s) - H(x + 1, y, s)) * strength / 255;
      const ny = (H(x, y + 1, s) - H(x, y - 1, s)) * strength / 255;
      const l = Math.hypot(nx, ny, 1);
      const i = (y * TS + x) * 4;
      img.data[i] = (nx / l * 0.5 + 0.5) * 255;
      img.data[i + 1] = (ny / l * 0.5 + 0.5) * 255;
      img.data[i + 2] = (1 / l * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  }
  octx.putImageData(img, 0, 0);
  return out;
}

// ---------- build ----------
// wall columns: every second one (the knob columns), and two more at the crease
const WALL = [];
for (let i = 0; i < N; i++) if (i % 2 === 0 || i === 3 || i === 5) WALL.push(i);
// the two bead edges draw the hole and the upper shoulder draws the knobs: all the columns
const ALL = Array.from({ length: N }, (_, i) => i);

// the U, lower bead to upper bead. j is the place in the detailed section: it gives picture and shading.
const RINGS = [
  { cols: ALL, j: 0,   at: () => [-27.3, -7.9] },
  { cols: WALL, j: 2.3, at: () => [11, -23] },
  { cols: WALL, j: 3,   at: i => [i % 2 === 0 ? 30.5 : 26, -15.4] },
  { cols: ALL,  j: 5,   at: i => [i % 2 === 0 ? 31.5 : 24, 15.2] },
  { cols: WALL, j: 5.7, at: () => [11, 23] },
  { cols: ALL, j: 8,   at: () => [-27.3, 7.9] },
];
const LINER_DR = -8, LINER_DY = 13.5;

export default function make(step) {
  if (step === "under") return null;
  const { P, C, off } = fullGrid();

  // smooth normals of the detailed surface
  const Nm = P.map((row, i) =>
    row.map((p, j) => {
      const du = P[(i + 1) % N][j].clone().sub(P[(i - 1 + N) % N][j]);
      const dv = row[Math.min(j + 1, M)].clone().sub(row[Math.max(j - 1, 0)]);
      const n = new THREE.Vector3().crossVectors(dv, du).normalize();
      if (n.dot(p.clone().sub(C[i])) < 0) n.negate();
      return n;
    })
  );
  const normalAt = (i, j) => {
    const a = Math.floor(j), b = Math.min(a + 1, M);
    return Nm[i][a].clone().lerp(Nm[i][b], j - a).normalize();
  };

  const pos = [], nor = [], uv = [], idx = [], seen = new Map();
  // corner of ring r at column c (0..10) of strip s; shared by every triangle of that strip
  const corner = (s, r, c) => {
    const key = `${s}:${r}:${c}`;
    if (seen.has(key)) return seen.get(key);
    const i = (s * COLS + c) % N, ring = RINGS[r];
    const p = secAt(i, ...ring.at(i)).p.add(off), n = normalAt(i, ring.j);
    pos.push(p.x / 1000, p.y / 1000, p.z / 1000);
    nor.push(n.x, n.y, n.z);
    uv.push(c / COLS, 1 - (s * SH + 1 + (ring.j / M) * (SH - 2)) / TS);
    const k = pos.length / 3 - 1;
    seen.set(key, k);
    return k;
  };
  const va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3();
  const tri = (a, b, c) => {
    va.fromArray(pos, a * 3); vb.fromArray(pos, b * 3); vc.fromArray(pos, c * 3);
    const fn = vb.sub(va).cross(vc.sub(va));
    const n = new THREE.Vector3();
    for (const k of [a, b, c]) n.add(va.fromArray(nor, k * 3));
    if (fn.dot(n) >= 0) idx.push(a, b, c);
    else idx.push(a, c, b);
  };
  // zip two rings together inside one strip
  for (let s = 0; s < STRIPS; s++) {
    for (let r = 0; r < RINGS.length - 1; r++) {
      const inStrip = ring => {
        const out = [];
        for (let c = 0; c <= COLS; c++) if (ring.cols.includes((s * COLS + c) % N)) out.push(c);
        return out;
      };
      const lo = inStrip(RINGS[r]), hi = inStrip(RINGS[r + 1]);
      let a = 0, b = 0;
      while (a < lo.length - 1 || b < hi.length - 1) {
        const na = lo[a + 1] ?? 99, nb = hi[b + 1] ?? 99;
        // step along the ring that lags; on a tie the diagonal runs one way
        if (na < nb || (na === nb && r % 2 === 0)) { tri(corner(s, r, lo[a]), corner(s, r, na), corner(s, r + 1, hi[b])); a++; }
        else { tri(corner(s, r, lo[a]), corner(s, r + 1, nb), corner(s, r + 1, hi[b])); b++; }
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);

  // the liner: one dark band across the channel, seen through the gaping beads
  const lpos = [], lnor = [], lcol = [], lidx = [];
  const lrng = rngMaker(31337);
  for (const i of WALL) {
    const th = TH0 + (2 * Math.PI * i) / N;
    for (const side of [-1, 1]) {
      const p = secAt(i, LINER_DR, side * LINER_DY).p.add(off);
      lpos.push(p.x / 1000, p.y / 1000, p.z / 1000);
      lnor.push(-0.3 * Math.cos(th), 0.95, -0.3 * Math.sin(th));  // lit like the detailed lower channel
      const v = 0.45 + lrng() * 0.55;
      lcol.push(0.03 * v, 0.024 * v, 0.018 * v);
    }
  }
  const LN = WALL.length;
  for (let i = 0; i < LN; i++) {
    const a = i * 2, b = ((i + 1) % LN) * 2;
    lidx.push(a, a + 1, b + 1, a, b + 1, b);
  }
  const lgeo = new THREE.BufferGeometry();
  lgeo.setAttribute("position", new THREE.Float32BufferAttribute(lpos, 3));
  lgeo.setAttribute("normal", new THREE.Float32BufferAttribute(lnor, 3));
  lgeo.setAttribute("color", new THREE.Float32BufferAttribute(lcol, 3));
  lgeo.setIndex(lidx);

  const cv = document.createElement("canvas");
  cv.width = cv.height = TS;
  const cx = cv.getContext("2d");
  const hv = document.createElement("canvas");
  hv.width = hv.height = TS;
  const hx = hv.getContext("2d");
  for (let s = 0; s < STRIPS; s++) { paintColor(cx, s); paintHeight(hx, s); }

  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const normalMap = new THREE.CanvasTexture(normalFromHeight(hv, 3.2));
  normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.anisotropy = 4;

  const mat = new THREE.MeshStandardMaterial({ map, normalMap, normalScale: new THREE.Vector2(1, 1), roughness: 0.74, metalness: 0, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "casing";
  const lmat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, side: THREE.DoubleSide });
  const liner = new THREE.Mesh(lgeo, lmat);
  liner.name = "liner";
  const g = new THREE.Group();
  g.name = "bicycle tire";
  g.add(mesh, liner);
  return g;
}
