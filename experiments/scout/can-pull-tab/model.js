import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Can pull-tab (stay-on tab): ~33 x 20 mm, 0.8 mm aluminium, ring end curled up a little.
// Units: millimetres in the tables below, scaled to metres at the end.

const MM = 0.001;
const T = 0.8; // thickness

// Outline, ring end at -X, nose at +X (x, z in mm)
function outline() {
  const pts = [];
  const cx = -7, r = 10;
  for (let a = 90; a <= 270; a += 30) {
    const t = (a * Math.PI) / 180;
    pts.push([cx + Math.cos(t) * r, Math.sin(t) * r]); // (-7,10) ... (-7,-10)
  }
  pts.push([3, -8.6], [11, -6.2], [15.5, -2.6], [15.5, 2.6], [11, 6.2], [3, 8.6]);
  return pts;
}

// Finger hole, oval
function hole() {
  const pts = [];
  const n = 9;
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    pts.push([-8.5 + Math.cos(t) * 6.2, Math.sin(t) * 4.2]);
  }
  return pts;
}

// How far the ring end curls up off the ground (mm) at a given x
function lift(x) {
  if (x > -1) return 0;
  const k = (-1 - x) / 16;
  return k * k * 3.2 + k * 0.5;
}

// Texture maps top-down: x in [-18,18] -> u, z in [-11,11] -> v
function mapUV(geo) {
  const p = geo.attributes.position;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    uv[i * 2] = (p.getX(i) / MM + 18) / 36;
    uv[i * 2 + 1] = 1 - (p.getZ(i) / MM + 11) / 22;
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
}

function makeTexture() {
  const W = 128, H = 64;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d");
  const px = (x) => ((x + 18) / 36) * W;
  const pz = (z) => ((z + 11) / 22) * H;

  // seeded random so the texture is the same every time
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);

  // brushed aluminium, a little darker toward the nose
  const grad = g.createLinearGradient(0, 0, W, 0);
  grad.addColorStop(0, "#c4c6c6");
  grad.addColorStop(0.5, "#a9acad");
  grad.addColorStop(1, "#8f9294");
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
  // fine brushing along the length
  for (let i = 0; i < 90; i++) {
    const y = rnd() * H;
    g.fillStyle = rnd() < 0.5 ? "rgba(255,255,255,0.10)" : "rgba(40,45,50,0.10)";
    g.fillRect(0, y, W, 1);
  }

  // outline path helper
  const path = (pts) => {
    g.beginPath();
    pts.forEach(([x, z], i) => (i ? g.lineTo(px(x), pz(z)) : g.moveTo(px(x), pz(z))));
    g.closePath();
  };

  // pressed stiffening rim: dark groove then a light edge, inside the outline
  const o = outline();
  g.save();
  g.translate(px(-1), pz(0));
  g.scale(0.88, 0.8);
  g.translate(-px(-1), -pz(0));
  path(o);
  g.lineWidth = 2.2;
  g.strokeStyle = "rgba(55,60,65,0.55)";
  g.stroke();
  g.lineWidth = 1;
  g.strokeStyle = "rgba(255,255,255,0.45)";
  g.translate(0.8, 0.8);
  g.stroke();
  g.restore();

  // rivet recess (the rivet dome sits in it)
  g.fillStyle = "#2f3234";
  g.beginPath();
  g.ellipse(px(2), pz(0), 12, 12, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "rgba(255,255,255,0.5)";
  g.lineWidth = 1.2;
  g.stroke();
  g.fillStyle = "#7d8083";
  g.beginPath();
  g.ellipse(px(2), pz(0), 7, 7, 0, 0, Math.PI * 2);
  g.fill();

  // lift-line crease across the tab by the rivet
  g.strokeStyle = "rgba(50,55,60,0.45)";
  g.lineWidth = 1.4;
  g.beginPath();
  g.moveTo(px(-3.2), pz(-6.6));
  g.lineTo(px(-3.2), pz(6.6));
  g.stroke();

  // leftover paint on the ring end (faded red can colour)
  g.globalAlpha = 0.35;
  g.fillStyle = "#9c2a22";
  g.beginPath();
  g.ellipse(px(-13), pz(5.5), 12, 6, 0.4, 0, Math.PI * 2);
  g.fill();
  g.globalAlpha = 1;

  // grime, rust spots, scratches
  for (let i = 0; i < 14; i++) {
    g.fillStyle = `rgba(70,55,40,${0.12 + rnd() * 0.18})`;
    g.beginPath();
    g.arc(rnd() * W, rnd() * H, 2 + rnd() * 7, 0, Math.PI * 2);
    g.fill();
  }
  for (let i = 0; i < 6; i++) {
    g.fillStyle = `rgba(150,80,40,${0.35 + rnd() * 0.3})`;
    g.beginPath();
    g.arc(70 + rnd() * 55, 8 + rnd() * 48, 1 + rnd() * 2.5, 0, Math.PI * 2);
    g.fill();
  }
  g.lineWidth = 0.6;
  for (let i = 0; i < 12; i++) {
    g.strokeStyle = "rgba(235,238,240,0.55)";
    g.beginPath();
    const x = rnd() * W, y = rnd() * H;
    g.moveTo(x, y);
    g.lineTo(x + (rnd() - 0.3) * 24, y + (rnd() - 0.5) * 8);
    g.stroke();
  }
  // dark scuffed nose
  const ng = g.createLinearGradient(px(9), 0, px(16), 0);
  ng.addColorStop(0, "rgba(40,35,30,0)");
  ng.addColorStop(1, "rgba(40,35,30,0.4)");
  g.fillStyle = ng;
  g.fillRect(px(9), 0, px(18) - px(9), H);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function make() {
  const shape = new THREE.Shape(outline().map(([x, z]) => new THREE.Vector2(x, z)));
  shape.holes.push(new THREE.Path(hole().map(([x, z]) => new THREE.Vector2(x, z)).reverse()));

  let body = new THREE.ExtrudeGeometry(shape, { depth: T, bevelEnabled: false, curveSegments: 1, steps: 1 });
  // shape (x,y) -> floor (x,z); extrusion depth -> up
  const p = body.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), d = p.getZ(i);
    p.setXYZ(i, x * MM, (d + lift(x)) * MM, -y * MM);
  }
  // flip winding because the axis swap mirrors the shape
  const idx = body.index;
  if (idx) body = body.toNonIndexed();
  {
    const q = body.attributes.position;
    for (let i = 0; i < q.count; i += 3) {
      for (let a = 0; a < 3; a++) {
        const x = q.getX(i + 1), y = q.getY(i + 1), z = q.getZ(i + 1);
        if (a === 0) {
          q.setXYZ(i + 1, q.getX(i + 2), q.getY(i + 2), q.getZ(i + 2));
          q.setXYZ(i + 2, x, y, z);
        }
      }
    }
  }
  body.deleteAttribute("normal");
  body.deleteAttribute("uv");
  body.computeVertexNormals();
  mapUV(body);

  // rivet dome (open cone, 4 sides)
  let rivet = new THREE.ConeGeometry(2.1 * MM, 1.3 * MM, 4, 1, true);
  rivet.rotateY(Math.PI / 4);
  rivet.translate(2 * MM, (T + 0.65) * MM, 0);
  rivet = rivet.toNonIndexed();
  rivet.deleteAttribute("uv");
  mapUV(rivet);

  const geo = mergeGeometries([body, rivet], false);

  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(),
    color: 0xffffff,
    metalness: 0.7,
    roughness: 0.45,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "pull-tab";

  const group = new THREE.Group();
  group.name = "can-pull-tab";
  group.add(mesh);
  return group;
}
