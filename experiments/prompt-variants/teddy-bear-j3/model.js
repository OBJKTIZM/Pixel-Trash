import * as THREE from "three";

function furTexture() {
  const S = 512;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  g.fillStyle = "#9a6a3e";
  g.fillRect(0, 0, S, S);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // fur flecks
  for (let i = 0; i < 9000; i++) {
    const x = rnd() * S, y = rnd() * S, l = 4 + rnd() * 8;
    const t = rnd();
    g.strokeStyle = t < 0.5 ? "rgba(70,42,20,0.30)" : "rgba(210,165,110,0.28)";
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (rnd() - 0.5) * 4, y + l);
    g.stroke();
  }
  // grime and stains
  for (let i = 0; i < 40; i++) {
    const x = rnd() * S, y = rnd() * S, r = 20 + rnd() * 60;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, "rgba(45,35,25,0.22)");
    gr.addColorStop(1, "rgba(45,35,25,0)");
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // pale mildew bloom
  for (let i = 0; i < 12; i++) {
    const x = rnd() * S, y = rnd() * S, r = 30 + rnd() * 50;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, "rgba(190,190,170,0.20)");
    gr.addColorStop(1, "rgba(190,190,170,0)");
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export default function make() {
  const group = new THREE.Group();
  const fur = new THREE.MeshStandardMaterial({ map: furTexture(), roughness: 0.95, metalness: 0 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1c1410, roughness: 0.4 });
  const pad = new THREE.MeshStandardMaterial({ color: 0x6b4a30, roughness: 1 });
  const patch = new THREE.MeshStandardMaterial({ color: 0x6f7f8a, roughness: 1 });
  const ribbon = new THREE.MeshStandardMaterial({ color: 0x8a3a3a, roughness: 0.7 });
  const thread = new THREE.MeshStandardMaterial({ color: 0x2a2018, roughness: 1 });

  function ell(mat, rx, ry, rz, x, y, z, w = 12, h = 8, rot = [0, 0, 0]) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, w, h), mat);
    m.scale.set(rx, ry, rz);
    m.position.set(x, y, z);
    m.rotation.set(...rot);
    group.add(m);
    return m;
  }

  // body (sitting, pear shaped), bottom touches the ground
  ell(fur, 0.10, 0.125, 0.088, 0, 0.12, 0, 12, 8);

  // legs stretch forward, sole faces front
  for (const s of [-1, 1]) {
    ell(fur, 0.042, 0.04, 0.078, s * 0.07, 0.042, 0.082, 8, 6, [0.1, s * -0.15, 0]);
    // foot pad on sole, half sunk into the foot
    ell(pad, 0.03, 0.028, 0.012, s * 0.073, 0.045, 0.153, 6, 3, [0.1, s * -0.15, 0]);
  }

  // arms resting down the sides, shoulder buried in the body
  for (const s of [-1, 1]) {
    ell(fur, 0.034, 0.075, 0.038, s * 0.1, 0.15, 0.03, 8, 6, [-0.3, 0, s * 0.3]);
  }

  // head
  const head = new THREE.Group();
  head.position.set(0, 0.26, 0.012);
  head.rotation.set(0.05, 0, -0.1);
  group.add(head);
  const add = (m) => { group.remove(m); head.add(m); m.position.sub(head.position); return m; };
  add(ell(fur, 0.078, 0.07, 0.07, 0, 0.26, 0.012, 12, 8));
  // snout
  add(ell(fur, 0.036, 0.028, 0.032, 0, 0.245, 0.068, 8, 6));
  // nose
  add(ell(dark, 0.014, 0.01, 0.01, 0, 0.258, 0.097, 6, 4));
  // ears (round, sunk into head)
  for (const s of [-1, 1]) {
    add(ell(fur, 0.032, 0.032, 0.016, s * 0.058, 0.318, 0.0, 8, 5, [0, s * 0.4, 0]));
    add(ell(pad, 0.017, 0.017, 0.006, s * 0.058, 0.318, 0.011, 6, 3, [0, s * 0.4, 0]));
  }
  // eyes: left button eye, right eye gone (dark socket) with a thread hanging from it
  add(ell(dark, 0.012, 0.012, 0.009, -0.03, 0.277, 0.07, 6, 4));
  add(ell(thread, 0.009, 0.009, 0.005, 0.03, 0.277, 0.07, 6, 3));
  const stub = new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.0015, 0.03, 3), thread);
  stub.position.set(0.031, 0.002, 0.074);
  stub.rotation.set(0.2, 0, 0.1);
  head.add(stub);

  // ribbon around neck, tied with a knot
  const rb = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.011, 4, 12), ribbon);
  rb.rotation.x = Math.PI / 2;
  rb.scale.set(1.15, 1, 1.0);
  rb.position.set(0, 0.205, 0.015);
  group.add(rb);
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 3), ribbon);
  knot.scale.set(1.4, 1, 1);
  knot.position.set(0, 0.2, 0.08);
  group.add(knot);

  // sewn patch on the belly, half sunk into the fur
  ell(patch, 0.032, 0.03, 0.012, 0.0, 0.1, 0.085, 6, 4, [-0.1, 0, 0.2]);

  return group;
}
