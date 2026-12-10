import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Shower caddy: a hook-over-the-pipe wire rack with three baskets, found rusted,
// mildewed and sagging. About 0.26 m wide, 0.14 m deep, 0.72 m tall.
export default function make() {
  // ---------- seeded random ----------
  let seed = 11;
  const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;

  // ---------- one 1024 texture atlas ----------
  // top-left 512: rusty chrome wire (rust grows toward the bottom of the tile)
  // top-right: yellowed plastic (left half) and worn soap (right half)
  // bottom half: wire mesh grid with see-through holes (cutout)
  const S = 1024;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const ctx = cv.getContext("2d");

  const blob = (x, y, r, rgb, a) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${a})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const rustCols = ["150,70,28", "110,50,22", "178,88,34", "90,40,20", "130,62,26"];
  const pick = (a) => a[Math.floor(rnd() * a.length)];

  // A: rusty chrome
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, 512, 512); ctx.clip();
  let g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, "#9ea2a2"); g.addColorStop(0.3, "#7f817e"); g.addColorStop(1, "#6a4129");
  ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 600; i++) { // brushed streaks
    const x = rnd() * 512, y = rnd() * 512, l = 20 + rnd() * 120;
    ctx.strokeStyle = rnd() < 0.5 ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.07)";
    ctx.lineWidth = 1 + rnd() * 2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rnd() - 0.5) * 3, y + l); ctx.stroke();
  }
  for (let i = 0; i < 520; i++) { // rust, heavier lower down
    const y = 512 * Math.pow(rnd(), 0.55);
    blob(rnd() * 512, y, 5 + rnd() * 26, pick(rustCols), 0.25 + rnd() * 0.5);
  }
  for (let i = 0; i < 900; i++) { // pits
    ctx.fillStyle = `rgba(30,18,10,${0.2 + rnd() * 0.4})`;
    const y = 512 * Math.pow(rnd(), 0.6);
    ctx.fillRect(rnd() * 512, y, 1 + rnd() * 3, 1 + rnd() * 4);
  }
  for (let i = 0; i < 70; i++) { // soap scum streaks near the top
    const x = rnd() * 512, y = rnd() * 300, l = 40 + rnd() * 140;
    ctx.strokeStyle = `rgba(235,235,225,${0.08 + rnd() * 0.15})`;
    ctx.lineWidth = 2 + rnd() * 5;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rnd() - 0.5) * 6, y + l); ctx.stroke();
  }
  ctx.restore();

  // B: yellowed plastic
  ctx.save();
  ctx.beginPath(); ctx.rect(512, 0, 256, 512); ctx.clip();
  ctx.fillStyle = "#a89d7c"; ctx.fillRect(512, 0, 256, 512);
  for (let i = 0; i < 160; i++) blob(512 + rnd() * 256, rnd() * 512, 10 + rnd() * 40, rnd() < 0.6 ? "110,92,60" : "205,195,160", 0.25 + rnd() * 0.35);
  for (let i = 0; i < 160; i++) blob(512 + rnd() * 256, 512 * Math.pow(rnd(), 0.5), 4 + rnd() * 22, "80,58,34", 0.25 + rnd() * 0.4);
  for (let i = 0; i < 260; i++) { // mildew speckle, thicker at the bottom
    const x = 512 + rnd() * 256, y = 512 * Math.pow(rnd(), 0.4);
    blob(x, y, 2 + rnd() * 7, rnd() < 0.6 ? "30,40,28" : "18,18,16", 0.5 + rnd() * 0.4);
  }
  for (let i = 0; i < 40; i++) {
    const x = 512 + rnd() * 256, y = rnd() * 400, l = 30 + rnd() * 100;
    ctx.strokeStyle = `rgba(245,242,230,${0.15 + rnd() * 0.2})`; ctx.lineWidth = 2 + rnd() * 4;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + l); ctx.stroke();
  }
  ctx.restore();

  // soap sliver
  ctx.save();
  ctx.beginPath(); ctx.rect(768, 0, 256, 512); ctx.clip();
  ctx.fillStyle = "#b6bda4"; ctx.fillRect(768, 0, 256, 512);
  for (let i = 0; i < 120; i++) blob(768 + rnd() * 256, rnd() * 512, 8 + rnd() * 30, rnd() < 0.5 ? "140,150,120" : "215,220,200", 0.3);
  for (let i = 0; i < 100; i++) blob(768 + rnd() * 256, 512 * Math.pow(rnd(), 0.5), 3 + rnd() * 12, "70,55,40", 0.4);
  ctx.strokeStyle = "rgba(60,55,40,0.55)"; ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) { // cracks
    let x = 768 + rnd() * 256, y = rnd() * 512;
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let k = 0; k < 5; k++) { x += (rnd() - 0.5) * 40; y += (rnd() - 0.2) * 40; ctx.lineTo(x, y); }
    ctx.stroke();
  }
  ctx.restore();

  // mesh: holes keep a faint grey so mip filtering doesn't dark-fringe the wires
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 512, 1024, 512); ctx.clip();
  ctx.fillStyle = "rgba(120,108,96,0.15)"; ctx.fillRect(0, 512, 1024, 512);
  const CELL = 32, WW = 8;
  const wire = (x0, y0, x1, y1) => {
    ctx.strokeStyle = "#868a8a"; ctx.lineWidth = WW;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.strokeStyle = "#b4b7b6"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(x0 - 1.5, y0 - 1.5); ctx.lineTo(x1 - 1.5, y1 - 1.5); ctx.stroke();
  };
  for (let k = 0; k <= 32; k++) wire(CELL * k + CELL / 2, 512, CELL * k + CELL / 2, 1024);
  for (let k = 0; k <= 16; k++) wire(0, 512 + CELL * k + CELL / 2, 1024, 512 + CELL * k + CELL / 2);
  ctx.globalCompositeOperation = "source-atop";
  for (let i = 0; i < 1300; i++) blob(rnd() * 1024, 512 + rnd() * 512, 5 + rnd() * 30, pick(rustCols), 0.3 + rnd() * 0.5);
  for (let i = 0; i < 260; i++) blob(rnd() * 1024, 512 + rnd() * 512, 2 + rnd() * 6, "28,38,26", 0.5 + rnd() * 0.4);
  for (let i = 0; i < 60; i++) blob(rnd() * 1024, 512 + rnd() * 512, 6 + rnd() * 14, "232,232,222", 0.25);
  ctx.globalCompositeOperation = "destination-out"; // broken wires
  for (let i = 0; i < 26; i++) {
    const hz = rnd() < 0.5;
    const x = Math.floor(rnd() * 32) * CELL + CELL / 2, y = 512 + Math.floor(rnd() * 16) * CELL + CELL / 2;
    ctx.fillStyle = "#000";
    if (hz) ctx.fillRect(x - 5, y - 6, CELL + 10, 12); else ctx.fillRect(x - 6, y - 5, 12, CELL + 10);
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  // ---------- materials ----------
  const wireMat = new THREE.MeshStandardMaterial({ map: tex, metalness: 0.35, roughness: 0.6 });
  const plasticMat = new THREE.MeshStandardMaterial({ map: tex, metalness: 0, roughness: 0.55 });
  const meshMat = new THREE.MeshStandardMaterial({
    map: tex, metalness: 0.35, roughness: 0.6, alphaTest: 0.5, side: THREE.DoubleSide,
  });

  // ---------- geometry helpers ----------
  const lists = { wire: [], plastic: [], mesh: [] };
  let M = new THREE.Matrix4();
  const tmp = new THREE.Object3D();
  const put = (list, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    tmp.position.set(x, y, z); tmp.rotation.set(rx, ry, rz); tmp.updateMatrix();
    geo.applyMatrix4(tmp.matrix);
    geo.applyMatrix4(M);
    lists[list].push(geo);
  };
  const remap = (geo, u0, v0, u1, v1) => {
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
  };
  const rustV = (y) => 0.505 + 0.49 * Math.min(1, Math.max(0, y / 0.72)); // low = rusty
  const Y = new THREE.Vector3(0, 1, 0);

  // a thin hex rod from a to b (a below b for vertical rods)
  const rod = (a, b, r = 0.0045, list = "wire") => {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const len = va.distanceTo(vb);
    const g = new THREE.CylinderGeometry(r, r, len, 6, 1, true);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, vb.clone().sub(va).normalize()));
    const m = va.clone().add(vb).multiplyScalar(0.5);
    g.translate(m.x, m.y, m.z);
    const lo = Math.min(va.y, vb.y), hi = Math.max(va.y, vb.y);
    const u0 = rnd() * 0.38;
    remap(g, u0, Math.max(0.5, rustV(lo) - 0.03), u0 + 0.1, Math.min(1, rustV(hi) + 0.03));
    put(list, g);
  };

  const box = (list, w, h, d, x, y, z, ry = 0, region = "plastic") => {
    const g = new THREE.BoxGeometry(w, h, d);
    if (region === "plastic") remap(g, 0.505, 0.505, 0.745, 0.99);
    else remap(g, 0.02, 0.55, 0.4, 0.95);
    put(list, g, x, y, z, 0, ry, 0);
  };

  // see-through mesh panel, 0.5 mm per texel
  const meshPanel = (w, h) => {
    const g = new THREE.PlaneGeometry(w, h);
    const su = w / 0.0005 / S, sv = h / 0.0005 / S;
    const u0 = 0.003 + rnd() * (1 - su - 0.006), v0 = 0.003 + rnd() * (0.5 - sv - 0.006);
    remap(g, u0, v0, u0 + su, v0 + sv);
    return g;
  };

  // ---------- the frame ----------
  const X = 0.13, ZB = -0.064, ZF = 0.074;
  const TOP = 0.662;

  // back rails (they are the back corner posts of every basket)
  for (const sx of [-1, 1]) rod([sx * X, 0.004, ZB], [sx * X, TOP, ZB], 0.0055);
  rod([-X, TOP, ZB], [X, TOP, ZB], 0.0052);
  // plastic hook bracket and the wire hook that goes over the shower pipe
  box("plastic", 0.036, 0.022, 0.02, 0, TOP, ZB);
  rod([0, TOP + 0.004, ZB], [0, 0.685, ZB], 0.0055);
  {
    const R = 0.025;
    const hook = new THREE.TorusGeometry(R, 0.0055, 6, 14, Math.PI + 0.75);
    remap(hook, 0.1, 0.9, 0.5, 0.99);
    put("wire", hook, 0, 0.685, ZB - R, 0, -Math.PI / 2, 0);
  }

  // feet
  for (const sx of [-1, 1]) {
    box("plastic", 0.017, 0.022, 0.017, sx * X, 0.011, ZB);
    box("plastic", 0.017, 0.022, 0.017, sx * X, 0.011, ZF);
  }

  const collar = (x, y, z) => box("plastic", 0.02, 0.034, 0.02, x, y, z);

  function basket(y, h, o = {}) {
    const x0 = -X, x1 = X, zb = ZB, zf = ZF;
    const cx = 0, w = x1 - x0, cz = (zb + zf) / 2, d = zf - zb;
    put("mesh", meshPanel(w, d), cx, y, cz, -Math.PI / 2, 0, 0);
    // floor rim and a centre support under the floor
    rod([x0, y, zf], [x1, y, zf]); rod([x0, y, zb], [x1, y, zb]);
    rod([x0, y, zb], [x0, y, zf]); rod([x1, y, zb], [x1, y, zf]);
    rod([cx, y - 0.004, zb], [cx, y - 0.004, zf], 0.004);
    // walls
    const yt = y + h;
    put("mesh", meshPanel(w, h), cx, y + h / 2, zf);
    put("mesh", meshPanel(w, h), cx, y + h / 2, zb);
    put("mesh", meshPanel(d, h), x0, y + h / 2, cz, 0, Math.PI / 2, 0);
    if (!o.noRight) put("mesh", meshPanel(d, h), x1, y + h / 2, cz, 0, Math.PI / 2, 0);
    // top rim
    rod([x0, yt, zf], [x1, yt, zf]); rod([x0, yt, zb], [x1, yt, zb]);
    rod([x0, yt, zb], [x0, yt, zf]);
    if (!o.noRight) rod([x1, yt, zb], [x1, yt, zf]);
    // front corner posts
    rod([x0, o.legs ? 0.004 : y, zf], [x0, yt, zf], 0.004);
    rod([x1, o.legs ? 0.004 : y, zf], [x1, o.broken ? y + h * 0.55 : yt, zf], 0.004);
    // plastic collars on the rails
    collar(-X, y, ZB);
    if (!o.noCollar) collar(X, y, ZB);
  }

  // bottom basket (deep, stands on the ground)
  basket(0.05, 0.09, { legs: true });
  // middle basket
  basket(0.3, 0.056);
  // soap dish with a worn sliver of soap
  {
    const tx = -0.062, tz = 0.012, y0 = 0.3 + 0.004;
    const ry = 0.12;
    const c = Math.cos(ry), s = Math.sin(ry);
    const at = (lx, lz) => [tx + lx * c + lz * s, tz - lx * s + lz * c];
    box("plastic", 0.1, 0.004, 0.07, tx, y0, tz, ry);
    for (const sz of [-1, 1]) { const [px, pz] = at(0, sz * 0.033); box("plastic", 0.1, 0.014, 0.004, px, y0 + 0.009, pz, ry); }
    for (const sx of [-1, 1]) { const [px, pz] = at(sx * 0.048, 0); box("plastic", 0.004, 0.014, 0.07, px, y0 + 0.009, pz, ry); }
    const soap = new THREE.CylinderGeometry(0.019, 0.022, 0.011, 8);
    soap.scale(1.7, 1, 1.0);
    remap(soap, 0.755, 0.55, 0.99, 0.95);
    put("plastic", soap, tx + 0.004, y0 + 0.0085, tz, 0, ry + 0.3, 0.05);
  }

  // top basket: sagging toward the right front, right side wall broken off
  {
    const saved = M.clone();
    const pivot = new THREE.Vector3(-X, 0.53, ZB);
    M = new THREE.Matrix4()
      .makeTranslation(pivot.x, pivot.y, pivot.z)
      .multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.06, 0, -0.075)))
      .multiply(new THREE.Matrix4().makeTranslation(-pivot.x, -pivot.y, -pivot.z));
    basket(0.53, 0.052, { noRight: true, broken: true, noCollar: true });
    // two S-hooks for a razor and a loofah, hung on the front rim
    for (const hx of [-0.055, 0.04]) {
      const yr = 0.53 + 0.052, R = 0.0095;
      const over = new THREE.TorusGeometry(R, 0.0025, 4, 9, Math.PI * 1.15);
      remap(over, 0.1, 0.8, 0.4, 0.99);
      put("wire", over, hx, yr, ZF, 0, -Math.PI / 2, 0);
      rod([hx, yr - 0.045, ZF + R], [hx, yr, ZF + R], 0.0025);
      const curl = new THREE.TorusGeometry(0.008, 0.0025, 4, 8, Math.PI * 1.2);
      remap(curl, 0.1, 0.5, 0.4, 0.7);
      put("wire", curl, hx, yr - 0.045 - 0.0, ZF + R + 0.008, 0, -Math.PI / 2, Math.PI);
    }
    M = saved;
  }

  // ---------- assemble ----------
  const group = new THREE.Group();
  group.name = "shower-caddy";
  const add = (list, mat, name) => {
    if (!lists[list].length) return;
    const geo = mergeGeometries(lists[list], false);
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    group.add(m);
  };
  add("wire", wireMat, "wire");
  add("plastic", plasticMat, "plastic");
  add("mesh", meshMat, "mesh");
  return group;
}
