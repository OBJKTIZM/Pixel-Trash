import * as THREE from "three";

// Rotary desk phone, faded red, found as junk. Metres, Y up, front +Z.
// One 512 px atlas: A dial wheel, B body paint, C dark plastic/cord, D dull metal.

const ATLAS = 512;
const REG = {
  A: [0, 0, 256, 256],
  B: [256, 0, 256, 256],
  C: [0, 256, 256, 256],
  D: [256, 256, 256, 128],
};
const INSET = 6;

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// uv for point (a,b) in 0..1 inside a region (b = 0 at the bottom)
function regionUV(key, a, b) {
  const [rx, ry, rw, rh] = REG[key];
  const x = rx + INSET + a * (rw - 2 * INSET);
  const y = ry + INSET + (1 - b) * (rh - 2 * INSET);
  return [x / ATLAS, 1 - y / ATLAS];
}

function remapNative(geom, key) {
  const uv = geom.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const [u, v] = regionUV(key, uv.getX(i), uv.getY(i));
    uv.setXY(i, u, v);
  }
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = ATLAS;
  const g = c.getContext("2d");
  const r = rng(7);
  g.fillStyle = "#222";
  g.fillRect(0, 0, ATLAS, ATLAS);

  // ---- B: faded red body paint, grimy
  {
    const [x, y, w, h] = REG.B;
    g.fillStyle = "#7c241f";
    g.fillRect(x, y, w, h);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `rgba(170,85,65,${0.04 + r() * 0.06})`;
      g.beginPath();
      g.ellipse(x + r() * w, y + r() * h * 0.7, 20 + r() * 40, 12 + r() * 26, r() * 3, 0, 7);
      g.fill();
    }
    for (let i = 0; i < 1400; i++) {
      g.fillStyle = r() < 0.5 ? "rgba(40,15,10,0.22)" : "rgba(210,150,120,0.14)";
      g.fillRect(x + r() * w, y + r() * h, 1 + r() * 2, 1 + r() * 2);
    }
    // grime sinks to the bottom of every face
    const gr = g.createLinearGradient(0, y + h * 0.35, 0, y + h);
    gr.addColorStop(0, "rgba(35,25,15,0)");
    gr.addColorStop(1, "rgba(35,25,15,0.65)");
    g.fillStyle = gr;
    g.fillRect(x, y, w, h);
    // drip streaks
    for (let i = 0; i < 26; i++) {
      const sx = x + r() * w;
      const sy = y + h * (0.4 + r() * 0.4);
      g.fillStyle = `rgba(30,22,14,${0.12 + r() * 0.2})`;
      g.fillRect(sx, sy, 1 + r() * 3, h - (sy - y));
    }
    // scratches
    g.strokeStyle = "rgba(225,190,165,0.45)";
    g.lineWidth = 1;
    for (let i = 0; i < 14; i++) {
      const sx = x + r() * w, sy = y + r() * h;
      g.beginPath();
      g.moveTo(sx, sy);
      g.lineTo(sx + (r() - 0.5) * 50, sy + (r() - 0.5) * 24);
      g.stroke();
    }
    // chipped paint down to dark plastic
    for (let i = 0; i < 3; i++) {
      const cx = x + 40 + r() * (w - 80), cy = y + 30 + r() * (h - 90);
      g.fillStyle = "#1c1814";
      g.beginPath();
      g.ellipse(cx, cy, 5 + r() * 6, 3 + r() * 4, r() * 3, 0, 7);
      g.fill();
      g.beginPath();
      g.ellipse(cx + 6, cy + 3, 3, 2, 1, 0, 7);
      g.fill();
    }
    // a long crack
    g.strokeStyle = "#140f0c";
    g.lineWidth = 2;
    g.beginPath();
    let px = x + 150, py = y + 40;
    g.moveTo(px, py);
    for (let k = 0; k < 12; k++) {
      px += (r() - 0.35) * 14;
      py += 8 + r() * 10;
      g.lineTo(px, py);
    }
    g.stroke();
  }

  // ---- C: dark plastic / rubber
  {
    const [x, y, w, h] = REG.C;
    g.fillStyle = "#26231f";
    g.fillRect(x, y, w, h);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.3)" : "rgba(120,110,95,0.16)";
      g.fillRect(x + r() * w, y + r() * h, 1 + r() * 2, 1 + r() * 2);
    }
    for (let i = 0; i < 10; i++) {
      g.fillStyle = "rgba(110,95,70,0.18)";
      g.beginPath();
      g.ellipse(x + r() * w, y + r() * h, 12 + r() * 30, 6 + r() * 14, r() * 3, 0, 7);
      g.fill();
    }
  }

  // ---- D: dull metal with rust
  {
    const [x, y, w, h] = REG.D;
    g.fillStyle = "#8a8b86";
    g.fillRect(x, y, w, h);
    for (let i = 0; i < 700; i++) {
      g.fillStyle = r() < 0.5 ? "rgba(40,40,40,0.25)" : "rgba(235,235,225,0.2)";
      g.fillRect(x + r() * w, y + r() * h, 1 + r() * 2, 1 + r() * 2);
    }
    for (let i = 0; i < 26; i++) {
      g.fillStyle = `rgba(140,70,25,${0.25 + r() * 0.35})`;
      g.beginPath();
      g.ellipse(x + r() * w, y + r() * h, 3 + r() * 14, 2 + r() * 8, r() * 3, 0, 7);
      g.fill();
    }
  }

  // ---- A: dial wheel (cream, ten finger holes with numerals)
  {
    const [x, y, w, h] = REG.A;
    const cx = x + w / 2, cy = y + h / 2;
    const R = w / 2 - INSET - 1;
    g.fillStyle = "#26231f";
    g.fillRect(x, y, w, h);
    g.fillStyle = "#b9ad88";
    g.beginPath();
    g.arc(cx, cy, R, 0, 7);
    g.fill();
    for (let i = 0; i < 500; i++) {
      const a = r() * 6.283, d = Math.sqrt(r()) * R;
      g.fillStyle = r() < 0.5 ? "rgba(90,70,40,0.2)" : "rgba(255,250,230,0.18)";
      g.fillRect(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1 + r() * 2, 1 + r() * 2);
    }
    // stained edge
    g.strokeStyle = "rgba(80,60,30,0.5)";
    g.lineWidth = 8;
    g.beginPath();
    g.arc(cx, cy, R - 4, 0, 7);
    g.stroke();
    // finger holes: 1 nearest the stop at 125 deg, 0 farthest
    const holeR = 27, ringR = R - holeR - 8;
    g.font = "bold 34px sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    for (let k = 1; k <= 10; k++) {
      const th = ((85 - 30 * (k - 1)) * Math.PI) / 180;
      const hx = cx + Math.sin(th) * ringR, hy = cy - Math.cos(th) * ringR;
      g.fillStyle = "#171410";
      g.beginPath();
      g.arc(hx, hy, holeR, 0, 7);
      g.fill();
      g.fillStyle = "#e6dcbc";
      g.fillText(String(k % 10), hx, hy + 2);
    }
    // centre card
    g.fillStyle = "#a89c78";
    g.beginPath();
    g.arc(cx, cy, 34, 0, 7);
    g.fill();
    g.fillStyle = "#171410";
    g.beginPath();
    g.arc(cx, cy, 5, 0, 7);
    g.fill();
    // a rust bloom on the wheel
    g.fillStyle = "rgba(130,65,25,0.4)";
    g.beginPath();
    g.ellipse(cx - 40, cy + 60, 30, 16, 0.6, 0, 7);
    g.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---------- helpers
function loft(rings, cap, key) {
  // rings: arrays of 8 Vector3, bottom to top; returns flat-shaded geometry
  const pos = [];
  const tri = (a, b, c, out) => {
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
    const cen = new THREE.Vector3().add(a).add(b).add(c).multiplyScalar(1 / 3);
    const outward = new THREE.Vector3(cen.x, 0, cen.z - out.z);
    if (n.dot(outward) < 0) [b, c] = [c, b];
    pos.push(a, b, c);
  };
  const center = new THREE.Vector3(0, 0, -0.04);
  for (let i = 0; i < rings.length - 1; i++) {
    for (let j = 0; j < 8; j++) {
      const j2 = (j + 1) % 8;
      const A = rings[i][j], B = rings[i][j2], C = rings[i + 1][j2], D = rings[i + 1][j];
      tri(A, B, C, center);
      tri(A, C, D, center);
    }
  }
  if (cap) {
    const top = rings[rings.length - 1];
    for (let j = 1; j < 7; j++) {
      let a = top[0], b = top[j], c = top[j + 1];
      const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
      if (n.y < 0) [b, c] = [c, b];
      pos.push(a, b, c);
    }
  }
  const g = new THREE.BufferGeometry();
  const arr = new Float32Array(pos.length * 3);
  pos.forEach((p, i) => p.toArray(arr, i * 3));
  g.setAttribute("position", new THREE.BufferAttribute(arr, 3));
  g.computeVertexNormals();
  g.computeBoundingBox();
  const bb = g.boundingBox;
  const size = new THREE.Vector3().subVectors(bb.max, bb.min);
  const nrm = g.attributes.normal, p = g.attributes.position;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i += 3) {
    const nx = Math.abs(nrm.getX(i)), ny = Math.abs(nrm.getY(i)), nz = Math.abs(nrm.getZ(i));
    for (let k = 0; k < 3; k++) {
      const x = (p.getX(i + k) - bb.min.x) / size.x;
      const y = (p.getY(i + k) - bb.min.y) / size.y;
      const z = (p.getZ(i + k) - bb.min.z) / size.z;
      let a, b;
      if (ny >= nx && ny >= nz) { a = x; b = z; }
      else if (nx >= nz) { a = z; b = y; }
      else { a = x; b = y; }
      const [u, v] = regionUV(key, a, b);
      uv[(i + k) * 2] = u;
      uv[(i + k) * 2 + 1] = v;
    }
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}

function tube(points, radii, sides, key, capEnd) {
  const n = points.length;
  const pts = points.map((p) => new THREE.Vector3(...p));
  const pos = [], uv = [], idx = [];
  let normal = null;
  for (let i = 0; i < n; i++) {
    const t = new THREE.Vector3()
      .subVectors(pts[Math.min(i + 1, n - 1)], pts[Math.max(i - 1, 0)])
      .normalize();
    if (!normal) {
      const ref = Math.abs(t.z) < 0.9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);
      normal = new THREE.Vector3().crossVectors(t, ref).normalize();
    } else {
      normal = normal.clone().addScaledVector(t, -normal.dot(t)).normalize();
    }
    const bin = new THREE.Vector3().crossVectors(t, normal);
    for (let j = 0; j < sides; j++) {
      const ph = (j / sides) * Math.PI * 2;
      const p = pts[i]
        .clone()
        .addScaledVector(normal, Math.cos(ph) * radii[i])
        .addScaledVector(bin, Math.sin(ph) * radii[i]);
      pos.push(p.x, p.y, p.z);
      const [u, v] = regionUV(key, j / sides, i / (n - 1));
      uv.push(u, v);
    }
  }
  const quads = [];
  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < sides; j++) {
      const j2 = (j + 1) % sides;
      quads.push([i * sides + j, (i + 1) * sides + j, (i + 1) * sides + j2, i * sides + j2]);
    }
  }
  // check winding on the first quad against the outward direction
  const V = (k) => new THREE.Vector3(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]);
  const q = quads[0];
  const nrm = new THREE.Vector3()
    .subVectors(V(q[1]), V(q[0]))
    .cross(new THREE.Vector3().subVectors(V(q[3]), V(q[0])));
  const out = V(q[0]).sub(pts[0]);
  const flip = nrm.dot(out) < 0;
  for (const [a, b, c, d] of quads) {
    if (flip) idx.push(a, c, b, a, d, c);
    else idx.push(a, b, c, a, c, d);
  }
  if (capEnd) {
    const last = (n - 1) * sides;
    for (let j = 1; j < sides - 1; j++) {
      const tri = [last, last + j, last + j + 1];
      const nn = new THREE.Vector3()
        .subVectors(V(tri[1]), V(tri[0]))
        .cross(new THREE.Vector3().subVectors(V(tri[2]), V(tri[0])));
      const dir = new THREE.Vector3().subVectors(pts[n - 1], pts[n - 2]);
      if (nn.dot(dir) < 0) idx.push(tri[0], tri[2], tri[1]);
      else idx.push(...tri);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function ring8(y, hx, zf, zb, c) {
  return [
    new THREE.Vector3(-hx + c, y, zf),
    new THREE.Vector3(hx - c, y, zf),
    new THREE.Vector3(hx, y, zf - c),
    new THREE.Vector3(hx, y, zb + c),
    new THREE.Vector3(hx - c, y, zb),
    new THREE.Vector3(-hx + c, y, zb),
    new THREE.Vector3(-hx, y, zb + c),
    new THREE.Vector3(-hx, y, zf - c),
  ];
}

export default function make() {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(),
    roughness: 0.62,
    metalness: 0.0,
  });
  const add = (geom, parent = group) => {
    const m = new THREE.Mesh(geom, mat);
    parent.add(m);
    return m;
  };

  // ---- base: lip at the bottom, sloped dial face, flat shelf on top
  const rings = [
    ring8(0.0, 0.108, 0.094, -0.092, 0.022),
    ring8(0.022, 0.11, 0.095, -0.092, 0.024),
    ring8(0.095, 0.098, 0.02, -0.075, 0.02),
    ring8(0.108, 0.09, 0.01, -0.068, 0.016),
  ];
  add(loft(rings, true, "B"));

  // ---- dial, set on the front slope
  const slopeMid = new THREE.Vector3(0, 0.0585, 0.0575);
  const tilt = -Math.atan2(0.716, 0.697);
  const dial = new THREE.Group();
  dial.position.copy(slopeMid).add(new THREE.Vector3(0, 0.716, 0.697).multiplyScalar(0.0006));
  dial.rotation.x = tilt;
  group.add(dial);

  const plate = new THREE.CircleGeometry(0.04, 16);
  {
    const uv = plate.attributes.uv;
    const [rx, ry, rw] = REG.A;
    for (let i = 0; i < uv.count; i++) {
      const a = uv.getX(i), b = uv.getY(i);
      const R = (rw / 2 - INSET - 1) / ATLAS;
      const u = (rx + rw / 2) / ATLAS + (a - 0.5) * 2 * R;
      const v = 1 - (ry + rw / 2) / ATLAS + (b - 0.5) * 2 * R;
      uv.setXY(i, u, v);
    }
  }
  const plateMesh = add(plate, dial);
  plateMesh.position.z = 0.004;

  const rim = new THREE.RingGeometry(0.0395, 0.047, 16);
  remapNative(rim, "D");
  add(rim, dial).position.z = 0.0055;

  const hub = new THREE.CircleGeometry(0.009, 8);
  remapNative(hub, "D");
  add(hub, dial).position.z = 0.0065;

  const stopAng = (125 * Math.PI) / 180;
  const stop = new THREE.BoxGeometry(0.006, 0.013, 0.008);
  remapNative(stop, "D");
  const stopMesh = add(stop, dial);
  stopMesh.position.set(Math.sin(stopAng) * 0.0445, Math.cos(stopAng) * 0.0445, 0.008);
  stopMesh.rotation.z = -stopAng;

  // ---- handset resting on the shelf, a little askew
  const hs = new THREE.Group();
  hs.position.set(0.004, 0, 0);
  hs.rotation.y = 0.045;
  group.add(hs);

  for (const sx of [-1, 1]) {
    const cup = new THREE.CylinderGeometry(0.023, 0.033, 0.05, 8, 1, false);
    remapNative(cup, "B");
    // caps share the body paint; the bottom cap faces the cradle and is hidden
    const m = add(cup, hs);
    m.position.set(sx * 0.075, 0.108 + 0.025, -0.032);
  }
  // arched handle
  const handle = tube(
    [
      [-0.078, 0.145, -0.032],
      [-0.048, 0.166, -0.032],
      [0, 0.172, -0.032],
      [0.048, 0.166, -0.032],
      [0.078, 0.145, -0.032],
    ],
    [0.012, 0.0125, 0.013, 0.0125, 0.012],
    6,
    "B",
    false
  );
  add(handle, hs);

  // ---- cords: one coiled-ish to the handset, one cut and trailing on the floor
  const cordA = tube(
    [
      [-0.098, 0.122, -0.03],
      [-0.122, 0.105, -0.04],
      [-0.128, 0.075, -0.05],
      [-0.109, 0.045, -0.05],
    ],
    [0.0035, 0.0035, 0.0035, 0.0035],
    4,
    "C",
    false
  );
  add(cordA);
  const cordB = tube(
    [
      [-0.04, 0.04, -0.09],
      [-0.052, 0.02, -0.13],
      [-0.085, 0.006, -0.17],
      [-0.12, 0.005, -0.2],
      [-0.15, 0.005, -0.215],
    ],
    [0.0045, 0.0045, 0.0045, 0.0045, 0.0045],
    4,
    "C",
    true
  );
  add(cordB);

  return group;
}
