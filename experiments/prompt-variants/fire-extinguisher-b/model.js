import * as THREE from "three";

// Dry-chemical (ABC) fire extinguisher, about 0.55 m tall, 0.155 m across.
// Y up, origin on the ground under the middle, front (label and gauge) faces +Z.
// One 1024 px canvas texture: the body wrap with its label and wear, plus a gauge face in the top-left corner.

const SEG = 20;
const R = 0.0775; // body radius
const TOP_Y = 0.446; // top of the body profile
const V_MAX = 0.9; // body fills v 0..0.9, the top strip holds the gauge face
const S = 1024;

const cy = (y) => S * (1 - (V_MAX * y) / TOP_Y); // canvas row for a height on the body

function makeAtlas() {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // paint
  g.fillStyle = "#b3181c";
  g.fillRect(0, 0, S, S);
  const top = cy(TOP_Y);
  for (let i = 0; i < 220; i++) {
    const x = rnd() * S, w = 2 + rnd() * 12, a = 0.015 + rnd() * 0.035;
    g.fillStyle = rnd() < 0.5 ? `rgba(255,220,210,${a})` : `rgba(50,0,0,${a})`;
    g.fillRect(x, top, w, S - top);
  }
  // darker ring at the shoulder and a pale seam line near the foot
  g.fillStyle = "rgba(40,0,0,0.18)";
  g.fillRect(0, cy(0.385), S, 5);
  g.fillStyle = "rgba(255,230,220,0.12)";
  g.fillRect(0, cy(0.062), S, 4);

  // gauge face (top-left 100x100 patch)
  g.fillStyle = "#efefe6";
  g.fillRect(0, 0, 100, 100);
  g.lineWidth = 13;
  const arc = (a0, a1, col) => {
    g.strokeStyle = col;
    g.beginPath();
    g.arc(50, 56, 33, Math.PI * a0, Math.PI * a1);
    g.stroke();
  };
  arc(1.0, 1.22, "#c4221f");
  arc(1.22, 1.8, "#2f8f3f");
  arc(1.8, 2.0, "#c4221f");
  g.strokeStyle = "#111";
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(50, 56);
  g.lineTo(50 + 30 * Math.cos(Math.PI * 1.42), 56 + 30 * Math.sin(Math.PI * 1.42));
  g.stroke();
  g.fillStyle = "#111";
  g.beginPath();
  g.arc(50, 56, 6, 0, Math.PI * 2);
  g.fill();
  g.font = "bold 13px Arial, sans-serif";
  g.textAlign = "center";
  g.fillText("PSI", 50, 84);

  // helpers
  const rr = (x, y, w, h, r) => {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  };
  const text = (t, x, y, size, col, weight = "bold") => {
    g.font = `${weight} ${size}px Arial, Helvetica, sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = col;
    g.fillText(t, x, y);
  };

  // front label, centred at x = 512
  const lx = 322, lw = 380;
  const ly = cy(0.338), lh = cy(0.1) - ly;
  g.fillStyle = "#efe9d6";
  rr(lx, ly, lw, lh, 14);
  g.fill();
  g.lineWidth = 4;
  g.strokeStyle = "#2a2a2a";
  g.stroke();
  // header band
  g.fillStyle = "#1c1c1c";
  g.fillRect(lx + 4, ly + 6, lw - 8, 92);
  text("FIRE", lx + lw / 2, ly + 52, 82, "#f2ece0");
  text("DRY CHEMICAL", lx + lw / 2, ly + 128, 40, "#1c1c1c");
  // class icons
  const iy = ly + 196, ic = lx + lw / 2;
  g.fillStyle = "#2f8f3f"; // A triangle
  g.beginPath();
  g.moveTo(ic - 130, iy - 42); g.lineTo(ic - 92, iy + 34); g.lineTo(ic - 168, iy + 34);
  g.closePath(); g.fill();
  text("A", ic - 130, iy + 14, 34, "#fff");
  g.fillStyle = "#c4221f"; // B square
  g.fillRect(ic - 38, iy - 38, 76, 76);
  text("B", ic, iy, 44, "#fff");
  g.fillStyle = "#1f5fa8"; // C circle
  g.beginPath(); g.arc(ic + 130, iy, 39, 0, Math.PI * 2); g.fill();
  text("C", ic + 130, iy, 44, "#fff");
  text("5 LB  /  2.3 KG", ic, ly + 282, 38, "#1c1c1c");
  // four pictogram boxes
  const by = ly + 318, bs = 80, gap = 12, bx0 = lx + (lw - (4 * bs + 3 * gap)) / 2;
  const names = ["PULL", "AIM", "SQUEEZE", "SWEEP"];
  for (let i = 0; i < 4; i++) {
    const bx = bx0 + i * (bs + gap);
    g.fillStyle = "#fbf8ee";
    g.fillRect(bx, by, bs, bs);
    g.lineWidth = 3; g.strokeStyle = "#1c1c1c"; g.strokeRect(bx, by, bs, bs);
    g.lineWidth = 6; g.strokeStyle = "#1c1c1c"; g.lineCap = "round";
    const mx = bx + bs / 2, my = by + bs / 2;
    if (i === 0) { // pin and ring
      g.beginPath(); g.arc(mx - 14, my - 8, 15, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.moveTo(mx - 2, my + 2); g.lineTo(mx + 28, my + 22); g.stroke();
    } else if (i === 1) { // aim arrow at flame
      g.beginPath(); g.moveTo(mx - 28, my - 24); g.lineTo(mx - 2, my + 6); g.stroke();
      g.beginPath(); g.moveTo(mx - 20, my + 8); g.lineTo(mx - 2, my + 6); g.lineTo(mx - 6, my - 12); g.stroke();
      g.fillStyle = "#c4221f";
      g.beginPath(); g.moveTo(mx + 14, my + 30); g.quadraticCurveTo(mx + 2, my + 10, mx + 18, my - 6);
      g.quadraticCurveTo(mx + 20, my + 8, mx + 30, my + 4); g.quadraticCurveTo(mx + 36, my + 22, mx + 14, my + 30); g.fill();
    } else if (i === 2) { // squeeze lever
      g.beginPath(); g.moveTo(mx - 28, my - 14); g.lineTo(mx + 26, my - 14); g.stroke();
      g.beginPath(); g.moveTo(mx - 28, my + 16); g.lineTo(mx + 26, my + 6); g.stroke();
      g.beginPath(); g.moveTo(mx, my - 4); g.lineTo(mx, my + 2); g.stroke();
    } else { // sweep
      g.beginPath(); g.moveTo(mx - 28, my + 14); g.quadraticCurveTo(mx - 10, my - 26, mx, my + 8);
      g.quadraticCurveTo(mx + 10, my + 30, mx + 28, my - 12); g.stroke();
      g.beginPath(); g.moveTo(mx + 14, my - 12); g.lineTo(mx + 28, my - 12); g.lineTo(mx + 26, my + 2); g.stroke();
    }
    text(names[i], bx + bs / 2, by + bs + 16, i === 2 ? 15 : 17, "#1c1c1c");
  }
  text("RECHARGE AFTER ANY USE", ic, ly + lh - 18, 19, "#5a1010");

  // back: an inspection tag and a code plate across the seam (x = 0 and x = 1024)
  for (const cx of [0, S]) {
    const ty = cy(0.3), th = cy(0.17) - ty;
    g.fillStyle = "#e8dfa0";
    g.fillRect(cx - 62, ty, 124, th);
    g.strokeStyle = "#1c1c1c"; g.lineWidth = 3; g.strokeRect(cx - 62, ty, 124, th);
    text("INSPECT", cx, ty + 20, 24, "#1c1c1c");
    for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) {
      g.strokeRect(cx - 52 + k * 17, ty + 40 + r * 22, 15, 18);
    }
    g.fillStyle = "#1c1c1c";
    for (let k = 0; k < 28; k++) g.fillRect(cx - 50 + k * 3.6, ty + th - 36, 1 + (k * 7 % 3), 26);
    g.fillStyle = "#efe9d6";
    g.fillRect(cx - 62, cy(0.372), 124, cy(0.332) - cy(0.372));
    text("EX-5 / 2.3", cx, cy(0.352), 24, "#1c1c1c");
  }

  // wear: dirt at the foot, chipped paint, scuffs
  const grad = g.createLinearGradient(0, cy(0.16), 0, cy(0));
  grad.addColorStop(0, "rgba(60,45,30,0)");
  grad.addColorStop(1, "rgba(60,45,30,0.5)");
  g.fillStyle = grad;
  g.fillRect(0, cy(0.16), S, cy(0) - cy(0.16));
  for (let i = 0; i < 38; i++) {
    const x = rnd() * S, y = cy(0.003 + rnd() * rnd() * 0.12), s = 4 + rnd() * 16;
    g.fillStyle = rnd() < 0.7 ? "#8a8d90" : "#6b3f22";
    g.beginPath();
    g.moveTo(x, y); g.lineTo(x + s, y + s * 0.3); g.lineTo(x + s * 0.5, y + s * 0.9); g.lineTo(x - s * 0.3, y + s * 0.5);
    g.closePath(); g.fill();
  }
  g.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const x = rnd() * S, y = cy(0.05 + rnd() * 0.33);
    g.strokeStyle = `rgba(235,215,205,${0.2 + rnd() * 0.25})`;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.3) * 60, y + (rnd() - 0.5) * 18); g.stroke();
  }
  // grime over the label bottom edge
  const g2 = g.createLinearGradient(0, ly + lh * 0.7, 0, ly + lh);
  g2.addColorStop(0, "rgba(70,55,35,0)");
  g2.addColorStop(1, "rgba(70,55,35,0.22)");
  g.fillStyle = g2;
  g.fillRect(lx, ly + lh * 0.7, lw, lh * 0.3);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function flatUV(geo, u, v) {
  const n = geo.attributes.position.count;
  const uv = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { uv[2 * i] = u; uv[2 * i + 1] = v; }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
}

// extrude a side-view outline (z, y) across x, centred on x = 0
function sideSlab(pts, width) {
  const shape = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false });
  geo.rotateY(-Math.PI / 2);
  geo.translate(width / 2, 0, 0);
  return geo;
}

export default function make() {
  const group = new THREE.Group();
  group.name = "fire-extinguisher";

  const atlas = makeAtlas();
  const paint = new THREE.MeshStandardMaterial({ map: atlas, roughness: 0.48, metalness: 0.15 });
  const gaugeMat = new THREE.MeshStandardMaterial({ map: atlas, roughness: 0.3, metalness: 0.0 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x1e1e20, roughness: 0.82, metalness: 0.0 });
  const steel = new THREE.MeshStandardMaterial({ color: 0xb4b8bc, roughness: 0.33, metalness: 0.9 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xb08d3c, roughness: 0.38, metalness: 0.85 });

  const add = (geo, mat, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    group.add(m);
    return m;
  };

  // --- body: one lathe, dished foot, domed shoulder
  const prof = [
    [0.0, 0.02], [0.05, 0.02], [0.058, 0.0], [0.066, 0.0], [0.07, 0.014], [0.0765, 0.04],
    [R, 0.07], [R, 0.36], [0.0745, 0.395], [0.063, 0.424], [0.046, 0.44], [0.034, TOP_Y],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const body = new THREE.LatheGeometry(prof, SEG, -Math.PI, Math.PI * 2);
  {
    const uv = body.attributes.uv, pos = body.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setY(i, (V_MAX * pos.getY(i)) / TOP_Y);
  }
  add(body, paint);

  // --- neck: collar, hex nut
  add(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 10), steel, 0, 0.456);
  add(new THREE.CylinderGeometry(0.039, 0.039, 0.012, 6), brass, 0, 0.455);

  // --- valve head
  add(new THREE.CylinderGeometry(0.034, 0.034, 0.047, 10), steel, 0, 0.4915);
  // outlet toward +X
  const outlet = new THREE.CylinderGeometry(0.012, 0.012, 0.03, 8);
  outlet.rotateZ(Math.PI / 2);
  add(outlet, brass, 0.047, 0.485, 0);

  // --- gauge on the front of the head
  const gh = new THREE.CylinderGeometry(0.0225, 0.0225, 0.018, 12);
  gh.rotateX(Math.PI / 2);
  add(gh, steel, 0, 0.49, 0.04);
  const face = new THREE.CircleGeometry(0.0195, 14);
  {
    const uv = face.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * 0.0977, 1 - 0.0977 + uv.getY(i) * 0.0977);
    }
  }
  add(face, gaugeMat, 0, 0.49, 0.0495);

  // --- fixed handle (black, toward the back) and lever (red, above it)
  const handle = sideSlab(
    [[-0.01, 0.515], [-0.075, 0.512], [-0.098, 0.5], [-0.094, 0.484], [-0.072, 0.482], [-0.01, 0.484]], 0.026);
  add(handle, rubber);
  const lever = sideSlab(
    [[0.034, 0.524], [0.038, 0.541], [-0.03, 0.553], [-0.104, 0.55], [-0.112, 0.54], [-0.1, 0.536], [-0.03, 0.54], [-0.004, 0.526]],
    0.024);
  flatUV(lever, 0.5, 0.94);
  add(lever, paint);
  // lever pivot
  const pivot = new THREE.CylinderGeometry(0.0065, 0.0065, 0.042, 6);
  pivot.rotateZ(Math.PI / 2);
  add(pivot, steel, 0, 0.53, 0.024);
  // pivot block joining head and lever
  add(new THREE.BoxGeometry(0.02, 0.016, 0.03), steel, 0, 0.518, 0.012);

  // --- safety pin and pull ring
  const pin = new THREE.CylinderGeometry(0.0033, 0.0033, 0.075, 5);
  pin.rotateZ(Math.PI / 2);
  add(pin, steel, -0.01, 0.523, -0.07);
  const ring = new THREE.TorusGeometry(0.0145, 0.0027, 4, 10);
  ring.rotateY(Math.PI / 2);
  add(ring, brass, -0.052, 0.512, -0.07);

  // --- hose winding down the right side, nozzle at the end
  const Rh = 0.086;
  const hp = [
    [0.05, 0.485, 0.0], [0.08, 0.485, 0.0], [0.093, 0.462, 0.003],
  ].map((p) => new THREE.Vector3(...p));
  for (const [y, deg] of [[0.42, 2], [0.36, 0], [0.3, -3], [0.24, -6], [0.2, -8]]) {
    const a = (deg * Math.PI) / 180;
    hp.push(new THREE.Vector3(Rh * Math.cos(a), y, Rh * Math.sin(a)));
  }
  const curve = new THREE.CatmullRomCurve3(hp, false, "centripetal");
  add(new THREE.TubeGeometry(curve, 20, 0.0085, 6, false), rubber);
  const endP = hp[hp.length - 1];
  const dir = new THREE.Vector3(0.1, -0.95, 0.25).normalize();
  const nozzle = new THREE.CylinderGeometry(0.0105, 0.0065, 0.06, 8);
  const nm = add(nozzle, rubber);
  nm.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
  nm.position.copy(endP).addScaledVector(dir, 0.028);

  return group;
}
