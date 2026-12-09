import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Foam plate, found: 255 mm across, about 22 mm deep, three sections,
// one bite broken off the rim, a crack running in from it, sauce stains.
// Metres. Y up, origin on the ground under the middle, front is +Z.

const N = 24; // sides round the plate
const TEX = 512;
const SPAN = 0.26; // plan view mapped onto the texture, metres across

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

// ---------- the plate's profile (radius, height) -------------------------
const FLOOR_Y = 0.0008;
const R_FLOOR = 0.09; // where the floor turns up
const R_WALL = 0.108; // top of the wall, start of the rim
const R_RIM = 0.1225; // the rim's high edge
const R_EDGE = 0.1275; // outer edge
const Y_WALL = 0.0192;
const Y_RIM = 0.0212;
const Y_LIP = 0.0198;
const Y_LIP_LOW = 0.0178; // the edge is 2 mm of foam

function wallY(r) {
  if (r <= R_FLOOR) return FLOOR_Y;
  if (r >= R_WALL) return Y_WALL + ((Math.min(r, R_RIM) - R_WALL) / (R_RIM - R_WALL)) * (Y_RIM - Y_WALL);
  return FLOOR_Y + ((r - R_FLOOR) / (R_WALL - R_FLOOR)) * (Y_WALL - FLOOR_Y);
}

// ---------- geometry helpers ----------------------------------------------
function planarUV(x, z) {
  return [x / SPAN + 0.5, 0.5 - z / SPAN];
}

// A band between two rows of points. Winding is chosen so the first quad
// faces `hint`.
function strip(A, B, closed, hint) {
  const n = A.length;
  const pos = [];
  const uv = [];
  for (const row of [A, B]) {
    for (const p of row) {
      pos.push(p[0], p[1], p[2]);
      uv.push(...planarUV(p[0], p[2]));
    }
  }
  const quads = closed ? n : n - 1;
  const idx = [];
  for (let i = 0; i < quads; i++) {
    const a0 = i;
    const a1 = (i + 1) % n;
    const b0 = n + i;
    const b1 = n + ((i + 1) % n);
    idx.push(a0, b0, a1, a1, b0, b1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // check the first quad's facing
  const nrm = g.getAttribute("normal");
  const d = nrm.getX(0) * hint[0] + nrm.getY(0) * hint[1] + nrm.getZ(0) * hint[2];
  if (d < 0) {
    const flipped = [];
    for (let i = 0; i < idx.length; i += 3) flipped.push(idx[i], idx[i + 2], idx[i + 1]);
    g.setIndex(flipped);
    g.computeVertexNormals();
  }
  return g;
}

function fan(center, ring) {
  const pos = [center[0], center[1], center[2]];
  const uv = [...planarUV(center[0], center[2])];
  for (const p of ring) {
    pos.push(p[0], p[1], p[2]);
    uv.push(...planarUV(p[0], p[2]));
  }
  const idx = [];
  const n = ring.length;
  for (let i = 0; i < n; i++) idx.push(0, 1 + i, 1 + ((i + 1) % n));
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  if (g.getAttribute("normal").getY(0) < 0) {
    const flipped = [];
    for (let i = 0; i < idx.length; i += 3) flipped.push(idx[i], idx[i + 2], idx[i + 1]);
    g.setIndex(flipped);
    g.computeVertexNormals();
  }
  return g;
}

// A pressed rib on the floor: stations along a line from p0 to p1.
// stations: list of {x, z}; height and width fade out as it runs up the wall.
function rib(stations, hb, ht, hgt) {
  // stations: [{x,z}]; direction from first to last
  const first = stations[0];
  const last = stations[stations.length - 1];
  let dx = last.x - first.x;
  let dz = last.z - first.z;
  const len = Math.hypot(dx, dz);
  dx /= len;
  dz /= len;
  const nx = -dz;
  const nz = dx;
  const fade = (r) => Math.min(1, Math.max(0, (0.1035 - r) / (0.1035 - R_FLOOR)));
  const LB = [], LT = [], RT = [], RB = [];
  for (const s of stations) {
    const r = Math.hypot(s.x, s.z);
    const f = fade(r);
    const base = wallY(r) - 0.0006;
    const top = base + 0.0006 + hgt * f;
    const wb = hb * f;
    const wt = ht * f;
    LB.push([s.x + nx * wb, base, s.z + nz * wb]);
    LT.push([s.x + nx * wt, top, s.z + nz * wt]);
    RT.push([s.x - nx * wt, top, s.z - nz * wt]);
    RB.push([s.x - nx * wb, base, s.z - nz * wb]);
  }
  return [
    strip(LB, LT, false, [nx, 0.4, nz]),
    strip(LT, RT, false, [0, 1, 0]),
    strip(RT, RB, false, [-nx, 0.4, -nz]),
  ];
}

// ---------- texture, drawn as a plan view --------------------------------
function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = TEX;
  cv.height = TEX;
  const ctx = cv.getContext("2d");
  const rand = rng(7);
  const k = TEX / SPAN;
  const X = (x) => (x / SPAN + 0.5) * TEX;
  const Z = (z) => (z / SPAN + 0.5) * TEX;

  // base: off-white foam, a little yellowed by age
  ctx.fillStyle = "#e8e5da";
  ctx.fillRect(0, 0, TEX, TEX);

  // large soft mottling
  for (let i = 0; i < 40; i++) {
    const x = rand() * TEX;
    const y = rand() * TEX;
    const r = 30 + rand() * 80;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const warm = rand() < 0.5;
    g.addColorStop(0, warm ? "rgba(205,190,150,0.14)" : "rgba(170,172,170,0.12)");
    g.addColorStop(1, "rgba(200,190,160,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // pebbled foam: beads, light on one side and dark on the other
  for (let i = 0; i < 14000; i++) {
    const x = rand() * TEX;
    const y = rand() * TEX;
    const r = 0.9 + rand() * 1.3;
    ctx.fillStyle = `rgba(120,115,105,${0.07 + rand() * 0.1})`;
    ctx.beginPath();
    ctx.arc(x + 0.5, y + 0.6, r, 0, 6.283);
    ctx.fill();
    ctx.fillStyle = `rgba(255,255,250,${0.14 + rand() * 0.2})`;
    ctx.beginPath();
    ctx.arc(x - 0.3, y - 0.4, r * 0.85, 0, 6.283);
    ctx.fill();
  }

  // the rim's moulded pattern: two rings and short radial grooves
  ctx.strokeStyle = "rgba(120,115,105,0.30)";
  ctx.lineWidth = 1.6;
  for (const r of [0.1105, 0.1195]) {
    ctx.beginPath();
    ctx.arc(X(0), Z(0), r * k, 0, 6.283);
    ctx.stroke();
  }
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 90; i++) {
    const a = (i / 90) * 6.283;
    const r0 = 0.1125 * k;
    const r1 = 0.1175 * k;
    ctx.strokeStyle = "rgba(125,120,110,0.28)";
    ctx.beginPath();
    ctx.moveTo(X(0) + Math.sin(a) * r0, Z(0) + Math.cos(a) * r0);
    ctx.lineTo(X(0) + Math.sin(a) * r1, Z(0) + Math.cos(a) * r1);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,252,0.35)";
    ctx.beginPath();
    ctx.moveTo(X(0) + Math.sin(a) * r0 + 1.2, Z(0) + Math.cos(a) * r0 + 1.2);
    ctx.lineTo(X(0) + Math.sin(a) * r1 + 1.2, Z(0) + Math.cos(a) * r1 + 1.2);
    ctx.stroke();
  }

  // dirt gathered where the wall meets the floor, and along the rim
  for (const [r0, r1, c] of [
    [0.082, 0.101, "rgba(130,115,90,0.22)"],
    [0.121, 0.131, "rgba(110,100,85,0.35)"],
  ]) {
    const g = ctx.createRadialGradient(X(0), Z(0), r0 * k, X(0), Z(0), r1 * k);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(0.5, c);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, TEX, TEX);
  }

  // a stain: an uneven blob with a dark dried edge and a paler halo
  function blob(cx, cz, rad, edge, fill, halo) {
    const pts = [];
    const m = 14;
    const ph = [rand() * 6, rand() * 6, rand() * 6];
    for (let i = 0; i < m; i++) {
      const a = (i / m) * 6.283;
      const rr = rad * (0.78 + 0.2 * Math.sin(a * 2 + ph[0]) + 0.12 * Math.sin(a * 3 + ph[1]) + 0.08 * rand());
      pts.push([X(cx + Math.sin(a) * rr), Z(cz + Math.cos(a) * rr)]);
    }
    const path = () => {
      ctx.beginPath();
      const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      let s0 = mid(pts[m - 1], pts[0]);
      ctx.moveTo(s0[0], s0[1]);
      for (let i = 0; i < m; i++) {
        const e = mid(pts[i], pts[(i + 1) % m]);
        ctx.quadraticCurveTo(pts[i][0], pts[i][1], e[0], e[1]);
      }
      ctx.closePath();
    };
    ctx.save();
    ctx.translate(0, 0);
    ctx.fillStyle = halo;
    ctx.save();
    ctx.translate(X(cx), Z(cz));
    ctx.scale(1.35, 1.35);
    ctx.translate(-X(cx), -Z(cz));
    path();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = fill;
    path();
    ctx.fill();
    ctx.strokeStyle = edge;
    ctx.lineWidth = 2.2;
    path();
    ctx.stroke();
    ctx.restore();
  }
  blob(0.062, 0.035, 0.024, "rgba(95,50,20,0.45)", "rgba(150,90,40,0.26)", "rgba(190,140,70,0.12)");
  blob(0.067, 0.047, 0.01, "rgba(80,30,12,0.55)", "rgba(140,45,22,0.34)", "rgba(0,0,0,0)");
  blob(-0.05, -0.03, 0.028, "rgba(115,90,35,0.32)", "rgba(195,165,80,0.2)", "rgba(200,180,110,0.08)");
  blob(0.07, -0.05, 0.012, "rgba(90,70,40,0.4)", "rgba(150,125,70,0.28)", "rgba(0,0,0,0)");
  // a smeared scrape of tomato across the large section, in several drags
  ctx.lineCap = "round";
  for (let i = 0; i < 5; i++) {
    const o = (rand() - 0.5) * 0.008;
    ctx.strokeStyle = `rgba(${165 + i * 4},${55 + i * 8},35,${0.16 + rand() * 0.1})`;
    ctx.lineWidth = 3 + rand() * 6;
    ctx.beginPath();
    ctx.moveTo(X(-0.085), Z(0.02 + o));
    ctx.quadraticCurveTo(X(-0.05), Z(0.045 + o), X(-0.012 - rand() * 0.012), Z(0.03 + o));
    ctx.stroke();
  }
  // grey grime blotches
  for (let i = 0; i < 9; i++) {
    const x = X((rand() - 0.5) * 0.2);
    const y = Z((rand() - 0.5) * 0.2);
    const r = 10 + rand() * 24;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(100,95,85,0.2)");
    g.addColorStop(1, "rgba(100,95,85,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // a cup ring pressed into the floor of the large section
  ctx.strokeStyle = "rgba(120,100,70,0.25)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(X(-0.045), Z(-0.01), 0.026 * k, 0.4, 5.6);
  ctx.stroke();

  // cracks, running in from the bite at the front left
  function crack(pts, w) {
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(255,255,250,0.55)";
    ctx.lineWidth = w + 2.2;
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(X(p[0]) + 1, Z(p[1]) + 1) : ctx.moveTo(X(p[0]) + 1, Z(p[1]) + 1)));
    ctx.stroke();
    ctx.strokeStyle = "rgba(55,50,45,0.9)";
    ctx.lineWidth = w;
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(X(p[0]), Z(p[1])) : ctx.moveTo(X(p[0]), Z(p[1]))));
    ctx.stroke();
  }
  const dirx = Math.sin(-0.78);
  const dirz = Math.cos(-0.78);
  const main = [];
  for (let i = 0; i <= 9; i++) {
    const r = 0.112 - i * 0.0075;
    const j = (rand() - 0.5) * 0.006;
    main.push([dirx * r - dirz * j, dirz * r + dirx * j]);
  }
  crack(main, 1.8);
  crack([main[3], [main[3][0] + 0.012, main[3][1] - 0.01], [main[3][0] + 0.02, main[3][1] - 0.012]], 1.2);
  crack([main[5], [main[5][0] - 0.01, main[5][1] - 0.012], [main[5][0] - 0.016, main[5][1] - 0.024]], 1.2);
  // small nick and hairline at the right rim
  const a2 = (7 / N) * 6.283;
  crack(
    [
      [Math.sin(a2) * 0.124, Math.cos(a2) * 0.124],
      [Math.sin(a2 + 0.02) * 0.113, Math.cos(a2 + 0.02) * 0.113],
      [Math.sin(a2 - 0.01) * 0.1, Math.cos(a2 - 0.01) * 0.1],
    ],
    1.4
  );

  // soot specks and crumbs of dirt
  for (let i = 0; i < 220; i++) {
    const x = rand() * TEX;
    const y = rand() * TEX;
    ctx.fillStyle = `rgba(50,45,40,${0.2 + rand() * 0.4})`;
    ctx.fillRect(x, y, 1 + rand() * 1.6, 1 + rand() * 1.6);
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------- the model -----------------------------------------------------
export default function make() {
  const rand = rng(21);
  const parts = [];

  // rings, from the floor out to the edge
  const jit = [];
  for (let i = 0; i < N; i++) jit.push((rand() - 0.5) * 0.0012);

  // the bite: how far in the rim is cut at each side (metres from the middle)
  const cut = new Array(N).fill(Infinity);
  cut[19] = 0.1262;
  cut[20] = 0.1165;
  cut[21] = 0.1005;
  cut[22] = 0.1045;
  cut[23] = 0.1215;
  cut[7] = 0.1215; // a smaller nick on the right

  // yOff: how far the ring sits below the sheet's top surface
  function ring(r, yOff, warpW, cutOff, isRimEdge) {
    const pts = [];
    for (let i = 0; i < N; i++) {
      const th = (i / N) * Math.PI * 2;
      let rr = r + (isRimEdge ? jit[i] : 0);
      if (cut[i] !== Infinity && cutOff !== null) {
        const lim = cut[i] + cutOff;
        if (rr > lim) rr = lim;
      }
      const yy = wallY(rr) + yOff + 0.0011 * Math.cos(2 * th + 0.8) * warpW;
      pts.push([rr * Math.sin(th), yy, rr * Math.cos(th)]);
    }
    return pts;
  }

  const A = ring(R_FLOOR, 0, 0, null, false);
  const B = ring(R_WALL, 0, 0.5, 0.003, false);
  const C = ring(R_RIM, 0, 1, 0.001, true);
  const D = ring(R_EDGE, Y_LIP - wallY(R_EDGE), 1, 0.0, true);
  const E = ring(R_EDGE, Y_LIP_LOW - wallY(R_EDGE), 1, 0.0, true);

  parts.push(fan([0, FLOOR_Y, 0], A));
  parts.push(strip(A, B, true, [0, 1, 0]));
  parts.push(strip(B, C, true, [0, 1, 0]));
  parts.push(strip(C, D, true, [0, 1, 0]));
  parts.push(strip(D, E, true, [0, 0, 1]));

  // the three sections: one long rib across, and a short one splitting the small side
  const cx = 0.03;
  const outerR = 0.1035;
  const innerR = R_FLOOR;
  const zOut = Math.sqrt(outerR * outerR - cx * cx);
  const zIn = Math.sqrt(innerR * innerR - cx * cx);
  const HB = 0.0058;
  const HT = 0.0024;
  const HGT = 0.0072;
  parts.push(
    ...rib(
      [
        { x: cx, z: -zOut },
        { x: cx, z: -zIn },
        { x: cx, z: zIn },
        { x: cx, z: zOut },
      ],
      HB,
      HT,
      HGT
    )
  );
  const xOut = outerR;
  parts.push(
    ...rib(
      [
        { x: cx, z: 0 },
        { x: innerR, z: 0 },
        { x: xOut, z: 0 },
      ],
      HB,
      HT,
      HGT
    )
  );

  const geo = mergeGeometries(parts);
  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(),
    roughness: 0.88,
    metalness: 0,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "foam plate";
  const group = new THREE.Group();
  group.name = "foam plate";
  group.add(mesh);
  return group;
}
