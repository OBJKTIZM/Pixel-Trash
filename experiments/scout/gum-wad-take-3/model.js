import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

// Chewed, spat-out gum wad, lump of bubblegum pink. About 19 x 12 x 8 mm.
export default function make() {
  const g = new THREE.Group();
  g.name = "gum wad";

  // ---- texture (128 px): generic wrinkled gum skin, mapped top-down, so the sides stretch into fold streaks ----
  const S = 128, WORLD = 0.021;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const c = cv.getContext("2d");
  let seed = 5;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  c.fillStyle = "#ee8fae"; c.fillRect(0, 0, S, S);
  // soft lighter and deeper pink blotches, the dough-like mottle of stretched gum
  for (let i = 0; i < 40; i++) {
    c.fillStyle = rnd() < 0.5 ? "rgba(255,190,210,0.22)" : "rgba(196,84,122,0.2)";
    c.beginPath(); c.arc(rnd() * S, rnd() * S, 8 + rnd() * 16, 0, 7); c.fill();
  }
  // deep folds: soft smooth curves, a wide shadow, a darker core and a pale lip beside each
  const fold = (x, y, a, l, w) => {
    const bend = (rnd() - 0.5) * l * 0.7;
    const ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l;
    const mx = (x + ex) / 2 - Math.sin(a) * bend, my = (y + ey) / 2 + Math.cos(a) * bend;
    const path = (dx, dy) => { c.beginPath(); c.moveTo(x + dx, y + dy); c.quadraticCurveTo(mx + dx, my + dy, ex + dx, ey + dy); c.stroke(); };
    c.lineCap = "round";
    c.strokeStyle = "rgba(170,60,104,0.22)"; c.lineWidth = w * 3.2; path(0, 0);
    c.strokeStyle = "rgba(255,200,220,0.45)"; c.lineWidth = w * 0.8; path(-w * 0.8, -w * 0.8);
    c.strokeStyle = "rgba(150,48,92,0.7)"; c.lineWidth = w; path(0, 0);
  };
  for (let i = 0; i < 34; i++) fold(rnd() * S, rnd() * S, rnd() * 6.28, 16 + rnd() * 26, 1.6 + rnd() * 1.4);
  for (let i = 0; i < 24; i++) fold(rnd() * S, rnd() * S, rnd() * 6.28, 8 + rnd() * 8, 1.2);
  // a few specks of grit
  for (let i = 0; i < 30; i++) {
    c.fillStyle = rnd() < 0.6 ? "rgba(70,54,54,0.7)" : "rgba(235,225,215,0.8)";
    const s = 0.8 + rnd() * 1.2; c.fillRect(rnd() * S, rnd() * S, s, s);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;

  // ---- body: 80-face lump, long one way, a pinched waist, a notch, flat underside ----
  let ico = new THREE.IcosahedronGeometry(1, 1).toNonIndexed();
  const pa = ico.attributes.position;
  const sx = 0.0092, sy = 0.0062, sz = 0.0062;
  const deform = (x, y, z) => {
    const l = Math.hypot(x, y, z); x /= l; y /= l; z /= l;
    // overall irregular radius from a few lumpy waves
    let r = 1 + 0.17 * Math.sin(2.7 * x + 1.3 * z + 0.8) + 0.14 * Math.sin(3.6 * y - 2.1 * x + 2.0) + 0.12 * Math.cos(4.1 * z + 1.4 * y);
    // pinched waist (a fold running across the lump) and a deep notch on the rear-left
    r -= 0.22 * Math.exp(-Math.pow((x - 0.15) / 0.35, 2)) * (0.5 + 0.5 * z);
    r -= 0.2 * Math.exp(-(Math.pow(x + 0.7, 2) + Math.pow(z + 0.7, 2)) / 0.3);
    // a swollen shoulder on top and a drooping fold on the front right
    r += 0.18 * Math.exp(-(Math.pow(x - 0.45, 2) + Math.pow(y - 0.7, 2) + Math.pow(z + 0.2, 2)) / 0.25);
    r += 0.12 * Math.exp(-(Math.pow(x - 0.6, 2) + Math.pow(z - 0.6, 2)) / 0.2);
    // two chew folds: grooves running across the top, in from the sides
    const gv = (nx, ny, nz, off, wd, dp) => { const d = x * nx + y * ny + z * nz - off; return dp * Math.exp(-(d * d) / (wd * wd)) * (0.5 + 0.5 * Math.min(1, Math.max(0, y + 0.4))); };
    r -= gv(0.8, 0.15, 0.58, 0.12, 0.2, 0.3) + gv(-0.5, 0.2, 0.84, -0.3, 0.17, 0.26);
    // slight twist so the long axis is not square to the ground plane
    const tw = 0; const cx = x * Math.cos(tw) - z * Math.sin(tw), cz = x * Math.sin(tw) + z * Math.cos(tw);
    let px = cx * r * sx, pz = cz * r * sz - 0.0018 * (1 - 1.6 * cx * cx) , py = y * r * sy + 0.0036;
    if (py < 0.0004) { const k = 0.55 + 0.45 * Math.max(0, 1 + y * 1.6); px *= k; pz *= k; py = 0; } // underside tucks in
    return [px, py, pz];
  };
  for (let i = 0; i < pa.count; i++) {
    const p = deform(pa.getX(i), pa.getY(i), pa.getZ(i));
    pa.setXYZ(i, p[0], p[1], p[2]);
  }
  ico.deleteAttribute("normal"); ico.deleteAttribute("uv");
  let geo = mergeVertices(ico, 1e-6);
  geo.computeVertexNormals();
  geo = geo.toNonIndexed();
  // top-down planar UVs
  const pos = geo.attributes.position, nrm = geo.attributes.normal;
  const uv = new Float32Array(pos.count * 2);
  for (let f = 0; f < pos.count; f += 3) {
    const a = new THREE.Vector3().fromBufferAttribute(pos, f), b = new THREE.Vector3().fromBufferAttribute(pos, f + 1), d = new THREE.Vector3().fromBufferAttribute(pos, f + 2);
    const fn = b.clone().sub(a).cross(d.clone().sub(a));
    const ax = Math.abs(fn.x), ay = Math.abs(fn.y), az = Math.abs(fn.z);
    for (let k = 0; k < 3; k++) {
      const x = pos.getX(f + k), y = pos.getY(f + k), z = pos.getZ(f + k);
      let u, v;
      u = x; v = z + y * 0.5;
      uv[(f + k) * 2] = 0.5 + u / WORLD; uv[(f + k) * 2 + 1] = 0.5 + v / WORLD;
    }
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));

  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42, metalness: 0.0 });
  const body = new THREE.Mesh(geo, mat);
  body.name = "wad";
  g.add(body);
  return g;
}
