import * as THREE from "three";

// Toaster, wasteland junk. Real size ~ 0.30 w x 0.19 h x 0.17 d (metres).
export default function make() {
  // ---- one 512 px atlas, four regions (u0,v0,u1,v1 in 0..1, v up) ----
  const S = 512, c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  const R = {
    body: [0, 0.5, 0.5, 1],     // rusty chrome
    dark: [0.5, 0.5, 0.75, 1],  // black plastic
    slot: [0.75, 0.5, 1, 1],    // dark slot interior
    metal: [0, 0, 0.5, 0.5],    // bare steel / feet
    knob: [0.5, 0, 1, 0.5],     // dial / lever, worn cream
  };
  const px = (r) => [r[0] * S, (1 - r[3]) * S, (r[2] - r[0]) * S, (r[3] - r[1]) * S];
  // body: dull chrome with rust
  let [x, y, w, h] = px(R.body);
  g.fillStyle = "#a9a59b"; g.fillRect(x, y, w, h);
  let grd = g.createLinearGradient(x, y, x, y + h);
  grd.addColorStop(0, "rgba(255,255,255,0.28)"); grd.addColorStop(0.5, "rgba(0,0,0,0)"); grd.addColorStop(1, "rgba(0,0,0,0.3)");
  g.fillStyle = grd; g.fillRect(x, y, w, h);
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 70; i++) { // rust blotches
    g.fillStyle = `rgba(${110 + rnd() * 40},${50 + rnd() * 25},20,${0.18 + rnd() * 0.25})`;
    const rw = 6 + rnd() * 30;
    g.beginPath(); g.ellipse(x + rnd() * w, y + h * (0.4 + rnd() * 0.6), rw, rw * (0.5 + rnd()), 0, 0, 7); g.fill();
  }
  for (let i = 0; i < 40; i++) { // drip streaks
    g.strokeStyle = `rgba(100,45,15,${0.2 + rnd() * 0.3})`; g.lineWidth = 1 + rnd() * 3;
    const sx = x + rnd() * w, sy = y + rnd() * h * 0.6;
    g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + rnd() * 4 - 2, sy + 20 + rnd() * 70); g.stroke();
  }
  for (let i = 0; i < 40; i++) { // scratches
    g.strokeStyle = "rgba(40,40,40,0.35)"; g.lineWidth = 1;
    const sx = x + rnd() * w, sy = y + rnd() * h;
    g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + rnd() * 50 - 25, sy + rnd() * 50 - 25); g.stroke();
  }
  // invented printing: a little engraved word-less badge (two bars)
  g.fillStyle = "rgba(30,30,30,0.5)"; g.fillRect(x + w * 0.42, y + h * 0.47, w * 0.16, 5); g.fillRect(x + w * 0.45, y + h * 0.47 + 12, w * 0.1, 4);
  // dark plastic
  [x, y, w, h] = px(R.dark); g.fillStyle = "#1e1d1b"; g.fillRect(x, y, w, h);
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(90,85,75,${rnd() * 0.25})`; g.fillRect(x + rnd() * w, y + rnd() * h, 2 + rnd() * 12, 1 + rnd() * 2); }
  // slot interior
  [x, y, w, h] = px(R.slot); g.fillStyle = "#060505"; g.fillRect(x, y, w, h);
  // metal / feet
  [x, y, w, h] = px(R.metal); g.fillStyle = "#6e6a62"; g.fillRect(x, y, w, h);
  for (let i = 0; i < 50; i++) { g.fillStyle = `rgba(120,55,20,${rnd() * 0.5})`; g.beginPath(); g.arc(x + rnd() * w, y + rnd() * h, 2 + rnd() * 10, 0, 7); g.fill(); }
  // knob: worn cream with grime and a pointer mark
  [x, y, w, h] = px(R.knob); g.fillStyle = "#c9bf9f"; g.fillRect(x, y, w, h);
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(70,55,30,${rnd() * 0.3})`; g.beginPath(); g.arc(x + rnd() * w, y + rnd() * h, 2 + rnd() * 12, 0, 7); g.fill(); }
  g.fillStyle = "#3a2a1a"; g.fillRect(x + w * 0.48, y, w * 0.04, h * 0.5);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65, metalness: 0.35 });

  // remap uvs of a geometry into an atlas region, spanning the region with local 0..1 uvs
  function region(geo, r, planar) {
    const uv = geo.attributes.uv, p = geo.attributes.position;
    for (let i = 0; i < uv.count; i++) {
      let u = uv.getX(i), v = uv.getY(i);
      if (planar) { // continuous box-ish projection from the normal
        const n = geo.attributes.normal, ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
        if (ay > 0.7) { u = p.getX(i) / 0.3 + 0.5; v = p.getZ(i) / 0.17 + 0.5; }
        else if (ax > 0.7) { u = p.getZ(i) / 0.17 + 0.5; v = p.getY(i) / 0.17; }
        else { u = p.getX(i) / 0.3 + 0.5; v = p.getY(i) / 0.17; }
      }
      const ins = 0.02; // stay off region borders
      uv.setXY(i, r[0] + (r[2] - r[0]) * (ins + u * (1 - 2 * ins)), r[1] + (r[3] - r[1]) * (ins + v * (1 - 2 * ins)));
    }
    return geo;
  }
  const box = (w, h, d, px_, py_, pz_, r, rotZ = 0) => {
    const geo = new THREE.BoxGeometry(w, h, d);
    if (rotZ) geo.rotateZ(rotZ);
    geo.translate(px_, py_, pz_);
    return region(geo, r);
  };
  // chamfered-plan prism from y0 to y1, built by hand (flat normals, outward winding checked per face).
  // dent: pushes the front-left top corner down and in.
  const prism = (hw, hd, ch, y0, y1, r, dent = 0) => {
    const ring = [[-hw + ch, -hd], [hw - ch, -hd], [hw, -hd + ch], [hw, hd - ch], [hw - ch, hd], [-hw + ch, hd], [-hw, hd - ch], [-hw, -hd + ch]];
    const top = ring.map(([x, z]) => new THREE.Vector3(x, y1, z));
    const bot = ring.map(([x, z]) => new THREE.Vector3(x, y0, z));
    if (dent) { // front-left corner points: ring[5], ring[6]
      for (const i of [5, 6]) { top[i].y -= dent; top[i].x += 0.012; top[i].z -= 0.012; }
    }
    const P = [], N = [], U = [];
    const tri = (A, B, C, out) => {
      const n = new THREE.Vector3().crossVectors(B.clone().sub(A), C.clone().sub(A)).normalize();
      if (n.dot(out) < 0) { [B, C] = [C, B]; n.negate(); }
      for (const v of [A, B, C]) {
        P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z);
        const ax = Math.abs(n.x), ay = Math.abs(n.y);
        if (ay > 0.7) U.push(v.x / 0.3 + 0.5, v.z / 0.17 + 0.5);
        else if (ax > 0.7) U.push(v.z / 0.17 + 0.5, v.y / 0.17);
        else U.push(v.x / 0.3 + 0.5, v.y / 0.17);
      }
    };
    const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      const out = new THREE.Vector3((ring[i][0] + ring[j][0]) / 2, 0, (ring[i][1] + ring[j][1]) / 2);
      tri(bot[i], bot[j], top[j], out); tri(bot[i], top[j], top[i], out);
    }
    for (let i = 1; i < 7; i++) tri(top[0], top[i], top[i + 1], up);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
    return region(geo, r);
  };

  const geos = { body: [], dark: [], slot: [], metal: [], knob: [] };
  const HW = 0.15, HD = 0.085;

  // body: lower shell + slightly narrower top cap (stepped chamfer), one dented back corner
  geos.body.push(prism(HW, HD, 0.03, 0.02, 0.14, R.body));
  geos.body.push(prism(HW - 0.012, HD - 0.012, 0.025, 0.14, 0.17, R.body, 0.045));
  // black end caps (plastic) on both sides, slightly proud
  geos.dark.push(box(0.008, 0.11, 0.12, HW + 0.003, 0.085, 0, R.dark));
  geos.dark.push(box(0.008, 0.11, 0.12, -HW - 0.003, 0.085, 0, R.dark));
  // base plate
  geos.dark.push(box(0.27, 0.012, 0.15, 0, 0.014, 0, R.dark));
  // feet
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) geos.metal.push(box(0.03, 0.014, 0.025, sx * 0.115, 0.007, sz * 0.055, R.metal));
  // slots on top (two long dark openings)
  for (const sz of [-1, 1]) geos.slot.push(box(0.2, 0.004, 0.022, 0, 0.1705, sz * 0.032, R.slot));
  // lever slot + lever on +X end, one bent
  geos.slot.push(box(0.004, 0.07, 0.014, HW + 0.0075, 0.1, 0.0, R.slot));
  geos.knob.push(box(0.022, 0.012, 0.03, HW + 0.02, 0.07, 0.0, R.knob));
  geos.dark.push(box(0.008, 0.012, 0.012, HW + 0.01, 0.07, 0.0, R.dark));
  // doneness dial on the front, +Z, a cylinder (low sides)
  const dial = new THREE.CylinderGeometry(0.022, 0.024, 0.016, 8);
  dial.rotateX(Math.PI / 2); dial.translate(0.075, 0.09, HD + 0.008);
  geos.knob.push(region(dial, R.knob, false));
  // second control: small rocker/bagel button, front
  geos.dark.push(box(0.04, 0.016, 0.012, -0.07, 0.09, HD + 0.004, R.dark));
  // crumb tray slot on front lower
  geos.slot.push(box(0.12, 0.006, 0.004, -0.01, 0.045, HD + 0.0005, R.slot));
  // cord stub out the back, frayed (bent cylinder as two segments)
  const cord1 = new THREE.CylinderGeometry(0.006, 0.006, 0.06, 4); cord1.rotateX(Math.PI / 2); cord1.translate(-0.07, 0.04, -HD - 0.03);
  const cord2 = new THREE.CylinderGeometry(0.006, 0.005, 0.05, 4); cord2.rotateX(Math.PI / 2); cord2.rotateY(-0.5);
  cord2.translate(-0.07 + 0.025 * Math.sin(0.5), 0.04, -HD - 0.06 - 0.025 * Math.cos(0.5));
  geos.dark.push(region(cord1, R.dark), region(cord2, R.dark));

  // merge by simple concat (all non-indexed -> avoid addon dependency)
  const all = [].concat(...Object.values(geos)).map((gg) => (gg.index ? gg.toNonIndexed() : gg));
  const pos = [], uvs = [], nor = [];
  for (const gg of all) {
    gg.computeVertexNormals && !gg.attributes.normal && gg.computeVertexNormals();
    pos.push(...gg.attributes.position.array); uvs.push(...gg.attributes.uv.array); nor.push(...gg.attributes.normal.array);
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  merged.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  merged.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));

  const group = new THREE.Group();
  group.name = "toaster";
  group.add(new THREE.Mesh(merged, mat));
  return group;
}
