import * as THREE from "three";

// Atlas regions (u0, v0, u1, v1) in UV space, v up.
const R = {
  rubber: [0.0, 0.5, 0.5, 1.0],
  strap: [0.5, 0.75, 1.0, 1.0],
  metal: [0.5, 0.5, 1.0, 0.75],
  can: [0.0, 0.0, 0.5, 0.5],
  lens: [0.5, 0.25, 0.75, 0.5],
  cap: [0.75, 0.25, 1.0, 0.5],
};

function mapUV(geo, r) {
  const uv = geo.attributes.uv;
  const [u0, v0, u1, v1] = r;
  const e = 0.01;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, u0 + e + uv.getX(i) * (u1 - u0 - 2 * e), v0 + e + uv.getY(i) * (v1 - v0 - 2 * e));
  }
  return geo;
}

function rnd(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

function makeTexture() {
  const S = 512;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  const rand = rnd(7);
  // region helper: uv rect -> canvas px rect
  const px = (r) => ({ x: r[0] * S, y: (1 - r[3]) * S, w: (r[2] - r[0]) * S, h: (r[3] - r[1]) * S });

  // rubber: dark olive-grey, mottled, scuffed
  let p = px(R.rubber);
  g.fillStyle = "#3b3f33"; g.fillRect(p.x, p.y, p.w, p.h);
  for (let i = 0; i < 900; i++) {
    const a = rand();
    g.fillStyle = a > 0.5 ? "rgba(90,92,70,0.10)" : "rgba(10,10,8,0.14)";
    const r = 2 + rand() * 10;
    g.beginPath(); g.arc(p.x + rand() * p.w, p.y + rand() * p.h, r, 0, 7); g.fill();
  }
  // grime / dust streaks near the bottom of the sphere map (top of canvas is v=1)
  for (let i = 0; i < 40; i++) {
    g.fillStyle = "rgba(120,100,70,0.12)";
    g.fillRect(p.x + rand() * p.w, p.y + rand() * p.h, 2 + rand() * 4, 20 + rand() * 60);
  }
  // pale scuffs
  g.strokeStyle = "rgba(160,160,140,0.35)"; g.lineWidth = 1.5;
  for (let i = 0; i < 30; i++) {
    const x = p.x + rand() * p.w, y = p.y + rand() * p.h;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + rand() * 22 - 8, y + rand() * 8 - 4); g.stroke();
  }

  // strap: faded khaki webbing with weave and stitching
  p = px(R.strap);
  g.fillStyle = "#5c5638"; g.fillRect(p.x, p.y, p.w, p.h);
  g.strokeStyle = "rgba(20,18,10,0.35)"; g.lineWidth = 1;
  for (let y = 0; y < p.h; y += 4) { g.beginPath(); g.moveTo(p.x, p.y + y); g.lineTo(p.x + p.w, p.y + y); g.stroke(); }
  g.strokeStyle = "rgba(220,210,170,0.45)"; g.setLineDash([6, 4]);
  g.beginPath(); g.moveTo(p.x, p.y + p.h * 0.5); g.lineTo(p.x + p.w, p.y + p.h * 0.5); g.stroke(); g.setLineDash([]);
  for (let i = 0; i < 200; i++) { g.fillStyle = "rgba(30,25,10,0.18)"; g.fillRect(p.x + rand() * p.w, p.y + rand() * p.h, 6, 3); }

  // metal: dull zinc with rust
  p = px(R.metal);
  g.fillStyle = "#4c5049"; g.fillRect(p.x, p.y, p.w, p.h);
  for (let i = 0; i < 160; i++) {
    g.fillStyle = rand() > 0.6 ? "rgba(130,70,30,0.30)" : "rgba(10,10,10,0.25)";
    g.beginPath(); g.arc(p.x + rand() * p.w, p.y + rand() * p.h, 1 + rand() * 5, 0, 7); g.fill();
  }

  // canister side: olive drab with stripes, label, rust, wrapped (u around, v along)
  p = px(R.can);
  g.fillStyle = "#58603a"; g.fillRect(p.x, p.y, p.w, p.h);
  // band at the back end (v low = bottom of canvas region = start of cylinder? v=0 is bottom/-y in rotated)
  g.fillStyle = "#c9a227"; g.fillRect(p.x, p.y + p.h * 0.12, p.w, p.h * 0.08);
  g.fillRect(p.x, p.y + p.h * 0.80, p.w, p.h * 0.05);
  // black ridge bands
  g.fillStyle = "#23251c"; g.fillRect(p.x, p.y + p.h * 0.88, p.w, p.h * 0.12);
  g.fillRect(p.x, p.y, p.w, p.h * 0.1);
  // label, repeated twice around the tube
  for (let k = 0; k < 2; k++) {
    const lx = p.x + p.w * (0.08 + 0.5 * k), lw = p.w * 0.34;
    g.fillStyle = "#d8d2b0"; g.fillRect(lx, p.y + p.h * 0.28, lw, p.h * 0.44);
    g.fillStyle = "#b02a1e"; g.fillRect(lx, p.y + p.h * 0.28, lw, p.h * 0.1);
    g.fillStyle = "#222"; g.font = "bold 22px sans-serif";
    g.fillText("FX-40", lx + 8, p.y + p.h * 0.55);
    g.font = "12px sans-serif"; g.fillText("FILTER  P3", lx + 8, p.y + p.h * 0.66);
  }
  for (let i = 0; i < 500; i++) {
    g.fillStyle = rand() > 0.45 ? "rgba(140,75,30,0.40)" : "rgba(15,15,10,0.22)";
    g.beginPath(); g.arc(p.x + rand() * p.w, p.y + rand() * p.h, 1 + rand() * 6, 0, 7); g.fill();
  }

  // lens: smoky glass, soft highlight, scratches
  p = px(R.lens);
  const lg = g.createRadialGradient(p.x + p.w * 0.35, p.y + p.h * 0.3, 2, p.x + p.w / 2, p.y + p.h / 2, p.w * 0.55);
  lg.addColorStop(0, "#9fb0a4"); lg.addColorStop(0.5, "#46564f"); lg.addColorStop(1, "#1a2220");
  g.fillStyle = lg; g.fillRect(p.x, p.y, p.w, p.h);
  g.strokeStyle = "rgba(230,240,230,0.5)"; g.lineWidth = 1.2;
  for (let i = 0; i < 9; i++) {
    const x = p.x + rand() * p.w, y = p.y + rand() * p.h;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + rand() * 40 - 20, y + rand() * 40 - 20); g.stroke();
  }
  g.strokeStyle = "rgba(240,245,240,0.8)"; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(p.x + p.w * 0.9, p.y + p.h * 0.1); g.lineTo(p.x + p.w * 0.55, p.y + p.h * 0.45);
  g.lineTo(p.x + p.w * 0.3, p.y + p.h * 0.55); g.moveTo(p.x + p.w * 0.55, p.y + p.h * 0.45); g.lineTo(p.x + p.w * 0.5, p.y + p.h * 0.9); g.stroke();
  g.fillStyle = "rgba(255,255,255,0.28)";
  g.beginPath(); g.ellipse(p.x + p.w * 0.35, p.y + p.h * 0.28, p.w * 0.14, p.h * 0.08, -0.6, 0, 7); g.fill();

  // cap: filter front with concentric rings and perforation dots (circle map)
  p = px(R.cap);
  g.fillStyle = "#6b6f69"; g.fillRect(p.x, p.y, p.w, p.h);
  const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
  g.strokeStyle = "#2c2d2a"; g.lineWidth = 2;
  for (const r of [p.w * 0.46, p.w * 0.36, p.w * 0.14]) { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); }
  g.fillStyle = "#1c1d1a";
  for (let ring = 1; ring <= 2; ring++) {
    const rr = p.w * (0.14 + ring * 0.08), n = 6 * ring + 2;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      g.beginPath(); g.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 3, 0, 7); g.fill();
    }
  }
  for (let i = 0; i < 80; i++) {
    g.fillStyle = "rgba(140,75,30,0.35)";
    g.beginPath(); g.arc(p.x + rand() * p.w, p.y + rand() * p.h, 1 + rand() * 4, 0, 7); g.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function strapBetween(a, b, w, t, r, vertical) {
  const d = new THREE.Vector3().subVectors(b, a);
  const len = d.length();
  const geo = vertical ? new THREE.BoxGeometry(t, w, len) : new THREE.BoxGeometry(w, t, len);
  mapUV(geo, r);
  const m = new THREE.Matrix4().lookAt(a, b, new THREE.Vector3(0, 1, 0));
  const q = new THREE.Quaternion().setFromRotationMatrix(m);
  geo.applyQuaternion(q);
  const mid = a.clone().add(b).multiplyScalar(0.5);
  geo.translate(mid.x, mid.y, mid.z);
  return geo;
}

export default function make() {
  const parts = [];
  const add = (geo, r) => { parts.push(mapUV(geo.index ? geo.toNonIndexed() : geo, r)); };

  // --- face piece: lofted from rings (y, half-width, front depth, back depth) ---
  {
    const rings = [
      [0.290, 0.045, 0.050, 0.040],
      [0.240, 0.090, 0.078, 0.060],
      [0.170, 0.106, 0.085, 0.062],
      [0.100, 0.086, 0.092, 0.050],
      [0.030, 0.034, 0.072, 0.030],
    ];
    const N = 8, P = [], U = [], I = [];
    rings.forEach(([y, w, zf, zb], ri) => {
      for (let k = 0; k < N; k++) {
        const a = ((k + 0.5) / N) * Math.PI * 2; // front at +z, vertices straddle the centre line
        const sx = Math.sin(a), cz = Math.cos(a);
        const e = 0.8; // squarish cross-section
        const px = Math.sign(sx) * Math.pow(Math.abs(sx), e) * w;
        const pz = Math.sign(cz) * Math.pow(Math.abs(cz), e) * (cz > 0 ? zf : zb);
        P.push(px, y, pz);
        U.push(k / N, ri / (rings.length - 1));
      }
    });
    for (let ri = 0; ri < rings.length - 1; ri++) {
      for (let k = 0; k < N; k++) {
        const k2 = (k + 1) % N;
        const a0 = ri * N + k, a1 = ri * N + k2, b0 = (ri + 1) * N + k, b1 = (ri + 1) * N + k2;
        I.push(a0, b0, a1, a1, b0, b1);
      }
    }
    // caps
    const topC = P.length / 3; P.push(0, rings[0][0] + 0.004, 0); U.push(0.5, 1);
    const botC = P.length / 3; P.push(0, rings[4][0] - 0.002, 0.01); U.push(0.5, 0);
    for (let k = 0; k < N; k++) {
      const k2 = (k + 1) % N;
      I.push(topC, k, k2);
      I.push(botC, 4 * N + k2, 4 * N + k);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
    g.setIndex(I);
    g.computeVertexNormals();
    add(g, R.rubber);
  }

  // --- eye pieces ---
  for (const s of [-1, 1]) {
    const rim = new THREE.CylinderGeometry(0.035, 0.040, 0.022, 8, 1, true);
    rim.rotateX(Math.PI / 2);
    rim.rotateZ(s * 0.25);
    rim.rotateY(s * 0.32);
    rim.translate(s * 0.052, 0.182, 0.074);
    add(rim, R.metal);
    const lens = new THREE.CircleGeometry(0.034, 8);
    lens.rotateZ(s * 0.25);
    lens.rotateY(s * 0.32);
    lens.translate(s * 0.0545, 0.182, 0.085);
    add(lens, R.lens);
  }

  // --- mouth cup / filter socket ---
  const mouth = new THREE.CylinderGeometry(0.040, 0.052, 0.06, 8, 1, true);
  mouth.rotateX(Math.PI / 2);
  mouth.translate(0, 0.082, 0.115);
  add(mouth, R.rubber);

  // --- canister ---
  const can = new THREE.CylinderGeometry(0.052, 0.052, 0.095, 10, 1, true);
  can.rotateX(Math.PI / 2);
  can.translate(0, 0.082, 0.1925);
  add(can, R.can);
  const capFace = new THREE.CircleGeometry(0.052, 10);
  capFace.translate(0, 0.082, 0.24);
  add(capFace, R.cap);

  // --- speech / exhale valve under the cup ---
  const valve = new THREE.CylinderGeometry(0.017, 0.02, 0.026, 6);
  valve.rotateX(Math.PI / 2);
  valve.rotateX(-0.5);
  valve.translate(0, 0.035, 0.085);
  add(valve, R.metal);

  // --- head harness: three straps meeting at a rear patch, the lower one torn ---
  const hub = new THREE.Vector3(0, 0.17, -0.16);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  add(strapBetween(V(0, 0.288, 0.0), hub, 0.024, 0.005, R.strap, false), R.strap);
  add(strapBetween(V(-0.1, 0.18, 0.0), hub, 0.026, 0.005, R.strap, true), R.strap);
  add(strapBetween(V(0.1, 0.18, 0.0), hub, 0.026, 0.005, R.strap, true), R.strap);
  // torn lower strap lying on the ground behind the chin
  add(strapBetween(V(0, 0.045, -0.02), V(0.03, 0.006, -0.1), 0.024, 0.005, R.strap, false), R.strap);
  const patch = new THREE.BoxGeometry(0.07, 0.07, 0.008);
  patch.translate(hub.x, hub.y, hub.z - 0.003);
  add(patch, R.strap);

  // merge
  let total = 0;
  const posArr = [], normArr = [], uvArr = [];
  for (const g of parts) {
    if (!g.attributes.normal) g.computeVertexNormals();
    posArr.push(g.attributes.position.array);
    normArr.push(g.attributes.normal.array);
    uvArr.push(g.attributes.uv.array);
    total += g.attributes.position.count;
  }
  const cat = (arrs) => {
    const n = arrs.reduce((a, b) => a + b.length, 0);
    const out = new Float32Array(n);
    let o = 0;
    for (const a of arrs) { out.set(a, o); o += a.length; }
    return out;
  };
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(cat(posArr), 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(cat(normArr), 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(cat(uvArr), 2));

  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(),
    roughness: 0.78,
    metalness: 0.15,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "gas-mask";

  // sit on the ground, centred
  geo.computeBoundingBox();
  const b = geo.boundingBox;
  mesh.position.set(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);

  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
