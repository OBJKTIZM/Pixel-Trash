import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Junk toaster, two slots, about 0.31 x 0.31 x 0.22 m including the dragged cord.
const S = 512;

// Atlas regions in canvas pixels.
const R = {
  chrome: { x: 0, y: 0, w: 256, h: 256 },
  bake: { x: 256, y: 0, w: 256, h: 256 },
  toast: { x: 0, y: 256, w: 128, h: 128 },
  cord: { x: 128, y: 256, w: 64, h: 64 },
  copper: { x: 192, y: 256, w: 64, h: 64 },
  slot: { x: 256, y: 256, w: 64, h: 64 },
  dial: { x: 320, y: 256, w: 128, h: 128 },
  badge: { x: 0, y: 384, w: 256, h: 128 },
};

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvas() {
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = S;
    c.height = S;
    return c;
  }
  return new OffscreenCanvas(S, S);
}

function paint() {
  const c = makeCanvas();
  const g = c.getContext("2d");
  const rnd = rng(7);
  g.fillStyle = "#222";
  g.fillRect(0, 0, S, S);

  // --- worn chrome: brushed steel, grime at the bottom, rust, scorch, scratches
  {
    const r = R.chrome;
    const gr = g.createLinearGradient(0, r.y, 0, r.y + r.h);
    gr.addColorStop(0, "#b9b8b2");
    gr.addColorStop(0.55, "#9c9b95");
    gr.addColorStop(1, "#5d5a52");
    g.fillStyle = gr;
    g.fillRect(r.x, r.y, r.w, r.h);
    for (let i = 0; i < 260; i++) {
      const y = r.y + rnd() * r.h;
      g.fillStyle = rnd() < 0.5 ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.09)";
      g.fillRect(r.x, y, r.w, 1 + rnd() * 1.5);
    }
    // a soft bright reflection band
    const hb = g.createLinearGradient(0, r.y + 60, 0, r.y + 110);
    hb.addColorStop(0, "rgba(255,255,255,0)");
    hb.addColorStop(0.5, "rgba(255,255,255,0.28)");
    hb.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = hb;
    g.fillRect(r.x, r.y + 60, r.w, 50);
    // scorch near the middle and upper edge
    for (let i = 0; i < 5; i++) {
      const cx = r.x + 60 + rnd() * 140, cy = r.y + 20 + rnd() * 90;
      const rad = 30 + rnd() * 40;
      const rg = g.createRadialGradient(cx, cy, 2, cx, cy, rad);
      rg.addColorStop(0, "rgba(40,28,14,0.55)");
      rg.addColorStop(1, "rgba(40,28,14,0)");
      g.fillStyle = rg;
      g.fillRect(r.x, r.y, r.w, r.h);
    }
    // rust blooms, thicker towards the bottom
    for (let i = 0; i < 24; i++) {
      const cx = r.x + rnd() * r.w;
      const cy = r.y + r.h * (0.35 + rnd() * 0.65);
      const rad = 8 + rnd() * 26;
      const rg = g.createRadialGradient(cx, cy, 1, cx, cy, rad);
      rg.addColorStop(0, "rgba(140,64,22,0.85)");
      rg.addColorStop(0.6, "rgba(110,50,20,0.4)");
      rg.addColorStop(1, "rgba(110,50,20,0)");
      g.fillStyle = rg;
      g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
    }
    // grime drips
    for (let i = 0; i < 30; i++) {
      const x = r.x + rnd() * r.w;
      const y0 = r.y + rnd() * r.h * 0.6;
      g.fillStyle = "rgba(30,24,16,0.25)";
      g.fillRect(x, y0, 1 + rnd() * 2, 20 + rnd() * 80);
    }
    // scratches
    g.lineWidth = 1;
    for (let i = 0; i < 26; i++) {
      g.strokeStyle = rnd() < 0.5 ? "rgba(255,255,255,0.45)" : "rgba(20,20,20,0.4)";
      const x = r.x + rnd() * r.w, y = r.y + rnd() * r.h;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (rnd() - 0.5) * 60, y + (rnd() - 0.5) * 24);
      g.stroke();
    }
  }

  // --- bakelite: dark brown-black, chipped and dusty
  {
    const r = R.bake;
    g.fillStyle = "#1d1714";
    g.fillRect(r.x, r.y, r.w, r.h);
    for (let i = 0; i < 400; i++) {
      g.fillStyle = `rgba(${rnd() < 0.5 ? "255,240,220" : "0,0,0"},${0.04 + rnd() * 0.07})`;
      g.fillRect(r.x + rnd() * r.w, r.y + rnd() * r.h, 1 + rnd() * 5, 1 + rnd() * 3);
    }
    for (let i = 0; i < 10; i++) {
      const cx = r.x + rnd() * r.w, cy = r.y + rnd() * r.h, rad = 10 + rnd() * 24;
      const rg = g.createRadialGradient(cx, cy, 1, cx, cy, rad);
      rg.addColorStop(0, "rgba(120,100,80,0.35)");
      rg.addColorStop(1, "rgba(120,100,80,0)");
      g.fillStyle = rg;
      g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
    }
    g.strokeStyle = "rgba(190,170,150,0.5)";
    for (let i = 0; i < 12; i++) {
      const x = r.x + rnd() * r.w, y = r.y + rnd() * r.h;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (rnd() - 0.5) * 30, y + (rnd() - 0.5) * 30);
      g.stroke();
    }
  }

  // --- burnt toast: pale crust ring, charred middle
  {
    const r = R.toast;
    g.fillStyle = "#7a4a1c";
    g.fillRect(r.x, r.y, r.w, r.h);
    g.fillStyle = "#3a2210";
    g.fillRect(r.x + 10, r.y + 10, r.w - 20, r.h - 20);
    for (let i = 0; i < 30; i++) {
      const cx = r.x + 14 + rnd() * (r.w - 28), cy = r.y + 14 + rnd() * (r.h - 28);
      const rad = 4 + rnd() * 14;
      const rg = g.createRadialGradient(cx, cy, 1, cx, cy, rad);
      const dark = rnd() < 0.6;
      rg.addColorStop(0, dark ? "rgba(8,6,4,0.9)" : "rgba(140,90,40,0.7)");
      rg.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = rg;
      g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
    }
  }

  // --- cord: dull black rubber with a faint twist
  {
    const r = R.cord;
    g.fillStyle = "#17171a";
    g.fillRect(r.x, r.y, r.w, r.h);
    for (let i = -r.h; i < r.w; i += 6) {
      g.strokeStyle = "rgba(90,90,100,0.35)";
      g.beginPath();
      g.moveTo(r.x + i, r.y + r.h);
      g.lineTo(r.x + i + r.h, r.y);
      g.stroke();
    }
  }

  // --- copper wire
  g.fillStyle = "#b7662d";
  g.fillRect(R.copper.x, R.copper.y, R.copper.w, R.copper.h);
  g.fillStyle = "#e09256";
  g.fillRect(R.copper.x, R.copper.y + 20, R.copper.w, 10);

  // --- slot black
  g.fillStyle = "#050404";
  g.fillRect(R.slot.x, R.slot.y, R.slot.w, R.slot.h);

  // --- dial face: circle inscribed in the region, ticks and a pointer
  {
    const r = R.dial;
    g.fillStyle = "#1b1511";
    g.fillRect(r.x, r.y, r.w, r.h);
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    g.fillStyle = "#2c241e";
    g.beginPath();
    g.arc(cx, cy, r.w * 0.5 - 2, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#14100d";
    g.beginPath();
    g.arc(cx, cy, r.w * 0.3, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#cfc4a8";
    g.lineWidth = 3;
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * 0.75 + (i / 6) * Math.PI * 1.5;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * r.w * 0.36, cy + Math.sin(a) * r.w * 0.36);
      g.lineTo(cx + Math.cos(a) * r.w * 0.46, cy + Math.sin(a) * r.w * 0.46);
      g.stroke();
    }
    g.strokeStyle = "#d8cdb0";
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + 10, cy - r.w * 0.28);
    g.stroke();
    g.fillStyle = "rgba(140,64,22,0.4)";
    g.beginPath();
    g.arc(cx + 24, cy + 22, 16, 0, Math.PI * 2);
    g.fill();
  }

  // --- badge: cream enamel plate with an invented name, worn through
  {
    const r = R.badge;
    g.fillStyle = "#d8cdae";
    g.fillRect(r.x, r.y, r.w, r.h);
    g.fillStyle = "#a02a1e";
    g.fillRect(r.x, r.y + 8, r.w, 54);
    g.fillStyle = "#efe6cc";
    g.font = "bold 40px sans-serif";
    g.textAlign = "center";
    g.fillText("TOSTA-MAX", r.x + r.w / 2, r.y + 50);
    g.fillStyle = "#40342a";
    g.font = "bold 24px sans-serif";
    g.fillText("2 SLICE  AUTO", r.x + r.w / 2, r.y + 100);
    g.fillStyle = "#1a140f";
    g.fillRect(r.x, r.y, r.w, 4);
    g.fillRect(r.x, r.y + r.h - 4, r.w, 4);
    for (let i = 0; i < 40; i++) {
      const cx = r.x + rnd() * r.w, cy = r.y + rnd() * r.h, rad = 3 + rnd() * 10;
      g.fillStyle = rnd() < 0.5 ? "rgba(120,60,24,0.7)" : "rgba(60,50,40,0.55)";
      g.beginPath();
      g.arc(cx, cy, rad, 0, Math.PI * 2);
      g.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---- helpers
function toRegion(geo, r, mode) {
  const uv = geo.attributes.uv;
  const pad = 2;
  const put = (a, b) => [
    (r.x + pad + a * (r.w - 2 * pad)) / S,
    1 - (r.y + pad + (1 - b) * (r.h - 2 * pad)) / S,
  ];
  if (mode === "raw") {
    for (let i = 0; i < uv.count; i++) {
      const [u, v] = put(uv.getX(i), uv.getY(i));
      uv.setXY(i, u, v);
    }
  } else {
    geo.computeBoundingBox();
    const bb = geo.boundingBox;
    const sz = new THREE.Vector3();
    bb.getSize(sz);
    const n = geo.attributes.normal, p = geo.attributes.position;
    const f = (v, lo, s) => (s > 1e-6 ? (v - lo) / s : 0.5);
    for (let i = 0; i < uv.count; i++) {
      const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
      let a, b;
      if (ay >= ax && ay >= az) {
        a = f(p.getX(i), bb.min.x, sz.x);
        b = f(p.getZ(i), bb.min.z, sz.z);
      } else if (ax >= az) {
        a = f(p.getZ(i), bb.min.z, sz.z);
        b = f(p.getY(i), bb.min.y, sz.y);
      } else {
        a = f(p.getX(i), bb.min.x, sz.x);
        b = f(p.getY(i), bb.min.y, sz.y);
      }
      const [u, v] = put(a, b);
      uv.setXY(i, u, v);
    }
  }
  return geo;
}

function box(w, h, d, skip = []) {
  let g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
  if (skip.length) {
    // faces in order: +x -x +y -y +z -z, six vertices each
    const keep = [];
    for (let f = 0; f < 6; f++) if (!skip.includes(f)) keep.push(f);
    const out = new THREE.BufferGeometry();
    for (const name of ["position", "normal", "uv"]) {
      const a = g.attributes[name];
      const sz = a.itemSize;
      const arr = new Float32Array(keep.length * 6 * sz);
      keep.forEach((f, k) => {
        for (let j = 0; j < 6 * sz; j++) arr[k * 6 * sz + j] = a.array[f * 6 * sz + j];
      });
      out.setAttribute(name, new THREE.BufferAttribute(arr, sz));
    }
    g = out;
  }
  return g;
}

const mat4 = (px, py, pz, rx = 0, ry = 0, rz = 0) =>
  new THREE.Matrix4().compose(
    new THREE.Vector3(px, py, pz),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
    new THREE.Vector3(1, 1, 1)
  );

function at(geo, px, py, pz, rx, ry, rz) {
  geo.applyMatrix4(mat4(px, py, pz, rx, ry, rz));
  return geo;
}

// Octagonal prism along X: a toaster body with chamfered top and bottom edges.
function octPrism(scale, len) {
  const pts = [
    [-0.075, 0], [0.075, 0], [0.085, 0.015], [0.085, 0.12],
    [0.06, 0.17], [-0.06, 0.17], [-0.085, 0.12], [-0.085, 0.015],
  ];
  const shape = new THREE.Shape();
  pts.forEach(([x, y], i) => {
    const X = x * scale, Y = 0.085 + (y - 0.085) * scale;
    if (i === 0) shape.moveTo(X, Y);
    else shape.lineTo(X, Y);
  });
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, { depth: len, bevelEnabled: false, steps: 1 });
  g.translate(0, 0, -len / 2);
  g.rotateY(-Math.PI / 2); // local x -> world z, extrusion -> world x
  g.computeVertexNormals();
  return g;
}

export default function make() {
  const tex = paint();
  const metal = new THREE.MeshStandardMaterial({ map: tex, metalness: 0.75, roughness: 0.5 });
  const plastic = new THREE.MeshStandardMaterial({ map: tex, metalness: 0.0, roughness: 0.72 });

  const M = []; // metal parts
  const P = []; // plastic parts
  const BASE = 0.012;

  // body
  M.push(at(toRegion(octPrism(1, 0.26), R.chrome, "box"), 0, BASE, 0));
  // bakelite end caps, a little bigger than the body
  for (const s of [1, -1]) {
    const cap = octPrism(1.04, 0.012);
    P.push(at(toRegion(cap, R.bake, "box"), s * 0.136, BASE, 0));
  }
  // base plate, set in under the body
  P.push(at(toRegion(box(0.27, BASE, 0.14), R.bake, "raw"), 0, BASE / 2, 0));

  // slots: raised chrome lip and a black opening
  const topY = BASE + 0.17;
  for (const z of [0.026, -0.026]) {
    M.push(at(toRegion(box(0.22, 0.005, 0.03, [3]), R.chrome, "raw"), 0, topY + 0.0025, z));
    const hole = new THREE.PlaneGeometry(0.2, 0.017).rotateX(-Math.PI / 2).toNonIndexed();
    P.push(at(toRegion(hole, R.slot, "raw"), 0, topY + 0.0053, z));
  }

  // a charred slice stuck in the back slot
  {
    const sh = new THREE.Shape();
    const pts = [
      [-0.05, 0], [0.05, 0], [0.05, 0.034], [0.058, 0.05],
      [0.042, 0.066], [-0.042, 0.066], [-0.058, 0.05], [-0.05, 0.034],
    ];
    pts.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
    sh.closePath();
    const t = new THREE.ExtrudeGeometry(sh, { depth: 0.011, bevelEnabled: false, steps: 1 });
    t.translate(0, 0, -0.0055);
    t.computeVertexNormals();
    toRegion(t, R.toast, "box");
    P.push(at(t, -0.02, topY - 0.02, -0.026, 0.05, 0.0, 0.07));
  }

  // lever on the +X end: track, stem and paddle, knocked crooked
  {
    const trackG = new THREE.PlaneGeometry(0.012, 0.085).rotateY(Math.PI / 2).toNonIndexed();
    P.push(at(toRegion(trackG, R.slot, "raw"), 0.1425, 0.1, 0));
    const px = 0.142, py = 0.115;
    const lever = [
      at(toRegion(box(0.022, 0.012, 0.012), R.bake, "raw"), 0.153, py, 0),
      at(toRegion(box(0.014, 0.03, 0.034), R.bake, "raw"), 0.171, py, 0),
    ];
    for (const g of lever) {
      g.applyMatrix4(mat4(-px, -py, 0));
      g.applyMatrix4(mat4(0, 0, 0, 0, 0, -0.32));
      g.applyMatrix4(mat4(px, py - 0.025, 0));
      P.push(g);
    }
  }

  // browning dial on the front
  {
    const d = new THREE.CylinderGeometry(0.021, 0.021, 0.014, 8, 1, false);
    d.rotateX(Math.PI / 2);
    d.toNonIndexed();
    const dd = d.toNonIndexed();
    P.push(at(toRegion(dd, R.dial, "raw"), 0.07, 0.085, 0.085 + 0.007, 0, 0, 0.0));
  }

  // badge plate on the front
  {
    const b = new THREE.PlaneGeometry(0.07, 0.035).toNonIndexed();
    P.push(at(toRegion(b, R.badge, "raw"), -0.06, 0.1, 0.0862));
  }

  // cord, torn off and dragged out the back
  {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.08, 0.04, -0.075),
      new THREE.Vector3(-0.08, 0.02, -0.14),
      new THREE.Vector3(-0.05, 0.005, -0.2),
      new THREE.Vector3(0.0, 0.005, -0.25),
      new THREE.Vector3(0.07, 0.005, -0.28),
      new THREE.Vector3(0.12, 0.005, -0.27),
    ]);
    const tube = new THREE.TubeGeometry(curve, 5, 0.0045, 4, false).toNonIndexed();
    P.push(toRegion(tube, R.cord, "raw"));
    const tan = curve.getTangent(1);
    const end = curve.getPoint(1);
    const rotY = Math.atan2(-tan.z, tan.x);
    const wires = box(0.02, 0.006, 0.008);
    wires.translate(0.01, 0, 0);
    M.push(at(toRegion(wires, R.copper, "raw"), end.x, 0.005, end.z, 0, rotY, 0));
  }

  const group = new THREE.Group();
  group.name = "toaster";
  const mk = (list, m, name) => {
    const geo = mergeGeometries(list, false);
    const mesh = new THREE.Mesh(geo, m);
    mesh.name = name;
    group.add(mesh);
  };
  mk(M, metal, "toaster_metal");
  mk(P, plastic, "toaster_plastic");
  return group;
}
