import * as THREE from "three";

// Over-ear headphones lying flat: cups on their rims at the front (+Z), band at the back.
// Built in millimetres, scaled to metres at the end. One 512 px atlas.

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const D = Math.PI / 180;
const S = 512;

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------------- texture ---------------- */

function valueNoise(seed) {
  const r = rng(seed);
  const T = Float32Array.from({ length: 4096 }, () => r());
  const at = (i, j) => T[((i & 63) << 6) | (j & 63)];
  return (x, y) => {
    const i = Math.floor(x), j = Math.floor(y);
    const fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = at(i, j) + (at(i + 1, j) - at(i, j)) * sx;
    const b = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * sx;
    return a + (b - a) * sy;
  };
}
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const wrap = (dx) => ((((dx + S / 2) % S) + S) % S) - S / 2;
const FOAM = [143, 130, 110]; // dull greyish tan, about #9c8c74 once lit

// atlas rows: [top, height]
const A = {
  bandOut: [0, 72],
  bandIn: [72, 80],
  cushL: [152, 72],
  cushR: [224, 72],
  back: [296, 32],
  shell: [328, 48],
  disc: [376, 112], // four 112 px squares
  arm: [488, 24],
};
const DISC = { faceL: 56, faceR: 168, dish: 280, plate: 392 }; // x centres
const DISC_R = 53;

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  const R = rng(41);

  const fill = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const dab = (x, y, r, rgb, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${rgb},${a})`);
    gr.addColorStop(0.55, `rgba(${rgb},${a * 0.6})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const clip = (x, y, w, h, fn) => {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); fn(); g.restore();
  };

  const N = valueNoise(5), M = valueNoise(9);
  // field(x, y) > 0 inside the patch; the noise makes its edge ragged
  function patch(y0, h, field, rgb = FOAM, alpha = 1, soft = 0.14, grain = 1) {
    const im = g.getImageData(0, y0, S, h);
    for (let j = 0; j < h; j++) {
      for (let x = 0; x < S; x++) {
        const y = y0 + j;
        const f = field(x, y);
        if (f < -0.7) continue;
        const d = f + (N(x / 10, y / 10) - 0.5) * 0.5 + (N(x / 4 + 17, y / 4) - 0.5) * 0.22;
        const a = smooth(-soft, soft, d) * alpha;
        if (a <= 0) continue;
        const crumb = ((M(x / 2.3, y / 2.3) - 0.5) * 34 + (M(x / 6, y / 6 + 31) - 0.5) * 20) * grain;
        const o = (j * S + x) * 4;
        for (let c = 0; c < 3; c++) im.data[o + c] += (rgb[c] + crumb - im.data[o + c]) * a;
      }
    }
    g.putImageData(im, 0, y0);
  }

  // bases
  fill("#333335", 0, A.bandOut[0], S, A.bandOut[1]);
  fill("#2e2d2e", 0, A.bandIn[0], S, A.bandIn[1]);
  fill("#302f30", 0, A.cushL[0], S, A.cushL[1] + A.cushR[1]);
  fill("#302f30", 0, A.back[0], S, A.back[1]);
  fill("#353537", 0, A.shell[0], S, A.shell[1]);
  fill("#353537", 0, A.disc[0], 224, A.disc[1]);
  fill("#232324", 224, A.disc[0], 112, A.disc[1]);
  fill("#2d2d2f", 336, A.disc[0], 176, A.disc[1]);
  fill("#8b8d8e", 0, A.arm[0], 256, A.arm[1]);
  fill("#222123", 256, A.arm[0], 128, A.arm[1]); // cord
  fill("#6f6255", 384, A.arm[0], 128, A.arm[1]); // cut cord end

  // slow soft unevenness
  for (const [y, h] of Object.values(A)) {
    clip(0, y, S, h, () => {
      for (let i = 0; i < 26; i++) {
        const light = R() < 0.5;
        dab(R() * S, y + R() * h, 18 + R() * 34, light ? "150,146,140" : "0,0,0", light ? 0.07 : 0.11);
      }
    });
  }

  /* --- band, outer face: padding seams only --- */
  {
    const [y, h] = A.bandOut;
    for (const yy of [y + 17, y + h - 17]) {
      fill("rgba(0,0,0,0.5)", 40, yy, S - 80, 2);
      fill("rgba(190,188,184,0.22)", 40, yy + 2, S - 80, 1);
    }
    for (const xx of [40, S - 42]) { // slider housings
      fill("rgba(0,0,0,0.55)", xx, y, 2, h);
      fill("rgba(190,188,184,0.25)", xx + 2, y, 1, h);
    }
  }

  /* --- band, inside: greasy grey-brown grime, heaviest over the crown --- */
  {
    const [y, h] = A.bandIn;
    const mid = y + h / 2;
    for (const xx of [40, S - 42]) {
      fill("rgba(0,0,0,0.55)", xx, y, 2, h);
      fill("rgba(190,188,184,0.22)", xx + 2, y, 1, h);
    }
    patch(y, h, (px, py) => 1 - Math.hypot((px - 232) / 78, (py - mid - 3 - Math.sin(px / 31) * 4) / 23),
      [104, 93, 76], 0.72, 0.34, 0.7);
    for (const yy of [y + 13, y + h - 14]) {
      fill("rgba(0,0,0,0.35)", 44, yy, S - 88, 2);
      fill("rgba(180,170,150,0.16)", 44, yy + 2, S - 88, 1);
    }
  }

  /* --- cushions: a seam, soft creases, and one flaked stretch each --- */
  function flake(row, th0, th1, seed) {
    const r = rng(seed);
    const [y, h] = row;
    const x0 = (th0 / 360) * S, x1 = (th1 / 360) * S;
    const cx = (x0 + x1) / 2, hw = (x1 - x0) / 2;
    const cy = y + h * 0.48;
    patch(y, h, (px, py) => {
      const t = wrap(px - cx) / hw;
      return 1 - Math.hypot(t, (py - cy - Math.sin(t * 4 + seed) * 5) / (h * (0.3 + 0.07 * Math.sin(t * 6 + seed))));
    });
    // hairline cracks thinning away from the ends of the patch
    for (let k = 0; k < 4; k++) {
      const dir = k % 2 ? 1 : -1;
      let px = cx + dir * hw * 0.8, py = cy + (k < 2 ? -1 : 1) * h * 0.1;
      const slope = (r() - 0.5) * 0.9;
      for (let i = 0; i < 9; i++) {
        const nx = px + dir * (3 + r() * 3), ny = py + slope * 4 + (r() - 0.5) * 3;
        for (const off of [0, S, -S]) {
          g.strokeStyle = `rgba(138,124,102,${0.85 * (1 - i / 10)})`;
          g.lineWidth = 1.8 * (1 - i / 11);
          g.beginPath(); g.moveTo(px + off, py); g.lineTo(nx + off, ny); g.stroke();
        }
        px = nx; py = ny;
      }
    }
  }
  for (const [row, seed] of [[A.cushL, 7], [A.cushR, 19]]) {
    const [y, h] = row;
    // welt seam near the base, soft highlight on the crest, creases
    fill("rgba(0,0,0,0.55)", 0, y + h * 0.17, S, 2);
    fill("rgba(180,176,170,0.2)", 0, y + h * 0.17 + 2, S, 1.5);
    const r = rng(seed * 3);
    for (let i = 0; i < 46; i++) {
      const x = r() * S, yy = y + h * (0.55 + r() * 0.4);
      for (let k = 0; k < 6; k++) dab(x + k * 0.8 * (r() - 0.3) * 3, yy + k * 2.2, 2.2 - k * 0.2, "0,0,0", 0.22);
    }
  }
  flake(A.cushL, 46, 132, 3);
  flake(A.cushR, 282, 362, 11);
  { // ragged foam along both edges and ends of the torn third
    const [y, h] = A.cushR;
    const mid = (((TEAR0 + TEAR1) / 2) / 360) * S, half = (((TEAR1 - TEAR0) / 2) / 360) * S;
    patch(y, h, (px, py) => {
      const dx = Math.abs(wrap(px - mid));
      const inside = Math.min(1, (half + 5 - dx) / 8);
      const edge = 1 - Math.min(py - y - 3, y + h - 3 - py) / 10;
      const ends = 1 - Math.abs(dx - half) / 8;
      return Math.min(inside, Math.max(edge, ends));
    });
  }

  /* --- torn underside of the flap: stale foam --- */
  {
    const [y, h] = A.back;
    patch(y, h, (px, py) => 1.5 - Math.abs(py - y - h / 2) / (h * 0.42));
  }

  /* --- cup shell: seam round the cup --- */
  {
    const [y, h] = A.shell;
    fill("rgba(0,0,0,0.6)", 0, y + 7, S, 2);
    fill("rgba(196,194,190,0.28)", 0, y + 9, S, 1.5);
    fill("rgba(196,194,190,0.14)", 0, y + h * 0.5, S, 1.5);
  }

  /* --- outer faces --- */
  const ring = (x, y, r) => {
    g.lineWidth = 2;
    g.strokeStyle = "rgba(0,0,0,0.6)";
    g.beginPath(); g.arc(x, y - 0.8, r, 0, 7); g.stroke();
    g.strokeStyle = "rgba(196,194,190,0.3)";
    g.beginPath(); g.arc(x, y + 1.2, r, 0, 7); g.stroke();
  };
  const dcy = A.disc[0] + 56;
  for (const [x, letter] of [[DISC.faceL, "L"], [DISC.faceR, "R"]]) {
    ring(x, dcy, 43);
    // pivot cap
    g.fillStyle = "#414143"; g.beginPath(); g.arc(x, dcy - 3, 13, 0, 7); g.fill();
    ring(x, dcy - 3, 13);
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = "rgba(168,166,160,0.82)";
    g.font = "bold 13px sans-serif";
    g.fillText("TALVEN", x, dcy + 23);
    g.font = "bold 14px sans-serif";
    g.fillText(letter, x, dcy - 28);
    for (let i = 0; i < 40; i++) dab(x - 24 + R() * 48, dcy + 18 + R() * 11, 1 + R() * 1.6, "53,53,55", 0.55);
  }

  /* --- thin cloth over the speaker --- */
  {
    const x = DISC.dish;
    for (let yy = -54; yy < 54; yy += 3) {
      for (let xx = -54; xx < 54; xx += 3) fill("rgba(150,146,140,0.17)", x + xx + ((yy / 3) & 1), dcy + yy, 1.5, 1.5);
    }
    dab(x, dcy, 26, "0,0,0", 0.45);
    ring(x, dcy, 16);
  }

  /* --- bare mount where the cushion came away: a ragged ring of old foam --- */
  {
    const x = DISC.plate;
    ring(x, dcy, 30);
    patch(A.disc[0], A.disc[1], (px, py) => {
      const rr = Math.hypot(px - x, py - dcy), a = Math.atan2(py - dcy, px - x);
      if (rr > 58) return -1;
      return 1 - Math.abs(rr - 42) / (4 + 2 * Math.sin(a * 3 + 1));
    }, FOAM, 0.75);
  }

  /* --- arm: brushed grey, size notches --- */
  {
    const [y, h] = A.arm;
    for (let i = 0; i < 130; i++) fill(R() < 0.5 ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.08)", R() * 230, y + R() * h, 10 + R() * 30, 1);
    for (let k = 0; k < 6; k++) {
      fill("rgba(0,0,0,0.55)", 40 + k * 16, y, 2, h);
      fill("rgba(255,255,255,0.35)", 42 + k * 16, y, 1.5, h);
    }
  }

  // fine grain over everything
  const img = g.getImageData(0, 0, S, S);
  const G = rng(97);
  const cell = new Float32Array(256 * 256);
  for (let i = 0; i < cell.length; i++) cell[i] = G() - 0.5;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const n = cell[((y >> 1) * 256 + (x >> 1))] * 7 + (G() - 0.5) * 5;
      const o = (y * S + x) * 4;
      img.data[o] += n; img.data[o + 1] += n; img.data[o + 2] += n;
    }
  }
  g.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

/* ---------------- mesh helpers ---------------- */

// A part is a list of triangles; each corner is {p, u:[px,py]}.
class Part {
  constructor(crease = 45) { this.t = []; this.crease = crease; }
  tri(a, b, c) { this.t.push([a, b, c]); }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  mirrorX() { // mirror in place, keeping faces outward
    for (const t of this.t) {
      for (let i = 0; i < 3; i++) t[i] = { p: V(-t[i].p.x, t[i].p.y, t[i].p.z), u: t[i].u };
      [t[1], t[2]] = [t[2], t[1]];
    }
    return this;
  }
  map(fn) {
    for (const t of this.t) for (let i = 0; i < 3; i++) t[i] = { p: fn(t[i].p), u: t[i].u };
    return this;
  }
}

function toGeometry(parts) {
  const pos = [], nor = [], uv = [];
  for (const part of parts) {
    const cos = Math.cos(part.crease * D);
    const key = (p) => `${Math.round(p.x * 50)},${Math.round(p.y * 50)},${Math.round(p.z * 50)}`;
    const faces = part.t.map((t) => {
      const n = t[1].p.clone().sub(t[0].p).cross(t[2].p.clone().sub(t[0].p)).normalize();
      return n;
    });
    const at = new Map();
    part.t.forEach((t, i) => t.forEach((c, j) => {
      const k = key(c.p);
      const ang = t[(j + 1) % 3].p.clone().sub(c.p).angleTo(t[(j + 2) % 3].p.clone().sub(c.p));
      if (!at.has(k)) at.set(k, []);
      at.get(k).push({ i, ang });
    }));
    part.t.forEach((t, i) => {
      for (const c of t) {
        const n = V(0, 0, 0);
        for (const o of at.get(key(c.p))) if (faces[o.i].dot(faces[i]) > cos) n.addScaledVector(faces[o.i], o.ang);
        n.normalize();
        pos.push(c.p.x * 0.001, c.p.y * 0.001, c.p.z * 0.001);
        nor.push(n.x, n.y, n.z);
        uv.push(c.u[0] / S, 1 - c.u[1] / S);
      }
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

/* ---------------- the cups ---------------- */

const RC = 37.5; // cushion bulge: 75 mm across
const STEP = 22.5; // 16 sides
const PHASE = STEP / 2;
const YC = RC * Math.cos(PHASE * D); // cup axis height: a flat on the ground
const CUPX = 64;
// ring point in cup space: x = out from the ear side, th 0 = front (+Z), 90 = up
const rp = (x, r, th) => V(x, r * Math.sin(th * D), r * Math.cos(th * D));

// lathe over 16ths; prof = [[x, r, py], ...] listed from the ear side outwards
function lathe(part, prof, th0, th1) {
  for (let th = th0; th < th1 - 1; th += STEP) {
    const xa = (th / 360) * S, xb = ((th + STEP) / 360) * S;
    for (let i = 0; i < prof.length - 1; i++) {
      const [x0, r0, y0] = prof[i], [x1, r1, y1] = prof[i + 1];
      part.quad(
        { p: rp(x0, r0, th), u: [xa, y0] },
        { p: rp(x1, r1, th), u: [xa, y1] },
        { p: rp(x1, r1, th + STEP), u: [xb, y1] },
        { p: rp(x0, r0, th + STEP), u: [xb, y0] },
      );
    }
  }
}

const RIM = 35; // where cushion meets shell

// closed domed shell; the outer face is lettered with the band end up
function shellPart(side) {
  const part = new Part(75);
  const y = A.shell[0];
  lathe(part, [[0, RIM, y + 2], [14, 32, y + 46]], PHASE, 360 + PHASE);
  if (side < 0) part.mirrorX();
  const right = V(0, -side, 0), up = V(0, 0, -1);
  const cx = side > 0 ? DISC.faceL : DISC.faceR;
  const c = (p) => ({
    p,
    u: [cx + (p.dot(right) / 32) * DISC_R, A.disc[0] + 56 - (p.dot(up) / 32) * DISC_R],
  });
  const mid = V(22 * side, 0, 0);
  for (let k = 0; k < 16; k++) {
    const a = rp(14 * side, 32, PHASE + k * STEP), b = rp(14 * side, 32, PHASE + (k + 1) * STEP);
    if (side > 0) part.tri(c(mid), c(b), c(a));
    else part.tri(c(mid), c(a), c(b));
  }
  return [part];
}

// cushion cross-section, from the welt on the cup to the inner lip
const CUSH = (row) => [
  [0, RIM, row[0] + 4],
  [-8, RC, row[0] + 26],
  [-18, 31, row[0] + 50],
  [-12, 20, row[0] + 70],
];

// thin cloth over the speaker, level with the inner lip
function cloth() {
  const part = new Part(30);
  const c = (k) => {
    const p = rp(-12, 20, PHASE + k * STEP);
    return { p, u: [DISC.dish + (p.z / 20) * 40, A.disc[0] + 56 - (p.y / 20) * 40] };
  };
  for (let k = 1; k < 15; k++) part.tri(c(0), c(k), c(k + 1));
  return part;
}

function wholeCushion(row) {
  const part = new Part(75);
  // the profile runs from the welt towards the ear, so build it reversed to face out
  lathe(part, CUSH(row).reverse(), PHASE, 360 + PHASE);
  return [part, cloth()];
}

const TEAR0 = PHASE, TEAR1 = PHASE + 5 * STEP; // the third that came away

function tornCushion(row) {
  const prof = CUSH(row);
  const part = new Part(75);
  lathe(part, prof.slice().reverse(), TEAR1, TEAR0 + 360);

  // broken end of the part still stuck on: foam
  const back = A.back[0];
  const end = prof.map(([x, r], i) => ({ p: rp(x, r, TEAR0), u: [40 + (i % 2) * 40, back + 4 + (i > 1 ? 22 : 0)] }));
  const caps = new Part(20);
  caps.quad(end[0], end[3], end[2], end[1]);

  // bare mount, sloping from the welt down to the cloth
  const mount = new Part(40);
  const pc = (p) => ({ p, u: [DISC.plate + (p.z / 43) * DISC_R, A.disc[0] + 56 - (p.y / 43) * DISC_R] });
  for (let th = TEAR0; th < TEAR1 - 1; th += STEP) {
    mount.quad(pc(rp(-12, 20, th)), pc(rp(0, RIM, th)), pc(rp(0, RIM, th + STEP)), pc(rp(-12, 20, th + STEP)));
  }

  // the loose third: the same thick section, sagging in one curve from its top end
  const flap = new Part(75);
  const base = prof.map(([x, r]) => rp(x, r, TEAR1));
  // [centre, radial direction, facing direction, size]
  const path = [
    [V(-19, 27, -1), V(0, 1, -0.1), V(-1, 0, 0), 0.99],
    [V(-32, 18, 13), V(0, 0.75, 0.65), V(-1, 0.4, -0.05), 0.97],
    [V(-42, -3, 21), V(0.1, 0.2, 1), V(-1, 0.55, 0), 0.94],
    [V(-55, -27, 25), V(0, 0.15, 1), V(-0.8, 0.9, 0), 0.86],
  ];
  const sects = [base];
  for (const [c, rad, face, k] of path) {
    const e = face.clone().normalize();
    const r = rad.clone().addScaledVector(e, -rad.dot(e)).normalize();
    // [radial, facing] offsets of the four profile points about their middle
    sects.push([[7, -9], [9.5, -1], [3, 9], [-8, 3]].map(([dr, df]) => {
      const p = c.clone().addScaledVector(r, dr * k).addScaledVector(e, df * k);
      p.y = Math.max(p.y, -YC);
      return p;
    }));
  }

  const vy = prof.map((q) => q[2]);
  const at = (s) => ((TEAR1 - (s / path.length) * (TEAR1 - TEAR0)) / 360) * S;
  for (let s = 0; s < path.length; s++) {
    const xa = at(s), xb = at(s + 1);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const under = i === 3; // the side that was glued down
      const ya = under ? back + 3 : vy[i], yb = under ? back + A.back[1] - 3 : vy[j];
      flap.quad(
        { p: sects[s][j], u: [xa, yb] },
        { p: sects[s + 1][j], u: [xb, yb] },
        { p: sects[s + 1][i], u: [xb, ya] },
        { p: sects[s][i], u: [xa, ya] },
      );
    }
  }
  const last = sects[sects.length - 1].map((p, i) => ({ p, u: [120 + (i % 2) * 36, back + 4 + (i > 1 ? 22 : 0)] }));
  const fcap = new Part(20);
  fcap.quad(last[0], last[1], last[2], last[3]);
  return { fixed: [part, caps, mount, cloth()], loose: [flap, fcap] };
}

/* ---------------- band, arms, cord ---------------- */

// heights above the cup centre in the worn frame become -Z when laid flat
const flat = (x, v, w = 0) => V(x, YC + w, -v);

function bandPart() {
  const part = new Part(64);
  const N = 8;
  const vEnd = 80, rise = 74, half = 74;
  const sect = [];
  let len = 0;
  const mids = [];
  for (let i = 0; i <= N; i++) {
    const f = (i / N) * Math.PI;
    const c = Math.cos(f), s = Math.sin(f);
    const e = 0.9; // a little squarer than an ellipse
    const x = half * Math.sign(c) * Math.pow(Math.abs(c), e);
    const v = vEnd + rise * Math.pow(Math.abs(s), e);
    mids.push([x, v]);
  }
  for (let i = 0; i <= N; i++) {
    const [x, v] = mids[i];
    const a = mids[Math.max(0, i - 1)], b = mids[Math.min(N, i + 1)];
    let tx = b[0] - a[0], tv = b[1] - a[1];
    if (i === 0) { tx = 0; tv = 1; }
    if (i === N) { tx = 0; tv = -1; }
    const l = Math.hypot(tx, tv);
    const ox = tv / l, ov = -tx / l; // outward in the band plane
    const s = Math.sin((i / N) * Math.PI);
    const w = 19 + 21 * Math.pow(s, 1.6); // widening over the top
    const t = i === 0 || i === N ? 13 : 12 + 2 * s;
    if (i) len += Math.hypot(x - mids[i - 1][0], v - mids[i - 1][1]);
    // [across, out]
    sect.push({
      len,
      p: [[-0.5, -0.08], [-0.34, 0.5], [0.34, 0.5], [0.5, -0.08], [0, -0.56]].map(([q, o]) =>
        flat(x + ox * o * t, v + ov * o * t, q * w)),
    });
  }
  const [oy, oh] = A.bandOut, [iy, ih] = A.bandIn;
  const faceUV = [
    [oy + 4, oy + 17], [oy + 17, oy + oh - 17], [oy + oh - 17, oy + oh - 4],
    [iy + 3, iy + ih / 2], [iy + ih / 2, iy + ih - 3],
  ];
  for (let i = 0; i < N; i++) {
    const a = sect[i], b = sect[i + 1];
    const xa = (a.len / len) * S, xb = (b.len / len) * S;
    for (let k = 0; k < 5; k++) {
      const j = (k + 1) % 5;
      const [ya, yb] = faceUV[k];
      part.quad(
        { p: a.p[k], u: [xa, ya] },
        { p: b.p[k], u: [xb, ya] },
        { p: b.p[j], u: [xb, yb] },
        { p: a.p[j], u: [xa, yb] },
      );
    }
  }
  const caps = new Part(20);
  for (const [s, flip, x0] of [[sect[0], false, 8], [sect[N], true, S - 36]]) {
    const c = s.p.map((p, k) => ({ p, u: [x0 + [0, 4, 24, 28, 14][k], oy + [30, 12, 12, 30, 50][k]] }));
    for (let k = 1; k < 4; k++) flip ? caps.tri(c[0], c[k + 1], c[k]) : caps.tri(c[0], c[k], c[k + 1]);
  }
  return [part, caps];
}

// flat strip through the points (x, v); 11 mm broad, 4.5 mm thick
function armPart(pts, side) {
  const part = new Part(40);
  const sect = pts.map(([x, v]) =>
    [[-2.3, -5.5], [2.3, -5.5], [2.3, 5.5], [-2.3, 5.5]].map(([dx, w]) => flat(x + dx, v, w)));
  const [y, h] = A.arm;
  const lens = [0];
  for (let i = 1; i < pts.length; i++) lens.push(lens[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  for (let i = 0; i < pts.length - 1; i++) {
    const xa = (lens[i] / lens[pts.length - 1]) * 250 + 2, xb = (lens[i + 1] / lens[pts.length - 1]) * 250 + 2;
    for (let k = 0; k < 4; k++) {
      const j = (k + 1) % 4;
      // the arm runs towards +Z; this order faces out
      part.quad(
        { p: sect[i][k], u: [xa, y + 2] },
        { p: sect[i][j], u: [xa, y + h - 2] },
        { p: sect[i + 1][j], u: [xb, y + h - 2] },
        { p: sect[i + 1][k], u: [xb, y + 2] },
      );
    }
  }
  if (side < 0) part.mirrorX();
  return part;
}

function cordPart(points) {
  const part = new Part(150); // smooth all the way round
  const r = 2.3;
  const rings = points.slice(0, -1).map((p, i) => {
    const t = points[i + 1].clone().sub(points[Math.max(i - 1, 0)]).normalize();
    const s = V(0, 1, 0).cross(t).normalize();
    const u = t.clone().cross(s).normalize();
    // one flat side downwards
    return [90, 210, 330].map((a) => p.clone().addScaledVector(s, r * Math.cos(a * D)).addScaledVector(u, r * Math.sin(a * D)));
  });
  const [y, h] = A.arm;
  const tip = points[points.length - 1];
  for (let i = 0; i < rings.length; i++) {
    for (let k = 0; k < 3; k++) {
      const j = (k + 1) % 3;
      const a = { p: rings[i][k], u: [260 + i * 24, y + 3] };
      const b = { p: rings[i][j], u: [260 + i * 24, y + h - 3] };
      if (i === rings.length - 1) part.tri(a, b, { p: tip, u: [284 + i * 24, y + h / 2] }); // cut end
      else part.quad(a, b,
        { p: rings[i + 1][j], u: [284 + i * 24, y + h - 3] },
        { p: rings[i + 1][k], u: [284 + i * 24, y + 3] });
    }
  }
  return [part];
}

/* ---------------- assembly ---------------- */

export default function make() {
  const tex = makeTexture();
  const plastic = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0.02 });
  const metal = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42, metalness: 0.45 });

  const band = bandPart();
  // arms: out of the band ends, down to the top of each cup
  const armL = armPart([[74, 86], [76.5, 58], [74.5, 28]], 1); // +X, sound
  const armR = armPart([[74, 86], [76.5, 58], [74.5, 28]], -1); // -X, to be bent

  // tip band and arms about the cup axis until the crown touches the ground
  const axis = V(0, YC, 0), X = V(1, 0, 0);
  const tip = (p, a) => p.clone().sub(axis).applyAxisAngle(X, a).add(axis);
  const lowest = (a) => Math.min(...band.flatMap((q) => q.t.flatMap((t) => t.map((c) => tip(c.p, a).y))));
  let lo = -20 * D, hi = 0;
  for (let i = 0; i < 40; i++) {
    const m = (lo + hi) / 2;
    if (lowest(m) < 0) lo = m; else hi = m;
  }
  for (const part of [...band, armL, armR]) part.map((p) => tip(p, hi));

  // the two cups, at home
  const move = (parts, x) => parts.forEach((q) => q.map((p) => p.clone().add(V(x, YC, 0))));
  const shellL = shellPart(1), cushL = wholeCushion(A.cushL);
  move([...shellL, ...cushL], CUPX);
  const shellR = shellPart(-1), torn = tornCushion(A.cushR);
  [...torn.fixed, ...torn.loose].forEach((q) => q.mirrorX());
  move([...shellR, ...torn.fixed, ...torn.loose], -CUPX);

  // bend the -X arm outward at its knee; the cup swings with it, staying level
  const knee = tip(flat(-76.5, 58), hi);
  const Y = V(0, 1, 0);
  const bend = (p) => p.clone().sub(knee).applyAxisAngle(Y, -17 * D).add(knee);
  armR.map((p) => (p.z > knee.z + 4 ? bend(p) : p));
  for (const q of [...shellR, ...torn.fixed, ...torn.loose]) q.map(bend);

  // cut cord stub: drops from the +X cup and lies along the ground in one curve
  const cord = cordPart([
    V(CUPX + 6, 19, 29),
    V(CUPX + 7, 9, 35.5),
    V(CUPX + 8.5, 2.6, 41.5),
    V(CUPX + 11, 1.2, 48),
    V(CUPX + 15, 1.2, 53),
    V(CUPX + 20.5, 1.2, 56.5),
  ]);

  const all = [...band, armL, armR, ...shellL, ...cushL, ...shellR, ...torn.fixed, ...torn.loose, ...cord];
  const box = new THREE.Box3();
  for (const q of all) for (const t of q.t) for (const c of t) box.expandByPoint(c.p);
  const shift = V(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
  for (const q of all) q.map((p) => p.clone().add(shift));

  const group = new THREE.Group();
  group.name = "headphones";
  const mesh = (name, parts, mat) => {
    const m = new THREE.Mesh(toGeometry(parts), mat);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    group.add(m);
  };
  mesh("band", band, plastic);
  mesh("arms", [armL, armR], metal);
  mesh("cup_left", [...shellL, ...cushL], plastic);
  mesh("cup_right", [...shellR, ...torn.fixed], plastic);
  mesh("cushion_torn", torn.loose, plastic);
  mesh("cord_stub", cord, plastic);
  return group;
}
