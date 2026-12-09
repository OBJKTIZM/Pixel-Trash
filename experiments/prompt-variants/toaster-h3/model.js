import * as THREE from "three";

// Junk toaster: faded mint enamel body, black base, soot-stained steel top,
// crushed back-left corner, bent lever, burnt slice stuck in the front slot,
// cord snapped off at a stub. Front faces +Z, origin on the ground.
export default function make() {
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // ---------- texture atlas (512 x 512) ----------
  const S = 512;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");

  const R = {
    enamel: { x: 0, y: 0, w: 256, h: 256, k: 731 },
    plastic: { x: 256, y: 0, w: 256, h: 256, k: 731 },
    top: { x: 0, y: 256, w: 256, h: 256, k: 731 },
    dark: { x: 256, y: 256, w: 128, h: 64, flat: 1 },
    toast: { x: 256, y: 320, w: 128, h: 64, flat: 1 },
    cord: { x: 384, y: 256, w: 128, h: 64, flat: 1 },
    wire: { x: 384, y: 320, w: 128, h: 64, flat: 1 },
    cream: { x: 256, y: 384, w: 128, h: 128, flat: 1 },
    dial: { x: 384, y: 384, w: 128, h: 128, flat: 1 },
  };
  const paint = (r, fn) => {
    g.save();
    g.beginPath();
    g.rect(r.x, r.y, r.w, r.h);
    g.clip();
    fn(r);
    g.restore();
  };

  // mint enamel: chipped, rusty, grimy, with a cream stripe
  paint(R.enamel, (r) => {
    g.fillStyle = "#7da594";
    g.fillRect(r.x, r.y, r.w, r.h);
    for (let i = 0; i < 2200; i++) {
      g.fillStyle = rnd() < 0.5 ? "rgba(255,255,240,0.05)" : "rgba(0,25,10,0.07)";
      g.fillRect(r.x + rnd() * 256, r.y + rnd() * 256, 1 + rnd() * 6, 1 + rnd() * 2);
    }
    g.fillStyle = "#d9d1b2";
    g.fillRect(r.x, r.y + 55, 256, 7);
    g.fillStyle = "rgba(0,0,0,0.22)";
    g.fillRect(r.x, r.y + 62, 256, 1.5);
    const gr = g.createLinearGradient(0, r.y + 30, 0, r.y + 125);
    gr.addColorStop(0, "rgba(50,35,15,0)");
    gr.addColorStop(1, "rgba(50,35,15,0.5)");
    g.fillStyle = gr;
    g.fillRect(r.x, r.y + 30, 256, 100);
    // rust: bottom-edge creep plus a few weathered patches, no clean polka dots
    const rg = g.createLinearGradient(0, r.y + 96, 0, r.y + 118);
    rg.addColorStop(0, "rgba(120,60,28,0)");
    rg.addColorStop(1, "rgba(110,55,28,0.55)");
    g.fillStyle = rg;
    g.fillRect(r.x, r.y + 96, 256, 22);
    for (let i = 0; i < 10; i++) {
      const cx = r.x + rnd() * 256, cy = r.y + 50 + rnd() * 62;
      for (let j = 0; j < 22; j++) {
        const x = cx + (rnd() - 0.5) * 34, y = cy + (rnd() - 0.5) * 18;
        const w = 1.5 + rnd() * 5, h = 1 + rnd() * 3.5;
        g.fillStyle = `rgba(${95 + rnd() * 40},${45 + rnd() * 20},${20 + rnd() * 10},${0.5 + rnd() * 0.4})`;
        g.beginPath(); g.ellipse(x, y, w, h, rnd() * 3, 0, 7); g.fill();
        if (rnd() < 0.25) {
          g.fillStyle = "rgba(150,148,140,0.7)";
          g.fillRect(x - 1, y - 1, 1 + rnd() * 3, 1 + rnd() * 1.5);
        }
      }
    }
    for (let i = 0; i < 22; i++) {
      const x = r.x + rnd() * 256, y0 = r.y + 40 + rnd() * 60;
      g.fillStyle = `rgba(105,52,24,${0.15 + rnd() * 0.2})`;
      g.fillRect(x, y0, 1 + rnd() * 2, 8 + rnd() * 30);
    }
    // big scrape
    g.strokeStyle = "rgba(60,40,30,0.5)";
    g.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      g.beginPath();
      const x = r.x + 80 + rnd() * 90, y = r.y + 70 + rnd() * 30;
      g.moveTo(x, y); g.lineTo(x + 25 + rnd() * 30, y + (rnd() - 0.5) * 8);
      g.stroke();
    }
  });

  // black plastic base, scuffed and dusty
  paint(R.plastic, (r) => {
    g.fillStyle = "#1d1b1a";
    g.fillRect(r.x, r.y, r.w, r.h);
    for (let i = 0; i < 700; i++) {
      g.fillStyle = `rgba(150,145,135,${rnd() * 0.12})`;
      g.fillRect(r.x + rnd() * 256, r.y + rnd() * 256, 1 + rnd() * 10, 1);
    }
    const gr = g.createLinearGradient(0, r.y + 90, 0, r.y + 150);
    gr.addColorStop(0, "rgba(120,100,70,0)");
    gr.addColorStop(1, "rgba(120,100,70,0.35)");
    g.fillStyle = gr;
    g.fillRect(r.x, r.y + 90, 256, 70);
  });

  // dull steel top with soot halos round the slots, and rust at the crushed corner
  paint(R.top, (r) => {
    g.fillStyle = "#807f78";
    g.fillRect(r.x, r.y, r.w, r.h);
    for (let i = 0; i < 400; i++) {
      g.fillStyle = rnd() < 0.5 ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.07)";
      g.fillRect(r.x + rnd() * 256, r.y + rnd() * 256, 10 + rnd() * 50, 1);
    }
    g.save();
    g.shadowColor = "rgba(25,12,5,0.9)";
    g.shadowBlur = 16;
    g.fillStyle = "rgba(25,12,5,0.85)";
    g.fillRect(r.x + 62, r.y + 130, 132, 48);
    g.fillRect(r.x + 62, r.y + 78, 132, 48);
    g.restore();
    for (let i = 0; i < 30; i++) {
      g.fillStyle = `rgba(120,60,25,${0.2 + rnd() * 0.3})`;
      g.beginPath();
      g.ellipse(r.x + 34 + (rnd() - 0.5) * 36, r.y + 84 + (rnd() - 0.5) * 30, 2 + rnd() * 8, 2 + rnd() * 5, 0, 0, 7);
      g.fill();
    }
    for (let i = 0; i < 160; i++) {
      g.fillStyle = `rgba(35,25,15,${rnd() * 0.25})`;
      g.fillRect(r.x + 25 + rnd() * 205, r.y + 78 + rnd() * 100, 1 + rnd() * 4, 1 + rnd() * 3);
    }
  });

  const flatFill = (r, c) => paint(r, () => { g.fillStyle = c; g.fillRect(r.x, r.y, r.w, r.h); });
  flatFill(R.dark, "#120e0b");
  flatFill(R.toast, "#2b1a0e");
  flatFill(R.cord, "#34373a");
  flatFill(R.wire, "#b9753a");
  flatFill(R.cream, "#cbbf9a");
  // dial face
  paint(R.dial, () => {
    const cx = R.dial.x + 64, cy = R.dial.y + 64;
    g.fillStyle = "#cbbf9a"; g.fillRect(R.dial.x, R.dial.y, 128, 128);
    g.fillStyle = "#d8cfb2"; g.beginPath(); g.arc(cx, cy, 58, 0, 7); g.fill();
    g.strokeStyle = "#5e5646"; g.lineWidth = 3;
    g.beginPath(); g.arc(cx, cy, 46, 0, 7); g.stroke();
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI * 0.85 + (i * Math.PI * 1.7) / 6;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * 36, cy + Math.sin(a) * 36);
      g.lineTo(cx + Math.cos(a) * 54, cy + Math.sin(a) * 54);
      g.stroke();
    }
    g.strokeStyle = "#b0382a"; g.lineWidth = 8; g.lineCap = "round";
    const pa = -Math.PI / 2 - 0.65;
    g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(pa) * 42, cy + Math.sin(pa) * 42); g.stroke();
    g.fillStyle = "rgba(60,45,25,0.25)";
    for (let i = 0; i < 30; i++) g.fillRect(cx - 58 + rnd() * 116, cy - 58 + rnd() * 116, 2 + rnd() * 5, 2 + rnd() * 4);
  });

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  // ---------- geometry builder ----------
  const pos = [], uvs = [];
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  function uvOf(reg, p, n, uvf) {
    if (uvf) return uvf(p);
    let px, py;
    if (reg.flat) {
      px = reg.x + reg.w / 2; py = reg.y + reg.h / 2;
    } else {
      const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
      let a, b;
      if (ay >= ax && ay >= az) { a = p.x + 0.175; b = p.z + 0.175; }
      else if (ax >= az) { a = p.z + 0.175; b = 0.2 - p.y; }
      else { a = p.x + 0.175; b = 0.2 - p.y; }
      px = reg.x + Math.min(reg.w - 2, Math.max(2, a * reg.k));
      py = reg.y + Math.min(reg.h - 2, Math.max(2, b * reg.k));
    }
    return [px / S, 1 - py / S];
  }

  // opts: c = reference centre (normal faces away), inward, dir = wanted normal, uvf
  function tri(a, b, c, reg, o = {}) {
    const e1 = new THREE.Vector3().subVectors(b, a);
    const e2 = new THREE.Vector3().subVectors(c, a);
    let n = new THREE.Vector3().crossVectors(e1, e2);
    if (n.lengthSq() < 1e-14) return;
    n.normalize();
    let sign;
    if (o.dir) sign = n.dot(o.dir);
    else {
      const cen = new THREE.Vector3().add(a).add(b).add(c).multiplyScalar(1 / 3);
      sign = n.dot(cen.sub(o.c));
      if (o.inward) sign = -sign;
    }
    if (sign < 0) { const t = b; b = c; c = t; n.negate(); }
    for (const p of [a, b, c]) {
      pos.push(p.x, p.y, p.z);
      const uv = uvOf(reg, p, n, o.uvf);
      uvs.push(uv[0], uv[1]);
    }
  }
  const quad = (a, b, c, d, reg, o) => { tri(a, b, c, reg, o); tri(a, c, d, reg, o); };

  function box(min, max, M, reg, skip, centre, inward) {
    const pts = [];
    for (let i = 0; i < 8; i++) {
      const p = V(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z);
      if (M) p.applyMatrix4(M);
      pts.push(p);
    }
    const c = centre.clone(); if (M) c.applyMatrix4(M);
    const F = {
      pz: [4, 5, 7, 6], nz: [0, 1, 3, 2], px: [1, 5, 7, 3],
      nx: [0, 4, 6, 2], py: [2, 3, 7, 6], ny: [0, 1, 5, 4],
    };
    for (const k in F) {
      if (skip.includes(k)) continue;
      const f = F[k];
      quad(pts[f[0]], pts[f[1]], pts[f[2]], pts[f[3]], reg, { c, inward });
    }
  }

  // ---------- body rings ----------
  function outline(hw, hd, r) {
    const out = [];
    const C = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
    C.forEach((c, i) => {
      for (let j = 0; j < 3; j++) {
        const a = ((i * 90 + j * 45) * Math.PI) / 180;
        out.push([c[0] * (hw - r) + r * Math.cos(a), c[1] * (hd - r) + r * Math.sin(a)]);
      }
    });
    return out;
  }
  const defs = [
    { y: 0.015, hw: 0.146, hd: 0.081, r: 0.033 },
    { y: 0.045, hw: 0.15, hd: 0.085, r: 0.035 },
    { y: 0.155, hw: 0.15, hd: 0.085, r: 0.035 },
    { y: 0.178, hw: 0.138, hd: 0.073, r: 0.035 },
  ];
  const rings = defs.map((d, ri) =>
    outline(d.hw, d.hd, d.r).map(([x, z], i) => {
      const p = V(x, d.y, z);
      // crushed back-left corner
      if (i >= 6 && i <= 8) {
        if (ri === 2) { p.y -= 0.007; p.x += 0.004; p.z += 0.004; }
        if (ri === 3) { p.y -= 0.019; p.x += 0.014; p.z += 0.014; }
      }
      return p;
    })
  );
  const mid = V(0, 0.1, 0);
  const N = 12;
  const band = (A, B, reg) => {
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      quad(A[i], A[j], B[j], B[i], reg, { c: mid });
    }
  };
  band(rings[0], rings[1], R.plastic);
  band(rings[1], rings[2], R.enamel);
  band(rings[2], rings[3], R.top);
  // bottom
  for (let i = 1; i < N - 1; i++) tri(rings[0][0], rings[0][i], rings[0][i + 1], R.plastic, { dir: V(0, -1, 0) });

  // top plate with two slots
  const SX = 0.075;
  const slots = [[0.0185, 0.0535], [-0.0535, -0.0185]];
  const contour = rings[3].map((p) => new THREE.Vector2(p.x, p.z));
  const holes = slots.map(([z0, z1]) => [
    new THREE.Vector2(-SX, z0), new THREE.Vector2(SX, z0),
    new THREE.Vector2(SX, z1), new THREE.Vector2(-SX, z1),
  ]);
  const faces = THREE.ShapeUtils.triangulateShape(contour, holes);
  const all3 = [...rings[3], ...holes.flat().map((v) => V(v.x, 0.178, v.y))];
  for (const f of faces) tri(all3[f[0]], all3[f[1]], all3[f[2]], R.top, { dir: V(0, 1, 0) });

  // slot insides (open boxes, normals facing in)
  for (const [z0, z1] of slots) {
    const lo = 0.105, hi = 0.178;
    const c = V(0, (lo + hi) / 2, (z0 + z1) / 2);
    box(V(-SX, lo, z0), V(SX, hi, z1), null, R.dark, ["py"], c, true);
  }

  // ---------- feet ----------
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const cx = sx * 0.112, cz = sz * 0.056;
    box(V(cx - 0.015, 0, cz - 0.015), V(cx + 0.015, 0.015, cz + 0.015), null, R.plastic, ["py", "ny"], V(cx, 0.0075, cz));
  }

  // ---------- front: lever slot, bent lever, dial ----------
  const FZ = 0.085;
  quad(V(0.088, 0.065, FZ + 0.0007), V(0.102, 0.065, FZ + 0.0007), V(0.102, 0.145, FZ + 0.0007), V(0.088, 0.145, FZ + 0.0007), R.dark, { dir: V(0, 0, 1) });
  {
    const M = new THREE.Matrix4()
      .makeTranslation(0.095, 0.1, FZ)
      .multiply(new THREE.Matrix4().makeRotationZ(0.22));
    box(V(-0.016, -0.009, -0.004), V(0.016, 0.009, 0.03), M, R.cream, ["nz"], V(0, 0, 0.013));
  }
  {
    const D = V(-0.09, 0.1, FZ), r = 0.02, z1 = FZ + 0.016;
    const ring0 = [], ring1 = [];
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ring0.push(V(D.x + Math.cos(a) * r, D.y + Math.sin(a) * r, FZ - 0.002));
      ring1.push(V(D.x + Math.cos(a) * r, D.y + Math.sin(a) * r, z1));
    }
    const axis = V(D.x, D.y, (FZ + z1) / 2);
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      quad(ring0[i], ring0[j], ring1[j], ring1[i], R.cream, { c: axis });
    }
    const k2 = 56 / 0.02;
    const uvf = (p) => [(R.dial.x + 64 + (p.x - D.x) * k2) / S, 1 - (R.dial.y + 64 - (p.y - D.y) * k2) / S];
    const cap = V(D.x, D.y, z1);
    for (let i = 0; i < 8; i++) tri(cap, ring1[i], ring1[(i + 1) % 8], R.dial, { dir: V(0, 0, 1), uvf });
  }

  // ---------- snapped cord ----------
  {
    const P = [V(-0.045, 0.05, -0.082), V(-0.05, 0.03, -0.12), V(-0.03, 0.009, -0.16)];
    const rr = 0.0085, sides = 5;
    const dirs = [
      P[1].clone().sub(P[0]).normalize(),
      P[2].clone().sub(P[0]).normalize(),
      P[2].clone().sub(P[1]).normalize(),
    ];
    const cr = P.map((p, i) => {
      const d = dirs[i];
      const s = new THREE.Vector3().crossVectors(d, V(0, 1, 0)).normalize();
      const u = new THREE.Vector3().crossVectors(s, d).normalize();
      const ring = [];
      for (let k = 0; k < sides; k++) {
        const a = (k / sides) * Math.PI * 2;
        ring.push(p.clone().addScaledVector(s, Math.cos(a) * rr).addScaledVector(u, Math.sin(a) * rr));
      }
      return ring;
    });
    for (let s = 0; s < 2; s++) {
      const c = P[s].clone().add(P[s + 1]).multiplyScalar(0.5);
      for (let k = 0; k < sides; k++) {
        const j = (k + 1) % sides;
        quad(cr[s][k], cr[s][j], cr[s + 1][j], cr[s + 1][k], R.cord, { c });
      }
    }
    for (let k = 1; k < sides - 1; k++) tri(cr[2][0], cr[2][k], cr[2][k + 1], R.wire, { dir: dirs[2] });
  }

  // ---------- burnt slice stuck in the front slot ----------
  {
    const M = new THREE.Matrix4()
      .makeTranslation(0.006, 0.122, 0.036)
      .multiply(new THREE.Matrix4().makeRotationX(0.16))
      .multiply(new THREE.Matrix4().makeRotationZ(-0.12));
    const prof = [
      [-0.04, 0], [0.04, 0], [0.04, 0.05], [0.052, 0.07], [0.044, 0.094],
      [0, 0.1], [-0.044, 0.094], [-0.052, 0.07], [-0.04, 0.05],
    ];
    const t = 0.005;
    const F = prof.map(([x, y]) => V(x, y, t).applyMatrix4(M));
    const B = prof.map(([x, y]) => V(x, y, -t).applyMatrix4(M));
    const c = V(0, 0.05, 0).applyMatrix4(M);
    const nF = V(0, 0, 1).transformDirection(M);
    const nB = nF.clone().negate();
    const cF = V(0, 0.05, t).applyMatrix4(M), cB = V(0, 0.05, -t).applyMatrix4(M);
    const n = prof.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      tri(cF, F[i], F[j], R.toast, { dir: nF });
      tri(cB, B[i], B[j], R.toast, { dir: nB });
      if (i >= 2 || i === 0) quad(F[i], F[j], B[j], B[i], R.toast, { c });
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65, metalness: 0.15 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = mesh.receiveShadow = true;
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
