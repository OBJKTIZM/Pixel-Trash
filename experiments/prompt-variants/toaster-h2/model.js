import * as THREE from "three";

// Junk toaster, two slices. Long axis X, slots run along X, front faces +Z.
// One mesh, one material, one 512 px atlas.

const S = 512;
// Atlas regions in px: x, y, w, h (from the top left of the canvas)
const R = {
  FRONT: [0, 0, 320, 140],
  END: [330, 0, 150, 140],
  STEEL: [0, 150, 512, 120],
  TOP: [0, 280, 330, 177],
  DARK: [345, 285, 20, 20],
  CORD: [385, 285, 20, 20],
  LEVER: [425, 285, 20, 20],
  COPPER: [465, 285, 20, 20],
  DIAL: [340, 320, 140, 140],
};
const uvr = (n) => {
  const [x, y, w, h] = R[n];
  return [(x + 1) / S, 1 - (y + h - 1) / S, (x + w - 1) / S, 1 - (y + 1) / S];
};
const lerpUV = (n, fu, fv) => {
  const [u0, v0, u1, v1] = uvr(n);
  const cu = Math.min(1, Math.max(0, fu));
  const cv = Math.min(1, Math.max(0, fv));
  return [u0 + (u1 - u0) * cu, v0 + (v1 - v0) * cv];
};

function paint() {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  let sd = 20261209;
  const rnd = () => {
    sd = (sd + 0x6d2b79f5) | 0;
    let t = Math.imul(sd ^ (sd >>> 15), 1 | sd);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  g.fillStyle = "#161616";
  g.fillRect(0, 0, S, S);
  const region = (name, fn) => {
    const [x, y, w, h] = R[name];
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.translate(x, y);
    fn(w, h);
    g.restore();
  };
  const steel = (w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#bcc1c3");
    gr.addColorStop(0.55, "#a6acae");
    gr.addColorStop(1, "#8f9598");
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < (w * h) / 45; i++) {
      const x = rnd() * w, y = rnd() * h, l = 10 + rnd() * 90;
      g.fillStyle = rnd() < 0.5 ? `rgba(255,255,255,${0.04 + rnd() * 0.08})` : `rgba(0,0,0,${0.03 + rnd() * 0.07})`;
      g.fillRect(x, y, l, 1);
    }
  };
  const rust = (w, h, n, bias, scale = 1) => {
    for (let i = 0; i < n; i++) {
      const x = rnd() * w;
      const y = h * (1 - Math.pow(rnd(), bias));
      const r = (4 + rnd() * rnd() * 28) * scale;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, "rgba(120,56,22,.8)");
      gr.addColorStop(0.55, "rgba(150,80,32,.38)");
      gr.addColorStop(1, "rgba(150,80,32,0)");
      g.fillStyle = gr;
      g.fillRect(x - r, y - r, 2 * r, 2 * r);
      if (rnd() < 0.4) {
        g.fillStyle = "rgba(105,52,24,.32)";
        g.fillRect(x + (rnd() - 0.5) * r, y, 1 + rnd() * 2, 8 + rnd() * 35);
      }
    }
  };
  const grime = (w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "rgba(40,32,24,.0)");
    gr.addColorStop(0.7, "rgba(40,32,24,.12)");
    gr.addColorStop(1, "rgba(30,24,18,.35)");
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) {
      g.fillStyle = `rgba(30,25,20,${0.1 + rnd() * 0.25})`;
      g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2);
    }
  };
  const scratches = (w, h, n) => {
    g.lineWidth = 1;
    for (let i = 0; i < n; i++) {
      const x = rnd() * w, y = rnd() * h, a = (rnd() - 0.5) * 1.2, l = 8 + rnd() * 34;
      g.strokeStyle = rnd() < 0.6 ? "rgba(240,240,235,.45)" : "rgba(40,35,30,.4)";
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      g.stroke();
    }
  };
  const dent = (x, y, rx, ry) => {
    g.save();
    g.translate(x, y);
    g.scale(rx, ry);
    const gr = g.createRadialGradient(0.2, 0.2, 0, 0, 0, 1);
    gr.addColorStop(0, "rgba(0,0,0,.35)");
    gr.addColorStop(0.7, "rgba(0,0,0,.12)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr;
    g.beginPath();
    g.arc(0, 0, 1, 0, 7);
    g.fill();
    g.strokeStyle = "rgba(255,255,255,.45)";
    g.lineWidth = 0.08;
    g.beginPath();
    g.arc(0, 0, 0.9, 3.6, 5.2);
    g.stroke();
    g.restore();
  };

  // FRONT: lower front wall, x -0.12..0.12 and y 0.02..0.12 (320 x 140 px)
  region("FRONT", (w, h) => {
    steel(w, h);
    dent(215, 40, 40, 22);
    dent(120, 105, 22, 14);
    rust(w, h, 40, 2.4);
    grime(w, h);
    // label plate
    g.fillStyle = "#33373a";
    g.fillRect(104, 14, 112, 24);
    g.strokeStyle = "rgba(0,0,0,.5)";
    g.strokeRect(104.5, 14.5, 111, 23);
    g.fillStyle = "#d4d1c6";
    g.font = "bold 15px Arial, sans-serif";
    g.textAlign = "center";
    g.fillText("CRISPA DUO", 160, 32);
    // doneness scale around the dial (centre 67, 70)
    g.strokeStyle = "#2a2a2a";
    g.fillStyle = "#2a2a2a";
    g.font = "bold 11px Arial, sans-serif";
    g.lineWidth = 2;
    for (let k = 0; k < 5; k++) {
      const a = Math.PI * (1.15 + 0.175 * k);
      g.beginPath();
      g.moveTo(67 + Math.cos(a) * 36, 70 + Math.sin(a) * 36);
      g.lineTo(67 + Math.cos(a) * 43, 70 + Math.sin(a) * 43);
      g.stroke();
      g.fillText(String(k + 1), 67 + Math.cos(a) * 54, 74 + Math.sin(a) * 54);
    }
    // lever track
    g.fillStyle = "#101010";
    g.fillRect(255, 21, 10, 98);
    g.fillStyle = "rgba(255,255,255,.25)";
    g.fillRect(265, 21, 1, 98);
    // soot and burn
    const gr = g.createRadialGradient(290, 20, 0, 290, 20, 55);
    gr.addColorStop(0, "rgba(20,15,10,.55)");
    gr.addColorStop(1, "rgba(20,15,10,0)");
    g.fillStyle = gr;
    g.fillRect(230, 0, 90, 80);
    scratches(w, h, 30);
  });

  // END: black bakelite end wall
  region("END", (w, h) => {
    const gr = g.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, "#2a2522");
    gr.addColorStop(0.5, "#35302c");
    gr.addColorStop(1, "#211d1b");
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) {
      g.fillStyle = "#14110f";
      g.fillRect(40, 30 + i * 11, 70, 4);
    }
    for (let i = 0; i < 140; i++) {
      g.fillStyle = `rgba(150,140,125,${0.05 + rnd() * 0.15})`;
      g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1);
    }
    g.strokeStyle = "rgba(170,165,155,.7)";
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(w, 20);
    g.lineTo(100, 45);
    g.lineTo(82, 70);
    g.lineTo(60, 76);
    g.moveTo(100, 45);
    g.lineTo(104, 90);
    g.stroke();
    rust(w, h, 8, 3, 0.7);
    grime(w, h);
  });

  // STEEL: around the whole body, u along the perimeter, v bottom to top
  region("STEEL", (w, h) => {
    steel(w, h);
    for (let i = 0; i < 4; i++) dent(rnd() * w, 20 + rnd() * 80, 18 + rnd() * 30, 10 + rnd() * 16);
    rust(w, h, 130, 2.2);
    grime(w, h);
    scratches(w, h, 80);
  });

  // TOP: 0.28 x 0.15 m top plate, +z at the top of the picture
  region("TOP", (w, h) => {
    steel(w, h);
    g.strokeStyle = "rgba(0,0,0,.3)";
    g.lineWidth = 2;
    g.strokeRect(10, 10, w - 20, h - 20);
    g.strokeStyle = "rgba(255,255,255,.3)";
    g.strokeRect(12, 12, w - 24, h - 24);
    const sx0 = ((-0.105 + 0.14) / 0.28) * w, sx1 = ((0.105 + 0.14) / 0.28) * w;
    for (const zc of [0.03, -0.03]) {
      const cy = (1 - (zc + 0.075) / 0.15) * h;
      for (let i = 0; i < 12; i++) {
        const e = 1 + i * 1.6;
        g.fillStyle = "rgba(25,18,12,.07)";
        g.fillRect(sx0 - e, cy - 5 - e, sx1 - sx0 + 2 * e, 10 + 2 * e);
      }
      for (let i = 0; i < 70; i++) {
        g.fillStyle = `rgba(60,38,20,${0.3 + rnd() * 0.5})`;
        g.fillRect(sx0 + rnd() * (sx1 - sx0), cy - 14 + rnd() * 28, 1 + rnd() * 2, 1 + rnd() * 2);
      }
    }
    rust(w, h, 40, 1.2, 0.8);
    // heavy rust and scrape on the crushed back-right corner
    const gr = g.createRadialGradient(w - 8, h - 8, 0, w - 8, h - 8, 60);
    gr.addColorStop(0, "rgba(110,50,20,.85)");
    gr.addColorStop(1, "rgba(110,50,20,0)");
    g.fillStyle = gr;
    g.fillRect(w - 70, h - 70, 70, 70);
    dent(260, 50, 40, 22);
    grime(w, h);
    scratches(w, h, 50);
  });

  region("DARK", (w, h) => {
    g.fillStyle = "#111010";
    g.fillRect(0, 0, w, h);
  });
  region("CORD", (w, h) => {
    g.fillStyle = "#2b2a28";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#3a3835";
    g.fillRect(0, 0, w, 5);
  });
  region("LEVER", (w, h) => {
    g.fillStyle = "#1d1a18";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#524c46";
    g.fillRect(0, 0, w, 4);
  });
  region("COPPER", (w, h) => {
    g.fillStyle = "#b86d36";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#e0a265";
    g.fillRect(4, 4, 6, 6);
  });
  region("DIAL", (w, h) => {
    g.fillStyle = "#131211";
    g.fillRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2;
    const gr = g.createRadialGradient(cx, cy, 5, cx, cy, 68);
    gr.addColorStop(0, "#38332f");
    gr.addColorStop(1, "#1e1b19");
    g.fillStyle = gr;
    g.beginPath();
    g.arc(cx, cy, 68, 0, 7);
    g.fill();
    g.strokeStyle = "#55504a";
    g.lineWidth = 3;
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * 54, cy + Math.sin(a) * 54);
      g.lineTo(cx + Math.cos(a) * 66, cy + Math.sin(a) * 66);
      g.stroke();
    }
    g.fillStyle = "#d8d2c0";
    g.beginPath();
    g.moveTo(cx - 6, cy);
    g.lineTo(cx - 4, cy - 56);
    g.lineTo(cx + 4, cy - 56);
    g.lineTo(cx + 6, cy);
    g.fill();
    g.fillStyle = "rgba(0,0,0,.4)";
    g.beginPath();
    g.arc(cx + 30, cy + 34, 14, 0, 7);
    g.fill();
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function make() {
  const P = [], U = [];
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  function tri(a, b, c, ua, ub, uc, hint, inv) {
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
    const m = new THREE.Vector3().add(a).add(b).add(c).multiplyScalar(1 / 3).sub(hint);
    let d = n.dot(m);
    if (inv) d = -d;
    if (d < 0) {
      [b, c] = [c, b];
      [ub, uc] = [uc, ub];
    }
    for (const [p, u] of [[a, ua], [b, ub], [c, uc]]) {
      P.push(p.x, p.y, p.z);
      U.push(u[0], u[1]);
    }
  }
  function quad(p, uv, hint, inv) {
    tri(p[0], p[1], p[2], uv[0], uv[1], uv[2], hint, inv);
    tri(p[0], p[2], p[3], uv[0], uv[2], uv[3], hint, inv);
  }
  const rectUV = (n) => {
    const [u0, v0, u1, v1] = uvr(n);
    return [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  };

  function box(m, sx, sy, sz, region, skip = []) {
    const x = sx / 2, y = sy / 2, z = sz / 2;
    const faces = {
      "+z": [[-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]],
      "-z": [[x, -y, -z], [-x, -y, -z], [-x, y, -z], [x, y, -z]],
      "+x": [[x, -y, z], [x, -y, -z], [x, y, -z], [x, y, z]],
      "-x": [[-x, -y, -z], [-x, -y, z], [-x, y, z], [-x, y, -z]],
      "+y": [[-x, y, z], [x, y, z], [x, y, -z], [-x, y, -z]],
      "-y": [[-x, -y, -z], [x, -y, -z], [x, -y, z], [-x, -y, z]],
    };
    const hint = V(0, 0, 0).applyMatrix4(m);
    for (const k in faces) {
      if (skip.includes(k)) continue;
      quad(faces[k].map((q) => V(...q).applyMatrix4(m)), rectUV(region), hint, false);
    }
  }

  // ---- body rings ----
  const SEG = 3;
  const ring = (hx, hz, r, y) => {
    const pts = [];
    const cs = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
    for (let c = 0; c < 4; c++) {
      const [sx, sz] = cs[c];
      for (let k = 0; k <= SEG; k++) {
        const a = ((c * 90 + (90 * k) / SEG) * Math.PI) / 180;
        pts.push(V(sx * (hx - r) + r * Math.cos(a), y, sz * (hz - r) + r * Math.sin(a)));
      }
    }
    return pts;
  };
  const Y0 = 0.02, Y1 = 0.12, Y2 = 0.19;
  const A = ring(0.15, 0.085, 0.03, Y0);
  const B = ring(0.15, 0.085, 0.03, Y1);
  const C = ring(0.138, 0.073, 0.024, Y2);
  const N = A.length;

  // damage: dented mid-height on the front-left corner, crushed back-right top corner
  B[6].x += 0.008;
  B[6].z -= 0.008;
  C[13].y = 0.172;
  C[14].y = 0.163;
  C[14].x -= 0.007;
  C[14].z += 0.007;

  // perimeter distance along ring B, for the steel strip
  const sArr = [0];
  for (let i = 0; i < N; i++) sArr.push(sArr[i] + B[i].distanceTo(B[(i + 1) % N]));
  const PER = sArr[N];
  const axis = V(0, 0, 0);

  function walls(lo, hi, lower) {
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      const pts = [lo[i], lo[j], hi[j], hi[i]];
      const idx = [i, i + 1, i + 1, i];
      const flat = i % (SEG + 1) === SEG;
      const kind = flat ? Math.floor(i / (SEG + 1)) : -1;
      const uvs = pts.map((p, q) => {
        if (lower && kind === 0) return lerpUV("FRONT", (p.x + 0.12) / 0.24, (p.y - Y0) / (Y1 - Y0));
        if (flat && (kind === 1 || kind === 3)) {
          const f = (p.z + 0.085) / 0.17;
          return lerpUV("END", kind === 1 ? f : 1 - f, (p.y - Y0) / (Y2 - Y0));
        }
        return lerpUV("STEEL", sArr[idx[q]] / PER, (p.y - Y0) / (Y2 - Y0));
      });
      quad(pts, uvs, V(0, (lo[i].y + hi[i].y) / 2, 0), false);
    }
  }
  walls(A, B, true);
  walls(B, C, false);

  // top plate with two slots
  const slotX = 0.105, slotW = 0.009;
  const slots = [0.03, -0.03].map((zc) => [
    V(-slotX, Y2, zc - slotW), V(slotX, Y2, zc - slotW), V(slotX, Y2, zc + slotW), V(-slotX, Y2, zc + slotW),
  ]);
  const all = [...C, ...slots[0], ...slots[1]];
  const contour = C.map((p) => new THREE.Vector2(p.x, p.z));
  const holes = slots.map((s) => s.map((p) => new THREE.Vector2(p.x, p.z)));
  for (const f of THREE.ShapeUtils.triangulateShape(contour, holes)) {
    const p = f.map((i) => all[i]);
    const uv = p.map((q) => lerpUV("TOP", (q.x + 0.14) / 0.28, (q.z + 0.075) / 0.15));
    tri(p[0], p[1], p[2], uv[0], uv[1], uv[2], V((p[0].x + p[1].x + p[2].x) / 3, -1, (p[0].z + p[1].z + p[2].z) / 3), false);
  }
  const dk = rectUV("DARK");
  for (const [si, s] of slots.entries()) {
    const zc = si === 0 ? 0.03 : -0.03;
    for (let k = 0; k < 4; k++) {
      const a = s[k], b = s[(k + 1) % 4];
      const lo1 = V(a.x, 0.15, a.z), lo2 = V(b.x, 0.15, b.z);
      quad([a, b, lo2, lo1], dk, V(0, (Y2 + 0.15) / 2, zc), true);
    }
    quad(s.map((p) => V(p.x, 0.15, p.z)), dk, V(0, 0.1, zc), false);
  }

  // bottom plate
  {
    const cont = A.map((p) => new THREE.Vector2(p.x, p.z));
    for (const f of THREE.ShapeUtils.triangulateShape(cont, [])) {
      tri(A[f[0]], A[f[1]], A[f[2]], dk[0], dk[1], dk[2], V(0, 0.1, 0), false);
    }
  }

  // feet (front-left one is missing)
  for (const [fx, fz] of [[0.115, 0.055], [0.115, -0.055], [-0.115, -0.055]]) {
    box(new THREE.Matrix4().makeTranslation(fx, 0.01, fz), 0.03, 0.02, 0.03, "DARK", ["+y", "-y"]);
  }

  // lever on the front wall, bent down and sideways
  {
    const m = new THREE.Matrix4()
      .makeTranslation(0.075, 0.07, 0.085)
      .multiply(new THREE.Matrix4().makeRotationX(0.3))
      .multiply(new THREE.Matrix4().makeRotationY(0.18));
    box(m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.014)), 0.012, 0.01, 0.028, "LEVER", ["-z"]);
    box(m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.034)), 0.03, 0.016, 0.012, "LEVER");
  }

  // doneness dial, leaning a little
  {
    const m = new THREE.Matrix4()
      .makeTranslation(-0.07, 0.07, 0.085)
      .multiply(new THREE.Matrix4().makeRotationX(0.12))
      .multiply(new THREE.Matrix4().makeRotationY(0.08));
    const r = 0.022, d = 0.018, n = 8;
    const rim = [];
    for (let k = 0; k < n; k++) {
      const a = ((k + 0.5) / n) * Math.PI * 2;
      rim.push([r * Math.cos(a), r * Math.sin(a)]);
    }
    const hintAxis = (z) => V(0, 0, z).applyMatrix4(m);
    for (let k = 0; k < n; k++) {
      const p = rim[k], q = rim[(k + 1) % n];
      quad(
        [V(p[0], p[1], 0), V(q[0], q[1], 0), V(q[0], q[1], d), V(p[0], p[1], d)].map((v) => v.applyMatrix4(m)),
        dk, hintAxis(d / 2), false
      );
      const uv = (x, y) => lerpUV("DIAL", 0.5 + x / (2 * r) * 0.97, 0.5 + y / (2 * r) * 0.97);
      tri(V(0, 0, d).applyMatrix4(m), V(p[0], p[1], d).applyMatrix4(m), V(q[0], q[1], d).applyMatrix4(m),
        uv(0, 0), uv(p[0], p[1]), uv(q[0], q[1]), hintAxis(0), false);
    }
  }

  // power cord stub, cut off and frayed
  {
    const cp = [V(-0.05, 0.055, -0.075), V(-0.05, 0.05, -0.15), V(-0.02, 0.008, -0.215)];
    const rings = cp.map((p, i) => {
      const d = (i === 0 ? cp[1].clone().sub(cp[0]) : i === 2 ? cp[2].clone().sub(cp[1]) : cp[2].clone().sub(cp[0])).normalize();
      const u = V(0, 1, 0).cross(d).normalize();
      const v = d.clone().cross(u).normalize();
      return {
        c: p,
        pts: Array.from({ length: 6 }, (_, k) => {
          const a = (k * Math.PI) / 3;
          return p.clone().addScaledVector(u, Math.cos(a) * 0.0065).addScaledVector(v, Math.sin(a) * 0.0065);
        }),
      };
    });
    const cu = rectUV("CORD");
    for (let s = 0; s < 2; s++) {
      for (let k = 0; k < 6; k++) {
        const k2 = (k + 1) % 6;
        quad(
          [rings[s].pts[k], rings[s].pts[k2], rings[s + 1].pts[k2], rings[s + 1].pts[k]],
          cu, rings[s].c.clone().add(rings[s + 1].c).multiplyScalar(0.5), false
        );
      }
    }
    const cc = rectUV("COPPER");
    const e = rings[2].pts;
    for (let k = 1; k < 5; k++) tri(e[0], e[k], e[k + 1], cc[0], cc[1], cc[2], rings[1].c, false);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ map: paint(), roughness: 0.55, metalness: 0.3 });
  const group = new THREE.Group();
  group.name = "toaster";
  group.add(new THREE.Mesh(geo, mat));
  return group;
}
