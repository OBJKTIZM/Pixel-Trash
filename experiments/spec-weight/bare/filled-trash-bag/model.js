import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Filled black trash bag, knotted at the neck, with a bottle and a can
// pushing through torn holes. About 0.66 m wide, 0.77 m tall.

const N = 20; // sides around the bag

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

// Where the bag's lumpy contents push the surface (metres, outward).
const bumps = [
  // phi (0 = front, +x to the right), y, amount, width phi, width y
  [-0.7, 0.4, 0.05, 0.5, 0.11], // behind the bottle
  [1.2, 0.27, 0.04, 0.5, 0.1], // behind the can
  [2.7, 0.2, 0.05, 0.9, 0.15], // slumped back
  [0.25, 0.44, 0.045, 0.5, 0.09], // shoulder lump
  [-2.1, 0.4, -0.04, 0.5, 0.1], // dent
  [0.5, 0.12, 0.03, 0.45, 0.07], // low belly
  [-1.5, 0.15, 0.025, 0.4, 0.07],
  [-2.8, 0.45, 0.03, 0.5, 0.08],
  [-0.1, 0.52, 0.03, 0.4, 0.07],
  [1.9, 0.5, -0.03, 0.4, 0.08],
  [2.3, 0.33, 0.04, 0.4, 0.09],
];
function lump(phi, y) {
  let d = 0.04 * Math.sin(2 * phi + 0.7) + 0.022 * Math.sin(3 * phi + 2.1 + y * 6);
  for (const [bp, by, amp, wp, wy] of bumps) {
    const dp = angDiff(phi, bp) / wp;
    const dy = (y - by) / wy;
    d += amp * Math.exp(-(dp * dp + dy * dy));
  }
  return d;
}
function pleat(phi, y) {
  return (
    0.5 * Math.sin(4 * phi + 5 * y + 0.8) +
    0.35 * Math.sin(5 * phi - 7 * y + 2.2) +
    0.25 * Math.sin(3 * phi + 11 * y)
  );
}
function lean(y) {
  const t = y / 0.8;
  return [0.045 * t * t + 0.6 * Math.max(0, y - 0.7), -0.012 * t, 0.0];
}

// Profile: radius, height, pleat strength
const ctrl = [
  [0.0, 0.0, 0],
  [0.14, 0.0, 0],
  [0.26, 0.015, 0],
  [0.315, 0.08, 0.015],
  [0.33, 0.18, 0.03],
  [0.32, 0.28, 0.05],
  [0.285, 0.375, 0.1],
  [0.225, 0.46, 0.26],
  [0.155, 0.54, 0.4],
  [0.09, 0.6, 0.45],
  [0.055, 0.65, 0.2],
  [0.042, 0.685, 0.04],
  [0.042, 0.7, 0.05],
  [0.07, 0.745, 0.3],
  [0.105, 0.785, 0.4],
  [0.13, 0.79, 0.45],
];

function buildProfile() {
  const curve = new THREE.CatmullRomCurve3(ctrl.map((c) => new THREE.Vector3(c[0], c[1], c[2])));
  const pts = [];
  const n = ctrl.length;
  for (let i = 0; i < n; i++) {
    pts.push(ctrl[i].slice());
    if (i >= 1 && i <= 8) {
      const p = curve.getPoint((i + 0.5) / (n - 1));
      pts.push([p.x, p.y, p.z]);
    }
  }
  return pts;
}

function makeBag() {
  const R = rng(7);
  const prof = buildProfile();
  const rings = prof.length;
  // arc length for v
  const arc = [0];
  for (let j = 1; j < rings; j++) {
    arc.push(arc[j - 1] + Math.hypot(prof[j][0] - prof[j - 1][0], prof[j][1] - prof[j - 1][1]));
  }
  const total = arc[rings - 1];

  const pos = [];
  const uv = [];
  const col = [];
  const grid = []; // for lookups
  const rimJit = [];
  for (let i = 0; i <= N; i++) rimJit.push([R() - 0.5, R() - 0.5]);
  rimJit[N] = rimJit[0];
  const rimJit2 = [];
  for (let i = 0; i <= N; i++) rimJit2.push(R() - 0.5);
  rimJit2[N] = rimJit2[0];

  for (let j = 0; j < rings; j++) {
    const [r0, y0, k] = prof[j];
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const phi = (u - 0.5) * Math.PI * 2;
      let y = y0;
      let r = r0;
      const env = (0.5 + 0.5 * smooth(0, 0.08, y0)) * (1 - smooth(0.52, 0.68, y0));
      const l = lump(phi, y0) * env * (j === 0 ? 0 : 1.45);
      const pl = k * pleat(phi, y0);
      r = r0 * (1 + pl) + l;
      if (j === rings - 1) {
        r *= 1 + rimJit[i][0] * 0.5;
        y += rimJit[i][1] * 0.045 - 0.01;
      } else if (j === rings - 2) {
        y += rimJit2[i] * 0.02;
      }
      if (j === 0) r = 0;
      // ellipse: a bit wider than deep
      let x = r * Math.sin(phi) * 1.04;
      let z = r * Math.cos(phi) * 0.96;
      const [lx, lz] = lean(y);
      x += lx;
      z += lz;
      // the tail flops sideways and down
      if (y0 > 0.72) {
        const f = (y0 - 0.72) / 0.07;
        x += 0.03 * f;
        y -= 0.012 * f * (0.5 + Math.sin(phi * 2 + 1));
      }
      pos.push(x, y, z);
      uv.push(u, arc[j] / total);
      let ao = 0.86 + 5 * (r - r0) * (j < rings - 3 ? 1 : 0.5);
      ao *= 0.6 + 0.4 * smooth(0, 0.12, y0);
      ao = clamp(ao, 0.45, 1);
      col.push(ao, ao, ao);
      grid.push({ j, i, phi, y0, x, y, z });
    }
  }
  const idx = [];
  const w = N + 1;
  for (let j = 0; j < rings - 1; j++) {
    for (let i = 0; i < N; i++) {
      const a = j * w + i;
      const b = a + 1;
      const c = a + w;
      const d = c + 1;
      if (j === 0) {
        idx.push(a, c, d);
      } else {
        idx.push(a, b, c, b, d, c);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // stitch the seam normals and set the pole
  const nrm = g.attributes.normal;
  for (let j = 0; j < rings; j++) {
    const a = j * w;
    const b = a + N;
    const nx = nrm.getX(a) + nrm.getX(b);
    const ny = nrm.getY(a) + nrm.getY(b);
    const nz = nrm.getZ(a) + nrm.getZ(b);
    const l = Math.hypot(nx, ny, nz) || 1;
    nrm.setXYZ(a, nx / l, ny / l, nz / l);
    nrm.setXYZ(b, nx / l, ny / l, nz / l);
  }
  for (let i = 0; i <= N; i++) nrm.setXYZ(i, 0, -1, 0);
  return { geometry: g, grid, w };
}

// Find a spot on the bag near (phi, y): position, outward normal, uv.
function surfaceAt(bag, phi, y) {
  let best = null;
  let bd = 1e9;
  for (const v of bag.grid) {
    if (v.i === N) continue;
    const d = Math.abs(angDiff(v.phi, phi)) * 0.3 + Math.abs(v.y0 - y);
    if (d < bd) {
      bd = d;
      best = v;
    }
  }
  const idx = best.j * bag.w + best.i;
  const g = bag.geometry;
  const p = new THREE.Vector3().fromBufferAttribute(g.attributes.position, idx);
  const n = new THREE.Vector3().fromBufferAttribute(g.attributes.normal, idx);
  const uv = new THREE.Vector2().fromBufferAttribute(g.attributes.uv, idx);
  return { p, n, uv };
}

// Lathe along local +Y; profile entries [radius, along, colorHex]
function latheItem(profile, sides) {
  const pts = profile.map((q) => new THREE.Vector2(q[0], q[1]));
  const g = new THREE.LatheGeometry(pts, sides);
  const cols = [];
  const c = new THREE.Color();
  const cnt = g.attributes.position.count;
  const per = profile.length;
  for (let k = 0; k < cnt; k++) {
    c.setHex(profile[k % per][2]);
    cols.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
  return g;
}

function placeAlong(g, origin, dir, roll) {
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  const m = new THREE.Matrix4().compose(origin, q, new THREE.Vector3(1, 1, 1));
  const r = new THREE.Matrix4().makeRotationY(roll || 0);
  g.applyMatrix4(r);
  g.applyMatrix4(m);
  return g;
}

// A ring of torn plastic petals around where an item pokes out.
function collar(bag, spot, dir, innerR, outerR, seed) {
  const R = rng(seed);
  const up = Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const t1 = new THREE.Vector3().crossVectors(dir, up).normalize();
  const t2 = new THREE.Vector3().crossVectors(dir, t1).normalize();
  const M = 8;
  const pos = [];
  const uv = [];
  const col = [];
  const inner = [];
  const spike = [];
  const at = (ang, rad, along) =>
    spot.p
      .clone()
      .addScaledVector(t1, Math.cos(ang) * rad)
      .addScaledVector(t2, Math.sin(ang) * rad)
      .addScaledVector(dir, along);
  for (let m = 0; m < M; m++) {
    inner.push(at((m / M) * Math.PI * 2, innerR, 0.0));
    spike.push(at(((m + 0.5) / M) * Math.PI * 2 + (R() - 0.5) * 0.3, outerR * (0.6 + R() * 0.7), -0.03 + R() * 0.05));
  }
  const all = [...inner, ...spike];
  for (const v of all) {
    pos.push(v.x, v.y, v.z);
    uv.push(spot.uv.x, spot.uv.y);
    col.push(1.5, 1.5, 1.5);
  }
  const idx = [];
  for (let m = 0; m < M; m++) {
    const a = m;
    const b = (m + 1) % M;
    const s = M + m;
    const sp = M + ((m + M - 1) % M);
    idx.push(a, s, b); // tooth between inner a..b
    idx.push(a, sp, s);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function makeTexture() {
  const S = 1024;
  const cv = document.createElement("canvas");
  cv.width = S;
  cv.height = S;
  const c = cv.getContext("2d");
  const R = rng(1234);
  const Y = (v) => (1 - v) * S; // v=1 at the top of the canvas

  c.fillStyle = "#1d2024";
  c.fillRect(0, 0, S, S);

  // soft blotches of light and dark plastic
  for (let k = 0; k < 90; k++) {
    const x = R() * S;
    const y = R() * S;
    const rad = 40 + R() * 110;
    const light = R() < 0.5;
    for (const dx of [-S, 0, S]) {
      const gr = c.createRadialGradient(x + dx, y, 0, x + dx, y, rad);
      const a = 0.05 + R() * 0.05;
      gr.addColorStop(0, light ? `rgba(80,88,100,${a})` : `rgba(0,0,0,${a * 1.6})`);
      gr.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = gr;
      c.fillRect(x + dx - rad, y - rad, rad * 2, rad * 2);
    }
  }

  // the tail and neck run paler where the plastic is stretched and creased
  const gt = c.createLinearGradient(0, Y(1), 0, Y(0.84));
  gt.addColorStop(0, "rgba(90,96,104,0.55)");
  gt.addColorStop(1, "rgba(90,96,104,0)");
  c.fillStyle = gt;
  c.fillRect(0, Y(1), S, Y(0.84) - Y(1));

  // wrinkles: pale ridges with a dark shadow beside them
  const stroke = (x, y, ang, len, light) => {
    for (const dx of [-S, 0, S]) {
      c.beginPath();
      c.moveTo(x + dx, y);
      let px = x;
      let py = y;
      let a = ang;
      for (let s = 0; s < 5; s++) {
        a += (R() - 0.5) * 0.5;
        px += (Math.cos(a) * len) / 5;
        py += (Math.sin(a) * len) / 5;
        c.lineTo(px + dx, py);
      }
      c.stroke();
    }
  };
  for (let k = 0; k < 150; k++) {
    const x = R() * S;
    const y = R() * S;
    const v = 1 - y / S;
    // creases radiate from the neck on the shoulders, wrap sideways lower down
    const rad = smooth(0.45, 0.7, v);
    const ang = rad > R() ? Math.PI / 2 + (R() - 0.5) * 0.7 : (R() - 0.5) * 0.9;
    const len = 60 + R() * 200;
    const wd = 3 + R() * 7;
    c.lineCap = "round";
    c.lineWidth = wd;
    c.strokeStyle = `rgba(0,0,0,${0.22 + R() * 0.2})`;
    stroke(x + wd * 0.9, y + wd * 0.9, ang, len);
    c.lineWidth = wd * 0.5;
    c.strokeStyle = `rgba(135,145,160,${0.1 + R() * 0.14})`;
    stroke(x, y, ang, len);
  }
  for (let k = 0; k < 50; k++) {
    const x = R() * S;
    const y = R() * S;
    c.lineWidth = 1 + R() * 1.5;
    c.strokeStyle = `rgba(150,158,170,${0.06 + R() * 0.1})`;
    stroke(x, y, (R() - 0.5) * 3, 20 + R() * 70);
  }

  // fine scuffs
  c.lineWidth = 1;
  for (let k = 0; k < 70; k++) {
    c.strokeStyle = `rgba(170,175,180,${0.08 + R() * 0.15})`;
    stroke(R() * S, R() * S, R() * Math.PI, 8 + R() * 30);
  }

  // grime up from the ground
  const gg = c.createLinearGradient(0, Y(0), 0, Y(0.2));
  gg.addColorStop(0, "rgba(70,56,40,0.85)");
  gg.addColorStop(0.6, "rgba(60,50,38,0.35)");
  gg.addColorStop(1, "rgba(60,50,38,0)");
  c.fillStyle = gg;
  c.fillRect(0, Y(0.2), S, Y(0) - Y(0.2));
  for (let k = 0; k < 1500; k++) {
    const v = Math.pow(R(), 2.2) * 0.4;
    c.fillStyle = `rgba(${90 + R() * 40},${75 + R() * 30},${55 + R() * 25},${0.1 + R() * 0.3})`;
    c.fillRect(R() * S, Y(v), 1 + R() * 3, 1 + R() * 3);
  }
  // dust specks over everything
  for (let k = 0; k < 2200; k++) {
    c.fillStyle = `rgba(150,145,130,${0.04 + R() * 0.14})`;
    c.fillRect(R() * S, R() * S, 1 + R() * 2, 1 + R() * 2);
  }

  // old wet stains: brown blotch with drips on the front
  const blot = (cx, cy, rad, rgba) => {
    for (let k = 0; k < 7; k++) {
      const a = R() * 6.28;
      const rr = rad * (0.4 + R() * 0.6);
      const x = cx + Math.cos(a) * rad * 0.5;
      const y = cy + Math.sin(a) * rad * 0.4;
      const gr = c.createRadialGradient(x, y, 0, x, y, rr);
      gr.addColorStop(0, rgba);
      gr.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = gr;
      c.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    }
  };
  blot(0.43 * S, Y(0.5), 60, "rgba(86,62,30,0.55)");
  for (const [dx, len] of [[-18, 90], [4, 140], [22, 60]]) {
    const g2 = c.createLinearGradient(0, Y(0.5), 0, Y(0.5) + len);
    g2.addColorStop(0, "rgba(80,58,28,0.5)");
    g2.addColorStop(1, "rgba(80,58,28,0)");
    c.fillStyle = g2;
    c.fillRect(0.43 * S + dx, Y(0.5), 5 + R() * 3, len);
  }
  blot(0.9 * S, Y(0.3), 45, "rgba(60,70,50,0.4)");
  blot(0.18 * S, Y(0.55), 55, "rgba(40,30,25,0.5)");

  // grey duct-tape patch over a split on the right side
  c.save();
  c.translate(0.66 * S, Y(0.36));
  c.rotate(-0.25);
  c.fillStyle = "#6f7377";
  c.fillRect(-48, -22, 96, 44);
  for (let k = 0; k < 120; k++) {
    c.fillStyle = `rgba(${R() < 0.5 ? "20,22,24" : "190,195,200"},${0.05 + R() * 0.15})`;
    c.fillRect(-48 + R() * 96, -22 + R() * 44, 2 + R() * 10, 1);
  }
  c.fillStyle = "rgba(0,0,0,0.35)";
  c.fillRect(-48, 19, 96, 3);
  c.fillStyle = "rgba(255,255,255,0.18)";
  c.fillRect(-48, -22, 96, 2);
  c.strokeStyle = "rgba(0,0,0,0.5)";
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(-48, -22);
  c.lineTo(-44, -14);
  c.lineTo(-48, -6);
  c.stroke();
  c.restore();

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

export default function make() {
  const group = new THREE.Group();
  group.name = "filled-trash-bag";

  const bag = makeBag();
  const bagMat = new THREE.MeshStandardMaterial({
    map: makeTexture(),
    vertexColors: true,
    roughness: 0.42,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const bagMesh = new THREE.Mesh(bag.geometry, bagMat);
  bagMesh.name = "bag";
  group.add(bagMesh);

  // items poking through the plastic
  const bottleSpot = surfaceAt(bag, -0.7, 0.4);
  const canSpot = surfaceAt(bag, 1.2, 0.27);

  const bDir = bottleSpot.n.clone().add(new THREE.Vector3(-0.1, 0.9, 0.2)).normalize();
  const bottle = latheItem(
    [
      [0.0, -0.14, 0x3a6e47],
      [0.034, -0.14, 0x3a6e47],
      [0.034, -0.035, 0x3a6e47],
      [0.0345, -0.034, 0xa8392e],
      [0.0345, 0.03, 0xa8392e],
      [0.034, 0.0305, 0x3f7a4d],
      [0.025, 0.075, 0x4a8a58],
      [0.0125, 0.105, 0x4a8a58],
      [0.0125, 0.124, 0x4a8a58],
      [0.0145, 0.1245, 0xd7d0bb],
      [0.0145, 0.155, 0xd7d0bb],
      [0.0, 0.157, 0xd7d0bb],
    ],
    8
  );
  placeAlong(bottle, bottleSpot.p.clone().addScaledVector(bDir, 0.015), bDir, 0.4);

  const cDir = canSpot.n.clone().add(new THREE.Vector3(0.1, 0.35, 0.45)).normalize();
  const can = latheItem(
    [
      [0.0, -0.14, 0x8e2a24],
      [0.034, -0.14, 0x8e2a24],
      [0.034, -0.02, 0x8e2a24],
      [0.0345, -0.019, 0xcfc9bb],
      [0.0345, 0.012, 0xcfc9bb],
      [0.034, 0.0125, 0x8e2a24],
      [0.034, 0.04, 0x8e2a24],
      [0.0295, 0.058, 0xa8a8a6],
      [0.0325, 0.0585, 0xb4b4b2],
      [0.0325, 0.064, 0xb4b4b2],
      [0.027, 0.064, 0x8a8a88],
      [0.0, 0.057, 0x9c9c9a],
    ],
    10
  );
  placeAlong(can, canSpot.p.clone().addScaledVector(cDir, 0.03), cDir, 0.2);

  const itemMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.15 });
  const items = mergeGeometries([bottle, can].map((g) => g.toNonIndexed()));
  const itemMesh = new THREE.Mesh(items, itemMat);
  itemMesh.name = "bottle-and-can";
  group.add(itemMesh);

  // torn-plastic collars (same bag material)
  const collars = mergeGeometries([
    collar(bag, bottleSpot, bDir, 0.034, 0.075, 11),
    collar(bag, canSpot, cDir, 0.036, 0.07, 23),
  ].map((g) => g.toNonIndexed()));
  const collarMesh = new THREE.Mesh(collars, bagMat);
  collarMesh.name = "tears";
  group.add(collarMesh);

  // the tie around the neck
  const tieMat = new THREE.MeshStandardMaterial({ color: 0xb23a22, roughness: 0.6, metalness: 0.0 });
  const [tx, , tz] = lean(0.692);
  const tie = new THREE.TorusGeometry(0.046, 0.012, 5, 9);
  tie.rotateX(Math.PI / 2);
  tie.scale(1.04, 1, 0.96);
  tie.translate(tx + 0.0, 0.69, tz);
  const knot = new THREE.BoxGeometry(0.03, 0.026, 0.026);
  knot.rotateY(0.5);
  knot.translate(tx + 0.005, 0.692, tz + 0.05);
  const tails = [];
  for (const s of [-1, 1]) {
    const t = new THREE.PlaneGeometry(0.014, 0.1, 1, 3);
    const p = t.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const yy = p.getY(k);
      const f = (0.05 - yy) / 0.1;
      p.setZ(k, p.getZ(k) + f * f * 0.05);
      p.setX(k, p.getX(k) + s * f * 0.03);
    }
    t.computeVertexNormals();
    t.translate(tx + 0.005, 0.655, tz + 0.06);
    tails.push(t.toNonIndexed());
  }
  const tieGeo = mergeGeometries([tie.toNonIndexed(), knot.toNonIndexed(), ...tails]);
  const tieMesh = new THREE.Mesh(
    tieGeo,
    tieMat.clone()
  );
  tieMesh.material.side = THREE.DoubleSide;
  tieMesh.name = "tie";
  group.add(tieMesh);

  group.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return group;
}
