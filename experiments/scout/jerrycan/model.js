import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Jerrycan, 20 L steel, after the end of the world. Metres. Y up, front +Z.
// Body 0.34 x 0.165 x 0.40, handle block and spout to 0.50.

const W = 0.34, D = 0.165, H = 0.40;

function chamfRect(hx, hy, c) {
  const s = new THREE.Shape();
  s.moveTo(-hx + c, -hy); s.lineTo(hx - c, -hy); s.lineTo(hx, -hy + c); s.lineTo(hx, hy - c);
  s.lineTo(hx - c, hy); s.lineTo(-hx + c, hy); s.lineTo(-hx, hy - c); s.lineTo(-hx, -hy + c);
  s.closePath();
  return s;
}
function rectPath(x0, y0, x1, y1, c) {
  const p = new THREE.Path();
  p.moveTo(x0 + c, y0); p.lineTo(x1 - c, y0); p.lineTo(x1, y0 + c); p.lineTo(x1, y1 - c);
  p.lineTo(x1 - c, y1); p.lineTo(x0 + c, y1); p.lineTo(x0, y1 - c); p.lineTo(x0, y0 + c);
  p.closePath();
  return p;
}

function makeTexture() {
  const S = 1024;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const Py = (y) => (1 - (y / 0.6 + 0.1)) * S;

  g.fillStyle = "#5a623e"; g.fillRect(0, 0, S, S);
  // faded paint, big soft patches
  for (let i = 0; i < 70; i++) {
    const x = rnd() * S, y = rnd() * S, r = 30 + rnd() * 120;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    const light = rnd() < 0.5;
    gr.addColorStop(0, light ? "rgba(120,130,80,0.22)" : "rgba(40,45,25,0.22)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // grain
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = rnd() < 0.5 ? "rgba(255,255,220,0.05)" : "rgba(0,0,0,0.07)";
    g.fillRect(rnd() * S, rnd() * S, 1 + rnd() * 3, 1 + rnd() * 3);
  }
  // stencil
  g.save();
  g.font = "bold 58px Impact, 'Arial Narrow', Arial, sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillStyle = "rgba(225,225,200,0.78)";
  g.fillText("FUEL  20 L", S / 2, Py(0.058));
  g.restore();
  // paint worn off the stencil
  for (let i = 0; i < 700; i++) {
    g.fillStyle = rnd() < 0.7 ? "rgba(89,102,58,0.9)" : "rgba(70,60,40,0.8)";
    g.fillRect(S / 2 - 150 + rnd() * 300, Py(0.058) - 28 + rnd() * 56, 1 + rnd() * 4, 1 + rnd() * 3);
  }
  // rust: bottom band, top band, around seam
  const band = (y0, y1, a) => {
    const gr = g.createLinearGradient(0, Py(y0), 0, Py(y1));
    gr.addColorStop(0, `rgba(120,60,25,${a})`); gr.addColorStop(1, "rgba(120,60,25,0)");
    g.fillStyle = gr; g.fillRect(0, Math.min(Py(y0), Py(y1)), S, Math.abs(Py(y1) - Py(y0)));
  };
  band(0, 0.09, 0.95); band(0.40, 0.33, 0.45); band(0.20, 0.17, 0.35); band(0.20, 0.23, 0.35);
  // vertical drip streaks
  for (let i = 0; i < 90; i++) {
    const x = rnd() * S, y0 = rnd() * S, len = 40 + rnd() * 160;
    g.strokeStyle = rnd() < 0.6 ? "rgba(110,60,30,0.25)" : "rgba(30,28,20,0.18)";
    g.lineWidth = 1 + rnd() * 3;
    g.beginPath(); g.moveTo(x, y0); g.lineTo(x + (rnd() - 0.5) * 6, y0 + len); g.stroke();
  }
  // chips: bare metal then rust, crowded near the edges
  const edges = [222, 802, 781, 38];
  for (let i = 0; i < 260; i++) {
    let x, y;
    if (rnd() < 0.55) { x = edges[(rnd() * 4) | 0] + (rnd() - 0.5) * 36; y = rnd() * S; }
    else { x = rnd() * S; y = rnd() * S; }
    const r = 1.5 + rnd() * rnd() * 8;
    g.fillStyle = rnd() < 0.6 ? "#7a4524" : "#85827a";
    g.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = k / 6 * Math.PI * 2, rr = r * (0.5 + rnd());
      g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.8);
    }
    g.fill();
    g.fillStyle = "rgba(60,30,12,0.5)";
    g.fillRect(x - r * 0.4, y + r * 0.4, r * 0.8, r * 1.4);
  }
  // soot / dirt at the bottom
  band(0, 0.03, 0.7);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

export default function make() {
  const parts = [];
  const add = (geo, tint = [1, 1, 1]) => {
    let g = geo.index ? geo.toNonIndexed() : geo;
    const out = new THREE.BufferGeometry();
    out.setAttribute("position", g.getAttribute("position"));
    out.setAttribute("normal", g.getAttribute("normal"));
    const n = g.getAttribute("position").count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { col[i * 3] = tint[0]; col[i * 3 + 1] = tint[1]; col[i * 3 + 2] = tint[2]; }
    out.setAttribute("color", new THREE.BufferAttribute(col, 3));
    parts.push(out);
  };
  const box = (w, h, d, x, y, z, rz = 0, ry = 0, tint) => {
    const g = new THREE.BoxGeometry(w, h, d);
    if (rz) g.rotateZ(rz);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    add(g, tint);
  };

  // body: chamfered-corner box
  {
    const b = 0.008;
    const g = new THREE.ExtrudeGeometry(chamfRect(W / 2 - b, D / 2 - b, 0.022), {
      depth: H - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: 1,
    });
    g.translate(0, 0, b);
    g.rotateX(-Math.PI / 2);
    add(g);
  }
  // seam band round the middle
  {
    const g = new THREE.ExtrudeGeometry(chamfRect(W / 2 + 0.003, D / 2 + 0.003, 0.024), { depth: 0.014, bevelEnabled: false, curveSegments: 1 });
    g.rotateX(-Math.PI / 2); g.translate(0, 0.193, 0);
    add(g, [0.85, 0.85, 0.8]);
  }
  // handle block: flat plate with two grip windows
  {
    const s = 0.005;
    const o = new THREE.Shape();
    o.moveTo(-0.16 + s, 0.38); o.lineTo(0.16 - s, 0.38); o.lineTo(0.16 - s, 0.447);
    o.lineTo(0.082, 0.492 - s); o.lineTo(-0.135, 0.492 - s); o.lineTo(-0.16 + s, 0.467); o.closePath();
    o.holes.push(rectPath(-0.142 - s, 0.417 - s, -0.046 + s, 0.468 + s, 0.014));
    o.holes.push(rectPath(-0.016 - s, 0.417 - s, 0.066 + s, 0.468 + s, 0.014));
    const g = new THREE.ExtrudeGeometry(o, { depth: 0.04, bevelEnabled: true, bevelThickness: s, bevelSize: s, bevelSegments: 1, curveSegments: 1 });
    g.translate(0, 0, -0.02);
    add(g);
  }
  // top shoulder: low pad round the handle's foot
  {
    const g = new THREE.ExtrudeGeometry(chamfRect(0.157, 0.052, 0.02), { depth: 0.012, bevelEnabled: false, curveSegments: 1 });
    g.rotateX(-Math.PI / 2); g.translate(0, 0.397, 0);
    add(g);
  }
  // spout: neck, cap, lever, tether ring
  const sx = 0.118;
  const dark = [0.55, 0.52, 0.46];
  {
    const neck = new THREE.CylinderGeometry(0.027, 0.03, 0.08, 10); neck.translate(sx, 0.43, 0); add(neck, dark);
    const cap = new THREE.CylinderGeometry(0.034, 0.034, 0.028, 12); cap.translate(sx, 0.478, 0); add(cap, [0.45, 0.43, 0.38]);
    const lip = new THREE.CylinderGeometry(0.038, 0.038, 0.006, 12); lip.translate(sx, 0.466, 0); add(lip, [0.4, 0.38, 0.34]);
    // cam lever, slightly cocked
    box(0.082, 0.011, 0.02, sx, 0.4975, 0, 0.0, 0.5, [0.38, 0.36, 0.32]);
    box(0.012, 0.014, 0.026, sx - 0.036, 0.494, 0.0, 0.0, 0.5, [0.38, 0.36, 0.32]);
    const tor = new THREE.TorusGeometry(0.013, 0.0028, 4, 8); tor.rotateY(Math.PI / 2); tor.translate(sx + 0.038, 0.474, 0.0); add(tor, [0.4, 0.38, 0.34]);
  }
  // pressed X and frame on both faces
  for (const sgn of [1, -1]) {
    const z = sgn * (D / 2 + 0.0015);
    const len = 0.345, a = Math.atan2(0.24, 0.24);
    box(len, 0.017, 0.007, 0, 0.235, z, a);
    box(len, 0.017, 0.007, 0, 0.235, z, -a);
    box(0.28, 0.012, 0.007, 0, 0.10, z);
    box(0.28, 0.012, 0.007, 0, 0.372, z);
    box(0.012, 0.272, 0.007, -0.14, 0.236, z);
    box(0.012, 0.272, 0.007, 0.14, 0.236, z);
  }
  // ribs down the narrow sides
  for (const sgn of [1, -1]) {
    for (const y of [0.09, 0.30]) box(0.007, 0.014, 0.1, sgn * (W / 2 + 0.001), y, 0);
    box(0.007, 0.13, 0.016, sgn * (W / 2 + 0.001), 0.245, 0.0, 0, 0);
  }
  // base ridge
  {
    const g = new THREE.ExtrudeGeometry(chamfRect(W / 2 + 0.002, D / 2 + 0.002, 0.024), { depth: 0.01, bevelEnabled: false, curveSegments: 1 });
    g.rotateX(-Math.PI / 2); g.translate(0, 0.0, 0);
    add(g, [0.7, 0.62, 0.55]);
  }

  const geo = mergeGeometries(parts, false);
  // box-projected UVs, one axis per triangle
  {
    const pos = geo.getAttribute("position"), n = pos.count, uv = new Float32Array(n * 2);
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), nn = new THREE.Vector3();
    for (let i = 0; i < n; i += 3) {
      a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); c.fromBufferAttribute(pos, i + 2);
      nn.crossVectors(b.clone().sub(a), c.clone().sub(a)).normalize();
      const ax = Math.abs(nn.x), ay = Math.abs(nn.y), az = Math.abs(nn.z);
      for (let k = 0; k < 3; k++) {
        const p = [a, b, c][k];
        let u, v;
        if (ay >= ax && ay >= az) { u = p.x / 0.6 + 0.5; v = p.z / 0.6 + 0.5; }
        else if (az >= ax) { u = (nn.z > 0 ? p.x : -p.x) / 0.6 + 0.5; v = p.y / 0.6 + 0.1; }
        else { u = p.z / 0.6 + 0.9; v = p.y / 0.6 + 0.1; }
        uv[(i + k) * 2] = u; uv[(i + k) * 2 + 1] = v;
      }
    }
    geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  }
  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), vertexColors: true, roughness: 0.78, metalness: 0.25 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "jerrycan";
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
