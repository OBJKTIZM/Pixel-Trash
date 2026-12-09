import * as THREE from "three";

// Sitting teddy bear, ~0.40 m tall, faded and grubby, one eye replaced by a
// mismatched button, a torn side seam with stuffing, and a plaid patch.
// One 512 px atlas: fur on top, small tiles (pad, inner ear, patch, stuffing, slit) below.

const SIZE = 512;
const FUR_H = 336; // fur occupies canvas y 0..336
const TILES = { pad: 0, ear: 1, patch: 2, stuff: 3, slit: 4 }; // tile x = i*100, y 344..504

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = SIZE;
  const g = c.getContext("2d");
  const r = rng(7);

  // fur base: faded honey brown, darker toward the bottom (sphere v = latitude)
  const grad = g.createLinearGradient(0, 0, 0, FUR_H);
  grad.addColorStop(0, "#b98a54");
  grad.addColorStop(0.55, "#a37445");
  grad.addColorStop(1, "#5e4228");
  g.fillStyle = grad;
  g.fillRect(0, 0, SIZE, FUR_H);

  // fur strokes, wrapped horizontally so the seam is hidden
  const strokes = (n, cols, len, w) => {
    for (let i = 0; i < n; i++) {
      const x = r() * SIZE, y = r() * FUR_H;
      g.strokeStyle = cols[(r() * cols.length) | 0];
      g.lineWidth = w;
      for (const dx of [-SIZE, 0, SIZE]) {
        g.beginPath();
        g.moveTo(x + dx, y);
        g.lineTo(x + dx + (r() - 0.5) * 4, y + len * (0.6 + r() * 0.8));
        g.stroke();
      }
    }
  };
  strokes(5000, ["rgba(215,170,110,0.35)", "rgba(80,52,30,0.30)", "rgba(150,105,60,0.35)"], 10, 1.6);
  // grime blotches
  for (let i = 0; i < 40; i++) {
    const x = r() * SIZE, y = r() * FUR_H, rad = 15 + r() * 35;
    for (const dx of [-SIZE, 0, SIZE]) {
      const gr = g.createRadialGradient(x + dx, y, 0, x + dx, y, rad);
      gr.addColorStop(0, "rgba(40,28,18,0.30)");
      gr.addColorStop(1, "rgba(40,28,18,0)");
      g.fillStyle = gr;
      g.fillRect(x + dx - rad, y - rad, rad * 2, rad * 2);
    }
  }
  // a few bleached, matted spots
  for (let i = 0; i < 10; i++) {
    const x = r() * SIZE, y = r() * FUR_H * 0.7, rad = 10 + r() * 20;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, "rgba(220,200,160,0.25)");
    gr.addColorStop(1, "rgba(220,200,160,0)");
    g.fillStyle = gr;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  const tile = (i, fn) => {
    g.save();
    g.beginPath();
    g.rect(i * 100, 344, 96, 160);
    g.clip();
    g.translate(i * 100, 344);
    fn();
    g.restore();
  };
  // pad: worn corduroy, dusty rose-brown
  tile(TILES.pad, () => {
    g.fillStyle = "#6e4a3a"; g.fillRect(0, 0, 96, 160);
    g.strokeStyle = "rgba(30,15,10,0.45)"; g.lineWidth = 3;
    for (let x = 4; x < 96; x += 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 160); g.stroke(); }
    g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(0, 100, 96, 60);
  });
  // inner ear: lighter, rosy felt
  tile(TILES.ear, () => {
    g.fillStyle = "#a8785c"; g.fillRect(0, 0, 96, 160);
    for (let i = 0; i < 250; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,220,190,0.15)" : "rgba(60,30,20,0.15)"; g.fillRect(r() * 96, r() * 160, 2, 2); }
  });
  // patch: faded red plaid with stitching
  tile(TILES.patch, () => {
    g.fillStyle = "#8b3a2f"; g.fillRect(0, 0, 96, 160);
    g.fillStyle = "rgba(230,200,140,0.55)";
    for (let p = 6; p < 96; p += 24) g.fillRect(p, 0, 5, 160);
    for (let p = 8; p < 160; p += 24) g.fillRect(0, p, 96, 5);
    g.fillStyle = "rgba(20,10,10,0.3)";
    for (let p = 18; p < 96; p += 24) g.fillRect(p, 0, 8, 160);
    g.strokeStyle = "#2a1c14"; g.lineWidth = 2; g.setLineDash([5, 4]);
    g.strokeRect(5, 5, 86, 150);
  });
  // stuffing: dirty off-white wool
  tile(TILES.stuff, () => {
    g.fillStyle = "#d8d0bd"; g.fillRect(0, 0, 96, 160);
    for (let i = 0; i < 300; i++) { g.strokeStyle = r() < 0.5 ? "rgba(255,255,245,0.6)" : "rgba(140,125,100,0.45)"; g.lineWidth = 1.5; g.beginPath(); const x = r() * 96, y = r() * 160; g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 14, y + (r() - 0.5) * 14); g.stroke(); }
  });
  // slit: dark torn opening
  tile(TILES.slit, () => { g.fillStyle = "#1c120c"; g.fillRect(0, 0, 96, 160); });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// remap a geometry's UVs into an atlas region (canvas pixel rect)
function region(geo, x, y, w, h, inset = 0) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const u = inset + uv.getX(i) * (1 - 2 * inset);
    const v = inset + (1 - uv.getY(i)) * (1 - 2 * inset); // v: 0 top .. 1 bottom of region
    uv.setXY(i, (x + u * w) / SIZE, 1 - (y + v * h) / SIZE);
  }
  return geo;
}
const furRegion = (g) => region(g, 0, 0, SIZE, FUR_H);
const tileRegion = (g, i) => region(g, i * 100, 344, 96, 160, 0.06);

function blob(rx, ry, rz, ws, hs, uvFn) {
  const g = new THREE.SphereGeometry(1, ws, hs);
  g.scale(rx, ry, rz);
  uvFn(g);
  return g;
}

export default function make() {
  const tex = makeTexture();
  const fur = new THREE.MeshStandardMaterial({ map: tex, roughness: 1, metalness: 0 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x120c0a, roughness: 0.35, metalness: 0 });
  const amber = new THREE.MeshStandardMaterial({ color: 0x7a4a22, roughness: 0.3, metalness: 0 });

  const root = new THREE.Group();
  root.name = "teddy-bear";
  const add = (parent, geo, mat, pos, rot) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    parent.add(m);
    return m;
  };

  // body: a pear-shaped belly, bottom touching the floor
  const body = { c: [0, 0.14, -0.01], r: [0.125, 0.14, 0.11] };
  add(root, blob(...body.r, 14, 9, furRegion), fur, body.c);

  // place a flat tile on the body surface at (x,y), facing outward
  const onBody = (x, y, s, ti, thick, spin = 0) => {
    const [cx, cy, cz] = body.c, [rx, ry, rz] = body.r;
    const dx = x - cx, dy = y - cy;
    const k = 1 - (dx / rx) ** 2 - (dy / ry) ** 2;
    const dz = rz * Math.sqrt(Math.max(k, 0));
    const n = new THREE.Vector3(dx / rx ** 2, dy / ry ** 2, dz / rz ** 2).normalize();
    const m = add(root, blob(s[0], s[1], thick, 8, 2, (g) => tileRegion(g, ti)), fur, [x, y, cz + dz - thick * 0.3]);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
    m.rotateZ(spin);
    m.userData.pos = new THREE.Vector3(x, y, cz + dz);
    m.userData.n = n;
    return m;
  };

  // head group, slightly tilted, sunk onto the body
  const head = new THREE.Group();
  head.position.set(0, 0.335, 0.025);
  head.rotation.set(0.04, 0.0, 0.07);
  root.add(head);
  add(head, blob(0.108, 0.098, 0.098, 12, 9, furRegion), fur, [0, 0, 0]);
  // snout
  add(head, blob(0.05, 0.04, 0.047, 10, 7, furRegion), fur, [0, -0.022, 0.08]);
  // nose and stitched mouth line, both embedded in the snout
  add(head, blob(0.021, 0.014, 0.014, 8, 5, () => {}), dark, [0, -0.006, 0.122]);
  add(head, new THREE.BoxGeometry(0.005, 0.014, 0.008), dark, [0, -0.03, 0.123]);
  // eyes: left a dark bead, right a bigger mismatched amber button (the original is gone)
  add(head, blob(0.014, 0.014, 0.012, 8, 5, () => {}), dark, [-0.042, 0.026, 0.083]);
  add(head, blob(0.019, 0.019, 0.011, 8, 5, () => {}), amber, [0.044, 0.026, 0.082]);
  // ears: outer fur dome with an inner patch, tilted out, rooted in the skull
  for (const s of [-1, 1]) {
    const ear = new THREE.Group();
    ear.position.set(s * 0.073, 0.072, -0.02);
    ear.rotation.z = -s * 0.35;
    head.add(ear);
    add(ear, blob(0.037, 0.037, 0.022, 8, 5, furRegion), fur, [0, 0.0, 0]);
    add(ear, blob(0.024, 0.024, 0.01, 8, 3, (g) => tileRegion(g, TILES.ear)), fur, [0, -0.002, 0.016]);
  }

  // arms: lean forward, shoulders buried in the body
  for (const s of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(s * 0.118, 0.185, 0.04);
    arm.rotation.set(-0.65, 0, s * 0.18);
    root.add(arm);
    add(arm, blob(0.047, 0.09, 0.047, 8, 6, furRegion), fur, [0, 0, 0]);
  }

  // legs: stubby, pointing forward, soles tilted up and showing
  for (const s of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(s * 0.078, 0.055, 0.075);
    leg.rotation.set(-0.12, s * 0.2, 0);
    root.add(leg);
    add(leg, blob(0.052, 0.054, 0.1, 10, 6, furRegion), fur, [0, 0, 0]);
    add(leg, blob(0.04, 0.042, 0.014, 8, 3, (g) => tileRegion(g, TILES.pad)), fur, [0, 0.002, 0.092]);
  }

  // damage: plaid patch on the belly, torn seam with stuffing on the other side
  onBody(-0.04, 0.12, [0.045, 0.04], TILES.patch, 0.008, 0.15);
  const slit = onBody(0.05, 0.1, [0.014, 0.04], TILES.slit, 0.006, -0.25);
  const { pos, n } = slit.userData;
  for (const [ox, oy, r, push] of [[0, 0.015, 0.02, 0.006], [0.012, -0.005, 0.016, 0.012], [-0.008, 0.03, 0.014, 0.004]]) {
    const g = new THREE.IcosahedronGeometry(r, 0);
    tileRegion(g, TILES.stuff);
    add(root, g, fur, [pos.x + ox + n.x * push, pos.y + oy + n.y * push, pos.z + n.z * push]);
  }

  return root;
}
