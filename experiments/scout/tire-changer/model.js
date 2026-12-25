import * as THREE from "three";

// An invented tire changer, left to age in an abandoned garage.
// Built facing +Z, then turned 15 degrees to show the bead breaker.

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TEX = 1024;

// Atlas areas in canvas pixels: x, y, width, height.
const R = {
  stripA: [8, 8, 500, 390],
  stripB: [524, 8, 490, 390],
  cabTop: [8, 414, 240, 240],
  disc: [264, 414, 320, 320],
  steel: [600, 414, 200, 160],
  tool: [816, 414, 196, 160],
  red: [600, 590, 200, 160],
  rubber: [816, 590, 108, 220],
  tread: [940, 590, 72, 150],
  grease: [8, 750, 160, 80],
  arm: [184, 750, 224, 80],
  spring: [424, 750, 64, 80],
  dark: [504, 750, 56, 56],
  rim: [8, 846, 1004, 48],
  post: [8, 912, 640, 104],
};

// Cabinet measures.
const CAB = { x0: -0.44, x1: 0.24, z0: -0.39, z1: 0.26, r: 0.045, recess: 0.19, top: 0.82 };
const STRIP_M = 1.38; // metres of cabinet wall across one strip
const SU = 500 / STRIP_M;
const SV = 390 / 0.83;

const TABLE = { x: -0.1, z: -0.06, r: 0.31, y: 0.93 };
const JAW_ANGLES = [45, 135, 225, 315]; // from +Z towards +X
const LOST_JAW = 315; // front left

// ---------------------------------------------------------------- texture

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(x, y) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function noise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.3, y * 2.3) * 0.3 + noise(x * 5.1, y * 5.1) * 0.15;

function makeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEX;
  const g = canvas.getContext("2d");
  const rand = rng(2041);

  const RED = "#6a3731";
  const STEEL = "#66635d";

  const fill = (r, c, pad = 7) => {
    g.fillStyle = c;
    g.fillRect(r[0] - pad, r[1] - pad, r[2] + pad * 2, r[3] + pad * 2);
  };

  // soft round dab
  const dab = (x, y, rx, ry, rgb, a) => {
    g.save();
    g.translate(x, y);
    g.scale(rx, ry);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, `rgba(${rgb},${a})`);
    gr.addColorStop(0.55, `rgba(${rgb},${a * 0.6})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  };

  const within = (r, fn) => {
    g.save();
    g.beginPath();
    g.rect(r[0] - 6, r[1] - 6, r[2] + 12, r[3] + 12);
    g.clip();
    fn();
    g.restore();
  };

  // a pressed groove: a dark line with a light lip under it
  const groove = (x0, y0, x1, y1) => {
    const vert = Math.abs(x1 - x0) < Math.abs(y1 - y0);
    g.lineCap = "round";
    g.lineWidth = 2;
    g.strokeStyle = "rgba(25,14,12,0.55)";
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    g.strokeStyle = "rgba(190,150,135,0.22)";
    g.beginPath();
    g.moveTo(x0 + (vert ? 2 : 0), y0 + (vert ? 0 : 2));
    g.lineTo(x1 + (vert ? 2 : 0), y1 + (vert ? 0 : 2));
    g.stroke();
  };

  const bolt = (x, y, rad) => {
    dab(x, y + 2, rad * 1.7, rad * 1.7, "25,14,12", 0.45);
    g.fillStyle = "#57534e";
    g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
    dab(x - rad * 0.3, y - rad * 0.35, rad * 0.75, rad * 0.75, "160,155,145", 0.55);
  };

  fill([0, 0, TEX, TEX], RED, 0);

  // ----- cabinet walls
  const cr = CAB.r, cl = cr * Math.SQRT2; // one chamfer face per corner
  const front = CAB.x1 - CAB.x0 - 2 * cr, side = CAB.z1 - CAB.z0 - 2 * cr;
  const X = (strip, s) => R[strip][0] + s * SU;
  const Y = (y) => R.stripA[1] + (0.83 - y) * SV;
  const frontX = (x) => X("stripA", cl + (x - CAB.x0 - cr));
  const rightX = (z) => X("stripA", cl + front + cl + (CAB.z1 - cr - z));

  // top edge of the walls and the step over the pedals
  for (const s of ["stripA", "stripB"]) {
    groove(R[s][0], Y(0.772), R[s][0] + R[s][2], Y(0.772));
    g.fillStyle = "rgba(30,16,14,0.22)";
    g.fillRect(R[s][0] - 6, Y(0.262), R[s][2] + 12, Y(0.22) - Y(0.262));
  }

  // front: pedal slots
  for (const x of [-0.25, -0.1, 0.05]) {
    const px = frontX(x);
    g.fillStyle = "rgba(160,120,108,0.35)";
    g.fillRect(px - 13, Y(0.178), 26, Y(0.062) - Y(0.178) + 2);
    g.fillStyle = "#261a18";
    g.fillRect(px - 10, Y(0.172), 20, Y(0.066) - Y(0.172));
  }

  // front: rating plate with invented plain words, drawn square in metres
  {
    const w = 164, h = 90;
    g.save();
    g.translate(Math.round(frontX(-0.1)), Math.round(Y(0.6)));
    g.scale(SU / SV, 1);
    dab(0, 3, w * 0.7, h * 0.78, "30,16,14", 0.2);
    g.fillStyle = "#948c78";
    g.fillRect(-w / 2, -h / 2, w, h);
    g.strokeStyle = "rgba(45,38,32,0.7)";
    g.lineWidth = 2;
    g.strokeRect(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8);
    g.fillStyle = "#24201c";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "bold 22px Arial, sans-serif";
    g.fillText("RIM 10\u201322 IN", 0, -24);
    g.fillRect(-w / 2 + 12, -9, w - 24, 2);
    g.font = "17px Arial, sans-serif";
    g.fillText("AIR 8\u201310 BAR", 0, 7);
    g.fillText("MAX 60 KG", 0, 29);
    for (const dx of [-1, 1]) for (const dy of [-1, 1]) bolt(dx * (w / 2 + 8), dy * (h / 2 - 9), 3.5);
    for (let i = 0; i < 22; i++) dab(-w / 2 + rand() * w, h / 2 - rand() * 12, 6 + rand() * 14, 3 + rand() * 5, "80,65,50", 0.08);
    g.restore();
  }

  // front: a shallow service panel under the plate
  {
    const x0 = frontX(-0.33), x1 = frontX(0.13), y0 = Y(0.47), y1 = Y(0.31);
    groove(x0, y0, x1, y0); groove(x0, y1, x1, y1);
    groove(x0, y0, x0, y1); groove(x1, y0, x1, y1);
    for (const x of [x0 + 11, x1 - 11]) for (const y of [y0 + 11, y1 - 11]) bolt(x, y, 4);
  }

  // right side: bolts for the breaker pivot and pad seat
  for (const [z, y] of [[-0.335, 0.5], [-0.245, 0.5], [-0.335, 0.34], [-0.245, 0.34]]) bolt(rightX(z), Y(y), 4.5);

  // the dent: a soft shade in the hollow, a faint scuff on its lower lip
  dab(rightX(-0.14), Y(0.585), 46, 56, "30,15,12", 0.2);
  dab(rightX(-0.13), Y(0.53), 30, 20, "165,130,115", 0.16);

  // left side: louvres
  {
    const backLen = front + cl;
    const lx = (z) => X("stripB", backLen + (z - CAB.z0 - cr));
    for (let i = 0; i < 6; i++) {
      const y = Y(0.66 - i * 0.033);
      g.lineCap = "round";
      g.strokeStyle = "rgba(25,13,11,0.7)";
      g.lineWidth = 5;
      g.beginPath(); g.moveTo(lx(-0.2), y); g.lineTo(lx(0.05), y); g.stroke();
      g.strokeStyle = "rgba(180,140,125,0.28)";
      g.lineWidth = 2;
      g.beginPath(); g.moveTo(lx(-0.2), y + 4); g.lineTo(lx(0.05), y + 4); g.stroke();
    }
  }

  // ----- cabinet top: dust, a dark ring under the table
  fill(R.cabTop, RED);
  within(R.cabTop, () => {
    const [x, y, w, h] = R.cabTop;
    dab(x + w / 2, y + h / 2, 90, 90, "25,14,12", 0.45);
    for (let i = 0; i < 60; i++) dab(x + rand() * w, y + rand() * h, 16 + rand() * 30, 14 + rand() * 24, "150,142,128", 0.045);
  });

  // ----- turntable top
  fill(R.disc, STEEL);
  within(R.disc, () => {
    const [x, y, w] = R.disc;
    const cx = x + w / 2, cy = y + w / 2, k = (w / 2) / TABLE.r;
    const ring = (rad, width, style) => {
      g.strokeStyle = style; g.lineWidth = width;
      g.beginPath(); g.arc(cx, cy, rad * k, 0, Math.PI * 2); g.stroke();
    };
    // hub cover, painted
    dab(cx + 1, cy + 3, 0.085 * k, 0.085 * k, "25,23,21", 0.45);
    g.fillStyle = "#57554f";
    g.beginPath(); g.arc(cx, cy, 0.064 * k, 0, Math.PI * 2); g.fill();
    ring(0.062, 2, "rgba(175,170,160,0.4)");
    bolt(cx, cy, 6);
    // turned steps
    ring(0.105, 2, "rgba(30,28,26,0.4)");
    ring(0.11, 2, "rgba(175,170,160,0.22)");
    ring(0.272, 2, "rgba(30,28,26,0.3)");
    ring(0.276, 1.5, "rgba(175,170,160,0.18)");
    // rubbed rim: a soft paler band, uneven round the table
    const gr = g.createRadialGradient(cx, cy, 0.25 * k, cx, cy, TABLE.r * k);
    gr.addColorStop(0, "rgba(160,155,143,0)");
    gr.addColorStop(1, "rgba(160,155,143,0.34)");
    g.fillStyle = gr;
    g.fillRect(x, y, w, w);
    for (let i = 0; i < 90; i++) {
      const a = rand() * Math.PI * 2, rr = (0.285 + rand() * 0.02) * k;
      dab(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 8 + rand() * 12, 8 + rand() * 12, "158,153,142", 0.06);
    }
    // the four jaw slots
    for (const deg of JAW_ANGLES) {
      g.save();
      g.translate(cx, cy);
      // canvas x = local x, canvas y = local z
      const a = (deg * Math.PI) / 180;
      g.rotate(Math.atan2(Math.cos(a), Math.sin(a)));
      g.lineCap = "round";
      g.strokeStyle = "rgba(172,167,155,0.55)"; g.lineWidth = 25;
      g.beginPath(); g.moveTo(0.125 * k, 0); g.lineTo(0.27 * k, 0); g.stroke();
      g.strokeStyle = "#282624"; g.lineWidth = 18;
      g.beginPath(); g.moveTo(0.125 * k, 0); g.lineTo(0.27 * k, 0); g.stroke();
      g.restore();
    }
    // dust in the middle
    dab(cx, cy, 70, 70, "150,142,128", 0.1);
  });

  // turntable edge
  fill(R.rim, "#605d57");
  within(R.rim, () => {
    const [x, y, w, h] = R.rim;
    const gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, "rgba(162,157,145,0.55)");
    gr.addColorStop(0.32, "rgba(162,157,145,0.12)");
    gr.addColorStop(0.75, "rgba(30,28,26,0)");
    gr.addColorStop(1, "rgba(30,28,26,0.35)");
    g.fillStyle = gr;
    g.fillRect(x - 6, y, w + 12, h);
    for (let i = 0; i < 90; i++) dab(x + rand() * w, y + 4 + rand() * 10, 10 + rand() * 26, 4 + rand() * 5, "158,153,142", 0.1);
    g.fillStyle = "rgba(30,28,26,0.35)";
    g.fillRect(x - 6, y + h * 0.58, w + 12, 2);
  });

  // ----- bare steel parts
  fill(R.steel, STEEL);
  fill(R.tool, "#58564f");

  // ----- painted parts
  fill(R.red, RED);
  fill(R.post, RED);
  within(R.post, () => {
    const [x, y, w, h] = R.post;
    // post: u runs up the height, v round the four faces
    for (const u of [0.045, 0.1]) for (let f = 0; f < 4; f++) bolt(x + w * u, y + h * (f + 0.5) / 4, 4);
    groove(x + w * 0.56, y - 4, x + w * 0.56, y + h + 4);
    // grease creeping down from the pivot
    const gr = g.createLinearGradient(x + w * 0.86, 0, x + w, 0);
    gr.addColorStop(0, "rgba(28,22,18,0)");
    gr.addColorStop(1, "rgba(28,22,18,0.6)");
    g.fillStyle = gr;
    g.fillRect(x + w * 0.86, y - 6, w * 0.15, h + 12);
  });

  fill(R.arm, RED);
  within(R.arm, () => {
    const [x, y, w, h] = R.arm;
    const gr = g.createLinearGradient(x, 0, x + w * 0.62, 0);
    gr.addColorStop(0, "rgba(28,22,18,0.78)");
    gr.addColorStop(0.35, "rgba(28,22,18,0.55)");
    gr.addColorStop(1, "rgba(28,22,18,0)");
    g.fillStyle = gr;
    g.fillRect(x - 6, y - 6, w * 0.62 + 6, h + 12);
    for (let i = 0; i < 40; i++) dab(x + rand() * w * 0.4, y + rand() * h, 8 + rand() * 18, 8 + rand() * 14, "28,22,18", 0.1);
  });

  fill(R.grease, "#4a302a");
  within(R.grease, () => {
    const [x, y, w, h] = R.grease;
    for (let i = 0; i < 50; i++) dab(x + rand() * w, y + rand() * h, 10 + rand() * 24, 8 + rand() * 18, "26,21,18", 0.14);
  });

  // ----- rubber pad with pressed ribs
  fill(R.rubber, "#2d2c2b");
  within(R.rubber, () => {
    const [x, y, w, h] = R.rubber;
    for (let i = 1; i < 9; i++) {
      const yy = y + (h * i) / 9;
      g.fillStyle = "rgba(0,0,0,0.5)";
      g.fillRect(x + 9, yy - 3, w - 18, 5);
      g.fillStyle = "rgba(150,146,138,0.2)";
      g.fillRect(x + 9, yy + 2, w - 18, 3);
    }
  });

  // ----- pedal tread
  fill(R.tread, "#55524d");
  within(R.tread, () => {
    const [x, y, w, h] = R.tread;
    for (let i = 0; i < 7; i++) {
      const yy = y + 14 + i * 19;
      g.fillStyle = "rgba(20,19,18,0.55)";
      g.fillRect(x + 6, yy, w - 12, 6);
      g.fillStyle = "rgba(170,165,152,0.3)";
      g.fillRect(x + 6, yy + 6, w - 12, 3);
    }
  });

  // ----- coil spring
  fill(R.spring, "#34322f");
  within(R.spring, () => {
    const [x, y, w, h] = R.spring;
    for (let i = -1; i < 7; i++) {
      const yy = y + i * 14 + 4;
      g.lineWidth = 7;
      g.strokeStyle = "#716e67";
      g.beginPath(); g.moveTo(x - 6, yy + 1); g.lineTo(x + w + 6, yy + 7); g.stroke();
    }
  });

  fill(R.dark, "#2a1f1c");

  // ----- grain, slow unevenness and the rust along the cabinet's foot
  const cornerL = cl / 2, cornerR = cl + front + cl / 2;
  const img = g.getImageData(0, 0, TEX, TEX);
  const d = img.data;
  const inStrip = (px, py) => {
    if (py > R.stripA[1] + R.stripA[3] + 7) return -1;
    if (px < 516) return (px - R.stripA[0]) / SU;
    return (px - R.stripB[0]) / SU + 7.3; // a different run of noise
  };
  for (let py = 0; py < TEX; py++) {
    for (let px = 0; px < TEX; px++) {
      const i = (py * TEX + px) * 4;
      let r = d[i], gg = d[i + 1], b = d[i + 2];
      const s = inStrip(px, py);
      if (s !== -1) {
        const y = 0.83 - (py - R.stripA[1]) / SV;
        if (y < 0.22) {
          // one continuous soft band, its height wandering along the wall
          const big = fbm(s * 6.5, 3.1);
          const h = 0.05 + 0.085 * Math.max(0, big - 0.28);
          const edge = y - h - (fbm(px / 13, py / 13) - 0.5) * 0.06 - (fbm(px / 4, py / 4) - 0.5) * 0.02;
          let a = Math.min(1, Math.max(0, 0.5 - edge / 0.055));
          // a faint stain reaching above it
          a = Math.max(a, 0.34 * Math.max(0, 1 - (y - h) / 0.07) * fbm(px / 9, py / 26));
          if (a > 0) {
            const t = fbm(px / 17 + 40, py / 17);
            const pit = noise(px / 2.2, py / 2.2) > 0.72 ? 0.87 : 1;
            const rr = (76 + 22 * t) * pit, rg = (59 + 15 * t) * pit, rb = (44 + 9 * t) * pit;
            const m = a * 0.95;
            r += (rr - r) * m; gg += (rg - gg) * m; b += (rb - b) * m;
          }
        }
        // paint rubbed thin down the two front corners, dull steel under it
        if (px < 516 && y > 0.075 && y < 0.8) {
          const dist = Math.min(Math.abs(s - cornerL), Math.abs(s - cornerR)) + (fbm(px / 5, py / 7) - 0.5) * 0.022;
          const along = fbm(py / 41, s > 0.3 ? 9.5 : 2.5);
          const a = Math.min(1, Math.max(0, 1.35 - dist / 0.013)) * Math.min(1, Math.max(0.3, (along - 0.25) * 2.6));
          if (a > 0) {
            const m = a * 0.7;
            r += (104 - r) * m; gg += (97 - gg) * m; b += (90 - b) * m;
          }
        }
      }
      const grain = (noise(px / 1.7, py / 1.7) - 0.5) * 0.11;
      const slow = (fbm(px / 58, py / 58) - 0.5) * 0.15;
      const k = 1 + grain + slow;
      d[i] = r * k;
      d[i + 1] = gg * k;
      d[i + 2] = b * k;
    }
  }
  g.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------------------------------------------------------------- geometry

const uvPx = (px, py) => [px / TEX, 1 - py / TEX];
const inR = (name, s, t) => {
  const r = R[name];
  return uvPx(r[0] + s * r[2], r[1] + t * r[3]);
};

// A part is a list of triangles: { p: [3 points], uv: [3 uvs] }.
const tri = (part, a, b, c, ua, ub, uc) => part.push({ p: [a, b, c], uv: [ua, ub, uc] });

function newell(ring) {
  const n = V(0, 0, 0);
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    n.x += (a.y - b.y) * (a.z + b.z);
    n.y += (a.z - b.z) * (a.x + b.x);
    n.z += (a.x - b.x) * (a.y + b.y);
  }
  return n.normalize();
}

function cap(part, ring, dir, uvf) {
  const n = newell(ring);
  const u = Math.abs(n.y) < 0.9 ? V(0, 1, 0).cross(n).normalize() : V(1, 0, 0).cross(n).normalize();
  const v = n.clone().cross(u);
  const flat = ring.map((p) => new THREE.Vector2(p.dot(u), p.dot(v)));
  const want = n.clone().multiplyScalar(dir);
  for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(flat, [])) {
    let a = ring[i], b = ring[j], c = ring[k];
    if (b.clone().sub(a).cross(c.clone().sub(a)).dot(want) < 0) [b, c] = [c, b];
    tri(part, a, b, c, uvf(a), uvf(b), uvf(c));
  }
}

// Skin a run of rings. side(i, j, p) gives uvs; j may equal the ring length.
function loft(rings, side, opts = {}) {
  const part = [];
  const n = rings[0].length;
  for (let i = 0; i < rings.length - 1; i++) {
    for (let j = 0; j < n; j++) {
      if (opts.skip && opts.skip(i, j)) continue;
      const a = rings[i][j], b = rings[i][(j + 1) % n], c = rings[i + 1][(j + 1) % n], d = rings[i + 1][j];
      const ua = side(i, j, a), ub = side(i, j + 1, b), uc = side(i + 1, j + 1, c), ud = side(i + 1, j, d);
      tri(part, a, b, c, ua, ub, uc);
      tri(part, a, c, d, ua, uc, ud);
    }
  }
  if (opts.start) cap(part, rings[0], -1, opts.start);
  if (opts.end) cap(part, rings[rings.length - 1], 1, opts.end);
  return part;
}

// Turn a closed part the right way out.
function outward(part) {
  const c = V(0, 0, 0);
  for (const t of part) for (const p of t.p) c.add(p);
  c.divideScalar(part.length * 3);
  let vol = 0;
  for (const { p } of part) vol += p[0].clone().sub(c).dot(p[1].clone().sub(c).cross(p[2].clone().sub(c)));
  if (vol < 0) for (const t of part) {
    [t.p[1], t.p[2]] = [t.p[2], t.p[1]];
    [t.uv[1], t.uv[2]] = [t.uv[2], t.uv[1]];
  }
  return part;
}

// Flat mapping by the triangle's facing, into a plain area of the atlas.
function boxUV(part, name, scale = 300) {
  const bb = new THREE.Box3();
  for (const t of part) for (const p of t.p) bb.expandByPoint(p);
  const r = R[name];
  const size = bb.getSize(V(0, 0, 0));
  const k = Math.min(scale, (r[2] - 2) / Math.max(size.x, size.z, 1e-3), (r[3] - 2) / Math.max(size.y, size.z, 1e-3));
  for (const t of part) {
    const n = t.p[1].clone().sub(t.p[0]).cross(t.p[2].clone().sub(t.p[0]));
    const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
    t.uv = t.p.map((p) => {
      let a, b;
      if (ay >= ax && ay >= az) { a = p.x - bb.min.x; b = p.z - bb.min.z; }
      else if (ax >= az) { a = p.z - bb.min.z; b = bb.max.y - p.y; }
      else { a = p.x - bb.min.x; b = bb.max.y - p.y; }
      return uvPx(r[0] + 1 + a * k, r[1] + 1 + b * k);
    });
  }
  return part;
}

const none = () => [0, 0];

function ringAround(center, axis, radius, n, start = 0, ref = null) {
  const a = axis.clone().normalize();
  const u = ref ? ref.clone() : Math.abs(a.y) < 0.9 ? V(0, 1, 0).cross(a) : V(1, 0, 0).cross(a);
  u.addScaledVector(a, -u.dot(a)).normalize();
  const v = a.clone().cross(u);
  return Array.from({ length: n }, (_, i) => {
    const t = start + (i / n) * Math.PI * 2;
    return center.clone().addScaledVector(u, Math.cos(t) * radius).addScaledVector(v, Math.sin(t) * radius);
  });
}

// Sweep a cross-section (list of [side, up]) along points, keeping one frame.
function sweep(points, section, side, opts) {
  const rings = points.map((p, i) => {
    const tan = points[Math.min(i + 1, points.length - 1)].clone().sub(points[Math.max(i - 1, 0)]).normalize();
    const up0 = opts.up || V(0, 1, 0);
    const s = up0.clone().cross(tan).normalize();
    const up = tan.clone().cross(s).normalize();
    return section.map(([a, b]) => p.clone().addScaledVector(s, a).addScaledVector(up, b));
  });
  return loft(rings, side || none, opts);
}

const chamfered = (w, h, c) => [
  [w / 2 - c, -h / 2], [w / 2, -h / 2 + c], [w / 2, h / 2 - c], [w / 2 - c, h / 2],
  [-w / 2 + c, h / 2], [-w / 2, h / 2 - c], [-w / 2, -h / 2 + c], [-w / 2 + c, -h / 2],
];

function cylinder(a, b, r, n, name, opts = {}) {
  const axis = b.clone().sub(a);
  const part = outward(loft([ringAround(a, axis, r, n), ringAround(b, axis, opts.r2 ?? r, n)], none, {
    start: opts.open0 ? null : none,
    end: opts.open1 ? null : none,
  }));
  return boxUV(part, name, opts.scale);
}

// ---------------------------------------------------------------- the machine

export default function make() {
  const texture = makeTexture();
  const material = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.72, metalness: 0.18 });
  const meshes = new Map(); // name -> list of [part, crease in degrees]
  const add = (name, part, crease = 40) => {
    if (!meshes.has(name)) meshes.set(name, []);
    meshes.get(name).push([part, crease]);
  };

  // ----- cabinet: rounded plan, stepped back over the pedals, bevelled top
  {
    const { x0, x1, z0, z1, r, recess } = CAB;
    const ring = (y, zf, inset) => {
      const a = x0 + inset, b = x1 - inset, c = z0 + inset, d = zf - inset;
      return [
        V(a, y, d - r), V(a + r, y, d), V(b - r, y, d), V(b, y, d - r),
        V(b, y, c + r), V(b - r, y, c), V(a + r, y, c), V(a, y, c + r),
      ];
    };
    const rings = [
      ring(0, recess, 0),
      ring(0.22, recess, 0),
      ring(0.262, z1, 0),
      ring(0.795, z1, 0),
      ring(CAB.top, z1, 0.022),
    ];
    // distance round the wall, per corner of the plan
    const cl = r * Math.SQRT2;
    const fr = x1 - x0 - 2 * r, sd = z1 - z0 - 2 * r;
    const steps = [cl, fr, cl, sd, cl, fr, cl, sd];
    const at = [0];
    for (const s of steps) at.push(at[at.length - 1] + s);

    let strip = "stripA";
    const uvAt = (j, y) => {
      const s = strip === "stripA" ? at[j] : at[j] - at[5];
      return uvPx(R[strip][0] + s * SU, R[strip][1] + (0.83 - y) * SV);
    };
    const wall = (which, lo, hi) => {
      strip = which;
      return loft(rings, (i, j, p) => uvAt(j, p.y), {
        skip: (i, j) => j < lo || j >= hi || (i === 2 && j === 3),
      });
    };
    const body = wall("stripA", 0, 5).concat(wall("stripB", 5, 8));
    const topUV = (p) => inR("cabTop", (p.x - x0) / (x1 - x0), (p.z - z0) / (z1 - z0));
    cap(body, rings[rings.length - 1], 1, topUV);
    cap(body, rings[0], -1, () => inR("dark", 0.5, 0.5));
    // the loft winds counter-clockwise about +Y, so it already faces out
    add("cabinet", body, 50);

    // right side panel with a dent knocked into it
    strip = "stripA";
    const sideUV = (p) => {
      const s = at[3] + (z1 - r - p.z);
      return uvPx(R.stripA[0] + s * SU, R.stripA[1] + (0.83 - p.y) * SV);
    };
    const P = (z, y, dx = 0) => V(x1 - dx, y, z);
    const c0 = P(z1 - r, 0.262), c1 = P(z0 + r, 0.262), c2 = P(z0 + r, 0.795), c3 = P(z1 - r, 0.795);
    // dent outline, then its deepest crease
    const h0 = P(-0.03, 0.47), h1 = P(-0.2, 0.455), h2 = P(-0.285, 0.57), h3 = P(-0.23, 0.715), h4 = P(-0.075, 0.73), h5 = P(-0.015, 0.615);
    const m0 = P(-0.115, 0.555, 0.04), m1 = P(-0.175, 0.625, 0.032);
    const list = [
      [c0, c1, h1], [c0, h1, h0], [c1, h2, h1], [c1, c2, h2], [c2, h3, h2], [c2, c3, h4], [c2, h4, h3],
      [c3, h5, h4], [c3, c0, h5], [c0, h0, h5],
      [h0, h1, m0], [h1, h2, m1], [h1, m1, m0], [h2, h3, m1], [h3, h4, m1], [h4, m0, m1], [h4, h5, m0], [h5, h0, m0],
    ];
    const dent = [];
    for (let [a, b, c] of list) {
      if (b.clone().sub(a).cross(c.clone().sub(a)).x < 0) [b, c] = [c, b];
      tri(dent, a, b, c, sideUV(a), sideUV(b), sideUV(c));
    }
    add("cabinet", dent, 8);
  }

  // ----- turntable on its short neck
  {
    const N = 18;
    const ring = (y, r, n = N) => Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      return V(TABLE.x + Math.sin(a) * r, y, TABLE.z + Math.cos(a) * r);
    });
    const discUV = (p) => inR("disc", 0.5 + (p.x - TABLE.x) / (2 * TABLE.r), 0.5 + (p.z - TABLE.z) / (2 * TABLE.r));
    const rings = [ring(0.866, TABLE.r), ring(0.916, TABLE.r), ring(TABLE.y, 0.296)];
    const v = [1, 0.25, 0];
    const disc = loft(rings, (i, j) => inR("rim", j / N, v[i]), { end: discUV });
    cap(disc, rings[0], -1, () => inR("dark", 0.5, 0.5));
    add("turntable", disc, 35);
    add("turntable", boxUV(loft([ring(0.815, 0.11, 6), ring(0.868, 0.11, 6)], none), "dark"), 50);
  }

  // ----- clamp jaws: one is gone, its carriage stud left in the slot
  {
    // side outline: (outward from centre, up)
    const shape = [[-0.06, 0], [0.056, 0], [0.056, 0.064], [0.032, 0.09], [-0.022, 0.09], [0.004, 0.056], [0.004, 0.032], [-0.06, 0.028]];
    let n = 0;
    for (const deg of JAW_ANGLES) {
      const a = (deg * Math.PI) / 180;
      const out = V(Math.sin(a), 0, Math.cos(a));
      const across = V(Math.cos(a), 0, -Math.sin(a));
      const at = (rad, y, w) => V(TABLE.x, TABLE.y + y, TABLE.z).addScaledVector(out, rad).addScaledVector(across, w);
      if (deg === LOST_JAW) {
        const stud = loft(
          [
            [at(0.19, 0, -0.022), at(0.23, 0, -0.022), at(0.23, 0, 0.022), at(0.19, 0, 0.022)],
            [at(0.193, 0.016, -0.017), at(0.228, 0.01, -0.017), at(0.228, 0.013, 0.017), at(0.193, 0.02, 0.017)],
          ],
          none, { end: none },
        );
        add("turntable", boxUV(outward(stud), "dark"), 20);
        continue;
      }
      const rings = [-0.036, 0.036].map((w) => shape.map(([r, y]) => at(0.218 + r, y, w)));
      const jaw = outward(loft(rings, none, { start: none, end: none, skip: (i, j) => j === 0 }));
      add("jaw_" + ++n, boxUV(jaw, "tool"), 25);
    }
  }

  // ----- square post at the back
  const POST = { x: -0.1, z: -0.445 };
  {
    const sec = chamfered(0.11, 0.11, 0.014);
    const ring = (y) => sec.map(([a, b]) => V(POST.x + a, y, POST.z - b));
    const lens = [0];
    sec.forEach((p, i) => {
      const q = sec[(i + 1) % sec.length];
      lens.push(lens[i] + Math.hypot(q[0] - p[0], q[1] - p[1]));
    });
    const y0 = 0.18, y1 = 1.49;
    const post = outward(loft([ring(y0), ring(y1)], (i, j) => inR("post", i, lens[j] / lens[sec.length]), {
      start: () => inR("dark", 0.5, 0.5),
    }));
    add("post", post, 50);
  }

  // ----- swing arm on its greasy pivot, carrying the bar housing
  const BAR = V(0.045, 1.52, -0.07);
  const PIV = V(POST.x, 1.52, POST.z);
  {
    const greaseUV = (p) => inR("grease", 0.5 + (p.x - PIV.x) * 3.5, 0.5 + (p.y - 1.53) * 5 + (p.z - PIV.z) * 2);
    const collar = loft(
      [1.49, 1.577].map((y) => ringAround(V(PIV.x, y, PIV.z), V(0, 1, 0), 0.077, 10)),
      none, { start: none, end: none },
    );
    outward(collar);
    for (const t of collar) t.uv = t.p.map(greaseUV);
    add("swing_arm", collar, 40);
    add("swing_arm", cylinder(V(PIV.x, 1.577, PIV.z), V(PIV.x, 1.607, PIV.z), 0.027, 6, "tool", { open0: true }), 45);

    const dir = BAR.clone().sub(PIV).normalize();
    const a = PIV.clone().addScaledVector(dir, 0.05);
    const b = BAR.clone().addScaledVector(dir, -0.045);
    const sec = chamfered(0.085, 0.074, 0.014);
    const lens = [0];
    sec.forEach((p, i) => {
      const q = sec[(i + 1) % sec.length];
      lens.push(lens[i] + Math.hypot(q[0] - p[0], q[1] - p[1]));
    });
    const arm = outward(sweep([a, b], sec, (i, j) => inR("arm", i, lens[j] / lens[sec.length]), {}));
    add("swing_arm", arm, 50);

    // housing round the hex bar, square to the arm
    const s = V(0, 1, 0).cross(dir).normalize();
    const house = chamfered(0.112, 0.112, 0.022);
    const hr = (y) => house.map(([p, q]) => V(BAR.x, y, BAR.z).addScaledVector(s, p).addScaledVector(dir, q));
    const housing = outward(loft([hr(1.455), hr(1.585)], none, { start: none, end: none }));
    add("swing_arm", boxUV(housing, "red"), 50);

    // locking lever with its knob
    const l0 = V(BAR.x + 0.045, 1.535, BAR.z + 0.02);
    const l1 = V(BAR.x + 0.14, 1.575, BAR.z + 0.085);
    add("lock_lever", cylinder(l0, l1, 0.012, 4, "steel", { open0: true, open1: true }), 70);
    const d = l1.clone().sub(l0).normalize();
    const knob = loft(
      [[-0.004, 0.028], [0.046, 0.022]].map(([t, r]) => ringAround(l1.clone().addScaledVector(d, t), d, r, 8)),
      none, { start: none, end: none },
    );
    add("lock_lever", boxUV(outward(knob), "rubber", 600), 50);
  }

  // ----- hex bar, spring, cap and duck-bill head
  {
    const up = V(0, 1, 0);
    const hex = (y0, y1, opts) => cylinder(V(BAR.x, y0, BAR.z), V(BAR.x, y1, BAR.z), 0.029, 6, "steel", opts);
    add("mounting_bar", hex(1.085, 1.455, { open0: true, open1: true }), 30);
    const sp = loft(
      [1.585, 1.71].map((y) => ringAround(V(BAR.x, y, BAR.z), up, 0.043, 10)),
      (i, j) => inR("spring", j / 10, 1 - i), {},
    );
    add("mounting_bar", sp, 45);
    const capr = loft(
      [[1.708, 0.049], [1.75, 0.043]].map(([y, r]) => ringAround(V(BAR.x, y, BAR.z), up, r, 10)),
      none, { start: none, end: none },
    );
    add("mounting_bar", boxUV(outward(capr), "tool"), 40);

    // duck-bill head: side outline drawn facing the viewer
    const shape = [
      [-0.034, 1.092], [-0.076, 1.024], [-0.12, 0.992], [-0.132, 0.97], [-0.118, 0.956],
      [-0.085, 0.965], [-0.045, 0.99], [-0.012, 0.975], [0.03, 0.962], [0.052, 0.982], [0.034, 1.092],
    ];
    const half = (x) => (x < -0.09 ? 0.019 : 0.031);
    const ring = (s) => shape.map(([x, y]) => V(BAR.x + x, y, BAR.z + s * half(x)));
    const head = outward(loft([ring(-1), ring(1)], none, { start: none, end: none }));
    add("mounting_head", boxUV(head, "tool", 600), 40);
  }

  // ----- foot pedals: the left one has snapped off
  {
    const ringZ = (x, y, z, w, h) => [V(x - w / 2, y - h / 2, z), V(x + w / 2, y - h / 2, z), V(x + w / 2, y + h / 2, z), V(x - w / 2, y + h / 2, z)];
    const make1 = (name, x, drop) => {
      const rings = [
        ringZ(x, 0.125, 0.186, 0.03, 0.03),
        ringZ(x, 0.11 - drop * 0.6, 0.31, 0.03, 0.028),
        ringZ(x, 0.107 - drop * 0.65, 0.328, 0.098, 0.024),
        ringZ(x, 0.132 - drop, 0.425, 0.098, 0.024),
      ];
      const p = outward(loft(rings, none, { end: none }));
      boxUV(p, "tool", 500);
      // ribbed tread on the foot plate
      const y0 = 0.107 - drop * 0.65;
      for (const t of p) {
        const n = t.p[1].clone().sub(t.p[0]).cross(t.p[2].clone().sub(t.p[0])).normalize();
        if (n.y > 0.7 && t.p.every((q) => q.z > 0.32 && q.y > y0)) {
          t.uv = t.p.map((q) => inR("tread", (q.x - x) / 0.098 + 0.5, (q.z - 0.328) / 0.097));
        }
      }
      add(name, p, 35);
    };
    make1("pedal_middle", -0.1, 0.028);
    make1("pedal_right", 0.05, 0);
    // stump of the snapped one, its end torn on a slant
    const x = -0.25;
    const end = [V(x - 0.015, 0.108, 0.214), V(x + 0.015, 0.108, 0.232), V(x + 0.015, 0.136, 0.224), V(x - 0.015, 0.136, 0.205)];
    const stump = outward(loft([ringZ(x, 0.123, 0.186, 0.03, 0.03), end], none, { end: none }));
    add("pedal_stump", boxUV(stump, "steel"), 20);
  }

  // ----- black rubber pad on the right side
  {
    const sec = chamfered(0.23, 0.43, 0.035);
    const ring = (x, k) => sec.map(([a, b]) => V(x, 0.47 + b * (1 - k * 0.6), 0.093 - a * (1 - k)));
    const rings = [ring(CAB.x1, 0), ring(CAB.x1 + 0.035, 0.08)];
    const uv = (p) => inR("rubber", (0.208 - p.z) / 0.23, (0.685 - p.y) / 0.43);
    const pad = outward(loft(rings, (i, j, p) => uv(p), { end: uv }));
    add("side_pad", pad, 40);
  }

  // ----- bead breaker: hinge, curved arm, shovel, grip and air ram
  {
    // hinge lugs and pin at the back right
    const lug = (y) => {
      const ring = (x) => [V(x, y - 0.05, -0.33), V(x, y - 0.05, -0.25), V(x, y + 0.05, -0.25), V(x, y + 0.05, -0.33)];
      const end = [V(0.31, y - 0.038, -0.315), V(0.31, y - 0.038, -0.265), V(0.31, y + 0.038, -0.265), V(0.31, y + 0.038, -0.315)];
      return boxUV(outward(loft([ring(CAB.x1), end], none, { end: none })), "red");
    };
    add("cabinet", lug(0.42), 30);
    add("cabinet", cylinder(V(0.298, 0.35, -0.29), V(0.298, 0.494, -0.29), 0.018, 6, "tool"), 45);

    const curve = new THREE.CatmullRomCurve3([
      V(0.298, 0.42, -0.29), V(0.415, 0.42, -0.21), V(0.5, 0.425, -0.065), V(0.515, 0.44, 0.09), V(0.47, 0.458, 0.235),
    ]);
    const pts = curve.getPoints(6);
    const bar = [[0.027, -0.022], [0.027, 0.022], [0, 0.04], [-0.027, 0.022], [-0.027, -0.022], [0, -0.04]];
    const arm = outward(sweep(pts, bar, none, { start: none, end: none }));
    add("breaker_arm", boxUV(arm, "red", 320), 62);

    // hand grip carried on from the arm's end
    const g0 = pts[pts.length - 1].clone();
    const gd = V(-0.22, 0.32, 0.92).normalize();
    const grip = loft(
      [[-0.012, 0.031], [0.165, 0.025]].map(([t, r]) => ringAround(g0.clone().addScaledVector(gd, t), gd, r, 8)),
      none, { start: none, end: none },
    );
    add("breaker_arm", boxUV(outward(grip), "rubber", 500), 50);

    // shovel: a cupped blade, built as a plate with real thickness
    const rows = [
      // y, x, middle z, half length
      [0.505, 0.432, 0.1, 0.05],
      [0.44, 0.443, 0.098, 0.095],
      [0.31, 0.398, 0.095, 0.104],
      [0.225, 0.325, 0.095, 0.045],
    ];
    const cols = [-1, -0.42, 0.42, 1];
    const at = (i, j, t) => {
      const [y, x, z, h] = rows[i], u = cols[j];
      return V(x - u * u * 0.034 + t, y + (i === 0 ? 0 : u * u * 0.012), z + u * h);
    };
    const blade = [];
    const quad = (a, b, c, d, want) => {
      // wound to face the wanted way
      const n = b.clone().sub(a).cross(c.clone().sub(a)).add(c.clone().sub(a).cross(d.clone().sub(a)));
      if (n.dot(want) >= 0) { tri(blade, a, b, c, [0, 0], [0, 0], [0, 0]); tri(blade, a, c, d, [0, 0], [0, 0], [0, 0]); }
      else { tri(blade, a, c, b, [0, 0], [0, 0], [0, 0]); tri(blade, a, d, c, [0, 0], [0, 0], [0, 0]); }
    };
    const T = 0.016;
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < cols.length - 1; j++) {
      quad(at(i, j, T), at(i, j + 1, T), at(i + 1, j + 1, T), at(i + 1, j, T), V(1, 0, 0));
      quad(at(i, j, 0), at(i, j + 1, 0), at(i + 1, j + 1, 0), at(i + 1, j, 0), V(-1, 0, 0));
    }
    const last = rows.length - 1, lc = cols.length - 1;
    for (let j = 0; j < lc; j++) {
      quad(at(0, j, 0), at(0, j + 1, 0), at(0, j + 1, T), at(0, j, T), V(0, 1, 0));
      quad(at(last, j, 0), at(last, j + 1, 0), at(last, j + 1, T), at(last, j, T), V(0, -1, 0));
    }
    for (let i = 0; i < last; i++) {
      quad(at(i, 0, 0), at(i + 1, 0, 0), at(i + 1, 0, T), at(i, 0, T), V(0, 0, -1));
      quad(at(i, lc, 0), at(i + 1, lc, 0), at(i + 1, lc, T), at(i, lc, T), V(0, 0, 1));
    }
    add("breaker_shovel", boxUV(blade, "tool", 500), 45);
    // the stem it hangs from
    const stem = outward(sweep([V(0.445, 0.445, 0.095), V(0.505, 0.442, 0.095)], [[0.026, -0.023], [0.026, 0.023], [-0.026, 0.023], [-0.026, -0.023]], none, {}));
    add("breaker_shovel", boxUV(stem, "tool", 400), 30);

    // air ram pulling the arm in, behind the pad
    add("breaker_ram", cylinder(V(CAB.x1, 0.42, -0.075), V(0.352, 0.421, -0.075), 0.036, 8, "tool", { open0: true }), 40);
    add("breaker_ram", cylinder(V(0.352, 0.421, -0.075), V(0.492, 0.425, -0.075), 0.015, 4, "steel", { open0: true, open1: true }), 70);
  }

  // ----- turn the machine, centre it, and build the meshes
  const turn = new THREE.Matrix4().makeRotationY(THREE.MathUtils.degToRad(-15));
  const group = new THREE.Group();
  group.name = "tire_changer";
  const all = new THREE.Box3();
  for (const [name, parts] of meshes) {
    const pos = [], nor = [], uv = [];
    for (const [part, crease] of parts) {
      const limit = Math.cos(THREE.MathUtils.degToRad(crease));
      const key = (p) => `${Math.round(p.x * 1e5)},${Math.round(p.y * 1e5)},${Math.round(p.z * 1e5)}`;
      const faces = part.map((t) => {
        const n = t.p[1].clone().sub(t.p[0]).cross(t.p[2].clone().sub(t.p[0]));
        return { area: n, unit: n.clone().normalize() };
      });
      const shared = new Map();
      part.forEach((t, f) => t.p.forEach((p) => {
        const k = key(p);
        if (!shared.has(k)) shared.set(k, []);
        shared.get(k).push(f);
      }));
      // normals weighted by face size, so big flats stay flat beside bevels
      part.forEach((t, f) => t.p.forEach((p, c) => {
        const n = V(0, 0, 0);
        for (const o of shared.get(key(p))) if (faces[o].unit.dot(faces[f].unit) >= limit) n.add(faces[o].area);
        n.normalize();
        pos.push(p.x, p.y, p.z);
        nor.push(n.x, n.y, n.z);
        uv.push(t.uv[c][0], t.uv[c][1]);
      }));
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.applyMatrix4(turn);
    geo.computeBoundingBox();
    all.union(geo.boundingBox);
    const mesh = new THREE.Mesh(geo, material);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  const mid = all.getCenter(V(0, 0, 0));
  for (const mesh of group.children) mesh.geometry.translate(-mid.x, -all.min.y, -mid.z);
  return group;
}
