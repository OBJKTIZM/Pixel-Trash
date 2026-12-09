import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Fire extinguisher, dry-powder type, found as junk. About 0.45 m tall, one 512 px atlas.
const TEX = 512;
const BODY = { x: 2, y: 0, w: 406, h: 384 }; // painted body, wraps around, front at the middle
const GAUGE = { x: 410, y: 0, w: 100, h: 100 };
const SW = [
  { x: 0, y: 384, w: 128, h: 128 }, // 0 black rubber
  { x: 128, y: 384, w: 128, h: 128 }, // 1 steel
  { x: 256, y: 384, w: 128, h: 128 }, // 2 lever red
  { x: 384, y: 384, w: 128, h: 128 }, // 3 brass
];
const BODY_TOP = 0.368;

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function paintTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d");
  const R = rng(7);
  const rr = (a, b) => a + (b - a) * R();

  // --- background
  g.fillStyle = "#2a2220";
  g.fillRect(0, 0, TEX, TEX);

  // --- body paint
  g.save();
  g.beginPath();
  g.rect(BODY.x, BODY.y, BODY.w, BODY.h);
  g.clip();
  g.translate(BODY.x, BODY.y);
  const W = BODY.w,
    H = BODY.h;
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, "#a8281c");
  grad.addColorStop(0.6, "#9c2218");
  grad.addColorStop(1, "#7e1d14");
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);

  // wrap-aware blob
  const blob = (x, y, rx, ry, col, alpha) => {
    g.globalAlpha = alpha;
    g.fillStyle = col;
    for (const dx of [-W, 0, W]) {
      g.beginPath();
      g.ellipse(x + dx, y, rx, ry, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  };
  // mottled paint
  for (let i = 0; i < 500; i++) {
    const light = R() < 0.5;
    blob(R() * W, R() * H, rr(4, 22), rr(4, 22), light ? "#c0382a" : "#6e140e", rr(0.05, 0.16));
  }
  // fading by the sun on the side that faced out
  for (let i = 0; i < 40; i++) blob(rr(300, 380), R() * H, rr(10, 30), rr(20, 50), "#b9553f", 0.06);

  // dirt rising from the ground
  const dirt = g.createLinearGradient(0, H, 0, H - 190);
  dirt.addColorStop(0, "rgba(30,24,18,0.75)");
  dirt.addColorStop(1, "rgba(30,24,18,0)");
  g.fillStyle = dirt;
  g.fillRect(0, 0, W, H);

  // rust, thick low, thin higher
  for (let i = 0; i < 160; i++) {
    const y = H - Math.pow(R(), 2.2) * H * 0.8;
    const col = R() < 0.5 ? "#7a3512" : "#a2501c";
    blob(R() * W, y, rr(2, 9), rr(2, 8), col, rr(0.3, 0.8));
  }
  // drips of rust from the shoulder and from chips
  for (let i = 0; i < 26; i++) {
    const x = R() * W,
      y0 = rr(0, H * 0.7),
      len = rr(25, 130);
    const gr = g.createLinearGradient(0, y0, 0, y0 + len);
    gr.addColorStop(0, "rgba(120,52,18,0.55)");
    gr.addColorStop(1, "rgba(120,52,18,0)");
    g.fillStyle = gr;
    g.fillRect(x, y0, rr(1.5, 4), len);
  }
  // chips: bare steel with a rust rim
  for (let i = 0; i < 40; i++) {
    const x = R() < 0.65 ? rr(0, W) : rr(0, W),
      y = R() < 0.6 ? H - Math.pow(R(), 1.8) * H * 0.55 : R() * H;
    const s = rr(2, 9);
    g.beginPath();
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2,
        r = s * rr(0.5, 1.2);
      g.lineTo(x + Math.cos(a) * r * 1.3, y + Math.sin(a) * r);
    }
    g.closePath();
    g.fillStyle = "#6b3416";
    g.fill();
    g.save();
    g.translate(x, y);
    g.scale(0.65, 0.65);
    g.translate(-x, -y);
    g.fillStyle = R() < 0.5 ? "#5d6064" : "#8a6a52";
    g.fill();
    g.restore();
  }
  // scratches
  g.lineWidth = 1;
  for (let i = 0; i < 40; i++) {
    const x = R() * W,
      y = R() * H,
      a = rr(-0.6, 0.6) + (R() < 0.5 ? 0 : Math.PI / 2),
      l = rr(8, 40);
    g.strokeStyle = R() < 0.6 ? "rgba(210,190,175,0.35)" : "rgba(30,10,8,0.4)";
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }

  // --- label on the front, centre of the painted strip
  const cx = W / 2,
    lx = cx - 62,
    lw = 124,
    ly = 100,
    lh = 182;
  g.fillStyle = "#cfc6a6";
  g.fillRect(lx, ly, lw, lh);
  // top band
  g.fillStyle = "#1c1b1a";
  g.fillRect(lx, ly, lw, 30);
  g.fillStyle = "#e6dfc6";
  g.font = "bold 17px Arial, Helvetica, sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("FIRE KILLER", cx, ly + 16);
  // flame
  g.save();
  g.translate(cx, ly + 76);
  g.fillStyle = "#b32419";
  g.beginPath();
  g.moveTo(0, -30);
  g.bezierCurveTo(14, -12, 26, -2, 20, 16);
  g.bezierCurveTo(16, 28, 4, 32, 0, 30);
  g.bezierCurveTo(-6, 32, -22, 26, -20, 12);
  g.bezierCurveTo(-18, 2, -8, -6, -10, -16);
  g.bezierCurveTo(-4, -12, -2, -20, 0, -30);
  g.fill();
  g.fillStyle = "#e0a02a";
  g.beginPath();
  g.moveTo(0, -4);
  g.bezierCurveTo(8, 6, 12, 12, 7, 22);
  g.bezierCurveTo(3, 26, -6, 24, -8, 17);
  g.bezierCurveTo(-8, 10, -2, 6, 0, -4);
  g.fill();
  g.restore();
  // text lines
  g.fillStyle = "#1c1b1a";
  g.font = "bold 11px Arial, Helvetica, sans-serif";
  g.fillText("DRY POWDER 5 KG", cx, ly + 124);
  g.font = "bold 9px Arial, Helvetica, sans-serif";
  g.fillText("1 PULL  2 AIM", cx, ly + 140);
  g.fillText("3 SQUEEZE  4 SWEEP", cx, ly + 152);
  // class icons
  const iy = ly + 168;
  g.fillStyle = "#2b6b3a";
  g.beginPath();
  g.moveTo(cx - 34, iy + 8);
  g.lineTo(cx - 25, iy - 8);
  g.lineTo(cx - 16, iy + 8);
  g.fill();
  g.fillStyle = "#a02a1e";
  g.fillRect(cx - 6, iy - 8, 14, 14);
  g.fillStyle = "#2a4f8c";
  g.beginPath();
  g.arc(cx + 26, iy, 7, 0, Math.PI * 2);
  g.fill();
  // label wear: stains, torn corner, scrapes
  for (let i = 0; i < 70; i++) {
    const x = lx + R() * lw,
      y = ly + R() * lh;
    blob(x, y, rr(3, 14), rr(3, 14), R() < 0.5 ? "#6a5a3a" : "#3b2c1c", rr(0.06, 0.2));
  }
  g.fillStyle = "#8c2a1e"; // torn bottom-right corner shows the paint under it
  g.beginPath();
  g.moveTo(lx + lw, ly + lh);
  g.lineTo(lx + lw - 42, ly + lh);
  g.lineTo(lx + lw - 30, ly + lh - 14);
  g.lineTo(lx + lw - 12, ly + lh - 22);
  g.lineTo(lx + lw, ly + lh - 40);
  g.fill();
  g.fillStyle = "rgba(80,40,20,0.5)";
  g.fillRect(lx + 12, ly + 40, 50, 3);
  g.fillStyle = "rgba(25,20,14,0.35)";
  g.fillRect(lx, ly + lh - 24, lw, 24);
  // scuffs through the label
  g.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const x = lx + R() * lw,
      y = ly + R() * lh;
    g.strokeStyle = "rgba(60,48,36,0.45)";
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + rr(-30, 30), y + rr(-12, 12));
    g.stroke();
  }

  // dented patch: darker, a little rust, front-left (dent is at azimuth -0.8 rad)
  const dentX = (0.5 + -0.8 / (Math.PI * 2)) * W,
    dentY = H * (1 - 0.13 / BODY_TOP);
  blob(dentX, dentY, 22, 32, "#3a0e08", 0.35);
  blob(dentX, dentY, 10, 14, "#5a3118", 0.5);

  // foot ring and base
  g.fillStyle = "#34302d";
  g.fillRect(0, H * (1 - 0.026 / BODY_TOP), W, H);
  for (let i = 0; i < 60; i++) blob(R() * W, H - R() * 22, rr(2, 8), rr(2, 5), "#8a4416", rr(0.3, 0.7));
  g.restore();

  // --- gauge face
  g.save();
  g.translate(GAUGE.x, GAUGE.y);
  g.fillStyle = "#4a4d50";
  g.fillRect(0, 0, GAUGE.w, GAUGE.h);
  const gx = GAUGE.w / 2,
    gy = GAUGE.h / 2;
  g.fillStyle = "#d8d4c4";
  g.beginPath();
  g.arc(gx, gy, 41, 0, Math.PI * 2);
  g.fill();
  const arc = (a0, a1, col) => {
    g.strokeStyle = col;
    g.lineWidth = 9;
    g.beginPath();
    g.arc(gx, gy, 30, Math.PI * (0.75 + 1.5 * a0), Math.PI * (0.75 + 1.5 * a1));
    g.stroke();
  };
  arc(0, 0.18, "#b02a1e");
  arc(0.18, 0.82, "#2f7a3e");
  arc(0.82, 1, "#b02a1e");
  g.strokeStyle = "#1c1b1a";
  g.lineWidth = 3;
  g.beginPath(); // needle resting low: no pressure left
  const na = Math.PI * 0.8;
  g.moveTo(gx, gy);
  g.lineTo(gx + Math.cos(na) * 34, gy + Math.sin(na) * 34);
  g.stroke();
  g.fillStyle = "#1c1b1a";
  g.beginPath();
  g.arc(gx, gy, 5, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "rgba(255,255,255,0.7)"; // cracked glass
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(gx + 10, gy - 38);
  g.lineTo(gx + 2, gy - 12);
  g.lineTo(gx + 20, gy + 6);
  g.lineTo(gx + 14, gy + 30);
  g.stroke();
  g.fillStyle = "rgba(60,50,40,0.25)";
  g.beginPath();
  g.arc(gx - 14, gy + 14, 22, 0, Math.PI * 2);
  g.fill();
  g.restore();

  // --- swatches
  const noisy = (r, base, spots) => {
    g.fillStyle = base;
    g.fillRect(r.x, r.y, r.w, r.h);
    for (const [col, n, a] of spots)
      for (let i = 0; i < n; i++) {
        g.globalAlpha = a * R();
        g.fillStyle = col;
        const s = rr(2, 12);
        g.fillRect(r.x + R() * r.w, r.y + R() * r.h, s, s);
      }
    g.globalAlpha = 1;
  };
  noisy(SW[0], "#1e1d1d", [["#3a3836", 90, 0.5], ["#0c0c0c", 60, 0.5]]);
  noisy(SW[1], "#70747a", [["#9a9ea2", 80, 0.5], ["#4a4c50", 80, 0.5], ["#7a3a14", 25, 0.8]]);
  noisy(SW[2], "#a3190f", [["#c2382a", 60, 0.4], ["#60100a", 70, 0.5], ["#6a6a6a", 12, 0.7], ["#7a3a14", 20, 0.8]]);
  noisy(SW[3], "#8f7228", [["#b09342", 70, 0.5], ["#4f3d12", 70, 0.5], ["#2f5a46", 20, 0.6]]);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---------- geometry helpers
function mapUV(geo, r) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, (r.x + uv.getX(i) * r.w) / TEX, 1 - (r.y + (1 - uv.getY(i)) * r.h) / TEX);
}
function flatUV(geo, r) {
  const u = (r.x + r.w / 2) / TEX,
    v = 1 - (r.y + r.h / 2) / TEX;
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u, v);
}
function weldNormals(geo) {
  const p = geo.attributes.position,
    n = geo.attributes.normal,
    map = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(5)},${p.getY(i).toFixed(5)},${p.getZ(i).toFixed(5)}`;
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(i);
  }
  const v = new THREE.Vector3();
  for (const ids of map.values()) {
    v.set(0, 0, 0);
    for (const i of ids) v.add(new THREE.Vector3(n.getX(i), n.getY(i), n.getZ(i)));
    v.normalize();
    for (const i of ids) n.setXYZ(i, v.x, v.y, v.z);
  }
}
function between(a, b, rTop, rBot, seg, sw) {
  const d = new THREE.Vector3().subVectors(b, a);
  const g = new THREE.CylinderGeometry(rTop, rBot, d.length(), seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  flatUV(g, SW[sw]);
  return g;
}
function sideBar(points, width, sw) {
  const s = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(z, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: width, bevelEnabled: false });
  g.rotateY(-Math.PI / 2); // shape x -> world z
  g.translate(width / 2, 0, 0);
  flatUV(g, SW[sw]);
  return g;
}

export default function make() {
  const parts = [];

  // ---- body (lathe), seam at the back, front label at u = 0.5
  const prof = [
    [0, 0], [0.045, 0], [0.056, 0.003], [0.058, 0.018], [0.0545, 0.024], [0.0585, 0.04],
    [0.0585, 0.075], [0.0585, 0.115], [0.0585, 0.155], [0.0585, 0.195], [0.0585, 0.235],
    [0.0585, 0.275], [0.0575, 0.3], [0.052, 0.322], [0.042, 0.338], [0.028, 0.348],
    [0.0225, 0.355], [0.0225, BODY_TOP],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const body = new THREE.LatheGeometry(prof, 20, Math.PI, Math.PI * 2);
  {
    const p = body.attributes.position,
      uv = body.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setY(i, p.getY(i) / BODY_TOP);
    // a dent low on the front-left
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = p.getZ(i),
        y = p.getY(i),
        r = Math.hypot(x, z);
      if (r < 0.05) continue;
      let da = Math.atan2(x, z) + 0.8;
      da = Math.atan2(Math.sin(da), Math.cos(da));
      const d2 = Math.pow((da * r) / 0.026, 2) + Math.pow((y - 0.13) / 0.04, 2);
      const k = Math.exp(-d2) * 0.012;
      const s = (r - k) / r;
      p.setXYZ(i, x * s, y, z * s);
    }
    mapUV(body, BODY);
    body.computeVertexNormals();
    weldNormals(body);
  }
  parts.push(body);

  // ---- valve head
  const collar = new THREE.CylinderGeometry(0.03, 0.03, 0.03, 10);
  collar.translate(0, 0.37, 0);
  flatUV(collar, SW[3]);
  parts.push(collar);

  const valve = new THREE.BoxGeometry(0.07, 0.044, 0.05);
  valve.translate(0, 0.403, 0);
  flatUV(valve, SW[3]);
  parts.push(valve);

  // carrying handle (fixed) and squeeze lever
  parts.push(
    sideBar(
      [[-0.045, 0.418], [0.02, 0.424], [0.075, 0.426], [0.1, 0.414], [0.102, 0.424], [0.075, 0.436], [0, 0.44], [-0.045, 0.434]],
      0.018,
      2
    )
  );
  const lever = sideBar(
    [[-0.02, 0.395], [0.05, 0.386], [0.098, 0.38], [0.102, 0.388], [0.05, 0.398], [0, 0.408], [-0.02, 0.408]],
    0.018,
    2
  );
  lever.rotateZ(0); // kept straight: the damage is in the paint
  parts.push(lever);

  // pressure gauge on the left (-X) face
  const gSide = new THREE.CylinderGeometry(0.0175, 0.0175, 0.012, 12, 1, true);
  gSide.rotateZ(Math.PI / 2);
  gSide.translate(-0.04, 0.403, 0);
  flatUV(gSide, SW[1]);
  parts.push(gSide);
  const gFace = new THREE.CircleGeometry(0.0175, 12);
  gFace.rotateY(-Math.PI / 2);
  gFace.translate(-0.0461, 0.403, 0);
  mapUV(gFace, GAUGE);
  parts.push(gFace);

  // safety pin through the handle and lever, with its ring
  const pin = new THREE.CylinderGeometry(0.0035, 0.0035, 0.06, 6);
  pin.rotateZ(Math.PI / 2);
  pin.translate(0, 0.409, 0.06);
  flatUV(pin, SW[1]);
  parts.push(pin);
  const ring = new THREE.TorusGeometry(0.013, 0.002, 3, 8);
  ring.rotateY(Math.PI / 2);
  ring.translate(-0.03, 0.397, 0.06);
  flatUV(ring, SW[1]);
  parts.push(ring);

  // hose barb and hose, hugging the right (+X) side
  const barb = new THREE.CylinderGeometry(0.009, 0.009, 0.02, 6);
  barb.rotateZ(Math.PI / 2);
  barb.translate(0.043, 0.403, 0);
  flatUV(barb, SW[0]);
  parts.push(barb);

  const pts = [
    [0.05, 0.403, 0.0],
    [0.07, 0.395, 0.012],
    [0.073, 0.362, 0.02],
    [0.063, 0.312, 0.026],
    [0.058, 0.24, 0.035],
    [0.052, 0.172, 0.043],
  ].map((a) => new THREE.Vector3(...a));
  const curve = new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.5);
  const hose = new THREE.TubeGeometry(curve, 12, 0.0065, 6, false);
  flatUV(hose, SW[0]);
  parts.push(hose);

  // nozzle, flared at its tip, pointing down along the body
  const tipA = pts[5].clone();
  const dir = pts[5].clone().sub(pts[4]).normalize();
  const tipB = tipA.clone().addScaledVector(dir, 0.05);
  parts.push(between(tipA, tipB, 0.0125, 0.0075, 8, 0));

  // clip holding the nozzle to the body
  const az = Math.atan2(tipB.x, tipB.z);
  const clip = new THREE.BoxGeometry(0.032, 0.03, 0.016);
  clip.translate(0, 0, 0.0625);
  clip.rotateY(az);
  clip.translate(0, tipB.y + 0.005, 0);
  flatUV(clip, SW[1]);
  parts.push(clip);

  // ---- merge, one mesh, one material
  const flat = parts.map((g) => {
    const n = g.index ? g.toNonIndexed() : g;
    for (const k of Object.keys(n.attributes)) if (!["position", "normal", "uv"].includes(k)) n.deleteAttribute(k);
    n.clearGroups();
    return n;
  });
  const geo = mergeGeometries(flat, false);

  const mat = new THREE.MeshStandardMaterial({
    map: paintTexture(),
    roughness: 0.62,
    metalness: 0.18,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "fire-extinguisher";
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  const group = new THREE.Group();
  group.name = "fire extinguisher";
  group.add(mesh);
  return group;
}
