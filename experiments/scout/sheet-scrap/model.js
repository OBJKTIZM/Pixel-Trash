import * as THREE from "three";

// Flat pattern in mm: u along x, v along z (+v is the front). The texture is laid out on it.
const U0 = -270, UW = 540, V0 = -194, VH = 372;
const LIP = 20;
const TIP = 33 * Math.PI / 180;   // how far the smaller part is bent up

// The long shallow bow runs front to back, so the back edge and its lip stay straight.
const ROWS = [-170, -85, 0, 85, 170], BOW = [0, 17, 24, 22, 13];
const bow = v => {
  let i = 0;
  while (i < 3 && v > ROWS[i + 1]) i++;
  return BOW[i] + (BOW[i + 1] - BOW[i]) * (v - ROWS[i]) / (ROWS[i + 1] - ROWS[i]);
};

// The crease runs from the back edge to the front right corner.
const CU = 96, CL = Math.hypot(260 - CU, 340), E = [340 / CL, -(260 - CU) / CL];
const creaseU = v => CU + (260 - CU) * (v + 170) / 340;
const past = (u, v) => Math.max(0, (u - CU) * E[0] + (v + 170) * E[1]);   // mm beyond the crease
const bend = (u, v) => {
  const d = past(u, v), pull = d * (1 - Math.cos(TIP));
  return [u - E[0] * pull, bow(v) + d * Math.sin(TIP), v - E[1] * pull];
};

// name: u, v = flat pattern; p = [x, height, z] of the bent shape
const P = {};
const pt = (n, u, v, p = bend(u, v)) => { P[n] = { u, v, p }; };

ROWS.forEach((v, i) => {
  pt("L" + i, -260, v === 170 ? 166 : v);   // left sheared edge
  pt("C" + i, creaseU(v), v);               // crease
  pt("R" + i, 260, v);                      // right sheared edge
});

// the torn front edge: long runs and a few short nicks
pt("n1", -216, 171); pt("n2", -198, 157); pt("n3", -181, 170);
pt("n4", 100, 171); pt("n5", 138, 157); pt("n6", 159, 155); pt("n7", 172, 171);

// one tear, running in from the front. Each lip folds about its own line from the tip: one up, one down.
pt("T", -12, 0);
pt("HL", -152, 172); pt("HL85", -82, 85);
pt("HR", 66, 167);   pt("HR85", 27, 85);
// swing a point of a lip about its fold line; a positive angle lifts it
const lip = (n, u, v, hinge, angle) => {
  const tip = new THREE.Vector3(...P.T.p), axis = new THREE.Vector3(...P[hinge].p).sub(tip).normalize();
  const p = new THREE.Vector3(...bend(u, v)).sub(tip);
  if (axis.clone().cross(p).y < 0) axis.negate();
  pt(n, u, v, p.applyAxisAngle(axis, angle * Math.PI / 180).add(tip).toArray());
};
lip("kL", -33, 84, "HL", 52);  lip("oL", -31, 171, "HL", 52);
lip("kR", -28, 85, "HR", -9);  lip("oR", -29, 170, "HR", -9);

// the folded lip: at right angles to the sheet on both sides, mitred where the crease crosses it
{
  const at = (u, v) => new THREE.Vector3(...bend(u, v));
  const normal = u => at(u, -169).sub(at(u, -170)).cross(at(u + 1, -170).sub(at(u, -170))).normalize();
  const n1 = normal(0), n2 = normal(200);
  const mitre = n1.clone().add(n2).multiplyScalar(1 / (1 + n1.dot(n2)));
  const top = (name, u, n) => pt(name, u, -170 - LIP, at(u, -170).addScaledVector(n, LIP).toArray());
  top("l0", -260, n1); top("lc", CU, mitre); top("l1", 260, n2);
}

const PANELS = [
  ["A", "L0 C0 C1 L1"], ["A", "L1 C1 C2 T L2"],
  ["A", "L2 T HL85 L3"], ["A", "L3 HL85 HL n3 n2 n1 L4"],
  ["F", "T kL HL85"], ["F", "HL85 kL oL HL"],
  ["G", "T HR85 kR"], ["G", "kR HR85 HR oR"],
  ["A", "T C2 C3 HR85"], ["A", "HR85 C3 C4 n7 n6 n5 n4 HR"],
  ["B", "C0 R0 R1 C1"], ["B", "C1 R1 R2 C2"], ["B", "C2 R2 R3 C3"], ["B", "C3 R3 R4"],
  ["LA", "l0 lc C0 L0"], ["LB", "lc l1 R0 C0"],
];

/* ---------- geometry ---------- */
function buildGeometry() {
  const tris = [];
  for (const [g, s] of PANELS) {
    const ids = s.split(" ");
    const contour = ids.map(n => new THREE.Vector2(P[n].u, P[n].v));
    for (const t of THREE.ShapeUtils.triangulateShape(contour, [])) {
      let [a, b, c] = t.map(i => ids[i]);
      // face up in the flat pattern = painted side
      const A = P[a], B = P[b], C = P[c];
      if ((B.v - A.v) * (C.u - A.u) - (B.u - A.u) * (C.v - A.v) < 0) [b, c] = [c, b];
      tris.push([g, a, b, c]);
    }
  }
  const V = n => new THREE.Vector3(...P[n].p).multiplyScalar(0.001);
  const normals = new Map();
  for (const [g, a, b, c] of tris) {
    const fn = new THREE.Triangle(V(a), V(b), V(c)).getNormal(new THREE.Vector3());
    const ids = [a, b, c];
    ids.forEach((n, i) => {
      const e1 = V(ids[(i + 1) % 3]).sub(V(n)), e2 = V(ids[(i + 2) % 3]).sub(V(n));
      const k = g + n;
      if (!normals.has(k)) normals.set(k, new THREE.Vector3());
      normals.get(k).addScaledVector(fn, e1.angleTo(e2));
    });
  }
  const pos = [], nor = [], uv = [];
  const push = (g, n, back) => {
    const q = P[n];
    pos.push(...V(n).toArray());
    const nn = normals.get(g + n).clone().normalize();
    if (back) nn.negate();
    nor.push(...nn.toArray());
    const y = (q.v - V0) / VH * 512 + (back ? 512 : 0);
    uv.push((q.u - U0) / UW, 1 - y / 1024);
  };
  for (const [g, a, b, c] of tris) {
    [a, b, c].forEach(n => push(g, n, false));
    [a, c, b].forEach(n => push(g, n, true));
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
  return geo;
}

/* ---------- texture ---------- */
const hash = (x, y, s) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const noise = (x, y, s) => {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
};
// fractal noise, about -1..1
const fbm = (x, y, s, oct = 4) => {
  let t = 0, amp = 1, sum = 0;
  for (let i = 0; i < oct; i++) {
    t += (noise(x, y, s + i * 17) - 0.5) * amp; sum += amp * 0.5;
    x *= 2.03; y *= 2.03; amp *= 0.55;
  }
  return t / sum;
};
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => { for (let i = 0; i < 3; i++) c[i] += (d[i] - c[i]) * t; };

const line = s => s.split(" ").map(n => [P[n].u, P[n].v]);
const distTo = (u, v, pts) => {
  let best = 1e9;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], bx = pts[i + 1][0] - ax, by = pts[i + 1][1] - ay;
    const t = Math.min(1, Math.max(0, ((u - ax) * bx + (v - ay) * by) / (bx * bx + by * by)));
    best = Math.min(best, Math.hypot(u - ax - bx * t, v - ay - by * t));
  }
  return best;
};

function drawTexture() {
  const torn = [
    line("L4 n1 n2 n3 HL oL kL T kR oR HR n4 n5 n6 n7 R4"),
  ];
  const cut = [line("l0 L0 L1 L2 L3 L4"), line("l1 R0 R1 R2 R3 R4")];
  const lipTop = line("l0 lc l1");
  const crease = line("lc C0 R4");
  // a few places where age has really gathered: [u, v, radius]
  const blooms = [[-240, 154, 58], [252, 160, 44], [-12, 2, 30], [98, -172, 30]];
  // screw holes: [u, v, run length, lean]
  const holes = [[-214, -130, 135, 0.12], [222, -122, 112, -0.05]];

  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1024;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(1024, 1024);
  const D = img.data;

  for (let py = 0; py < 512; py++) {
    const v = V0 + (py + 0.5) / 512 * VH;
    for (let px = 0; px < 1024; px++) {
      const u = U0 + (px + 0.5) / 1024 * UW;
      const dT = Math.min(...torn.map(l => distTo(u, v, l)));
      const dC = Math.min(...cut.map(l => distTo(u, v, l)));
      const dL = distTo(u, v, lipTop);
      const dK = distTo(u, v, crease);

      // warped position so nothing follows a ruled line
      const wu = u + fbm(u / 14, v / 14, 3) * 6, wv = v + fbm(u / 14, v / 14, 4) * 6;
      const rag = fbm(wu / 17, wv / 17, 5) * 13 + fbm(wu / 4.5, wv / 4.5, 6) * 4;
      const slow = noise(u / 55, v / 55, 8);

      // how far inside the rust each texel is (mm, positive = rusted)
      let r = Math.max(
        -2.5 + 25 * smooth(0.44, 0.82, slow) - dT,
        -1 + 10 * smooth(0.45, 0.85, noise(u / 40, v / 40, 9)) - dC,
        -3 + 8 * smooth(0.5, 0.8, noise(u / 33, v / 33, 10)) - dL
      );
      for (const [bu, bv, br] of blooms) r = Math.max(r, br - Math.hypot(u - bu + fbm(u / 21, v / 21, 33) * 13, v - bv + fbm(u / 21, v / 21, 34) * 13) * 1.05 - Math.max(0, Math.min(dT, dC, dL) - 6) * 0.45);
      // the crease: paint broke, in uneven stretches
      const broke = smooth(0.25, 0.7, noise(v / 46, u / 90, 11));
      r = Math.max(r, -1 + 16 * broke - dK);
      let hole = 1e9;
      for (const [hu, hv] of holes) {
        const d = Math.hypot(u - hu, v - hv);
        hole = Math.min(hole, d);
        r = Math.max(r, 15 - d);
      }
      r += rag;

      // rust runs from the holes
      let run = 0;
      for (const [hu, hv, len, lean] of holes) {
        const t = (v - hv) / len;
        if (t < 0 || t > 1.15) continue;
        const cu = hu + lean * (v - hv) + fbm(v / 23, hu, 12) * 7;
        const w = (10.5 - 7 * t) * (0.75 + 0.6 * noise(v / 13, hu, 13));
        const across = Math.abs(u + fbm(u / 5, v / 9, 14) * 3 - cu) / w;
        const streak = 0.65 + 0.7 * noise(u / 2.6, v / 34, 15);
        run = Math.max(run, (1 - smooth(0.25, 1.35, across)) * (1 - smooth(0.35, 1.1, t + fbm(u / 6, v / 6, 16) * 0.25)) * streak);
      }

      // grain on 2 px blocks, and a slow soft unevenness
      const grain = (hash(px >> 1, py >> 1, 21) - 0.5) * 8 + (hash(px, py, 22) - 0.5) * 4;
      const soft = fbm(u / 95, v / 95, 23, 3);
      const soft2 = fbm(u / 48, v / 70, 24, 3);
      const mottle = fbm(wu / 9, wv / 9, 25);
      const fine = noise(wu / 2.8, wv / 2.8, 26);

      for (let side = 0; side < 2; side++) {
        let c;
        if (side === 0) {
          c = [79, 90, 73];
          const middle = (1 - smooth(0.25, 1.15, Math.hypot((u + 50) / 210, (v + 10) / 145) + soft2 * 0.45));
          mix(c, [108, 113, 99], middle * 0.75);          // chalked by the sun
          mix(c, [94, 101, 85], smooth(0, 0.7, soft) * 0.6);
          mix(c, [66, 76, 62], smooth(0, 0.7, -soft) * 0.7);
        } else {
          c = [137, 130, 118];
          mix(c, [152, 149, 140], smooth(0, 0.6, soft));
          mix(c, [112, 100, 86], smooth(-0.05, 0.65, -soft) * 0.8);
          mix(c, [116, 104, 90], smooth(0, 0.7, soft2) * 0.35);
        }
        const rust = side ? r - 6 : r;   // the back has less, so bare steel shows
        // faint brown stain ahead of the rust
        mix(c, [124, 98, 66], smooth(-15, 1, rust + mottle * 7) * (side ? 0.35 : 0.55));
        mix(c, [104, 66, 42], run * (side ? 0.45 : 0.88));
        // rust body: dull brown, dark umber heart, small duller orange patches
        const a = smooth(-1.6, 2.2, rust);
        if (a > 0) {
          const k = [101, 72, 53];
          mix(k, [63, 46, 37], smooth(-0.15, 0.4, mottle) * smooth(1, 9, rust));
          mix(k, [83, 64, 52], smooth(0.05, 0.5, -mottle));
          mix(k, [130, 86, 55], smooth(0.64, 0.88, fine) * smooth(0.0, 0.35, fbm(u / 22, v / 22, 27)));
          mix(k, [48, 36, 30], smooth(0.68, 0.9, 1 - fine) * 0.6);
          mix(c, k, a);
          // paint lifting at the rim of the rust: a soft pale edge
          if (side === 0) mix(c, [126, 130, 110], (1 - Math.min(1, Math.abs(rust + 2.6) / 1.8)) * 0.45 * smooth(0.45, 0.7, noise(u / 11, v / 11, 28)));
        }
        // worn grey metal on torn edges and along the ridge
        const edge = Math.min(dT + 0.3, dC + 0.6, dL + 0.4);
        mix(c, [112, 104, 92], (1 - smooth(1.0, 3.6, edge + rag * 0.12)) * smooth(0.48, 0.75, noise(u / 13, v / 13, 29)) * 0.65);
        if (side === 0) {
          const across = (u - CU) * E[0] + (v + 170) * E[1] + fbm(u / 9, v / 40, 36) * 1.5;
          mix(c, [48, 54, 43], (1 - smooth(1, 11, Math.abs(across + 5))) * 0.38);
          mix(c, [128, 133, 112], (1 - smooth(0.5, 7, Math.abs(across - 4))) * 0.32);
          const open = smooth(0.42, 0.68, noise(v / 27, u / 61, 30));
          const width = 0.6 + 5 * open * noise(v / 10, u / 23, 35);
          mix(c, [106, 98, 86], (1 - smooth(width * 0.4, width + 1.5, dK + rag * 0.25)) * open * 0.9);
        }
        // the lip's bend: a soft light edge with a shade just in front of it
        if (side === 0) {
          const fold = v + 170 + fbm(u / 40, v / 9, 31) * 1.2;
          mix(c, [128, 134, 114], (1 - smooth(0.5, 3.5, Math.abs(fold + 1.5))) * (0.2 + 0.3 * noise(u / 38, 0.5, 32)));
          mix(c, [46, 52, 42], (1 - smooth(0.5, 6, Math.abs(fold - 4.5))) * 0.4);
        }
        // screw holes: dished rim, then the hole
        if (hole < 13) {
          let dv = 0;
          for (const [hu, hv] of holes) if (Math.hypot(u - hu, v - hv) < 13) dv = (v - hv) / Math.max(1, Math.hypot(u - hu, v - hv));
          const rim = smooth(5.5, 7, hole) * (1 - smooth(9, 12, hole));
          mix(c, dv > 0 ? [138, 126, 108] : [38, 30, 24], rim * Math.abs(dv) * 0.75);
          mix(c, [20, 16, 13], 1 - smooth(5.6, 6.8, hole));
        }
        const o = ((py + side * 512) * 1024 + px) * 4;
        D[o] = c[0] + grain; D[o + 1] = c[1] + grain; D[o + 2] = c[2] + grain; D[o + 3] = 255;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export default function make() {
  const mat = new THREE.MeshStandardMaterial({ map: drawTexture(), roughness: 0.66, metalness: 0.22 });
  const sheet = new THREE.Mesh(buildGeometry(), mat);
  sheet.name = "sheet";
  const group = new THREE.Group();
  group.name = "sheet scrap";
  group.add(sheet);
  return group;
}
