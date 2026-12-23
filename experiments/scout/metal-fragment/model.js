import * as THREE from "three";

// A torn piece of 6 mm steel plate: one sheared edge with half a bolt hole, the rest torn,
// bent up along one crease, one corner curled. Plan coordinates are the flat plate, in mm.
const T = 6;                                   // plate thickness
const HOLE = { x: -14, z: 41, r: 11.5 };

// ---- outline, counter-clockwise seen from above
const P = {};
P.q = [-60, 41];
for (let i = 0; i <= 5; i++) {
  const a = (i / 5) * Math.PI;
  P["h" + i] = [HOLE.x - HOLE.r * Math.cos(a), HOLE.z - HOLE.r * Math.sin(a)];
}
Object.assign(P, {
  bf: [17, 41], rf: [55, 41],                  // end of the sheared edge
  n: [57, 6], rb: [68, -33],
  bb: [12, -36],
  c1b: [-19, -44], c2b: [-40, -41], t1: [-60, -43], t2: [-70, -32], c2l: [-65, -13], c1l: [-64, 7],
});
const ORDER = ["q", "h0", "h1", "h2", "h3", "h4", "h5", "bf", "rf", "n", "rb", "bb",
  "c1b", "c2b", "t1", "t2", "c2l", "c1l"];
const CUT = new Set(["q>h0", "h5>bf", "bf>rf"]);
const BORE = new Set(["h0>h1", "h1>h2", "h2>h3", "h3>h4", "h4>h5"]);

const PANELS = {
  main: ["q", "h0", "h1", "h2", "h3", "h4", "h5", "bf", "bb", "c1b", "c1l"],
  wing: ["bf", "rf", "n", "rb", "bb"],
  curl: ["c1l", "c1b", "c2b", "c2l"],
  end: ["c2l", "c2b", "t1", "t2"],
};
const BEND = THREE.MathUtils.degToRad(40);
const CURL1 = THREE.MathUtils.degToRad(40);
const CURL2 = THREE.MathUtils.degToRad(52);

// The underside of a tear does not sit square under its top edge.
const SLANT = { q: [2, 0], rf: [-2.5, 0], n: [-1.4, 0], rb: [-1.8, 1.6], t1: [0.8, 1.4], t2: [1.6, 0.6] };

const flat = (k) => new THREE.Vector3(P[k][0], 0, P[k][1]);

// rotation about the line a-b that lifts the point `test`
function hinge(a, b, angle, test) {
  const axis = b.clone().sub(a).normalize();
  const t = test.clone().sub(a).applyAxisAngle(axis, angle);
  const s = t.y > 0 ? 1 : -1;
  return {
    p: (v) => v.clone().sub(a).applyAxisAngle(axis, s * angle).add(a),
    d: (v) => v.clone().applyAxisAngle(axis, s * angle),
  };
}

function frames() {
  const id = { p: (v) => v.clone(), d: (v) => v.clone() };
  const wing = hinge(flat("bf"), flat("bb"), BEND, flat("n"));
  const curl = hinge(flat("c1l"), flat("c1b"), CURL1, flat("t2"));
  const h2 = hinge(curl.p(flat("c2l")), curl.p(flat("c2b")), CURL2, curl.p(flat("t2")));
  // lifting is relative to the curl's own plane
  const n = curl.d(new THREE.Vector3(0, 1, 0));
  const c2a = curl.p(flat("c2l"));
  const probe = h2.p(curl.p(flat("t2"))).sub(c2a).dot(n);
  const axis = curl.p(flat("c2b")).sub(c2a).normalize();
  let end = h2;
  if (probe < 0) {
    const ang = curl.p(flat("t2")).sub(c2a).applyAxisAngle(axis, CURL2).dot(n) > 0 ? CURL2 : -CURL2;
    end = {
      p: (v) => v.clone().sub(c2a).applyAxisAngle(axis, ang).add(c2a),
      d: (v) => v.clone().applyAxisAngle(axis, ang),
    };
  }
  return {
    main: id, wing, curl,
    end: { p: (v) => end.p(curl.p(v)), d: (v) => end.d(curl.d(v)) },
  };
}

// ---- texture -------------------------------------------------------------
const SIZE = 512, S = 2.8;                     // px per mm
const X0 = -72, Z0 = -46, FW = 254, FH = 398;  // face tile: z across, x down
const ROW = 26, STRIP_Y = 402;

const hash = (x, y, s = 0) => {
  let h = (x * 374761393 + y * 668265263 + s * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
function noise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y, s) => noise(x, y, s) * 0.55 + noise(x * 2.1, y * 2.1, s + 1) * 0.3 + noise(x * 4.3, y * 4.3, s + 2) * 0.15;
const sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];

const STEEL = [80, 72, 65], UMBER = [58, 47, 39], RUST = [86, 68, 55], ORANGE = [106, 77, 56],
  WORN = [134, 128, 118], METAL = [79, 78, 75], PAINT = [116, 119, 113];

function segDist(px, pz, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const t = Math.min(1, Math.max(0, ((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t);
}

// pits: a jittered grid of small hollows, thicker where the rust is heavy
function pit(x, z, heavy, s) {
  const C = 1.9;
  let depth = 0;
  const cx = Math.floor(x / C), cz = Math.floor(z / C);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const gx = cx + i, gz = cz + j;
    if (hash(gx, gz, s) > heavy * (0.15 + 1.1 * sm(0.35, 0.68, noise(gx / 3.2, gz / 3.2, s + 7)))) continue;
    const ox = (gx + hash(gx, gz, s + 1) * 1.3 - 0.15) * C, oz = (gz + hash(gx, gz, s + 2) * 1.3 - 0.15) * C;
    const r = 0.3 + hash(gx, gz, s + 3) ** 2 * 0.7;             // 0.6 to 2 mm across
    const dx = x - ox, dz = z - oz;
    const d = Math.hypot(dx, dz) + (noise(x * 2, z * 2, s + 4) - 0.5) * 0.5;
    depth = Math.max(depth, 1 - sm(r * 0.45, r, d));
  }
  return depth;
}

function paintTexture() {
  const colour = document.createElement("canvas"), normal = document.createElement("canvas");
  colour.width = colour.height = normal.width = normal.height = SIZE;
  const cg = colour.getContext("2d"), ng = normal.getContext("2d");
  const img = cg.createImageData(SIZE, SIZE), height = new Float32Array(SIZE * SIZE);
  const set = (x, y, c, h) => {
    const i = (y * SIZE + x) * 4;
    img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
    height[y * SIZE + x] = h;
  };
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) set(x, y, STEEL, 0);

  const edges = ORDER.map((k, i) => [k, ORDER[(i + 1) % ORDER.length]]);
  const torn = edges.filter(([a, b]) => !CUT.has(a + ">" + b) && !BORE.has(a + ">" + b));
  const cut = edges.filter(([a, b]) => CUT.has(a + ">" + b));

  for (let face = 0; face < 2; face++) {
    const ox = face * 256;
    for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
      const pz = Z0 + x / S, px = X0 + y / S, sd = face * 31;
      let dt = 1e9, dc = 1e9;
      for (const [a, b] of torn) dt = Math.min(dt, segDist(px, pz, P[a], P[b]));
      for (const [a, b] of cut) dc = Math.min(dc, segDist(px, pz, P[a], P[b]));
      const dh = Math.max(0, Math.hypot(px - HOLE.x, pz - HOLE.z) - HOLE.r);

      const soft = fbm(px / 24, pz / 24, 5 + sd), grain = noise(x / 1.7, y / 1.7, 9 + sd) - 0.5;
      let c = mix(STEEL, [66, 55, 47], sm(0.4, 0.72, soft));
      c = mix(c, [90, 85, 79], sm(0.5, 0.25, soft) * 0.8);
      let h = 0;

      const wob = (fbm(px / 9, pz / 9, 21 + sd) - 0.5) * 20 + (noise(px / 2.2, pz / 2.2, 24 + sd) - 0.5) * 5;
      const reach = 8 + 17 * sm(0.3, 0.7, noise(px / 27, pz / 27, 31 + sd));
      const heavy = Math.max(1 - sm(1, reach, dt + wob), 1 - sm(1, 14, dh + wob * 0.8));
      const seat = Math.hypot(px - HOLE.x, pz - HOLE.z) + (noise(px / 4, pz / 4, 33 + sd) - 0.5) * 3.5;
      const washer = sm(16.5, 19, seat) * (1 - sm(20, 23.5, seat)) * sm(0.2, 0.5, noise(px / 11, pz / 11, 34 + sd));
      const blot = fbm(px / 7, pz / 7, 40 + sd);
      let r = mix(RUST, UMBER, sm(0.36, 0.62, blot));
      r = mix(r, ORANGE, sm(0.62, 0.78, fbm(px / 5, pz / 5, 47 + sd)) * sm(0.35, 0.8, heavy) * 0.75);
      c = mix(c, r, sm(0.02, 0.6, heavy));
      h += (noise(px / 1.8, pz / 1.8, 52 + sd) - 0.5) * 0.5 * heavy;
      c = mix(c, UMBER, washer * 0.75);
      h += washer * 0.6;

      // old grey paint, only in the middle of the upper face
      if (face === 0) {
        const mid = Math.hypot((px - 1) / 44, (pz - 1) / 30);
        const field = fbm(px / 11.5, pz / 11.5, 64) + (noise(px / 3.3, pz / 3.3, 66) - 0.5) * 0.19
          + (noise(px / 1.2, pz / 1.2, 67) - 0.5) * 0.07
          - sm(0.45, 1.05, mid) * 0.6 - sm(0.2, 0.75, heavy) * 0.5 - washer * 0.25
          - sm(0.53, 0.68, noise(px / 8, pz / 8, 69)) * 0.22;
        const stain = sm(0.34, 0.43, field) * (1 - sm(0.43, 0.45, field));
        c = mix(c, [84, 62, 47], stain * 0.45);
        const on = sm(0.43, 0.45, field);
        if (on > 0) {
          let p = mix(PAINT, [99, 98, 91], sm(0.35, 0.7, fbm(px / 13, pz / 13, 71)));
          p = mix(p, [110, 94, 76], sm(0.55, 0.78, fbm(px / 6, pz / 6, 73)) * 0.6);
          p = mix(p, [112, 92, 72], sm(0.53, 0.43, field) * 0.55);
          c = mix(c, p, on);
          h += on * 0.45;
        }
      }

      // stretches of the edge rubbed back to dark metal
      const bare = (1 - sm(2, 6.5, Math.min(dt, dh) + (noise(px / 2.6, pz / 2.6, 95 + sd) - 0.5) * 4))
        * sm(0.5, 0.64, fbm(px / 13, pz / 13, 96 + sd));
      c = mix(c, METAL, bare * 0.9);

      // crowded at the tears, thinning inwards
      const near = Math.max(1 - sm(1, 21, dt + wob * 0.6), 1 - sm(1, 16, dh + wob * 0.5));
      const depth = pit(px, pz, near ** 1.7 * (1 - bare * 0.7), 80 + sd);
      c = c.map((v) => v * (1 - depth * 0.2));
      h -= depth * 0.8;

      // metal rubbed bright on the high edges, in broken stretches
      const rim = (1 - sm(0.5, 1.9, Math.min(dt, dc, dh))) * sm(0.45, 0.68, fbm(px / 8, pz / 8, 90 + sd));
      c = mix(c, WORN, rim * 0.75);

      const g = 1 + grain * 0.1 + (noise(x / 3.1, y / 3.1, 11 + sd) - 0.5) * 0.05;
      set(ox + x, y, c.map((v) => v * g), h + grain * 0.07);
    }
  }

  // edge strips: rows 0 and 1 are the tear, row 2 the sheared edge and the bore
  for (let row = 0; row < 4; row++) {
    const sheared = row >= 2;
    for (let y = 0; y < ROW; y++) for (let x = 0; x < SIZE; x++) {
      const u = x / S, v = y / S, down = (y - 3) / (ROW - 6), sd = 100 + row * 7;
      const grain = noise(x / (sheared ? 1.3 : 2.4), y / (sheared ? 4 : 2.4), sd) - 0.5;
      let c, h;
      if (sheared) {
        c = mix([91, 85, 78], [68, 58, 50], sm(0.4, 0.7, fbm(u / 11, v / 11, sd + 1)));
        c = mix(c, [58, 50, 44], sm(0.45, 0.75, down) * 0.7);           // the sheared lower half is duller
        c = mix(c, RUST, sm(0.57, 0.78, fbm(u / 9, v / 5, sd + 2)) * 0.6);
        c = mix(c, [150, 143, 131], (1 - sm(0.02, 0.2, down)) * sm(0.38, 0.62, fbm(u / 9, 0.5, sd + 3)));
        h = grain * 0.15;
      } else {
        c = mix([73, 58, 48], UMBER, sm(0.42, 0.66, fbm(u / 6, v / 4, sd + 1)));
        c = mix(c, ORANGE, sm(0.62, 0.8, fbm(u / 4.5, v / 3, sd + 2)) * 0.55);
        c = mix(c, [120, 108, 96], sm(0.66, 0.82, noise(u / 1.6, v / 1.3, sd + 4)) * 0.55);  // crystals of the break
        c = mix(c, WORN, (1 - sm(0.02, 0.22, down + (noise(u / 2, v, sd + 5) - 0.5) * 0.3)) * sm(0.45, 0.65, fbm(u / 7, 0.5, sd + 3)) * 0.8);
        c = mix(c, METAL, sm(0.52, 0.68, fbm(u / 12, v / 9, sd + 8)) * 0.75);
        h = (fbm(u / 2.6, v / 2.6, sd + 6) - 0.5) * 2.2;
      }
      const depth = sheared ? 0 : pit(u + row * 61, v, 0.55, 130);
      c = c.map((n) => n * (1 - depth * 0.2));
      const g = 1 + grain * (sheared ? 0.1 : 0.22);
      set(x, STRIP_Y + row * ROW + y, c.map((n) => n * g), h - depth * 0.8);
    }
  }
  cg.putImageData(img, 0, 0);

  const nm = ng.createImageData(SIZE, SIZE);
  const at = (x, y) => height[Math.min(SIZE - 1, Math.max(0, y)) * SIZE + Math.min(SIZE - 1, Math.max(0, x))];
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const nx = -(at(x + 1, y) - at(x - 1, y)) * 0.9, ny = (at(x, y + 1) - at(x, y - 1)) * 0.9;
    const l = Math.hypot(nx, ny, 1), i = (y * SIZE + x) * 4;
    nm.data[i] = (nx / l) * 127.5 + 127.5;
    nm.data[i + 1] = (ny / l) * 127.5 + 127.5;
    nm.data[i + 2] = (1 / l) * 127.5 + 127.5;
    nm.data[i + 3] = 255;
  }
  ng.putImageData(nm, 0, 0);

  const map = new THREE.CanvasTexture(colour);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const normalMap = new THREE.CanvasTexture(normal);
  normalMap.anisotropy = 8;
  return { map, normalMap };
}

// ---- mesh ------------------------------------------------------------------
export default function make() {
  const F = frames();
  const normals = {};
  for (const name in PANELS) normals[name] = F[name].d(new THREE.Vector3(0, 1, 0)).normalize();

  const top = {}, bot = {};
  for (const k of ORDER) {
    const inPanels = Object.keys(PANELS).filter((n) => PANELS[n].includes(k));
    const mid = F[inPanels[0]].p(flat(k));
    const n1 = normals[inPanels[0]], n2 = normals[inPanels[inPanels.length - 1]];
    const off = n1.clone().add(n2).multiplyScalar(T / 2 / (1 + n1.dot(n2)));
    top[k] = mid.clone().add(off);
    bot[k] = mid.clone().sub(off);
    if (SLANT[k]) bot[k].add(F[inPanels[0]].d(new THREE.Vector3(SLANT[k][0], 0, SLANT[k][1])));
  }

  const pos = [], nor = [], uv = [];
  // one triangle, wound to face `want`
  function tri(a, b, c, want) {
    const n = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p));
    const list = n.dot(want) >= 0 ? [a, b, c] : [a, c, b];
    const flatN = n.multiplyScalar(n.dot(want) >= 0 ? 1 : -1).normalize();
    for (const v of list) {
      pos.push(v.p.x, v.p.y, v.p.z);
      const m = v.n || flatN;
      nor.push(m.x, m.y, m.z);
      uv.push(v.uv[0] / SIZE, 1 - v.uv[1] / SIZE);
    }
  }
  const faceUV = (k, face) => [face * 256 + (P[k][1] - Z0) * S, (P[k][0] - X0) * S];

  // the curl is a roll, so it shades smoothly; the crease of the bend stays hard
  const soft = (name, k, face) => {
    let n;
    if (name === "curl") n = k.startsWith("c1") ? normals.main : normals.curl.clone().add(normals.end).normalize();
    else if (name === "end") n = k.startsWith("c2") ? normals.curl.clone().add(normals.end).normalize() : normals.end;
    else return undefined;
    return face ? n.clone().negate() : n;
  };

  for (const name in PANELS) {
    const keys = PANELS[name];
    const tris = THREE.ShapeUtils.triangulateShape(keys.map((k) => new THREE.Vector2(P[k][0], P[k][1])), []);
    for (const t of tris) {
      const up = normals[name], down = up.clone().negate();
      tri(...t.map((i) => ({ p: top[keys[i]], uv: faceUV(keys[i], 0), n: soft(name, keys[i], 0) })), up);
      tri(...t.map((i) => ({ p: bot[keys[i]], uv: faceUV(keys[i], 1), n: soft(name, keys[i], 1) })), down);
    }
  }

  let tornX = 2, tornRow = 0, boreX = 340;
  ORDER.forEach((a, i) => {
    const b = ORDER[(i + 1) % ORDER.length];
    const id = a + ">" + b;
    const dx = P[b][0] - P[a][0], dz = P[b][1] - P[a][1];
    const len = Math.hypot(dx, dz) * S;
    const panel = Object.keys(PANELS).find((n) => PANELS[n].includes(a) && PANELS[n].includes(b));
    const out = F[panel].d(new THREE.Vector3(-dz, 0, dx)).normalize();
    let u0, row;
    if (BORE.has(id)) { u0 = boreX; row = 2; boreX += len; }
    else if (CUT.has(id)) {
      // the sheared line keeps its own distance along the strip
      u0 = (P[a][0] - P.q[0]) * S + 2; row = 3;
    } else {
      if (tornX + len > SIZE - 2) { tornX = 2; tornRow++; }
      u0 = tornX; row = tornRow; tornX += len + 4;
    }
    const y0 = STRIP_Y + row * ROW + 3, y1 = y0 + ROW - 6;
    let na, nb;
    if (BORE.has(id)) {
      const radial = (k) => new THREE.Vector3(HOLE.x - P[k][0], 0, HOLE.z - P[k][1]).normalize();
      na = radial(a); nb = radial(b);
    }
    const A = { p: top[a], uv: [u0, y0], n: na }, B = { p: top[b], uv: [u0 + len, y0], n: nb };
    const C = { p: bot[b], uv: [u0 + len, y1], n: nb }, D = { p: bot[a], uv: [u0, y1], n: na };
    tri(A, B, C, out);
    tri(A, C, D, out);
  });

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.scale(0.001, 0.001, 0.001);
  g.computeBoundingBox();
  const bb = g.boundingBox;
  g.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
  g.computeBoundingBox();
  g.computeBoundingSphere();

  const { map, normalMap } = paintTexture();
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({
    map, normalMap, roughness: 0.68, metalness: 0.3,
  }));
  mesh.name = "plate";
  const group = new THREE.Group();
  group.name = "metal fragment";
  group.add(mesh);
  return group;
}
