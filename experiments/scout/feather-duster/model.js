import * as THREE from "three";

// Feather duster, lying where it was dropped. Lies along X (head towards +X),
// the bald side turned up and towards the front.

const S = 512;                       // atlas size
const F_W = 170;                     // two feather blades, side by side
const H_X = 340, H_W = 96;           // turned handle
const Q_X = 440, Q_W = 32;           // bare quill
const C_X = 476, C_W = 36;           // hanging cord

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const rr = (a, b) => a + (b - a) * rnd();

function canvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return [c, c.getContext("2d", { willReadFrequently: true })];
}

// soft round dab
function dab(g, x, y, r, rgb, a) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(${rgb},${a})`);
  gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}

function unevenness(g, x, w, n, r) {
  g.save(); g.beginPath(); g.rect(x, 0, w, S); g.clip();
  for (let i = 0; i < n; i++) {
    const light = rnd() < 0.5;
    dab(g, x + rnd() * w, rnd() * S, rr(r * 0.5, r), light ? "255,240,215" : "20,14,8", rr(0.04, 0.1));
  }
  g.restore();
}

// ---- one feather blade: colour on g, cutout on m ----
function feather(g, m, x0, variant) {
  const cx = x0 + F_W / 2;
  g.save(); g.beginPath(); g.rect(x0, 0, F_W, S); g.clip();
  m.save(); m.beginPath(); m.rect(x0, 0, F_W, S); m.clip();

  const grad = g.createLinearGradient(0, S, 0, 0);
  grad.addColorStop(0, variant ? "#4f4033" : "#493b2f");
  grad.addColorStop(0.45, variant ? "#6b5a4a" : "#645343");
  grad.addColorStop(1, variant ? "#74685a" : "#706354");
  g.fillStyle = grad; g.fillRect(x0, 0, F_W, S);
  unevenness(g, x0, F_W, 45, 45);

  // barbs, very quiet
  for (let y = S + 40; y > 0; y -= 3.2) {
    for (const s of [-1, 1]) {
      g.strokeStyle = rnd() < 0.5 ? `rgba(210,190,162,${rr(0.05, 0.12)})` : `rgba(45,34,24,${rr(0.06, 0.13)})`;
      g.lineWidth = rr(1, 2.2);
      const yy = y + rr(-2, 2);
      g.beginPath(); g.moveTo(cx, yy);
      g.quadraticCurveTo(cx + s * 40, yy - 36, cx + s * 92, yy - 108);
      g.stroke();
    }
  }
  // one broad soft bar, as on a turkey feather
  for (let i = 0; i < 260; i++) {
    const x = x0 + rnd() * F_W;
    const y = S * (variant ? 0.34 : 0.38) + Math.abs(x - cx) * -0.35 + 14 + rr(-22, 22);
    dab(g, x, y, rr(5, 13), "52,38,26", 0.09);
  }

  // dust matted on the tips
  const edge = variant ? 0.29 : 0.25;
  for (let i = 0; i < 1500; i++) {
    const x = x0 + rnd() * F_W;
    const depth = Math.pow(rnd(), 1.5);
    const wob = Math.sin(x * 0.085 + variant * 2) * 22 + Math.sin(x * 0.23) * 9;
    const y = depth * (S * edge + wob);
    dab(g, x, y, rr(3, 9), rnd() < 0.7 ? "160,156,147" : "118,114,106", rr(0.12, 0.3) * (1.15 - depth * 0.7));
  }
  for (let i = 0; i < 26; i++) {       // clumps
    const x = cx + rr(-60, 60), y = rr(8, S * 0.17);
    for (let k = 0; k < 9; k++) dab(g, x + rr(-9, 9), y + rr(-6, 6), rr(3, 6), "172,169,160", 0.38);
    dab(g, x + 4, y + 7, 7, "48,42,35", 0.3);
  }
  // cobweb: slack threads across the matted part
  for (let i = 0; i < 16; i++) {
    const x = cx + rr(-70, 45), y = rr(12, S * 0.22);
    const x1 = x + rr(20, 65), y1 = y + rr(-30, 30);
    g.strokeStyle = `rgba(208,206,198,${rr(0.3, 0.6)})`;
    g.lineWidth = rr(0.8, 1.5);
    g.beginPath(); g.moveTo(x, y);
    g.quadraticCurveTo((x + x1) / 2, Math.max(y, y1) + rr(5, 20), x1, y1);
    g.stroke();
  }

  // shaft
  for (const [dx, col, w] of [[2.5, "rgba(35,26,18,0.4)", 1], [0, "rgba(150,132,106,0.9)", 0.8]]) {
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(cx - 5 * w + dx, S);
    g.lineTo(cx + dx - 0.6, S * 0.09);
    g.lineTo(cx + dx + 0.6, S * 0.09);
    g.lineTo(cx + 5 * w + dx, S);
    g.fill();
  }

  // cutout: broad vane, rounded ragged tip, a few splits
  const half = (t) => {
    const pts = variant
      ? [[0, 0.05], [0.1, 0.07], [0.22, 0.44], [0.45, 0.78], [0.68, 0.98], [0.81, 0.9], [0.9, 0.66], [0.96, 0.36], [1, 0.03]]
      : [[0, 0.05], [0.09, 0.08], [0.2, 0.38], [0.42, 0.72], [0.64, 0.94], [0.8, 0.93], [0.89, 0.71], [0.96, 0.39], [1, 0.03]];
    for (let i = 1; i < pts.length; i++) {
      if (t <= pts[i][0]) {
        const [a, va] = pts[i - 1], [b, vb] = pts[i];
        return (va + (vb - va) * ((t - a) / (b - a))) * (F_W / 2 - 3);
      }
    }
    return 0;
  };
  m.fillStyle = "#000"; m.fillRect(x0, 0, F_W, S);
  m.fillStyle = "#fff";
  m.beginPath();
  const side = (s, up) => {
    let wob = 0;
    for (let i = 0; i <= 90; i++) {
      const t = up ? i / 90 : 1 - i / 90;
      wob = wob * 0.55 + rr(-3.6, 3.6);
      const x = cx + s * Math.max(3.5, half(t) + (t > 0.12 ? wob : 0));
      const y = S - 2 - t * (S - 6) + (t > 0.9 ? rr(-3, 3) : 0);
      m.lineTo(x, y);
    }
  };
  side(-1, true); side(1, false);
  m.closePath(); m.fill();
  // splits between barbs, running with the grain
  m.fillStyle = "#000";
  const cuts = variant ? [[-1, 0.37], [1, 0.62], [-1, 0.68], [-1, 0.88], [1, 0.84]] : [[1, 0.33], [-1, 0.57], [1, 0.63], [1, 0.77], [-1, 0.86]];
  for (const [s, t] of cuts) {
    const y = S - 2 - t * (S - 6), w = half(t);
    m.beginPath();
    const gape = rr(6, 15);
    m.moveTo(cx + s * (w + 14), y - gape);
    m.lineTo(cx + s * w * rr(0.22, 0.4), y + rr(28, 42));
    m.lineTo(cx + s * (w + 14), y + 4);
    m.fill();
  }
  g.restore(); m.restore();
}

// ---- handle: py = 0 at the hanging end, 2 px of canvas per ~1 mm ----
const H_LEN = 0.262;
const hy = (x) => (x / H_LEN) * S;

function handlePaint(g) {
  g.save(); g.beginPath(); g.rect(H_X, 0, H_W, S); g.clip();
  g.fillStyle = "#191615"; g.fillRect(H_X, 0, H_W, S);
  unevenness(g, H_X, H_W, 40, 30);
  // turned grooves
  for (const x of [0.022, 0.037, 0.049, 0.188]) {
    g.fillStyle = "rgba(0,0,0,0.7)"; g.fillRect(H_X, hy(x), H_W, 3);
    g.fillStyle = "rgba(190,176,160,0.3)"; g.fillRect(H_X, hy(x) + 3, H_W, 2);
  }
  // chips: knob and grip only, bare dull wood
  const chip = (x, y, r) => {
    for (let k = 0; k < 40; k++) {
      const a = rnd() * 7, d = Math.sqrt(rnd()) * r;
      dab(g, x + Math.cos(a) * d * 0.8, y + Math.sin(a) * d * 1.5, rr(2, r * 0.45 + 2), "98,80,62", 0.7);
    }
    for (let k = 0; k < 8; k++) dab(g, x + rr(-r, r) * 0.4, y + rr(-r, r), rr(2, 4), "128,110,88", 0.45);
  };
  for (const u of [0.1, 0.42, 0.75]) chip(H_X + H_W * u, hy(0.013) + rr(-5, 5), rr(7, 10));
  chip(H_X + H_W * 0.22, hy(0.103), 14);
  chip(H_X + H_W * 0.34, hy(0.128), 8);
  chip(H_X + H_W * 0.6, hy(0.092), 9);
  chip(H_X + H_W * 0.86, hy(0.162), 7);
  // twine binding holding the feathers
  const y0 = hy(0.208);
  g.fillStyle = "#544838"; g.fillRect(H_X, y0, H_W, S - y0);
  for (let y = y0 + 2; y < S; y += 7) {
    g.fillStyle = "rgba(30,22,14,0.65)"; g.fillRect(H_X, y, H_W, 2.5);
    g.fillStyle = "rgba(176,160,132,0.3)"; g.fillRect(H_X, y + 3, H_W, 2);
  }
  for (let i = 0; i < 60; i++) dab(g, H_X + rnd() * H_W, rr(y0, S), rr(4, 11), "40,30,20", 0.16);
  g.restore();
}

function texture() {
  const [c, g] = canvas(S, S);
  const [mc, m] = canvas(S, S);
  m.fillStyle = "#fff"; m.fillRect(0, 0, S, S);
  feather(g, m, 0, 0);
  feather(g, m, F_W, 1);
  handlePaint(g);

  g.fillStyle = "#8d7c62"; g.fillRect(Q_X - 2, 0, Q_W + 4, S);
  const q = g.createLinearGradient(0, 0, 0, S);
  q.addColorStop(0, "rgba(90,72,50,0)"); q.addColorStop(0.72, "rgba(90,72,50,0)"); q.addColorStop(1, "rgba(170,166,158,0.85)");
  g.fillStyle = q; g.fillRect(Q_X - 2, 0, Q_W + 4, S);
  unevenness(g, Q_X, Q_W, 40, 14);

  g.fillStyle = "#453428"; g.fillRect(C_X - 2, 0, C_W + 2, S);
  unevenness(g, C_X, C_W, 50, 14);
  for (let y = 0; y < S; y += 9) { g.fillStyle = "rgba(15,10,6,0.45)"; g.fillRect(C_X, y, C_W, 3); }

  // fine grain everywhere
  const img = g.getImageData(0, 0, S, S), mask = m.getImageData(0, 0, S, S).data, d = img.data;
  for (let y = 0; y < S; y += 2) {
    for (let x = 0; x < S; x += 2) {
      const k = 1 + rr(-0.065, 0.065);
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const i = ((y + dy) * S + x + dx) * 4;
        const j = k + rr(-0.025, 0.025);
        d[i] *= j; d[i + 1] *= j; d[i + 2] *= j;
        d[i + 3] = mask[i];
      }
    }
  }
  // kept as raw pixels so the cut-away areas keep their colour (no dark fringe)
  const tex = new THREE.DataTexture(new Uint8Array(d.buffer.slice(0)), S, S, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

// ---- geometry ----
function mesh(name, mat, pos, uv, idx, nor) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  if (nor) geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  else geo.computeVertexNormals();
  const msh = new THREE.Mesh(geo, mat);
  msh.name = name;
  return msh;
}

export default function make() {
  seed = 7;
  const map = texture();
  const solid = new THREE.MeshStandardMaterial({ map, roughness: 0.55, metalness: 0 });
  solid.name = "handle lacquer";
  const soft = new THREE.MeshStandardMaterial({ map, roughness: 0.92, metalness: 0, alphaTest: 0.5, side: THREE.DoubleSide });
  soft.name = "feathers";

  const group = new THREE.Group();
  group.name = "feather duster";

  // the handle rests on its end bead, the head on its feathers
  const tilt = 0.19;
  const A = new THREE.Vector3(Math.cos(tilt), Math.sin(tilt), 0);
  const U = new THREE.Vector3(-Math.sin(tilt), Math.cos(tilt), 0);
  const Z = new THREE.Vector3(0, 0, 1);
  const O = new THREE.Vector3(0, 0.011, 0);
  const onAxis = (x) => O.clone().addScaledVector(A, x);

  // handle: turned profile, 6 sides, hard edges at the turns
  {
    const prof = [[0, 0.0095], [0.013, 0.0158], [0.032, 0.0085], [0.11, 0.0155], [0.196, 0.0098], [0.212, 0.019], [0.243, 0.0175], [0.262, 0]];
    const N = 6, pos = [], uv = [], nor = [], idx = [];
    const ring = (x, r, nx, nr) => {
      const start = pos.length / 3;
      for (let k = 0; k <= N; k++) {
        const a = (k / N) * Math.PI * 2 + Math.PI / 6;
        const rad = U.clone().multiplyScalar(-Math.cos(a)).addScaledVector(Z, Math.sin(a));
        const p = onAxis(x).addScaledVector(rad, r);
        const nv = rad.clone().multiplyScalar(nr).addScaledVector(A, nx).normalize();
        pos.push(p.x, p.y, p.z); nor.push(nv.x, nv.y, nv.z);
        uv.push((H_X + 1 + (k / N) * (H_W - 2)) / S, (1 + hy(x) * 0.996) / S);
      }
      return start;
    };
    for (let i = 0; i < prof.length - 1; i++) {
      const [x0, r0] = prof[i], [x1, r1] = prof[i + 1];
      const len = Math.hypot(x1 - x0, r1 - r0), nx = (r0 - r1) / len, nr = (x1 - x0) / len;
      const a = ring(x0, r0, nx, nr), b = ring(x1, r1, nx, nr);
      for (let k = 0; k < N; k++) {
        if (r1 > 0) idx.push(a + k, b + k + 1, b + k, a + k, a + k + 1, b + k + 1);
        else idx.push(a + k, a + k + 1, b + k);
      }
    }
    // end face
    const c = ring(0, prof[0][1], -1, 0);
    for (let k = 1; k < N - 1; k++) idx.push(c, c + k + 1, c + k);
    // winding: make every triangle agree with its normals
    const v = (i) => new THREE.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
    for (let t = 0; t < idx.length; t += 3) {
      const [i, j, k] = [idx[t], idx[t + 1], idx[t + 2]];
      const face = v(j).sub(v(i)).cross(v(k).sub(v(i)));
      if (face.dot(new THREE.Vector3(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2])) < 0) { idx[t + 1] = k; idx[t + 2] = j; }
    }
    group.add(mesh("handle", solid, pos, uv, idx, nor));
  }

  // path of a feather (or its quill) around the axis: flares, then droops
  const path = (q, t, floor) => {
    const th = THREE.MathUtils.degToRad(q.th);
    const rad = U.clone().multiplyScalar(Math.cos(th)).addScaledVector(Z, Math.sin(th));
    const flare = 1.75 * t - 0.85 * t * t;
    const p = onAxis(q.x + q.len * t).addScaledVector(rad, q.r0 + q.R * flare);
    p.y -= q.droop * t * t;
    p.y = Math.max(p.y, floor);
    const tan = U.clone().multiplyScalar(-Math.sin(th)).addScaledVector(Z, Math.cos(th));
    return { p, rad, tan };
  };

  // feathers: folded along the shaft, three bends
  {
    const pos = [], uv = [], idx = [];
    const add = (p, u, v) => { pos.push(p.x, p.y, p.z); uv.push(u / S, v / S); return pos.length / 3 - 1; };
    const list = [
      // outer ring, short and wide; th 0 = up, 90 = front
      { th: -22, len: 0.190, R: 0.090, droop: 0.050, w: 0.084, x: 0.214, v: 0 },
      { th: 138, len: 0.160, R: 0.074, droop: 0.026, w: 0.080, x: 0.216, v: 1 },
      { th: 180, len: 0.186, R: 0.052, droop: 0.016, w: 0.086, x: 0.212, v: 0 },
      { th: 222, len: 0.176, R: 0.068, droop: 0.026, w: 0.082, x: 0.218, v: 1 },
      { th: 262, len: 0.176, R: 0.086, droop: 0.042, w: 0.084, x: 0.213, v: 0 },
      { th: 300, len: 0.154, R: 0.092, droop: 0.040, w: 0.082, x: 0.217, v: 1 },
      // inner ring, long, makes the drooping point
      { th: 152, len: 0.214, R: 0.034, droop: 0.030, w: 0.072, x: 0.228, v: 0 },
      { th: 208, len: 0.206, R: 0.032, droop: 0.024, w: 0.070, x: 0.230, v: 1 },
      { th: 272, len: 0.208, R: 0.046, droop: 0.050, w: 0.076, x: 0.226, v: 0 },
      { th: 334, len: 0.230, R: 0.056, droop: 0.078, w: 0.078, x: 0.228, v: 1 },
    ];
    list.forEach((q, n) => {
      q.r0 = q.x < 0.222 ? 0.0165 : 0.008;
      const floor = 0.0004 + (n % 4) * 0.0007;
      const x0 = q.v * F_W;
      const roll = 0.16;
      const root = path(q, 0, floor);
      const b = add(root.p, x0 + F_W / 2, S - 1);
      const rows = [[0.32, 0.72], [0.7, 1], [1, 0.9]].map(([t, wk]) => {
        const s = path(q, t, floor);
        const across = s.tan.clone().multiplyScalar(Math.cos(roll)).addScaledVector(s.rad, Math.sin(roll));
        const fold = q.w * 0.16 * wk;
        const row = [-1, 0, 1].map((k) => {
          const p = s.p.clone().addScaledVector(across, (k * q.w * wk) / 2).addScaledVector(s.rad, -Math.abs(k) * fold);
          p.y = Math.max(p.y, floor);
          // the geometry narrows with the blade, so the picture does too
          return add(p, x0 + F_W / 2 + k * wk * (F_W / 2 - 1), S - 1 - t * (S - 2));
        });
        return row;
      });
      idx.push(b, rows[0][1], rows[0][0], b, rows[0][2], rows[0][1]);
      for (let i = 0; i < 2; i++) {
        const a = rows[i], c = rows[i + 1];
        for (let k = 0; k < 2; k++) idx.push(a[k], a[k + 1], c[k + 1], a[k], c[k + 1], c[k]);
      }
    });
    group.add(mesh("feathers", soft, pos, uv, idx));
  }

  // bare quills where the feathers have dropped out
  {
    const pos = [], uv = [], idx = [];
    const quills = [
      { th: 20, len: 0.150, R: 0.080, droop: 0.030, x: 0.216 },
      { th: 62, len: 0.180, R: 0.082, droop: 0.040, x: 0.213 },
      { th: 104, len: 0.118, R: 0.060, droop: 0.016, x: 0.218 },
      { th: 40, len: 0.196, R: 0.038, droop: 0.026, x: 0.230 },
      { th: 92, len: 0.170, R: 0.040, droop: 0.040, x: 0.227 },
    ];
    for (const q of quills) {
      q.r0 = q.x < 0.222 ? 0.0165 : 0.008;
      const pts = [0, 0.52, 1].map((t) => path(q, t, 0.003).p);
      // a bare quill is stiffer than a feather: a gentler bend
      pts[1].lerp(pts[0].clone().lerp(pts[2], 0.52), 0.35);
      const radii = [0.0036, 0.0025];
      const start = pos.length / 3;
      for (let i = 0; i < 2; i++) {
        const d = pts[i + 1].clone().sub(pts[0]).normalize();
        const e1 = new THREE.Vector3().crossVectors(d, Z).normalize();
        const e2 = new THREE.Vector3().crossVectors(d, e1);
        for (let k = 0; k <= 3; k++) {
          const a = (k / 3) * Math.PI * 2;
          const p = pts[i].clone().addScaledVector(e1, Math.cos(a) * radii[i]).addScaledVector(e2, Math.sin(a) * radii[i]);
          pos.push(p.x, p.y, p.z);
          uv.push((Q_X + 2 + (k / 3) * (Q_W - 4)) / S, (S - 2 - i * 0.55 * (S - 4)) / S);
        }
      }
      const tip = pos.length / 3;
      pos.push(pts[2].x, pts[2].y, pts[2].z);
      uv.push((Q_X + Q_W / 2) / S, 2 / S);
      for (let k = 0; k < 3; k++) {
        const a = start + k, c = start + 4 + k;
        idx.push(a, a + 1, c + 1, a, c + 1, c, c, c + 1, tip);
      }
    }
    group.add(mesh("quills", solid, pos, uv, idx));
  }

  // hanging loop, slumped flat on the ground behind the end
  {
    const end = onAxis(0.001);
    const pts = [
      new THREE.Vector3(end.x, end.y, -0.004),
      new THREE.Vector3(-0.016, 0.0030, -0.015),
      new THREE.Vector3(-0.038, 0.0030, -0.011),
      new THREE.Vector3(-0.043, 0.0030, 0.010),
      new THREE.Vector3(-0.020, 0.0030, 0.017),
      new THREE.Vector3(end.x, end.y, 0.004),
    ];
    const r = 0.003, pos = [], uv = [], idx = [];
    pts.forEach((p, i) => {
      const d = pts[Math.min(i + 1, 5)].clone().sub(pts[Math.max(i - 1, 0)]).normalize();
      const side = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 1, 0)).normalize();
      const up = new THREE.Vector3().crossVectors(side, d);
      for (let k = 0; k <= 3; k++) {
        const a = (k / 3) * Math.PI * 2 - Math.PI / 2;   // one corner underneath
        const q = p.clone().addScaledVector(side, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r);
        pos.push(q.x, q.y, q.z);
        uv.push((C_X + 2 + (k / 3) * (C_W - 4)) / S, (2 + i * 100) / S);
      }
    });
    for (let i = 0; i < 5; i++) {
      for (let k = 0; k < 3; k++) {
        const a = i * 4 + k, c = a + 4;
        idx.push(a, a + 1, c + 1, a, c + 1, c);
      }
    }
    group.add(mesh("loop", solid, pos, uv, idx));
  }

  // sit on the ground, origin under the middle
  const box = new THREE.Box3().setFromObject(group);
  const c = box.getCenter(new THREE.Vector3());
  for (const m of group.children) m.geometry.translate(-c.x, -box.min.y, -c.z);
  return group;
}
