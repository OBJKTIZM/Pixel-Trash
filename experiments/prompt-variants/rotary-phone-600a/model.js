import * as THREE from "three";

// Atlas layout, 512 px: paint | dial face / rubber | metal
const RECT = {
  paint: [0, 0, 256, 256],
  dial: [256, 0, 256, 256],
  rubber: [0, 256, 256, 256],
  metal: [256, 256, 256, 256],
};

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

function drawTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  const r = rng(7);

  const speckle = (x, y, w, h, n, light, dark, amt) => {
    for (let i = 0; i < n; i++) {
      const v = r() < 0.5;
      g.fillStyle = v ? light : dark;
      g.globalAlpha = r() * amt;
      const s = 1 + r() * 3;
      g.fillRect(x + r() * w, y + r() * h, s, s);
    }
    g.globalAlpha = 1;
  };

  // paint: faded teal, chipped, rust runs, grime creeping up from below
  g.fillStyle = "#587b74";
  g.fillRect(0, 0, 256, 256);
  speckle(0, 0, 256, 256, 3000, "#8aa59c", "#35504b", 0.35);
  for (let i = 0; i < 9; i++) {
    const x = r() * 256;
    const gr = g.createLinearGradient(0, 0, 0, 200);
    gr.addColorStop(0, "rgba(110,60,25,0.0)");
    gr.addColorStop(1, "rgba(110,60,25,0.5)");
    g.fillStyle = gr;
    g.fillRect(x, 40 + r() * 60, 3 + r() * 6, 120 + r() * 80);
  }
  for (let i = 0; i < 26; i++) {
    const x = r() * 250, y = r() * 250;
    g.fillStyle = r() < 0.5 ? "#7d4a2a" : "#8b8d86";
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + 3 + r() * 9, y + r() * 4);
    g.lineTo(x + 2 + r() * 6, y + 3 + r() * 7);
    g.lineTo(x - r() * 3, y + 2 + r() * 4);
    g.fill();
  }
  const dirt = g.createLinearGradient(0, 0, 0, 256);
  dirt.addColorStop(0, "rgba(60,50,35,0.05)");
  dirt.addColorStop(1, "rgba(35,28,20,0.55)");
  g.fillStyle = dirt;
  g.fillRect(0, 0, 256, 256);
  // hairline crack
  g.strokeStyle = "#1c2a28";
  g.lineWidth = 1.2;
  g.beginPath();
  g.moveTo(40, 30);
  g.lineTo(62, 70);
  g.lineTo(55, 100);
  g.lineTo(82, 150);
  g.stroke();

  // dial face: dull steel plate, ten holes showing a cream card and numerals
  const D = RECT.dial;
  g.fillStyle = "#7a7b75";
  g.fillRect(D[0], D[1], 256, 256);
  speckle(D[0], D[1], 256, 256, 1800, "#b3b3ab", "#3e3d38", 0.4);
  const cx = D[0] + 128, cy = D[1] + 128;
  const RE = 120; // 128 * 0.94, the mapped radius
  g.fillStyle = "rgba(30,25,18,0.28)";
  g.beginPath();
  g.arc(cx, cy, RE, 0, 7);
  g.arc(cx, cy, RE * 0.93, 0, 7, true);
  g.fill();
  const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];
  g.textAlign = "center";
  g.textBaseline = "middle";
  digits.forEach((d, i) => {
    const a = ((60 - i * 30) * Math.PI) / 180;
    const x = cx + Math.sin(a) * RE * 0.68;
    const y = cy - Math.cos(a) * RE * 0.68;
    g.fillStyle = "#16130f";
    g.beginPath();
    g.arc(x, y, RE * 0.17, 0, 7);
    g.fill();
    g.fillStyle = "#d6cfae";
    g.beginPath();
    g.arc(x, y, RE * 0.145, 0, 7);
    g.fill();
    g.fillStyle = "#2a2620";
    g.font = "bold 26px sans-serif";
    g.fillText(String(d), x, y + 1);
  });
  g.fillStyle = "#3b3a35";
  g.beginPath();
  g.arc(cx, cy, RE * 0.3, 0, 7);
  g.fill();
  g.fillStyle = "#cfc7a6";
  g.beginPath();
  g.arc(cx, cy, RE * 0.22, 0, 7);
  g.fill();
  g.fillStyle = "#6b3b2b";
  g.font = "bold 16px sans-serif";
  g.fillText("4-7-0", cx, cy);
  speckle(D[0], D[1], 256, 256, 500, "#e8e0c0", "#101010", 0.4);

  // rubber / bakelite black
  const B = RECT.rubber;
  g.fillStyle = "#222320";
  g.fillRect(B[0], B[1], 256, 256);
  speckle(B[0], B[1], 256, 256, 1500, "#55574f", "#0c0c0b", 0.5);

  // old metal
  const M = RECT.metal;
  g.fillStyle = "#8c8b84";
  g.fillRect(M[0], M[1], 256, 256);
  speckle(M[0], M[1], 256, 256, 2200, "#c0bfb6", "#4a3a2a", 0.5);
  speckle(M[0], M[1], 256, 256, 500, "#8a4a22", "#5a3012", 0.6);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// map 0..1 within a rect to atlas uv (small margin avoids bleeding)
function atlasUV(rect, a, b) {
  const m = 0.03;
  a = m + a * (1 - 2 * m);
  b = m + b * (1 - 2 * m);
  return [(rect[0] + a * rect[2]) / 512, 1 - (rect[1] + rect[3]) / 512 + (b * rect[3]) / 512];
}

// keep the geometry's own uv, but squeeze it into a rect (cylinders, circles, tubes)
function remapUV(geo, rect) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const [u, v] = atlasUV(rect, uv.getX(i), uv.getY(i));
    uv.setXY(i, u, v);
  }
  return geo;
}

// flat-faced geometry: project along the face's strongest axis
function boxUV(geo, rect) {
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  const s = bb.getSize(new THREE.Vector3());
  const p = geo.attributes.position, n = geo.attributes.normal;
  const arr = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = (p.getX(i) - bb.min.x) / (s.x || 1);
    const y = (p.getY(i) - bb.min.y) / (s.y || 1);
    const z = (p.getZ(i) - bb.min.z) / (s.z || 1);
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let a, b;
    if (ax >= ay && ax >= az) { a = z; b = y; }
    else if (ay >= az) { a = x; b = z; }
    else { a = x; b = y; }
    const [u, v] = atlasUV(rect, a, b);
    arr[i * 2] = u;
    arr[i * 2 + 1] = v;
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(arr, 2));
  return geo;
}

// polygon in (x, y), extruded along z, centred on z
function prism(points, depth) {
  const sh = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false });
  g.translate(0, 0, -depth / 2);
  return g;
}

export default function make() {
  const tex = drawTexture();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78, metalness: 0.0 });
  const root = new THREE.Group();
  const add = (geo, rect, box, parent = root) => {
    if (box) boxUV(geo, rect); else remapUV(geo, rect);
    const m = new THREE.Mesh(geo, mat);
    parent.add(m);
    return m;
  };

  // base plate
  const plate = new THREE.BoxGeometry(0.23, 0.01, 0.215);
  plate.translate(0, 0.005, 0.0);
  add(plate, RECT.metal, true);

  // body: side profile (z, y), extruded across x
  const prof = [
    [-0.1, 0.01], [0.105, 0.01], [0.105, 0.022], [0.005, 0.078],
    [-0.055, 0.078], [-0.09, 0.062], [-0.1, 0.03],
  ];
  const body = prism(prof, 0.215);
  body.rotateY(-Math.PI / 2);
  add(body, RECT.paint, true);

  // dial, lying on the sloped face
  const th = 1.059;
  const dial = new THREE.Group();
  dial.position.set(0, 0.05, 0.055);
  dial.rotation.x = -th;
  root.add(dial);
  const bez = new THREE.CylinderGeometry(0.052, 0.052, 0.012, 16);
  bez.rotateX(Math.PI / 2);
  bez.translate(0, 0, 0.004);
  add(bez, RECT.metal, false, dial);
  const face = new THREE.CircleGeometry(0.046, 24);
  face.translate(0, 0, 0.0102);
  add(face, RECT.dial, false, dial);
  const stop = new THREE.BoxGeometry(0.012, 0.007, 0.01);
  stop.rotateZ((125 * Math.PI) / 180 * -1 + Math.PI / 2);
  stop.translate(Math.sin((125 * Math.PI) / 180) * 0.047, Math.cos((125 * Math.PI) / 180) * 0.047, 0.013);
  add(stop, RECT.rubber, true, dial);

  // cradle horns
  for (const sx of [-1, 1]) {
    const h = new THREE.CylinderGeometry(0.009, 0.014, 0.014, 6);
    h.translate(sx * 0.072, 0.078 + 0.007, -0.025);
    add(h, RECT.rubber, false);
  }

  // handset, knocked a little crooked
  const hand = new THREE.Group();
  hand.position.set(0, 0.078 + 0.014 + 0.024, -0.025);
  hand.rotation.y = 0.1;
  root.add(hand);
  const grip = new THREE.CylinderGeometry(0.0155, 0.0155, 0.12, 8);
  grip.rotateZ(Math.PI / 2);
  grip.translate(0, 0.017, 0);
  add(grip, RECT.paint, false, hand);
  for (const sx of [-1, 1]) {
    const cup = new THREE.CylinderGeometry(0.026, 0.029, 0.04, 10);
    cup.translate(sx * 0.075, -0.004, 0);
    add(cup, RECT.paint, false, hand);
  }

  // handset cord, hanging down the right side
  const cord1 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.07, 0.115, -0.02),
    new THREE.Vector3(0.1, 0.1, -0.015),
    new THREE.Vector3(0.135, 0.07, -0.01),
    new THREE.Vector3(0.14, 0.035, 0.0),
    new THREE.Vector3(0.125, 0.02, 0.0),
    new THREE.Vector3(0.108, 0.022, 0.0),
  ]);
  add(new THREE.TubeGeometry(cord1, 10, 0.004, 4, false), RECT.rubber, false);

  // wall cord, torn off, trailing behind
  const cord2 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.04, 0.025, -0.1),
    new THREE.Vector3(-0.05, 0.007, -0.14),
    new THREE.Vector3(-0.08, 0.005, -0.16),
    new THREE.Vector3(-0.1, 0.005, -0.19),
  ]);
  add(new THREE.TubeGeometry(cord2, 8, 0.004, 4, false), RECT.rubber, false);

  return root;
}
