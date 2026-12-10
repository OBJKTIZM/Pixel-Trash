import * as THREE from "three";

// Dental floss dispenser: chamfered-box tub, hinged lid left ajar, spool of floss inside.
// Real size ~ 70 x 45 x 38 mm (lid closed height 34 mm). Front = +Z.

const A = 0.035, B = 0.0225, C = 0.0105; // half width, half depth, chamfer
const outline = (s = 1, ox = 0, oz = 0) => {
  const a = A * s, b = B * s, c = C * s;
  return [
    [a, -(b - c)], [a, b - c], [a - c, b], [-(a - c), b],
    [-a, b - c], [-a, -(b - c)], [-(a - c), -b], [a - c, -b],
  ].map(([x, z]) => [x + ox, z + oz]);
};

// atlas helpers (128 x 128 canvas; v flipped)
const U = (px) => px / 128;
const V = (py) => 1 - py / 128;

function builder() {
  const pos = [], uv = [];
  return {
    // inside = point that the face normal must point away from (or null)
    tri(p, q, r, uq, ur, up, inside, flip) {
      const a = new THREE.Vector3(...p), b = new THREE.Vector3(...q), c = new THREE.Vector3(...r);
      const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
      const mid = a.clone().add(b).add(c).divideScalar(3);
      let bad = false;
      if (inside) bad = n.dot(mid.sub(new THREE.Vector3(...inside))) < 0;
      if (flip) bad = !bad;
      const order = bad ? [0, 2, 1] : [0, 1, 2];
      const P = [p, q, r], T = [up, uq, ur];
      for (const i of order) { pos.push(...P[i]); uv.push(...T[i]); }
    },
    build() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.computeVertexNormals();
      return g;
    },
  };
}

// patch: [x0,y0,x1,y1] in canvas pixels
function sides(b, poly, y0, y1, patch, vA, vB, center, frontPatch) {
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const p = poly[i], q = poly[(i + 1) % n];
    const isFront = q[1] > 0.9 * Math.max(...poly.map((s) => s[1])) && p[1] > 0.9 * Math.max(...poly.map((s) => s[1]));
    const pt = isFront && frontPatch ? frontPatch : patch;
    const ua = U(pt[0] + 1), ub = U(pt[2] - 1);
    const va = V(pt[3] - (pt[3] - pt[1]) * vA), vb = V(pt[3] - (pt[3] - pt[1]) * vB);
    const P0 = [p[0], y0, p[1]], P1 = [q[0], y0, q[1]], P2 = [q[0], y1, q[1]], P3 = [p[0], y1, p[1]];
    b.tri(P0, P1, P2, [ub, va], [ub, vb], [ua, va], center);
    b.tri(P0, P2, P3, [ub, vb], [ua, vb], [ua, va], center);
  }
}

// planar-mapped flat polygon at height y, fanned from vertex 0 (n-2 triangles)
function cap(b, poly, y, region, ref, inside, ox = 0, oz = 0) {
  const [rx0, ry0, rx1, ry1] = region;
  const map = (x, z) => [U(rx0 + ((x - ref.cx) / ref.w + 0.5) * (rx1 - rx0)), V(ry0 + (0.5 + (z - ref.cz) / ref.d) * (ry1 - ry0))];
  const P = (p) => [p[0], y, p[1]];
  for (let i = 1; i < poly.length - 1; i++) {
    const p = poly[0], q = poly[i], r = poly[i + 1];
    b.tri(P(p), P(q), P(r), map(...q), map(...r), map(...p), inside);
  }
}

function ring(b, outer, inner, y, region, ref) {
  const [rx0, ry0, rx1, ry1] = region;
  const map = (x, z) => [U(rx0 + ((x - ref.cx) / ref.w + 0.5) * (rx1 - rx0)), V(ry0 + (0.5 + (z - ref.cz) / ref.d) * (ry1 - ry0))];
  const n = outer.length;
  for (let i = 0; i < n; i++) {
    const o0 = outer[i], o1 = outer[(i + 1) % n], i0 = inner[i], i1 = inner[(i + 1) % n];
    const O0 = [o0[0], y, o0[1]], O1 = [o1[0], y, o1[1]], I0 = [i0[0], y, i0[1]], I1 = [i1[0], y, i1[1]];
    // upward facing
    b.tri(O0, O1, I1, map(...o1), map(...i1), map(...o0), [0, y - 1, 0]);
    b.tri(O0, I1, I0, map(...i1), map(...i0), map(...o0), [0, y - 1, 0]);
  }
}

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 128;
  const g = cv.getContext("2d");
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // --- top half: lid top (128 x 64) ---
  const plastic = "#7fb4b0"; // faded teal
  g.fillStyle = plastic; g.fillRect(0, 0, 128, 64);
  // inner panel (slightly paler, moulded recess)
  g.fillStyle = "#8ec3be"; g.fillRect(14, 10, 100, 44);
  g.strokeStyle = "#5f918f"; g.lineWidth = 1; g.strokeRect(14.5, 10.5, 99, 43);
  // printed label
  g.fillStyle = "#f1efe4"; g.fillRect(24, 18, 80, 18);
  g.fillStyle = "#2d5b78"; g.font = "bold 15px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("MINTLY", 64, 28);
  g.fillStyle = "#e7d27a"; g.fillRect(24, 40, 80, 3);
  g.fillStyle = "#f1efe4"; g.font = "7px sans-serif"; g.fillText("WAXED FLOSS 50 m", 64, 49);
  // thumb dimple at front (bottom of this region)
  g.fillStyle = "#6a9d99"; g.beginPath(); g.ellipse(64, 60, 14, 3, 0, 0, 7); g.fill();

  // --- bottom half: patches ---
  // generic side (0..32, 64..128)
  const sideGrad = g.createLinearGradient(0, 64, 0, 128);
  sideGrad.addColorStop(0, "#86bbb6"); sideGrad.addColorStop(1, "#5a8683");
  g.fillStyle = sideGrad; g.fillRect(0, 64, 32, 64);
  // front patch (32..64): same plus cutter slot + teeth
  g.fillStyle = sideGrad; g.fillRect(32, 64, 32, 64);
  g.fillStyle = "#1c2524"; g.fillRect(36, 69, 24, 4);
  g.fillStyle = "#c9c8bd";
  for (let x = 37; x < 60; x += 3) g.fillRect(x, 67, 1.5, 3);
  // spool: wound floss (64..96)
  g.fillStyle = "#e9e5d3"; g.fillRect(64, 64, 32, 64);
  g.strokeStyle = "#c8c2a8"; g.lineWidth = 1;
  for (let y = 66; y < 128; y += 3) { g.beginPath(); g.moveTo(64, y); g.lineTo(96, y + 1); g.stroke(); }
  // dark interior (96..128)
  g.fillStyle = "#2a3433"; g.fillRect(96, 64, 32, 64);

  // --- grime over everything usable ---
  for (let i = 0; i < 40; i++) {
    const x = rnd() * 128, y = rnd() * 128;
    if (x > 64 && y > 64) continue;
    const r = 2 + rnd() * 7;
    g.fillStyle = `rgba(${60 + rnd() * 30},${48 + rnd() * 20},${30},${0.05 + rnd() * 0.08})`;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  // dirty streaks down the sides
  for (let i = 0; i < 8; i++) {
    const x = rnd() * 60;
    g.fillStyle = "rgba(55,45,30,0.16)"; g.fillRect(x, 64 + rnd() * 20, 1 + rnd() * 2, 30 + rnd() * 30);
  }
  // scratches and crack across lid
  g.strokeStyle = "rgba(235,240,230,0.5)"; g.lineWidth = 0.8;
  for (let i = 0; i < 7; i++) { const x = rnd() * 120, y = rnd() * 60; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 10 + rnd() * 14, y + rnd() * 6 - 3); g.stroke(); }
  g.strokeStyle = "#1d2423"; g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(92, 3); g.lineTo(98, 14); g.lineTo(94, 24); g.lineTo(102, 36); g.lineTo(99, 46); g.stroke();
  // rusty/brown stain bottom-left of lid & a dark scuff
  g.fillStyle = "rgba(120,70,30,0.35)"; g.beginPath(); g.ellipse(18, 50, 12, 6, 0.3, 0, 7); g.fill();
  g.fillStyle = "rgba(30,25,20,0.25)"; g.beginPath(); g.ellipse(110, 12, 9, 5, -0.4, 0, 7); g.fill();
  // spool dirt
  g.fillStyle = "rgba(90,70,40,0.25)"; g.fillRect(64, 100, 32, 28);

  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export default function make() {
  const root = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.55, metalness: 0 });

  const sidePatch = [0, 64, 32, 128];
  const frontPatch = [32, 64, 64, 128];
  const spoolPatch = [64, 64, 96, 128];
  const darkPatch = [96, 64, 128, 128];
  const topRegion = [0, 0, 128, 64];
  const ref = { cx: 0, cz: 0, w: 2 * A, d: 2 * B };

  const BASE_H = 0.022;
  const FLOOR_Y = 0.011;

  // ---- base ----
  {
    const b = builder();
    const outer = outline(1);
    const inner = outline(0.86);
    sides(b, outer, 0.0, BASE_H, sidePatch, 0, 1, [0, BASE_H / 2, 0], frontPatch);
    ring(b, outer, inner, BASE_H, topRegion, ref);
    // inner walls of the well (face inward)
    const n = inner.length;
    for (let i = 0; i < n; i++) {
      const p = inner[i], q = inner[(i + 1) % n];
      const P0 = [p[0], FLOOR_Y, p[1]], P1 = [q[0], FLOOR_Y, q[1]], P2 = [q[0], BASE_H, q[1]], P3 = [p[0], BASE_H, p[1]];
      const ua = U(100), ub = U(124), va = V(66), vb = V(110);
      b.tri(P0, P1, P2, [ub, vb], [ub, va], [ua, vb], [p[0] * 3, FLOOR_Y, p[1] * 3]);
      b.tri(P0, P2, P3, [ub, va], [ua, va], [ua, vb], [p[0] * 3, FLOOR_Y, p[1] * 3]);
    }
    // dark floor (hexagon)
    const ia = A * 0.86, ib = B * 0.86;
    const hex = [[ia, 0], [A * 0.77, ib], [-A * 0.77, ib], [-ia, 0], [-A * 0.77, -ib], [A * 0.77, -ib]];
    cap(b, hex, FLOOR_Y, darkPatch, ref, [0, FLOOR_Y - 1, 0]);
    root.add(new THREE.Mesh(b.build(), mat));
  }

  // ---- spool of floss ----
  {
    const b = builder();
    const r = 0.0142;
    const poly = [];
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + Math.PI / 6; poly.push([Math.cos(a) * r * 1.1, Math.sin(a) * r * 0.95]); }
    sides(b, poly, FLOOR_Y, BASE_H - 0.0006, spoolPatch, 0, 1, [0, 0.015, 0]);
    cap(b, poly, BASE_H - 0.0006, spoolPatch, { cx: 0, cz: 0, w: 2 * r, d: 2 * r }, [0, 0, 0]);
    root.add(new THREE.Mesh(b.build(), mat));
  }

  // ---- floss strand: from the spool over the front edge, drooping out ----
  {
    const b = builder();
    const y = BASE_H - 0.0006;
    const s0 = [0.0035, y + 0.0002, 0.0135], s1 = [0.0015, y + 0.0002, 0.0135];
    const e0 = [0.0075, BASE_H + 0.0023, B + 0.011], e1 = [0.0055, BASE_H + 0.0023, B + 0.011];
    const uvp = [U(70), V(70)], uvq = [U(90), V(70)], uvr = [U(90), V(120)], uvs = [U(70), V(120)];
    b.tri(s0, s1, e1, uvq, uvr, uvp, [0, -1, 0]);
    b.tri(s0, e1, e0, uvq, uvs, uvp, [0, -1, 0]);
    root.add(new THREE.Mesh(b.build(), mat));
  }

  // ---- lid, hinged at the back edge, propped ajar ----
  {
    const LID_H = 0.0125;
    const hinge = new THREE.Group();
    hinge.position.set(0, BASE_H, -B);
    hinge.rotation.x = -0.42;
    const outer = outline(1.0, 0, B);
    const b = builder();
    const c = [0, LID_H / 2, B];
    sides(b, outer, 0, LID_H, sidePatch, 0.35, 1, c);
    cap(b, outer, LID_H, topRegion, { cx: 0, cz: B, w: 2 * A, d: 2 * B }, c, 0, B);
    // underside, dark (faces down)
    cap(b, outer, 0.0015, darkPatch, { cx: 0, cz: B, w: 2 * A, d: 2 * B }, [0, LID_H, B], 0, B);
    // rim underside (lip) as ring facing down
    const m = new THREE.Mesh(b.build(), mat);
    hinge.add(m);
    root.add(hinge);
  }

  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return root;
}
