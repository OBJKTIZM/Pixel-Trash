import * as THREE from "three";

// Rotary phone, junk after the end of the world. ~250 triangles, one 512 px texture.
// Atlas layout (canvas px): dial face 0-256 x 0-256, body paint 256-512 x 0-256,
// rubber 0-128 x 256-384, steel 128-256 x 256-384.

function rng(seed) {
  let s = seed;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  const r = rng(7);
  g.fillStyle = "#222";
  g.fillRect(0, 0, 512, 512);

  // body paint: faded oxide red, dirt at one edge, scratches, rust blooms
  const grad = g.createLinearGradient(256, 0, 256, 256);
  grad.addColorStop(0, "#9b4a36");
  grad.addColorStop(0.6, "#843b2c");
  grad.addColorStop(1, "#5b3a2e");
  g.fillStyle = grad;
  g.fillRect(256, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? "30,20,15" : "190,150,120"},${0.04 + r() * 0.08})`;
    g.fillRect(256 + r() * 256, r() * 256, 1 + r() * 4, 1 + r() * 4);
  }
  for (let i = 0; i < 22; i++) { // scratches
    g.strokeStyle = `rgba(200,170,140,${0.2 + r() * 0.3})`;
    g.lineWidth = 0.7;
    const x = 256 + r() * 220, y = r() * 240;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 60, y + (r() - 0.5) * 40); g.stroke();
  }
  for (let i = 0; i < 9; i++) { // rust blooms
    const x = 256 + r() * 256, y = r() * 256, rad = 8 + r() * 20;
    const rg = g.createRadialGradient(x, y, 0, x, y, rad);
    rg.addColorStop(0, "rgba(120,60,20,0.7)");
    rg.addColorStop(1, "rgba(120,60,20,0)");
    g.fillStyle = rg;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // rubber
  g.fillStyle = "#1b1917";
  g.fillRect(0, 256, 128, 128);
  for (let i = 0; i < 200; i++) {
    g.fillStyle = `rgba(90,85,78,${r() * 0.12})`;
    g.fillRect(r() * 128, 256 + r() * 128, 2, 2);
  }
  // steel
  g.fillStyle = "#8c887d";
  g.fillRect(128, 256, 128, 128);
  for (let i = 0; i < 300; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? "50,40,30" : "220,215,200"},${r() * 0.15})`;
    g.fillRect(128 + r() * 128, 256 + r() * 128, 1 + r() * 3, 1);
  }

  // dial face (256 x 256, centre 128,128)
  const cx = 128, cy = 128;
  g.fillStyle = "#2a2622"; g.beginPath(); g.arc(cx, cy, 128, 0, 7); g.fill();
  g.fillStyle = "#b9b3a1"; g.beginPath(); g.arc(cx, cy, 120, 0, 7); g.fill();
  for (let i = 0; i < 500; i++) {
    g.fillStyle = `rgba(${r() < 0.6 ? "60,50,35" : "240,235,220"},${r() * 0.18})`;
    const a = r() * 6.28, d = r() * 118;
    g.fillRect(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1 + r() * 3, 1 + r() * 3);
  }
  for (let n = 1; n <= 10; n++) {
    const a = ((-45 - (n - 1) * 30) * Math.PI) / 180;
    const hx = cx + Math.cos(a) * 88, hy = cy + Math.sin(a) * 88;
    g.fillStyle = "#14110f"; g.beginPath(); g.arc(hx, hy, 20, 0, 7); g.fill();
    g.fillStyle = "#e6dcc0"; g.font = "bold 22px sans-serif";
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(String(n % 10), hx, hy + 1);
  }
  g.fillStyle = "#d8cfae"; g.beginPath(); g.arc(cx, cy, 42, 0, 7); g.fill();
  g.strokeStyle = "#3a3126"; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, 42, 0, 7); g.stroke();
  g.fillStyle = "#4a3a2c"; g.font = "bold 15px sans-serif";
  g.fillText("DIAL", cx, cy - 8); g.fillText("0-555", cx, cy + 10);
  // rust bloom on the dial
  const rg = g.createRadialGradient(190, 190, 0, 190, 190, 50);
  rg.addColorStop(0, "rgba(130,65,25,0.6)"); rg.addColorStop(1, "rgba(130,65,25,0)");
  g.fillStyle = rg; g.fillRect(140, 140, 100, 100);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// Squeeze a geometry's whole UV range into a rectangle of the atlas (canvas px, y down).
function patch(geo, x0, y0, x1, y1, inset = 6) {
  const uv = geo.attributes.uv;
  let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
  for (let i = 0; i < uv.count; i++) {
    a = Math.min(a, uv.getX(i)); c = Math.max(c, uv.getX(i));
    b = Math.min(b, uv.getY(i)); d = Math.max(d, uv.getY(i));
  }
  const u0 = (x0 + inset) / 512, u1 = (x1 - inset) / 512;
  const v0 = 1 - (y1 - inset) / 512, v1 = 1 - (y0 + inset) / 512;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(
      i,
      u0 + ((uv.getX(i) - a) / (c - a || 1)) * (u1 - u0),
      v0 + ((uv.getY(i) - b) / (d - b || 1)) * (v1 - v0)
    );
  }
  return geo;
}
const BODY = [256, 0, 512, 256], RUBBER = [0, 256, 128, 384], STEEL = [128, 256, 256, 384];

export default function make() {
  const tex = makeTexture();
  const matBody = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, metalness: 0.05 });
  const matDial = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.35 });
  const group = new THREE.Group();
  group.name = "rotary phone";

  const add = (geo, rgn, mat = matBody, parent = group) => {
    patch(geo, ...rgn);
    const m = new THREE.Mesh(geo, mat);
    parent.add(m);
    return m;
  };

  // foot plate (rubber), 0.23 x 0.01 x 0.26
  add(new THREE.BoxGeometry(0.23, 0.01, 0.26).translate(0, 0.005, 0), RUBBER);

  // body: side profile (z,y) extruded across x. Long flat top at the back, long slope to the front.
  const prof = [[-0.12, 0], [0.12, 0], [0.12, 0.025], [0.02, 0.085], [-0.12, 0.085]];
  const shape = new THREE.Shape(prof.map(([z, y]) => new THREE.Vector2(z, y)));
  const bodyGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.2, bevelEnabled: false });
  bodyGeo.rotateY(-Math.PI / 2); // shape x -> world z, extrusion -> -x
  bodyGeo.translate(0.1, 0.01, 0);
  add(bodyGeo, BODY);

  // cradle prongs under the handset cups
  for (const s of [-1, 1]) {
    add(new THREE.BoxGeometry(0.04, 0.014, 0.045).translate(s * 0.075, 0.095 + 0.007, -0.065), RUBBER);
  }

  // handset: handle across x, ear and mouth cups on the prongs
  // knocked a little crooked, as if someone put it back in a hurry
  const hs = new THREE.Group();
  hs.position.set(0, 0, -0.065);
  hs.rotation.y = 0.14;
  group.add(hs);
  const handle = new THREE.CylinderGeometry(0.0135, 0.0135, 0.15, 6).rotateZ(Math.PI / 2).translate(0, 0.152, 0);
  add(handle, BODY, matBody, hs);
  const cupY = 0.095 + 0.014;
  add(new THREE.CylinderGeometry(0.033, 0.027, 0.036, 8).translate(-0.075, cupY + 0.018, 0), BODY, matBody, hs); // ear
  add(new THREE.CylinderGeometry(0.029, 0.024, 0.036, 8).translate(0.075, cupY + 0.018, 0), BODY, matBody, hs); // mouth

  // dial on the slope
  const slopeLen = Math.hypot(0.1, 0.06);
  const nz = 0.06 / slopeLen, ny = 0.1 / slopeLen; // slope normal (z,y)
  const phi = Math.atan2(nz, ny);
  const cz = 0.07, cy = 0.055 + 0.01;
  const dial = new THREE.Group();
  dial.position.set(0, cy, cz);
  dial.rotation.x = phi;
  group.add(dial);
  const T = 0.012, R = 0.047;
  const wheelSide = patch(new THREE.CylinderGeometry(R, R, T, 16, 1, true).translate(0, T / 2, 0), ...STEEL);
  dial.add(new THREE.Mesh(wheelSide, matDial));
  const faceGeo = new THREE.CircleGeometry(R, 16).rotateX(-Math.PI / 2).translate(0, T + 0.0004, 0);
  // face keeps its own UVs: map circle UV (0..1) onto the dial square at top-left of the atlas
  const fuv = faceGeo.attributes.uv;
  for (let i = 0; i < fuv.count; i++) fuv.setXY(i, fuv.getX(i) * 0.5, 0.5 + fuv.getY(i) * 0.5);
  dial.add(new THREE.Mesh(faceGeo, matDial));
  const cap = patch(new THREE.CylinderGeometry(0.011, 0.013, 0.008, 8).translate(0, T + 0.004, 0), ...STEEL);
  dial.add(new THREE.Mesh(cap, matDial));
  const ang = (22 * Math.PI) / 180;
  const stop = patch(new THREE.BoxGeometry(0.012, 0.008, 0.016), ...STEEL);
  const stopMesh = new THREE.Mesh(stop, matDial);
  stopMesh.position.set(Math.cos(ang) * 0.044, T + 0.004, Math.sin(ang) * 0.044);
  stopMesh.rotation.y = -ang;
  dial.add(stopMesh);

  // cord stub out the back
  add(new THREE.BoxGeometry(0.03, 0.022, 0.05).translate(-0.04, 0.03, -0.145), RUBBER);

  return group;
}
