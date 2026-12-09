import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Rotary phone, real size in metres. Front faces +Z, origin on the ground under the middle.
// One 512 px atlas: the dial plate is drawn in the top-left 256 px, the rest is white
// and coloured per vertex.

function atlas() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, 512, 512);

  // dial plate, 256 x 256 at top-left
  const cx = 128, cy = 128;
  g.fillStyle = "#1b1b1b";
  g.beginPath(); g.arc(cx, cy, 128, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#e9e1c8"; // cream finger plate
  g.beginPath(); g.arc(cx, cy, 122, 0, Math.PI * 2); g.fill();
  // ring edge
  g.strokeStyle = "#9d9578"; g.lineWidth = 3;
  g.beginPath(); g.arc(cx, cy, 120, 0, Math.PI * 2); g.stroke();
  // ten finger holes, 30 degrees apart, gap at lower right
  g.font = "bold 22px sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];
  digits.forEach((d, i) => {
    const a = ((30 + i * 30) * Math.PI) / 180;
    const x = cx + 88 * Math.cos(a), y = cy - 88 * Math.sin(a);
    g.fillStyle = "#151515";
    g.beginPath(); g.arc(x, y, 19, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#e9e1c8";
    g.fillText(String(d), x, y + 1);
  });
  // centre card
  g.fillStyle = "#2a2a2a";
  g.beginPath(); g.arc(cx, cy, 46, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#e9e1c8";
  g.beginPath(); g.arc(cx, cy, 38, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#222";
  g.font = "bold 15px sans-serif";
  g.fillText("CALL", cx, cy - 8);
  g.font = "bold 13px sans-serif";
  g.fillText("555-0142", cx, cy + 10);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const WHITE_UV = [0.9, 0.2];

// prepare a geometry: non-indexed, with uv in the white area and a flat colour
function part(geo, hex) {
  let g = geo.index ? geo.toNonIndexed() : geo;
  const n = g.attributes.position.count;
  const uv = new Float32Array(n * 2);
  const col = new Float32Array(n * 3);
  const c = new THREE.Color(hex);
  for (let i = 0; i < n; i++) {
    uv[i * 2] = WHITE_UV[0]; uv[i * 2 + 1] = WHITE_UV[1];
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  if (!g.attributes.normal) g.computeVertexNormals();
  for (const k of Object.keys(g.attributes)) {
    if (!["position", "normal", "uv", "color"].includes(k)) g.deleteAttribute(k);
  }
  return g;
}

export default function make() {
  const RED = 0xa3231c;
  const DARK = 0x1c1c1c;
  const STEEL = 0x8c8f93;

  const parts = [];

  // --- body: one extruded profile (z, y), 0.22 wide ---
  const s = new THREE.Shape();
  s.moveTo(-0.105, 0);
  s.lineTo(0.105, 0);
  s.lineTo(0.105, 0.02);
  s.lineTo(0.04, 0.085);
  s.lineTo(-0.05, 0.095);
  s.lineTo(-0.105, 0.06);
  s.closePath();
  const body = new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: false });
  body.rotateY(-Math.PI / 2); // shape x -> world z, depth -> world -x
  body.translate(0.11, 0, 0);
  parts.push(part(body, RED));

  // --- dial on the sloped front ---
  const dz = 0.0725, dy = 0.0525; // middle of the slope
  const nz = Math.SQRT1_2, ny = Math.SQRT1_2; // slope normal

  const rim = new THREE.CylinderGeometry(0.041, 0.041, 0.012, 16, 1, true);
  rim.rotateX(Math.PI / 4);
  rim.translate(0, dy + ny * 0.006, dz + nz * 0.006);
  parts.push(part(rim, STEEL));

  const disc = new THREE.CircleGeometry(0.039, 16);
  const uv = disc.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * 0.5, 0.5 + uv.getY(i) * 0.5);
  }
  disc.rotateX(-Math.PI / 4);
  disc.translate(0, dy + ny * 0.0125, dz + nz * 0.0125);
  const discG = disc.toNonIndexed();
  const dn = discG.attributes.position.count;
  const dcol = new Float32Array(dn * 3).fill(1);
  discG.setAttribute("color", new THREE.BufferAttribute(dcol, 3));
  parts.push(discG);

  // finger stop at the lower right of the plate
  const stop = new THREE.BoxGeometry(0.005, 0.016, 0.006);
  const sa = (-30 * Math.PI) / 180;
  stop.rotateZ(sa - Math.PI / 2);
  stop.translate(0.04 * Math.cos(sa), 0.04 * Math.sin(sa), 0.012);
  stop.rotateX(-Math.PI / 4);
  stop.translate(0, dy, dz);
  parts.push(part(stop, STEEL));

  // --- cradle pillars ---
  for (const sx of [-1, 1]) {
    const p = new THREE.BoxGeometry(0.034, 0.02, 0.05);
    p.translate(sx * 0.082, 0.094, -0.005);
    parts.push(part(p, DARK));
  }

  // --- handset: handle and two cups ---
  const handle = new THREE.BoxGeometry(0.16, 0.022, 0.028);
  handle.translate(0, 0.147, -0.005);
  parts.push(part(handle, RED));
  for (const sx of [-1, 1]) {
    const cup = new THREE.CylinderGeometry(0.032, 0.027, 0.04, 10);
    cup.translate(sx * 0.082, 0.122, -0.005);
    parts.push(part(cup, RED));
    // little dark insert on the underside shows as a darker ring
  }

  // --- handset cord, down the left side to the body ---
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.112, 0.122, -0.005),
    new THREE.Vector3(-0.14, 0.09, 0.0),
    new THREE.Vector3(-0.145, 0.05, 0.01),
    new THREE.Vector3(-0.112, 0.03, 0.02),
  ]);
  const cord = new THREE.TubeGeometry(curve, 8, 0.004, 3, false);
  parts.push(part(cord, DARK));

  const merged = mergeGeometries(parts, false);
  const mat = new THREE.MeshStandardMaterial({
    map: atlas(),
    vertexColors: true,
    roughness: 0.35,
    metalness: 0.05,
  });
  const mesh = new THREE.Mesh(merged, mat);
  const group = new THREE.Group();
  group.name = "rotary phone";
  group.add(mesh);
  return group;
}
