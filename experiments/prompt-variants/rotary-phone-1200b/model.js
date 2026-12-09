import * as THREE from "three";

// Rotary desk phone, left as junk: faded olive paint, rust, handset askew on the cradle,
// handset cord ripped and trailing on the floor, wall cord cut short.

const R = { // atlas regions [x, y, w, h] in a 512 px canvas
  dial: [0, 0, 256, 256],
  body: [256, 0, 256, 256],
  metal: [0, 256, 128, 128],
  perf: [128, 256, 128, 128],
  cord: [256, 256, 128, 128],
  dark: [384, 256, 128, 128],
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

function makeAtlas() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  const rand = rng(1347);
  const rr = (a, b) => a + (b - a) * rand();
  g.fillStyle = "#222";
  g.fillRect(0, 0, 512, 512);

  const noisy = (reg, base, lights, darks, n) => {
    const [x, y, w, h] = reg;
    g.save();
    g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.fillStyle = base; g.fillRect(x, y, w, h);
    for (let i = 0; i < n; i++) {
      const col = rand() < 0.5 ? lights : darks;
      g.fillStyle = col;
      g.globalAlpha = rr(0.04, 0.14);
      g.beginPath();
      g.arc(x + rand() * w, y + rand() * h, rr(2, w / 6), 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
    g.restore();
  };

  // body: faded olive paint, dirt, rust, chips and scratches
  noisy(R.body, "#41492f", "#7a8260", "#1a1c10", 500);
  {
    const [x, y, w, h] = R.body;
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    for (let i = 0; i < 9; i++) { // rust blooms
      const cx = x + rand() * w, cy = y + rand() * h;
      for (let k = 0; k < 14; k++) {
        g.fillStyle = rand() < 0.5 ? "#5e3318" : "#7a4624";
        g.globalAlpha = rr(0.25, 0.55);
        g.beginPath(); g.arc(cx + rr(-16, 16), cy + rr(-16, 16), rr(1.5, 7), 0, 7); g.fill();
      }
    }
    g.globalAlpha = 1;
    for (let i = 0; i < 40; i++) { // bare-metal chips and scratches
      const cx = x + rand() * w, cy = y + rand() * h;
      g.strokeStyle = rand() < 0.5 ? "#c9c3b0" : "#2a1d14";
      g.globalAlpha = rr(0.4, 0.8);
      g.lineWidth = rr(0.8, 2);
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + rr(-18, 18), cy + rr(-18, 18)); g.stroke();
    }
    for (let i = 0; i < 18; i++) {
      g.fillStyle = "#3a2a1e"; g.globalAlpha = 0.85;
      g.beginPath(); g.arc(x + rand() * w, y + rand() * h, rr(1.5, 4), 0, 7); g.fill();
    }
    g.globalAlpha = 1;
    // grime streaks running down
    for (let i = 0; i < 30; i++) {
      g.fillStyle = "#1a1510"; g.globalAlpha = rr(0.06, 0.16);
      g.fillRect(x + rand() * w, y + rand() * h * 0.5, rr(1, 4), rr(20, 90));
    }
    g.globalAlpha = 1;
    g.restore();
  }

  noisy(R.metal, "#6b6559", "#b0a58f", "#3a2a1c", 200);
  noisy(R.cord, "#171513", "#4a4540", "#050505", 120);
  noisy(R.dark, "#26211d", "#5a4a3c", "#0c0a08", 160);

  // earpiece / mouthpiece: dark disc with a ring of holes
  {
    const [x, y, w, h] = R.perf;
    const cx = x + w / 2, cy = y + h / 2;
    g.fillStyle = "#1d1b19"; g.fillRect(x, y, w, h);
    g.fillStyle = "#34302b"; g.beginPath(); g.arc(cx, cy, 52, 0, 7); g.fill();
    g.fillStyle = "#070707";
    const ring = (rad, n) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        g.beginPath(); g.arc(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, 4.2, 0, 7); g.fill();
      }
    };
    ring(38, 12); ring(22, 7);
    g.beginPath(); g.arc(cx, cy, 4.5, 0, 7); g.fill();
  }

  // dial: number ring, finger wheel with ten holes, centre card
  {
    const [x, y] = R.dial;
    const cx = x + 128, cy = y + 128;
    const P = (deg, r) => [cx + Math.sin((deg * Math.PI) / 180) * r, cy - Math.cos((deg * Math.PI) / 180) * r];
    g.fillStyle = "#3a352e"; g.beginPath(); g.arc(cx, cy, 124, 0, 7); g.fill();
    g.fillStyle = "#cbbf9c"; g.beginPath(); g.arc(cx, cy, 120, 0, 7); g.fill(); // number plate
    for (let i = 0; i < 60; i++) { // stains on the plate
      g.fillStyle = rand() < 0.5 ? "#8a7a52" : "#e6dcbd";
      g.globalAlpha = 0.12; g.beginPath(); g.arc(cx + rr(-100, 100), cy + rr(-100, 100), rr(3, 14), 0, 7); g.fill();
    }
    g.globalAlpha = 1;
    g.fillStyle = "#a9a392"; g.beginPath(); g.arc(cx, cy, 100, 0, 7); g.fill(); // wheel
    g.strokeStyle = "#5c574d"; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, 100, 0, 7); g.stroke();
    g.font = "bold 21px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    const digs = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"];
    for (let i = 0; i < 10; i++) {
      const deg = 60 - i * 30;
      const [hx, hy] = P(deg, 70);
      g.fillStyle = "#0b0a09"; g.beginPath(); g.arc(hx, hy, 17, 0, 7); g.fill();
      g.strokeStyle = "#6d675a"; g.lineWidth = 2; g.beginPath(); g.arc(hx, hy, 17, 0, 7); g.stroke();
      const [tx, ty] = P(deg, 111);
      g.fillStyle = "#2a2620"; g.fillText(digs[i], tx, ty);
    }
    g.fillStyle = "#e2dac0"; g.beginPath(); g.arc(cx, cy, 34, 0, 7); g.fill(); // centre card
    g.strokeStyle = "#3a352e"; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, 34, 0, 7); g.stroke();
    g.fillStyle = "#3a352e"; g.font = "bold 11px sans-serif";
    g.fillText("CALL", cx, cy - 8); g.fillText("555-0147", cx, cy + 8);
    g.fillStyle = "rgba(60,30,10,0.45)"; // rust bloom on the wheel
    for (let k = 0; k < 14; k++) { g.beginPath(); g.arc(cx + rr(30, 80), cy + rr(30, 70), rr(2, 8), 0, 7); g.fill(); }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// map a local (a, b) in 0..1 into an atlas region; b = 1 is the top of the region
function regionUV(key, a, b) {
  const [x, y, w, h] = R[key];
  const m = 6;
  return [(x + m + a * (w - 2 * m)) / 512, 1 - (y + m + (1 - b) * (h - 2 * m)) / 512];
}

function setUV(geo, key, fn) {
  const p = geo.attributes.position;
  const n = geo.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const [a, b] = fn(p.getX(i), p.getY(i), p.getZ(i), n ? n.getX(i) : 0, n ? n.getY(i) : 0, n ? n.getZ(i) : 0);
    const [u, v] = regionUV(key, a, b);
    uv[i * 2] = u; uv[i * 2 + 1] = v;
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
}

function useUV(geo, key, ua = 1, va = 1) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const [u, v] = regionUV(key, Math.min(1, uv.getX(i) * ua), Math.min(1, uv.getY(i) * va));
    uv.setXY(i, u, v);
  }
  return geo;
}

function boxProject(geo, key) {
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  const s = bb.getSize(new THREE.Vector3());
  const m = bb.min;
  setUV(geo, key, (x, y, z, nx, ny, nz) => {
    const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
    const u = (x - m.x) / s.x, v = (y - m.y) / s.y, w = (z - m.z) / s.z;
    if (ay >= ax && ay >= az) return [u, w];
    if (ax >= az) return [w, v];
    return [u, v];
  });
  return geo;
}

export default function make() {
  const root = new THREE.Group();
  const tex = makeAtlas();
  const matte = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78, metalness: 0.0 });
  const metal = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.45 });
  const add = (g, m, parent = root) => { const mesh = new THREE.Mesh(g, m); parent.add(mesh); return mesh; };

  // ---- body: side profile (z, y) extruded across the width
  const prof = [
    [-0.095, 0.0], [0.095, 0.0], [0.105, 0.012], [0.105, 0.03], [0.094, 0.042],
    [0.014, 0.088], [0.004, 0.096], [-0.05, 0.094], [-0.082, 0.082], [-0.097, 0.06], [-0.097, 0.012],
  ];
  const shape = new THREE.Shape();
  prof.forEach(([z, y], i) => (i ? shape.lineTo(z, y) : shape.moveTo(z, y)));
  const bev = 0.005;
  const bodyGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.214, bevelEnabled: true, bevelThickness: 0.006, bevelSize: bev, bevelSegments: 1, curveSegments: 1,
  });
  bodyGeo.rotateY(-Math.PI / 2);          // shape x -> world z, extrusion -> -x
  bodyGeo.translate(0.107, bev, 0);       // centre on x, lift the bevel-grown bottom to the ground
  boxProject(bodyGeo, "body");
  add(bodyGeo, matte);

  // ---- dial, lying on the sloped front face
  const A = new THREE.Vector2(0.094, 0.042), B = new THREE.Vector2(0.014, 0.088);
  const dir = B.clone().sub(A).normalize();           // up the slope (z, y)
  const nrm = new THREE.Vector2(dir.y, -dir.x);       // outward normal (z, y)
  const mid = A.clone().add(B).multiplyScalar(0.5);
  const surf = mid.clone().add(nrm.clone().multiplyScalar(bev)).add(new THREE.Vector2(0, bev));
  const dial = new THREE.Group();
  dial.position.set(0, surf.y, surf.x);
  dial.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, nrm.y, nrm.x));
  root.add(dial);

  const RP = 0.0425, plateH = 0.005;
  const plate = new THREE.CylinderGeometry(RP, RP, plateH, 20, 1, false);
  plate.translate(0, plateH / 2 - 0.0015, 0);
  {
    const pn = plate.attributes.normal;
    const k = 118 / 128;
    setUV(plate, "dial", (x, y, z, nx, ny) => {
      if (ny > 0.9) return [0.5 + (x / RP) * 0.5 * k, 0.5 - (z / RP) * 0.5 * k];
      return [0.5, 0.5]; // rim sample: dark outer edge of the plate
    });
  }
  add(plate, matte, dial);

  // chrome-ish rim ring around the plate
  const ringPts = [[0.043, -0.0015], [0.0455, -0.0015], [0.0455, 0.0065], [0.0415, 0.0065], [0.0415, 0.0035]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  const ringGeo = new THREE.LatheGeometry(ringPts, 20);
  boxProject(ringGeo, "metal");
  add(ringGeo, metal, dial);

  // hub
  const hub = new THREE.CylinderGeometry(0.0075, 0.0085, 0.006, 10, 1, false);
  hub.translate(0, plateH - 0.0015 + 0.003, 0);
  boxProject(hub, "metal");
  add(hub, metal, dial);

  // finger stop near the lower right of the wheel
  const stopDeg = 125;
  const stop = new THREE.BoxGeometry(0.005, 0.007, 0.015);
  boxProject(stop, "metal");
  const stopMesh = add(stop, metal, dial);
  const sa = (stopDeg * Math.PI) / 180;
  stopMesh.position.set(Math.sin(sa) * 0.039, plateH - 0.0015 + 0.003, -Math.cos(sa) * 0.039);
  stopMesh.rotation.y = Math.PI - sa;

  // ---- cradle horns
  for (const sx of [-1, 1]) {
    const horn = new THREE.BoxGeometry(0.032, 0.016, 0.042);
    horn.translate(sx * 0.085, 0.1, -0.038);
    boxProject(horn, "dark");
    add(horn, matte);
  }

  // ---- handset
  const hs = new THREE.Group();
  hs.position.set(0.001, 0, -0.038);
  hs.rotation.set(0, 0.07, 0.025);
  root.add(hs);
  const cupY = 0.107;
  const grip = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.085, cupY + 0.036, 0),
    new THREE.Vector3(-0.072, cupY + 0.054, 0),
    new THREE.Vector3(-0.04, cupY + 0.062, 0),
    new THREE.Vector3(0, cupY + 0.0635, 0),
    new THREE.Vector3(0.04, cupY + 0.062, 0),
    new THREE.Vector3(0.072, cupY + 0.054, 0),
    new THREE.Vector3(0.085, cupY + 0.036, 0),
  ]);
  const tube = new THREE.TubeGeometry(grip, 14, 0.0125, 6, false);
  useUV(tube, "body", 0.5, 1);
  add(tube, matte, hs);

  const cupPts = [[0.026, 0], [0.0305, 0.007], [0.0305, 0.034], [0.023, 0.044], [0.012, 0.046]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  for (const sx of [-1, 1]) {
    const cup = new THREE.Group();
    cup.position.set(sx * 0.085, cupY, 0);
    hs.add(cup);
    const lathe = new THREE.LatheGeometry(cupPts, 12);
    useUV(lathe, "body", 0.5, 1);
    add(lathe, matte, cup);
    const disc = new THREE.CircleGeometry(0.026, 12);
    disc.rotateX(Math.PI / 2);
    disc.translate(0, 0.001, 0);
    setUV(disc, "perf", (x, y, z) => [0.5 + x / 0.052, 0.5 + z / 0.052]);
    add(disc, matte, cup);
  }

  // ---- cords (both lost their ends)
  const cordMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, metalness: 0.0 });
  const cordGeo = (pts, r) => {
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 10, r, 5, false);
    boxProject(g, "cord");
    return g;
  };
  // handset cord: from the left cup, down the side, ends in a frayed stub on the floor
  const hc = cordGeo([
    [-0.112, 0.112, -0.034], [-0.145, 0.09, -0.03], [-0.16, 0.04, 0.0],
    [-0.15, 0.006, 0.06], [-0.11, 0.004, 0.13],
  ], 0.0035);
  add(hc, cordMat);
  // wall cord: out of the back, lying across the floor, cut
  const wc = cordGeo([
    [0.02, 0.03, -0.102], [0.025, 0.008, -0.15], [0.06, 0.004, -0.21], [0.07, 0.004, -0.27],
  ], 0.0035);
  add(wc, cordMat);

  return root;
}
