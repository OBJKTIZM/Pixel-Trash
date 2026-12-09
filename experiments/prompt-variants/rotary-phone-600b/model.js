import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Derelict rotary phone: faded red enamel, rust, a snapped cord.
// One 512 px atlas, four 256 px cells: A paint, B dial face, C black plastic, D cord.

const S = 512;
const CELL = {
  A: [0, 0, 256, 256],
  B: [256, 0, 512, 256],
  C: [0, 256, 256, 512],
  D: [256, 256, 512, 512],
};

function rng(seed) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  const R = rng(11);
  const blob = (x, y, r, col) => {
    g.fillStyle = col;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  };

  // ---- A: faded red enamel, grime, rust, chipped paint
  {
    const [x0, y0, x1, y1] = CELL.A;
    g.save();
    g.beginPath();
    g.rect(x0, y0, 256, 256);
    g.clip();
    g.fillStyle = "#8c2d23";
    g.fillRect(x0, y0, 256, 256);
    for (let i = 0; i < 600; i++) {
      const dark = R() < 0.5;
      blob(x0 + R() * 256, y0 + R() * 256, 2 + R() * 16,
        dark ? `rgba(60,15,10,${0.05 + R() * 0.1})` : `rgba(190,90,60,${0.04 + R() * 0.08})`);
    }
    // sun-faded top, dirt rising from the bottom
    let gr = g.createLinearGradient(0, y0, 0, y0 + 90);
    gr.addColorStop(0, "rgba(200,120,90,0.22)");
    gr.addColorStop(1, "rgba(200,120,90,0)");
    g.fillStyle = gr;
    g.fillRect(x0, y0, 256, 90);
    gr = g.createLinearGradient(0, y1 - 110, 0, y1);
    gr.addColorStop(0, "rgba(55,38,22,0)");
    gr.addColorStop(1, "rgba(55,38,22,0.78)");
    g.fillStyle = gr;
    g.fillRect(x0, y1 - 110, 256, 110);
    // rain streaks
    for (let i = 0; i < 45; i++) {
      const x = x0 + R() * 256, y = y0 + R() * 120, l = 30 + R() * 110;
      g.fillStyle = `rgba(40,28,18,${0.08 + R() * 0.14})`;
      g.fillRect(x, y, 1 + R() * 2, l);
    }
    // rust patches
    for (let i = 0; i < 26; i++) {
      const x = x0 + R() * 256, y = y1 - R() * R() * 200, r = 4 + R() * 12;
      blob(x, y, r, "rgba(125,62,26,0.75)");
      blob(x + 2, y + 1, r * 0.55, "rgba(170,90,36,0.8)");
    }
    // chips down to dark metal
    for (let i = 0; i < 40; i++) {
      const x = x0 + R() * 256, y = y0 + R() * 256;
      g.fillStyle = R() < 0.5 ? "#2b2420" : "#6d3b20";
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 5; k++) g.lineTo(x + (R() - 0.5) * 18, y + (R() - 0.5) * 12);
      g.closePath();
      g.fill();
    }
    // scratches and a crack
    g.strokeStyle = "rgba(235,200,170,0.35)";
    g.lineWidth = 1;
    for (let i = 0; i < 30; i++) {
      const x = x0 + R() * 256, y = y0 + R() * 256;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (R() - 0.5) * 50, y + (R() - 0.5) * 20);
      g.stroke();
    }
    g.strokeStyle = "rgba(20,10,8,0.85)";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x0 + 150, y0 + 40);
    g.lineTo(x0 + 162, y0 + 80);
    g.lineTo(x0 + 150, y0 + 110);
    g.lineTo(x0 + 168, y0 + 160);
    g.stroke();
    g.restore();
  }

  // ---- B: dial face (circle inscribed in the cell, up is up)
  {
    const [x0, y0] = CELL.B;
    const cx = x0 + 128, cy = y0 + 128;
    g.fillStyle = "#1c1b1a";
    g.fillRect(x0, y0, 256, 256);
    // bezel
    blob(cx, cy, 127, "#2a2826");
    // number ring behind the wheel
    blob(cx, cy, 112, "#d9d2bb");
    // wheel plate, tarnished aluminium
    blob(cx, cy, 104, "#9b9a90");
    blob(cx, cy, 100, "#aeada2");
    // finger holes show the number plate behind
    for (let k = 1; k <= 10; k++) {
      const a = ((50 + (k - 1) * 30) * Math.PI) / 180;
      const hx = cx + Math.cos(a) * 74, hy = cy - Math.sin(a) * 74;
      blob(hx, hy, 17, "#2a2826");
      blob(hx, hy, 15, "#d9d2bb");
      g.fillStyle = "#222";
      g.font = "bold 20px sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(String(k % 10), hx, hy + 1);
    }
    // centre card
    blob(cx, cy, 34, "#8c8b82");
    blob(cx, cy, 30, "#d9d2bb");
    g.fillStyle = "#555";
    for (let i = 0; i < 5; i++) g.fillRect(cx - 22, cy - 13 + i * 6, 44 - (i === 4 ? 14 : 0), 2);
    // grime and scratches on the wheel
    for (let i = 0; i < 260; i++) {
      const a = R() * 6.283, d = 40 + R() * 62;
      blob(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1 + R() * 6,
        `rgba(40,30,20,${0.04 + R() * 0.12})`);
    }
    g.strokeStyle = "rgba(255,255,255,0.18)";
    for (let i = 0; i < 22; i++) {
      const a = R() * 6.283, d = 20 + R() * 85;
      g.beginPath();
      g.arc(cx, cy, d, a, a + R() * 1.5);
      g.stroke();
    }
    // rust bloom lower left
    blob(cx - 62, cy + 70, 22, "rgba(130,64,26,0.55)");
    blob(cx - 40, cy + 92, 14, "rgba(130,64,26,0.55)");
  }

  // ---- C: black plastic, dusty
  {
    const [x0, y0] = CELL.C;
    g.fillStyle = "#1e1d1b";
    g.fillRect(x0, y0, 256, 256);
    for (let i = 0; i < 400; i++) {
      blob(x0 + R() * 256, y0 + R() * 256, 1 + R() * 9,
        R() < 0.5 ? `rgba(120,118,110,${0.04 + R() * 0.08})` : `rgba(0,0,0,${0.1 + R() * 0.2})`);
    }
    g.strokeStyle = "rgba(160,155,140,0.3)";
    for (let i = 0; i < 20; i++) {
      const x = x0 + R() * 256, y = y0 + R() * 256;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (R() - 0.5) * 40, y + (R() - 0.5) * 16);
      g.stroke();
    }
  }

  // ---- D: cord, a coil of light and dark bands along its length
  {
    const [x0, y0] = CELL.D;
    g.fillStyle = "#181716";
    g.fillRect(x0, y0, 256, 256);
    for (let x = 0; x < 256; x += 8) {
      g.fillStyle = "#2f2d2a";
      g.fillRect(x0 + x, y0, 4, 256);
      g.fillStyle = "#0c0c0b";
      g.fillRect(x0 + x + 5, y0, 1, 256);
    }
    for (let i = 0; i < 120; i++) {
      blob(x0 + R() * 256, y0 + R() * 256, 1 + R() * 5, `rgba(110,90,60,${0.05 + R() * 0.12})`);
    }
  }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// Put a geometry's UVs inside one atlas cell (with a small inset).
function cell(geom, key) {
  const [x0, y0, x1, y1] = CELL[key];
  const uv = geom.attributes.uv;
  const ins = 3;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    uv.setXY(
      i,
      (x0 + ins + u * (x1 - x0 - 2 * ins)) / S,
      (S - y1 + ins + v * (y1 - y0 - 2 * ins)) / S
    );
  }
  return geom;
}

// Lofted body: rings of an ellipse, each with its own height, size and z shift.
function loft(rings, N) {
  const pos = [], uv = [], idx = [];
  rings.forEach((r, i) => {
    for (let k = 0; k <= N; k++) {
      const a = (k / N) * Math.PI * 2;
      pos.push(Math.sin(a) * r.rx, r.y, r.zc + Math.cos(a) * r.rz);
      uv.push(k / N, i / (rings.length - 1));
    }
  });
  for (let i = 0; i < rings.length - 1; i++) {
    for (let k = 0; k < N; k++) {
      const a = i * (N + 1) + k, b = a + N + 1;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // flat lid on the top ring, with its own vertices
  const top = rings[rings.length - 1];
  const lp = [top.zc * 0 , 0], lu = [];
  const cp = [0, top.y, top.zc], cuv = [0.5, 0.5];
  const lidPos = [...cp], lidUv = [...cuv], lidIdx = [];
  for (let k = 0; k <= N; k++) {
    const a = (k / N) * Math.PI * 2;
    lidPos.push(Math.sin(a) * top.rx, top.y, top.zc + Math.cos(a) * top.rz);
    lidUv.push(0.5 + Math.sin(a) * 0.5, 0.5 + Math.cos(a) * 0.5);
  }
  for (let k = 0; k < N; k++) lidIdx.push(0, 1 + k, 2 + k);
  const lid = new THREE.BufferGeometry();
  lid.setAttribute("position", new THREE.Float32BufferAttribute(lidPos, 3));
  lid.setAttribute("uv", new THREE.Float32BufferAttribute(lidUv, 2));
  lid.setIndex(lidIdx);
  lid.computeVertexNormals();
  return [g, lid];
}

// A cylinder (or cone) from point p0 to point p1.
function cylBetween(p0, p1, r0, r1, seg) {
  const a = new THREE.Vector3(...p0), b = new THREE.Vector3(...p1);
  const dir = b.clone().sub(a);
  const g = new THREE.CylinderGeometry(r1, r0, dir.length(), seg, 1);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
  const m = a.clone().add(b).multiplyScalar(0.5);
  g.translate(m.x, m.y, m.z);
  return g;
}

export default function make() {
  const parts = [];
  const add = (g, key) => {
    cell(g, key);
    parts.push(g.index ? g.toNonIndexed() : g);
  };

  // ---- body: lip, chamfer, flank, then the sloped front up to a flat shelf
  const rings = [
    { y: 0.0, rx: 0.125, rz: 0.108, zc: 0 },
    { y: 0.012, rx: 0.123, rz: 0.106, zc: 0 },
    { y: 0.015, rx: 0.114, rz: 0.098, zc: -0.003 },
    { y: 0.035, rx: 0.112, rz: 0.095, zc: -0.003 },
    { y: 0.095, rx: 0.1, rz: 0.055, zc: -0.035 },
  ];
  const [side, lid] = loft(rings, 12);
  add(side, "A");
  add(lid, "A");

  // ---- dial: tilted to the front slope
  const phi = Math.atan2(0.072, 0.06);
  const dm = new THREE.Object3D();
  dm.position.set(0, 0.062, 0.059);
  dm.rotation.x = -phi;
  dm.updateMatrix();
  const dialPart = (g, key, z) => {
    g.translate(0, 0, z);
    g.applyMatrix4(dm.matrix);
    add(g, key);
  };
  dialPart(new THREE.CircleGeometry(0.04, 16), "B", 0.004);
  {
    // rim: a ring standing out around the wheel
    const rim = new THREE.CylinderGeometry(0.044, 0.044, 0.012, 16, 1, true);
    rim.rotateX(Math.PI / 2);
    dialPart(rim, "C", 0.002);
  }
  {
    // finger stop
    const stop = new THREE.BoxGeometry(0.006, 0.017, 0.008);
    const a = (-28 * Math.PI) / 180;
    stop.rotateZ(a - Math.PI / 2);
    stop.translate(Math.cos(a) * 0.036, Math.sin(a) * 0.036, 0);
    dialPart(stop, "C", 0.009);
  }

  // ---- cradle horns under the handset
  for (const sx of [-1, 1]) {
    add(cylBetween([sx * 0.04, 0.095, -0.035], [sx * 0.04, 0.118, -0.035], 0.013, 0.008, 6), "C");
  }

  // ---- handset: grip arch, two arms, two cups; set slightly askew
  {
    const hs = [];
    const h = (g, key) => {
      cell(g, key);
      hs.push(g.toNonIndexed());
    };
    const zc = -0.035;
    h(cylBetween([-0.047, 0.158, zc], [0.047, 0.158, zc], 0.0135, 0.0135, 6), "A");
    for (const sx of [-1, 1]) {
      h(cylBetween([sx * 0.047, 0.158, zc], [sx * 0.07, 0.13, zc], 0.0125, 0.0115, 6), "A");
      const cup = new THREE.CylinderGeometry(0.024, 0.031, 0.036, 8, 1);
      cup.translate(sx * 0.074, 0.095 + 0.018, zc);
      h(cup, "A");
    }
    const m = new THREE.Matrix4()
      .makeTranslation(0, 0, zc)
      .multiply(new THREE.Matrix4().makeRotationY(0.1))
      .multiply(new THREE.Matrix4().makeTranslation(0, 0, -zc));
    for (const g of hs) {
      g.applyMatrix4(m);
      parts.push(g);
    }
  }

  // ---- cords: the handset cord runs off the back and ends snapped on the ground
  {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.085, 0.118, -0.068),
      new THREE.Vector3(0.1, 0.122, -0.092),
      new THREE.Vector3(0.12, 0.09, -0.11),
      new THREE.Vector3(0.128, 0.045, -0.09),
      new THREE.Vector3(0.125, 0.012, -0.045),
      new THREE.Vector3(0.15, 0.005, 0.0),
      new THREE.Vector3(0.19, 0.005, 0.02),
    ]);
    add(new THREE.TubeGeometry(curve, 12, 0.0035, 4, false), "D");
    const end = curve.getPoint(1);
    const tan = curve.getTangent(1);
    const tip = end.clone().add(tan.multiplyScalar(0.016));
    add(cylBetween([end.x, end.y, end.z], [tip.x, tip.y, tip.z], 0.0045, 0.0012, 5), "C");
  }
  {
    // the line cord, torn off the back of the base
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.04, 0.025, -0.098),
      new THREE.Vector3(-0.05, 0.012, -0.13),
      new THREE.Vector3(-0.07, 0.005, -0.16),
      new THREE.Vector3(-0.1, 0.005, -0.18),
    ]);
    add(new THREE.TubeGeometry(curve, 6, 0.0035, 4, false), "D");
    const end = curve.getPoint(1);
    const tan = curve.getTangent(1);
    const tip = end.clone().add(tan.multiplyScalar(0.014));
    add(cylBetween([end.x, end.y, end.z], [tip.x, tip.y, tip.z], 0.0045, 0.0012, 5), "C");
  }

  const geom = mergeGeometries(parts, false);
  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(),
    roughness: 0.78,
    metalness: 0.05,
  });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.name = "rotary-phone";
  const group = new THREE.Group();
  group.name = "rotary-phone";
  group.add(mesh);
  return group;
}
