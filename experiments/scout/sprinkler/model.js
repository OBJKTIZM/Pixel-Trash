import * as THREE from "three";

// Oscillating lawn sprinkler, junk from an overgrown yard. Built in millimetres,
// scaled to metres at the end. Length along X: hose end at -X, end bearing at +X.

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- texture areas (px)
const A = {
  tube:    [4, 4, 504, 88],
  railF:   [4, 104, 504, 60],
  railB:   [4, 176, 504, 60],
  motor:   [4, 248, 120, 260],
  endL:    [184, 300, 50],      // circles: centre x, centre y, radius
  endR:    [292, 300, 44],
  capSide: [344, 248, 32, 220],
  capFace: [436, 292, 46],
  brgSide: [388, 352, 32, 156],
  brgFace: [466, 384, 30],
  hose:    [136, 364, 80, 88],
  alu:     [228, 364, 104, 56],
  brass:   [228, 432, 104, 22],
  dim:     [136, 464, 80, 44],
  dial:    [262, 484, 22],
};
const HOLE_U0 = 0.1, HOLE_U1 = 0.9, HOLES = 17;

function paint() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  let seed = 7319;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const rr = (a, b) => a + (b - a) * rnd();

  const rgba = (hex, a) => {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
  };
  const dab = (x, y, r, col, a) => {
    g.fillStyle = rgba(col, a);
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  };
  const soft = (x, y, r, col, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, rgba(col, a)); gr.addColorStop(1, rgba(col, 0));
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const clipped = (x, y, w, h, fn) => {
    g.save(); g.beginPath(); g.rect(x - 4, y - 4, w + 8, h + 8); g.clip(); fn(); g.restore();
  };
  // a plain area: base colour and a slow soft unevenness
  const base = ([x, y, w, h], col, lo, hi, n = 30) => clipped(x, y, w, h, () => {
    g.fillStyle = col; g.fillRect(x - 4, y - 4, w + 8, h + 8);
    for (let i = 0; i < n; i++) soft(x + rr(0, w), y + rr(0, h), rr(8, 26), rnd() < 0.5 ? lo : hi, rr(0.12, 0.26));
  });
  const disc = ([cx, cy, r], col, lo, hi) => base([cx - r, cy - r, r * 2, r * 2], col, lo, hi, 16);

  const ALU = "#6f6d68", ALU_LO = "#66645f", ALU_HI = "#777570";
  const OCH = "#6f6147", OCH_LO = "#65583f", OCH_HI = "#796b50";

  g.fillStyle = ALU; g.fillRect(0, 0, 512, 512);
  base(A.tube, ALU, ALU_LO, ALU_HI, 50);
  base(A.railF, ALU, ALU_LO, ALU_HI, 40);
  base(A.railB, ALU, ALU_LO, ALU_HI, 40);
  base(A.alu, ALU, ALU_LO, ALU_HI);
  base(A.brass, "#756036", "#66522e", "#826d40", 14);
  base(A.motor, OCH, OCH_LO, OCH_HI, 45);
  disc(A.endL, OCH, OCH_LO, OCH_HI);
  disc(A.endR, "#6b5d44", OCH_LO, OCH_HI);
  base(A.capSide, OCH, OCH_LO, OCH_HI);
  disc(A.capFace, OCH, OCH_LO, OCH_HI);
  base(A.brgSide, OCH, OCH_LO, OCH_HI);
  disc(A.brgFace, OCH, OCH_LO, OCH_HI);
  base(A.hose, "#4f5749", "#464d41", "#596152", 24);
  base(A.dim, "#1f1d1a", "#181614", "#2a2620", 10);
  disc(A.dial, "#655840", OCH_LO, OCH_HI);

  // ---- spray tube: pale lime film round the nozzle row, then the holes
  {
    const [x, y, w, h] = A.tube;
    const row = y + h * (0.5 / 6);          // middle of facet 0, where the holes sit
    clipped(x, y, w, h, () => {
      // film: a ragged soft band, heavier round some holes; wraps across the v seam
      const film = (px, py, r, col, a) => { dab(px, py, r, col, a); dab(px, py + h, r, col, a); };
      for (let i = 0; i < HOLES; i++) {
        const hx = x + w * (HOLE_U0 + (HOLE_U1 - HOLE_U0) * i / (HOLES - 1));
        const amt = rr(0.45, 1.25);
        for (let k = 0; k < 140 * amt; k++) {
          const dx = (rnd() + rnd() + rnd() - 1.5) * 17;
          const dy = (rnd() + rnd() + rnd() - 1.5) * 5.5 * amt;
          film(hx + dx, row + dy + 1, rr(0.7, 2.6), rnd() < 0.7 ? "#aeab99" : "#bdb9a6", rr(0.06, 0.14));
        }
        // a short dried run down the front of the tube from a few holes
        if (i % 5 === 2 || i === 9) {
          const len = rr(16, 30);
          for (let k = 0; k < 70; k++) {
            const t = rnd();
            film(hx + rr(-2.5, 2.5) * (1 - t * 0.6) + t * 2, row + t * len, rr(0.8, 2), "#a9a694", 0.16 * (1 - t));
          }
        }
      }
      for (let i = 0; i < HOLES; i++) {
        const hx = x + w * (HOLE_U0 + (HOLE_U1 - HOLE_U0) * i / (HOLES - 1));
        for (const oy of [0, h]) {
          dab(hx, row + oy - 0.8, 4.8, "#b3af9c", 0.35);
          dab(hx, row + oy, 3.4, "#343430", 1);
          dab(hx, row + oy + 0.8, 2.0, "#201f1c", 1);
        }
      }
    });
  }

  // ---- motor box: moulding seams, two screws, a worn rating plate
  {
    const [x, y, w, h] = A.motor;           // u along X, v round from the top toward the front
    const at = (deg) => y + h * deg / 360;
    clipped(x, y, w, h, () => {
      for (const u of [0.2, 0.84]) {
        g.fillStyle = "rgba(45,35,20,0.6)"; g.fillRect(x + w * u, y - 4, 2.4, h + 8);
        g.fillStyle = "rgba(170,155,120,0.35)"; g.fillRect(x + w * u + 2.4, y - 4, 1.6, h + 8);
      }
      // small rating plate on the front facet, drawn in millimetres
      g.save();
      g.translate(x + w * 0.52, at(90)); g.scale(w / 72, h / 239);
      g.fillStyle = "#8d8672"; g.fillRect(-17, -6.8, 34, 13.6);
      g.fillStyle = "#2f2c25"; g.textAlign = "center"; g.textBaseline = "middle";
      g.font = "bold 10px Arial, Helvetica, sans-serif"; g.fillText("4 BAR", 0, 0.5);
      g.restore();
    });
  }
  const screw = (sx, sy) => {
    dab(sx, sy + 1, 6, "#a8966e", 0.45); dab(sx, sy, 5, "#4a3f2f", 1); dab(sx, sy, 3.6, "#6f6d66", 1);
    g.strokeStyle = "rgba(30,28,24,0.9)"; g.lineWidth = 1.4;
    g.beginPath(); g.moveTo(sx - 3, sy - 1.4); g.lineTo(sx + 3, sy + 1.4); g.stroke();
  };
  {
    const [cx, cy, r] = A.endL;
    g.strokeStyle = "rgba(45,35,20,0.55)"; g.lineWidth = 2;
    g.beginPath(); g.arc(cx, cy, r * 0.62, 0, TAU); g.stroke();
    screw(cx, cy - r * 0.76); screw(cx - r * 0.66, cy + r * 0.38); screw(cx + r * 0.66, cy + r * 0.38);
    const [ex, ey, er] = A.endR;
    screw(ex - er * 0.62, ey - er * 0.45); screw(ex + er * 0.62, ey - er * 0.45);
  }

  // ---- end cap: hairline crack from the rim, across the face and along the side
  const crack = (pts, w0) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
      const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
      for (let k = 0; k <= n; k++) {
        const t = k / n, s = (i + t) / (pts.length - 1);
        const px = x0 + (x1 - x0) * t + rr(-0.45, 0.45), py = y0 + (y1 - y0) * t + rr(-0.45, 0.45);
        const rad = Math.max(0.35, w0 * (1 - s));
        dab(px + 1.1, py + 0.6, rad, "#a9966c", 0.45 * (1 - s));
        dab(px, py, rad, "#221b10", 0.95 - s * 0.45);
      }
    }
  };
  {
    const [cx, cy, r] = A.capFace;           // notch sits at 72 degrees (upper front)
    g.strokeStyle = "rgba(45,35,20,0.25)"; g.lineWidth = 2;
    g.beginPath(); g.arc(cx, cy, r * 0.6, 0, TAU); g.stroke();
    screw(cx, cy);
    const a = 72 * Math.PI / 180;            // face seen from +X: front is to the left
    const sx = cx - Math.sin(a) * r, sy = cy - Math.cos(a) * r;
    crack([[sx, sy], [sx + 17, sy + 11], [sx + 24, sy + 24], [sx + 38, sy + 30], [sx + 43, sy + 45]], 2.2);
    const [x, y, w, h] = A.capSide;          // u along X, v round
    const v = y + h * 72 / 360;
    clipped(x, y, w, h, () => {
      crack([[x + w, v], [x + w * 0.68, v + 5], [x + w * 0.45, v + 2], [x + w * 0.18, v + 9], [x, v + 8]], 2.8);
      g.fillStyle = "rgba(45,35,20,0.45)"; g.fillRect(x + 1, y - 4, 2, h + 8);
    });
  }

  // ---- dial on top of the motor box: a pointer and two marks
  {
    const [cx, cy, r] = A.dial;
    g.fillStyle = "#3f382b"; g.fillRect(cx - 3, cy - r + 3, 6, r + 4);
    g.fillStyle = "rgba(180,166,130,0.4)"; g.fillRect(cx + 3, cy - r + 3, 2, r + 4);
    g.strokeStyle = "rgba(45,35,20,0.5)"; g.lineWidth = 2;
    g.beginPath(); g.arc(cx, cy, r - 2, 0, TAU); g.stroke();
  }

  // ---- hose: a little dust toward the cut end
  {
    const [x, y, w, h] = A.hose;             // u along the hose, v round
    clipped(x, y, w, h, () => {
      for (let k = 0; k < 60; k++)
        soft(x + w - Math.pow(rnd(), 1.6) * w * 0.6, y + rr(0, h), rr(4, 9), "#6e6453", 0.14);
    });
  }

  // fine grain over everything, in 2 px grains (fainter on the frame),
  // and the dry soil film on the skid ends and low on the rail sides
  const img = g.getImageData(0, 0, 512, 512), d = img.data;
  const lattice = Array.from({ length: 4096 }, () => rnd());
  const noise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const at = (i, j) => lattice[(i & 63) + (j & 63) * 64];
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = at(xi, yi) + (at(xi + 1, yi) - at(xi, yi)) * sx;
    const b = at(xi, yi + 1) + (at(xi + 1, yi + 1) - at(xi, yi + 1)) * sx;
    return a + (b - a) * sy;
  };
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const soilAt = (x, y) => {
    for (const [ax, ay, aw, ah] of [A.railF, A.railB]) {
      if (y < ay - 4 || y >= ay + ah + 4) continue;
      const u = clamp((x - ax) / aw), v = clamp((y - ay) / ah);
      // how low on the rail: 1 underneath, fading up both sides, little on top
      const low = v < 0.25 ? 0.12 : v < 0.5 ? (v - 0.25) * 4 : v < 0.75 ? 1 : (1 - v) * 4;
      const wob = noise(x / 17, y / 9) * 0.7 + noise(x / 6, y / 5) * 0.3 - 0.5;
      const end = clamp((0.23 + wob * 0.18 - Math.min(u, 1 - u)) / 0.14);
      return clamp(end * (0.35 + 0.6 * low) + clamp(low * 1.4 - 0.75 + wob * 1.2) * 0.45);
    }
    return 0;
  };
  const within = ([ax, ay, aw, ah], x, y) => x >= ax - 4 && x < ax + aw + 4 && y >= ay - 4 && y < ay + ah + 4;
  for (let y = 0; y < 512; y += 2)
    for (let x = 0; x < 512; x += 2) {
      const onFrame = within(A.railF, x, y) || within(A.railB, x, y) || within(A.alu, x, y);
      const k = 1 + (rnd() - 0.5) * (onFrame ? 0.035 : 0.075);
      for (let j = 0; j < 4; j++) {
        const px = x + (j & 1), py = y + (j >> 1), i = (py * 512 + px) * 4;
        const a = soilAt(px, py) * 0.85;
        [92, 79, 64].forEach((soil, ch) => { d[i + ch] = (d[i + ch] * (1 - a) + soil * a) * k; });
      }
    }
  g.putImageData(img, 0, 0);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------------------------------------------------------------- geometry helpers
// A Part gathers triangles. Each patch() call is one smooth surface.
class Part {
  constructor() { this.p = []; this.n = []; this.u = []; }
  patch(tris) {
    const key = (v) => `${v.p.x.toFixed(2)},${v.p.y.toFixed(2)},${v.p.z.toFixed(2)}`;
    const acc = new Map();
    const faces = tris.map((t) => {
      const n = t[1].p.clone().sub(t[0].p).cross(t[2].p.clone().sub(t[0].p));
      for (const v of t) {
        const k = key(v);
        if (!acc.has(k)) acc.set(k, V(0, 0, 0));
        acc.get(k).add(n);
      }
      return t;
    });
    for (const t of faces)
      for (const v of t) {
        const n = acc.get(key(v)).clone().normalize();
        this.p.push(v.p.x, v.p.y, v.p.z);
        this.n.push(n.x, n.y, n.z);
        this.u.push(v.uv[0] / 512, 1 - v.uv[1] / 512);
      }
  }
  mesh(mat, name) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p.map((v) => v / 1000), 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2));
    const m = new THREE.Mesh(g, mat);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}
const vert = (p, uv) => ({ p, uv });

// Strip between successive rings. Rings run from U toward S, advancing along T.
function loft(part, rings) {
  const tris = [];
  for (let i = 0; i < rings.length - 1; i++) {
    const r0 = rings[i], r1 = rings[i + 1];
    for (let j = 0; j < r0.length - 1; j++) {
      const a = r0[j], b = r1[j], c = r1[j + 1], d = r0[j + 1];
      tris.push([a, c, b], [a, d, c]);
    }
  }
  part.patch(tris);
}
// Flat polygon, turned to face along `out`.
function flat(part, verts, out) {
  const tris = [];
  for (let i = 1; i < verts.length - 1; i++) {
    let t = [verts[0], verts[i], verts[i + 1]];
    const n = t[1].p.clone().sub(t[0].p).cross(t[2].p.clone().sub(t[0].p));
    if (n.dot(out) < 0) t = [t[0], t[2], t[1]];
    tris.push(t);
  }
  part.patch(tris);
}
// ring round the X axis, angle 0 = up, 90 deg = front
function ringX(x, r, cy, sides, uvAt, phase = 0, cz = 0) {
  const out = [];
  for (let j = 0; j <= sides; j++) {
    const a = phase + (j % sides) / sides * TAU;
    out.push(vert(V(x, cy + Math.cos(a) * r, cz + Math.sin(a) * r), uvAt(j / sides)));
  }
  return out;
}
const sideUV = ([x, y, w, h], u) => (v) => [x + u * w, y + v * h];
// face perpendicular to X, mapped into a circle of the texture
function faceX(part, ring, cy, rMax, [tx, ty, tr], dir) {
  const vs = ring.slice(0, -1).map((v) =>
    vert(v.p, [tx - dir * -v.p.z / rMax * tr * -1, ty - (v.p.y - cy) / rMax * tr]));
  flat(part, vs, V(dir, 0, 0));
}

// ---------------------------------------------------------------- the sprinkler
export default function make() {
  const map = paint();
  const metal = new THREE.MeshStandardMaterial({ map, roughness: 0.62, metalness: 0.35 });
  const coat = new THREE.MeshStandardMaterial({ map, roughness: 0.76, metalness: 0.04 });
  const rubber = new THREE.MeshStandardMaterial({ map, roughness: 0.84, metalness: 0 });

  const AXIS = 62;                       // height of the tube's pivot

  // ---- frame: two skid rails, two cross braces, two uprights
  const frame = new Part();
  const rail = (pts, area) => {
    const section = [[-6, 5.5], [6, 5.5], [9, -5.5], [-9, -5.5]];   // [side, up]
    const len = [0];
    for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + pts[i].distanceTo(pts[i - 1]));
    const L = len[len.length - 1];
    const rings = pts.map((p, i) => {
      const T = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize();
      const U = V(0, 1, 0).addScaledVector(T, -T.y).normalize();
      const S = T.clone().cross(U);
      const k = i === 0 || i === pts.length - 1 ? 0.66 : 1;
      return section.map(([s, u]) => p.clone().addScaledVector(S, s * k).addScaledVector(U, u));
    });
    const [ax, ay, aw, ah] = area;
    for (let j = 0; j < 4; j++) {
      loft(frame, rings.map((r, i) => {
        const u = ax + len[i] / L * aw;
        return [vert(r[j], [u, ay + ah * j / 4]), vert(r[(j + 1) % 4], [u, ay + ah * (j + 1) / 4])];
      }));
    }
    for (const [i, dir] of [[0, -1], [pts.length - 1, 1]]) {
      const out = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]).multiplyScalar(dir);
      const u = dir < 0 ? ax + 6 : ax + aw - 6;
      flat(frame, rings[i].map((p, j) => vert(p, [u + [0, 5, 5, 0][j], ay + [34, 34, 42, 42][j]])), out);
    }
  };
  const Y = 5.5, Z = 103;
  // a skid end: an even upward curve, listed from the straight part outward
  const skid = (x0, dir, z) => [0, 22, 44, 66].map((deg) => {
    const a = deg * Math.PI / 180;
    return V(x0 + dir * 34 * Math.sin(a), Y + 34 * (1 - Math.cos(a)), z);
  });
  // front rail: its right end is bent up and a little out
  rail([...skid(-176, -1, Z).reverse(), V(176, Y, Z), V(192, 12, Z + 2), V(203, 27, Z + 5), V(210, 44, Z + 7), V(219, 59, Z + 8)], A.railF);
  // back rail: sound
  rail([...skid(-176, -1, -Z).reverse(), ...skid(180, 1, -Z)], A.railB);

  const aluUV = (u, v) => [A.alu[0] + u * A.alu[2], A.alu[1] + v * A.alu[3]];
  // a tapered block without its hidden faces
  const block = (x, y0, y1, w0, w1, d0, d1, faces) => {
    const q = (sx, y, sz) => V(x + sx * (y === y0 ? w0 : w1) / 2, y, sz * (y === y0 ? d0 : d1) / 2);
    const F = {
      px: [[q(1, y0, 1), q(1, y0, -1), q(1, y1, -1), q(1, y1, 1)], V(1, 0, 0)],
      nx: [[q(-1, y0, -1), q(-1, y0, 1), q(-1, y1, 1), q(-1, y1, -1)], V(-1, 0, 0)],
      pz: [[q(-1, y0, 1), q(1, y0, 1), q(1, y1, 1), q(-1, y1, 1)], V(0, 0, 1)],
      nz: [[q(1, y0, -1), q(-1, y0, -1), q(-1, y1, -1), q(1, y1, -1)], V(0, 0, -1)],
      py: [[q(-1, y1, 1), q(1, y1, 1), q(1, y1, -1), q(-1, y1, -1)], V(0, 1, 0)],
      ny: [[q(-1, y0, -1), q(1, y0, -1), q(1, y0, 1), q(-1, y0, 1)], V(0, -1, 0)],
    };
    for (const f of faces) {
      const [c, n] = F[f];
      const top = f === "py" || f === "ny";
      const uv = top ? [[0, 0.3], [0.3, 0.3], [0.3, 0.05], [0, 0.05]] : [[0.35, 1], [0.9, 1], [0.9, 0.4], [0.35, 0.4]];
      flat(frame, c.map((p, i) => vert(p, aluUV(...uv[i]))), n);
    }
  };
  for (const x of [-140, 163]) block(x, 4, 11, 30, 30, Z * 2, Z * 2, ["px", "nx", "py", "ny"]);
  block(-141, 11, 30, 50, 46, 60, 40, ["px", "nx", "pz", "nz"]);
  block(163, 11, 45, 24, 18, 44, 22, ["px", "nx", "pz", "nz"]);

  // ---- motor box: a round drum on the tube axis
  const box = new Part();
  {
    const prof = [[-180, 31], [-173, 38], [-108, 38]];
    const rings = prof.map(([x, r]) => ringX(x, r, AXIS, 14, sideUV(A.motor, (x + 180) / 72)));
    loft(box, rings);
    faceX(box, rings[0], AXIS, 31, A.endL, -1);
    faceX(box, rings[2], AXIS, 38, A.endR, 1);
  }
  // range dial on top
  const dial = new Part();
  {
    const n = 8, r = 17, x = -144, y0 = 98, y1 = 108;
    const ring = (y, rad) => Array.from({ length: n + 1 }, (_, j) => {
      const a = -(j % n) / n * TAU;
      return vert(V(x + Math.cos(a) * rad, y, Math.sin(a) * rad),
        [A.dial[0] - 18 + (j / n) * 36, A.dial[1] + (y === y0 ? 14 : 8)]);
    });
    const lo = ring(y0, r), hi = ring(y1, r - 2);
    // wound so the wall faces out
    const tris = [];
    for (let j = 0; j < n; j++) tris.push([lo[j], lo[j + 1], hi[j + 1]], [lo[j], hi[j + 1], hi[j]]);
    const probe = tris[0];
    const nrm = probe[1].p.clone().sub(probe[0].p).cross(probe[2].p.clone().sub(probe[0].p));
    dial.patch(nrm.dot(probe[0].p.clone().sub(V(x, y0, 0))) < 0 ? tris.map(([a, b, c]) => [a, c, b]) : tris);
    // top: pointer faces the front-right
    const turn = 0.6;
    flat(dial, hi.slice(0, n).map((v) => {
      const dx = v.p.x - x, dz = v.p.z;
      const u = dx * Math.cos(turn) - dz * Math.sin(turn), w = dx * Math.sin(turn) + dz * Math.cos(turn);
      return vert(v.p, [A.dial[0] + u / r * A.dial[2], A.dial[1] - w / r * A.dial[2]]);
    }), V(0, 1, 0));
  }

  // ---- brass hose fitting: a hex nut on the drum, the hose pushed onto it
  const brass = new Part();
  {
    const uvAt = (u) => (v) => [A.brass[0] + v * A.brass[2], A.brass[1] + u * A.brass[3]];
    const hex = [-189, -180].map((x, i) => ringX(x, 17, AXIS, 6, uvAt(i)));
    for (let j = 0; j < 6; j++) loft(brass, hex.map((r) => [r[j], r[j + 1]]));
    flat(brass, hex[0].slice(0, 6), V(-1, 0, 0));
  }

  // ---- hose end: out of the fitting, over and straight down; cut end with one split
  const hose = new Part();
  {
    const R0 = 13;
    const path = [V(-187, AXIS, 0), V(-199, AXIS, 1), V(-216, AXIS - 9, 4),
      V(-225, AXIS - 31, 9), V(-228, R0, 24), V(-234, R0 - 0.5, 38)];
    const n = 8, R = 12, r = 9, last = path.length - 1, slit = 0;    // the split is on top
    const [hx, hy, hw, hh] = A.hose, [dx, dy, dw, dh] = A.dim;
    const point = (i, a, rad) => {
      const T = path[Math.min(i + 1, last)].clone().sub(path[Math.max(i - 1, 0)]).normalize();
      const U = V(T.y, -T.x, 0).normalize(), S = T.clone().cross(U).normalize();
      return path[i].clone().addScaledVector(U, Math.cos(a) * rad).addScaledVector(S, Math.sin(a) * rad);
    };
    const ang = (j) => (j % n) / n * TAU;
    const ov = (i, j, p = point(i, ang(j), R)) => vert(p, [hx + i / last * hw, hy + j / n * hh]);
    const iv = (i, j, p = point(i, ang(j), r)) => vert(p, [dx + (i - last + 1) * dw, dy + j / n * dh]);
    loft(hose, path.slice(0, last).map((_, i) => Array.from({ length: n + 1 }, (_, j) => ov(i, j))));
    // the two lips of the split spring apart: side +1 is just after it, -1 just before
    const lip = (side, rad) => point(last, ang(slit) + side * 0.34, rad * 1.12);
    const end = (j, rad, side) => (j % n === slit ? lip(side, rad) : point(last, ang(j), rad));
    const outTris = [], inTris = [], rim = [];
    for (let j = 0; j < n; j++) {
      const o0 = end(j, R, 1), o1 = end(j + 1, R, -1), i0 = end(j, r, 1), i1 = end(j + 1, r, -1);
      const a = ov(last - 1, j), d = ov(last - 1, j + 1), b = ov(last, j, o0), c = ov(last, j + 1, o1);
      outTris.push([a, c, b], [a, d, c]);
      const ia = iv(last - 1, j), id = iv(last - 1, j + 1), ib = iv(last, j, i0), ic = iv(last, j + 1, i1);
      inTris.push([ia, ib, ic], [ia, ic, id]);
      // the cut face, showing the wall
      const pale = (p, q) => vert(p, [hx + hw * 0.4 + q * 6, hy + j / n * hh]);
      rim.push([pale(o0, 0), pale(o1, 0), pale(i1, 1)], [pale(o0, 0), pale(i1, 1), pale(i0, 1)]);
    }
    hose.patch(outTris);
    hose.patch(inTris);
    hose.patch(rim);
    // wall showing down both sides of the split
    const root = point(last - 1, ang(slit), R), rootIn = point(last - 1, ang(slit), r);
    const gap = lip(1, R).sub(lip(-1, R)).normalize();
    for (const side of [1, -1])
      flat(hose, [iv(last, 0, lip(side, R)), iv(last, 1, lip(side, r)), iv(last - 1, 1, rootIn), iv(last - 1, 0, root)],
        gap.clone().multiplyScalar(-side));
    // dim floor up inside
    const back = path[last - 1].clone().sub(path[last]);
    flat(hose, Array.from({ length: n }, (_, j) => iv(last - 1, j)), back.negate());
  }

  // ---- spray tube: bowed up between motor box and bearing
  const tube = new Part();
  {
    // one parabola, highest midway, its ends run on into the box and the bearing
    const mid = 21, half = 129, rise = 56, pieces = 12;
    const pts = Array.from({ length: pieces + 1 }, (_, i) => {
      const k = (i / pieces * 2 - 1) * 1.05;
      return V(mid + k * half, AXIS + rise * (1 - k * k), 0);
    });
    const len = [0];
    for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + pts[i].distanceTo(pts[i - 1]));
    const L = len[len.length - 1], n = 6, R = 10;
    const [tx, ty, tw, th] = A.tube;
    const roll = 14 * Math.PI / 180;          // holes on top, tipped a little to the front
    loft(tube, pts.map((p, i) => {
      const T = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize();
      const U = V(-T.y, T.x, 0), S = T.clone().cross(U);
      return Array.from({ length: n + 1 }, (_, j) => {
        // facet 0 is centred on the hole row
        const a = roll + (j - 0.5) / n * TAU;
        return vert(p.clone().addScaledVector(U, Math.cos(a) * R).addScaledVector(S, Math.sin(a) * R),
          [tx + len[i] / L * tw, ty + j / n * th]);
      });
    }));
  }

  // ---- end bearing housing
  {
    const rings = [150, 177].map((x, i) => ringX(x, 21, AXIS, 10, sideUV(A.brgSide, i)));
    loft(box, rings);
    faceX(box, rings[0], AXIS, 21, A.brgFace, -1);
  }

  // ---- end cap: its own part, cracked, a small wedge broken out of the rim
  const cap = new Part();
  {
    const n = 10, [sx, sy, sw, sh] = A.capSide;
    // notch at 72 degrees, the third corner of the decagon
    const rings = [[175, 25], [185, 25], [190, 20]].map(([x, r]) =>
      ringX(x, r, AXIS, n, (v) => [sx + (x - 175) / 15 * sw, sy + v * sh]));
    const k = 2;
    const tipP = rings[2][k].p.clone(), midP = rings[1][k].p.clone();
    const prevP = rings[2][k - 1].p, nextP = rings[2][k + 1].p;
    const nA = tipP.clone().lerp(prevP, 0.22), nB = tipP.clone().lerp(nextP, 0.22);
    const deep = midP.clone().lerp(rings[0][k].p, 0.25);
    deep.y = AXIS + (deep.y - AXIS) * 0.84; deep.z *= 0.84;
    const mA = midP.clone().lerp(rings[1][k - 1].p, 0.14), mB = midP.clone().lerp(rings[1][k + 1].p, 0.14);
    const at = (p, u, v) => vert(p, [sx + u * sw, sy + v * sh]);
    const tris = [];
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < n; j++) {
        const touches = j === k || j === k - 1;
        let a = rings[i][j], b = rings[i + 1][j], c = rings[i + 1][j + 1], d = rings[i][j + 1];
        if (touches) {
          if (i === 1) { // chamfer corners split round the notch
            if (j === k - 1) { c = at(nA, 1, k / n - 0.22 / n); d = at(mA, 10 / 15, k / n - 0.14 / n); }
            else { b = at(nB, 1, k / n + 0.22 / n); a = at(mB, 10 / 15, k / n + 0.14 / n); }
          } else {
            if (j === k - 1) c = at(mA, 10 / 15, k / n - 0.14 / n);
            else b = at(mB, 10 / 15, k / n + 0.14 / n);
          }
        }
        tris.push([a, c, b], [a, d, c]);
      }
    cap.patch(tris);
    faceX(cap, rings[0], AXIS, 25, A.brgFace, -1);
    // the notch: two broken walls, showing their thickness, and the dim inside
    const D = vert(deep, [sx + 4, sy + sh * k / n]);
    const inner = tipP.clone(); inner.y = AXIS + (inner.y - AXIS) * 0.55; inner.z *= 0.55;
    const paleU = (p) => vert(p, [A.capFace[0] + 8, A.capFace[1] - 30]);
    const out = V(0.5, Math.cos(k / n * TAU), Math.sin(k / n * TAU));
    const dimAt = (p, u, v) => vert(p, [A.dim[0] + u * A.dim[2], A.dim[1] + v * A.dim[3]]);
    const across = nB.clone().sub(nA).normalize();
    const back = rings[0][k].p;
    flat(cap, [paleU(nA), paleU(mA), paleU(deep)], across);
    flat(cap, [paleU(mB), paleU(nB), paleU(deep)], across.clone().negate());
    flat(cap, [dimAt(mA, 0, 0), dimAt(back, 0.5, 1), dimAt(deep, 1, 0.5)], out);
    flat(cap, [dimAt(back, 0, 0), dimAt(mB, 0.5, 1), dimAt(deep, 1, 0.5)], out);
    flat(cap, [dimAt(nA, 0, 0), dimAt(deep, 0.5, 1), dimAt(inner, 1, 0.5)], out);
    flat(cap, [dimAt(deep, 0, 0), dimAt(nB, 0.5, 1), dimAt(inner, 1, 0.5)], out);
    // end face, with the notch cut in
    const face = [];
    for (let j = 0; j < n; j++) {
      if (j === k) face.push(nA, inner, nB);
      else face.push(rings[2][j].p);
    }
    const [fx, fy, fr] = A.capFace;
    const fv = face.map((p) => vert(p, [fx - p.z / 20 * fr, fy - (p.y - AXIS) / 20 * fr]));
    const contour = face.map((p) => new THREE.Vector2(p.z, p.y));
    for (const t of THREE.ShapeUtils.triangulateShape(contour, []))
      flat(cap, t.map((i) => fv[i]), V(1, 0, 0));
  }

  // ---- assemble
  const body = new THREE.Group();
  body.add(
    frame.mesh(metal, "frame"),
    box.mesh(coat, "motor_box"),
    dial.mesh(coat, "range_dial"),
    tube.mesh(metal, "spray_tube"),
    cap.mesh(coat, "end_cap"),
    brass.mesh(metal, "hose_fitting"),
    hose.mesh(rubber, "hose_stub"),
  );
  body.rotation.y = -15 * Math.PI / 180;
  body.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(body, true);
  const c = bb.getCenter(new THREE.Vector3());
  body.position.set(-c.x, -bb.min.y, -c.z);

  const group = new THREE.Group();
  group.name = "sprinkler";
  group.add(body);
  return group;
}
