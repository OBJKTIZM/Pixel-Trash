import * as THREE from "three";

// Retro two-slice toaster, scorched and dented. Y up, front +Z, metres.
export default function make() {
  const W = 0.28, D = 0.17;
  const g = new THREE.Group();
  g.name = "toaster";

  // ---- one 512px texture: left 3/4 = grimy steel, right strip = printed label ----
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const x = c.getContext("2d");
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  x.fillStyle = "#a9a9a2"; x.fillRect(0, 0, 512, 512);
  // brushed streaks
  for (let i = 0; i < 260; i++) {
    x.fillStyle = `rgba(${rnd() < 0.5 ? "255,255,250" : "60,60,55"},${0.03 + rnd() * 0.05})`;
    x.fillRect(rnd() * 384, 0, 1 + rnd() * 2, 512);
  }
  // dirt rising from the bottom
  let gr = x.createLinearGradient(0, 512, 0, 300);
  gr.addColorStop(0, "rgba(40,30,20,0.65)"); gr.addColorStop(1, "rgba(40,30,20,0)");
  x.fillStyle = gr; x.fillRect(0, 0, 384, 512);
  // scorch near the top (v high = canvas top)
  gr = x.createLinearGradient(0, 0, 0, 150);
  gr.addColorStop(0, "rgba(25,15,8,0.75)"); gr.addColorStop(1, "rgba(25,15,8,0)");
  x.fillStyle = gr; x.fillRect(0, 0, 384, 150);
  // rust blooms
  for (let i = 0; i < 40; i++) {
    const px = rnd() * 384, py = 200 + rnd() * 312, r = 6 + rnd() * 26;
    const rg = x.createRadialGradient(px, py, 0, px, py, r);
    rg.addColorStop(0, "rgba(130,64,26,0.75)"); rg.addColorStop(1, "rgba(130,64,26,0)");
    x.fillStyle = rg; x.fillRect(px - r, py - r, r * 2, r * 2);
  }
  // drip streaks
  for (let i = 0; i < 24; i++) {
    x.fillStyle = "rgba(70,45,25,0.35)";
    x.fillRect(rnd() * 384, 120 + rnd() * 200, 2 + rnd() * 3, 40 + rnd() * 120);
  }
  // scratches
  x.strokeStyle = "rgba(240,240,235,0.35)"; x.lineWidth = 1;
  for (let i = 0; i < 30; i++) {
    const px = rnd() * 384, py = rnd() * 512;
    x.beginPath(); x.moveTo(px, py); x.lineTo(px + (rnd() - 0.5) * 60, py + (rnd() - 0.5) * 30); x.stroke();
  }
  // label (px 392..504 x, 8..72 y)
  x.fillStyle = "#d9cfae"; x.fillRect(392, 8, 112, 64);
  x.fillStyle = "#7a2418"; x.fillRect(392, 8, 112, 14);
  x.fillStyle = "#f0e6c8"; x.font = "bold 12px sans-serif"; x.textAlign = "center";
  x.fillText("TOSTAMATIC", 448, 19);
  x.fillStyle = "#2b2418"; x.font = "bold 16px sans-serif"; x.fillText("DELUXE 2", 448, 44);
  x.font = "9px sans-serif"; x.fillText("220V  900W  LIGHT-DARK", 448, 62);
  x.fillStyle = "rgba(90,50,25,0.45)"; x.fillRect(392, 52, 112, 20); // grime on label
  x.fillStyle = "rgba(0,0,0,0.25)"; x.fillRect(392, 8, 30, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  const steel = new THREE.MeshStandardMaterial({ map: tex, color: 0xffffff, metalness: 0.55, roughness: 0.55 });
  const label = new THREE.MeshStandardMaterial({ map: tex, color: 0xffffff, metalness: 0.0, roughness: 0.8 });
  const plastic = new THREE.MeshStandardMaterial({ color: 0x1c1a18, metalness: 0.0, roughness: 0.6 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x070605, metalness: 0.0, roughness: 0.95 });
  const cordMat = new THREE.MeshStandardMaterial({ color: 0x25221f, metalness: 0.0, roughness: 0.7 });
  const copper = new THREE.MeshStandardMaterial({ color: 0xb06a3a, metalness: 0.7, roughness: 0.5 });

  // ---- body: rounded rectangle extruded up, two slots through it ----
  const bev = 0.007;
  const bw = W - 2 * bev, bd = D - 2 * bev, r = 0.03;
  const s = new THREE.Shape();
  const hw = bw / 2, hd = bd / 2;
  s.moveTo(-hw + r, -hd);
  s.lineTo(hw - r, -hd); s.quadraticCurveTo(hw, -hd, hw, -hd + r);
  s.lineTo(hw, hd - r); s.quadraticCurveTo(hw, hd, hw - r, hd);
  s.lineTo(-hw + r, hd); s.quadraticCurveTo(-hw, hd, -hw, hd - r);
  s.lineTo(-hw, -hd + r); s.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
  for (const sx of [-0.058, 0.058]) {
    const h = new THREE.Path();
    const sw = 0.014, sl = 0.062;
    h.moveTo(sx - sw, -sl); h.lineTo(sx + sw, -sl); h.lineTo(sx + sw, sl); h.lineTo(sx - sw, sl); h.lineTo(sx - sw, -sl);
    s.holes.push(h);
  }
  const bodyH = 0.15;
  const eg = new THREE.ExtrudeGeometry(s, {
    depth: bodyH - 2 * bev, curveSegments: 2, bevelEnabled: true,
    bevelThickness: bev, bevelSize: bev, bevelSegments: 1, steps: 1,
  });
  eg.rotateX(-Math.PI / 2);          // extrusion now runs up
  eg.translate(0, 0.02 + bev, 0);    // sits on the plinth
  eg.computeBoundingBox();
  const bb = eg.boundingBox;
  const top = bb.max.y, frontZ = bb.max.z;

  // dent the front-left top corner
  const p = eg.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const px = p.getX(i), py = p.getY(i), pz = p.getZ(i);
    const d = Math.hypot(px + W / 2, pz - D / 2);
    if (d < 0.07 && py > top - 0.05) {
      const k = (1 - d / 0.07) * ((py - (top - 0.05)) / 0.05);
      p.setY(i, py - 0.018 * k);
      p.setX(i, px + 0.01 * k);
      p.setZ(i, pz - 0.01 * k);
    }
  }
  eg.computeVertexNormals();
  // planar UVs into the grime part of the atlas
  const uv = new Float32Array(p.count * 2);
  const nrm = eg.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const uu = (p.getX(i) + p.getZ(i) * 0.6) / (W + 0.6 * D) + 0.5;
    uv[i * 2] = 0.74 * Math.min(1, Math.max(0, uu));
    // top face takes a calmer band of the grime so it reads as steel, not char
    uv[i * 2 + 1] = nrm.getY(i) > 0.9 ? 0.45 + 0.3 * (p.getZ(i) / D + 0.5)
      : (p.getY(i) - 0.02) / (bodyH + 0.01) * 0.92;
  }
  eg.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  const body = new THREE.Mesh(eg, steel);
  body.name = "body";
  g.add(body);

  // dark floors inside the slots
  for (const sx of [-0.058, 0.058]) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.126), dark);
    f.rotation.x = -Math.PI / 2;
    f.position.set(sx, top - 0.035, 0);
    g.add(f);
  }

  // ---- plinth (black base) ----
  const base = new THREE.Mesh(new THREE.BoxGeometry(W - 0.012, 0.02, D - 0.012), plastic);
  base.position.y = 0.01;
  g.add(base);

  // ---- front: lever groove, bent lever, dial, label ----
  const groove = new THREE.Mesh(new THREE.PlaneGeometry(0.012, 0.075), dark);
  groove.position.set(0, 0.1, frontZ + 0.001);
  g.add(groove);
  const lever = new THREE.Group();
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.008, 0.02), plastic);
  arm.position.set(0, 0, 0.01);
  const knob = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.014, 0.014), plastic);
  knob.position.set(0, 0, 0.027);
  lever.add(arm, knob);
  lever.position.set(0, 0.092, frontZ);
  lever.rotation.z = 0.14; // bent
  g.add(lever);

  const dialG = new THREE.CylinderGeometry(0.02, 0.022, 0.022, 6);
  dialG.rotateX(Math.PI / 2);
  const dial = new THREE.Mesh(dialG, plastic);
  dial.position.set(-0.098, 0.075, frontZ + 0.011);
  dial.rotation.z = 0.5;
  g.add(dial);
  const ptr = new THREE.Mesh(new THREE.PlaneGeometry(0.004, 0.014), copper);
  ptr.position.set(-0.098, 0.075, frontZ + 0.0222);
  ptr.rotation.z = 0.5;
  ptr.translateY(0.009);
  g.add(ptr);

  const lg = new THREE.PlaneGeometry(0.08, 0.0457);
  const lu = lg.attributes.uv;
  for (let i = 0; i < lu.count; i++) {
    lu.setXY(i, (392 + lu.getX(i) * 112) / 512, 1 - (8 + (1 - lu.getY(i)) * 64) / 512);
  }
  const lab = new THREE.Mesh(lg, label);
  lab.position.set(0.088, 0.105, frontZ + 0.0008);
  lab.rotation.z = -0.03;
  g.add(lab);

  // ---- cord, chewed off at the end ----
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.07, 0.05, -D / 2 + 0.004),
    new THREE.Vector3(0.07, 0.045, -D / 2 - 0.05),
    new THREE.Vector3(0.1, 0.01, -D / 2 - 0.1),
    new THREE.Vector3(0.17, 0.005, -D / 2 - 0.12),
  ]);
  const cord = new THREE.Mesh(new THREE.TubeGeometry(path, 5, 0.005, 4, false), cordMat);
  g.add(cord);
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.0026, 0.0026, 0.012, 4, 1, true), copper);
  tip.rotation.z = Math.PI / 2;
  tip.position.set(0.1 + 0.0 + 0.077, 0.005, -D / 2 - 0.12);
  g.add(tip);

  return g;
}
