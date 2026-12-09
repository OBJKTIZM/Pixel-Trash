import * as THREE from "three";

// Rotary phone, junk. Width 0.215 (X), depth ~0.19 (Z), height ~0.165 (Y).
// One 512 px atlas: body paint, dial face, metal, rubber, nameplate.

const S = 512;
const BODY = { x: 0, y: 0, w: 256, h: 256 };
const DIAL = { x: 256, y: 0, w: 256, h: 256 };
const METAL = { x: 0, y: 256, w: 256, h: 256 };
const RUBBER = { x: 256, y: 256, w: 256, h: 128 };
const PLATE = { x: 256, y: 384, w: 256, h: 128 };

function rng(seed) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}

function makeAtlas() {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  const rnd = rng(11);

  const clipRect = (r) => {
    g.save();
    g.beginPath();
    g.rect(r.x, r.y, r.w, r.h);
    g.clip();
  };
  const dot = (x, y, rad, fill) => {
    g.fillStyle = fill;
    g.beginPath();
    g.arc(x, y, rad, 0, Math.PI * 2);
    g.fill();
  };
  const grime = (r, n, lightA, darkA) => {
    for (let i = 0; i < n; i++) {
      const x = r.x + rnd() * r.w, y = r.y + rnd() * r.h;
      const rad = 3 + rnd() * 11;
      if (rnd() < 0.45) dot(x, y, rad, `rgba(200,205,175,${lightA * (0.4 + rnd())})`);
      else dot(x, y, rad, `rgba(14,20,16,${darkA * (0.4 + rnd())})`);
    }
  };
  const rust = (r, n) => {
    for (let i = 0; i < n; i++) {
      const x = r.x + rnd() * r.w, y = r.y + rnd() * r.h;
      for (let k = 0; k < 7; k++)
        dot(x + (rnd() - 0.5) * 14, y + (rnd() - 0.5) * 14, 1.5 + rnd() * 4,
          `rgba(${100 + rnd() * 30},${58 + rnd() * 20},34,${0.35 + rnd() * 0.35})`);
    }
  };
  const scratches = (r, n, col) => {
    g.lineWidth = 1;
    for (let i = 0; i < n; i++) {
      const x = r.x + rnd() * r.w, y = r.y + rnd() * r.h;
      const a = rnd() * Math.PI, l = 10 + rnd() * 40;
      g.strokeStyle = col;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      g.stroke();
    }
  };

  // BODY: faded teal paint, dust, drips, rust, chips, a crack
  clipRect(BODY);
  g.fillStyle = "#45645a";
  g.fillRect(BODY.x, BODY.y, BODY.w, BODY.h);
  grime(BODY, 420, 0.05, 0.13);
  for (let i = 0; i < 26; i++) {
    const x = rnd() * BODY.w, y = rnd() * BODY.h * 0.7;
    const gr = g.createLinearGradient(0, y, 0, y + 60 + rnd() * 50);
    gr.addColorStop(0, "rgba(20,24,18,0.34)");
    gr.addColorStop(1, "rgba(20,24,18,0)");
    g.fillStyle = gr;
    g.fillRect(x, y, 2 + rnd() * 4, 110);
  }
  rust(BODY, 6);
  for (let i = 0; i < 16; i++) {
    const x = rnd() * BODY.w, y = rnd() * BODY.h;
    g.fillStyle = rnd() < 0.5 ? "#1b1e1c" : "#a9b0a0";
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + 3 + rnd() * 8, y + rnd() * 4);
    g.lineTo(x + rnd() * 6, y + 3 + rnd() * 7);
    g.closePath();
    g.fill();
  }
  scratches(BODY, 28, "rgba(215,220,200,0.18)");
  g.strokeStyle = "#141614";
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(60, 20);
  [[75, 45], [62, 70], [84, 98], [72, 130], [92, 160]].forEach((p) => g.lineTo(p[0], p[1]));
  g.stroke();
  g.restore();

  // DIAL FACE (circle, 12 o'clock up)
  clipRect(DIAL);
  g.fillStyle = "#847f74";
  g.fillRect(DIAL.x, DIAL.y, DIAL.w, DIAL.h);
  const cx = DIAL.x + 128, cy = DIAL.y + 128;
  g.save();
  g.beginPath();
  g.arc(cx, cy, 127, 0, Math.PI * 2);
  g.clip();
  const rg = g.createRadialGradient(cx - 30, cy - 40, 10, cx, cy, 128);
  rg.addColorStop(0, "#b4afa2");
  rg.addColorStop(1, "#77726a");
  g.fillStyle = rg;
  g.fillRect(DIAL.x, DIAL.y, DIAL.w, DIAL.h);
  g.strokeStyle = "#4a463f";
  g.lineWidth = 5;
  g.beginPath();
  g.arc(cx, cy, 123, 0, Math.PI * 2);
  g.stroke();
  // centre number card
  dot(cx, cy, 58, "#cfc297");
  g.strokeStyle = "#6f6548";
  g.lineWidth = 2;
  g.beginPath();
  g.arc(cx, cy, 58, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = "#4a3f2a";
  g.font = "bold 20px sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("4-2217", cx, cy + 26);
  // holes with numerals, 1 at 2 o'clock, 0 at 5 o'clock
  const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];
  digits.forEach((d, i) => {
    const phi = ((60 - 30 * i) * Math.PI) / 180;
    const hx = cx + 91 * Math.sin(phi), hy = cy - 91 * Math.cos(phi);
    dot(hx, hy, 25, "#5b564d");
    dot(hx, hy, 22, "#14110d");
    g.fillStyle = "#d9d0b0";
    g.font = "bold 26px sans-serif";
    g.fillText(String(d), hx, hy + 1);
    // tick between holes
    const t = phi - (15 * Math.PI) / 180;
    g.strokeStyle = "#4a463f";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(cx + 112 * Math.sin(t), cy - 112 * Math.cos(t));
    g.lineTo(cx + 121 * Math.sin(t), cy - 121 * Math.cos(t));
    g.stroke();
  });
  grime({ x: DIAL.x, y: DIAL.y, w: 256, h: 256 }, 90, 0.05, 0.14);
  rust({ x: DIAL.x, y: DIAL.y, w: 256, h: 256 }, 6);
  scratches({ x: DIAL.x, y: DIAL.y, w: 256, h: 256 }, 40, "rgba(230,228,215,0.28)");
  g.restore();
  g.fillStyle = "#847f74"; // flat edge swatch in the corner
  g.fillRect(DIAL.x, DIAL.y, 16, 16);
  g.restore();

  // METAL: tarnished chrome with rust, copper swatch bottom right
  clipRect(METAL);
  g.fillStyle = "#908c83";
  g.fillRect(METAL.x, METAL.y, METAL.w, METAL.h);
  grime(METAL, 160, 0.08, 0.2);
  rust(METAL, 10);
  scratches(METAL, 40, "rgba(235,235,225,0.3)");
  g.fillStyle = "#b0652f";
  g.fillRect(METAL.x + 216, METAL.y + 216, 40, 40);
  g.restore();

  // RUBBER / cord
  clipRect(RUBBER);
  g.fillStyle = "#1d1c1a";
  g.fillRect(RUBBER.x, RUBBER.y, RUBBER.w, RUBBER.h);
  grime(RUBBER, 40, 0.04, 0.1);
  g.restore();

  // NAMEPLATE (invented name)
  clipRect(PLATE);
  g.fillStyle = "#b9b3a2";
  g.fillRect(PLATE.x, PLATE.y, PLATE.w, PLATE.h);
  g.strokeStyle = "#5c574b";
  g.lineWidth = 6;
  g.strokeRect(PLATE.x + 4, PLATE.y + 4, PLATE.w - 8, PLATE.h - 8);
  g.save();
  g.translate(PLATE.x + 128, PLATE.y + 64);
  g.scale(1, 0.58);
  g.fillStyle = "#2c2a25";
  g.font = "bold 50px sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("ORRIN 52", 0, 0);
  g.restore();
  grime(PLATE, 20, 0.06, 0.2);
  rust(PLATE, 2);
  g.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Set uvs from a function of (position, normal, original uv) -> atlas pixel [px, py]
function mapUV(geo, fn) {
  const pos = geo.attributes.position;
  const nor = geo.attributes.normal;
  const ouv = geo.attributes.uv;
  const uv = new Float32Array(pos.count * 2);
  const p = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    n.fromBufferAttribute(nor, i);
    const o = ouv ? [ouv.getX(i), ouv.getY(i)] : [0, 0];
    const [px, py] = fn(p, n, o);
    uv[i * 2] = px / S;
    uv[i * 2 + 1] = 1 - py / S;
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return geo;
}

// Box projection into the body paint region, in the phone's own space
const bodyFn = (p, n) => {
  const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
  let u, v;
  if (ay >= ax && ay >= az) { u = (p.x + 0.12) / 0.24; v = (p.z + 0.11) / 0.22; }
  else if (az >= ax) { u = (p.x + 0.12) / 0.24; v = 1 - p.y / 0.17; }
  else { u = (p.z + 0.11) / 0.22; v = 1 - p.y / 0.17; }
  return [BODY.x + 4 + u * (BODY.w - 8), BODY.y + 4 + v * (BODY.h - 8)];
};
const swatch = (r, fx, fy) => () => [r.x + r.w * fx, r.y + r.h * fy];
const metalFn = (p, n) => {
  const u = (p.x * 7 + p.z * 5) % 1, v = (p.y * 9 + p.z * 4) % 1;
  return [METAL.x + 8 + Math.abs(u) * 180, METAL.y + 8 + Math.abs(v) * 180];
};

// Extrude a (z, y) side profile across X, centred
function extrudeProfile(pts, width, bevel) {
  const sh = new THREE.Shape(pts.map((q) => new THREE.Vector2(q[0], q[1])));
  const g = new THREE.ExtrudeGeometry(sh, {
    depth: width, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel,
    bevelSegments: 1, curveSegments: 1,
  });
  g.translate(0, 0, -width / 2);
  g.rotateY(-Math.PI / 2);
  return g;
}

export default function make() {
  const root = new THREE.Group();
  root.name = "rotary phone";
  const tex = makeAtlas();

  const mBody = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.0 });
  const mMetal = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42, metalness: 0.35 });
  const mDark = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0.0 });

  const add = (geo, mat, parent = root, name = "") => {
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    parent.add(m);
    return m;
  };

  // --- base: skirt + hump with sloped dial face ---
  const skirt = extrudeProfile([
    [-0.091, 0.004], [0.091, 0.004], [0.091, 0.020], [0.083, 0.028],
    [-0.083, 0.028], [-0.091, 0.020],
  ], 0.207, 0.004);
  add(mapUV(skirt, bodyFn), mBody, root, "skirt");

  const hump = extrudeProfile([
    [0.0895, 0.0269], [-0.0025, 0.1019], [-0.05, 0.104], [-0.083, 0.094], [-0.086, 0.03],
  ], 0.182, 0.004);
  add(mapUV(hump, bodyFn), mBody, root, "hump");

  // nameplate on the front of the skirt
  const plate = new THREE.PlaneGeometry(0.058, 0.016);
  plate.translate(0, 0.0115, 0.0956);
  add(mapUV(plate, (p, n, o) => [PLATE.x + o[0] * PLATE.w, PLATE.y + (1 - o[1]) * PLATE.h]), mMetal, root, "plate");

  // cradle pads and hook plungers
  for (const sx of [-1, 1]) {
    const pad = new THREE.BoxGeometry(0.05, 0.014, 0.062);
    pad.translate(sx * 0.07, 0.1, -0.04);
    add(mapUV(pad, bodyFn), mBody, root, "pad");
    const hook = new THREE.BoxGeometry(0.01, 0.02, 0.01);
    hook.translate(sx * 0.034, 0.119, -0.035);
    add(mapUV(hook, swatch(METAL, 0.3, 0.3)), mMetal, root, "hook");
  }

  // --- dial on the slope ---
  const dial = new THREE.Group();
  dial.name = "dial";
  dial.position.set(0, 0.0675 + 0.001 * 0.775, 0.046 + 0.001 * 0.632);
  dial.rotation.x = Math.atan2(0.632, 0.775);
  root.add(dial);

  const bezel = new THREE.CylinderGeometry(0.058, 0.059, 0.004, 32);
  bezel.translate(0, 0.002, 0);
  add(mapUV(bezel, metalFn), mMetal, dial, "bezel");

  const wheel = new THREE.CylinderGeometry(0.052, 0.052, 0.006, 32);
  wheel.translate(0, 0.007, 0);
  add(mapUV(wheel, (p, n) => {
    if (n.y > 0.9) return [DIAL.x + 128 + (p.x / 0.052) * 126, DIAL.y + 128 + (p.z / 0.052) * 126];
    return [DIAL.x + 8, DIAL.y + 8];
  }), mMetal, dial, "finger wheel");

  const hub = new THREE.CylinderGeometry(0.009, 0.011, 0.005, 10);
  hub.translate(0, 0.0125, 0);
  add(mapUV(hub, swatch(METAL, 0.3, 0.3)), mMetal, dial, "hub");

  const stop = new THREE.BoxGeometry(0.014, 0.01, 0.005);
  const stopM = add(mapUV(stop, metalFn), mMetal, dial, "finger stop");
  const phi = (120 * Math.PI) / 180;
  stopM.position.set(0.055 * Math.sin(phi), 0.012, -0.055 * Math.cos(phi));
  stopM.rotation.y = phi;

  // --- handset, askew on the cradle ---
  const pivot = new THREE.Vector3(0, 0.125, -0.04);
  const handset = new THREE.Group();
  handset.name = "handset";
  handset.position.copy(pivot);
  handset.rotation.set(0, 0.13, 0.07);
  root.add(handset);

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.072, 0.132, -0.04),
    new THREE.Vector3(-0.045, 0.147, -0.04),
    new THREE.Vector3(0, 0.152, -0.04),
    new THREE.Vector3(0.045, 0.147, -0.04),
    new THREE.Vector3(0.072, 0.132, -0.04),
  ]);
  const handle = new THREE.TubeGeometry(curve, 12, 0.0125, 10, false);
  mapUV(handle, bodyFn);
  handle.translate(-pivot.x, -pivot.y, -pivot.z);
  add(handle, mBody, handset, "handle");

  const ear = new THREE.CylinderGeometry(0.022, 0.031, 0.034, 16);
  ear.translate(-0.072, 0.125, -0.04);
  mapUV(ear, bodyFn);
  ear.translate(-pivot.x, -pivot.y, -pivot.z);
  add(ear, mBody, handset, "earpiece");

  const mouth = new THREE.CylinderGeometry(0.019, 0.027, 0.034, 16);
  mouth.translate(0.072, 0.125, -0.04);
  mapUV(mouth, bodyFn);
  mouth.translate(-pivot.x, -pivot.y, -pivot.z);
  add(mouth, mBody, handset, "mouthpiece");

  // --- cords (the line cord is cut) ---
  handset.updateMatrixWorld(true);
  const cupBack = handset.localToWorld(new THREE.Vector3(-0.074, -0.014, -0.032));
  const cordA = new THREE.CatmullRomCurve3([
    cupBack,
    new THREE.Vector3(-0.112, 0.108, -0.085),
    new THREE.Vector3(-0.122, 0.065, -0.085),
    new THREE.Vector3(-0.113, 0.03, -0.06),
    new THREE.Vector3(-0.1, 0.02, -0.052),
  ]);
  add(mapUV(new THREE.TubeGeometry(cordA, 10, 0.004, 5, false), swatch(RUBBER, 0.5, 0.5)), mDark, root, "handset cord");

  const cordB = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.03, 0.014, -0.09),
    new THREE.Vector3(0.045, 0.0045, -0.125),
    new THREE.Vector3(0.0, 0.0035, -0.16),
    new THREE.Vector3(-0.045, 0.0035, -0.178),
  ]);
  add(mapUV(new THREE.TubeGeometry(cordB, 8, 0.0035, 5, false), swatch(RUBBER, 0.5, 0.5)), mDark, root, "line cord");

  // frayed copper ends
  for (const [dz, dx] of [[0, 0.003], [0.002, -0.003]]) {
    const w = new THREE.ConeGeometry(0.0018, 0.014, 4);
    w.rotateZ(Math.PI / 2); // tip toward -X? cone tip is +Y; rotate to point along -X
    w.rotateZ(Math.PI);
    w.translate(-0.045 - 0.007, 0.0035 + dx * 0, -0.178 + dz + dx);
    add(mapUV(w, swatch(METAL, 0.93, 0.93)), mMetal, root, "wire end");
  }

  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return root;
}
