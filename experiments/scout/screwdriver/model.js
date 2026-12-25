import * as THREE from "three";

// Flat-blade screwdriver, 265 long, handle 34 across. Built in millimetres
// along +X (butt at 0, tip at 265), then laid down and turned.

const HANDLE_END = 104;
const TIP = 265;
const TAU = Math.PI * 2;
const rad = (d) => (d * Math.PI) / 180;

// handle profile: x, radius, sides, flute depth
const PROFILE = [
  { x: 0, r: 10.4, n: 9, f: 0 },
  { x: 5, r: 15.8, n: 18, f: 0.04 },
  { x: 21, r: 17.3, n: 18, f: 0.15 },
  { x: 69, r: 15.4, n: 18, f: 0.15 },
  { x: 86, r: 10.8, n: 12, f: 0 },
  { x: 96, r: 13.8, n: 12, f: 0 },
  { x: HANDLE_END, r: 12.6, n: 12, f: 0 },
];

// ---------- atlas layout (512 px) ----------
const HANDLE_H = 340;
const arc = [0];
for (let i = 1; i < PROFILE.length; i++) {
  const a = PROFILE[i - 1], b = PROFILE[i];
  arc.push(arc[i - 1] + Math.hypot(b.x - a.x, b.r - a.r));
}
const sToPx = (s) => (s / arc[arc.length - 1]) * HANDLE_H;
function xToPx(x) {
  for (let i = 1; i < PROFILE.length; i++) {
    const a = PROFILE[i - 1], b = PROFILE[i];
    if (x <= b.x) return sToPx(arc[i - 1] + ((x - a.x) / (b.x - a.x)) * (arc[i] - arc[i - 1]));
  }
  return HANDLE_H;
}
const SEAM = 270; // handle seam sits underneath
const phiToPx = (deg) => (((deg - SEAM + 720) % 360) / 360) * 512;
const SHAFT_Y = 350, SHAFT_H = 100;
const shaftPx = (x) => ((x - HANDLE_END) / (TIP - HANDLE_END)) * 512;
const BUTT = { cx: 36, cy: 486, r: 23 };
const FRONT = { cx: 104, cy: 486, r: 23 };
const TIPCAP = { cx: 180, cy: 486, r: 22 };
const uvPx = (px, py) => [px / 512, 1 - py / 512];

// ---------- geometry ----------
function ringAngles(n) {
  // 18 sides: six flutes, two ridge corners and one valley each
  const out = [];
  if (n === 18) for (let k = 0; k < 18; k++) out.push(SEAM + k * 20);
  else for (let k = 0; k < n; k++) out.push(SEAM + (k * 360) / n);
  return out;
}

function handleRing(i) {
  const p = PROFILE[i];
  return ringAngles(p.n).map((deg) => {
    const valley = p.n === 18 && ((deg - SEAM) % 60) === 0;
    let r = p.r * (valley ? 1 - p.f : 1);
    let x = p.x;
    // the chip knocked out of the butt's rim
    if (i === 1 && ((deg % 360) === 110)) { r -= 3.4; x += 1.6; }
    if (i === 0 && ((deg % 360) === 110)) { r -= 1.8; x += 0.4; }
    return { deg, p: [x, r * Math.sin(rad(deg)), r * Math.cos(rad(deg))] };
  });
}

function buildHandle() {
  const tris = [];
  const rings = PROFILE.map((_, i) => handleRing(i));
  // side walls, stitched by angle so rings may differ in side count
  for (let i = 0; i < rings.length - 1; i++) {
    const A = rings[i], B = rings[i + 1];
    const na = A.length, nb = B.length;
    const ang = (R, k) => (k === R.length ? 360 : R[k].deg - SEAM);
    const corner = (R, k, row) => {
      const deg = ang(R, k);
      return { p: R[k % R.length].p, uv: uvPx((deg / 360) * 512, sToPx(arc[row])) };
    };
    let a = 0, b = 0;
    while (a < na || b < nb) {
      const stepA = b >= nb || (a < na && ang(A, a + 1) <= ang(B, b + 1));
      if (stepA) {
        tris.push([corner(A, a, i), corner(B, b, i + 1), corner(A, a + 1, i)]);
        a++;
      } else {
        tris.push([corner(A, a, i), corner(B, b, i + 1), corner(B, b + 1, i + 1)]);
        b++;
      }
    }
  }
  // end faces, no centre points
  const cap = (R, disc, rMax, front) => {
    const c = (v) => ({
      p: v.p,
      uv: uvPx(disc.cx + ((front ? -v.p[2] : v.p[2]) / rMax) * disc.r, disc.cy - (v.p[1] / rMax) * disc.r),
    });
    const n = R.length;
    let lo = 0, hi = n - 1, turn = true;
    while (hi - lo > 1) {
      const t = turn ? [R[lo], R[lo + 1], R[hi]] : [R[lo], R[hi - 1], R[hi]];
      if (turn) lo++; else hi--;
      turn = !turn;
      // angles run clockwise seen from +X
      tris.push((front ? [t[0], t[2], t[1]] : t).map(c));
    }
  };
  cap(rings[0], BUTT, 10.4, false);
  cap(rings[rings.length - 1], FRONT, 12.6, true);
  return tris;
}

function buildBlade() {
  const tris = [];
  const round = (x, r) =>
    Array.from({ length: 8 }, (_, i) => {
      const a = rad(22.5 + 45 * i);
      return [x, r * Math.sin(a), r * Math.cos(a)];
    });
  const flat = (x, w, t, twist) => {
    const pts = [
      [w / 2, t * 0.24], [w * 0.28, t / 2], [-w * 0.28, t / 2], [-w / 2, t * 0.24],
      [-w / 2, -t * 0.24], [-w * 0.28, -t / 2], [w * 0.28, -t / 2], [w / 2, -t * 0.24],
    ]; // z, y
    const c = Math.cos(rad(twist)), s = Math.sin(rad(twist));
    return pts.map(([z, y]) => [x, z * s + y * c, z * c - y * s]);
  };
  const root = round(HANDLE_END, 4.1);
  const neck = round(227, 4.1);
  const flare = flat(242, 14, 3.4, 0);
  const tip = flat(TIP, 14.4, 2.2, -28);
  tip[0][0] = tip[7][0] = 250;
  tip[1][0] = tip[6][0] = 252.5;
  tip[2][0] = tip[5][0] = 265;
  // one corner snapped off: most of the square edge is left
  for (const [i, keep] of [[1, 0.42], [6, 0.42], [2, 0.26], [5, 0.26]]) {
    const u = (keep + 1) / 2;
    const lo = i === 1 || i === 2 ? 3 : 4;
    const hi = i === 1 || i === 2 ? 0 : 7;
    tip[i][1] = tip[lo][1] + (tip[hi][1] - tip[lo][1]) * u;
    tip[i][2] = tip[lo][2] + (tip[hi][2] - tip[lo][2]) * u;
  }
  const rings = [root, neck, flare, tip];
  const corner = (R, i) => {
    const p = R[i % 8];
    return { p, uv: uvPx(shaftPx(p[0]), SHAFT_Y + SHAFT_H - (i / 8) * SHAFT_H) };
  };
  for (let k = 0; k < rings.length - 1; k++) {
    const A = rings[k], B = rings[k + 1];
    for (let i = 0; i < 8; i++) {
      tris.push([corner(A, i), corner(B, i), corner(B, i + 1)]);
      tris.push([corner(A, i), corner(B, i + 1), corner(A, i + 1)]);
    }
  }
  for (const t of [[3, 5, 4], [3, 2, 5], [2, 6, 5], [2, 1, 6], [1, 7, 6], [1, 0, 7]]) {
    tris.push(t.map((i) => ({
      p: tip[i],
      uv: uvPx(TIPCAP.cx - (tip[i][2] / 7) * TIPCAP.r, TIPCAP.cy - (tip[i][1] / 7) * TIPCAP.r),
    })));
  }
  return tris;
}

// smooth normals round the curves, hard edges at real folds
function toGeometry(tris, crease) {
  const key = (p) => p.map((v) => v.toFixed(3)).join(",");
  const faces = tris.map((t) => {
    const [a, b, c] = t.map((v) => new THREE.Vector3(...v.p));
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
    const unit = n.clone().normalize();
    const angles = [
      b.clone().sub(a).angleTo(c.clone().sub(a)),
      c.clone().sub(b).angleTo(a.clone().sub(b)),
      a.clone().sub(c).angleTo(b.clone().sub(c)),
    ];
    return { unit, angles };
  });
  const at = new Map();
  tris.forEach((t, f) => t.forEach((v, i) => {
    const k = key(v.p);
    if (!at.has(k)) at.set(k, []);
    at.get(k).push({ f, i });
  }));
  const pos = [], nor = [], uv = [];
  const limit = Math.cos(rad(crease));
  tris.forEach((t, f) => t.forEach((v) => {
    const n = new THREE.Vector3();
    for (const o of at.get(key(v.p))) {
      const g = faces[o.f];
      if (g.unit.dot(faces[f].unit) >= limit) n.addScaledVector(g.unit, g.angles[o.i]);
    }
    n.normalize();
    pos.push(...v.p);
    nor.push(n.x, n.y, n.z);
    uv.push(...v.uv);
  }));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return geo;
}

// ---------- paint ----------
function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 512;
  const g = cv.getContext("2d");
  let seed = 71;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const between = (a, b) => a + rnd() * (b - a);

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
  const clip = (x, y, w, h, draw) => {
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    draw();
    g.restore();
  };

  const RED = "#6c352e", OCHRE = "#85744e", STEEL = "#72706a";
  const boundary = xToPx(20.5);

  // ----- handle -----
  g.fillStyle = RED;
  g.fillRect(0, 0, 512, SHAFT_Y);
  g.fillStyle = OCHRE;
  g.fillRect(0, 0, 512, boundary);
  // moulded step where the two plastics meet
  g.fillStyle = "rgba(35,18,12,0.55)";
  g.fillRect(0, boundary - 1, 512, 3);
  g.fillStyle = "rgba(235,200,170,0.22)";
  g.fillRect(0, boundary + 2, 512, 2);
  // moulded collar line at the neck end
  g.fillStyle = "rgba(35,16,12,0.45)";
  g.fillRect(0, xToPx(96) - 1, 512, 2);
  g.fillStyle = "rgba(230,190,170,0.16)";
  g.fillRect(0, xToPx(96) + 1, 512, 2);

  // flutes: a soft shaded trough with lit shoulders, grime packed in it
  clip(0, 0, 512, HANDLE_H, () => {
    const top = xToPx(22), bot = xToPx(83);
    for (let v = 30; v < 390; v += 60) {
      const cx = phiToPx(v);
      for (const off of cx < 1 ? [0, 512] : [0]) {
        const x = cx + off;
        for (let y = top; y <= bot; y += 4) {
          const end = Math.min(1, (y - top) / 22, (bot - y) / 30) * 0.8 + 0.2;
          dab(x, y, 19, 9, "48,26,20", 0.2 * end);
        }
        // grime: many faint dabs, heavier toward the middle and front
        for (let i = 0; i < 170; i++) {
          const t = (rnd() + rnd()) / 2;
          const y = top - 8 + (bot - top + 16) * Math.min(1, t * 1.12);
          const spread = (rnd() + rnd() + rnd() - 1.5) * 13;
          dab(x + spread, y, between(3, 9), between(4, 12), rnd() < 0.7 ? "38,28,20" : "62,48,32", between(0.1, 0.26));
        }
        for (const side of [-27, 27]) {
          for (let y = top + 10; y < bot - 8; y += 5) dab(x + side, y, 4.5, 9, "190,128,108", 0.07);
        }
      }
    }
  });

  // print on the upper front ridge
  g.save();
  g.translate(phiToPx(60), xToPx(46));
  g.rotate(Math.PI / 2);
  g.scale(0.66, 1);
  g.fillStyle = "rgba(204,184,142,0.82)";
  g.font = "bold 30px Arial, Helvetica, sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("No 6", 0, 0);
  g.restore();
  // rubbed thin in places
  for (let i = 0; i < 60; i++) {
    dab(phiToPx(60) + between(-14, 14), xToPx(46) + between(-28, 28), between(1.5, 4), between(1.5, 4), "108,53,46", between(0.2, 0.55));
  }

  // hairline split from the butt's rim, thinning to nothing
  const split = (rgb, shift, wide, alpha) => {
    let x = phiToPx(72) + shift, y = 0;
    const steps = 22, end = xToPx(37);
    seed = 505;
    for (let i = 0; i < steps; i++) {
      const nx = x + between(-3.2, 4.0), ny = y + end / steps;
      g.strokeStyle = `rgba(${rgb},${alpha * (1 - (i / steps) * 0.65)})`;
      g.lineWidth = Math.max(0.4, wide * (1 - i / steps));
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(nx, ny);
      g.stroke();
      x = nx;
      y = ny;
    }
  };
  split("214,184,130", 2.6, 2.4, 0.55);
  split("34,20,12", 0, 4.2, 0.95);
  seed = 9001;

  // the chip: barely paler broken plastic with a shaded lip
  const chip = (cx, cy, rx, ry, rgb, a) => {
    for (let i = 0; i < 46; i++) {
      dab(cx + (rnd() - 0.5) * rx, cy + (rnd() - 0.5) * ry, between(3, 7), between(2, 5), rgb, a);
    }
  };
  const chipX = phiToPx(110), chipY = xToPx(4);
  chip(chipX, chipY + 4, 34, 17, "62,44,22", 0.22);
  chip(chipX, chipY, 27, 12, "184,163,112", 0.3);

  // ----- butt cap -----
  g.fillStyle = OCHRE;
  g.fillRect(BUTT.cx - 34, BUTT.cy - 26, 68, 52);
  clip(BUTT.cx - 34, BUTT.cy - 26, 68, 52, () => {
    g.strokeStyle = "rgba(55,40,18,0.35)";
    g.lineWidth = 2;
    g.beginPath();
    g.arc(BUTT.cx, BUTT.cy, 13, 0, TAU);
    g.stroke();
    for (let i = 0; i < 60; i++) {
      dab(BUTT.cx + between(-13, 13), BUTT.cy + between(-13, 13), between(3, 8), between(3, 8), "70,52,28", 0.09);
    }
    // the split runs a little way over the end
    const a = rad(72);
    for (let i = 0; i < 12; i++) {
      const r = 23 - i * 1.0;
      g.strokeStyle = "rgba(40,26,14,0.85)";
      g.lineWidth = 2.2 * (1 - i / 13);
      g.beginPath();
      g.moveTo(BUTT.cx + Math.cos(a) * r, BUTT.cy - Math.sin(a) * r);
      g.lineTo(BUTT.cx + Math.cos(a) * (r - 1) + ((i % 3) - 1) * 0.8, BUTT.cy - Math.sin(a) * (r - 1));
      g.stroke();
    }
    chip(BUTT.cx + Math.cos(rad(110)) * 20, BUTT.cy - Math.sin(rad(110)) * 20, 14, 10, "184,163,112", 0.28);
  });

  // ----- front face -----
  g.fillStyle = "#60302a";
  g.fillRect(FRONT.cx - 34, FRONT.cy - 26, 68, 52);
  dab(FRONT.cx, FRONT.cy, 9, 9, "30,20,14", 0.6);

  // ----- shaft and blade -----
  g.fillStyle = STEEL;
  g.fillRect(0, SHAFT_Y - 6, 512, SHAFT_H + 12);
  clip(0, SHAFT_Y - 6, 512, SHAFT_H + 12, () => {
    // drawn-steel streaks, very faint
    for (let i = 0; i < 90; i++) {
      dab(rnd() * 512, SHAFT_Y + rnd() * SHAFT_H, between(14, 50), between(0.8, 1.8), rnd() < 0.5 ? "170,166,156" : "60,58,54", 0.16);
    }
    // working end rubbed paler
    for (let i = 0; i < 90; i++) {
      dab(between(shaftPx(253), 512), SHAFT_Y + rnd() * SHAFT_H, between(5, 13), between(3, 8), "146,142,132", 0.22);
    }
    // ground flats catch a paler line where the blade begins
    for (const i of [1.5, 5.5]) {
      const y = SHAFT_Y + SHAFT_H - (i / 8) * SHAFT_H;
      for (let x = shaftPx(237); x < 512; x += 4) dab(x, y, 6, 6, "156,151,139", 0.18);
    }
    // thin pale edge along the break (the +Z corner)
    const vy = (i) => SHAFT_Y + SHAFT_H - (i / 8) * SHAFT_H;
    g.strokeStyle = "rgba(160,155,143,0.6)";
    g.lineWidth = 2.5;
    for (const [a, b, c] of [[0, 1, 2], [8, 7, 6]]) {
      g.beginPath();
      g.moveTo(shaftPx(250), vy(a));
      g.lineTo(shaftPx(252.5), vy(b === 1 ? 1 : 7));
      g.lineTo(shaftPx(265), vy(c));
      g.stroke();
    }
  });

  // ----- tip end face -----
  g.fillStyle = "#85827b";
  g.fillRect(TIPCAP.cx - 28, TIPCAP.cy - 26, 56, 52);
  clip(TIPCAP.cx - 28, TIPCAP.cy - 26, 56, 52, () => {
    for (let i = 0; i < 50; i++) {
      dab(TIPCAP.cx + between(-24, 24), TIPCAP.cy + between(-24, 24), between(3, 8), between(3, 8), "84,70,58", 0.18);
    }
  });

  // fine grain and slow unevenness over everything
  const img = g.getImageData(0, 0, 512, 512);
  const lattice = (cell) => {
    const n = Math.ceil(512 / cell) + 2;
    const v = Array.from({ length: n * n }, () => rnd() * 2 - 1);
    return (x, y) => {
      const i = Math.floor(x / cell), j = Math.floor(y / cell);
      let fx = x / cell - i, fy = y / cell - j;
      fx = fx * fx * (3 - 2 * fx);
      fy = fy * fy * (3 - 2 * fy);
      const a = v[j * n + i] * (1 - fx) + v[j * n + i + 1] * fx;
      const b = v[(j + 1) * n + i] * (1 - fx) + v[(j + 1) * n + i + 1] * fx;
      return a * (1 - fy) + b * fy;
    };
  };
  const slow = lattice(46), mid = lattice(15), fine = lattice(2);

  // rust: one soft brown film over the last third of the shaft, ragged where
  // it starts and fading out over the bare steel
  const wide = lattice(26), small = lattice(7), pit = lattice(3);
  const start = shaftPx(196), full = shaftPx(226);
  for (let y = SHAFT_Y - 6; y < SHAFT_Y + SHAFT_H + 6; y++) {
    for (let x = 0; x < 512; x++) {
      const ragged = wide(x, y) * 22 + small(x, y) * 9;
      let k = Math.max(0, Math.min(1, (x + ragged - start) / (full - start)));
      k = k * k * (3 - 2 * k);
      // thinner where the ground end has been rubbed
      k *= 1 - 0.75 * Math.max(0, Math.min(1, (x - shaftPx(246)) / (shaftPx(256) - shaftPx(246))));
      if (k <= 0) continue;
      const tone = Math.max(0, Math.min(1, 0.5 + mid(x, y) * 0.8));
      const rust = [95 + 16 * tone, 70 + 12 * tone, 54 + 10 * tone]; // #5f4636 to #6f5240
      const a = k * (0.82 + small(y, x) * 0.12);
      const shade = pit(x, y) > 0.55 ? 0.9 : 1;
      const o = (y * 512 + x) * 4;
      for (let c = 0; c < 3; c++) img.data[o + c] = img.data[o + c] * (1 - a) + rust[c] * shade * a;
    }
  }
  for (let y = 0; y < 512; y++) {
    for (let x = 0; x < 512; x++) {
      const k = 1 + slow(x, y) * 0.065 + mid(x, y) * 0.03 + fine(x, y) * 0.055;
      const o = (y * 512 + x) * 4;
      for (let c = 0; c < 3; c++) img.data[o + c] = Math.min(255, img.data[o + c] * k);
    }
  }
  g.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export default function make() {
  const map = paint();
  const plastic = new THREE.MeshStandardMaterial({ map, roughness: 0.62, metalness: 0 });
  const steel = new THREE.MeshStandardMaterial({ map, roughness: 0.6, metalness: 0.4 });

  const handle = toGeometry(buildHandle(), 52);
  const blade = toGeometry(buildBlade(), 50);

  // settle: the fat handle and the blade's low corner both on the ground
  const low = (geo) => {
    geo.computeBoundingBox();
    return geo.boundingBox.min.y;
  };
  let a = -rad(12), b = rad(2);
  for (let i = 0; i < 40; i++) {
    const m = (a + b) / 2;
    const h = handle.clone().rotateZ(m), s = blade.clone().rotateZ(m);
    if (low(s) < low(h)) a = m; else b = m;
  }
  const tilt = (a + b) / 2;
  const parts = [handle, blade];
  for (const geo of parts) geo.rotateZ(tilt);
  const lift = -Math.min(low(handle), low(blade));
  for (const geo of parts) geo.translate(0, lift, 0).rotateY(-rad(15));
  const box = new THREE.Box3();
  for (const geo of parts) {
    geo.computeBoundingBox();
    box.union(geo.boundingBox);
  }
  const c = box.getCenter(new THREE.Vector3());
  for (const geo of parts) geo.translate(-c.x, 0, -c.z).scale(0.001, 0.001, 0.001);

  const group = new THREE.Group();
  group.name = "screwdriver";
  const hm = new THREE.Mesh(handle, plastic);
  hm.name = "handle";
  const bm = new THREE.Mesh(blade, steel);
  bm.name = "blade";
  group.add(hm, bm);
  return group;
}
