import * as THREE from "three";

// Worn sitting teddy bear, about 0.40 m tall. Y up, front +Z, origin on the ground.

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function furTexture() {
  const N = 512, H = N / 2;
  const c = document.createElement("canvas");
  c.width = N; c.height = N;
  const g = c.getContext("2d");
  const r = rng(7);
  // top half = brown fur, bottom half = pale worn fur (muzzle, belly, ear insides)
  const halves = [
    { y0: 0, base: "#8a5a32", dk: [60, 35, 18], lt: [190, 140, 85] },
    { y0: H, base: "#e0bf92", dk: [150, 105, 62], lt: [250, 230, 195] },
  ];
  for (const h of halves) {
    g.save();
    g.beginPath(); g.rect(0, h.y0, N, H); g.clip();
    g.fillStyle = h.base;
    g.fillRect(0, h.y0, N, H);
    for (let i = 0; i < 60; i++) {
      const x = r() * N, y = h.y0 + r() * H, rad = 20 + r() * 50;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      const d = r() < 0.5;
      gr.addColorStop(0, d ? `rgba(${h.dk},0.22)` : `rgba(${h.lt},0.22)`);
      gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr;
      for (const ox of [-N, 0, N]) g.fillRect(x + ox - rad, y - rad, rad * 2, rad * 2);
    }
    for (let i = 0; i < 4500; i++) {
      const x = r() * N, y = h.y0 + r() * H;
      const a = Math.PI / 2 + (r() - 0.5) * 0.9;
      const len = 6 + r() * 10;
      const t = r() < 0.5;
      const col = t ? h.dk : h.lt;
      g.strokeStyle = `rgba(${col[0] + r() * 30 | 0},${col[1] + r() * 20 | 0},${col[2] + r() * 20 | 0},0.3)`;
      g.lineWidth = 1 + r() * 1.4;
      for (const ox of [-N, 0, N]) {
        g.beginPath();
        g.moveTo(x + ox, y);
        g.lineTo(x + ox + Math.cos(a) * len, y + Math.sin(a) * len);
        g.stroke();
      }
    }
    g.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

export default function make() {
  const root = new THREE.Group();
  root.name = "teddy bear";
  const tex = furTexture();

  const fur = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, metalness: 0 });
  const pale = {}; // marker: pale parts use the lower half of the texture, same material
  const felt = new THREE.MeshStandardMaterial({ color: 0xc9a27a, roughness: 1, metalness: 0 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1a110c, roughness: 0.45, metalness: 0 });
  const glossEye = new THREE.MeshStandardMaterial({ color: 0x120a07, roughness: 0.2, metalness: 0.1 });
  const ribbon = new THREE.MeshStandardMaterial({ color: 0xa8302a, roughness: 0.6, metalness: 0 });
  const patchMat = new THREE.MeshStandardMaterial({ color: 0x4f6f86, roughness: 0.95, metalness: 0 });
  const thread = new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.9, metalness: 0 });

  function ell(mat, rx, ry, rz, w, h, pos, rot, parent) {
    const geo = new THREE.SphereGeometry(1, w, h);
    geo.scale(rx, ry, rz);
    if (mat === fur) {
      const uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setY(i, 0.5 + uv.getY(i) * 0.5);
    }
    if (mat === pale) {
      const uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * 0.5);
      mat = fur;
    }
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    m.castShadow = m.receiveShadow = true;
    (parent || root).add(m);
    return m;
  }
  function box(mat, sx, sy, sz, pos, rot, parent) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
    m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    m.castShadow = true;
    (parent || root).add(m);
    return m;
  }

  // Body: round belly, slightly pear shaped
  const body = ell(fur, 0.112, 0.13, 0.10, 12, 7, [0, 0.145, -0.005], [-0.06, 0, 0]);
  // tummy patch, lighter and worn
  ell(pale, 0.062, 0.075, 0.03, 8, 5, [0, 0.13, 0.082], [-0.1, 0, 0]);

  // Legs (sitting, feet forward and a little apart)
  for (const s of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(s * 0.088, 0.054, 0.1);
    leg.rotation.set(-0.12, s * 0.28, 0);
    root.add(leg);
    ell(fur, 0.053, 0.05, 0.095, 8, 5, [0, 0, 0], null, leg);
    // foot pad: oval felt sole facing front
    ell(felt, 0.034, 0.038, 0.009, 8, 4, [0, 0.004, 0.092], [0.12, 0, 0], leg);
  }

  let armR;
  // Arms: hang at the sides, a little forward, hands rest on the belly
  for (const s of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(s * 0.123, 0.205, 0.035);
    arm.rotation.set(-0.5, 0, s * 0.42);
    root.add(arm);
    ell(fur, 0.039, 0.082, 0.04, 8, 5, [0, -0.045, 0], null, arm);
    if (s === 1) armR = arm;
    ell(felt, 0.017, 0.017, 0.006, 6, 3, [0, -0.115, 0.032], [0.4, 0, 0], arm);
  }

  // Head, tilted a little for character
  const head = new THREE.Group();
  head.position.set(0, 0.305, 0.012);
  head.rotation.set(0.04, -0.12, 0.09);
  root.add(head);
  ell(fur, 0.097, 0.086, 0.088, 13, 8, [0, 0, 0], null, head);
  // muzzle, lighter
  ell(pale, 0.047, 0.035, 0.04, 9, 5, [0, -0.027, 0.07], null, head);
  // nose, flat triangular-ish dark ellipsoid
  ell(dark, 0.019, 0.013, 0.012, 7, 4, [0, -0.006, 0.106], [0.2, 0, 0], head);
  // mouth stitch
  box(dark, 0.004, 0.016, 0.003, [0, -0.028, 0.108], [0.15, 0, 0], head);

  // eyes: one glossy bead, one mismatched sewn-on button
  ell(glossEye, 0.0135, 0.0145, 0.011, 6, 4, [0.037, 0.022, 0.078], null, head);
  ell(thread, 0.0165, 0.0165, 0.006, 8, 2, [-0.037, 0.022, 0.076], [Math.PI / 2 - 0.05, 0, 0], head)
    .rotation.set(0.0, 0, 0);
  const btn = ell(dark, 0.011, 0.011, 0.007, 6, 3, [-0.037, 0.022, 0.082], null, head);
  btn.rotation.z = 0.5;
  // sewing thread cross on the button
  // ears: outer fur and lighter inner dish
  for (const s of [-1, 1]) {
    const ear = new THREE.Group();
    ear.position.set(s * 0.068, 0.068, -0.004);
    ear.rotation.set(0, s * 0.35, s * -0.35);
    head.add(ear);
    ell(fur, 0.036, 0.034, 0.022, 7, 4, [0, 0, 0], null, ear);
    ell(pale, 0.022, 0.021, 0.008, 7, 3, [0, -0.002, 0.016], null, ear);
  }
  // one ear scuffed: bald patch
  ell(felt, 0.012, 0.011, 0.004, 6, 2, [0.079, 0.052, 0.012], [0, 0.5, 0.3], head);

  // Ribbon bow at the neck
  const bow = new THREE.Group();
  bow.position.set(0.006, 0.238, 0.08);
  bow.rotation.set(-0.35, -0.1, 0.06);
  root.add(bow);
  ell(ribbon, 0.02, 0.015, 0.006, 6, 4, [-0.024, 0, 0], [0, 0, 0.25], bow);
  ell(ribbon, 0.02, 0.015, 0.006, 6, 4, [0.024, 0, 0], [0, 0, -0.25], bow);
  ell(ribbon, 0.01, 0.011, 0.01, 6, 4, [0, 0, 0.002], null, bow);
  box(ribbon, 0.012, 0.03, 0.004, [-0.006, -0.024, 0], [0, 0, 0.18], bow);
  box(ribbon, 0.012, 0.026, 0.004, [0.008, -0.022, 0], [0, 0, -0.22], bow);
  // neck band hidden under the bow: ribbon around the neck
  const neck = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.007, 3, 12), ribbon);
  neck.position.set(0, 0.243, 0.004);
  neck.rotation.set(Math.PI / 2 - 0.05, 0, 0);
  neck.scale.set(1, 0.95, 1);
  root.add(neck);

  // Patch sewn on the outer side of the right arm (viewer's left), with stitches
  const patch = new THREE.Group();
  patch.position.set(0.0345, -0.05, 0.004);
  patch.rotation.set(0, Math.PI / 2, 0.1);
  armR.add(patch);
  box(patchMat, 0.03, 0.036, 0.004, [0, 0, 0], null, patch);
  for (const [x, y, w, h] of [[0, 0.0195, 0.034, 0.003], [0, -0.0195, 0.034, 0.003]]) {
    box(thread, w, h, 0.0035, [x, y, 0.001], null, patch);
  }

  // Small tail nub at the back
  ell(fur, 0.025, 0.025, 0.025, 6, 4, [0, 0.07, -0.103], null);

  return root;
}
