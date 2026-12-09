import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Old painted-steel watering can, about 5 litres. Front (spout) faces +Z.
// One 1024px texture; layout in 512-unit space (drawn at 2x):
//   body outside  (0,0)   512x256
//   spout/handles (0,256) 384x128
//   rose face     (384,256) 128x128
//   body inside   (0,384) 512x64

const TEX = 512;
const R_BODY = { x: 0, y: 0, w: 512, h: 256 };
const R_METAL = { x: 0, y: 256, w: 384, h: 128 };
const R_ROSE = { x: 384, y: 256, w: 128, h: 128 };
const R_INNER = { x: 0, y: 384, w: 512, h: 64 };

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function jag(g, cx, cy, rad, rnd, fill) {
  const n = 11 + Math.floor(rnd() * 5);
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rnd() * 0.4;
    const r = rad * (0.3 + rnd() * 0.9);
    const x = cx + Math.cos(a) * r * (1 + rnd() * 0.5);
    const y = cy + Math.sin(a) * r * 0.8;
    i ? g.lineTo(x, y) : g.moveTo(x, y);
  }
  g.closePath();
  g.fillStyle = fill;
  g.fill();
}

function paintSurface(g, R, rnd, o) {
  const { x, y, w, h } = R;
  g.save();
  g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = "#587c6a"; g.fillRect(x, y, w, h);
  const offs = o.wrap ? [-w, 0, w] : [0];
  // tonal blotches
  for (let k = 0; k < 70; k++) {
    const cx = x + rnd() * w, cy = y + rnd() * h, rr = 14 + rnd() * 50;
    const light = rnd() < 0.5;
    for (const dx of offs) {
      const gr = g.createRadialGradient(cx + dx, cy, 0, cx + dx, cy, rr);
      gr.addColorStop(0, light ? "rgba(150,185,160,0.20)" : "rgba(30,55,45,0.22)");
      gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr; g.fillRect(cx + dx - rr, cy - rr, rr * 2, rr * 2);
    }
  }
  // dirt streaks
  for (let k = 0; k < 90; k++) {
    const cx = x + rnd() * w, cy = y + rnd() * h;
    const len = 20 + rnd() * 80, wd = 0.6 + rnd() * 2.2;
    g.fillStyle = `rgba(${40 + rnd() * 30},${30 + rnd() * 20},20,${0.05 + rnd() * 0.10})`;
    for (const dx of offs) {
      if (o.vertical) g.fillRect(cx + dx, cy, wd, len); else g.fillRect(cx + dx, cy, len, wd);
    }
  }
  if (o.mid) o.mid(g, rnd);
  // chips: galvanized steel with a rust edge
  for (let k = 0; k < o.chips; k++) {
    const cx = x + rnd() * w;
    const cy = o.bottomBias ? y + h * (1 - Math.pow(rnd(), 2.2)) : y + rnd() * h;
    const rad = 2 + rnd() * 8 * (rnd() < 0.12 ? 2 : 1);
    for (const dx of offs) {
      jag(g, cx + dx, cy, rad * 1.5, mulberry32(k * 31 + 5), "rgba(120,55,25,0.55)");
      jag(g, cx + dx, cy, rad * 0.8, mulberry32(k * 31 + 5), rnd() < 0.25 ? "#7d7f7a" : (rnd() < 0.5 ? "#6e3a1d" : "#8d4b24"));
    }
  }
  // rust bloom
  for (let k = 0; k < o.rust; k++) {
    const cx = x + rnd() * w;
    const cy = o.bottomBias ? y + h * (1 - Math.pow(rnd(), 1.8) * 0.7) : y + rnd() * h;
    const rr = 12 + rnd() * 40;
    for (const dx of offs) {
      const gr = g.createRadialGradient(cx + dx, cy, 0, cx + dx, cy, rr);
      gr.addColorStop(0, "rgba(140,64,26,0.65)");
      gr.addColorStop(0.6, "rgba(110,50,22,0.3)");
      gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr; g.fillRect(cx + dx - rr, cy - rr, rr * 2, rr * 2);
    }
  }
  // speckle
  for (let k = 0; k < 5000; k++) {
    const light = rnd() < 0.5;
    g.fillStyle = light ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.07)";
    g.fillRect(x + rnd() * w, y + rnd() * h, 1 + rnd() * 1.5, 1 + rnd() * 1.5);
  }
  g.restore();
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 1024;
  const g = c.getContext("2d");
  g.scale(2, 2);
  const rnd = mulberry32(11);
  g.fillStyle = "#333"; g.fillRect(0, 0, TEX, TEX);

  // body outside, with a worn stencil on the front (u = 0.5)
  paintSurface(g, R_BODY, rnd, {
    wrap: true, vertical: true, chips: 90, rust: 30, bottomBias: true,
    mid(g) {
      g.save();
      g.translate(256, 92);
      g.fillStyle = "rgba(232,223,190,0.88)";
      g.fillRect(-70, -30, 140, 3);
      g.fillRect(-70, 30, 140, 3);
      g.scale(0.58, 1);
      g.textAlign = "center"; g.textBaseline = "middle";
      g.font = "bold 30px Impact, 'Arial Narrow', sans-serif";
      g.fillText("PETAL-MATIC", 0, -6);
      g.font = "bold 13px Arial, sans-serif";
      g.fillText("5 LITRES - GALV.", 0, 20);
      g.restore();
      // small flower mark
      g.save(); g.translate(256, 55); g.fillStyle = "rgba(232,223,190,0.8)";
      for (let i = 0; i < 6; i++) {
        g.beginPath(); g.ellipse(Math.cos(i * 1.047) * 5, Math.sin(i * 1.047) * 5, 3.2, 2, i * 1.047, 0, 7); g.fill();
      }
      g.restore();
    },
  });
  // spout and handles: same paint, harder worn
  paintSurface(g, R_METAL, rnd, { wrap: false, vertical: false, chips: 40, rust: 22, bottomBias: false });

  // rose face: galvanized disc with rings of holes
  g.save();
  g.beginPath(); g.rect(R_ROSE.x, R_ROSE.y, R_ROSE.w, R_ROSE.h); g.clip();
  g.fillStyle = "#6e706b"; g.fillRect(R_ROSE.x, R_ROSE.y, R_ROSE.w, R_ROSE.h);
  const cx = R_ROSE.x + 64, cy = R_ROSE.y + 64;
  const gr = g.createRadialGradient(cx, cy, 10, cx, cy, 64);
  gr.addColorStop(0, "rgba(150,152,148,0.5)");
  gr.addColorStop(0.75, "rgba(110,55,25,0.25)");
  gr.addColorStop(1, "rgba(100,45,20,0.8)");
  g.fillStyle = gr; g.fillRect(R_ROSE.x, R_ROSE.y, R_ROSE.w, R_ROSE.h);
  g.fillStyle = "#16130f";
  g.beginPath(); g.arc(cx, cy, 3.5, 0, 7); g.fill();
  [[14, 6], [27, 12], [40, 18], [52, 24]].forEach(([r, n], ri) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + ri * 0.3;
      g.beginPath(); g.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 3.4, 0, 7); g.fill();
    }
  });
  g.restore();

  // body inside: bare rusty steel
  g.save();
  g.beginPath(); g.rect(R_INNER.x, R_INNER.y, R_INNER.w, R_INNER.h); g.clip();
  g.fillStyle = "#3b2c22"; g.fillRect(R_INNER.x, R_INNER.y, R_INNER.w, R_INNER.h);
  for (let k = 0; k < 60; k++) {
    const px = rnd() * 512, py = R_INNER.y + rnd() * 64, rr = 6 + rnd() * 24;
    const gg = g.createRadialGradient(px, py, 0, px, py, rr);
    gg.addColorStop(0, rnd() < 0.5 ? "rgba(130,70,30,0.5)" : "rgba(20,14,10,0.5)");
    gg.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gg; g.fillRect(px - rr, py - rr, rr * 2, rr * 2);
  }
  g.restore();

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

function setUV(geom, R, fn) {
  const uv = geom.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const [u, v] = fn(i, uv.getX(i), uv.getY(i));
    uv.setXY(i, (R.x + u * R.w) / TEX, 1 - (R.y + (1 - v) * R.h) / TEX);
  }
  uv.needsUpdate = true;
}

// Flat-ish strap or tapered tube along a curve that lies in the YZ plane.
function sweep(curve, n, seg, rxFn, ryFn) {
  const pos = [], uvs = [], idx = [];
  const side = new THREE.Vector3(1, 0, 0);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const p = curve.getPointAt(t);
    const T = curve.getTangentAt(t).normalize();
    const N = new THREE.Vector3().crossVectors(T, side).normalize();
    const rx = rxFn(t), ry = ryFn(t);
    for (let j = 0; j <= seg; j++) {
      const a = (j / seg) * Math.PI * 2;
      pos.push(
        p.x + side.x * Math.sin(a) * rx + N.x * Math.cos(a) * ry,
        p.y + side.y * Math.sin(a) * rx + N.y * Math.cos(a) * ry,
        p.z + side.z * Math.sin(a) * rx + N.z * Math.cos(a) * ry
      );
      uvs.push(t, j / seg);
    }
  }
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < seg; j++) {
      const a = i * (seg + 1) + j, b = a + seg + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  setUV(g, R_METAL, (i, u, v) => [u, v]);
  return g;
}

export default function make() {
  const group = new THREE.Group();
  const SEG = 18;

  // ---- body: outside ----
  const outer = [
    [0, 0], [0.108, 0], [0.122, 0.008], [0.125, 0.022], [0.124, 0.11],
    [0.129, 0.118], [0.124, 0.126], [0.1205, 0.17], [0.116, 0.22], [0.113, 0.25],
    [0.121, 0.256], [0.121, 0.266], [0.110, 0.266],
  ];
  const bodyOut = new THREE.LatheGeometry(outer.map(([r, y]) => new THREE.Vector2(r, y)), SEG);
  bodyOut.rotateY(Math.PI); // seam to the back, front label at u = 0.5
  setUV(bodyOut, R_BODY, (i, u) => [u, outer[i % outer.length][1] / 0.27]);

  // dent on the right flank, plus the crushed rib
  {
    const p = bodyOut.attributes.position;
    const dir = new THREE.Vector3(0.93, 0, -0.35).normalize();
    const C = new THREE.Vector3(dir.x * 0.12, 0.16, dir.z * 0.12);
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      if (v.y < 0.03) continue;
      const d = v.distanceTo(C);
      const R = 0.085;
      if (d < R) {
        const f = Math.pow(1 - d / R, 1.6) * 0.026;
        const r = Math.hypot(v.x, v.z);
        const s = (r - f) / r;
        p.setXYZ(i, v.x * s, v.y, v.z * s);
      }
    }
    bodyOut.computeVertexNormals();
  }

  // ---- body: inside of the rim and the water level ----
  const inner = [[0.110, 0.266], [0.106, 0.25], [0.105, 0.2], [0, 0.2]];
  const bodyIn = new THREE.LatheGeometry(inner.map(([r, y]) => new THREE.Vector2(r, y)), SEG);
  bodyIn.rotateY(Math.PI);
  setUV(bodyIn, R_INNER, (i, u) => [u, 0.15 + 0.7 * (inner.length - 1 - (i % inner.length)) / (inner.length - 1)]);

  // ---- spout ----
  const spoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.04, 0.08),
    new THREE.Vector3(0, 0.09, 0.19),
    new THREE.Vector3(0, 0.16, 0.29),
    new THREE.Vector3(0, 0.245, 0.37),
    new THREE.Vector3(0, 0.295, 0.41),
  ]);
  const spout = sweep(spoutCurve, 10, 8,
    (t) => 0.036 - 0.019 * Math.pow(t, 0.8),
    (t) => 0.036 - 0.019 * Math.pow(t, 0.8));

  // ---- rose (sprinkler head) ----
  const tip = spoutCurve.getPointAt(1);
  const tan = spoutCurve.getTangentAt(1).normalize();
  const roseM = new THREE.Matrix4().compose(
    tip.clone().addScaledVector(tan, -0.012),
    new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan),
    new THREE.Vector3(1, 1, 1)
  );
  const roseProfile = [[0.0185, 0], [0.025, 0.004], [0.026, 0.012], [0.021, 0.014], [0.034, 0.04], [0.049, 0.072], [0.052, 0.078]];
  const rose = new THREE.LatheGeometry(roseProfile.map(([r, y]) => new THREE.Vector2(r, y)), 12);
  setUV(rose, R_METAL, (i, u) => [(i % roseProfile.length) / (roseProfile.length - 1) * 0.3, u]);
  rose.applyMatrix4(roseM);
  const cap = new THREE.CircleGeometry(0.0525, 12);
  cap.rotateX(-Math.PI / 2);
  cap.translate(0, 0.079, 0);
  setUV(cap, R_ROSE, (i, u, v) => [u, v]);
  cap.applyMatrix4(roseM);

  // ---- rear grip and carry handle (rolled strap, flat-oval section) ----
  const grip = sweep(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.235, -0.108),
      new THREE.Vector3(0, 0.272, -0.17),
      new THREE.Vector3(0, 0.235, -0.238),
      new THREE.Vector3(0, 0.15, -0.252),
      new THREE.Vector3(0, 0.075, -0.2),
      new THREE.Vector3(0, 0.045, -0.14),
      new THREE.Vector3(0, 0.04, -0.1),
    ]), 16, 6, () => 0.016, () => 0.0065);
  const carry = sweep(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.235, 0.105),
      new THREE.Vector3(0, 0.30, 0.078),
      new THREE.Vector3(0, 0.345, 0.0),
      new THREE.Vector3(0, 0.33, -0.09),
      new THREE.Vector3(0, 0.276, -0.168),
    ]), 12, 6, () => 0.014, () => 0.0055);

  const merged = mergeGeometries([bodyOut, bodyIn, spout, rose, cap, grip, carry], false);

  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(),
    roughness: 0.72,
    metalness: 0.25,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(merged, mat);
  mesh.name = "wateringCan";
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return group;
}
