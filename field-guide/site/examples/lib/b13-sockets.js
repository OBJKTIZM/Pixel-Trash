/* Sockets for attach-points: frames on a base and a piece, the math that joins them, and the models. Metres, Y up. */
import * as THREE from "three";
import { lathe } from "./b04-kit.js";
import { fbm, noise, rng } from "./pilotb-booth.js";
import { TAU, canvas, texture } from "./b08-kit.js";
import { bucketGeometry, bucketTextures, tintMaterial } from "./b08-bucket.js";
import { groundPaint } from "./b13-wood.js";

/* ---------- Frames ---------- */
// A socket is a position and a turn inside its model. Its Y axis points the way the piece comes off.
export const socket = (pos, rot = [0, 0, 0]) => new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1));
const parts = (m) => { const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); m.decompose(p, q, s); return { p, q }; };

/* How far apart two sockets are. base and piece are world matrices of the models.
   turns  how many ways around the axis the piece fits: 0 means any */
export function measure(base, baseSocket, piece, pieceSocket, turns) {
  const a = parts(base.clone().multiply(baseSocket)), b = parts(piece.clone().multiply(pieceSocket));
  const rel = a.q.clone().invert().multiply(b.q);                              // the piece's turn, seen from the base socket
  // Split it into a turn around Y and the rest
  const twist = new THREE.Quaternion(0, rel.y, 0, rel.w);
  if (twist.lengthSq() < 1e-9) twist.set(0, 0, 0, 1);
  twist.normalize();
  let around = 2 * Math.atan2(twist.y, twist.w);
  const near = turns ? Math.round(around / (TAU / turns)) * (TAU / turns) : around;
  const fit = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), near);
  return { distance: a.p.distanceTo(b.p), angle: THREE.MathUtils.radToDeg(rel.angleTo(fit)), fit, from: b.p, to: a.p };
}
// The world matrix that puts the piece's socket exactly on the base's socket.
export function snapped(base, baseSocket, pieceSocket, fit) {
  return base.clone().multiply(baseSocket).multiply(new THREE.Matrix4().makeRotationFromQuaternion(fit)).multiply(pieceSocket.clone().invert());
}

/* ---------- Bucket and lid ---------- */
export function bucket(tint) {
  const mesh = new THREE.Mesh(bucketGeometry(), tintMaterial(bucketTextures(), tint)), g = new THREE.Group();
  mesh.rotation.y = Math.PI;
  g.add(mesh);
  return { object: g, socket: socket([0, 0.262, 0]) };
}
export function lid(color) {
  const g = new THREE.Group();
  const profile = [[0, 9], [128, 9, 1], [131, 17.5, 1], [150.4, 17.5, 1], [150.4, 0, 1], [153.2, 0, 1], [153.2, 17, 1], [151, 21, 1], [136, 21, 1], [133, 12.5, 1], [121, 12.5, 1], [119.5, 14, 1], [116, 14, 1], [114.5, 12.5, 1], [0, 12.5]];
  const plastic = () => {
    const c = canvas(512, 256), x = c.getContext("2d"), r = rng(9);
    x.fillStyle = color; x.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${r() > 0.6 ? "60,45,28" : "255,255,255"},${r() * 0.1})`; x.beginPath(); x.arc(r() * 512, r() * 256, 1 + r() * 7, 0, 7); x.fill(); }
    return texture(c, { srgb: true, repeat: true });
  };
  g.add(new THREE.Mesh(lathe(profile, { sides: 36 }), new THREE.MeshStandardMaterial({ map: plastic(), roughness: 0.42, side: THREE.DoubleSide })));
  // Lift tab
  const tab = new THREE.Shape([[-0.024, 0], [0.024, 0], [0.018, 0.02], [-0.018, 0.02]].map((p) => new THREE.Vector2(...p))), tg = new THREE.ExtrudeGeometry(tab, { depth: 0.004, bevelEnabled: true, bevelSize: 0.0012, bevelThickness: 0.0012, bevelSegments: 1 });
  tg.rotateX(Math.PI / 2); tg.translate(0, 0.009, 0.151);
  g.add(new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ color, roughness: 0.42 })));
  // Moulded lettering, drawn as a color and a bump
  const c = canvas(1024), b = canvas(1024), x = c.getContext("2d"), y = b.getContext("2d"), r = rng(4);
  x.fillStyle = color; x.fillRect(0, 0, 1024, 1024); y.fillStyle = "#777"; y.fillRect(0, 0, 1024, 1024);
  const both = (fn, light) => { x.save(); fn(x, light ? "rgba(255,255,255,.16)" : "rgba(0,0,0,.18)"); x.restore(); y.save(); fn(y, "#fff"); y.restore(); };
  const write = (t, py, s) => both((k, f) => { k.fillStyle = f; k.textAlign = "center"; k.textBaseline = "middle"; k.font = `900 ${s}px Arial, sans-serif`; k.fillText(t, 512, py); }, true);
  write("HOBBLEBY", 450, 150); write("12 L", 600, 96);
  for (let i = 0; i < 3; i++) both((k, f) => { k.strokeStyle = f; k.lineWidth = 10; k.beginPath(); k.arc(512, 512, 330 + i * 44, 0, 7); k.stroke(); }, true);
  for (let i = 0; i < 500; i++) { const a = r() * TAU, q = 512 * Math.sqrt(r()); x.fillStyle = `rgba(62,48,32,${r() * 0.14})`; x.beginPath(); x.arc(512 + Math.cos(a) * q, 512 + Math.sin(a) * q, 2 + r() * 26, 0, 7); x.fill(); }
  for (let i = 0; i < 70; i++) { x.strokeStyle = `rgba(255,255,255,${r() * 0.3})`; x.lineWidth = 1 + r() * 2; const px = r() * 1024, py = r() * 1024; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 120, py + (r() - 0.5) * 120); x.stroke(); }
  const disc = new THREE.CircleGeometry(0.114, 40);
  disc.rotateX(-Math.PI / 2); disc.translate(0, 0.0127, 0);
  g.add(new THREE.Mesh(disc, new THREE.MeshStandardMaterial({ map: texture(c, { srgb: true }), bumpMap: texture(b), bumpScale: 3, roughness: 0.45 })));
  return { object: g, socket: socket([0, 0.0175, 0]) };
}

/* ---------- Hook and bag ---------- */
// The hook's pivot is the middle of its back plate.
export function hook() {
  const g = new THREE.Group(), steel = new THREE.MeshStandardMaterial({ color: 0x6d7275, roughness: 0.38, metalness: 0.9 });
  const path = new THREE.CatmullRomCurve3([[0, 0.012, 0.003], [0, 0.011, 0.02], [0, 0.0, 0.046], [0, -0.016, 0.066], [0, -0.0205, 0.079], [0, -0.012, 0.094], [0, 0.006, 0.101]].map((p) => new THREE.Vector3(...p)));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(path, 36, 0.0045, 10), steel));
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.0062, 12, 8), steel); tip.position.set(0, 0.007, 0.101); g.add(tip);
  const s = new THREE.Shape(), w = 0.022, h = 0.05, r = 0.008;
  s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h);
  const plate = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.0025, bevelEnabled: true, bevelSize: 0.0008, bevelThickness: 0.0008, bevelSegments: 1 }), steel);
  g.add(plate);
  for (const y of [-0.037, 0.037]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.006, 14, 8, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x8d7a4a, roughness: 0.4, metalness: 0.8 })); m.rotation.x = Math.PI / 2; m.position.set(0, y, 0.003); g.add(m); }
  return { object: g, socket: socket([0, -0.016, 0.079]) };
}
export function board() {
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.78, 0.022), new THREE.MeshStandardMaterial({ map: groundPaint(), roughness: 0.85 }));
  m.position.set(0, 0.39, -0.0115);
  return m;
}
// A full carrier bag hanging from its two handles. Pivot at the bottom center, socket under the top of the handles.
export function bag() {
  const g = new THREE.Group(), N = 40, M = 22, MOUTH = 0.33, TOP = 0.5, pos = [], uv = [], index = [];
  // Two sheets, front and back, welded at the sides like a real bag
  const half = N / 2, cols = [...Array(half + 1).keys()].map((i) => [i / N * TAU, 1]).concat([...Array(half + 1).keys()].map((i) => [(i + half) / N * TAU, -1])), wide = cols.length;
  for (let j = 0; j <= M; j++) {
    const t = j / M, fat = Math.sin(Math.min(1, t * 2.3 + 0.3) * Math.PI / 2) ** 0.8, close = t < 0.45 ? 1 : 1 - 0.3 * ((t - 0.45) / 0.55) ** 1.4;
    const a = 0.143 * fat * close, b = 0.07 * fat * (t < 0.4 ? 1 : 1 - 0.88 * ((t - 0.4) / 0.6) ** 1.1);
    for (const [k, face] of cols) {
      const c = Math.cos(k), q = Math.sin(k) * face < 1e-6 ? 0 : Math.sin(k), fan = Math.sin(c * 13 + 3 * noise(c * 2 + 3, face, t * 1.5)) * (0.15 + t) * 0.0065;
      const crease = 0.034 * (Math.abs(noise(c * 3.4 + 9, t * 5.5, face * 4) - 0.5) - 0.2) + 0.012 * (Math.abs(noise(c * 9 + t * 5, t * 10 - c * 4, face * 4 + 7) - 0.5) - 0.2);
      const y = MOUTH * t + (1 - t) ** 3 * 0.03 * Math.abs(c) ** 3 + (j === M ? 0.012 * (Math.abs(c) - 0.5) : 0);
      pos.push(Math.sign(c) * Math.abs(c) ** 0.8 * (a + crease * 0.5 * Math.sqrt(Math.abs(q))), y, Math.sign(q) * Math.abs(q) ** 0.8 * (b + (crease + fan) * Math.abs(q)));
      uv.push(0.5 + face * c * 0.5, t);
    }
  }
  for (let j = 0; j < M; j++) for (let i = 0; i < wide - 1; i++) { if (i === half) continue; const p = j * wide + i, q = p + wide; index.push(p, q, p + 1, p + 1, q, q + 1); }
  // Bottom
  const mid = pos.length / 3; pos.push(0, 0.003, 0); uv.push(0.5, 0);
  for (let i = 0; i < wide - 1; i++) if (i !== half) index.push(mid, i, i + 1);
  // Handles: two straps that start wide and flat at the mouth and bunch up where they hang
  for (const side of [1, -1]) {
    const S = 34, C = 5, first = pos.length / 3;
    for (let i = 0; i <= S; i++) {
      const t = i / S, w = (t - 0.5) * 2, up = 1 - Math.abs(w), turn = Math.min(1, up * 1.8);
      // An upside-down V with a round top
      const x = -w * 0.088 * Math.min(1, 0.35 + Math.abs(w) * 0.65) * (Math.abs(w) < 0.12 ? Math.abs(w) / 0.12 * 0.75 + 0.25 : 1), y = MOUTH - 0.02 + (TOP - MOUTH + 0.02) * Math.sqrt(Math.max(0, 1 - (Math.max(0, Math.abs(w) - 0.03) / 0.97) ** 1.5));
      const strap = 0.033 * (1 - turn) + 0.008 * turn;
      for (let k = 0; k <= C; k++) {
        const o = (k / C - 0.5) * 2, ruffle = 0.0022 * Math.sin(k * 2.1 + t * 30) * turn;
        pos.push(x + o * strap * (1 - turn), y + Math.abs(o) * 0.003 * turn + ruffle, side * (0.011 + 0.005 * (1 - up)) + o * strap * turn + ruffle);
        uv.push(0.5 + x * 3, 0.97);
      }
      if (i) for (let k = 0; k < C; k++) { const p = first + (i - 1) * (C + 1) + k, q = p + C + 1; index.push(p, p + 1, q, p + 1, q + 1, q); }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(index);
  geo.computeVertexNormals();
  const c = canvas(768, 768), x = c.getContext("2d"), r = rng(15);
  x.fillStyle = "#d3d2cb"; x.fillRect(0, 0, 768, 768);
  x.fillStyle = "#1f7a5c"; x.fillRect(0, 470, 768, 70);
  x.textAlign = "center"; x.fillStyle = "#1f7a5c"; x.font = "900 128px Arial, sans-serif"; x.fillText("Mopple", 384, 360); x.font = "700 40px Arial, sans-serif"; x.fillText("corner store", 384, 424);
  x.fillStyle = "#f3f0e6"; x.font = "700 34px Arial, sans-serif"; x.fillText("THANKS FOR DROPPING IN", 384, 517);
  for (let i = 0; i < 130; i++) { const px = r() * 768, py = r() * 768, a = r() * 3; x.strokeStyle = r() > 0.5 ? `rgba(255,255,255,${0.2 + r() * 0.4})` : `rgba(70,70,74,${0.05 + r() * 0.13})`; x.lineWidth = 1 + r() * 2.5; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * 60, py + Math.sin(a) * 60); x.stroke(); }
  g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: texture(c, { srgb: true }), roughness: 0.36, side: THREE.DoubleSide })));
  return { object: g, socket: socket([0, TOP, 0]) };
}
