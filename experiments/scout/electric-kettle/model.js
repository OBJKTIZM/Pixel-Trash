import * as THREE from "three";

// Electric kettle, found junk: off its power base, flip lid stuck half open,
// limescale crusted in the spout, plastic yellowed. Metres, Y up, spout to +Z.

const SIDES = 12;

// ---------- texture atlas (512): body | dark plastic / lid | base ----------
function makeTexture() {
  const S = 512;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // top-left: body (u 0 front -> 1 back, mirrored), canvas y 0..256 (v 1 at top)
  let grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, "#e3d6a2");
  grad.addColorStop(0.55, "#dccd92");
  grad.addColorStop(1, "#c8b57c");
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  // brown grime near the foot, as found
  grad = g.createLinearGradient(0, 160, 0, 256);
  grad.addColorStop(0, "rgba(90,60,25,0)");
  grad.addColorStop(1, "rgba(90,60,25,0.55)");
  g.fillStyle = grad;
  g.fillRect(0, 160, 256, 96);
  // dark foot band (the very bottom ring)
  g.fillStyle = "#3b3a37";
  g.fillRect(0, 238, 256, 18);
  // streaks and blotches of yellowing
  for (let i = 0; i < 70; i++) {
    g.fillStyle = `rgba(${150 + rnd() * 40},${110 + rnd() * 30},40,${0.05 + rnd() * 0.1})`;
    g.fillRect(rnd() * 256, rnd() * 200, 3 + rnd() * 10, 20 + rnd() * 60);
  }
  // water-level window at the side (u about 0.5 -> x 128)
  g.fillStyle = "#4b4338";
  g.fillRect(116, 60, 24, 150);
  g.fillStyle = "rgba(230,225,205,0.5)";
  g.fillRect(118, 140, 20, 70); // scale inside window
  g.fillStyle = "#e9e2c4";
  for (let i = 0; i < 6; i++) g.fillRect(104, 70 + i * 24, 12, 3); // level ticks
  // a printed band, invented: dark stripe above the window ticks
  g.fillStyle = "#8c7a45";
  g.fillRect(0, 36, 256, 8);
  // limescale crust at the spout: front (u near 0), top
  for (let i = 0; i < 420; i++) {
    const x = Math.abs(rnd() - rnd()) * 60;
    const y = rnd() * rnd() * 80;
    const sh = 150 + rnd() * 60;
    g.fillStyle = `rgba(${sh + 40},${sh + 25},${sh - 10},${0.55 + rnd() * 0.45})`;
    g.fillRect(x, y, 2 + rnd() * 6, 2 + rnd() * 5);
  }
  // soft scale stain down from the spout
  grad = g.createLinearGradient(0, 40, 0, 110);
  grad.addColorStop(0, "rgba(235,228,200,0.6)");
  grad.addColorStop(1, "rgba(235,228,200,0)");
  g.fillStyle = grad;
  g.fillRect(0, 40, 50, 70);
  // scuffs
  g.strokeStyle = "rgba(70,55,30,0.5)";
  g.lineWidth = 1;
  for (let i = 0; i < 14; i++) {
    g.beginPath();
    const x = rnd() * 256, y = rnd() * 220;
    g.moveTo(x, y);
    g.lineTo(x + rnd() * 24 - 12, y + rnd() * 24 - 12);
    g.stroke();
  }

  // top-right: dark plastic (handle, interior), canvas x 256..512, y 0..256
  g.fillStyle = "#33312f";
  g.fillRect(256, 0, 256, 256);
  for (let i = 0; i < 90; i++) {
    g.fillStyle = `rgba(${90 + rnd() * 60},${88 + rnd() * 50},${80 + rnd() * 40},${0.06 + rnd() * 0.12})`;
    g.fillRect(256 + rnd() * 256, rnd() * 256, 2 + rnd() * 14, 2 + rnd() * 6);
  }
  // power switch patch on the handle top (v high, u 0.5-0.6)
  g.fillStyle = "#9a5a3c";
  g.fillRect(256, 218, 256, 14);
  g.fillStyle = "#5a5651";
  g.fillRect(256, 236, 256, 3);
  // dried limescale floor of the inside: a pale crusty patch in the middle
  g.fillStyle = "#6e6757";
  g.fillRect(256 + 128, 128, 126, 126);
  for (let i = 0; i < 160; i++) {
    g.fillStyle = `rgba(${200 + rnd() * 40},${190 + rnd() * 40},${150 + rnd() * 40},${0.3 + rnd() * 0.4})`;
    g.beginPath();
    g.arc(256 + 130 + rnd() * 120, 130 + rnd() * 120, 1 + rnd() * 5, 0, 7);
    g.fill();
  }

  // bottom-left: lid, planar top view centred (128,384) radius ~120
  g.fillStyle = "#d3bd6e";
  g.fillRect(0, 256, 256, 256);
  g.fillStyle = "#bba55c";
  g.beginPath(); g.arc(128, 384, 118, 0, 7); g.fill();
  g.fillStyle = "#d6c177";
  g.beginPath(); g.arc(128, 384, 96, 0, 7); g.fill();
  g.fillStyle = "#c2ac60";
  g.beginPath(); g.arc(128, 384, 30, 0, 7); g.fill();
  for (let i = 0; i < 140; i++) {
    const a = rnd() * 6.28, r = rnd() * 100;
    g.fillStyle = `rgba(${150 + rnd() * 50},${110 + rnd() * 30},40,${0.06 + rnd() * 0.1})`;
    g.fillRect(128 + Math.cos(a) * r, 384 + Math.sin(a) * r, 4 + rnd() * 10, 4 + rnd() * 10);
  }
  // scale spots near the front edge of the lid (+z is canvas y+)
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(235,228,200,${0.4 + rnd() * 0.5})`;
    g.beginPath(); g.arc(128 + (rnd() - 0.5) * 120, 384 + 40 + rnd() * 60, 2 + rnd() * 5, 0, 7); g.fill();
  }

  // bottom-right: underside, planar (centre (384,384)): contact ring and grime
  g.fillStyle = "#3a3835";
  g.fillRect(256, 256, 256, 256);
  g.fillStyle = "#6b6762";
  g.beginPath(); g.arc(384, 384, 70, 0, 7); g.fill();
  g.fillStyle = "#2b2a28";
  g.beginPath(); g.arc(384, 384, 50, 0, 7); g.fill();
  g.fillStyle = "#8d6a3a"; // rusty contact pin
  g.beginPath(); g.arc(384, 384, 14, 0, 7); g.fill();
  for (let i = 0; i < 60; i++) {
    g.fillStyle = `rgba(160,150,130,${0.05 + rnd() * 0.1})`;
    g.fillRect(256 + rnd() * 256, 256 + rnd() * 256, 3 + rnd() * 12, 3 + rnd() * 8);
  }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ---------- shell profile ----------
// [height, radius]
const PROFILE = [
  [0.0, 0.068],
  [0.014, 0.08],
  [0.06, 0.079],
  [0.11, 0.071],
  [0.14, 0.063],
  [0.165, 0.056],
];
const RIM_Y = 0.165;

// The spout is pulled out of the front of the same shell: front vertices of
// the upper rings slide forward, more with height.
function spoutPull(y, idx) {
  const k = idx === 0 ? 1 : Math.abs(idx) === 1 ? 0.5 : 0;
  if (!k) return 0;
  let p = 0;
  if (y > 0.1) p = 0.012 * ((y - 0.1) / 0.04);
  if (y > 0.14) p = 0.012 + 0.057 * ((y - 0.14) / 0.025);
  return p * k;
}

function ringPoint(r, y, i, pullExtra = 0) {
  const a = (i / SIDES) * Math.PI * 2;
  const idx = i === 0 ? 0 : i === 1 ? 1 : i === SIDES - 1 ? -1 : 9;
  const pull = spoutPull(y, idx);
  let x = Math.sin(a) * r;
  let z = Math.cos(a) * r;
  if (pull) {
    z += pull + pullExtra * (idx === 0 ? 1 : 0.5);
    if (Math.abs(idx) === 1) x *= 0.62;
  }
  return [x, y + (idx === 0 && y >= RIM_Y - 0.001 ? 0.004 : 0), z];
}

// u 0 at the front -> 1 at the back, mirrored, so the ring needs no seam
function uOf(i) {
  return Math.min(i, SIDES - i) / (SIDES / 2);
}

function buildGeo(positions, uvs, indices) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// body UV: u in [0,0.5]; v in [0.5,1] (top-left of atlas)
function bodyUV(i, vFrac) {
  return [0.004 + uOf(i) * 0.49, 0.5 + 0.5 * vFrac];
}

function makeBody() {
  const pos = [], uv = [], idx = [];
  const rings = PROFILE.length;
  const topY = RIM_Y;
  // side wall: use seam vertices at i = 0 .. SIDES, mirrored u means i=SIDES copy of i=0 is fine
  for (let r = 0; r < rings; r++) {
    const [y, rad] = PROFILE[r];
    for (let i = 0; i < SIDES; i++) {
      pos.push(...ringPoint(rad, y, i));
      uv.push(...bodyUV(i, y / topY));
    }
  }
  for (let r = 0; r < rings - 1; r++) {
    for (let i = 0; i < SIDES; i++) {
      const a = r * SIDES + i;
      const b = r * SIDES + ((i + 1) % SIDES);
      const c = (r + 1) * SIDES + i;
      const d = (r + 1) * SIDES + ((i + 1) % SIDES);
      idx.push(a, c, b, b, c, d);
    }
  }
  return buildGeo(pos, uv, idx);
}

// bottom disc, planar map in the bottom-right quadrant
function makeBottom() {
  const pos = [0, 0, 0], uv = [0.75, 0.25], idx = [];
  const rad = PROFILE[0][1];
  for (let i = 0; i < SIDES; i++) {
    const a = (i / SIDES) * Math.PI * 2;
    const x = Math.sin(a) * rad, z = Math.cos(a) * rad;
    pos.push(x, 0, z);
    uv.push(0.75 + (x / 0.16) * 0.47, 0.25 - (z / 0.16) * 0.47);
  }
  for (let i = 0; i < SIDES; i++) idx.push(0, 1 + i, 1 + ((i + 1) % SIDES));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

// rim: flat annulus, inner wall, floor; dark / scale interior
function makeRim() {
  const pos = [], uv = [], idx = [];
  const dark = (x, z, s) => [0.75 + (x / 0.07) * 0.17 * s, 0.72 - (z / 0.07) * 0.17 * s];
  const rimTop = PROFILE[PROFILE.length - 1][1];
  const inner = rimTop - 0.006;
  const floorY = 0.128;
  const floorR = inner - 0.004;
  const add = (p, u) => { pos.push(...p); uv.push(...u); return pos.length / 3 - 1; };
  const outer = [], inn = [], wallLo = [];
  for (let i = 0; i < SIDES; i++) {
    const po = ringPoint(rimTop, RIM_Y, i);
    outer.push(add(po, bodyUV(i, 1)));
  }
  for (let i = 0; i < SIDES; i++) {
    const p = ringPoint(inner, RIM_Y, i, -0.004);
    inn.push(add(p, dark(p[0], p[2], 1)));
  }
  for (let i = 0; i < SIDES; i++) {
    const p = ringPoint(floorR, floorY, i);
    wallLo.push(add([p[0], floorY, p[2]], dark(p[0], p[2], 1)));
  }
  const c = add([0, floorY, 0], [0.75, 0.75]);
  for (let i = 0; i < SIDES; i++) {
    const j = (i + 1) % SIDES;
    idx.push(outer[i], inn[i], outer[j], outer[j], inn[i], inn[j]); // annulus
    idx.push(inn[i], wallLo[i], inn[j], inn[j], wallLo[i], wallLo[j]); // wall
    idx.push(c, wallLo[j], wallLo[i]); // floor
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

// flip lid, built around the hinge: local z 0 is the hinge, lid centre at +R
function makeLid() {
  const R = 0.053;
  const pos = [], uv = [], idx = [];
  const lu = (x, z) => [0.25 + (x / 0.125) * 0.47, 0.25 - ((z - R) / 0.125) * 0.47];
  const add = (p) => { pos.push(...p); uv.push(...lu(p[0], p[2])); return pos.length / 3 - 1; };
  const lo = [], hi = [];
  for (let i = 0; i < SIDES; i++) {
    const a = (i / SIDES) * Math.PI * 2;
    lo.push(add([Math.sin(a) * R, 0, R + Math.cos(a) * R]));
  }
  for (let i = 0; i < SIDES; i++) {
    const a = (i / SIDES) * Math.PI * 2;
    hi.push(add([Math.sin(a) * R * 0.86, 0.011, R + Math.cos(a) * R * 0.86]));
  }
  const top = add([0, 0.017, R]);
  for (let i = 0; i < SIDES; i++) {
    const j = (i + 1) % SIDES;
    idx.push(lo[i], hi[i], lo[j], lo[j], hi[i], hi[j]);
    idx.push(top, hi[j], hi[i]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

// handle: one loop, a rectangular strap, growing out of the back near the top
// and re-entering low down
function makeHandle() {
  const path = [
    [-0.062, 0.145],
    [-0.086, 0.198],
    [-0.102, 0.188],
    [-0.1, 0.135],
    [-0.092, 0.095],
    [-0.074, 0.075],
  ]; // [z, y]
  const w = 0.026, t = 0.014;
  const pos = [], uv = [], idx = [];
  const n = path.length;
  for (let k = 0; k < n; k++) {
    const p0 = path[Math.max(0, k - 1)], p1 = path[Math.min(n - 1, k + 1)];
    let tz = p1[0] - p0[0], ty = p1[1] - p0[1];
    const L = Math.hypot(tz, ty);
    tz /= L; ty /= L;
    // normal to the tangent, pointing outward of the loop
    const nz = -ty, ny = tz; // rotate 90 degrees
    const [pz, py] = path[k];
    // taper: slimmer where it joins the shell
    const s = k === 0 || k === n - 1 ? 0.75 : 1;
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    const v = k / (n - 1);
    corners.forEach(([cx, cn], j) => {
      pos.push(cx * w * 0.5 * s, py + ny * cn * t * 0.5, pz + nz * cn * t * 0.5);
      uv.push(0.52 + (j / 4) * 0.44, 0.52 + v * 0.44);
    });
  }
  for (let k = 0; k < n - 1; k++) {
    for (let j = 0; j < 4; j++) {
      const a = k * 4 + j, b = k * 4 + ((j + 1) % 4);
      const c = (k + 1) * 4 + j, d = (k + 1) * 4 + ((j + 1) % 4);
      idx.push(a, b, c, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

export default function make() {
  const tex = makeTexture();
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.62,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const group = new THREE.Group();
  group.name = "electric kettle";
  group.add(new THREE.Mesh(makeBody(), mat));
  group.add(new THREE.Mesh(makeBottom(), mat));
  group.add(new THREE.Mesh(makeRim(), mat));
  group.add(new THREE.Mesh(makeHandle(), mat));

  // flip lid, hinged at the back of the rim, stuck about 32 degrees open
  const lid = new THREE.Mesh(makeLid(), mat);
  lid.position.set(0, RIM_Y + 0.003, -PROFILE[PROFILE.length - 1][1] + 0.002);
  lid.rotation.x = -0.56;
  group.add(lid);

  return group;
}
