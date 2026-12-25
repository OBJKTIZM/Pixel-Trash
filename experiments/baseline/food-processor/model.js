import * as THREE from "three";

// Food processor, found junk: the baseline. Metres, Y up, front +Z.
// Painting code copied from experiments/scout/food-processor/model.js.
// Base 200 x 250 x 150 mm; bowl 180 mm across; 380 mm to the top of the feed tube.

const SIDES = 12;
const CZ = -0.02; // bowl, lid and stem centre (a little behind the middle of the base)
const SZ = 1024;
const REG = {
  body: [0, 0, 512, 512],
  bowl: [512, 0, 512, 512],
  lid: [0, 512, 512, 512],
  panel: [512, 512, 300, 125],
  metal: [512, 660, 100, 100],
  dark: [640, 660, 100, 100],
  knob: [770, 660, 100, 100], // the dial face, with its pointer painted on
};

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rect(n, inset = 3) {
  const [x, y, w, h] = REG[n];
  return { u0: (x + inset) / SZ, u1: (x + w - inset) / SZ, v0: 1 - (y + h - inset) / SZ, v1: 1 - (y + inset) / SZ };
}
function place(n, u, v) {
  const r = rect(n);
  return [r.u0 + (r.u1 - r.u0) * u, r.v0 + (r.v1 - r.v0) * v];
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = SZ;
  const g = c.getContext("2d");
  const R = rng(11);
  const region = (n, fn) => {
    const [x, y, w, h] = REG[n];
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.translate(x, y);
    fn(w, h);
    g.restore();
  };
  const blob = (x, y, r, rgb, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${rgb},1)`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.globalAlpha = a;
    g.fillStyle = gr;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
    g.globalAlpha = 1;
  };
  const dots = (w, h, n, rgb, a, ymin = 0) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = `rgba(${rgb},${a * (0.4 + R())})`;
      g.fillRect(R() * w, ymin + R() * (h - ymin), 1 + R() * 2, 1 + R() * 2);
    }
  };

  // body: yellowed, grimy near the ground
  region("body", (w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#b9b097");
    gr.addColorStop(0.7, "#b6ad93");
    gr.addColorStop(0.78, "#b0a584");
    gr.addColorStop(1, "#6f6248");
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 200; i++) {
      const x = R() * w, y = h * 0.7 + R() * h * 0.3, l = 10 + R() * 70;
      g.strokeStyle = `rgba(90,70,40,${0.05 + R() * 0.1})`;
      g.lineWidth = 1 + R() * 2;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 4, y + l); g.stroke();
    }
    for (let i = 0; i < 22; i++) blob(R() * w, h * (0.74 + R() * 0.24), 8 + R() * 26, "105,78,45", 0.25);
    for (let i = 0; i < 7; i++) blob(R() * w, h * (0.76 + R() * 0.1), 4 + R() * 7, "120,50,30", 0.4);
    dots(w, h, 2200, "70,55,35", 0.18, h * 0.5);
    // scuffs
    for (let i = 0; i < 30; i++) {
      g.strokeStyle = "rgba(60,50,35,0.25)";
      g.lineWidth = 1;
      const x = R() * w, y = h * (0.74 + R() * 0.25);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 10 + R() * 30, y + (R() - 0.5) * 8); g.stroke();
    }
  });

  // bowl: cloudy, scratched, brown ring at the bottom
  region("bowl", (w, h) => {
    g.fillStyle = "#d6cdb0";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 30; i++) blob(R() * w, R() * h, 40 + R() * 70, "246,242,228", 0.28);
    for (let i = 0; i < 16; i++) blob(R() * w, R() * h, 30 + R() * 60, "175,145,75", 0.2);
    blob(w * 0.5, h * 0.9, 220, "130,95,45", 0.35);
    for (let i = 0; i < 260; i++) {
      const x = R() * w, y = R() * h, l = 15 + R() * 110;
      const a = R() < 0.7 ? (R() - 0.5) * 0.5 : R() * 6.28;
      g.strokeStyle = R() < 0.65 ? `rgba(255,255,255,${0.35 + R() * 0.3})` : `rgba(70,55,30,${0.2 + R() * 0.2})`;
      g.lineWidth = 0.8 + R() * 1;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    dots(w, h, 800, "255,255,255", 0.2);
  });

  // lid: planar from above, 2.5 px per mm, tube opening at (171,256); cracked
  region("lid", (w, h) => {
    g.fillStyle = "#bdb59b";
    g.fillRect(0, 0, w, h);
    const rim = g.createRadialGradient(256, 256, 130, 256, 256, 250);
    rim.addColorStop(0, "rgba(90,70,40,0)");
    rim.addColorStop(1, "rgba(90,70,40,0.4)");
    g.fillStyle = rim;
    g.fillRect(0, 0, w, h);
    // faint ridge ring
    g.strokeStyle = "rgba(255,255,240,0.25)";
    g.lineWidth = 3;
    g.beginPath(); g.arc(256, 256, 205, 0, 7); g.stroke();
    for (let i = 0; i < 20; i++) blob(R() * w, R() * h, 10 + R() * 30, "110,85,50", 0.2);
    dots(w, h, 1500, "70,55,35", 0.15);
    // dark opening of the feed tube
    g.fillStyle = "#1d1a15";
    g.beginPath(); g.ellipse(171, 256, 76, 66, 0, 0, 7); g.fill();
    // crack
    const crack = (pts, wd) => {
      g.lineJoin = "round";
      g.strokeStyle = "rgba(255,255,235,0.55)";
      g.lineWidth = wd + 2;
      g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x + 1.5, y + 1.5) : g.moveTo(x + 1.5, y + 1.5))); g.stroke();
      g.strokeStyle = "#241b12";
      g.lineWidth = wd;
      g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
    };
    crack([[232, 322], [255, 350], [290, 375], [300, 410], [335, 425], [360, 452], [368, 466]], 4);
    crack([[290, 375], [262, 392], [250, 420], [236, 440]], 2.5);
    crack([[300, 410], [318, 440]], 2);
  });

  // front panel 120 x 50 mm at 2.5 px/mm, dial centred at (90,62), button at (250,62)
  region("panel", (w, h) => {
    g.fillStyle = "#3a372f";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(210,200,170,0.55)";
    g.lineWidth = 1.5;
    g.strokeRect(3, 3, w - 6, h - 6);
    g.strokeStyle = "rgba(215,205,175,0.7)";
    g.fillStyle = "rgba(215,205,175,0.75)";
    g.lineWidth = 1.5;
    for (let i = 0; i <= 8; i++) {
      const a = (Math.PI * (200 - i * 220 / 8)) / 180;
      g.beginPath();
      g.moveTo(90 + Math.cos(a) * 44, 62 - Math.sin(a) * 44);
      g.lineTo(90 + Math.cos(a) * 51, 62 - Math.sin(a) * 51);
      g.stroke();
    }
    g.font = "bold 13px sans-serif";
    g.textAlign = "center";
    g.fillText("OFF", 40, 100);
    g.fillText("LOW", 90, 20);
    g.fillText("HIGH", 142, 100);
    g.fillText("PULSE", 250, 36);
    g.fillStyle = "rgba(150,40,30,0.8)";
    g.beginPath(); g.arc(250, 98, 5, 0, 7); g.fill();
    // wear
    for (let i = 0; i < 60; i++) { g.fillStyle = "rgba(20,18,15,0.35)"; g.fillRect(R() * w, R() * h, 1 + R() * 3, 1); }
    blob(250, 62, 30, "190,180,150", 0.15);
    // the pulse button: shadow under it, its dark cap, a lit top edge
    g.fillStyle = "rgba(10,9,7,0.6)";
    g.fillRect(222, 50, 62, 32);
    g.fillStyle = "#25221d";
    g.fillRect(220, 47, 60, 30);
    g.fillStyle = "rgba(190,182,160,0.45)";
    g.fillRect(220, 47, 60, 3);
  });

  region("metal", (w, h) => {
    g.fillStyle = "#8e8c85";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {
      g.strokeStyle = `rgba(255,255,255,${0.1 + R() * 0.15})`;
      g.beginPath(); g.moveTo(0, R() * h); g.lineTo(w, R() * h); g.stroke();
    }
    for (let i = 0; i < 6; i++) blob(R() * w, R() * h, 8 + R() * 14, "140,70,30", 0.5);
  });

  region("dark", (w, h) => {
    g.fillStyle = "#292621";
    g.fillRect(0, 0, w, h);
    dots(w, h, 200, "90,85,75", 0.2);
  });

  region("knob", (w, h) => {
    g.fillStyle = "#292621";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#b9b097";
    g.fillRect(45, 8, 10, 41);
  });

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ---------- geometry helpers ----------
// A vertex is { p, uv, n, t }; t is how far round its ring it is (0 to 1).

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const vert = (p, uv, n, t = 0) => ({ p, uv, n: n.clone().normalize(), t });

function builder() {
  const pos = [], uv = [], nor = [], idx = [];
  const add = (v) => {
    pos.push(v.p.x, v.p.y, v.p.z);
    uv.push(v.uv[0], v.uv[1]);
    nor.push(v.n.x, v.n.y, v.n.z);
    return pos.length / 3 - 1;
  };
  const b = {
    tri: (a, c, d) => idx.push(add(a), add(c), add(d)),
    // a band between two rings, which may have different counts; each ring repeats its first point at t = 1
    band(A, B) {
      const ia = A.map(add), ib = B.map(add);
      let i = 0, j = 0;
      while (i < A.length - 1 || j < B.length - 1) {
        const goA = j >= B.length - 1 || (i < A.length - 1 && A[i + 1].t <= B[j + 1].t + 1e-6);
        if (goA) { idx.push(ia[i], ib[j], ia[i + 1]); i++; }
        else { idx.push(ia[i], ib[j], ib[j + 1]); j++; }
      }
    },
    // a flat or nearly flat face: n points, n - 2 triangles
    face(ring, up) {
      const pts = ring.slice(0, -1).map(add);
      for (let i = 1; i < pts.length - 1; i++)
        if (up) idx.push(pts[0], pts[i + 1], pts[i]);
        else idx.push(pts[0], pts[i], pts[i + 1]);
    },
    geo() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      g.setIndex(idx);
      return g;
    },
  };
  return b;
}

// smooth normals of the detailed model's loft: normal(ring, how far round)
function detailNormals(rings) {
  const M = rings.length, N = rings[0].length, W = N + 1;
  const pos = [], idx = [];
  for (let j = 0; j < M; j++) for (let i = 0; i <= N; i++) pos.push(...rings[j][i % N].toArray());
  for (let j = 0; j < M - 1; j++)
    for (let i = 0; i < N; i++) {
      const a = j * W + i, b = a + 1, c = a + W, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const n = g.attributes.normal;
  const at = (j, i) => {
    const a = V(0, 0, 0).fromBufferAttribute(n, j * W + i);
    if (i % N === 0) a.add(V(0, 0, 0).fromBufferAttribute(n, j * W + (N - i))).normalize(); // join the seam
    return a;
  };
  return (j, t) => {
    const x = Math.min(t * N, N - 1e-6), i = Math.floor(x);
    return at(j, i).lerp(at(j, i + 1), x - i).normalize();
  };
}

function circleRing(r, y, cx = 0, cz = 0, rz = r, n = SIDES) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    pts.push(V(cx + Math.cos(a) * r, y, cz + Math.sin(a) * rz));
  }
  return pts;
}

// round ring with its closing point; uv(p, t), nor(t, radial)
function round(n, r, y, cx, cz, uv, nor, rz = r) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = t * Math.PI * 2;
    const p = V(cx + Math.cos(a) * r, y, cz + Math.sin(a) * rz);
    out.push(vert(p, uv(p, t), nor(t, V(Math.cos(a), 0, Math.sin(a))), t));
  }
  return out;
}

export default function make(step) {
  if (step === "under") return null;
  const tex = makeTexture();
  const std = (o) => new THREE.MeshStandardMaterial({ map: tex, ...o });
  const bodyMat = std({ roughness: 0.62, metalness: 0.0 });
  const darkMat = std({ roughness: 0.75, metalness: 0.0 });
  const metalMat = std({ roughness: 0.5, metalness: 0.45 });
  const lidMat = std({ roughness: 0.5, metalness: 0.0 });
  const panelMat = std({ roughness: 0.55, metalness: 0.0 });
  const bowlMat = std({ roughness: 0.35, metalness: 0.0, transparent: true, opacity: 0.66, depthWrite: false, side: THREE.DoubleSide });
  const handleMat = std({ roughness: 0.4, metalness: 0.0 });

  const g = new THREE.Group();
  g.name = "food-processor";
  const add = (geo, mat, name) => {
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    g.add(m);
    return m;
  };
  const UP = V(0, 1, 0), DOWN = V(0, -1, 0);
  const solid = (name) => () => place(name, 0.5, 0.5);
  const strip = (name) => (p, t) => place(name, t, 0.5);

  // ---- base: two pieces to each upright corner; a new bottom face (the detailed base is open) ----
  {
    const rr = (y, hw, hd, r, cz, seg) => {
      const pts = [];
      const sx = [1, -1, -1, 1], sz = [1, 1, -1, -1];
      for (let k = 0; k < 4; k++)
        for (let s = 0; s <= seg; s++) {
          const a = (Math.PI / 2) * (k + s / seg);
          pts.push(V(sx[k] * (hw - r) + Math.cos(a) * r, y, cz + sz[k] * (hd - r) + Math.sin(a) * r));
        }
      return pts;
    };
    const profile = [
      [0.0, 0.094, 0.119, 0.022, 0.0],
      [0.008, 0.099, 0.124, 0.027, 0.0],
      [0.1, 0.1, 0.125, 0.03, 0.0],
      [0.132, 0.095, 0.113, 0.03, -0.012],
      [0.15, 0.088, 0.105, 0.03, -0.02],
    ];
    const dn = detailNormals(profile.map((a) => rr(...a, 3)));
    // the picture runs by point number, as in the detailed model: same place for the same corner
    const ring = ([y, hw, hd, r, cz], j) => {
      const out = rr(y, hw, hd, r, cz, 2).map((p, i) => {
        const t = (Math.floor(i / 3) * 4 + (i % 3) * 1.5) / 16;
        return vert(p, place("body", t, p.y * 1.5), dn(j, t), t);
      });
      out.push(vert(out[0].p, place("body", 1, out[0].p.y * 1.5), out[0].n, 1));
      return out;
    };
    // on the floor: one piece to each corner
    const foot = rr(...profile[0], 1).map((p, i) => {
      const t = (Math.floor(i / 2) * 4 + (i % 2) * 3) / 16;
      return vert(p, place("body", t, 0), dn(0, t), t);
    });
    foot.push(vert(foot[0].p, place("body", 1, 0), foot[0].n, 1));
    const rings = [
      foot,
      ring(profile[1], 1),
      ring(profile[2], 2),
      ring(profile[3], 3),
      ring(profile[4], 4),
    ];
    const b = builder();
    for (let j = 0; j < 4; j++) b.band(rings[j], rings[j + 1]);
    const flat = (r, n) => r.map((v) => vert(v.p, place("body", 0.5 + v.p.x * 1.5, 0.55 + v.p.z * 1.5), n));
    b.face(flat(rings[4], UP), true);
    b.face(flat(rings[0], DOWN), false);
    add(b.geo(), bodyMat, "base");
  }

  // ---- front panel (the pulse button is painted on it) ----
  const panel = new THREE.PlaneGeometry(0.12, 0.05);
  {
    const a = panel.attributes.uv;
    for (let i = 0; i < a.count; i++) {
      const [u, v] = place("panel", a.getX(i), a.getY(i));
      a.setXY(i, u, v);
    }
  }
  add(panel, panelMat, "panel").position.set(0, 0.055, 0.1254);

  // ---- dial: nine sides, the pointer painted on its face ----
  {
    const b = builder();
    const nor = (t, o) => o.clone().add(V(0, 0.25, 0));
    const turn = (ring) => ring.map((v) => {
      const q = (w) => V(w.x, -w.z, w.y); // axis along +Z
      return { ...v, p: q(v.p).add(V(-0.026, 0.055, 0.1254)), n: q(v.n) };
    });
    // start a corner at the top
    const R0 = 0.0176, R1 = 0.0153;
    const mk = (r, y) => {
      const out = [];
      for (let i = 0; i <= 9; i++) {
        const t = i / 9, a = t * Math.PI * 2 - Math.PI / 2;
        const o = V(Math.cos(a), 0, Math.sin(a));
        out.push(vert(o.clone().multiplyScalar(r).setY(y), place("dark", t, 0.5), nor(t, o), t));
      }
      return out;
    };
    const lo = mk(R0, 0), hi = mk(R1, 0.0135);
    b.band(turn(lo), turn(hi));
    b.face(turn(hi.map((v) => vert(v.p, place("knob", 0.5 + v.p.x / (2 * R1), 0.5 - v.p.z / (2 * R1)), UP))), true);
    add(b.geo(), darkMat, "dial");
  }

  // ---- cord: three sides with the one against the wall left out ----
  {
    const path = [
      [-0.002, 0.045, -0.1246],
      [0.012, 0.045, -0.1295],
      [0.052, 0.0455, -0.1295],
      [0.072, 0.054, -0.1295],
      [0.077, 0.068, -0.1295],
      [0.072, 0.083, -0.1295],
    ].map((a) => V(...a));
    const rings = path.map((p, k) => {
      const T = path[Math.min(path.length - 1, k + 1)].clone().sub(path[Math.max(0, k - 1)]).normalize();
      const side = V(-T.y, T.x, 0).normalize(); // across the cord, along the wall
      return [
        { p: p.clone().addScaledVector(side, 0.0038).add(V(0, 0, 0.0034)), n: side.clone().add(V(0, 0, -0.35)) },
        { p: p.clone().add(V(0, 0, -0.0038)), n: V(0, 0, -1) },
        { p: p.clone().addScaledVector(side, -0.0038).add(V(0, 0, 0.0034)), n: side.clone().negate().add(V(0, 0, -0.35)) },
      ];
    });
    const b = builder();
    const v = (r, k, s) => vert(r[k][s].p, place("dark", k / 5, 0.5), r[k][s].n);
    for (let k = 0; k < path.length - 1; k++)
      for (let s = 0; s < 2; s++) {
        b.tri(v(rings, k, s), v(rings, k + 1, s), v(rings, k, s + 1));
        b.tri(v(rings, k, s + 1), v(rings, k + 1, s), v(rings, k + 1, s + 1));
      }
    const e = path.length - 1;
    b.tri(v(rings, e, 0), v(rings, e, 2), v(rings, e, 1));
    add(b.geo(), darkMat, "cord-stub");
  }

  // ---- lock ring: one band and a whole top, finished for when the bowl is off ----
  {
    const d = [[0.082, 0.149], [0.082, 0.161], [0.078, 0.166], [0.04, 0.166]];
    const dn = detailNormals(d.map(([r, y]) => circleRing(r, y, 0, CZ)));
    const lo = round(12, 0.082, 0.149, 0, CZ, strip("dark"), (t) => dn(0, t));
    const hi = round(12, 0.0813, 0.166, 0, CZ, strip("dark"), (t) => dn(1, t));
    const b = builder();
    b.band(lo, hi);
    b.face(hi.map((v) => vert(v.p, place("dark", 0.5 + v.p.x / 0.2, 0.5 + (v.p.z - CZ) / 0.2), UP)), true);
    add(b.geo(), darkMat, "lock-collar");
  }

  // ---- stem and blades ----
  {
    const uv = strip("metal");
    const side = (t, o) => o;
    const b = builder();
    const shoulder = (t, o) => o.clone().add(V(0, 0.8, 0));
    const lo = round(6, 0.0355, 0.165, 0, CZ, uv, side), hi = round(6, 0.0355, 0.207, 0, CZ, uv, shoulder);
    b.band(lo, hi);
    b.face(hi.map((v) => vert(v.p, v.uv, UP)), true);
    const s0 = round(5, 0.017, 0.205, 0, CZ, uv, side), s1 = round(5, 0.016, 0.244, 0, CZ, uv, side);
    b.band(s0, s1);
    b.face(s1.map((v) => vert(v.p, v.uv, UP)), true);
    add(b.geo(), metalMat, "stem");
  }
  const blade = (x, y, tilt) => {
    const m = new THREE.Matrix4().makeRotationX(0.35).premultiply(new THREE.Matrix4().makeRotationZ(tilt)).setPosition(x, y, CZ);
    const b = builder();
    for (const up of [true, false]) {
      const ring = [[0.043, 0.01], [-0.043, 0.01], [-0.043, -0.01], [0.043, -0.01], [0.043, 0.01]].map(([a, c]) =>
        vert(V(a, 0, c).applyMatrix4(m), place("metal", 0.5, 0.5), V(0, up ? 1 : -1, 0).transformDirection(m))
      );
      b.face(ring, up);
    }
    return b.geo();
  };
  add(blade(0.042, 0.216, 0.2), metalMat, "blade-a");
  add(blade(-0.042, 0.226, 0.2), metalMat, "blade-b");

  // ---- bowl: sleeve, floor and one wall with no ring in the middle ----
  {
    const uv = (p, t) => place("bowl", t, (p.y - 0.15) * 1.7);
    const out = (tilt) => (t, o) => o.clone().add(V(0, tilt, 0));
    const b = builder();
    const inward = (tilt) => (t, o) => o.clone().negate().add(V(0, tilt, 0));
    const s1 = round(6, 0.037, 0.205, 0, CZ, uv, inward(0));
    const s0 = round(6, 0.037, 0.168, 0, CZ, uv, inward(-0.8));
    b.band(s1, s0);
    b.band(round(6, 0.037, 0.168, 0, CZ, uv, () => DOWN), round(12, 0.08, 0.163, 0, CZ, uv, () => DOWN));
    b.band(round(12, 0.08, 0.163, 0, CZ, uv, out(-0.55)), round(12, 0.091, 0.3, 0, CZ, uv, out(-0.05)));
    add(b.geo(), bowlMat, "bowl");
  }

  // ---- bowl handle: a four-sided bar in seven pieces, ends sunk in the wall ----
  {
    const curve = new THREE.CatmullRomCurve3(
      [[0.0845, 0.282], [0.112, 0.286], [0.136, 0.27], [0.146, 0.24], [0.138, 0.208], [0.113, 0.192], [0.079, 0.197]].map(
        ([x, y]) => V(x, y, CZ)
      ),
      false,
      "catmullrom",
      0.5
    );
    const N = 8;
    const path = curve.getSpacedPoints(N);
    const corners = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
    const secs = path.map((p, k) => {
      const T = path[Math.min(N, k + 1)].clone().sub(path[Math.max(0, k - 1)]).normalize();
      const first = V(0, 0, 1), second = first.clone().cross(T);
      const f = 1 + 0.18 * Math.pow(Math.abs(2 * (k / N) - 1), 4);
      return { p, first, second, r1: 0.0127 * f, r2: 0.0074 * f };
    });
    const b = builder();
    const pt = (k, s, faceN) => {
      const c = secs[k], [a, d] = corners[s % 4];
      // the normal of the round bar at this corner, leaned back to the flat face
      const diag = c.first.clone().multiplyScalar(a * c.r2).addScaledVector(c.second, d * c.r1).normalize();
      return vert(
        c.p.clone().addScaledVector(c.first, a * c.r1).addScaledVector(c.second, d * c.r2),
        place("bowl", s / 4, 0.3 + (k / N) * 0.3),
        faceN(c).multiplyScalar(0.3).add(diag)
      );
    };
    const faces = [(c) => c.second.clone(), (c) => c.first.clone().negate(), (c) => c.second.clone().negate(), (c) => c.first.clone()];
    for (let s = 0; s < 4; s++)
      for (let k = 0; k < N; k++) {
        b.tri(pt(k, s, faces[s]), pt(k + 1, s, faces[s]), pt(k, s + 1, faces[s]));
        b.tri(pt(k, s + 1, faces[s]), pt(k + 1, s, faces[s]), pt(k + 1, s + 1, faces[s]));
      }
    add(b.geo(), handleMat, "bowl-handle");
  }

  // ---- lid: rounded edge, a six-sided ring for the dome, and a new underside ----
  const lidUv = (p) => place("lid", 0.5 + p.x / 0.205, 0.5 - (p.z - CZ) / 0.205);
  {
    const d = [[0.093, 0.296], [0.094, 0.304], [0.089, 0.311], [0.06, 0.3168], [0.03, 0.318]];
    const dn = detailNormals(d.map(([r, y]) => circleRing(r, y, 0, CZ)));
    const ring = (n, r, y, j) => round(n, r, y, 0, CZ, lidUv, (t) => dn(j, t));
    const A = ring(12, 0.0932, 0.296, 0), B = ring(12, 0.0942, 0.3048, 1), C = ring(12, 0.0885, 0.3115, 2), D = ring(6, 0.056, 0.3174, 3);
    const b = builder();
    b.band(A, B);
    b.band(B, C);
    b.band(C, D);
    b.face(D, true);
    b.face(A.map((v) => vert(v.p, v.uv, DOWN)), false);
    add(b.geo(), lidMat, "lid");
  }

  // ---- feed tube ----
  {
    const TX = -0.034;
    const d = [
      [0.308, 0.046, 0.042],
      [0.32, 0.037, 0.033],
      [0.376, 0.0345, 0.0305],
      [0.381, 0.036, 0.032],
      [0.381, 0.0305, 0.0265],
      [0.318, 0.0305, 0.0265],
    ];
    const dn = detailNormals(d.map(([y, rx, rz]) => circleRing(rx, y, TX, CZ, rz)));
    const ring = (n, y, rx, rz, nor, uv = lidUv) => round(n, rx, y, TX, CZ, uv, nor, rz);
    const radial = (s) => (t, o) => o.clone().multiplyScalar(s);
    // inside: look up the picture just inside the painted hole, so it stays dark
    const dark = (p) => lidUv(V(TX + (p.x - TX) * 0.94, p.y, CZ + (p.z - CZ) * 0.94));
    const b = builder();
    b.band(ring(6, 0.308, 0.047, 0.043, (t) => dn(0, t)), ring(12, 0.321, 0.0369, 0.0329, (t) => dn(1, t)));
    b.band(ring(12, 0.321, 0.0369, 0.0329, (t) => dn(1, t)), ring(12, 0.381, 0.036, 0.032, radial(1)));
    b.band(ring(12, 0.381, 0.036, 0.032, (t, o) => o.clone().add(V(0, 2.5, 0))), ring(12, 0.381, 0.0305, 0.0265, () => UP));
    b.band(ring(12, 0.381, 0.0305, 0.0265, radial(-1), dark), ring(6, 0.314, 0.0305, 0.0265, radial(-1), dark));
    add(b.geo(), lidMat, "feed-tube");
  }

  return g;
}
