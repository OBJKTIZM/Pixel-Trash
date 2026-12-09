import * as THREE from "three";

// ---------------------------------------------------------------- texture
// One 512 px atlas. Regions (x, y, w, h) in canvas pixels.
const S = 512;
const R = {
  rubber: [0, 0, 256, 256],
  lens: [256, 0, 128, 128],
  rim: [384, 0, 128, 128],
  can: [256, 128, 256, 128],
  cap: [256, 256, 128, 128],
  metal: [384, 256, 128, 128],
  strap: [0, 256, 256, 128],
  hose: [0, 384, 256, 128],
  grille: [256, 384, 128, 128],
  lens2: [384, 384, 128, 128],
};

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  const rnd = rng(7);
  const between = (a, b) => a + (b - a) * rnd();

  const region = (rect, fn) => {
    const [x, y, w, h] = rect;
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.translate(x, y);
    fn(w, h);
    g.restore();
  };
  const blobs = (w, h, n, rmin, rmax, cols, alpha) => {
    for (let i = 0; i < n; i++) {
      g.globalAlpha = between(alpha * 0.4, alpha);
      g.fillStyle = cols[Math.floor(rnd() * cols.length)];
      g.beginPath();
      g.arc(rnd() * w, rnd() * h, between(rmin, rmax), 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
  };
  const scuffs = (w, h, n, col, alpha, len) => {
    g.strokeStyle = col;
    g.lineCap = "round";
    for (let i = 0; i < n; i++) {
      g.globalAlpha = between(alpha * 0.4, alpha);
      g.lineWidth = between(0.6, 2.2);
      const x = rnd() * w, y = rnd() * h, a = rnd() * 6.28, l = between(len * 0.3, len);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      g.stroke();
    }
    g.globalAlpha = 1;
  };

  // rubber face piece: dark olive, grimy, scuffed
  region(R.rubber, (w, h) => {
    g.fillStyle = "#4b5240";
    g.fillRect(0, 0, w, h);
    blobs(w, h, 260, 8, 38, ["#3a4032", "#5d6650", "#444a39"], 0.22);
    blobs(w, h, 200, 1, 4, ["#2a2d24", "#6c7460"], 0.35);
    scuffs(w, h, 90, "#8a9378", 0.3, 26);
    scuffs(w, h, 40, "#22251d", 0.4, 30);
    // dirt gathers toward the bottom and the back edge
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "rgba(40,30,20,0)");
    gr.addColorStop(1, "rgba(40,30,20,0.35)");
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    const gv = g.createLinearGradient(0, 0, 0, h);
    gv.addColorStop(0, "rgba(25,22,16,0.55)");
    gv.addColorStop(0.18, "rgba(25,22,16,0)");
    g.fillStyle = gv;
    g.fillRect(0, 0, w, h);
    // pale dust patches
    blobs(w, h, 14, 14, 40, ["#a39a7c"], 0.12);
  });

  const lensPaint = (rect, cracked) =>
    region(rect, (w, h) => {
      const cx = w / 2, cy = h / 2;
      const gr = g.createRadialGradient(cx, cy, 4, cx, cy, w * 0.52);
      gr.addColorStop(0, "#37464a");
      gr.addColorStop(0.7, "#1b2427");
      gr.addColorStop(1, "#0d1113");
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
      // pale streak of reflected sky
      g.fillStyle = "rgba(210,225,225,0.30)";
      g.beginPath();
      g.moveTo(w * 0.18, h * 0.32);
      g.lineTo(w * 0.42, h * 0.16);
      g.lineTo(w * 0.34, h * 0.42);
      g.lineTo(w * 0.2, h * 0.5);
      g.fill();
      blobs(w, h, 40, 1, 7, ["#70685a", "#2f2a22"], 0.4);
      scuffs(w, h, 22, "#c8d2d2", 0.35, 20);
      if (cracked) {
        g.strokeStyle = "rgba(235,245,245,0.9)";
        g.lineWidth = 1.4;
        const pts = [[0.78, 0.2], [0.62, 0.38], [0.5, 0.5], [0.3, 0.62], [0.12, 0.8]];
        g.beginPath();
        pts.forEach((p, i) => (i ? g.lineTo(p[0] * w, p[1] * h) : g.moveTo(p[0] * w, p[1] * h)));
        g.stroke();
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(0.5 * w, 0.5 * h);
        g.lineTo(0.7 * w, 0.66 * h);
        g.lineTo(0.9 * w, 0.7 * h);
        g.moveTo(0.5 * w, 0.5 * h);
        g.lineTo(0.46 * w, 0.8 * h);
        g.moveTo(0.62 * w, 0.38 * h);
        g.lineTo(0.8 * w, 0.46 * h);
        g.stroke();
      }
      // grime ring at the glass edge
      g.strokeStyle = "rgba(90,78,55,0.55)";
      g.lineWidth = 8;
      g.beginPath();
      g.arc(cx, cy, w * 0.5, 0, 7);
      g.stroke();
    });
  lensPaint(R.lens, true);
  lensPaint(R.lens2, false);

  // rim metal: dull steel, rust, chipped paint
  region(R.rim, (w, h) => {
    g.fillStyle = "#4a4a42";
    g.fillRect(0, 0, w, h);
    blobs(w, h, 40, 3, 12, ["#6a4224", "#3a3a34", "#2a2a26"], 0.5);
    scuffs(w, h, 30, "#9a9a8a", 0.4, 14);
  });

  // filter canister: olive paint, band, stencil, rust
  region(R.can, (w, h) => {
    g.fillStyle = "#505c34";
    g.fillRect(0, 0, w, h);
    blobs(w, h, 160, 4, 24, ["#4c5a30", "#6c7a46", "#55623a"], 0.28);
    // stripe
    g.fillStyle = "#b5651f";
    g.fillRect(0, h * 0.42, w, 10);
    g.fillStyle = "#e0d8b8";
    g.fillRect(0, h * 0.42 + 13, w, 2);
    // stencilled marks (invented)
    g.fillStyle = "#e6e0c4";
    g.font = "bold 20px monospace";
    g.fillText("FILTER K-9", 6, h * 0.3);
    g.font = "bold 13px monospace";
    g.fillText("LOT 0417  NBC", 6, h * 0.82);
    g.fillText("LOT 0417  NBC", 140, h * 0.82);
    g.font = "bold 20px monospace";
    g.fillText("FILTER K-9", 140, h * 0.3);
    // wear
    scuffs(w, h, 90, "#c9c3a4", 0.35, 26);
    blobs(w, h, 18, 2, 9, ["#6a3a1c", "#5a2f14"], 0.4);
    blobs(w, h, 22, 5, 22, ["#2d2a20"], 0.35);
  });

  region(R.cap, (w, h) => {
    g.fillStyle = "#6a6a5e";
    g.fillRect(0, 0, w, h);
    blobs(w, h, 60, 3, 16, ["#7a4a24", "#8e5a2a", "#4a4a40"], 0.5);
    g.strokeStyle = "rgba(30,30,25,0.6)";
    g.lineWidth = 3;
    g.beginPath();
    g.arc(w / 2, h / 2, w * 0.32, 0, 7);
    g.stroke();
    scuffs(w, h, 30, "#b6b6a6", 0.4, 12);
  });

  region(R.metal, (w, h) => {
    g.fillStyle = "#7d7d70";
    g.fillRect(0, 0, w, h);
    blobs(w, h, 50, 3, 14, ["#7a4a24", "#5a3a20", "#a0a090"], 0.45);
    scuffs(w, h, 24, "#c8c8b8", 0.4, 14);
  });

  // webbing: khaki canvas with stitch lines and stains
  region(R.strap, (w, h) => {
    g.fillStyle = "#6f6a4c";
    g.fillRect(0, 0, w, h);
    g.globalAlpha = 0.18;
    g.strokeStyle = "#4a4430";
    g.lineWidth = 1;
    for (let x = 0; x < w; x += 3) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    g.globalAlpha = 1;
    // edge bands and stitching
    g.fillStyle = "#575239";
    g.fillRect(0, 0, w, 14);
    g.fillRect(0, h - 14, w, 14);
    g.strokeStyle = "#2c2a1e";
    g.lineWidth = 2;
    g.setLineDash([6, 5]);
    g.beginPath(); g.moveTo(0, 26); g.lineTo(w, 26); g.moveTo(0, h - 26); g.lineTo(w, h - 26); g.stroke();
    g.setLineDash([]);
    blobs(w, h, 40, 5, 30, ["#4f3f26", "#3a3220", "#a79c78"], 0.3);
  });

  // hose: black ribbed rubber, ribs run across the length (x)
  region(R.hose, (w, h) => {
    g.fillStyle = "#22241f";
    g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 12) {
      const gr = g.createLinearGradient(x, 0, x + 12, 0);
      gr.addColorStop(0, "#14150f");
      gr.addColorStop(0.5, "#4a4d40");
      gr.addColorStop(1, "#14150f");
      g.fillStyle = gr;
      g.fillRect(x, 0, 12, h);
    }
    blobs(w, h, 60, 3, 18, ["#6a5a40", "#2a2a22"], 0.3);
  });

  // front port: steel with a ring of round holes
  region(R.grille, (w, h) => {
    g.fillStyle = "#5e5e54";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#16160f";
    for (let ring = 1; ring <= 3; ring++) {
      const n = ring * 6, rr = ring * 16;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * 6.283;
        g.beginPath();
        g.arc(w / 2 + Math.cos(a) * rr, h / 2 + Math.sin(a) * rr, 4, 0, 7);
        g.fill();
      }
    }
    blobs(w, h, 30, 3, 10, ["#7a4a24", "#9a9a8a"], 0.4);
  });

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---------------------------------------------------------------- geometry kit
const POS = [], NOR = [], UVS = [];

function remapUV(uv, rect) {
  const [x, y, w, h] = rect;
  return [(x + uv[0] * w) / S, 1 - (y + (1 - uv[1]) * h) / S];
}

// Add a geometry to the one big mesh. smooth=true keeps its own normals.
function add(geo, matrix, rect, smooth) {
  let g = geo.clone();
  if (matrix) g.applyMatrix4(matrix);
  if (g.index) g = g.toNonIndexed();
  if (!smooth) g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    POS.push(p.getX(i), p.getY(i), p.getZ(i));
    NOR.push(n.getX(i), n.getY(i), n.getZ(i));
    const t = remapUV([u.getX(i), u.getY(i)], rect);
    UVS.push(t[0], t[1]);
  }
}

// face piece: a loft of 8-sided rings from the open back (z-) to the snout (z+)
function loft(rings, skip) {
  const N = 8, Rn = rings.length;
  const pos = [], uv = [], idx = [];
  rings.forEach((rg, r) => {
    for (let i = 0; i <= N; i++) {
      const th = ((22.5 + 45 * (i % N)) * Math.PI) / 180;
      const c = Math.cos(th), s = Math.sin(th);
      const x = rg.hw * c * (1 - rg.chin * Math.max(0, -s));
      const y = rg.cy + rg.hh * s;
      pos.push(x, y, rg.z);
      uv.push(i / N, r / (Rn - 1));
    }
  });
  for (let r = 0; r < Rn - 1; r++) {
    for (let i = 0; i < N; i++) {
      if (skip && skip.some((k) => k[0] === i && k[1] === r)) continue;
      const a = r * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  // snout cap
  const last = rings[Rn - 1];
  const centre = pos.length / 3;
  pos.push(0, last.cy - 0.004, last.z + 0.012);
  uv.push(0.5, 1);
  for (let i = 0; i < N; i++) {
    const a = (Rn - 1) * (N + 1) + i;
    idx.push(a, a + 1, centre);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // average the normals across the seam so it shades smoothly
  const nrm = g.attributes.normal;
  for (let r = 0; r < Rn; r++) {
    const a = r * (N + 1), b = a + N;
    const v = new THREE.Vector3(
      nrm.getX(a) + nrm.getX(b), nrm.getY(a) + nrm.getY(b), nrm.getZ(a) + nrm.getZ(b)
    ).normalize();
    nrm.setXYZ(a, v.x, v.y, v.z);
    nrm.setXYZ(b, v.x, v.y, v.z);
  }
  return g;
}

// shallow 8-sided dome facing +Z, planar UVs (for lenses and the port face)
function dome(r, rise) {
  const n = 8, pos = [], uv = [];
  const rimPt = (k) => {
    const a = (k / n) * Math.PI * 2;
    return [Math.cos(a) * r, Math.sin(a) * r];
  };
  for (let k = 0; k < n; k++) {
    const a = rimPt(k), b = rimPt(k + 1);
    pos.push(0, 0, rise, a[0], a[1], 0, b[0], b[1], 0);
    uv.push(0.5, 0.5, 0.5 + a[0] / (2 * r), 0.5 + a[1] / (2 * r), 0.5 + b[0] / (2 * r), 0.5 + b[1] / (2 * r));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

// flat ribbon along a list of points, width w, "side" tells which way is across
function ribbon(points, w, side) {
  const pos = [], uv = [], idx = [];
  const n = points.length;
  points.forEach((p, i) => {
    pos.push(p.x - side.x * w / 2, p.y - side.y * w / 2, p.z - side.z * w / 2);
    pos.push(p.x + side.x * w / 2, p.y + side.y * w / 2, p.z + side.z * w / 2);
    uv.push(i / (n - 1), 0, i / (n - 1), 1);
  });
  for (let i = 0; i < n - 1; i++) {
    const a = i * 2;
    idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

const Y = new THREE.Vector3(0, 1, 0);
function place(pos, yaw, pitch, roll) {
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch || 0, yaw || 0, roll || 0, "YXZ"));
  return new THREE.Matrix4().compose(pos, q, new THREE.Vector3(1, 1, 1));
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------------- the model
export default function make() {
  POS.length = NOR.length = UVS.length = 0;

  const yM = 0.112; // height of the face piece's middle above the ground

  // 1. rubber face piece, with a torn hole in the right cheek
  const rings = [
    { z: -0.06, hw: 0.085, hh: 0.112, cy: 0.0, chin: 0.12 },
    { z: -0.022, hw: 0.093, hh: 0.117, cy: 0.002, chin: 0.2 },
    { z: 0.018, hw: 0.084, hh: 0.108, cy: -0.004, chin: 0.3 },
    { z: 0.05, hw: 0.064, hh: 0.088, cy: -0.012, chin: 0.36 },
    { z: 0.066, hw: 0.04, hh: 0.056, cy: -0.026, chin: 0.2 },
  ];
  add(loft(rings, [[7, 2]]), new THREE.Matrix4().makeTranslation(0, yM, 0), R.rubber, true);

  // 2. eye lenses: steel rim + glass dome; the one on the viewer's left is cracked
  const rimGeo = new THREE.CylinderGeometry(0.034, 0.04, 0.03, 8, 1, true).rotateX(Math.PI / 2);
  const glassGeo = dome(0.034, 0.01);
  [[-1, R.lens], [1, R.lens2]].forEach(([sx, lensRect]) => {
    const m = place(V(sx * 0.04, yM + 0.03, 0.058), sx * 0.3, 0.12, 0);
    add(rimGeo, m, R.rim, false);
    const mg = m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.015));
    add(glassGeo, mg, lensRect, false);
  });

  // 3. front port: collar and perforated face for the hose to screw into
  const portY = yM - 0.04;
  const collar = new THREE.CylinderGeometry(0.026, 0.03, 0.034, 8, 1, true).rotateX(Math.PI / 2);
  add(collar, new THREE.Matrix4().makeTranslation(0, portY, 0.082), R.metal, false);
  add(dome(0.026, 0.005), new THREE.Matrix4().makeTranslation(0, portY, 0.099), R.grille, false);

  // 4. canister lying on the ground, beside the mask on the right
  const canR = 0.036, canL = 0.11;
  const canGeo = new THREE.CylinderGeometry(canR, canR, canL, 8, 1, true);
  const capGeo = dome(canR * 0.96, 0.01);
  const canC = V(0.135, canR * 0.93, 0.0);
  const canYaw = 0.12; // axis direction in the XZ plane
  const canM = place(canC, canYaw, 0, 0).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2));
  add(canGeo, canM, R.can, false);
  const axis = V(Math.sin(canYaw), 0, Math.cos(canYaw));
  const endA = canC.clone().addScaledVector(axis, canL / 2);
  const endB = canC.clone().addScaledVector(axis, -canL / 2);
  add(capGeo, place(endA, canYaw, 0, 0).multiply(new THREE.Matrix4().makeRotationZ(0.2)), R.cap, false);
  add(capGeo, place(endB, canYaw + Math.PI, 0, 0), R.cap, false);
  // small neck where the hose meets the canister (its +Z end)
  const neckGeo = new THREE.CylinderGeometry(0.014, 0.016, 0.022, 6, 1, true).rotateX(Math.PI / 2);
  const neckPos = endA.clone().addScaledVector(axis, 0.014);
  add(neckGeo, place(neckPos, canYaw, 0, 0), R.metal, false);

  // 5. ribbed hose from the port to the canister
  const hoseEnd = neckPos.clone().addScaledVector(axis, 0.004);
  const curve = new THREE.CatmullRomCurve3([
    V(0, portY, 0.1),
    V(0.02, portY - 0.02, 0.145),
    V(0.1, 0.034, 0.13),
    hoseEnd,
  ]);
  const tube = new THREE.TubeGeometry(curve, 5, 0.0125, 6, false);
  add(tube, null, R.hose, true);

  // 6. head harness: webbing straps from the rim, draped back over the ground
  const rimZ = -0.058;
  const strapDefs = [
    [-1, 0.075, 0.07, -0.03],
    [-1, 0.06, -0.06, -0.045],
    [1, 0.075, 0.07, 0.03],
    [1, 0.06, -0.06, 0.045],
  ];
  strapDefs.forEach(([sx, ax, ay, ex], k) => {
    const lower = ay < 0;
    const start = V(sx * ax, yM + ay, rimZ);
    const mid = V(sx * (ax + 0.025), lower ? 0.04 : 0.06, -0.13);
    const end = V(sx * Math.abs(ex), 0.004 + k * 0.0008, -0.21);
    const side = V(0, 1, 0).cross(end.clone().sub(start)).normalize();
    add(ribbon([start, mid, end], 0.02, V(side.x, 0, side.z).normalize()), null, R.strap, false);
  });
  // cradle patch at the back where the straps meet
  const patch = ribbon([V(0, 0.0085, -0.2), V(0, 0.0085, -0.245)], 0.09, V(1, 0, 0));
  add(patch, null, R.strap, false);

  // 7. one buckle on the lower left strap
  add(new THREE.BoxGeometry(0.026, 0.006, 0.02), place(V(-0.085, 0.04, -0.13), 0.2, 0.0, 0.0), R.metal, false);

  // ---------------------------------------------------------------- finish
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(POS, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(NOR, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(UVS, 2));
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);

  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(),
    roughness: 0.85,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "gas mask";
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
