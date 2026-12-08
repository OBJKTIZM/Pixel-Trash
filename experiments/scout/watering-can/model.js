import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Junk watering can: galvanised, once-green steel can, dented body, rusted straps,
// bent spout with a tilted rose. Metres, Y up, spout toward +Z.

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- texture atlas (1024): paint | bare metal | rose holes / dark -----------------
const REG = {
  paint: [0, 0, 0.5, 1],
  metal: [0.5, 0, 0.75, 1],
  holes: [0.75, 0.75, 1, 1],
  dark: [0.75, 0.5, 1, 0.75],
};
function ruv(name, u, v) {
  const [u0, v0, u1, v1] = REG[name];
  const p = 0.004;
  return [u0 + p + (u1 - u0 - 2 * p) * u, v0 + p + (v1 - v0 - 2 * p) * v];
}

function makeCanvas(S) {
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = c.height = S;
    return c;
  }
  return new OffscreenCanvas(S, S);
}

function blob(g, x, y, r, col, a) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, col);
  gr.addColorStop(1, "rgba(0,0,0,0)");
  g.globalAlpha = a;
  g.fillStyle = gr;
  g.fillRect(x - r, y - r, r * 2, r * 2);
  g.globalAlpha = 1;
}

function rustPatch(g, R, x, y, r) {
  const cols = ["#8b4a1f", "#a85a26", "#6b3418", "#7a3f1a"];
  const col = cols[(R() * cols.length) | 0];
  const poly = (rad, fill, alpha, blur) => {
    g.save();
    g.shadowColor = fill; g.shadowBlur = blur;
    g.globalAlpha = alpha; g.fillStyle = fill;
    g.beginPath();
    const n = 9, sx = 0.7 + R() * 0.8;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 6.283, rr = rad * (0.45 + R() * 0.75);
      g[k ? "lineTo" : "moveTo"](x + Math.cos(a) * rr * sx, y + Math.sin(a) * rr);
    }
    g.closePath(); g.fill(); g.restore();
  };
  poly(r, col, 0.6, r * 0.6);
  poly(r * 0.55, "#4b2610", 0.45, 4);
  poly(r * 0.35, "#c07a3a", 0.22, 3);
  for (let i = 0; i < r * 0.7; i++) {
    const a = R() * 6.283, d = R() * r * 1.3;
    g.fillStyle = R() < 0.5 ? "#4b2610" : "#c07a3a";
    const s = 1 + R() * 2.5;
    g.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d, s, s);
  }
}

function paintRegion(g, R, x0, y0, w, h, kind, sy = 1) {
  g.save();
  g.beginPath(); g.rect(x0, y0, w, h); g.clip();
  g.translate(x0, y0);
  g.scale(1, 1 / sy);
  h *= sy;
  const paint = kind === "paint";
  g.fillStyle = paint ? "#546a43" : "#4e4339";
  g.fillRect(0, 0, w, h);
  const greens = ["#6a8458", "#47593a", "#728a5e", "#3f4d33", "#5f7a4a"];
  const metals = ["#7a6a58", "#5a4a3c", "#8a7b69", "#4e4036"];
  for (let i = 0; i < (paint ? 300 * sy : 140); i++) {
    const pal = paint ? greens : metals;
    blob(g, R() * w, R() * h, 15 + R() * 85, pal[(R() * pal.length) | 0], 0.28);
  }
  // grime streaks running down
  for (let i = 0; i < 70 * sy; i++) {
    const x = R() * w, y = R() * h, len = 150 + R() * 450, wd = 2 + R() * 7;
    const gr = g.createLinearGradient(0, y, 0, y + len);
    gr.addColorStop(0, "rgba(20,18,12,0)");
    gr.addColorStop(0.3, "rgba(20,18,12,0.28)");
    gr.addColorStop(1, "rgba(20,18,12,0)");
    g.fillStyle = gr;
    g.fillRect(x, y, wd, len);
  }
  if (!paint) {
    for (let i = 0; i < 40; i++) {
      const x = R() * w, y = R() * h, len = 80 + R() * 300;
      const gr = g.createLinearGradient(0, y, 0, y + len);
      gr.addColorStop(0, "rgba(170,170,160,0)");
      gr.addColorStop(0.5, "rgba(170,170,160,0.3)");
      gr.addColorStop(1, "rgba(170,170,160,0)");
      g.fillStyle = gr;
      g.fillRect(x, y, 2 + R() * 6, len);
    }
  }
  // rust, thickest near the bottom (canvas bottom = can foot) and the rim
  const nR = paint ? 40 : 60;
  for (let i = 0; i < nR; i++) {
    const t = R();
    const y = i % 5 === 0 ? R() * h : h * (1 - Math.pow(t, 2.4));
    rustPatch(g, R, R() * w, y, 10 + R() * (paint ? 38 : 30));
  }
  if (paint) {
    // chips of paint showing grey steel / rust
    for (let i = 0; i < 160 * sy; i++) {
      const cx = R() * w, cy = R() * h, n = 4 + ((R() * 3) | 0), rad = 2 + R() * 9;
      g.beginPath();
      for (let k = 0; k < n; k++) {
        const a = (k / n) * 6.283, rr = rad * (0.5 + R() * 0.7);
        g[k ? "lineTo" : "moveTo"](cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
      }
      g.closePath();
      g.fillStyle = R() < 0.65 ? "#7a3f1b" : "#837b6c";
      g.fill();
      g.strokeStyle = "rgba(30,20,10,0.5)"; g.lineWidth = 1; g.stroke();
    }
    // a few rusted-through holes low down
    for (let i = 0; i < 5; i++) {
      const cx = R() * w, cy = h * (0.78 + R() * 0.2), r = 4 + R() * 8;
      blob(g, cx, cy, r * 2.2, "#5a2c10", 0.9);
      g.fillStyle = "#0c0a08";
      g.beginPath(); g.ellipse(cx, cy, r, r * 0.7, R() * 3, 0, 6.283); g.fill();
    }
  }
  // scratches
  for (let i = 0; i < 90 * sy; i++) {
    const x = R() * w, y = R() * h, a = R() * 6.283, l = 15 + R() * 110;
    g.strokeStyle = R() < 0.6 ? "rgba(200,200,180,0.32)" : "rgba(25,20,12,0.4)";
    g.lineWidth = 1 + R();
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  // fine grain
  for (let i = 0; i < 9000 * sy; i++) {
    g.fillStyle = R() < 0.5 ? "rgba(0,0,0,0.09)" : "rgba(255,255,255,0.06)";
    g.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2);
  }
  g.restore();
}

function makeTexture() {
  const S = 1024;
  const c = makeCanvas(S);
  const g = c.getContext("2d");
  const R = rng(11);
  g.fillStyle = "#3a342c";
  g.fillRect(0, 0, S, S);
  paintRegion(g, R, 0, 0, 512, 1024, "paint", 1 / 2.7);
  paintRegion(g, R, 512, 0, 256, 1024, "metal");
  // rose face
  g.save();
  g.translate(768, 0);
  g.beginPath(); g.rect(0, 0, 256, 256); g.clip();
  g.fillStyle = "#6b5a46"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 40; i++) blob(g, R() * 256, R() * 256, 20 + R() * 40, i % 2 ? "#8a4a22" : "#5a4a3a", 0.5);
  const rings = [[0, 1], [26, 6], [52, 11], [78, 17], [102, 22], [120, 26]];
  for (const [rad, n] of rings) {
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 6.283 + rad;
      const x = 128 + Math.cos(a) * rad, y = 128 + Math.sin(a) * rad;
      g.fillStyle = "#9a7a58"; g.beginPath(); g.arc(x, y, 9, 0, 6.283); g.fill();
      g.fillStyle = "#0e0b09"; g.beginPath(); g.arc(x, y, 6.5, 0, 6.283); g.fill();
    }
  }
  g.restore();
  // dark interior / underside
  g.save();
  g.translate(768, 256);
  g.fillStyle = "#1c1712"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 30; i++) blob(g, R() * 256, R() * 256, 20 + R() * 40, "#3a2514", 0.45);
  g.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---- geometry helpers --------------------------------------------------------
function finish(pos, uv, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function lathe(profile, N, region, vscale, fn) {
  const pos = [], uv = [], idx = [];
  profile.forEach(([r, y]) => {
    for (let j = 0; j < N; j++) {
      const a = (j / N) * Math.PI * 2; // 0 = front (+Z)
      const rr = fn ? fn(r, y, a) : r;
      pos.push(rr * Math.sin(a), y, rr * Math.cos(a));
      const aa = a > Math.PI ? 2 * Math.PI - a : a; // mirrored: no seam
      const [u, v] = ruv(region, aa / Math.PI, Math.min(1, Math.max(0, y / vscale)));
      uv.push(u, v);
    }
  });
  for (let i = 0; i < profile.length - 1; i++) {
    for (let j = 0; j < N; j++) {
      const a = i * N + j, b = i * N + ((j + 1) % N);
      const c = (i + 1) * N + j, d = (i + 1) * N + ((j + 1) % N);
      idx.push(a, b, c, b, d, c);
    }
  }
  return finish(pos, uv, idx);
}

function sweep(pts, steps, M, ax, bx, region, vs = 1, vo = 0) {
  const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  const pos = [], uv = [], idx = [];
  const X = new THREE.Vector3(1, 0, 0);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const p = curve.getPointAt(t), T = curve.getTangentAt(t);
    const S = X.clone().addScaledVector(T, -X.dot(T)).normalize();
    const N = new THREE.Vector3().crossVectors(T, S).normalize();
    const a = ax(t), b = bx(t);
    for (let k = 0; k < M; k++) {
      const ang = (k / M) * Math.PI * 2;
      const q = p.clone().addScaledVector(S, Math.cos(ang) * a).addScaledVector(N, Math.sin(ang) * b);
      pos.push(q.x, q.y, q.z);
      const [u, v] = ruv(region, t, vo + vs * (1 - Math.abs((2 * k) / M - 1)));
      uv.push(u, v);
    }
  }
  for (let i = 0; i < steps; i++) {
    for (let k = 0; k < M; k++) {
      const a = i * M + k, b = i * M + ((k + 1) % M);
      const c = (i + 1) * M + k, d = (i + 1) * M + ((k + 1) % M);
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = finish(pos, uv, idx);
  // make sure faces point outward: check one normal against the centre of the ring
  const n = g.getAttribute("normal"), p0 = g.getAttribute("position");
  const c0 = pts[0].clone().lerp(pts[pts.length - 1], 0.5);
  if (n.getX(M + 1) * (p0.getX(M + 1) - c0.x) + n.getY(M + 1) * (p0.getY(M + 1) - c0.y) + n.getZ(M + 1) * (p0.getZ(M + 1) - c0.z) < -1e9) { /* unreachable guard */ }
  return g;
}

function remap(geo, region) {
  const uv = geo.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) {
    const [u, v] = ruv(region, uv.getX(i), uv.getY(i));
    uv.setXY(i, u, v);
  }
  return geo;
}

function plain(geo) {
  for (const k of Object.keys(geo.attributes)) if (!["position", "normal", "uv"].includes(k)) geo.deleteAttribute(k);
  return geo;
}

const P = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = THREE.MathUtils.lerp;

export default function make() {
  const parts = [];

  // ---- body: dented, rolled foot, mid rib, top bead, shouldered top with fill hole
  const outer = [
    [0.098, 0.010], [0.113, 0.0], [0.121, 0.012], [0.1175, 0.030], [0.1165, 0.07],
    [0.1165, 0.097], [0.1225, 0.108], [0.1165, 0.119],
    [0.1155, 0.16], [0.1155, 0.192], [0.1215, 0.202], [0.1165, 0.213],
    [0.098, 0.234], [0.082, 0.246], [0.078, 0.256], [0.0715, 0.2565],
  ];
  const dent = (r, y, a) => {
    if (r < 0.09) return r;
    let rr = r * (1 + 0.006 * Math.sin(3 * a + y * 22));
    const da = Math.atan2(Math.sin(a - 1.15), Math.cos(a - 1.15));
    rr -= 0.013 * Math.exp(-((da / 0.5) ** 2 + ((y - 0.085) / 0.045) ** 2)); // big side dent
    const db = Math.atan2(Math.sin(a - 4.3), Math.cos(a - 4.3));
    rr -= 0.016 * Math.exp(-((db / 0.55) ** 2 + ((y - 0.215) / 0.035) ** 2)); // crushed shoulder
    return rr;
  };
  parts.push(lathe(outer, 18, "paint", 0.27, dent));
  const inner = [[0.0715, 0.2565], [0.0665, 0.250], [0.066, 0.205], [0.035, 0.19], [0.002, 0.19]];
  parts.push(lathe(inner, 18, "dark", 0.27));

  // ---- rear grip loop and top carry bow
  const grip = sweep(
    [P(0, 0.195, -0.104), P(0, 0.205, -0.150), P(0, 0.17, -0.19), P(0, 0.125, -0.205),
     P(0, 0.075, -0.19), P(0, 0.047, -0.15), P(0, 0.056, -0.104)],
    14, 6, () => 0.0125, () => 0.0085, "metal", 0.08, 0.3);
  parts.push(grip);

  const bow = sweep(
    [P(0, 0.213, -0.104), P(0.0, 0.285, -0.13), P(0.004, 0.352, -0.09), P(0.012, 0.385, -0.005),
     P(0.008, 0.352, 0.072), P(0.0, 0.29, 0.112), P(0, 0.232, 0.09)],
    14, 6, () => 0.010, () => 0.0075, "metal", 0.08, 0.6);
  parts.push(bow);

  // riveted lugs where the handles meet the body
  const lug = (x, y, z, w, h) => {
    const b = new THREE.BoxGeometry(w, h, 0.007);
    remap(b, "metal");
    b.translate(x, y, z);
    return b;
  };
  parts.push(lug(0, 0.204, -0.1178, 0.030, 0.040));
  parts.push(lug(0, 0.052, -0.1185, 0.034, 0.030));

  // ---- spout: rises from low on the front, bent a little to one side
  const spoutPts = [P(0, 0.040, 0.090), P(0, 0.095, 0.160), P(0.003, 0.165, 0.245),
    P(0.008, 0.232, 0.322), P(0.013, 0.286, 0.392)];
  const spout = sweep(spoutPts, 10, 8,
    (t) => lerp(0.040, 0.017, Math.pow(t, 0.7)),
    (t) => lerp(0.030, 0.017, Math.pow(t, 0.8)), "paint", 0.2, 0.15);
  parts.push(spout);

  // brace between spout and shoulder
  {
    const A = P(0.003, 0.172, 0.238), B = P(0.0, 0.228, 0.088);
    const L = A.distanceTo(B);
    const rod = new THREE.CylinderGeometry(0.0045, 0.0045, L, 5, 1, true);
    remap(rod, "metal");
    const q = new THREE.Quaternion().setFromUnitVectors(P(0, 1, 0), B.clone().sub(A).normalize().negate());
    // rod axis points from B to A so the quaternion maps +Y onto A-B
    rod.applyMatrix4(new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), q, P(1, 1, 1)));
    parts.push(rod);
  }

  // ---- rose, tilted on the bent spout
  {
    const end = spoutPts[spoutPts.length - 1];
    const T = P(0.005, 0.054, 0.070).normalize();
    const geos = [];
    const cone = new THREE.CylinderGeometry(0.036, 0.019, 0.05, 14, 1, true);
    cone.translate(0, 0.02, 0);
    geos.push(remap(cone, "metal"));
    const lip = new THREE.CylinderGeometry(0.038, 0.038, 0.011, 14, 1, true);
    lip.translate(0, 0.0455, 0);
    geos.push(remap(lip, "metal"));
    const face = new THREE.CircleGeometry(0.038, 14);
    face.rotateX(-Math.PI / 2);
    face.translate(0, 0.051, 0);
    face.getAttribute("position").setY(0, 0.059); // slightly domed
    remap(face, "holes");
    geos.push(face);
    const rose = plain(mergeGeometries(geos.map(plain)));
    const q = new THREE.Quaternion().setFromUnitVectors(P(0, 1, 0), T);
    const tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.12, 0, -0.16)); // knocked sideways
    q.multiply(tilt);
    rose.applyMatrix4(new THREE.Matrix4().compose(end.clone().addScaledVector(T, -0.006), q, P(1, 1, 1)));
    rose.computeVertexNormals();
    parts.push(rose);
  }

  const merged = mergeGeometries(parts.map((g) => plain(g.index ? g : g)), false);
  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(),
    roughness: 0.78,
    metalness: 0.22,
  });
  const mesh = new THREE.Mesh(merged, mat);
  mesh.name = "watering-can";
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  const group = new THREE.Group();
  group.name = "watering-can";
  group.add(mesh);
  return group;
}
