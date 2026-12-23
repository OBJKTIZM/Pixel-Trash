import * as THREE from "three";

// Table fan, the baseline of experiments/scout/table-fan/model.js. Metres, Y up, front +Z.
// The same 1024 texture and three materials. make() is the baseline, make("under") the step too far.
// Parts that come off: the "front-guard" group (wires and logo disc) and the "rotor" group (blades and hub).

const W = 1024;
const REG = {
  plastic: [0, 0, 512, 512],
  metal: [512, 0, 512, 512],
  blade: [0, 512, 512, 512],
  rubber: [512, 512, 256, 256],
  red: [768, 512, 256, 256],
  logo: [512, 768, 256, 256],
  copper: [768, 768, 256, 128],
  slabtop: [768, 896, 256, 128],
};

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = W;
  const x = c.getContext("2d");
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rr = (a, b) => a + (b - a) * rnd();

  const blotch = (rx, ry, rw, rh, col, n, rmin, rmax, alpha) => {
    for (let i = 0; i < n; i++) {
      const px = rx + rnd() * rw, py = ry + rnd() * rh, r = rr(rmin, rmax);
      const g = x.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, `rgba(${col},${alpha})`);
      g.addColorStop(1, `rgba(${col},0)`);
      x.fillStyle = g;
      x.fillRect(px - r, py - r, r * 2, r * 2);
    }
  };
  const clip = (r, fn) => {
    x.save();
    x.beginPath();
    x.rect(r[0], r[1], r[2], r[3]);
    x.clip();
    fn(r[0], r[1], r[2], r[3]);
    x.restore();
  };

  // A: faded sage plastic, yellowed, grimy toward the bottom edge (low v)
  clip(REG.plastic, (X, Y, w, h) => {
    x.fillStyle = "#a9bdad";
    x.fillRect(X, Y, w, h);
    blotch(X, Y, w, h, "205,180,100", 40, 30, 90, 0.16);
    blotch(X, Y, w, h, "120,140,125", 30, 20, 70, 0.15);
    for (let i = 0; i < 90; i++) {
      x.fillStyle = `rgba(70,50,30,${rr(0.05, 0.16)})`;
      const sx = X + rnd() * w;
      x.fillRect(sx, Y + rnd() * h * 0.4, rr(1, 5), rr(40, 260));
    }
    const g = x.createLinearGradient(0, Y + h * 0.45, 0, Y + h);
    g.addColorStop(0, "rgba(60,45,30,0)");
    g.addColorStop(1, "rgba(50,38,26,0.65)");
    x.fillStyle = g;
    x.fillRect(X, Y, w, h);
    blotch(X, Y + h * 0.5, w, h * 0.5, "45,35,25", 40, 10, 50, 0.3);
    for (let i = 0; i < 1800; i++) {
      x.fillStyle = `rgba(40,30,20,${rr(0.1, 0.4)})`;
      x.fillRect(X + rnd() * w, Y + rnd() * h, rr(1, 3), rr(1, 3));
    }
    x.lineWidth = 1;
    for (let i = 0; i < 60; i++) {
      x.strokeStyle = `rgba(235,235,215,${rr(0.15, 0.4)})`;
      const px = X + rnd() * w, py = Y + rnd() * h;
      x.beginPath();
      x.moveTo(px, py);
      x.lineTo(px + rr(-60, 60), py + rr(-60, 60));
      x.stroke();
    }
  });

  // B: grey steel gone to rust
  clip(REG.metal, (X, Y, w, h) => {
    x.fillStyle = "#9da3a4";
    x.fillRect(X, Y, w, h);
    for (let i = 0; i < 160; i++) {
      x.fillStyle = rnd() < 0.5 ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)";
      x.fillRect(X, Y + rnd() * h, w, rr(1, 4));
    }
    blotch(X, Y, w, h, "125,70,32", 120, 8, 40, 0.65);
    blotch(X, Y, w, h, "90,50,25", 60, 5, 20, 0.7);
    blotch(X, Y, w, h, "190,110,50", 50, 6, 25, 0.45);
    for (let i = 0; i < 1500; i++) {
      x.fillStyle = `rgba(50,30,20,${rr(0.2, 0.6)})`;
      x.fillRect(X + rnd() * w, Y + rnd() * h, rr(1, 3), rr(1, 3));
    }
  });

  // C: smoky blade plastic with radial dust streaks (v along the blade, up = tip)
  clip(REG.blade, (X, Y, w, h) => {
    x.fillStyle = "#587280";
    x.fillRect(X, Y, w, h);
    for (let i = 0; i < 140; i++) {
      x.fillStyle = rnd() < 0.5
        ? `rgba(190,190,175,${rr(0.04, 0.14)})`
        : `rgba(20,25,30,${rr(0.05, 0.18)})`;
      x.fillRect(X + rnd() * w, Y + rnd() * h * 0.5, rr(2, 10), rr(100, 380));
    }
    const g = x.createLinearGradient(0, Y + h * 0.5, 0, Y + h);
    g.addColorStop(0, "rgba(30,28,22,0)");
    g.addColorStop(1, "rgba(30,28,22,0.6)");
    x.fillStyle = g;
    x.fillRect(X, Y, w, h);
    blotch(X, Y, w, h, "200,195,170", 30, 20, 80, 0.12);
    blotch(X, Y, w, h, "30,25,20", 20, 10, 40, 0.3);
    for (let i = 0; i < 1000; i++) {
      x.fillStyle = `rgba(20,20,20,${rr(0.1, 0.35)})`;
      x.fillRect(X + rnd() * w, Y + rnd() * h, rr(1, 3), rr(1, 3));
    }
  });

  clip(REG.rubber, (X, Y, w, h) => {
    x.fillStyle = "#1d1d1e";
    x.fillRect(X, Y, w, h);
    for (let i = 0; i < 300; i++) {
      x.fillStyle = `rgba(120,120,120,${rr(0.04, 0.12)})`;
      x.fillRect(X + rnd() * w, Y + rnd() * h, rr(1, 4), rr(1, 4));
    }
  });
  clip(REG.red, (X, Y, w, h) => {
    x.fillStyle = "#a63026";
    x.fillRect(X, Y, w, h);
    blotch(X, Y, w, h, "230,200,160", 12, 15, 40, 0.18);
    blotch(X, Y, w, h, "50,20,15", 12, 10, 30, 0.3);
  });
  clip(REG.copper, (X, Y, w, h) => {
    x.fillStyle = "#b5642f";
    x.fillRect(X, Y, w, h);
    blotch(X, Y, w, h, "60,110,90", 10, 10, 30, 0.3);
  });
  // logo disc: brushed metal, ring and three-blade mark
  clip(REG.logo, (X, Y, w, h) => {
    x.fillStyle = "#8c9092";
    x.fillRect(X, Y, w, h);
    const cx = X + w / 2, cy = Y + h / 2;
    x.strokeStyle = "#262626";
    x.lineWidth = 7;
    x.beginPath();
    x.arc(cx, cy, 88, 0, Math.PI * 2);
    x.stroke();
    x.fillStyle = "#262626";
    for (let i = 0; i < 3; i++) {
      x.save();
      x.translate(cx, cy);
      x.rotate((i * Math.PI * 2) / 3);
      x.beginPath();
      x.moveTo(0, 0);
      x.quadraticCurveTo(46, -20, 14, -72);
      x.quadraticCurveTo(-8, -34, 0, 0);
      x.fill();
      x.restore();
    }
    blotch(X, Y, w, h, "60,40,25", 10, 10, 30, 0.35);
  });

  // top of the control slab: the same plastic, with the third key's broken stub painted on
  clip(REG.slabtop, (X, Y, w, h) => {
    x.drawImage(c, 0, 0, 512, 512, X, Y, w, h);
    const u = (mx) => X + (mx / 0.09 + 0.5) * w, v = (mz) => Y + ((mz - 0.03) / 0.04 + 0.5) * h;
    const box = (cx, cz, sx, sz, col) => { x.fillStyle = col; x.fillRect(u(cx - sx / 2), v(cz - sz / 2), (sx / 0.09) * w, (sz / 0.04) * h); };
    box(0.033, 0.032, 0.012, 0.02, "rgba(45,30,22,0.7)");   // the socket
    box(0.033, 0.032, 0.009, 0.017, "#a63026");             // the stub
    box(0.033, 0.039, 0.009, 0.004, "#6e1d17");            // its front edge, in shade
  });

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ---------- a small mesh builder: one list of corners, normals and atlas places ----------

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const INSET = 6;

function Mesh_() {
  const pos = [], nor = [], uv = [], idx = [];
  const B = {
    // u, v are 0..1 inside the named quarter of the texture
    v(p, n, u, v, reg) {
      const r = REG[reg];
      pos.push(p.x, p.y, p.z);
      const m = n.clone().normalize();
      nor.push(m.x, m.y, m.z);
      uv.push((r[0] + INSET + u * (r[2] - 2 * INSET)) / W, 1 - (r[1] + INSET + (1 - v) * (r[3] - 2 * INSET)) / W);
      return pos.length / 3 - 1;
    },
    // turned to face the way its corners' normals point
    tri(a, b, c) {
      const P = (i) => V(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
      const N = (i) => V(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]);
      const f = P(b).sub(P(a)).cross(P(c).sub(P(a)));
      if (f.dot(N(a).add(N(b)).add(N(c))) < 0) idx.push(a, c, b);
      else idx.push(a, b, c);
    },
    // keeps the order given, for two-sided sheets
    raw(a, b, c) { idx.push(a, b, c); },
    quad(a, b, c, d) { B.tri(a, b, c); B.tri(a, c, d); },
    fan(ids) { for (let i = 1; i < ids.length - 1; i++) B.tri(ids[0], ids[i], ids[i + 1]); },
    mesh(name, material) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      const m = new THREE.Mesh(g, material);
      m.name = name;
      return m;
    },
  };
  return B;
}

// two rings with any number of corners, joined in order of their angles
function stitch(B, a, b) {
  let i = 0, j = 0;
  while (i < a.length - 1 || j < b.length - 1) {
    const na = i < a.length - 1 ? (i + 1) / (a.length - 1) : 9;
    const nb = j < b.length - 1 ? (j + 1) / (b.length - 1) : 9;
    if (na <= nb) { B.tri(a[i].id, a[i + 1].id, b[j].id); i++; }
    else { B.tri(a[i].id, b[j + 1].id, b[j].id); j++; }
  }
}

// a ring round the upright axis. Angle 0 faces +Z, as LatheGeometry's does, so the print lands where it did.
function ringY(B, n, r, y, nr, ny, v, reg, zc = 0, phase = 0) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const u = (i + phase) / n, a = u * Math.PI * 2, s = Math.sin(a), c = Math.cos(a);
    out.push({ id: B.v(V(r * s, y, r * c + zc), V(nr * s, ny, nr * c), u, v, reg) });
  }
  return out;
}

// a flat n-gon cap on a ring, mapped flat into a patch of the quarter
function capY(B, n, r, y, up, reg, v0, v1, zc = 0, phase = 0) {
  const ids = [];
  for (let i = 0; i < n; i++) {
    const a = ((i + phase) / n) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a);
    ids.push(B.v(V(r * s, y, r * c + zc), V(0, up, 0), 0.5 + 0.3 * s, v0 + (v1 - v0) * (0.5 + 0.5 * c), reg));
  }
  B.fan(ids);
}

// a closed or open round piece along any axis: ends = [{at, r}], e1 e2 across it
function prism(B, n, a, ra, b, rb, reg, caps = [true, true], phase = 0, lean = 1) {
  const axis = b.clone().sub(a).normalize();
  const e1 = Math.abs(axis.y) < 0.9 ? V(0, 1, 0).cross(axis).normalize() : V(0, 0, 1).cross(axis).normalize();
  const e2 = axis.clone().cross(e1);
  const dir = (t) => e1.clone().multiplyScalar(Math.cos(t)).addScaledVector(e2, Math.sin(t));
  const slope = (ra - rb) / a.distanceTo(b);
  const ring = (c, r, v) => {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const d = dir(((i + phase) / n) * Math.PI * 2);
      out.push({ id: B.v(c.clone().addScaledVector(d, r), d.clone().addScaledVector(axis, slope), i / n, v, reg) });
    }
    return out;
  };
  stitch(B, ring(a, ra, 0), ring(b, rb, 1));
  [[a, ra, -1, caps[0]], [b, rb, 1, caps[1]]].forEach(([c, r, s, on]) => {
    if (!on) return;
    const ids = [];
    for (let i = 0; i < n; i++) {
      const t = ((i + phase) / n) * Math.PI * 2;
      ids.push(B.v(c.clone().addScaledVector(dir(t), r), axis.clone().multiplyScalar(s), 0.5 + 0.5 * Math.cos(t), 0.5 + 0.5 * s * Math.sin(t), reg));
    }
    B.fan(ids);
  });
}

// a box without the faces that are buried (0 +x, 1 -x, 2 +y, 3 -y, 4 +z, 5 -z)
function box(B, sx, sy, sz, c, reg, skip = [], regs = {}) {
  const g = new THREE.BoxGeometry(sx, sy, sz), p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv;
  for (let f = 0; f < 6; f++) {
    if (skip.includes(f)) continue;
    const ids = [0, 1, 2, 3].map((k) => {
      const i = f * 4 + k;
      return B.v(V(p.getX(i), p.getY(i), p.getZ(i)).add(c), V(n.getX(i), n.getY(i), n.getZ(i)), t.getX(i), t.getY(i), regs[f] || reg);
    });
    B.quad(ids[0], ids[2], ids[3], ids[1]);
  }
}

// ---------- the guard's wire ----------

// push the front of the guard in where something fell on it
function dent(p) {
  if (p.z < 0.005) return p;
  const cx = 0.105, cy = 0.075;
  const d2 = (p.x - cx) ** 2 + (p.y - cy) ** 2;
  const k = Math.exp(-d2 / (2 * 0.05 * 0.05));
  p.z -= 0.04 * k;
  p.x -= cx * 0.12 * k;
  p.y -= cy * 0.12 * k;
  return p;
}

// A wire is a three-sided tube with the face turned into the cage left out, drawn two-sided: two faces cover the same
// outline as three from every side, at 4 triangles a span instead of 6.
// nodes: {p, a, b, in, u} where a and b lie across the wire and "in" points into the cage
function wire(B, nodes, r, closed = false) {
  const n = nodes.length, segs = closed ? n : n - 1;
  const uAt = (i) => nodes[i % n].u ?? (closed ? i / n : i / (n - 1));
  const dirs = (N) => [0, 1, 2].map((j) => {
    const t = (j / 3) * Math.PI * 2;
    return N.a.clone().multiplyScalar(Math.cos(t)).addScaledVector(N.b, Math.sin(t));
  });
  // the face to leave out: the one turned most into the cage
  const d0 = dirs(nodes[0]), inward = [0, 1, 2].map((j) => d0[j].clone().add(d0[(j + 1) % 3]).normalize().dot(nodes[0].in));
  const drop = inward.indexOf(Math.max(...inward));
  const ids = [];
  for (let i = 0; i <= segs; i++) {
    const N = nodes[i % n], d = dirs(N);
    ids.push([0, 1, 2, 3].map((j) => B.v(N.p.clone().addScaledVector(d[j % 3], r), d[j % 3], uAt(i), j / 3, "metal")));
  }
  for (let i = 0; i < segs; i++)
    for (let j = 0; j < 3; j++) {
      if (j === drop) continue;
      B.quad(ids[i][j], ids[i][j + 1], ids[i + 1][j + 1], ids[i + 1][j]);
    }
}

function ringNodes(radius, z, segs) {
  const out = [];
  for (let i = 0; i < segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const p = dent(V(radius * Math.cos(th), radius * Math.sin(th), z));
    out.push({ p, a: V(Math.cos(th), Math.sin(th), 0), b: V(0, 0, 1), in: V(-Math.cos(th), -Math.sin(th), 0) });
  }
  return out;
}

function spokeNodes(th, prof) {
  const e = V(Math.cos(th), Math.sin(th), 0);
  const q = V(-Math.sin(th), Math.cos(th), 0);
  const pts = prof.map(([r, z]) => dent(V(e.x * r, e.y * r, z)));
  return pts.map((p, i) => {
    const t = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize();
    const b = q.clone().cross(t).normalize();
    return { p, a: q, b, in: b, u: i / (pts.length - 1) };
  });
}

function guard() {
  const front = Mesh_(), back = Mesh_();
  const F = [[0.022, 0.072], [0.09, 0.056], [0.16, 0.014]];
  // round the rim and in to the motor: the middle corner of the back is 1.5 px off a straight line, so it goes
  const R = [[0.16, -0.032], [0.04, -0.08]];
  const SP = 16;
  for (let i = 0; i < SP; i++) {
    const th = (i / SP) * Math.PI * 2 + 0.2;
    if (i % 2 === 0) {
      const all = spokeNodes(th, [...F, ...R]);
      wire(front, all.slice(0, 4), 0.0017); // with the piece across to the back rim, so the back half is left clean
      wire(back, all.slice(3), 0.0017);
    } else if (i === 5) wire(front, spokeNodes(th, [F[0], [0.085, 0.053]]), 0.0017); // snapped
    else wire(front, spokeNodes(th, F), 0.0017);
  }
  wire(front, ringNodes(0.09, 0.056, 12), 0.0019, true); // the inner ring draws no outline: 12 corners, not 16
  wire(front, ringNodes(0.125, 0.035, SP), 0.0019, true);
  wire(front, ringNodes(0.16, 0.014, SP), 0.0026, true);
  wire(back, ringNodes(0.16, -0.032, SP), 0.0026, true);
  return [front, back];
}

// ---------- blades ----------

const STATIONS = [
  // radius, chord width, pitch
  [0.02, 0.03, 0.7],
  [0.055, 0.054, 0.56],
  [0.095, 0.07, 0.42],
  [0.13, 0.064, 0.32],
  [0.148, 0.038, 0.26],
];
const COLS = [-0.42, 0, 0.58];

function blade(B, turn, broken) {
  // the detailed blade first, for its corners and shading
  const nst = broken ? 4 : 5, pos = [], uv = [], idx = [];
  for (let i = 0; i < nst; i++) {
    const [s, w, ph] = STATIONS[i];
    for (let j = 0; j < 3; j++) {
      const xc = COLS[j] * w, zc = j === 1 ? 0.1 * w : 0;
      let y = s;
      if (broken && i === 3) y = [0.123, 0.102, 0.113][j];
      const cp = Math.cos(ph), sp = Math.sin(ph);
      pos.push(xc * cp + zc * sp, y, -xc * sp + zc * cp);
      uv.push([j / 2, (s - 0.02) / 0.13]);
    }
  }
  for (let i = 0; i < nst - 1; i++)
    for (let j = 0; j < 2; j++) {
      const a = i * 3 + j, b = a + 1, c = a + 3, d = a + 4;
      idx.push(a, b, c, b, d, c);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.rotateZ(turn);
  const P = g.attributes.position, N = g.attributes.normal, made = new Map();
  const at = (i, j) => {
    const k = i * 3 + j;
    if (!made.has(k)) made.set(k, B.v(V(P.getX(k), P.getY(k), P.getZ(k)), V(N.getX(k), N.getY(k), N.getZ(k)), uv[k][0], uv[k][1], "blade"));
    return made.get(k);
  };
  // the station near the root (1) is left out: 3 px on one edge, behind the guard
  const rows = [0, 2, 3, 4].filter((i) => i < nst);
  for (let r = 0; r < rows.length - 1; r++) {
    const i = rows[r], n = rows[r + 1], last = broken && n === 3;
    if (last) {
      // the jagged break keeps its middle corner
      B.raw(at(i, 0), at(n, 1), at(n, 0));
      B.raw(at(i, 0), at(i, 2), at(n, 1));
      B.raw(at(i, 2), at(n, 2), at(n, 1));
    } else {
      B.raw(at(i, 0), at(i, 2), at(n, 0));
      B.raw(at(i, 2), at(n, 2), at(n, 0));
    }
  }
}

// ---------- the fan ----------

export default function make(step) {
  // the step too far: the logo disc with six sides instead of eight
  const logoSides = step === "under" ? 6 : 8;
  const tex = makeTexture();
  const plastic = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, metalness: 0.0 });
  const metal = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.45, side: THREE.DoubleSide });
  const bladeMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, metalness: 0.0, side: THREE.DoubleSide });
  plastic.name = "plastic"; metal.name = "metal"; bladeMat.name = "blade";

  const root = new THREE.Group();
  root.name = "table-fan";
  const POST_Z = -0.04;

  // ---------- base with its collar ----------
  const base = Mesh_();
  {
    const n = 12, m = 7;
    const A = ringY(base, n, 0.1035, 0, 0.9, -0.43, 0, "plastic", POST_Z);
    const Bm = ringY(base, n, 0.1066, 0.02, 0.92, 0.4, 0.4, "plastic", POST_Z);
    const C = ringY(base, n, 0.0923, 0.033, 0.42, 0.91, 0.6, "plastic", POST_Z);
    const D = ringY(base, m, 0.0315, 0.0445, 0.55, 0.84, 1, "plastic", POST_Z);
    stitch(base, A, Bm); stitch(base, Bm, C); stitch(base, C, D);
    // the collar, standing in the base's top
    const E = ringY(base, m, 0.0315, 0.0445, 0.96, 0.29, 0.25, "plastic", POST_Z);
    const F = ringY(base, m, 0.0242, 0.065, 0.96, 0.29, 0.8, "plastic", POST_Z);
    stitch(base, E, F);
    capY(base, m, 0.0242, 0.065, 1, "plastic", 0.5, 0.8, POST_Z);
    capY(base, n, 0.1035, 0, -1, "plastic", 0, 0.4, POST_Z);
    // the control slab: its underside is inside the base
    box(base, 0.09, 0.02, 0.04, V(0, 0.034, 0.03), "plastic", [3], { 2: "slabtop" });
  }
  const keys = Mesh_();
  box(keys, 0.019, 0.012, 0.017, V(-0.028, 0.05, 0.032), "red", [3]);
  box(keys, 0.019, 0.012, 0.017, V(0.0, 0.05, 0.032), "red", [3]);
  root.add(base.mesh("base", plastic), keys.mesh("keys", plastic));

  // ---------- post ----------
  const post = Mesh_();
  // three sides, as wide on average as the detailed eight-sided post
  const rPost = (0.0125 * 0.987 * Math.PI) / (3 * Math.sin(Math.PI / 3));
  stitch(post, ringY(post, 3, rPost, 0.05, 1, 0, 0, "metal", POST_Z), ringY(post, 3, rPost, 0.236, 1, 0, 1, "metal", POST_Z));
  root.add(post.mesh("post", metal));

  // ---------- cord, cut off ----------
  const cord = Mesh_();
  {
    const cp = [
      V(0, 0.015, -0.14), V(0, 0.006, -0.19), V(0.03, 0.0047, -0.25),
      V(0.09, 0.0047, -0.28), V(0.16, 0.0047, -0.3), V(0.21, 0.0047, -0.34),
    ];
    const r = 0.0049, up = V(0, 1, 0);
    const rings = cp.map((p, i) => {
      // across the run of the cord, so it keeps its width round every bend
      const t = cp[Math.min(i + 1, cp.length - 1)].clone().sub(cp[Math.max(i - 1, 0)]).normalize();
      const side = t.clone().cross(up).normalize(), top = side.clone().cross(t).normalize();
      return [0, 1, 2, 0].map((j, k) => {
        const a = (j / 3) * Math.PI * 2 + Math.PI / 2;
        const d = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(top, Math.sin(a));
        return { p: p.clone().addScaledVector(d, r), d, id: cord.v(p.clone().addScaledVector(d, r), d, i / (cp.length - 1), k / 3, "rubber") };
      });
    });
    for (let i = 0; i < cp.length - 1; i++)
      for (let k = 0; k < 3; k++) cord.quad(rings[i][k].id, rings[i][k + 1].id, rings[i + 1][k + 1].id, rings[i + 1][k].id);
    const end = cp[cp.length - 1], out = end.clone().sub(cp[cp.length - 2]).normalize();
    cord.fan([0, 1, 2].map((k) => cord.v(rings[cp.length - 1][k].p, out, 0.5, 0.5, "rubber")));
    // two bare strands, each a three-sided spike
    for (const dx of [-0.003, 0.003]) {
      const a = V(end.x + dx * 0.6, end.y, end.z), tip = V(end.x + dx * 3.2, end.y + 0.002, end.z - 0.026);
      const along = tip.clone().sub(a).normalize(), s = along.clone().cross(up).normalize(), u = s.clone().cross(along);
      const ds = [u, s.clone().multiplyScalar(0.87).addScaledVector(u, -0.5), s.clone().multiplyScalar(-0.87).addScaledVector(u, -0.5)];
      const foot = ds.map((d) => cord.v(a.clone().addScaledVector(d, 0.0024), d, 0.3, 0.5, "copper"));
      const point = cord.v(tip, along.clone().add(up), 0.7, 0.5, "copper");
      for (let k = 0; k < 3; k++) cord.tri(foot[k], foot[(k + 1) % 3], point);
    }
  }
  root.add(cord.mesh("cord", plastic));

  // ---------- head ----------
  const head = new THREE.Group();
  head.name = "head";
  head.position.set(0, 0.3, POST_Z);
  head.rotation.x = -0.13; // tilted up, nose to the sky
  const axis = new THREE.Group();
  axis.position.z = -POST_Z;
  head.add(axis);
  root.add(head);

  // motor housing, round the fan's axis
  const housing = Mesh_();
  {
    const ring = (n, r, z, nr, nz, v) => {
      const out = [];
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * Math.PI * 2, s = Math.sin(a), c = -Math.cos(a);
        out.push({ id: housing.v(V(r * s, r * c, z), V(nr * s, nr * c, nz), i / n, v, "plastic") });
      }
      return out;
    };
    const n = 9;
    const rs = [
      ring(n, 0.0345, -0.14, 0.49, -0.87, 0.2),
      ring(n, 0.0546, -0.108, 0.95, -0.32, 0.4),
      ring(n, 0.0586, -0.06, 1, 0.03, 0.6),
      ring(n, 0.0525, -0.016, 0.67, 0.74, 0.8),
    ];
    for (let i = 0; i < rs.length - 1; i++) stitch(housing, rs[i], rs[i + 1]);
    for (const [r, z, nr, nz, v0, v1] of [[0.0345, -0.14, 0.49, -0.87, 0.11, 0.23], [0.0525, -0.016, 0.67, 0.74, 0.8, 1]]) {
      const ids = [];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, s = Math.sin(a), c = -Math.cos(a);
        ids.push(housing.v(V(r * s, r * c, z), V(nr * s, nr * c, nz), 0.5 + 0.2 * s, v0 + (v1 - v0) * (0.5 + 0.5 * c), "plastic"));
      }
      housing.fan(ids);
    }
  }
  axis.add(housing.mesh("housing", plastic));

  // knobs: the oscillation knob on top, and the two tilt pins (which in the detailed model stood clear of the yoke)
  const knobs = Mesh_();
  prism(knobs, 3, V(0, 0.052, -0.085), 0.0054, V(0, 0.088, -0.085), 0.0054, "rubber", [false, false]);
  {
    const c = V(0, 0.091, -0.085), up = V(-Math.sin(0.12), Math.cos(0.12), 0);
    prism(knobs, 5, c.clone().addScaledVector(up, -0.005), 0.0113, c.clone().addScaledVector(up, 0.005), 0.0113, "rubber");
  }
  for (const s of [-1, 1]) prism(knobs, 5, V(s * 0.05, 0, POST_Z), 0.0134, V(s * 0.09, 0, POST_Z), 0.0134, "rubber", [false, true]);
  axis.add(knobs.mesh("knobs", plastic));

  // yoke: one U, not three boxes
  const yoke = Mesh_();
  {
    const U = [[-0.074, -0.072], [0.074, -0.072], [0.072, 0.012], [0.06, 0.012], [0.06, -0.06], [-0.06, -0.06], [-0.06, 0.012], [-0.072, 0.012]];
    const z0 = POST_Z - 0.015, z1 = POST_Z + 0.015;
    for (const [z, nz] of [[z0, -1], [z1, 1]]) {
      // right arm, left arm, the bar between
      for (const piece of [[1, 2, 3, 4], [0, 5, 6, 7], [0, 1, 4, 5]]) {
        const xs = piece.map((i) => U[i][0]), ys = piece.map((i) => U[i][1]);
        const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
        yoke.fan(piece.map((i) => yoke.v(V(U[i][0], U[i][1], z), V(0, 0, nz), (U[i][0] - x0) / w, (U[i][1] - y0) / h, "metal")));
      }
    }
    for (let i = 0; i < U.length; i++) {
      const a = U[i], b = U[(i + 1) % U.length];
      const n = V(b[1] - a[1], a[0] - b[0], 0).normalize();
      const upright = Math.abs(n.x) > Math.abs(n.y);
      const id = [[a, z0, 0, 0], [b, z0, 1, 0], [b, z1, 1, 1], [a, z1, 0, 1]].map(([p, z, along, across]) =>
        yoke.v(V(p[0], p[1], z), n, upright ? across : along, upright ? along : across, "metal"));
      yoke.quad(...id);
    }
  }
  axis.add(yoke.mesh("yoke", metal));

  // the guard: the front half lifts off with its logo disc
  const [gf, gb] = guard();
  axis.add(gb.mesh("guard-back", metal));
  const frontGuard = new THREE.Group();
  frontGuard.name = "front-guard";
  const logo = Mesh_();
  prism(logo, logoSides, V(0, 0, 0.07), 0.0268, V(0, 0, 0.078), 0.0268, "logo");
  // the mark turned and sized as it was on the detailed disc
  {
    const m = logo.mesh("logo", plastic), P = m.geometry.attributes.position, T = m.geometry.attributes.uv, r = REG.logo;
    for (let i = 0; i < P.count; i++) {
      if (Math.abs(m.geometry.attributes.normal.getZ(i)) < 0.5) continue;
      const u = 0.5 - (0.5 * P.getY(i)) / 0.026, v = 0.5 + (0.5 * P.getX(i) * Math.sign(m.geometry.attributes.normal.getZ(i))) / 0.026;
      T.setXY(i, (r[0] + INSET + u * (r[2] - 2 * INSET)) / W, 1 - (r[1] + INSET + (1 - v) * (r[3] - 2 * INSET)) / W);
    }
    frontGuard.add(gf.mesh("guard-front", metal), m);
  }
  axis.add(frontGuard);

  // the turning part: blades and hub
  const rotor = new THREE.Group();
  rotor.name = "rotor";
  const hub = Mesh_();
  prism(hub, 7, V(0, 0, -0.0155), 0.0308, V(0, 0, 0.032), 0.0134, "plastic");
  const blades = Mesh_();
  for (let i = 0; i < 5; i++) blade(blades, (i / 5) * Math.PI * 2 + 0.35, i === 2);
  rotor.add(hub.mesh("hub", plastic), blades.mesh("blades", bladeMat));
  axis.add(rotor);

  return root;
}
