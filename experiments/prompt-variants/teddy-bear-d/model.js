import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Worn sitting teddy bear, about 38 cm tall. Front faces +Z, origin on the ground under the seat.

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function furTexture() {
  const N = 512;
  const c = document.createElement("canvas");
  c.width = c.height = N;
  const g = c.getContext("2d");
  const r = rng(7);
  g.fillStyle = "#a98355";
  g.fillRect(0, 0, N, N);
  // soft blotches of lighter and darker fur
  for (let i = 0; i < 90; i++) {
    const x = r() * N, y = r() * N, rad = 20 + r() * 50;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    const light = r() > 0.5;
    gr.addColorStop(0, light ? "rgba(205,170,120,0.35)" : "rgba(90,62,36,0.30)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // fur strokes
  for (let i = 0; i < 5000; i++) {
    const x = r() * N, y = r() * N, l = 5 + r() * 9, a = Math.PI / 2 + (r() - 0.5) * 1.0;
    g.strokeStyle = r() > 0.5 ? "rgba(225,190,140,0.30)" : "rgba(70,45,25,0.30)";
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  // grime climbing from the bottom (v = 0 is the bottom of each sphere)
  const gr = g.createLinearGradient(0, N, 0, N * 0.45);
  gr.addColorStop(0, "rgba(40,30,22,0.75)");
  gr.addColorStop(1, "rgba(40,30,22,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, N, N);
  // dark stains
  for (let i = 0; i < 7; i++) {
    const x = r() * N, y = N * (0.25 + r() * 0.5), rad = 25 + r() * 40;
    const sg = g.createRadialGradient(x, y, 0, x, y, rad);
    sg.addColorStop(0, "rgba(55,40,25,0.55)");
    sg.addColorStop(0.7, "rgba(75,55,32,0.25)");
    sg.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = sg;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

export default function make() {
  const group = new THREE.Group();
  group.name = "teddy bear";
  const fur = furTexture();

  const mats = {
    fur: new THREE.MeshStandardMaterial({ map: fur, roughness: 0.95, metalness: 0 }),
    muzzle: new THREE.MeshStandardMaterial({ map: fur, color: 0xe0cfb4, roughness: 1, metalness: 0 }),
    pad: new THREE.MeshStandardMaterial({ color: 0x5a4a3c, roughness: 1 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x1c1410, roughness: 0.5 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x120c08, roughness: 0.15, metalness: 0.1 }),
    thread: new THREE.MeshStandardMaterial({ color: 0x1a1612, roughness: 1 }),
    patch: new THREE.MeshStandardMaterial({ color: 0x6b7f8e, roughness: 1 }),
    stuff: new THREE.MeshStandardMaterial({ color: 0xd9d2c0, roughness: 1 }),
    ribbon: new THREE.MeshStandardMaterial({ color: 0x8a2e2a, roughness: 0.85 }),
    ear: new THREE.MeshStandardMaterial({ color: 0x7a5b3e, roughness: 1 }),
  };
  const lists = {};
  for (const k in mats) lists[k] = [];

  // add a geometry to a material's list with a transform
  function add(mat, geo, p, s = [1, 1, 1], rot = [0, 0, 0]) {
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(...p),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot, "YXZ")),
      new THREE.Vector3(...s)
    );
    const g = geo.clone();
    g.applyMatrix4(m);
    lists[mat].push(g);
  }
  const ball = (w, h) => new THREE.SphereGeometry(1, w, h);

  // body: pear shape, wide seat
  add("fur", ball(12, 8), [0, 0.125, -0.005], [0.105, 0.125, 0.092]);
  // belly seat bulge
  add("fur", ball(8, 5), [0, 0.065, 0.012], [0.105, 0.065, 0.095]);

  // head, slightly tilted
  const hy = 0.315;
  const tilt = [0.04, 0.0, -0.07];
  add("fur", ball(12, 8), [0.004, hy, 0.01], [0.092, 0.082, 0.082], tilt);
  // muzzle
  add("muzzle", ball(8, 5), [0.006, hy - 0.026, 0.083], [0.042, 0.032, 0.038], tilt);
  // nose, chunky and angular
  add("dark", ball(6, 4), [0.007, hy - 0.006, 0.118], [0.017, 0.012, 0.012], tilt);
  // mouth: a short stitched line and two small curls
  add("thread", new THREE.BoxGeometry(1, 1, 1), [0.007, hy - 0.04, 0.12], [0.003, 0.014, 0.003], tilt);
  add("thread", new THREE.BoxGeometry(1, 1, 1), [0.0, hy - 0.052, 0.117], [0.02, 0.003, 0.003], [0, 0, 0.35]);
  add("thread", new THREE.BoxGeometry(1, 1, 1), [0.016, hy - 0.052, 0.117], [0.02, 0.003, 0.003], [0, 0, -0.35]);

  // eyes: left (viewer's left, -x) is a glass button, right one is gone: two stitched cross threads
  add("glass", ball(6, 4), [-0.033, hy + 0.014, 0.083], [0.0125, 0.0135, 0.008], tilt);
  const ex = 0.041, ey = hy + 0.02, ez = 0.082;
  add("thread", new THREE.BoxGeometry(1, 1, 1), [ex, ey, ez], [0.026, 0.004, 0.004], [0, 0, 0.7]);
  add("thread", new THREE.BoxGeometry(1, 1, 1), [ex, ey, ez], [0.026, 0.004, 0.004], [0, 0, -0.7]);

  // ears: left whole, right chewed and flattened (half dome)
  add("fur", ball(8, 5), [-0.07, hy + 0.062, -0.004], [0.033, 0.033, 0.02], [0, 0.3, 0.2]);
  add("ear", ball(6, 4), [-0.07, hy + 0.062, 0.004], [0.02, 0.02, 0.012], [0, 0.3, 0.2]);
  add("fur", new THREE.SphereGeometry(1, 8, 4, 0, Math.PI * 2, 0, Math.PI * 0.55), [0.079, hy + 0.054, -0.004], [0.033, 0.026, 0.02], [0.5, -0.3, -0.5]);
  add("ear", ball(6, 4), [0.077, hy + 0.054, 0.004], [0.018, 0.015, 0.01], [0, -0.3, -0.2]);

  // neck bow, faded ribbon
  add("ribbon", new THREE.TorusGeometry(0.063, 0.01, 4, 10), [0.0, 0.232, 0.012], [1, 1, 1], [Math.PI / 2 - 0.15, 0, 0]);
  add("ribbon", ball(4, 3), [-0.017, 0.222, 0.075], [0.017, 0.012, 0.01], [0, 0, 0.5]);
  add("ribbon", ball(4, 3), [0.017, 0.222, 0.075], [0.017, 0.012, 0.01], [0, 0, -0.5]);
  add("ribbon", ball(4, 3), [0.0, 0.222, 0.078], [0.008, 0.01, 0.008]);

  // arms: left hangs down, right is raised a little and out
  add("fur", ball(8, 5), [-0.123, 0.158, 0.03], [0.036, 0.075, 0.037], [0.12, 0, 0.3]);
  add("fur", ball(8, 5), [0.125, 0.162, 0.045], [0.036, 0.075, 0.037], [0.45, 0, -0.45]);
  // arm ends (worn paw patches)
  add("pad", ball(6, 4), [-0.147, 0.095, 0.05], [0.021, 0.02, 0.016], [0.12, 0, 0.3]);
  add("pad", ball(6, 4), [0.158, 0.1, 0.108], [0.021, 0.02, 0.016], [0.45, 0, -0.45]);

  // legs: stubby, pointing forward
  add("fur", ball(8, 5), [-0.068, 0.047, 0.095], [0.05, 0.048, 0.078], [0, -0.12, 0]);
  add("fur", ball(8, 5), [0.068, 0.047, 0.095], [0.05, 0.048, 0.078], [0, 0.12, 0]);
  // foot pads (flat discs on the soles, facing forward)
  add("pad", new THREE.CircleGeometry(0.03, 8), [-0.074, 0.05, 0.171], [1, 1.1, 1], [0, -0.12, 0]);
  add("pad", new THREE.CircleGeometry(0.03, 8), [0.074, 0.05, 0.171], [1, 1.1, 1], [0, 0.12, 0]);

  // belly patch, sewn over a hole, with stitch corners
  add("patch", new THREE.BoxGeometry(0.05, 0.045, 0.008), [0.028, 0.125, 0.09], [1, 1, 1], [-0.08, 0.2, 0.12]);
  add("thread", new THREE.BoxGeometry(0.058, 0.003, 0.003), [0.028, 0.15, 0.094], [1, 1, 1], [-0.08, 0.2, 0.12]);
  add("thread", new THREE.BoxGeometry(0.058, 0.003, 0.003), [0.026, 0.1, 0.094], [1, 1, 1], [-0.08, 0.2, 0.12]);

  // split seam on the left side with stuffing coming out
  add("thread", new THREE.BoxGeometry(0.004, 0.05, 0.004), [-0.105, 0.14, -0.02], [1, 1, 1], [0, 0, 0.1]);
  add("stuff", ball(6, 4), [-0.104, 0.18, -0.025], [0.016, 0.014, 0.014], [0, 0, 0]);
  add("stuff", ball(6, 4), [-0.108, 0.195, -0.01], [0.012, 0.011, 0.011], [0, 0, 0]);

  for (const k in mats) {
    if (!lists[k].length) continue;
    const merged = mergeGeometries(lists[k], false);
    const mesh = new THREE.Mesh(merged, mats[k]);
    mesh.name = k;
    group.add(mesh);
  }
  // circle discs are single-sided: make them visible from front only (as intended)
  mats.pad.side = THREE.DoubleSide;
  return group;
}
