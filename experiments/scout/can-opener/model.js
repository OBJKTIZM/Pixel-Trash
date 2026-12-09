import * as THREE from "three";

// ---- atlas layout (512 x 512) ----
const BODY = [0, 0, 352, 512];
const HEADF = [352, 0, 512, 83];
const HEADT = [352, 83, 512, 131];
const HEADP = [352, 131, 512, 160];
const METAL = [352, 160, 512, 260];
const LEVER = [352, 260, 512, 380];
const CORD = [352, 380, 512, 512];
const uvAt = (r, s, t) => {
  s = Math.min(0.98, Math.max(0.02, s));
  t = Math.min(0.98, Math.max(0.02, t));
  return [(r[0] + s * (r[2] - r[0])) / 512, 1 - (r[1] + t * (r[3] - r[1])) / 512];
};

const H = 0.23;
const RINGS = [
  { y: 0, hw: 0.075, f: 0.045, b: -0.045 },
  { y: 0.03, hw: 0.069, f: 0.041, b: -0.042 },
  { y: 0.12, hw: 0.062, f: 0.036, b: -0.04 },
  { y: 0.19, hw: 0.058, f: 0.034, b: -0.038 },
  { y: 0.22, hw: 0.054, f: 0.03, b: -0.034 },
  { y: 0.23, hw: 0.044, f: 0.022, b: -0.026 },
];
function zFront(y) {
  for (let i = 0; i < RINGS.length - 1; i++) {
    const a = RINGS[i], b = RINGS[i + 1];
    if (y <= b.y) return a.f + ((y - a.y) / (b.y - a.y)) * (b.f - a.f);
  }
  return RINGS[RINGS.length - 1].f;
}
function zBack(y) {
  for (let i = 0; i < RINGS.length - 1; i++) {
    const a = RINGS[i], b = RINGS[i + 1];
    if (y <= b.y) return a.b + ((y - a.y) / (b.y - a.y)) * (b.b - a.b);
  }
  return RINGS[RINGS.length - 1].b;
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  let seed = 11;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const region = (r, fn) => {
    g.save();
    g.beginPath();
    g.rect(r[0], r[1], r[2] - r[0], r[3] - r[1]);
    g.clip();
    g.translate(r[0], r[1]);
    fn(r[2] - r[0], r[3] - r[1]);
    g.restore();
  };
  const speck = (w, h, n, cols, size) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = cols[(rnd() * cols.length) | 0];
      const s = 1 + rnd() * size;
      g.fillRect(rnd() * w, rnd() * h, s, s);
    }
  };
  const py = (m) => (1 - m / H) * 512;

  // body: yellowed cream plastic, grimy front
  region(BODY, (w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#d4c796");
    gr.addColorStop(0.55, "#c2b07c");
    gr.addColorStop(1, "#9c8858");
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    speck(w, h, 900, ["rgba(90,70,35,0.22)", "rgba(230,215,160,0.3)", "rgba(60,45,25,0.2)"], 1.6);
    // faded stripe
    g.fillStyle = "rgba(150,85,45,0.35)";
    g.fillRect(0, py(0.1), w, py(0.095) - py(0.1));
    // rubber foot band
    g.fillStyle = "#38322a";
    g.fillRect(0, py(0.012), w, 512);
    // grime on the front
    const fx = (5.5 / 12) * w;
    let rg = g.createRadialGradient(fx, py(0.1), 5, fx, py(0.1), 150);
    rg.addColorStop(0, "rgba(60,42,18,0.75)");
    rg.addColorStop(1, "rgba(70,50,22,0)");
    g.fillStyle = rg;
    g.fillRect(0, 0, w, h);
    const lg = g.createLinearGradient(0, py(0.07), 0, h);
    lg.addColorStop(0, "rgba(40,28,12,0)");
    lg.addColorStop(1, "rgba(40,28,12,0.45)");
    g.fillStyle = lg;
    g.fillRect(0, py(0.07), w, h);
    // drips and rust runs from the head
    for (let i = 0; i < 22; i++) {
      const x = fx - 45 + rnd() * 90;
      const len = 60 + rnd() * 200;
      g.fillStyle = rnd() < 0.4 ? "rgba(140,70,25,0.3)" : "rgba(55,38,18,0.3)";
      g.fillRect(x, py(0.15), 1.5 + rnd() * 3, len);
    }
    // smudges
    for (let i = 0; i < 6; i++) {
      g.fillStyle = "rgba(50,35,15,0.18)";
      g.beginPath();
      g.ellipse(fx - 30 + rnd() * 60, py(0.06 + rnd() * 0.08), 8 + rnd() * 10, 5 + rnd() * 8, 0, 0, 7);
      g.fill();
    }
  });

  // head front: wheel slot in the middle
  region(HEADF, (w, h) => {
    g.fillStyle = "#c6b583";
    g.fillRect(0, 0, w, h);
    speck(w, h, 200, ["rgba(70,50,25,0.4)", "rgba(220,205,150,0.4)"], 2);
    const lg = g.createLinearGradient(0, 0, 0, h);
    lg.addColorStop(0, "rgba(60,40,15,0.05)");
    lg.addColorStop(1, "rgba(60,40,15,0.5)");
    g.fillStyle = lg;
    g.fillRect(0, 0, w, h);
    // wheel slot shadow
    g.fillStyle = "rgba(30,20,10,0.55)";
    g.beginPath(); g.arc(80, 43, 34, 0, 7); g.fill();
    g.fillStyle = "rgba(120,60,20,0.5)";
    g.fillRect(100, 60, 3, 22);
    g.fillRect(48, 62, 2, 18);
  });
  region(HEADT, (w, h) => {
    g.fillStyle = "#cbbb8a";
    g.fillRect(0, 0, w, h);
    speck(w, h, 160, ["rgba(70,50,25,0.3)", "rgba(230,215,160,0.4)"], 1.5);
    // where the magnet was: clean ring, empty recess, rust and glue
    const ell = (cx, cy, rx, ry, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, 7); g.fill(); };
    ell(45, 24, 21, 24, "#ddd2a8");
    ell(45, 24, 15, 18, "#6b3a1c");
    ell(45, 24, 11, 13, "#241a12");
    g.fillStyle = "rgba(120,60,20,0.5)";
    g.fillRect(30, 40, 30, 3);
  });
  region(HEADP, (w, h) => {
    g.fillStyle = "#bba979";
    g.fillRect(0, 0, w, h);
    speck(w, h, 200, ["rgba(70,50,25,0.3)", "rgba(220,205,150,0.3)"], 1.5);
  });

  // rusted metal: wheel face (circle) and side strip
  region(METAL, (w, h) => {
    g.fillStyle = "#6a4528";
    g.fillRect(0, 0, w, h);
    speck(w, h, 600, ["#a8541f", "#2b1a10", "#8a3f18", "#8d8a85"], 4);
    // circle at (50,50) radius 48
    let rg = g.createRadialGradient(50, 50, 4, 50, 50, 48);
    rg.addColorStop(0, "#3a2416");
    rg.addColorStop(0.25, "#7a4a28");
    rg.addColorStop(0.8, "#9a4f20");
    rg.addColorStop(1, "#8d8a85");
    g.fillStyle = rg;
    g.beginPath(); g.arc(50, 50, 48, 0, 7); g.fill();
    g.fillStyle = "#1f130b";
    g.beginPath(); g.arc(50, 50, 9, 0, 7); g.fill();
    g.strokeStyle = "rgba(40,20,8,0.6)";
    g.lineWidth = 1.5;
    g.beginPath(); g.arc(50, 50, 26, 0, 7); g.stroke();
    for (let i = 0; i < 60; i++) {
      g.fillStyle = rnd() < 0.5 ? "#b9622a" : "#2e1c10";
      const a = rnd() * 6.28, r = 10 + rnd() * 36;
      g.fillRect(50 + Math.cos(a) * r, 50 + Math.sin(a) * r, 2 + rnd() * 3, 2 + rnd() * 3);
    }
  });

  // lever: dark plastic, scuffed, stained
  region(LEVER, (w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#4a3d32");
    gr.addColorStop(1, "#3a3028");
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    speck(w, h, 400, ["rgba(130,110,90,0.35)", "rgba(20,15,10,0.4)", "rgba(150,75,30,0.35)"], 3);
    // grip ridges on the paddle
    for (let i = 0; i < 6; i++) {
      const y = h * (0.6 + i * 0.065);
      g.fillStyle = "rgba(15,10,6,0.6)";
      g.fillRect(8, y, w - 16, 2.5);
      g.fillStyle = "rgba(150,130,105,0.3)";
      g.fillRect(8, y + 3, w - 16, 1.5);
    }
    // scratches and a rust bloom near the hinge
    g.strokeStyle = "rgba(170,150,125,0.4)";
    g.lineWidth = 1;
    for (let i = 0; i < 12; i++) {
      const x = rnd() * w, y = rnd() * h * 0.55;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 10 + rnd() * 20, y + (rnd() - 0.5) * 12); g.stroke();
    }
    g.fillStyle = "rgba(140,70,25,0.4)";
    g.beginPath(); g.ellipse(w * 0.5, 8, 30, 14, 0, 0, 7); g.fill();
  });

  region(CORD, (w, h) => {
    g.fillStyle = "#1a1a1d";
    g.fillRect(0, 0, w, h);
    speck(w, h, 150, ["#2d2d33", "#0c0c0e", "#4a3d2a"], 2);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---- geometry helpers ----
class Flat {
  constructor() { this.p = []; this.uv = []; }
  face(pts, uvs, center) {
    const cen = new THREE.Vector3();
    pts.forEach((q) => cen.add(q));
    cen.multiplyScalar(1 / pts.length);
    const n = new THREE.Vector3().subVectors(pts[1], pts[0]).cross(new THREE.Vector3().subVectors(pts[2], pts[0]));
    if (n.dot(cen.sub(center)) < 0) { pts = pts.slice().reverse(); uvs = uvs.slice().reverse(); }
    for (let i = 1; i < pts.length - 1; i++)
      for (const k of [0, i, i + 1]) {
        this.p.push(pts[k].x, pts[k].y, pts[k].z);
        this.uv.push(uvs[k][0], uvs[k][1]);
      }
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.computeVertexNormals();
    return g;
  }
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);

function extrude(profile, m, w0, w1, uvf, center) {
  const f = new Flat();
  const A = profile.map(([p, q]) => m(p, q, w0));
  const B = profile.map(([p, q]) => m(p, q, w1));
  f.face(A, A.map((v) => uvf(v, "a", -1)), center);
  f.face(B, B.map((v) => uvf(v, "b", -1)), center);
  const n = profile.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const quad = [A[i], A[j], B[j], B[i]];
    f.face(quad, quad.map((v) => uvf(v, "s", i)), center);
  }
  return f.geo();
}

// cylinder with basis (u, v, a); caps optional
function cyl(f, c, a, u, v, r, t0, t1, n, sideUV, capUV, caps) {
  const ring = (t) => {
    const out = [];
    for (let i = 0; i < n; i++) {
      const ph = (i / n) * Math.PI * 2;
      out.push(c.clone().addScaledVector(a, t).addScaledVector(u, Math.cos(ph) * r).addScaledVector(v, Math.sin(ph) * r));
    }
    return out;
  };
  const A = ring(t0), B = ring(t1);
  const mid = c.clone().addScaledVector(a, (t0 + t1) / 2);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    f.face([A[i], A[j], B[j], B[i]], [sideUV(0.1, 0.1), sideUV(0.2, 0.1), sideUV(0.2, 0.2), sideUV(0.1, 0.2)], mid);
  }
  const capFace = (P, ts) => {
    const uvs = P.map((_, i) => {
      const ph = (i / n) * Math.PI * 2;
      return capUV(Math.cos(ph), Math.sin(ph));
    });
    f.face(P, uvs, mid);
  };
  if (caps.includes("a")) capFace(A);
  if (caps.includes("b")) capFace(B);
}

// ---- body (smooth, lofted) ----
function ringPts(r) {
  const raw = [];
  for (let i = 0; i <= 12; i++) {
    const th = -Math.PI / 2 + Math.PI / 12 + (2 * Math.PI * i) / 12;
    const c = Math.cos(th), s = Math.sin(th);
    raw.push([Math.sign(c) * Math.pow(Math.abs(c), 0.65), Math.sign(s) * Math.pow(Math.abs(s), 0.65)]);
  }
  const mx = Math.max(...raw.map((p) => Math.abs(p[0])));
  const mf = Math.max(...raw.map((p) => p[1]));
  const mb = Math.min(...raw.map((p) => p[1]));
  return raw.map(([x, z]) => [(x / mx) * r.hw, z > 0 ? (z / mf) * r.f : (z / mb) * r.b]);
}
function makeBody() {
  const pos = [], uv = [], idx = [];
  RINGS.forEach((r) => {
    ringPts(r).forEach(([x, z], i) => {
      pos.push(x, r.y, z);
      uv.push(...uvAt(BODY, i / 12, 1 - r.y / H));
    });
  });
  const center = V(0, 0.115, 0);
  const tri = (a, b, c) => {
    const P = [a, b, c].map((i) => V(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]));
    const n = new THREE.Vector3().subVectors(P[1], P[0]).cross(new THREE.Vector3().subVectors(P[2], P[0]));
    const cen = P[0].clone().add(P[1]).add(P[2]).multiplyScalar(1 / 3);
    if (n.dot(cen.sub(center)) < 0) idx.push(a, c, b);
    else idx.push(a, b, c);
  };
  for (let k = 0; k < RINGS.length - 1; k++)
    for (let i = 0; i < 12; i++) {
      const a = k * 13 + i, b = a + 1, c = (k + 1) * 13 + i, d = c + 1;
      tri(a, b, d); tri(a, d, c);
    }
  const normals = new THREE.BufferGeometry();
  normals.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  normals.setIndex(idx);
  normals.computeVertexNormals();
  const nr = normals.getAttribute("normal");
  for (let k = 0; k < RINGS.length; k++) {
    const a = k * 13, b = k * 13 + 12;
    const n = V(nr.getX(a) + nr.getX(b), nr.getY(a) + nr.getY(b), nr.getZ(a) + nr.getZ(b)).normalize();
    nr.setXYZ(a, n.x, n.y, n.z); nr.setXYZ(b, n.x, n.y, n.z);
  }
  // caps: own vertices, flat normals
  const top = RINGS.length - 1;
  const capGeo = (k, up) => {
    const f = new Flat();
    const P = ringPts(RINGS[k]).slice(0, 12).map(([x, z]) => V(x, RINGS[k].y, z));
    const uvs = P.map((q, i) => (up ? uvAt(BODY, 0.46 + (i / 12) * 0.2, 0.02) : uvAt(BODY, 0.2, 0.99)));
    f.face(P, uvs, V(0, RINGS[k].y + (up ? -1 : 1), 0));
    return f.geo();
  };
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", nr);
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  const ng = g.toNonIndexed();
  const merged = [ng, capGeo(top, true).toNonIndexed(), capGeo(0, false).toNonIndexed()];
  const out = new THREE.BufferGeometry();
  for (const name of ["position", "normal", "uv"]) {
    const size = name === "uv" ? 2 : 3;
    const arr = [];
    merged.forEach((m) => arr.push(...m.getAttribute(name).array));
    out.setAttribute(name, new THREE.Float32BufferAttribute(arr, size));
  }
  return out;
}

export default function make() {
  const group = new THREE.Group();
  const tex = makeTexture();
  const plastic = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78, metalness: 0.0 });
  const metal = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, metalness: 0.35 });
  const add = (geo, mat, name) => {
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    group.add(m);
    return m;
  };

  add(makeBody(), plastic, "tower");

  // cutting head: wedge set into the upper front
  const HX = 0.046;
  const headProfile = [[0.01, 0.142], [0.052, 0.142], [0.052, 0.19], [0.038, 0.208], [0.01, 0.208]];
  add(
    extrude(headProfile, (z, y, w) => V(w, y, z), -HX, HX,
      (p, kind, i) => {
        if (kind === "s" && i === 1) return uvAt(HEADF, (p.x + HX) / (2 * HX), 1 - (p.y - 0.142) / 0.048);
        if (kind === "s" && i === 2) return uvAt(HEADT, (p.x + HX) / (2 * HX), (0.052 - p.z) / 0.014);
        if (kind === "s") return uvAt(HEADP, (p.x + HX) / (2 * HX), (p.y - 0.14) / 0.07);
        return uvAt(HEADP, p.z / 0.06, (p.y - 0.14) / 0.07);
      }, V(0, 0.175, 0.03)),
    plastic, "head");

  // cutting wheel, rusted, standing proud of the head's front
  {
    const f = new Flat();
    cyl(f, V(0, 0.166, 0), V(0, 0, 1), V(1, 0, 0), V(0, 1, 0), 0.019, 0.052, 0.057, 12,
      (s, t) => uvAt(METAL, 0.85 + s * 0.3, 0.5 + t),
      (c, s) => uvAt(METAL, (50 + c * 47) / 160, (50 - s * 47) / 100), "b");
    add(f.geo(), metal, "cutting wheel");
  }

  // hinge pin
  {
    const f = new Flat();
    cyl(f, V(0, 0.136, 0.0435), V(1, 0, 0), V(0, 1, 0), V(0, 0, 1), 0.007, -0.017, 0.017, 6,
      (s, t) => uvAt(METAL, 0.85 + s * 0.3, 0.5 + t),
      (c, s) => uvAt(METAL, 0.85 + c * 0.05, 0.5 + s * 0.05), "ab");
    add(f.geo(), metal, "hinge");
  }

  // lever: lies down along the front face, hinged at its top
  const leverProfile = [[-0.011, 0.136], [0.011, 0.136], [0.011, 0.092], [0.022, 0.084], [0.022, 0.051], [-0.022, 0.051], [-0.022, 0.084], [-0.011, 0.092]];
  add(
    extrude(leverProfile, (x, y, w) => V(x, y, zFront(y) + w), 0.002, 0.014,
      (p) => uvAt(LEVER, (p.x + 0.022) / 0.044, (0.136 - p.y) / 0.085),
      V(0, 0.094, 0.036)),
    plastic, "lever");

  // power cord, cut short, curling up the back
  {
    const f = new Flat();
    const P = [V(0.02, 0.035, -0.038), V(0.02, 0.05, -0.0465), V(0.02, 0.135, -0.045)];
    const r = 0.004, n = 6;
    const dirs = [
      P[1].clone().sub(P[0]).normalize(),
      P[2].clone().sub(P[0]).normalize(),
      P[2].clone().sub(P[1]).normalize(),
    ];
    const ux = V(1, 0, 0);
    const rings = P.map((p, k) => {
      const v = new THREE.Vector3().crossVectors(dirs[k], ux).normalize();
      const out = [];
      for (let i = 0; i < n; i++) {
        const ph = (i / n) * Math.PI * 2;
        out.push(p.clone().addScaledVector(ux, Math.cos(ph) * r).addScaledVector(v, Math.sin(ph) * r));
      }
      return out;
    });
    const cuv = (s, t) => uvAt(CORD, s, t);
    for (let k = 0; k < 2; k++) {
      const mid = P[k].clone().add(P[k + 1]).multiplyScalar(0.5);
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        f.face([rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]],
          [cuv(0.1, 0.1), cuv(0.2, 0.1), cuv(0.2, 0.2), cuv(0.1, 0.2)], mid);
      }
    }
    f.face(rings[2], rings[2].map(() => uvAt(METAL, 0.3, 0.9)), P[1]);
    add(f.geo(), plastic, "cord");
  }

  group.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  return group;
}
