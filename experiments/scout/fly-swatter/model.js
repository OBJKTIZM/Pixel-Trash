import * as THREE from "three";

// Metres. The paddle is laid out in millimetres: s runs from the neck (0) to
// the tip (100), w runs across (-55..55).
const MM = 0.001;
const TEX = 512, PX = 4;                       // paddle region: 4 px per mm
const WIRE_R = 3.8;                            // circumradius of the 3-sided wire
const LIFT = THREE.MathUtils.degToRad(23);     // how far the bent handle holds the paddle up
const SHAFT_ROW = [408, 440], LOOP_ROW = [456, 488];

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function noise2(seed) {
  const r = rng(seed), g = Array.from({ length: 4096 }, r);
  const at = (x, y) => g[((y & 63) << 6) | (x & 63)];
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    let u = x - xi, v = y - yi;
    u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    const a = at(xi, yi) + (at(xi + 1, yi) - at(xi, yi)) * u;
    const b = at(xi, yi + 1) + (at(xi + 1, yi + 1) - at(xi, yi + 1)) * u;
    return a + (b - a) * v;
  };
}

const mix = (a, b, t) => a.map((c, i) => c + (b[i] - c) * t);
const clamp = (t) => Math.min(1, Math.max(0, t));

// fill a rectangle pixel by pixel
function field(g, x0, y0, w, h, fn) {
  const img = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = fn(x + x0, y + y0), i = (y * w + x) * 4;
    img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
  }
  g.putImageData(img, x0, y0);
}

function paintTexture(wireLen) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d", { willReadFrequently: true });
  const R = rng(41), slow = noise2(7), fine = noise2(19), ragged = noise2(31);

  // faded dull red plastic: slow chalky unevenness and a fine grain
  const red = [114, 45, 39], chalk = [131, 79, 70], tan = [103, 57, 39];
  const plastic = (x, y) => {
    let c = mix(red, chalk, clamp((slow(x / 95, y / 95) - 0.42) * 1.7));
    c = mix(c, tan, clamp((slow(x / 70 + 20, y / 70 + 9) - 0.55) * 1.8));
    const k = 1 + (fine(x / 1.8, y / 1.8) - 0.5) * 0.11;
    return c.map((v) => v * k);
  };
  field(g, 0, 0, 512, 400, plastic);

  // raised border rib: a soft dark groove with a light lip
  const X = (w) => (w + 55) * PX, Y = (s) => (100 - s) * PX;
  const inner = (inset) => {
    const i = inset, pts = [[9 + i, -14], [14 + i, -(48 - i)], [23 + i, -(55 - i)],
      [89 - i * 0.4, -(55 - i)], [100 - i, -(45 - i * 0.5)], [100 - i, 45 - i * 0.5],
      [89 - i * 0.4, 55 - i], [23 + i, 55 - i], [14 + i, 48 - i], [9 + i, 14]];
    g.beginPath();
    pts.forEach(([s, w], k) => (k ? g.lineTo(X(w), Y(s)) : g.moveTo(X(w), Y(s))));
    g.closePath();
  };
  g.lineJoin = "round";
  g.strokeStyle = "rgba(178,118,102,0.42)"; g.lineWidth = 8; inner(3.6); g.stroke();
  g.strokeStyle = "rgba(60,18,14,0.5)"; g.lineWidth = 6; inner(5.6); g.stroke();

  // square mesh, cut through, inside the border and clear of the middle rib
  g.save();
  inner(6.6); g.clip();
  const pitch = 8.6, hole = 6.1;
  const holes = [];
  for (let i = -7; i < 7; i++) for (let j = 0; j < 12; j++) {
    const w = (i + 0.5) * pitch, s = 11 + j * pitch;
    holes.push([X(w - hole / 2), Y(s + hole / 2)]);
  }
  const hp = hole * PX;
  const square = (x, y) => { g.beginPath(); g.roundRect(x, y, hp, hp, 4); };
  for (const [x, y] of holes) {
    g.fillStyle = "rgba(60,16,12,0.42)"; square(x - 2.5, y - 2.5); g.fill();
    g.fillStyle = "rgba(196,132,114,0.36)"; square(x + 2.5, y + 2.5); g.fill();
  }
  g.globalCompositeOperation = "destination-out";
  g.fillStyle = "#000";
  for (const [x, y] of holes) { square(x, y); g.fill(); }
  g.restore();

  // the middle rib over the wire, from the neck to two thirds up
  field2(g, X(-3.6), Y(68), 7.2 * PX, 66 * PX, (x, y, u, v) => {
    const end = clamp(v * 5);                                  // fades out at the top
    const lit = u < 0.28 ? 1.16 : u > 0.72 ? 0.74 : 1.0;
    const c = plastic(x, y).map((n) => n * (1 + (lit - 1) * end));
    return [...c, 255 * clamp(v * 9)];
  });

  // brown smears: many faint dabs dragged along a stroke, soft at both ends.
  // Where they lie thick they clog the holes.
  const dab = (x, y, r, col, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${col},${a})`);
    gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const smear = (s0, w0, s1, w1, width, strength) => {
    const dx = X(w1) - X(w0), dy = Y(s1) - Y(s0), l = Math.hypot(dx, dy);
    for (let k = 0; k < 520; k++) {
      const t = R(), body = Math.sin(Math.PI * Math.pow(t, 0.55)) * (1 - 0.45 * t);
      const spread = (R() - 0.5) * width * (0.25 + body) + Math.sin(t * 2.6) * width * 0.35;
      const x = X(w0) + dx * t - (dy / l) * spread, y = Y(s0) + dy * t + (dx / l) * spread;
      dab(x, y, 2.5 + R() * 8 * body, R() < 0.6 ? "56,34,19" : "84,56,28", strength * (0.25 + body));
    }
  };
  smear(40, -40, 82, -2, 40, 0.3);      // the big wipe
  smear(54, -45, 78, -24, 16, 0.19);    // and the streak beside it
  smear(19, -30, 30, -8, 26, 0.24);
  // the drag of the wipe: thin trails running on from it, fading to nothing
  for (const [s0, w0] of [[50, -34], [57, -27], [66, -21]]) {
    for (let k = 0; k < 90; k++) {
      const t = k / 90;
      dab(X(w0 + 30 * t), Y(s0 + 32 * t) + (R() - 0.5) * 5, 2 + 6 * (1 - t), "60,36,20", 0.34 * (1 - t));
    }
  }

  // one dried fly, squashed on the mesh
  g.save();
  g.translate(X(23), Y(43));
  g.rotate(-0.55);
  g.scale(1.15, 1.15);
  const oval = (x, y, rx, ry, rot, style) => {
    g.fillStyle = style; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 7); g.fill();
  };
  for (let k = 0; k < 26; k++) dab((R() - 0.5) * 50, (R() - 0.3) * 54, 5 + R() * 9, "72,40,20", 0.22);
  g.strokeStyle = "#1c130e"; g.lineWidth = 3; g.lineCap = "round";
  for (const [a, b, c, d, e, f] of [[-7, -9, -22, -16, -26, -30], [-8, 0, -26, 1, -33, 10], [-6, 7, -18, 20, -17, 34],
    [7, -9, 21, -19, 33, -20], [8, 0, 24, 6, 28, 18], [6, 7, 13, 23, 24, 30]]) {
    g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.lineTo(e, f); g.stroke();
  }
  oval(-21, 13, 11, 27, 0.72, "rgba(160,148,126,0.86)");
  oval(21, 14, 10, 26, -0.62, "rgba(146,134,114,0.84)");
  g.strokeStyle = "rgba(80,66,54,0.6)"; g.lineWidth = 1.5;
  for (const [x, y] of [[-35, 30], [-27, 34], [33, 30], [25, 35]]) {
    g.beginPath(); g.moveTo(Math.sign(x) * 6, -1); g.lineTo(x, y); g.stroke();
  }
  oval(0, 11, 11, 17, 0.08, "#231a14");
  oval(0, -5, 11, 11, 0, "#171210");
  oval(0, -19, 8.5, 7, 0, "#1e1511");
  oval(-5, -20, 3.6, 4.2, 0, "#5a2517");
  oval(5, -20, 3.6, 4.2, 0, "#5a2517");
  oval(-3, 8, 3, 8, 0.2, "rgba(120,96,70,0.5)");
  g.restore();

  // plain plastic for the neck, and the dark of the fly's raised body
  field(g, 452, 0, 60, 200, plastic);
  field(g, 452, 220, 60, 60, (x, y) => {
    const k = 0.8 + fine(x / 3, y / 3) * 0.55;
    return [34 * k, 25 * k, 19 * k];
  });

  // twisted wire, rusted: two strands wound round each other. Dull steel is
  // left along the middle of the shaft; rust creeps in from the neck and loop.
  const wire = ([y0, y1], len, rustAt) => {
    field(g, 0, y0 - 6, 512, y1 - y0 + 12, (x, y) => {
      const mm = (x / 512) * len, v = (y - y0) / (y1 - y0);
      const amount = rustAt(x / 512) + (ragged(mm / 16, v * 3) - 0.5) * 0.35 + (ragged(mm / 4, v * 9) - 0.5) * 0.3;
      const steel = [103, 98, 90];
      const rust = mix([80, 56, 42], [102, 72, 51], clamp((slow(mm / 9, v * 4) - 0.35) * 2));
      let c = mix(steel, rust, clamp((amount - 0.4) * 3));
      const p = (((mm / 13 + v * 2) % 1) + 1) % 1;              // the twist
      const twist = 0.74 + 0.36 * Math.pow(Math.sin(Math.PI * p), 0.6);
      const k = twist * (1 + (fine(x / 1.5, y / 1.5) - 0.5) * 0.16);
      return c.map((n) => n * k);
    });
  };
  wire(SHAFT_ROW, wireLen.shaft, (t) => 0.4 + 0.6 * clamp(1 - t * 3.2) + 0.65 * clamp((t - 0.5) * 2.4));
  wire(LOOP_ROW, wireLen.loop, () => 0.92);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// like field(), with alpha and local 0..1 coordinates, blended over what is there
function field2(g, x0, y0, w, h, fn) {
  const cv = document.createElement("canvas");
  cv.width = Math.round(w); cv.height = Math.round(h);
  const c = cv.getContext("2d"), img = c.createImageData(cv.width, cv.height);
  for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) {
    const px = fn(x0 + x, y0 + y, x / (cv.width - 1), y / (cv.height - 1));
    img.data.set(px, (y * cv.width + x) * 4);
  }
  c.putImageData(img, 0, 0);
  g.drawImage(cv, x0, y0);
}

function builder() {
  const pos = [], uv = [], nor = [];
  const uvPx = ([x, y]) => [x / TEX, 1 - y / TEX];
  return {
    tri(p, t, n) {
      let flat = null;
      if (!n) flat = new THREE.Vector3().subVectors(p[1], p[0]).cross(new THREE.Vector3().subVectors(p[2], p[0])).normalize();
      for (let i = 0; i < 3; i++) {
        pos.push(p[i].x, p[i].y, p[i].z);
        uv.push(...uvPx(t[i]));
        const m = n ? n[i] : flat;
        nor.push(m.x, m.y, m.z);
      }
    },
    geometry() {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      return geo;
    },
  };
}

// a mitred 3-sided tube along a path, flat face down
function tube(b, path, row, from, to, total) {
  const up = new THREE.Vector3(0, 1, 0);
  const dirs = [], lens = [0];
  for (let i = 0; i < path.length - 1; i++) {
    const d = path[i + 1].clone().sub(path[i]);
    lens.push(lens[i] + d.length());
    dirs.push(d.normalize());
  }
  const angles = [-150, -30, 90, 210].map(THREE.MathUtils.degToRad);
  const ring = (i, seg) => {
    const d = dirs[seg], side = new THREE.Vector3().crossVectors(up, d).normalize();
    const top = new THREE.Vector3().crossVectors(d, side);
    const a = dirs[Math.max(0, i - 1)], c = dirs[Math.min(dirs.length - 1, i)];
    const mitre = a.clone().add(c).normalize();
    return angles.map((an) => {
      const o = side.clone().multiplyScalar(Math.cos(an)).addScaledVector(top, Math.sin(an));
      const off = o.clone().multiplyScalar(WIRE_R * MM);
      off.addScaledVector(d, -off.dot(mitre) / d.dot(mitre));
      return { p: path[i].clone().add(off), n: o };
    });
  };
  for (let s = from; s < to; s++) {
    const A = ring(s, s), B = ring(s + 1, s);
    const x0 = ((lens[s] - lens[from]) / total) * 512, x1 = ((lens[s + 1] - lens[from]) / total) * 512;
    for (let k = 0; k < 3; k++) {
      const v0 = row[0] + ((row[1] - row[0]) * k) / 3, v1 = row[0] + ((row[1] - row[0]) * (k + 1)) / 3;
      const q = [A[k], A[k + 1], B[k + 1], B[k]], t = [[x0, v0], [x0, v1], [x1, v1], [x1, v0]];
      for (const [i, j, l] of [[0, 1, 2], [0, 2, 3]]) {
        b.tri([q[i].p, q[j].p, q[l].p], [t[i], t[j], t[l]], [q[i].n, q[j].n, q[l].n]);
      }
    }
  }
}

export default function make() {
  const V = (x, y, z) => new THREE.Vector3(x * MM, y * MM, z * MM);
  const floor = WIRE_R / 2;                     // wire centre height when flat

  // handle path, from inside the neck back to the hanging loop (turned round at the end)
  const BEND = 85;                              // z of the kink that props the paddle up
  const along = (d, lift = 0) =>               // a point d mm up the raised part
    V(0, floor + d * Math.sin(LIFT) + lift * Math.cos(LIFT), BEND + d * Math.cos(LIFT) - lift * Math.sin(LIFT));
  const neckAt = 80;                            // mm from the bend to the paddle's own s = 0
  const J = V(0, floor, -122);
  const path = [
    along(neckAt - 18), along(11), V(0, floor, BEND - 11), J,
    V(12, floor, -142), V(20, floor, -162), V(14, floor, -179), V(0, floor, -186),
    V(-14, floor, -179), V(-20, floor, -162), V(-12, floor, -142), J.clone(),
  ];
  const lengthOf = (a, b2) => { let l = 0; for (let i = a; i < b2; i++) l += path[i].distanceTo(path[i + 1]); return l; };
  const wireLen = { shaft: lengthOf(0, 3), loop: lengthOf(3, path.length - 1) };

  const tex = paintTexture({ shaft: wireLen.shaft / MM, loop: wireLen.loop / MM });
  const mat = new THREE.MeshStandardMaterial({
    map: tex, roughness: 0.68, metalness: 0.08, side: THREE.DoubleSide, alphaTest: 0.42,
  });

  const handle = builder();
  tube(handle, path, SHAFT_ROW, 0, 3, wireLen.shaft);
  tube(handle, path, LOOP_ROW, 3, path.length - 1, wireLen.loop);

  // the paddle: one flat sheet, a little past the handle's line
  const P = (s, w, lift = 0) => along(neckAt + s, lift).add(V(w, 0, 0));
  const uvS = (s, w) => [(w + 55) * PX, (100 - s) * PX];
  const paddle = builder();

  // main sheet, with the far right corner torn away along a crease
  const A = [100, 3], T = [85, 15], M = [81, 30], B = [60, 55];
  const outline = [[0, -12], [11, -49], [23, -55], [89, -55], [100, -45], A, T, M, B, [23, 55], [11, 49], [0, 12]];
  const faces = THREE.ShapeUtils.triangulateShape(outline.map(([s, w]) => new THREE.Vector2(w, s)), []);
  for (const f of faces) {
    let p = f.map((i) => P(...outline[i])), t = f.map((i) => uvS(...outline[i]));
    const n = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0]));
    if (n.y < 0) { p = [p[0], p[2], p[1]]; t = [t[0], t[2], t[1]]; }
    paddle.tri(p, t);
  }

  // the torn corner, folded up and back over; its torn end has sprung loose
  const hingeA = P(...M), hingeB = P(...B);
  const axis = hingeB.clone().sub(hingeA).normalize();
  const fold = (s, w, deg) => {
    const p = P(s, w).sub(hingeA);
    let q = p.clone().applyAxisAngle(axis, THREE.MathUtils.degToRad(deg));
    if (q.y < p.y) q = p.clone().applyAxisAngle(axis, -THREE.MathUtils.degToRad(deg));
    return q.add(hingeA);
  };
  const a2 = fold(100, 5, 128), c1 = fold(100, 45, 154), c2 = fold(89, 55, 154);
  paddle.tri([a2, c1, c2], [uvS(100, 5), uvS(100, 45), uvS(89, 55)]);
  paddle.tri([a2, c2, hingeA], [uvS(100, 5), uvS(89, 55), uvS(...M)]);
  paddle.tri([hingeA, c2, hingeB], [uvS(...M), uvS(89, 55), uvS(...B)]);

  // the fly's dried body, a low bump on the painted one
  const fs = 41.8, fw = 22.2;
  const base = [P(fs + 4.6, fw + 2.6, 0.15), P(fs - 0.2, fw + 2.2, 0.15), P(fs - 4.6, fw - 2.6, 0.15), P(fs + 0.2, fw - 2.2, 0.15)];
  const hump = P(fs, fw, 3.4);
  const dark = [[458, 226], [506, 230], [482, 274]];
  for (let i = 0; i < 4; i++) {
    let p = [base[i], base[(i + 1) % 4], hump];
    const n = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0]));
    if (n.y < 0) p = [p[1], p[0], p[2]];
    paddle.tri(p, dark);
  }

  // moulded neck: a socket over the wire that flattens out onto the paddle
  const ringAt = (s, w, t) => [P(s, -w), P(s, 0, t), P(s, w), P(s, 0, -t)];
  const r0 = ringAt(-25, 4.8, 4.8), r1 = ringAt(0, 10, 4), tip = P(20, 0);
  const nuv = (i, j) => [456 + i * 13, 6 + j * 60];
  const face = (p, t) => paddle.tri([p[0], p[2], p[1]], [t[0], t[2], t[1]]);   // wound outward
  for (let k = 0; k < 4; k++) {
    const n = (k + 1) % 4;
    face([r0[k], r0[n], r1[n]], [nuv(k, 0), nuv(k + 1, 0), nuv(k + 1, 1)]);
    face([r0[k], r1[n], r1[k]], [nuv(k, 0), nuv(k + 1, 1), nuv(k, 1)]);
  }
  // the flat tip: faces above and below the sheet
  for (const [a, b2] of [[0, 1], [1, 2], [2, 3], [3, 0]]) {
    face([r1[a], r1[b2], tip], [nuv(a, 1), nuv(a + 1, 1), nuv(a + 0.5, 2)]);
  }
  face([r0[0], r0[2], r0[1]], [nuv(0, 0), nuv(2, 0), nuv(1, 1)]);
  face([r0[0], r0[3], r0[2]], [nuv(0, 0), nuv(1, 1), nuv(2, 0)]);

  const group = new THREE.Group();
  group.name = "fly swatter";
  const meshes = [["paddle", paddle], ["handle", handle]].map(([name, b]) => {
    const mesh = new THREE.Mesh(b.geometry(), mat);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  });

  // the hanging loop comes forward, so the propped face of the paddle looks to +Z
  for (const m of meshes) m.geometry.rotateY(Math.PI);

  // rest on the ground, centred
  const box = new THREE.Box3();
  for (const m of meshes) { m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox); }
  const c = box.getCenter(new THREE.Vector3());
  for (const m of meshes) { m.geometry.translate(-c.x, -box.min.y, -c.z); group.add(m); }
  return group;
}
