import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Table fan, junk. Metres, Y up, front +Z, origin on the ground under the middle.
// One 1024 texture, four 512 quarters: A plastic, B metal, C blade, D swatches
// (black rubber, red button, logo disc, copper).

const W = 1024;
const REG = {
  plastic: [0, 0, 512, 512],
  metal: [512, 0, 512, 512],
  blade: [0, 512, 512, 512],
  rubber: [512, 512, 256, 256],
  red: [768, 512, 256, 256],
  logo: [512, 768, 256, 256],
  copper: [768, 768, 256, 256],
};

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = W;
  const x = c.getContext("2d");
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rr = (a, b) => a + (b - a) * rnd();

  const blotch = (rx, ry, rw, rh, col, n, rmin, rmax, alpha) => {
    for (let i = 0; i < n; i++) {
      const px = rx + rnd() * rw, py = ry + rnd() * rh, r = rr(rmin, rmax);
      const g = x.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, `rgba(${col},${alpha})`);
      g.addColorStop(1, `rgba(${col},0)`);
      x.fillStyle = g;
      x.fillRect(px - r, py - r, r * 2, r * 2);
    }
  };
  const clip = (r, fn) => {
    x.save();
    x.beginPath();
    x.rect(r[0], r[1], r[2], r[3]);
    x.clip();
    fn(r[0], r[1], r[2], r[3]);
    x.restore();
  };

  // A: faded sage plastic, yellowed, grimy toward the bottom edge (low v)
  clip(REG.plastic, (X, Y, w, h) => {
    x.fillStyle = "#a9bdad";
    x.fillRect(X, Y, w, h);
    blotch(X, Y, w, h, "205,180,100", 40, 30, 90, 0.16);
    blotch(X, Y, w, h, "120,140,125", 30, 20, 70, 0.15);
    for (let i = 0; i < 90; i++) {
      x.fillStyle = `rgba(70,50,30,${rr(0.05, 0.16)})`;
      const sx = X + rnd() * w;
      x.fillRect(sx, Y + rnd() * h * 0.4, rr(1, 5), rr(40, 260));
    }
    const g = x.createLinearGradient(0, Y + h * 0.45, 0, Y + h);
    g.addColorStop(0, "rgba(60,45,30,0)");
    g.addColorStop(1, "rgba(50,38,26,0.65)");
    x.fillStyle = g;
    x.fillRect(X, Y, w, h);
    blotch(X, Y + h * 0.5, w, h * 0.5, "45,35,25", 40, 10, 50, 0.3);
    for (let i = 0; i < 1800; i++) {
      x.fillStyle = `rgba(40,30,20,${rr(0.1, 0.4)})`;
      x.fillRect(X + rnd() * w, Y + rnd() * h, rr(1, 3), rr(1, 3));
    }
    x.lineWidth = 1;
    for (let i = 0; i < 60; i++) {
      x.strokeStyle = `rgba(235,235,215,${rr(0.15, 0.4)})`;
      const px = X + rnd() * w, py = Y + rnd() * h;
      x.beginPath();
      x.moveTo(px, py);
      x.lineTo(px + rr(-60, 60), py + rr(-60, 60));
      x.stroke();
    }
  });

  // B: grey steel gone to rust
  clip(REG.metal, (X, Y, w, h) => {
    x.fillStyle = "#9da3a4";
    x.fillRect(X, Y, w, h);
    for (let i = 0; i < 160; i++) {
      x.fillStyle = rnd() < 0.5 ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)";
      x.fillRect(X, Y + rnd() * h, w, rr(1, 4));
    }
    blotch(X, Y, w, h, "125,70,32", 120, 8, 40, 0.65);
    blotch(X, Y, w, h, "90,50,25", 60, 5, 20, 0.7);
    blotch(X, Y, w, h, "190,110,50", 50, 6, 25, 0.45);
    for (let i = 0; i < 1500; i++) {
      x.fillStyle = `rgba(50,30,20,${rr(0.2, 0.6)})`;
      x.fillRect(X + rnd() * w, Y + rnd() * h, rr(1, 3), rr(1, 3));
    }
  });

  // C: smoky blade plastic with radial dust streaks (v along the blade, up = tip)
  clip(REG.blade, (X, Y, w, h) => {
    x.fillStyle = "#587280";
    x.fillRect(X, Y, w, h);
    for (let i = 0; i < 140; i++) {
      x.fillStyle = rnd() < 0.5
        ? `rgba(190,190,175,${rr(0.04, 0.14)})`
        : `rgba(20,25,30,${rr(0.05, 0.18)})`;
      x.fillRect(X + rnd() * w, Y + rnd() * h * 0.5, rr(2, 10), rr(100, 380));
    }
    const g = x.createLinearGradient(0, Y + h * 0.5, 0, Y + h);
    g.addColorStop(0, "rgba(30,28,22,0)");
    g.addColorStop(1, "rgba(30,28,22,0.6)");
    x.fillStyle = g;
    x.fillRect(X, Y, w, h);
    blotch(X, Y, w, h, "200,195,170", 30, 20, 80, 0.12);
    blotch(X, Y, w, h, "30,25,20", 20, 10, 40, 0.3);
    for (let i = 0; i < 1000; i++) {
      x.fillStyle = `rgba(20,20,20,${rr(0.1, 0.35)})`;
      x.fillRect(X + rnd() * w, Y + rnd() * h, rr(1, 3), rr(1, 3));
    }
  });

  clip(REG.rubber, (X, Y, w, h) => {
    x.fillStyle = "#1d1d1e";
    x.fillRect(X, Y, w, h);
    for (let i = 0; i < 300; i++) {
      x.fillStyle = `rgba(120,120,120,${rr(0.04, 0.12)})`;
      x.fillRect(X + rnd() * w, Y + rnd() * h, rr(1, 4), rr(1, 4));
    }
  });
  clip(REG.red, (X, Y, w, h) => {
    x.fillStyle = "#a63026";
    x.fillRect(X, Y, w, h);
    blotch(X, Y, w, h, "230,200,160", 12, 15, 40, 0.18);
    blotch(X, Y, w, h, "50,20,15", 12, 10, 30, 0.3);
  });
  clip(REG.copper, (X, Y, w, h) => {
    x.fillStyle = "#b5642f";
    x.fillRect(X, Y, w, h);
    blotch(X, Y, w, h, "60,110,90", 10, 10, 30, 0.3);
  });
  // logo disc: brushed metal, ring and three-blade mark
  clip(REG.logo, (X, Y, w, h) => {
    x.fillStyle = "#8c9092";
    x.fillRect(X, Y, w, h);
    const cx = X + w / 2, cy = Y + h / 2;
    x.strokeStyle = "#262626";
    x.lineWidth = 7;
    x.beginPath();
    x.arc(cx, cy, 88, 0, Math.PI * 2);
    x.stroke();
    x.fillStyle = "#262626";
    for (let i = 0; i < 3; i++) {
      x.save();
      x.translate(cx, cy);
      x.rotate((i * Math.PI * 2) / 3);
      x.beginPath();
      x.moveTo(0, 0);
      x.quadraticCurveTo(46, -20, 14, -72);
      x.quadraticCurveTo(-8, -34, 0, 0);
      x.fill();
      x.restore();
    }
    blotch(X, Y, w, h, "60,40,25", 10, 10, 30, 0.35);
  });

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// remap a geometry's 0..1 uvs into a rect of the atlas (with a small inset)
function region(geo, r) {
  const ins = 6;
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    uv.setXY(
      i,
      (r[0] + ins + u * (r[2] - 2 * ins)) / W,
      1 - (r[1] + ins + (1 - v) * (r[3] - 2 * ins)) / W
    );
  }
  return geo;
}

function put(geo, reg, o = {}) {
  if (o.rx) geo.rotateX(o.rx);
  if (o.ry) geo.rotateY(o.ry);
  if (o.rz) geo.rotateZ(o.rz);
  geo.translate(o.x || 0, o.y || 0, o.z || 0);
  return region(geo, REG[reg]);
}

// thin tube along points; frames = [a, b] unit vectors for each point
function tube(pts, frames, r, sides = 3, closed = false) {
  const pos = [], uv = [], idx = [];
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const [a, b] = frames[i];
    for (let j = 0; j < sides; j++) {
      const ang = (j / sides) * Math.PI * 2;
      const c = Math.cos(ang) * r, s = Math.sin(ang) * r;
      pos.push(
        pts[i].x + a.x * c + b.x * s,
        pts[i].y + a.y * c + b.y * s,
        pts[i].z + a.z * c + b.z * s
      );
      uv.push(i / (closed ? n : n - 1), j / sides);
    }
  }
  // handedness decides winding
  const t = new THREE.Vector3().subVectors(pts[1], pts[0]);
  const hand = Math.sign(new THREE.Vector3().crossVectors(frames[0][0], frames[0][1]).dot(t)) || 1;
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const i2 = (i + 1) % n;
    for (let j = 0; j < sides; j++) {
      const j2 = (j + 1) % sides;
      const a = i * sides + j, b = i * sides + j2, c = i2 * sides + j, d = i2 * sides + j2;
      if (hand > 0) idx.push(a, b, c, b, d, c);
      else idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// push the front of the guard in where something fell on it
function dent(p) {
  if (p.z < 0.005) return p;
  const cx = 0.105, cy = 0.075;
  const d2 = (p.x - cx) ** 2 + (p.y - cy) ** 2;
  const k = Math.exp(-d2 / (2 * 0.05 * 0.05));
  p.z -= 0.04 * k;
  p.x -= cx * 0.12 * k;
  p.y -= cy * 0.12 * k;
  return p;
}

function ring(r, z, segs, rad) {
  const pts = [], fr = [];
  for (let i = 0; i < segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    pts.push(dent(V(r * Math.cos(th), r * Math.sin(th), z)));
    fr.push([V(Math.cos(th), Math.sin(th), 0), V(0, 0, 1)]);
  }
  return tube(pts, fr, rad, 3, true);
}

function spoke(th, prof, rad) {
  const e = V(Math.cos(th), Math.sin(th), 0);
  const q = V(-Math.sin(th), Math.cos(th), 0);
  const pts = prof.map(([r, z]) => dent(V(e.x * r, e.y * r, z)));
  const fr = pts.map((p, i) => {
    const t = new THREE.Vector3()
      .subVectors(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)])
      .normalize();
    const b = new THREE.Vector3().crossVectors(q, t).normalize();
    return [q, b];
  });
  return tube(pts, fr, rad, 3);
}

function bladeGeo(broken) {
  // stations: radius, chord width, pitch (rad)
  const st = [
    [0.02, 0.03, 0.7],
    [0.055, 0.054, 0.56],
    [0.095, 0.07, 0.42],
    [0.13, 0.064, 0.32],
    [0.148, 0.038, 0.26],
  ];
  const cols = [-0.42, 0, 0.58];
  const pos = [], uv = [], idx = [];
  const nst = broken ? 4 : 5;
  for (let i = 0; i < nst; i++) {
    const [s, w, ph] = st[i];
    for (let j = 0; j < 3; j++) {
      const xc = cols[j] * w;
      const zc = j === 1 ? 0.1 * w : 0;
      let y = s;
      if (broken && i === 3) y = [0.123, 0.102, 0.113][j];
      const cp = Math.cos(ph), sp = Math.sin(ph);
      pos.push(xc * cp + zc * sp, y, -xc * sp + zc * cp);
      uv.push(j / 2, (s - 0.02) / 0.13);
    }
  }
  for (let i = 0; i < nst - 1; i++)
    for (let j = 0; j < 2; j++) {
      const a = i * 3 + j, b = a + 1, c = a + 3, d = a + 4;
      idx.push(a, b, c, b, d, c);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export default function make() {
  const tex = makeTexture();
  const plastic = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, metalness: 0.0 });
  const metal = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.45 });
  const bladeMat = new THREE.MeshStandardMaterial({
    map: tex, roughness: 0.4, metalness: 0.0, side: THREE.DoubleSide,
  });

  const root = new THREE.Group();
  root.name = "table-fan";
  const POST_Z = -0.04;

  // ---------- static: base, post, panel, cord ----------
  const sp = [], sm = [];

  const baseProfile = [
    [0.1, 0.0], [0.106, 0.008], [0.106, 0.02], [0.092, 0.033], [0.045, 0.038], [0.03, 0.05],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  sp.push(put(new THREE.LatheGeometry(baseProfile, 14), "plastic", { z: POST_Z }));
  // control slab at the front of the base, two keys left (the third snapped off)
  sp.push(put(new THREE.BoxGeometry(0.09, 0.02, 0.04), "plastic", { y: 0.034, z: 0.03 }));
  sp.push(put(new THREE.BoxGeometry(0.019, 0.012, 0.017), "red", { x: -0.028, y: 0.05, z: 0.032 }));
  sp.push(put(new THREE.BoxGeometry(0.019, 0.012, 0.017), "red", { x: 0.0, y: 0.05, z: 0.032 }));
  sp.push(put(new THREE.BoxGeometry(0.009, 0.004, 0.017), "red", { x: 0.033, y: 0.046, z: 0.032 }));
  // collar
  sp.push(put(new THREE.CylinderGeometry(0.024, 0.03, 0.02, 8, 1, false), "plastic", { y: 0.055, z: POST_Z }));
  // post
  sm.push(put(new THREE.CylinderGeometry(0.0125, 0.0125, 0.19, 8, 1, true), "metal", { y: 0.14, z: POST_Z }));

  // cord, cut off
  const cp = [
    V(0, 0.015, -0.14), V(0, 0.006, -0.19), V(0.03, 0.0045, -0.25),
    V(0.09, 0.0045, -0.28), V(0.16, 0.0045, -0.3), V(0.21, 0.0045, -0.34),
  ];
  const cfr = cp.map(() => [V(1, 0, 0), V(0, 1, 0)]);
  sp.push(put(tube(cp, cfr, 0.0045, 4), "rubber"));
  const end = cp[cp.length - 1];
  for (const dx of [-0.003, 0.003]) {
    const sp2 = [V(end.x + dx, end.y, end.z), V(end.x + dx * 3, end.y + 0.002, end.z - 0.025)];
    sp.push(put(tube(sp2, [[V(1, 0, 0), V(0, 1, 0)], [V(1, 0, 0), V(0, 1, 0)]], 0.0015, 3), "copper"));
  }

  const sPlastic = new THREE.Mesh(mergeGeometries(sp, false), plastic);
  const sMetal = new THREE.Mesh(mergeGeometries(sm, false), metal);
  root.add(sPlastic, sMetal);

  // ---------- head ----------
  const head = new THREE.Group();
  head.position.set(0, 0.3, POST_Z);
  head.rotation.x = -0.13; // tilted up, nose to the sky
  const axis = new THREE.Group();
  axis.position.z = -POST_Z; // the fan's axis passes through the origin in z
  head.add(axis);
  root.add(head);

  const hp = [], hm = [];

  // motor housing (lathe about Z)
  const hProfile = [
    [0.0, -0.14], [0.034, -0.14], [0.054, -0.108], [0.058, -0.06], [0.052, -0.016], [0.0, -0.014],
  ].map(([r, z]) => new THREE.Vector2(r, z));
  hp.push(put(new THREE.LatheGeometry(hProfile, 12), "plastic", { rx: Math.PI / 2 }));
  // spinner
  hp.push(put(new THREE.CylinderGeometry(0.013, 0.03, 0.04, 12), "plastic", { rx: Math.PI / 2, z: 0.012 }));
  // oscillation knob on top, a little crooked
  hp.push(put(new THREE.CylinderGeometry(0.0045, 0.0045, 0.03, 6, 1, true), "rubber", { y: 0.072, z: -0.085 }));
  hp.push(put(new THREE.CylinderGeometry(0.011, 0.011, 0.01, 8), "rubber", { y: 0.091, z: -0.085, rz: 0.12 }));
  // logo disc on the front of the grill
  hp.push(put(new THREE.CylinderGeometry(0.026, 0.026, 0.008, 12), "logo", { rx: Math.PI / 2, z: 0.074 }));
  // tilt knobs
  for (const s of [-1, 1])
    hp.push(put(new THREE.CylinderGeometry(0.013, 0.013, 0.012, 8), "rubber", { rz: Math.PI / 2, x: s * 0.084, z: POST_Z }));

  // yoke: U-bracket from post to housing
  hm.push(put(new THREE.BoxGeometry(0.152, 0.012, 0.03), "metal", { y: -0.066, z: POST_Z }));
  for (const s of [-1, 1])
    hm.push(put(new THREE.BoxGeometry(0.012, 0.08, 0.03), "metal", { x: s * 0.066, y: -0.028, z: POST_Z }));

  // grill
  const SP = 16;
  const mp = (g) => region(g, REG.metal);
  const front = [[0.022, 0.072], [0.09, 0.056], [0.16, 0.014]];
  const back = [[0.16, -0.032], [0.09, -0.058], [0.04, -0.08]];
  for (let i = 0; i < SP; i++) {
    const th = (i / SP) * Math.PI * 2 + 0.2;
    if (i % 2 === 0) hm.push(mp(spoke(th, [...front, ...back], 0.0017)));
    else if (i === 5) hm.push(mp(spoke(th, [front[0], [0.085, 0.057 - 0.004]], 0.0017))); // snapped
    else hm.push(mp(spoke(th, front, 0.0017)));
  }
  hm.push(mp(ring(0.09, 0.056, SP, 0.0019)));
  hm.push(mp(ring(0.125, 0.035, SP, 0.0019)));
  hm.push(mp(ring(0.16, 0.014, SP, 0.0026)));
  hm.push(mp(ring(0.16, -0.032, SP, 0.0026)));

  // blades
  const bl = [];
  for (let i = 0; i < 5; i++) {
    const g = bladeGeo(i === 2);
    g.rotateZ((i / 5) * Math.PI * 2 + 0.35);
    g.translate(0, 0, 0.0);
    bl.push(region(g, REG.blade));
  }

  const hPlastic = new THREE.Mesh(mergeGeometries(hp, false), plastic);
  const hMetal = new THREE.Mesh(mergeGeometries(hm, false), metal);
  const hBlades = new THREE.Mesh(mergeGeometries(bl, false), bladeMat);
  axis.add(hPlastic, hMetal, hBlades);

  return root;
}
