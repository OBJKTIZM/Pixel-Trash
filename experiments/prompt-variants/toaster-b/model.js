import * as THREE from "three";

// Two-slice toaster, about 0.30 x 0.17 x 0.19 m (bread pops up to 0.25 m).
// Atlas 512x512: top half brushed steel, bottom-left toast face, bottom-right dial print.
function makeAtlas() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  // steel: soft vertical reflection bands plus brushed streaks
  const grad = g.createLinearGradient(0, 0, 512, 0);
  [[0, "#9ea3a8"], [0.18, "#e4e7ea"], [0.32, "#b9bec3"], [0.5, "#f0f2f4"], [0.68, "#aeb3b8"], [0.85, "#dfe2e5"], [1, "#9a9fa4"]]
    .forEach(([t, col]) => grad.addColorStop(t, col));
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 256);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 700; i++) {
    const y = rnd() * 256, x = rnd() * 512, l = 40 + rnd() * 200;
    g.strokeStyle = rnd() > 0.5 ? "rgba(255,255,255,0.10)" : "rgba(60,65,70,0.10)";
    g.lineWidth = 1;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y); g.stroke();
  }
  // a few scuffs and a dull patch near the bottom of the steel
  g.fillStyle = "rgba(90,80,70,0.18)";
  g.fillRect(0, 215, 512, 41);
  // toast face (bottom-left 256x256; canvas y down, v up so this is v 0..0.5)
  const bx = 0, by = 256;
  g.fillStyle = "#6a3f1c"; g.fillRect(bx, by, 256, 256); // crust everywhere
  // slice outline in texture space: x -0.07..0.07 -> 0..256 ; y 0..0.09 -> 256 (bottom) .. up
  const sx = (x) => (x + 0.07) / 0.14 * 256;
  const sy = (y) => 512 - y / 0.14 * 256;
  const pts = [[-0.055, 0], [-0.055, 0.04], [-0.064, 0.05], [-0.062, 0.065], [-0.045, 0.078], [0, 0.082], [0.045, 0.078], [0.062, 0.065], [0.064, 0.05], [0.055, 0.04], [0.055, 0]];
  const path = (k) => {
    g.beginPath();
    pts.forEach(([x, y], i) => {
      const px = sx(x * k), py = sy((y - 0.041) * k + 0.041);
      i ? g.lineTo(px, py) : g.moveTo(px, py);
    });
    g.closePath();
  };
  path(1); g.fillStyle = "#a8692f"; g.fill();
  path(0.86); g.fillStyle = "#d9a55b"; g.fill();
  path(0.7); g.fillStyle = "#c98f44"; g.fill();
  for (let i = 0; i < 300; i++) {
    g.fillStyle = `rgba(110,60,20,${0.1 + rnd() * 0.15})`;
    g.fillRect(40 + rnd() * 176, 256 + 60 + rnd() * 150, 2 + rnd() * 3, 2 + rnd() * 3);
  }
  // dial print (bottom-right 256x256): black plate with doser ticks
  g.fillStyle = "#17181a"; g.fillRect(256, 256, 256, 256);
  g.save(); g.translate(384, 384);
  g.strokeStyle = "#e8e8e0"; g.lineWidth = 6; g.lineCap = "round";
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (0.75 + 1.5 * i / 6) + Math.PI / 2 * 0; // sweep over lower-left to lower-right
    const r1 = 80, r2 = i % 3 === 0 ? 108 : 98;
    g.beginPath(); g.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); g.lineTo(Math.cos(a) * r2, Math.sin(a) * r2); g.stroke();
  }
  g.restore();
  // knob top: pointer on a dark cap in the middle region reused (same area, small radius)
  g.fillStyle = "#2a2b2e"; g.beginPath(); g.arc(384, 384, 60, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#e84a2f"; g.lineWidth = 10; g.lineCap = "round";
  g.beginPath(); g.moveTo(384, 384); g.lineTo(384, 340); g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function roundedRect(w, d, r, seg = 2) {
  const s = new THREE.Shape();
  const x = w / 2, y = d / 2;
  const arc = (cx, cy, a0) => s.absarc(cx, cy, r, a0, a0 + Math.PI / 2, false);
  s.moveTo(x, -y + r);
  arc(x - r, y - r, 0);
  arc(-x + r, y - r, Math.PI / 2);
  arc(-x + r, -y + r, Math.PI);
  arc(x - r, -y + r, Math.PI * 1.5);
  return s;
}

// Extrude a plan shape straight up from y0, drop downward faces (and optionally upward ones)
function prism(shape, y0, h, { dropTop = false } = {}) {
  const geo = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: 2 });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, y0, 0);
  return filter(geo, (n) => n.y < -0.5 || (dropTop && n.y > 0.5));
}

// remove triangles whose normal satisfies drop(); returns non-indexed geometry
function filter(geo, drop) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const p = g.attributes.position, nrm = g.attributes.normal;
  const keep = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    n.subVectors(c, b).cross(new THREE.Vector3().subVectors(a, b)).normalize();
    if (!drop(n)) keep.push(i, i + 1, i + 2);
  }
  const out = new THREE.BufferGeometry();
  const pos = [], nor = [];
  for (const i of keep) {
    pos.push(p.getX(i), p.getY(i), p.getZ(i));
    nor.push(nrm.getX(i), nrm.getY(i), nrm.getZ(i));
  }
  out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  return out;
}

// planar UVs into an atlas rectangle; fn(x,y,z,n) -> [u,v] in 0..1
function uvs(geo, fn) {
  const p = geo.attributes.position, nr = geo.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const [u, v] = fn(p.getX(i), p.getY(i), p.getZ(i), new THREE.Vector3(nr.getX(i), nr.getY(i), nr.getZ(i)));
    uv[i * 2] = u; uv[i * 2 + 1] = v;
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return geo;
}

// steel region: u 0..1, v 0.5..1
const steelUV = (x, y, z, n) => {
  const ax = Math.abs(n.x), az = Math.abs(n.z);
  if (n.y > 0.5) return [0.5 + x * 0.6, 0.75 + z * 0.6];
  const h = ax > az ? z / 0.17 : x / 0.3;
  return [0.5 + h * 0.5, 0.5 + 0.5 * (y / 0.2)];
};
const solid = (u, v) => () => [u, v];

export default function make() {
  const tex = makeAtlas();
  const steel = new THREE.MeshStandardMaterial({ map: tex, metalness: 0.55, roughness: 0.38 });
  const black = new THREE.MeshStandardMaterial({ color: 0x1d1e21, metalness: 0.0, roughness: 0.55 });
  const slotMat = new THREE.MeshStandardMaterial({ color: 0x070707, metalness: 0.0, roughness: 0.9 });
  const mapped = new THREE.MeshStandardMaterial({ map: tex, metalness: 0.0, roughness: 0.6 });
  const red = new THREE.MeshStandardMaterial({ color: 0xc8402a, metalness: 0.0, roughness: 0.5 });

  const grp = new THREE.Group();
  const add = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; grp.add(m); return m; };

  const W = 0.30, D = 0.17;
  const baseH = 0.02, bodyTop = 0.175, plateTop = 0.19;

  // black plinth, a little wider than the body
  add(uvs(prism(roundedRect(W + 0.012, D + 0.012, 0.035), 0, baseH), solid(0.53, 0.05)), red, "base");

  // steel body, open top and bottom (the plate and plinth close it)
  add(uvs(prism(roundedRect(W, D, 0.032), baseH, bodyTop - baseH, { dropTop: true }), steelUV), steel, "body");

  // black top plate with two slots
  const plate = roundedRect(W - 0.004, D - 0.004, 0.03);
  [0.034, -0.034].forEach((z) => {
    const h = new THREE.Path();
    const sx = 0.11, sz = 0.009;
    h.moveTo(-sx, -sz + z); h.lineTo(-sx, sz + z); h.lineTo(sx, sz + z); h.lineTo(sx, -sz + z); h.closePath();
    plate.holes.push(h);
  });
  add(uvs(prism(plate, bodyTop, plateTop - bodyTop), solid(0.53, 0.05)), red, "plate");

  // dark floor of the slots
  const floor = new THREE.PlaneGeometry(0.23, 0.08);
  floor.rotateX(-Math.PI / 2); floor.translate(0, bodyTop + 0.001, 0);
  add(floor, slotMat, "slots");

  // a slice popped up in the front slot
  const sh = new THREE.Shape();
  const pts = [[-0.055, 0], [-0.055, 0.04], [-0.064, 0.05], [-0.062, 0.065], [-0.045, 0.078], [0, 0.082], [0.045, 0.078], [0.062, 0.065], [0.064, 0.05], [0.055, 0.04], [0.055, 0]];
  pts.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
  const bread = new THREE.ExtrudeGeometry(sh, { depth: 0.012, bevelEnabled: false });
  bread.translate(-0.005, bodyTop + 0.012, 0.034 - 0.006);
  bread.translate(0.005, 0, 0);
  uvs(bread, (x, y, z, n) => Math.abs(n.z) > 0.5
    ? [(x + 0.07) / 0.14 * 0.5, (y - bodyTop - 0.012) / 0.14 * 0.5]
    : [0.02, 0.02]);
  add(bread, mapped, "toast");

  // dial plate and knob on the front, right
  const dx = 0.095, dy = 0.1, fz = D / 2;
  const plateD = new THREE.CircleGeometry(0.03, 8);
  uvs(plateD, (x, y) => [0.75 + x / 0.06 * 0.5 * 0.99, 0.25 + y / 0.06 * 0.5 * 0.99]);
  plateD.translate(dx, dy, fz + 0.0015);
  add(plateD, mapped, "dial plate");
  let knob = new THREE.CylinderGeometry(0.014, 0.016, 0.016, 8, 1);
  knob.rotateX(Math.PI / 2);
  knob.translate(dx, dy, fz + 0.008);
  knob = filter(knob, (n) => n.z < -0.9);
  uvs(knob, (x, y, z, n) => n.z > 0.5
    ? [0.75 + (x - dx) / 0.028 * 0.12 * 1, 0.25 + (y - dy) / 0.028 * 0.12]
    : [0.75 + 0.45 * 0.5, 0.25 - 0.2]);
  add(knob, mapped, "knob");

  // cancel button, front left
  let btn = new THREE.BoxGeometry(0.05, 0.018, 0.01);
  btn.translate(-0.095, 0.1, fz + 0.005);
  btn = filter(btn, (n) => n.z < -0.5);
  add(uvs(btn, solid(0.53, 0.05)), black, "button");

  // lever track and lever on the right end
  const track = new THREE.PlaneGeometry(0.016, 0.1);
  track.rotateY(Math.PI / 2); track.translate(W / 2 + 0.0015, 0.105, 0);
  add(track, slotMat, "lever track");
  let lever = new THREE.BoxGeometry(0.022, 0.026, 0.02);
  lever.translate(W / 2 + 0.011, 0.14, 0);
  lever = filter(lever, (n) => n.x < -0.5 || n.y < -0.5);
  add(lever, black, "lever");

  // cord stub at the back
  const cord = new THREE.CylinderGeometry(0.0055, 0.0055, 0.05, 6, 1, true);
  cord.rotateX(Math.PI / 2); cord.translate(-0.07, 0.014, -D / 2 - 0.02);
  add(cord, black, "cord");

  return grp;
}
