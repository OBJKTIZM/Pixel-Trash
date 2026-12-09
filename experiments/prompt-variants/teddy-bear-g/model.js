import * as THREE from "three";

// Sitting teddy bear, about 0.36 m tall. Origin on the ground under the middle, front is +Z.
function furTexture() {
  const s = 512;
  const c = document.createElement("canvas");
  c.width = c.height = s;
  const g = c.getContext("2d");
  g.fillStyle = "#b07a45";
  g.fillRect(0, 0, s, s);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 2600; i++) {
    const x = rnd() * s, y = rnd() * s, l = 6 + rnd() * 12, a = Math.PI / 2 + (rnd() - 0.5) * 0.8;
    const v = rnd();
    g.strokeStyle = v < 0.5 ? "rgba(120,78,40,0.35)" : "rgba(215,168,110,0.35)";
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export default function make() {
  const group = new THREE.Group();
  const fur = new THREE.MeshStandardMaterial({ map: furTexture(), roughness: 1, metalness: 0 });
  const light = new THREE.MeshStandardMaterial({ color: 0xe2bf8e, roughness: 1 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1c1410, roughness: 0.45 });
  const red = new THREE.MeshStandardMaterial({ color: 0xa8322e, roughness: 0.8 });

  function ball(mat, pos, scale, seg = [10, 7], rot = [0, 0, 0]) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, seg[0], seg[1]), mat);
    m.position.set(...pos);
    m.scale.set(...scale);
    m.rotation.set(...rot);
    group.add(m);
    return m;
  }

  // body (pear shape: big belly, sits on the ground)
  ball(fur, [0, 0.135, 0], [0.135, 0.135, 0.115], [12, 8]);
  ball(light, [0, 0.14, 0.095], [0.085, 0.09, 0.05], [8, 6]); // belly patch
  // head
  ball(fur, [0, 0.31, 0.01], [0.105, 0.095, 0.095], [12, 8]);
  // muzzle, nose, mouth
  ball(light, [0, 0.285, 0.09], [0.05, 0.04, 0.045], [8, 6]);
  ball(dark, [0, 0.299, 0.13], [0.02, 0.014, 0.014], [6, 4]);
  // eyes
  ball(dark, [-0.04, 0.33, 0.093], [0.012, 0.014, 0.01], [6, 4]);
  ball(dark, [0.04, 0.33, 0.093], [0.012, 0.014, 0.01], [6, 4]);
  // ears with inner patch
  for (const s of [-1, 1]) {
    ball(fur, [s * 0.075, 0.385, 0], [0.04, 0.04, 0.03], [8, 5]);
    ball(light, [s * 0.075, 0.385, 0.026], [0.024, 0.024, 0.012], [6, 4]);
    // arms, hanging forward a little
    ball(fur, [s * 0.145, 0.17, 0.04], [0.04, 0.085, 0.045], [8, 6], [0.3, 0, s * -0.35]);
    // legs stick out forward
    ball(fur, [s * 0.085, 0.05, 0.1], [0.055, 0.05, 0.085], [8, 6]);
    ball(light, [s * 0.085, 0.05, 0.178], [0.035, 0.032, 0.015], [6, 4]); // foot pad
  }
  // little bow at the neck
  ball(red, [-0.03, 0.222, 0.075], [0.03, 0.017, 0.015], [6, 4], [0, 0, 0.3]);
  ball(red, [0.03, 0.222, 0.075], [0.03, 0.017, 0.015], [6, 4], [0, 0, -0.3]);
  ball(red, [0, 0.222, 0.082], [0.011, 0.011, 0.011], [6, 4]);

  group.userData.name = "teddy bear";
  return group;
}
