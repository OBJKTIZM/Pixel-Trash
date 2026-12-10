import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Junk curling iron (about 25 mm barrel), lying on its side, cord snapped off.
// Atlas regions on one 512 canvas: [x, y, w, h] in canvas pixels.
const R = {
  metal: [0, 0, 256, 256],
  handle: [256, 0, 256, 256],
  dark: [0, 256, 256, 128],
  cord: [256, 256, 256, 64],
  copper: [256, 320, 256, 64],
  steel: [0, 384, 256, 128],
  accent: [256, 384, 256, 128],
};

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  const rnd = rng(7);
  const clipR = (k, fn) => {
    const [x, y, w, h] = R[k];
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.translate(x, y);
    fn(w, h);
    g.restore();
  };
  const blots = (w, h, n, rmin, rmax, cols, bias) => {
    for (let i = 0; i < n; i++) {
      const x = rnd() * w;
      let y = rnd() * h;
      if (bias) y = bias(y, h);
      const r = rmin + rnd() * (rmax - rmin);
      const col = cols[(rnd() * cols.length) | 0];
      for (const ox of [-w, 0, w]) {
        const gr = g.createRadialGradient(x + ox, y, 0, x + ox, y, r);
        gr.addColorStop(0, col);
        gr.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = gr;
        g.fillRect(x + ox - r, y - r, r * 2, r * 2);
      }
    }
  };
  const speckle = (w, h, n, cols, size) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = cols[(rnd() * cols.length) | 0];
      g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * size, 1 + rnd() * size);
    }
  };

  // Barrel: graphite ceramic coating, flaked, rusty, scorched
  clipR("metal", (w, h) => {
    g.fillStyle = "#4a4541";
    g.fillRect(0, 0, w, h);
    // sheen band along the barrel at the top (u 0.5)
    const sg = g.createLinearGradient(0, 0, w, 0);
    sg.addColorStop(0, "rgba(0,0,0,0.25)");
    sg.addColorStop(0.35, "rgba(255,240,220,0.0)");
    sg.addColorStop(0.5, "rgba(255,240,220,0.22)");
    sg.addColorStop(0.65, "rgba(255,240,220,0.0)");
    sg.addColorStop(1, "rgba(0,0,0,0.25)");
    g.fillStyle = sg;
    g.fillRect(0, 0, w, h);
    // scorch near the base end (top of canvas, v=1) and tip
    const hg = g.createLinearGradient(0, 0, 0, h);
    hg.addColorStop(0, "rgba(120,80,30,0.55)");
    hg.addColorStop(0.25, "rgba(80,55,30,0.0)");
    hg.addColorStop(0.8, "rgba(80,55,30,0.0)");
    hg.addColorStop(1, "rgba(150,110,50,0.45)");
    g.fillStyle = hg;
    g.fillRect(0, 0, w, h);
    // flaked coating showing bare steel
    blots(w, h, 22, 6, 20, ["rgba(170,170,165,0.55)", "rgba(120,118,115,0.5)"]);
    // rust
    blots(w, h, 40, 5, 26, ["rgba(150,70,25,0.65)", "rgba(110,48,20,0.6)", "rgba(185,100,40,0.45)"], (y, hh) => (rnd() < 0.5 ? y : hh * (0.55 + rnd() * 0.45)));
    blots(w, h, 25, 3, 9, ["rgba(70,30,12,0.8)"]);
    // dirt along the bottom (seam, u=0 and 1)
    for (const x0 of [0, w]) {
      const dg = g.createLinearGradient(x0 - 40, 0, x0 + 40, 0);
      dg.addColorStop(0, "rgba(20,15,10,0)");
      dg.addColorStop(0.5, "rgba(20,15,10,0.5)");
      dg.addColorStop(1, "rgba(20,15,10,0)");
      g.fillStyle = dg;
      g.fillRect(x0 - 40, 0, 80, h);
    }
    // scratches
    g.lineWidth = 1;
    for (let i = 0; i < 40; i++) {
      g.strokeStyle = rnd() < 0.5 ? "rgba(200,195,185,0.45)" : "rgba(15,12,10,0.5)";
      const x = rnd() * w, y = rnd() * h, l = 6 + rnd() * 30;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 6, y + l); g.stroke();
    }
    // vertical ring seam
    g.fillStyle = "rgba(0,0,0,0.5)";
    g.fillRect(0, h * 0.06, w, 2);
    speckle(w, h, 900, ["rgba(0,0,0,0.25)", "rgba(255,255,255,0.12)", "rgba(140,70,25,0.35)"], 2);
  });

  // Handle: faded teal plastic, printed text, grime
  clipR("handle", (w, h) => {
    g.fillStyle = "#3f7d76";
    g.fillRect(0, 0, w, h);
    // grip ribs
    g.fillStyle = "rgba(0,0,0,0.18)";
    for (let y = 8; y < h; y += 12) g.fillRect(0, y, w * 0.22, 3);
    for (let y = 8; y < h; y += 12) g.fillRect(w * 0.78, y, w * 0.22, 3);
    // wear & grime
    blots(w, h, 16, 14, 40, ["rgba(190,200,185,0.35)"]);
    blots(w, h, 26, 8, 30, ["rgba(40,30,20,0.45)", "rgba(70,50,30,0.35)"]);
    // dark underside (seam at u=0/1)
    for (const x0 of [0, w]) {
      const dg = g.createLinearGradient(x0 - 50, 0, x0 + 50, 0);
      dg.addColorStop(0, "rgba(15,10,5,0)");
      dg.addColorStop(0.5, "rgba(15,10,5,0.6)");
      dg.addColorStop(1, "rgba(15,10,5,0)");
      g.fillStyle = dg;
      g.fillRect(x0 - 50, 0, 100, h);
    }
    // printed text on the front (u about 0.79), reading along the handle
    g.save();
    g.translate(w * 0.79, h * 0.84);
    g.rotate(-Math.PI / 2);
    g.scale(1, 1.3);
    g.fillStyle = "rgba(235,235,225,0.9)";
    g.font = "bold 26px sans-serif";
    g.textAlign = "left";
    g.textBaseline = "middle";
    g.fillText("CURLWAVE 25", 0, 0);
    g.font = "bold 12px sans-serif";
    g.fillText("PRO CERAMIC  200C", 0, 18);
    g.restore();
    // slider track near the +X end of the handle, front-upper (u about 0.64)
    g.fillStyle = "rgba(10,10,10,0.8)";
    g.fillRect(w * 0.62, h * 0.04, 16, h * 0.14);
    g.fillStyle = "rgba(235,235,225,0.9)";
    g.fillRect(w * 0.66, h * 0.02, 3, 5);
    g.fillRect(w * 0.62, h * 0.20, 14, 3);
    // peeling print & scuffs
    blots(w, h, 14, 4, 12, ["rgba(63,125,118,0.9)"]);
    speckle(w, h, 800, ["rgba(0,0,0,0.25)", "rgba(255,255,255,0.12)"], 2);
  });

  clipR("dark", (w, h) => {
    g.fillStyle = "#1e1c1b";
    g.fillRect(0, 0, w, h);
    blots(w, h, 20, 6, 22, ["rgba(95,90,82,0.35)", "rgba(60,45,30,0.4)"]);
    speckle(w, h, 700, ["rgba(255,255,255,0.14)", "rgba(0,0,0,0.3)"], 2);
    g.strokeStyle = "rgba(190,185,170,0.4)";
    for (let i = 0; i < 18; i++) {
      const x = rnd() * w, y = rnd() * h;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8 + rnd() * 12, y + (rnd() - 0.5) * 4); g.stroke();
    }
  });

  clipR("cord", (w, h) => {
    g.fillStyle = "#2a2826";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(255,255,255,0.08)";
    g.fillRect(0, h * 0.2, w, 3);
    blots(w, h, 20, 6, 20, ["rgba(120,105,80,0.45)", "rgba(10,10,10,0.4)"]);
    speckle(w, h, 300, ["rgba(255,255,255,0.15)", "rgba(0,0,0,0.3)"], 2);
  });

  clipR("copper", (w, h) => {
    g.fillStyle = "#b8703a";
    g.fillRect(0, 0, w, h);
    blots(w, h, 12, 6, 18, ["rgba(70,140,110,0.55)", "rgba(110,60,25,0.5)"]);
  });

  clipR("steel", (w, h) => {
    g.fillStyle = "#5e5b57";
    g.fillRect(0, 0, w, h);
    blots(w, h, 30, 6, 26, ["rgba(150,70,25,0.7)", "rgba(110,48,20,0.65)", "rgba(30,25,20,0.5)", "rgba(160,160,155,0.35)"]);
    speckle(w, h, 500, ["rgba(0,0,0,0.25)", "rgba(255,255,255,0.2)"], 2);
  });

  clipR("accent", (w, h) => {
    g.fillStyle = "#c2552a";
    g.fillRect(0, 0, w, h);
    blots(w, h, 10, 5, 16, ["rgba(40,30,20,0.5)", "rgba(220,200,180,0.3)"]);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function remap(geo, key) {
  const [x, y, w, h] = R[key];
  const e = 3;
  const u0 = (x + e) / 512, u1 = (x + w - e) / 512;
  const v0 = 1 - (y + h - e) / 512, v1 = 1 - (y + e) / 512;
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
  }
  return geo;
}

// cylinder along +X from x0 to x1, radius r0 at x0 and r1 at x1; seam at the bottom
function cylX(x0, x1, r0, r1, seg, key, capStart, capEnd) {
  const len = x1 - x0;
  const parts = [new THREE.CylinderGeometry(r1, r0, len, seg, 1, true)];
  if (capEnd) parts.push(new THREE.CircleGeometry(r1, seg).rotateX(-Math.PI / 2).translate(0, len / 2, 0));
  if (capStart) parts.push(new THREE.CircleGeometry(r0, seg).rotateX(Math.PI / 2).translate(0, -len / 2, 0));
  const g = mergeGeometries(parts);
  g.rotateY(Math.PI / 2);
  g.rotateZ(-Math.PI / 2);
  g.translate((x0 + x1) / 2, 0, 0);
  return remap(g, key);
}

function planarUV(geo, bb) {
  const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    uv.setXY(i, (p.getX(i) - bb.min.x) / (bb.max.x - bb.min.x || 1), (p.getZ(i) - bb.min.z) / (bb.max.z - bb.min.z || 1));
  }
}

export default function make() {
  const map = makeTexture();
  const metal = new THREE.MeshStandardMaterial({ map, metalness: 0.55, roughness: 0.5 });
  const plastic = new THREE.MeshStandardMaterial({ map, metalness: 0.0, roughness: 0.62 });

  const iron = new THREE.Group();
  const add = (geo, mat, name) => {
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    iron.add(m);
    return m;
  };

  const ay = 0.0175; // axis height
  const rb = 0.0135;

  // parts along X (tip at -0.18)
  const tip = cylX(-0.18, -0.15, 0.0105, 0.0125, 10, "dark", true, false);
  const barrel = cylX(-0.15, 0.0, rb, rb, 10, "metal", false, false);
  const collar = cylX(0.0, 0.022, 0.0158, 0.0165, 10, "dark", true, false);
  const handle = cylX(0.022, 0.165, 0.0178, 0.0165, 10, "handle", false, true);
  const swivel = cylX(0.165, 0.185, 0.0085, 0.0075, 8, "dark", false, true);
  [tip, barrel, collar, handle, swivel].forEach((g) => g.translate(0, ay, 0));
  add(tip, plastic, "tip");
  add(barrel, metal, "barrel");
  add(collar, plastic, "collar");
  add(handle, plastic, "handle");
  add(swivel, plastic, "swivel");

  // clamp arm (opened a little) with thumb lever, hinged on top of the collar
  const pivot = new THREE.Group();
  pivot.position.set(0.004, ay + rb - 0.0005, 0);
  pivot.rotation.z = -0.11;
  iron.add(pivot);
  {
    const s = new THREE.Shape();
    s.moveTo(-0.0105, 0.0); s.lineTo(-0.0115, 0.004); s.lineTo(-0.0085, 0.0098);
    s.lineTo(-0.0035, 0.0122); s.lineTo(0.0035, 0.0122); s.lineTo(0.0085, 0.0098);
    s.lineTo(0.0115, 0.004); s.lineTo(0.0105, 0.0);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.128, bevelEnabled: false });
    g.rotateY(-Math.PI / 2);
    g.translate(0.003, 0, 0);
    g.rotateY(0.03);
    g.computeBoundingBox();
    planarUV(g, g.boundingBox);
    remap(g, "steel");
    const m = new THREE.Mesh(g, metal);
    m.name = "clamp";
    pivot.add(m);

    const l = new THREE.Shape();
    l.moveTo(-0.003, 0.0); l.lineTo(0.010, 0.0); l.lineTo(0.010, 0.007);
    l.lineTo(0.046, 0.007); l.lineTo(0.046, 0.0125); l.lineTo(-0.003, 0.0125);
    const lg = new THREE.ExtrudeGeometry(l, { depth: 0.011, bevelEnabled: false });
    lg.translate(0, 0, -0.0055);
    const lb = new THREE.Box3().setFromBufferAttribute(lg.attributes.position);
    planarUV(lg, lb);
    remap(lg, "dark");
    const lm = new THREE.Mesh(lg, plastic);
    lm.name = "lever";
    pivot.add(lm);
  }

  // slider switch on the front-upper side of the handle
  {
    const phi = 0.64 * 2 * Math.PI - Math.PI; // angle from the top toward +Z
    const ang = (0.64 - 0.5) * 2 * Math.PI;
    const rr = 0.0178;
    const sx = 0.022 + 0.86 * 0.143;
    const g = remap(new THREE.BoxGeometry(0.013, 0.0035, 0.006), "accent");
    const m = new THREE.Mesh(g, plastic);
    m.position.set(sx, ay + rr * Math.cos(ang) * 0.98, rr * Math.sin(ang) * 0.98);
    m.rotation.x = ang;
    m.name = "slider";
    iron.add(m);
  }

  // snapped cord on the floor
  const pts = [
    new THREE.Vector3(0.185, ay, 0),
    new THREE.Vector3(0.205, ay - 0.008, 0.004),
    new THREE.Vector3(0.222, 0.012, 0.018),
    new THREE.Vector3(0.232, 0.0036, 0.045),
    new THREE.Vector3(0.21, 0.0036, 0.072),
    new THREE.Vector3(0.175, 0.0036, 0.072),
    new THREE.Vector3(0.152, 0.0036, 0.05),
  ];
  const curve = new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.5);
  const cg = remap(new THREE.TubeGeometry(curve, 7, 0.0036, 5, false), "cord");
  add(cg, plastic, "cord");
  const endP = curve.getPoint(1);
  const endT = curve.getTangent(1);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), endT);
  const cap = remap(new THREE.CircleGeometry(0.0036, 5), "dark");
  cap.applyQuaternion(q);
  cap.translate(endP.x, endP.y, endP.z);
  add(cap, plastic, "cordcut");
  // frayed copper strands
  const wires = [];
  const wr = rng(3);
  for (let i = 0; i < 4; i++) {
    const w = new THREE.ConeGeometry(0.0013, 0.02, 3, 1, true);
    w.translate(0, 0.01, 0);
    const dir = endT.clone().add(new THREE.Vector3((wr() - 0.5) * 0.9, (wr() - 0.1) * 0.7, (wr() - 0.5) * 0.9)).normalize();
    w.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir));
    w.translate(endP.x + (wr() - 0.5) * 0.003, endP.y, endP.z + (wr() - 0.5) * 0.003);
    wires.push(remap(w, "copper"));
  }
  add(mergeGeometries(wires), plastic, "wires");

  iron.rotation.z = 0.012;
  const root = new THREE.Group();
  root.add(iron);
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  iron.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
  root.name = "curling-iron";
  return root;
}
