import * as THREE from "three";

// Texture: top 768 px = woven body (u wraps once round, 48 stakes); bottom 256 px = cane strips for rim/handle (period 256 px).
function makeTexture() {
  const S = 1024;
  const c = document.createElement("canvas");
  c.width = S; c.height = S;
  const g = c.getContext("2d");
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  g.fillStyle = "#6b5f50"; g.fillRect(0, 0, S, S);
  const stakes = 48, rows = 48, cw = S / stakes, ch = 768 / rows;
  const tones = ["#9a9084", "#8b8174", "#a79d90", "#7d7468", "#948a7c"];
  for (let r = 0; r < rows; r++) for (let s = 0; s < stakes; s++) {
    const x = s * cw, y = r * ch;
    const over = ((s >> 1) + r) % 2 === 0; // weaver passes over a pair of stakes
    const horiz = (((s + (r % 2) * 2) >> 1) + r) % 2 === 0;
    const t = tones[Math.floor(rnd() * tones.length)];
    g.fillStyle = t;
    g.fillRect(x, y, cw + 0.5, ch + 0.5);
    const gr = horiz ? g.createLinearGradient(0, y, 0, y + ch) : g.createLinearGradient(x, 0, x + cw, 0);
    gr.addColorStop(0, "rgba(255,250,235,0.28)"); gr.addColorStop(0.5, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(30,20,10,0.45)");
    g.fillStyle = gr; g.fillRect(x, y, cw + 0.5, ch + 0.5);
    // fibre streaks
    g.strokeStyle = "rgba(60,50,40,0.25)"; g.lineWidth = 1;
    for (let k = 0; k < 2; k++) {
      g.beginPath();
      if (horiz) { const yy = y + rnd() * ch; g.moveTo(x, yy); g.lineTo(x + cw, yy + rnd() * 2 - 1); }
      else { const xx = x + rnd() * cw; g.moveTo(xx, y); g.lineTo(xx + rnd() * 2 - 1, y + ch); }
      g.stroke();
    }
    // dark gaps
    g.fillStyle = "rgba(25,18,10,0.55)";
    if (horiz) { g.fillRect(x, y, cw + 0.5, 1.5); g.fillRect(x, y + ch - 1, cw + 0.5, 1.5); }
    else { g.fillRect(x, y, 1.5, ch + 0.5); g.fillRect(x + cw - 1, y, 1.5, ch + 0.5); }
  }
  // grime in low band (bottom of body is texture-v low => canvas y high near 768)
  const gg = g.createLinearGradient(0, 560, 0, 768);
  gg.addColorStop(0, "rgba(40,30,20,0)"); gg.addColorStop(1, "rgba(40,30,20,0.4)");
  g.fillStyle = gg; g.fillRect(0, 560, S, 208);
  // faded sun patch
  for (let i = 0; i < 40; i++) {
    g.fillStyle = "rgba(210,205,195,0.05)";
    g.beginPath(); g.ellipse(200 + rnd() * 300, 100 + rnd() * 300, 40 + rnd() * 60, 20 + rnd() * 30, 0, 0, 7); g.fill();
  }
  // strip A (wrapped cane): y 768..896, diagonal bands, period 256
  for (let x = -128; x < S + 128; x += 32) {
    g.save(); g.beginPath(); g.rect(0, 768, S, 128); g.clip();
    const gr = g.createLinearGradient(x, 0, x + 32, 0);
    gr.addColorStop(0, "#a69c8e"); gr.addColorStop(0.5, "#8d8374"); gr.addColorStop(1, "#5f564a");
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(x, 896); g.lineTo(x + 30, 896); g.lineTo(x + 30 + 40, 768); g.lineTo(x + 40, 768); g.fill();
    g.restore();
  }
  // strip B (bare cane): y 896..1024, long fibres
  g.fillStyle = "#9b9183"; g.fillRect(0, 896, S, 128);
  for (let i = 0; i < 70; i++) {
    g.strokeStyle = `rgba(${50 + rnd() * 40},${40 + rnd() * 30},30,0.4)`;
    g.lineWidth = 1 + rnd() * 2;
    const y = 896 + rnd() * 128; g.beginPath(); g.moveTo(0, y); g.lineTo(S, y + rnd() * 6 - 3); g.stroke();
  }
  // strip A must tile at 256 px: it does since stripe spacing 32*? (period 32 divides 256)
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function lathe(profile, segs, uvOf, flip) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j < profile.length; j++) for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2, [r, y] = profile[j];
    pos.push(Math.sin(a) * r, y, Math.cos(a) * r);
    uv.push(...uvOf(i / segs, j / (profile.length - 1), j));
  }
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < segs; i++) {
    const a = j * (segs + 1) + i, b = a + segs + 1;
    if (flip) idx.push(a, b, a + 1, a + 1, b, b + 1); else idx.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// tube along a path of points, with per-ring v-range chooser
function tube(points, radius, sides, uRep, vOf, taper) {
  const pos = [], uv = [], idx = [];
  const n = points.length;
  let prevN = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i < n; i++) {
    const p = points[i];
    const t = points[Math.min(n - 1, i + 1)].clone().sub(points[Math.max(0, i - 1)]).normalize();
    let nn = prevN.clone().sub(t.clone().multiplyScalar(prevN.dot(t))).normalize();
    const bb = new THREE.Vector3().crossVectors(t, nn);
    prevN = nn;
    const rad = radius * (taper ? taper(i / (n - 1)) : 1);
    for (let k = 0; k <= sides; k++) {
      const a = (k / sides) * Math.PI * 2;
      const q = p.clone().addScaledVector(nn, Math.cos(a) * rad).addScaledVector(bb, Math.sin(a) * rad);
      pos.push(q.x, q.y, q.z);
      const [v0, v1] = vOf(i / (n - 1));
      uv.push((i / (n - 1)) * uRep, v0 + (v1 - v0) * (k / sides));
    }
  }
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < sides; k++) {
    const a = i * (sides + 1) + k, b = a + sides + 1;
    idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

export default function make() {
  const group = new THREE.Group();
  const tex = makeTexture();
  const outer = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, metalness: 0 });
  const inner = new THREE.MeshStandardMaterial({ map: tex, color: 0x6e6256, roughness: 1, metalness: 0, side: THREE.BackSide });
  const SEG = 20;

  // outer wall, base to just under rim; v from 0.25 (base) to 1 (top) -> canvas rows 0..768
  const prof = [[0.115, 0.0], [0.135, 0.008], [0.152, 0.04], [0.165, 0.09], [0.172, 0.145], [0.174, 0.192]];
  const outerGeo = lathe(prof, SEG, (u, vv, j) => [u, 0.25 + 0.75 * (1 - Math.min(1, j / (prof.length - 1)))], false);
  // base: v mapped so low rows
  const body = new THREE.Mesh(outerGeo, outer);
  group.add(body);
  // floor disc
  const floor = lathe([[0.0, 0.0], [0.115, 0.0]], SEG, (u, vv) => [u, 0.3 + vv * 0.2], true);
  group.add(new THREE.Mesh(floor, outer));

  // inner wall (thickness ~6 mm), darker and grimier, seen from inside
  const iprof = prof.map(([r, y]) => [Math.max(0.0, r - 0.007), y + 0.004]);
  iprof[0] = [0.108, 0.004];
  const innerGeo = lathe(iprof, SEG, (u, vv, j) => [u * 1, 0.25 + 0.75 * (1 - j / (iprof.length - 1))], false);
  group.add(new THREE.Mesh(innerGeo, inner));
  const innerFloor = lathe([[0.0, 0.004], [0.108, 0.004]], SEG, (u, vv) => [u, 0.3 + vv * 0.2], false);
  const ifm = new THREE.Mesh(innerFloor, new THREE.MeshStandardMaterial({ map: tex, color: 0x4c4339, roughness: 1 }));
  group.add(ifm);

  // thick rolled rim: a ring of cane
  const rimPts = [];
  const RS = 24;
  for (let i = 0; i <= RS; i++) { const a = (i / RS) * Math.PI * 2; rimPts.push(new THREE.Vector3(Math.sin(a) * 0.176, 0.2, Math.cos(a) * 0.176)); }
  const rimGeo = tube(rimPts, 0.013, 6, 10, () => [0.13, 0.24]);
  group.add(new THREE.Mesh(rimGeo, outer));
  // rim wrap binding in a second thin band ring slightly lower (shows as step in profile)
  const bandPts = [];
  for (let i = 0; i <= RS; i++) { const a = (i / RS) * Math.PI * 2; bandPts.push(new THREE.Vector3(Math.sin(a) * 0.1755, 0.172, Math.cos(a) * 0.1755)); }
  group.add(new THREE.Mesh(tube(bandPts, 0.006, 4, 10, () => [0.13, 0.24]), outer));

  // handle: arch across the rim in the X-Y plane, apex 0.35 m
  const hp = [];
  const HN = 20;
  for (let i = 0; i <= HN; i++) {
    const a = (i / HN) * Math.PI;
    const x = -Math.cos(a) * 0.176;
    const y = 0.2 + Math.pow(Math.sin(a), 0.8) * 0.147;
    hp.push(new THREE.Vector3(x, y, 0));
  }
  const unwound = (t) => t > 0.58 && t < 0.72;
  const handleGeo = tube(hp, 0.0095, 6, 6, (t) => unwound(t) ? [0.02, 0.1] : [0.14, 0.23], (t) => unwound(t) ? 0.75 : 1);
  group.add(new THREE.Mesh(handleGeo, outer));
  // handle feet: wrapped ends tucked into rim (small chunky collars)
  for (const s of [-1, 1]) {
    const col = tube([new THREE.Vector3(s * 0.175, 0.17, 0), new THREE.Vector3(s * 0.176, 0.205, 0), new THREE.Vector3(s * 0.172, 0.235, 0)], 0.016, 6, 2, () => [0.14, 0.23]);
    group.add(new THREE.Mesh(col, outer));
  }

  // loose, unwound strand dangling from the bare section
  const loose = [];
  const base = hp[Math.round(HN * 0.65)];
  for (let i = 0; i < 6; i++) loose.push(new THREE.Vector3(base.x + i * 0.01, base.y - 0.003 - i * 0.012 - i * i * 0.0015, 0.008 + i * 0.006));
  group.add(new THREE.Mesh(tube(loose, 0.0025, 4, 2, () => [0.02, 0.1], (t) => 1 - t * 0.6), outer));

  // broken strands sticking out of the outline (thin tapered sticks)
  const sticks = [
    // [angle, y, r, tiltOut, tiltUp, len]
    [0.9, 0.17, 0.175, 0.9, 0.5, 0.035],
    [2.4, 0.2, 0.185, 0.5, 0.9, 0.04],
    [3.9, 0.11, 0.168, 1.0, -0.2, 0.032],
    [5.2, 0.19, 0.18, 0.8, 0.6, 0.038],
    [5.9, 0.06, 0.155, 1.1, -0.3, 0.03],
  ];
  const stickGeo = new THREE.CylinderGeometry(0.0012, 0.0032, 1, 4, 1);
  stickGeo.translate(0, 0.5, 0);
  for (const [a, y, r, out, up, len] of sticks) {
    const m = new THREE.Mesh(stickGeo, outer);
    m.scale.set(1, len, 1);
    m.position.set(Math.sin(a) * r, y, Math.cos(a) * r);
    // direction: radial*out + up
    const dir = new THREE.Vector3(Math.sin(a) * out, up, Math.cos(a) * out).normalize();
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    m.userData.uvfix = true;
    group.add(m);
  }
  // give sticks a bare-cane uv
  group.traverse((o) => {
    if (o.userData.uvfix) {
      const g = o.geometry.clone(); const uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.2, 0.02 + uv.getY(i) * 0.08);
      o.geometry = g;
    }
  });

  group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  group.scale.set(0.93, 0.985, 0.93);
  return group;
}
