import * as THREE from "three";

// Rusted, scorched chrome toaster with a burnt slice stuck in the back slot.
export default function make() {
  const g = new THREE.Group();

  // ---------- texture (512 px) ----------
  const cv = document.createElement("canvas");
  cv.width = cv.height = 512;
  const c = cv.getContext("2d");
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // base steel
  c.fillStyle = "#a9afb1";
  c.fillRect(0, 0, 512, 512);
  // vertical reflection bands on the side area (top 68 percent)
  for (let i = 0; i < 14; i++) {
    const x = rnd() * 512, w = 14 + rnd() * 50;
    const gr = c.createLinearGradient(x, 0, x + w, 0);
    const l = rnd() < 0.5 ? 255 : 60;
    gr.addColorStop(0, `rgba(${l},${l},${l},0)`);
    gr.addColorStop(0.5, `rgba(${l},${l},${l},${0.12 + rnd() * 0.18})`);
    gr.addColorStop(1, `rgba(${l},${l},${l},0)`);
    c.fillStyle = gr;
    c.fillRect(x, 0, w, 350);
  }
  // darker lower edge, bright upper edge of the side
  let gr = c.createLinearGradient(0, 250, 0, 350);
  gr.addColorStop(0, "rgba(40,35,30,0)");
  gr.addColorStop(1, "rgba(40,35,30,0.55)");
  c.fillStyle = gr; c.fillRect(0, 250, 512, 100);
  c.fillStyle = "rgba(255,255,255,0.35)"; c.fillRect(0, 0, 512, 14);
  // grime streaks running down
  for (let i = 0; i < 40; i++) {
    const x = rnd() * 512, h = 40 + rnd() * 200;
    c.fillStyle = `rgba(60,48,36,${0.06 + rnd() * 0.12})`;
    c.fillRect(x, 0, 2 + rnd() * 5, h);
  }
  // rust blotches, heavy near the bottom
  for (let i = 0; i < 38; i++) {
    const x = rnd() * 512, y = 140 + rnd() * 210, r = 8 + rnd() * 34;
    const rg = c.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, "rgba(125,60,22,0.85)");
    rg.addColorStop(0.6, "rgba(150,80,30,0.45)");
    rg.addColorStop(1, "rgba(150,80,30,0)");
    c.fillStyle = rg; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // a few rust spots higher up
  for (let i = 0; i < 12; i++) {
    const x = rnd() * 512, y = 20 + rnd() * 140, r = 5 + rnd() * 14;
    const rg = c.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, "rgba(120,58,22,0.7)");
    rg.addColorStop(1, "rgba(120,58,22,0)");
    c.fillStyle = rg; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // scratches
  c.strokeStyle = "rgba(40,40,40,0.35)"; c.lineWidth = 1;
  for (let i = 0; i < 30; i++) {
    const x = rnd() * 512, y = rnd() * 340;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + 10 + rnd() * 40, y + (rnd() - 0.5) * 12); c.stroke();
  }
  // soot above the side, near top
  gr = c.createLinearGradient(0, 0, 0, 90);
  gr.addColorStop(0, "rgba(20,16,12,0.5)");
  gr.addColorStop(1, "rgba(20,16,12,0)");
  c.fillStyle = gr; c.fillRect(0, 0, 512, 90);

  // top region (canvas y 360-512): brushed dark steel with scorch
  c.fillStyle = "#6f7274"; c.fillRect(0, 352, 512, 160);
  for (let i = 0; i < 160; i++) {
    c.fillStyle = `rgba(${rnd() < 0.5 ? 255 : 0},${rnd() < 0.5 ? 255 : 0},${rnd() < 0.5 ? 255 : 0},0.04)`;
    c.fillRect(0, 352 + rnd() * 160, 512, 1);
  }
  for (let i = 0; i < 6; i++) {
    const x = 20 + rnd() * 380, y = 380 + rnd() * 110, r = 30 + rnd() * 50;
    const rg = c.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, "rgba(10,8,6,0.7)");
    rg.addColorStop(1, "rgba(10,8,6,0)");
    c.fillStyle = rg; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 10; i++) {
    const x = rnd() * 400, y = 365 + rnd() * 130, r = 6 + rnd() * 16;
    const rg = c.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, "rgba(130,62,24,0.8)");
    rg.addColorStop(1, "rgba(130,62,24,0)");
    c.fillStyle = rg; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // crumbs
  c.fillStyle = "rgba(60,40,20,0.8)";
  for (let i = 0; i < 40; i++) c.fillRect(rnd() * 410, 360 + rnd() * 140, 2 + rnd() * 3, 2 + rnd() * 3);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const steel = new THREE.MeshStandardMaterial({ map: tex, metalness: 0.35, roughness: 0.55 });
  const plastic = new THREE.MeshStandardMaterial({ color: 0x1b1a19, roughness: 0.6, metalness: 0.05 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.9, metalness: 0 });
  const cream = new THREE.MeshStandardMaterial({ color: 0xcfc6a8, roughness: 0.7, metalness: 0 });
  const toast = new THREE.MeshStandardMaterial({ color: 0x2a1c12, roughness: 0.95, metalness: 0 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x2c2b2a, roughness: 0.8, metalness: 0 });
  const copper = new THREE.MeshStandardMaterial({ color: 0xb4703c, roughness: 0.5, metalness: 0.6 });

  // ---------- body: lofted rounded rectangle ----------
  const A = 0.14, B = 0.085, R = 0.032;
  const rings = [
    { y: 0.012, inset: 0.012 },
    { y: 0.026, inset: 0.0 },
    { y: 0.146, inset: 0.0 },
    { y: 0.170, inset: 0.014 },
  ];
  const DENT_IDX = 10, DENT = 0.014;
  function ringPoints(inset) {
    const a = A - inset, b = B - inset, r = Math.max(R - inset * 0.6, 0.016);
    const centers = [[a - r, b - r], [-(a - r), b - r], [-(a - r), -(b - r)], [a - r, -(b - r)]];
    const pts = [];
    for (let k = 0; k < 4; k++) {
      for (let s = 0; s < 3; s++) {
        const ang = (k * 90 + s * 45) * Math.PI / 180;
        pts.push([centers[k][0] + r * Math.cos(ang), centers[k][1] + r * Math.sin(ang)]);
      }
    }
    return pts;
  }
  const N = 12;
  const pos = [], uv = [], idx = [];
  const ringData = rings.map(rg => ringPoints(rg.inset));
  const cum = [0];
  for (let i = 1; i <= N; i++) {
    const p = ringData[1][i % N], q = ringData[1][i - 1];
    cum.push(cum[i - 1] + Math.hypot(p[0] - q[0], p[1] - q[1]));
  }
  const total = cum[N];
  rings.forEach((rg, ri) => {
    const pts = ringData[ri];
    for (let i = 0; i <= N; i++) {
      const p = pts[i % N];
      let y = rg.y;
      if (ri === 3 && (i % N) === DENT_IDX) y -= DENT;
      pos.push(p[0], y, p[1]);
      uv.push(cum[i] / total, 0.34 + 0.66 * (rg.y - 0.012) / (0.158));
    }
  });
  for (let ri = 0; ri < 3; ri++) {
    for (let i = 0; i < N; i++) {
      const a = ri * (N + 1) + i, b = a + 1, cc = b + (N + 1), d = a + (N + 1);
      idx.push(a, cc, b, a, d, cc);
    }
  }
  const bodyGeo = new THREE.BufferGeometry();
  bodyGeo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  bodyGeo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  bodyGeo.setIndex(idx);
  bodyGeo.computeVertexNormals();
  g.add(new THREE.Mesh(bodyGeo, steel));

  // ---------- top plate with two real slots ----------
  const topPts = ringData[3];
  const shape = new THREE.Shape(topPts.map(p => new THREE.Vector2(p[0], -p[1])));
  const slotHalfL = 0.098, slotHalfW = 0.011, slotZ = 0.032;
  [slotZ, -slotZ].forEach(z => {
    const h = new THREE.Path();
    h.moveTo(-slotHalfL, -z - slotHalfW);
    h.lineTo(-slotHalfL, -z + slotHalfW);
    h.lineTo(slotHalfL, -z + slotHalfW);
    h.lineTo(slotHalfL, -z - slotHalfW);
    h.lineTo(-slotHalfL, -z - slotHalfW);
    shape.holes.push(h);
  });
  const topGeo = new THREE.ShapeGeometry(shape);
  topGeo.rotateX(-Math.PI / 2);
  {
    const p = topGeo.attributes.position, u = topGeo.attributes.uv;
    const dp = ringData[3][DENT_IDX];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      p.setY(i, 0.170);
      if (Math.abs(x - dp[0]) < 1e-5 && Math.abs(z - dp[1]) < 1e-5) p.setY(i, 0.170 - DENT);
      u.setXY(i, 0.02 + 0.78 * (x + A) / (2 * A), 0.03 + 0.26 * (z + B) / (2 * B));
    }
    topGeo.computeVertexNormals();
  }
  g.add(new THREE.Mesh(topGeo, steel));

  // dark floor under the slots
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(0.23, 0.13).rotateX(-Math.PI / 2), dark);
  floor.position.set(0, 0.15, 0);
  g.add(floor);

  // ---------- feet: two rails ----------
  const footGeo = new THREE.BoxGeometry(0.22, 0.012, 0.022);
  [0.06, -0.06].forEach(z => {
    const f = new THREE.Mesh(footGeo, plastic);
    f.position.set(0, 0.006, z);
    g.add(f);
  });

  // ---------- front controls ----------
  const front = B + 0.0008;
  // dial
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.025, 0.016, 8, 1).rotateX(Math.PI / 2), plastic);
  dial.position.set(-0.07, 0.092, front + 0.008);
  g.add(dial);
  const mark = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.017, 0.003), cream);
  mark.position.set(-0.07 + 0.004, 0.092 + 0.003, front + 0.0175);
  mark.rotation.z = -0.5;
  g.add(mark);
  // lever track + knob (knob bent and stuck half way)
  const track = new THREE.Mesh(new THREE.PlaneGeometry(0.014, 0.085), dark);
  track.position.set(0.075, 0.092, front);
  g.add(track);
  const knob = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.016, 0.026), plastic);
  knob.position.set(0.078, 0.075, front + 0.013);
  knob.rotation.z = -0.22;
  g.add(knob);

  // ---------- burnt slice stuck in the back slot ----------
  const s = new THREE.Shape();
  [[-0.07, 0], [0.07, 0], [0.07, 0.06], [0.084, 0.086], [0.03, 0.101], [-0.03, 0.101], [-0.084, 0.086], [-0.07, 0.06]]
    .forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  const slice = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false }), toast);
  slice.position.set(0.012, 0.108, -slotZ - 0.006);
  slice.rotation.z = 0.07;
  g.add(slice);

  // ---------- snapped cord stub, trailing on the ground ----------
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.1, 0.05, -B + 0.002),
    new THREE.Vector3(-0.1, 0.05, -B - 0.04),
    new THREE.Vector3(-0.115, 0.022, -B - 0.08),
    new THREE.Vector3(-0.07, 0.007, -B - 0.12),
    new THREE.Vector3(-0.03, 0.007, -B - 0.16),
  ]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 6, 0.006, 4, false), rubber));
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.014, 4).rotateZ(Math.PI / 2), copper);
  tip.position.set(-0.016, 0.007, -B - 0.162);
  tip.rotation.y = 0.2;
  g.add(tip);

  return g;
}
