import * as THREE from "three";

// Bamboo skewer, 250 mm, 3 mm across, one end pointed, scorched dark in the middle.
// Lies along X (blunt end at -X, point at +X), middle on the ground, ends warped slightly up.

const L = 0.25;
const SIDES = 8;

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// stations: [mm from blunt end, radius mm]
// slightly thinner where scorched (bamboo shrinks), long taper to the point
const STATIONS = [
  [0, 1.2], [1.2, 1.5], [35, 1.52], [70, 1.5], [100, 1.42], [125, 1.36],
  [150, 1.4], [178, 1.5], [205, 1.5], [220, 1.2], [232, 0.82], [242, 0.45], [249, 0.16],
];
const TIP = 250;

function makeTexture() {
  const W = 512, H = 128;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d");
  const r = rng(7);
  const img = g.createImageData(W, H);
  const d = img.data;
  // per-row (around the stick) fibre brightness, per-column slow variation
  const fibre = new Float32Array(H);
  for (let y = 0; y < H; y++) fibre[y] = 0;
  let f = 0;
  for (let y = 0; y < H; y++) { f = f * 0.6 + (r() - 0.5) * 0.9; fibre[y] = f; }
  // make it wrap
  for (let y = 0; y < 12; y++) { const k = y / 12; fibre[y] = fibre[y] * k + fibre[H - 12 + y] * (1 - k) * 0 + fibre[y] * 0; }
  const col = new Float32Array(W);
  let cc = 0;
  for (let x = 0; x < W; x++) { cc = cc * 0.97 + (r() - 0.5) * 0.12; col[x] = cc; }
  const cracks = [];
  for (let i = 0; i < 26; i++) cracks.push([0.33 + r() * 0.34, r(), 0.01 + r() * 0.03]);
  for (let y = 0; y < H; y++) {
    const v = y / H;
    // the grill side (v near 0.25) chars harder than the far side
    const side = 0.5 + 0.5 * Math.cos((v - 0.25) * Math.PI * 2);
    for (let x = 0; x < W; x++) {
      const u = x / W;
      const n = r();
      // pale bamboo
      let b = 0.5 + fibre[y] * 0.35 + col[x] + (n - 0.5) * 0.08;
      let R = 220 * (0.72 + 0.4 * b), G = 188 * (0.72 + 0.4 * b), B = 134 * (0.7 + 0.4 * b);
      // tip and blunt end a touch darker amber from handling
      const e = Math.min(u, 1 - u);
      // scorch
      const ragged = Math.sin(y * 0.37 + 2) * 0.012 + Math.sin(y * 0.91) * 0.008 + fibre[y] * 0.012;
      const centre = 0.505;
      const dist = Math.abs(u - centre + ragged) / (0.2 + 0.07 * side);
      let burn = 1 - Math.min(1, Math.max(0, (dist - 0.55) / 0.7)); // 1 core, 0 outside
      burn = burn * burn * (3 - 2 * burn);
      burn *= 0.55 + 0.45 * side;
      burn = Math.min(1, burn + (burn > 0.2 ? fibre[y] * 0.12 : 0));
      if (burn > 0) {
        // brown halo then charcoal
        const brown = Math.min(1, burn * 2.2);
        const char = Math.max(0, (burn - 0.35) / 0.65);
        R = R * (1 - brown) + 120 * brown; G = G * (1 - brown) + 70 * brown; B = B * (1 - brown) + 34 * brown;
        const cv = 26 + n * 14 + fibre[y] * 10;
        R = R * (1 - char) + cv * char; G = G * (1 - char) + (cv - 3) * char; B = B * (1 - char) + (cv - 6) * char;
        // grey ash dusting on the burnt core
        if (char > 0.6 && n > 0.93) { R += 40; G += 40; B += 38; }
      }
      // ember-brown speckles along the halo
      if (burn > 0.05 && burn < 0.5 && n > 0.96) { R *= 0.7; G *= 0.65; B *= 0.6; }
      const i = (y * W + x) * 4;
      d[i] = Math.max(0, Math.min(255, R));
      d[i + 1] = Math.max(0, Math.min(255, G));
      d[i + 2] = Math.max(0, Math.min(255, B));
      d[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  // char cracks across the grain
  g.lineWidth = 1;
  for (const [cu, cv, len] of cracks) {
    const x = cu * W, y = cv * H;
    g.strokeStyle = "rgba(95,70,50,0.55)";
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 5, y + len * H * 2); g.stroke();
  }
  // a dark growth line (bamboo vascular streak) along the whole length
  g.strokeStyle = "rgba(120,86,40,0.45)";
  g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(0, H * 0.72); g.lineTo(W, H * 0.7); g.stroke();
  // brown fibre lines in the pale parts
  for (let i = 0; i < 40; i++) {
    const y = r() * H, x0 = r() * W, len = 40 + r() * 120;
    g.strokeStyle = `rgba(150,105,55,${0.12 + r() * 0.15})`;
    g.lineWidth = 1;
    g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + len, y + (r() - 0.5) * 2); g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export default function make() {
  const group = new THREE.Group();
  const r = rng(21);

  // centreline: middle rests on the ground, ends warped up and a little sideways
  const centre = (mm) => {
    const t = (mm - TIP / 2) / (TIP / 2); // -1..1
    const rad = 1.4 / 1000;
    return new THREE.Vector3(
      (mm - TIP / 2) / 1000,
      rad + 0.0042 * t * t + 0.0008 * t * t * t,
      0.0032 * (t * t * t) - 0.0016 * t
    );
  };

  const pos = [], nor = [], uv = [], idx = [];
  const rings = STATIONS.map(([mm, rr]) => ({ mm, rr: rr / 1000 }));
  const up = new THREE.Vector3(0, 1, 0);
  const phase = r() * Math.PI;
  const wob = [];
  for (let j = 0; j < SIDES; j++) wob.push(1 + (r() - 0.5) * 0.09);
  wob.push(wob[0]);

  rings.forEach((ring, i) => {
    const c = centre(ring.mm);
    const a = centre(Math.max(0, ring.mm - 3)), b = centre(Math.min(TIP, ring.mm + 3));
    const tan = b.clone().sub(a).normalize();
    const n1 = new THREE.Vector3().crossVectors(tan, up).normalize(); // sideways
    const n2 = new THREE.Vector3().crossVectors(n1, tan).normalize(); // up-ish
    // slope of the radius, for tilting normals along the taper
    const prev = rings[Math.max(0, i - 1)], next = rings[Math.min(rings.length - 1, i + 1)];
    const slope = (next.rr - prev.rr) / ((next.mm - prev.mm) / 1000);
    for (let j = 0; j <= SIDES; j++) {
      const ang = (j / SIDES) * Math.PI * 2 + phase;
      const cs = Math.cos(ang), sn = Math.sin(ang);
      const rad = ring.rr * wob[j];
      const dir = n1.clone().multiplyScalar(cs).addScaledVector(n2, sn);
      pos.push(c.x + dir.x * rad, c.y + dir.y * rad, c.z + dir.z * rad);
      const nn = dir.clone().addScaledVector(tan, -slope).normalize();
      nor.push(nn.x, nn.y, nn.z);
      uv.push(ring.mm / TIP, j / SIDES);
    }
  });
  const stride = SIDES + 1;
  for (let i = 0; i < rings.length - 1; i++) {
    for (let j = 0; j < SIDES; j++) {
      const a = i * stride + j, b = a + 1, c2 = a + stride, d2 = c2 + 1;
      idx.push(a, c2, b, b, c2, d2);
    }
  }
  // blunt end cap (fan) and the point (cone), with their own vertices
  const addCap = (ringIdx, mm, flip) => {
    const c = centre(mm);
    const base = pos.length / 3;
    pos.push(c.x, c.y, c.z);
    const tan = centre(Math.min(TIP, mm + 3)).sub(centre(Math.max(0, mm - 3))).normalize();
    const sgn = flip ? -1 : 1;
    nor.push(tan.x * sgn, tan.y * sgn, tan.z * sgn);
    uv.push(mm / TIP, 0.5);
    for (let j = 0; j < SIDES; j++) {
      const a = ringIdx * stride + j, b = a + 1;
      if (flip) idx.push(base, b, a); else idx.push(base, a, b);
    }
  };
  addCap(0, 0, true);
  // the point sits a hair past the last ring and a hair off true, like a knife-cut tip
  {
    const last = rings.length - 1;
    const tipPos = centre(TIP).add(new THREE.Vector3(0, 0.0002, 0.0001));
    const base = pos.length / 3;
    pos.push(tipPos.x, tipPos.y, tipPos.z);
    const tan = centre(TIP).sub(centre(TIP - 6)).normalize();
    nor.push(tan.x, tan.y, tan.z);
    uv.push(1, 0.5);
    for (let j = 0; j < SIDES; j++) {
      const a = last * stride + j, b = a + 1;
      idx.push(base, b, a);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeBoundingSphere();

  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(),
    roughness: 0.82,
    metalness: 0,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "skewer";
  group.add(mesh);
  return group;
}
