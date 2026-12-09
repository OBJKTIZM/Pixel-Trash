import * as THREE from "three";

// Plastic spoon, as found: 155 mm long, bowl 38 x 27 mm and 6 mm deep, handle 10 mm wide
// with a stiffening rib under it. It lies bowl up, the handle a little bent, a chip out
// of the bowl's rim, grimy. Long axis along X, bowl at +X. Metres.
// One surface mesh (top skin, underside skin, edge, two end caps), five points across.

const MM = 0.001;
const T = 1.0;          // wall thickness, mm
const DEPTH = 6.0;      // bowl depth, mm
const BOWL_C = 58.5;    // bowl centre along the length, mm
const BOWL_A = 19;      // half the bowl's length
const BOWL_B = 13.5;    // half the bowl's width
const X_END = -77.5;    // handle end
const U = [-1, -0.5, 0, 0.5, 1];

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeTexture() {
  const W = 512, H = 128;            // 3.2 px per mm, x over -80..80, z over +20..-20
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d");
  const r = rng(7);
  const px = (x) => (x + 80) * 3.2;
  const py = (z) => 64 - z * 3.2;

  // pale cream-white plastic, a touch yellowed
  g.fillStyle = "#e6e2d4";
  g.fillRect(0, 0, W, H);
  // fine mottling
  for (let i = 0; i < 2600; i++) {
    const v = r() < 0.5 ? 0 : 255;
    g.fillStyle = `rgba(${v},${v},${v - 10},${0.03 + r() * 0.05})`;
    g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2);
  }
  // grime blotches, heavier at the ends
  const blot = (x, y, rad, col, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, `rgba(${col},${a})`);
    gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  };
  for (let i = 0; i < 22; i++) blot(r() * W, r() * H, 10 + r() * 26, "92,80,60", 0.1 + r() * 0.12);
  for (let i = 0; i < 7; i++) blot(r() * 70, r() * H, 14 + r() * 18, "70,62,48", 0.2);
  // dirty rim of the handle edges
  g.fillStyle = "rgba(90,80,62,0.22)";
  g.fillRect(px(-80), py(20), 160 * 3.2, 5);
  g.fillRect(px(-80), py(-20) - 5, 160 * 3.2, 5);

  // the moulding seam, a faint line down the middle of the handle
  g.strokeStyle = "rgba(120,114,100,0.35)";
  g.lineWidth = 1;
  g.beginPath(); g.moveTo(px(-76), py(0)); g.lineTo(px(38), py(0)); g.stroke();
  // the rib under the handle shows as a slightly darker, shadowed stripe
  g.fillStyle = "rgba(110,100,84,0.16)";
  g.fillRect(px(-72), py(1.6), (72 + 36) * 3.2, 3.2);

  // dried food stain in the bowl: a brown tide mark and a dark crust
  g.save();
  g.translate(px(BOWL_C), py(0));
  g.scale(BOWL_A * 3.2, BOWL_B * 3.2);
  const ring = g.createRadialGradient(0.1, 0.1, 0.15, 0, 0, 0.9);
  ring.addColorStop(0, "rgba(120,86,40,0.0)");
  ring.addColorStop(0.55, "rgba(122,88,40,0.32)");
  ring.addColorStop(0.8, "rgba(96,66,30,0.5)");
  ring.addColorStop(1, "rgba(96,66,30,0.0)");
  g.fillStyle = ring;
  g.beginPath(); g.arc(0, 0, 1, 0, Math.PI * 2); g.fill();
  g.restore();
  blot(px(BOWL_C - 5), py(2), 24, "70,50,28", 0.5);
  blot(px(BOWL_C + 7), py(-3), 14, "60,44,26", 0.4);

  // stress whitening near the neck, and a crack running in from the chipped rim
  g.fillStyle = "rgba(255,255,255,0.35)";
  g.fillRect(px(34), py(3.5), 14, 11);
  g.strokeStyle = "rgba(60,52,40,0.8)";
  g.lineWidth = 1.2;
  g.beginPath();
  g.moveTo(px(72.5), py(8.6)); g.lineTo(px(69), py(6.4)); g.lineTo(px(70), py(4.3)); g.lineTo(px(66), py(2.5));
  g.stroke();
  g.strokeStyle = "rgba(255,255,255,0.5)";
  g.beginPath(); g.moveTo(px(72.5) + 1, py(8.6)); g.lineTo(px(69) + 1, py(6.4)); g.lineTo(px(70) + 1, py(4.3)); g.stroke();

  // scratches
  for (let i = 0; i < 38; i++) {
    const x = r() * W, y = r() * H, l = 6 + r() * 26, a = (r() - 0.5) * 1.2;
    g.strokeStyle = r() < 0.6 ? "rgba(70,64,52,0.28)" : "rgba(255,255,255,0.4)";
    g.lineWidth = 0.8;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  // a few dark specks of dirt
  for (let i = 0; i < 90; i++) {
    g.fillStyle = `rgba(50,44,34,${0.2 + r() * 0.35})`;
    g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Stations along the length. hw = half width, y = height of the top skin along its middle line,
// lip = how much the edges rise above the middle (handle trough), rib = depth of the rib below,
// bowl = share of the bowl's depth at this station.
function stations() {
  const st = [];
  const yH = (x) => 3.3 + 3.3 * Math.pow((x - X_END) / (39.5 - X_END), 1.6);
  // handle: round end, the 10 mm shaft, narrowing at the neck
  st.push({ x: -77.5, hw: 3.4, y: yH(-77.5), lip: 0.7, rib: 1.0, bowl: 0 });
  st.push({ x: -73.5, hw: 5.1, y: yH(-73.5), lip: 1.2, rib: 1.8, bowl: 0 });
  st.push({ x: -30, hw: 5.0, y: yH(-30), lip: 1.2, rib: 1.8, bowl: 0 });
  st.push({ x: 8, hw: 4.5, y: yH(8), lip: 1.2, rib: 1.8, bowl: 0 });
  st.push({ x: 28, hw: 3.7, y: yH(28), lip: 1.0, rib: 1.4, bowl: 0 });
  st.push({ x: 39.5, hw: 4.0, y: yH(39.5), lip: 0.5, rib: 0.7, bowl: 0 });
  // bowl, an ellipse 38 x 27 stepped every 22.5 degrees
  for (let k = 1; k <= 8; k++) {
    const th = (k * Math.PI) / 8;
    const x = BOWL_C - BOWL_A * Math.cos(th);
    let hw = BOWL_B * Math.sin(th);
    if (k === 8) hw = 2.4;           // blunt tip
    st.push({
      x, hw,
      y: 7.0 + 1.0 * (th / Math.PI),  // the rim climbs a little to the tip
      lip: 0, rib: 0,
      bowl: Math.sin(th) ** 2 * (k === 8 ? 0.3 : 1),
    });
  }
  // chip out of the rim at 135 degrees, on the +Z side
  st[6 + 5].hwR = st[6 + 5].hw - 2.6;
  return st;
}

export default function make() {
  const st = stations();
  const n = st.length, M = U.length;
  const pos = [], uv = [];
  const topIdx = [], botIdx = [];
  const bend = (x) => (x < 28 ? 0.00027 * (28 - x) ** 2 : 0);

  const addV = (x, y, z, ux, uz) => {
    pos.push(x, y, z);
    uv.push((ux + 80) / 160, (uz + 20) / 40);
    return pos.length / 3 - 1;
  };

  let minY = Infinity;
  const raw = [];
  for (let i = 0; i < n; i++) {
    const s = st[i];
    const rowT = [], rowB = [];
    for (let j = 0; j < M; j++) {
      const u = U[j];
      const hw = u > 0 && s.hwR !== undefined ? s.hwR : s.hw;
      const z = u * hw;
      const top = s.y + s.lip * u * u - DEPTH * s.bowl * (1 - u * u);
      let bot = top - T - s.rib * Math.max(0, 1 - Math.abs(u) * 2);
      rowT.push([s.x, top, z]);
      rowB.push([s.x, bot, z]);
      minY = Math.min(minY, bot);
    }
    raw.push([rowT, rowB]);
  }
  for (let i = 0; i < n; i++) {
    const rt = [], rb = [];
    for (let j = 0; j < M; j++) {
      for (const [row, out] of [[raw[i][0][j], rt], [raw[i][1][j], rb]]) {
        const [x, y, z] = row;
        out.push(addV((x) * MM, (y - minY) * MM, (z + bend(x)) * MM, x, z));
      }
    }
    topIdx.push(rt); botIdx.push(rb);
  }

  const idx = [];
  const tri = (a, b, c) => {
    // drop zero-area triangles
    const A = new THREE.Vector3(pos[a * 3], pos[a * 3 + 1], pos[a * 3 + 2]);
    const B = new THREE.Vector3(pos[b * 3], pos[b * 3 + 1], pos[b * 3 + 2]);
    const C = new THREE.Vector3(pos[c * 3], pos[c * 3 + 1], pos[c * 3 + 2]);
    if (B.clone().sub(A).cross(C.clone().sub(A)).lengthSq() < 1e-14) return;
    idx.push(a, b, c);
  };
  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < M - 1; j++) {
      const t00 = topIdx[i][j], t01 = topIdx[i][j + 1], t10 = topIdx[i + 1][j], t11 = topIdx[i + 1][j + 1];
      tri(t00, t01, t10); tri(t10, t01, t11);
      const b00 = botIdx[i][j], b01 = botIdx[i][j + 1], b10 = botIdx[i + 1][j], b11 = botIdx[i + 1][j + 1];
      tri(b00, b10, b01); tri(b10, b11, b01);
    }
    // long edges, both sides
    const jR = M - 1;
    let t0 = topIdx[i][jR], t1 = topIdx[i + 1][jR], b0 = botIdx[i][jR], b1 = botIdx[i + 1][jR];
    tri(t0, b0, t1); tri(t1, b0, b1);
    t0 = topIdx[i][0]; t1 = topIdx[i + 1][0]; b0 = botIdx[i][0]; b1 = botIdx[i + 1][0];
    tri(t0, t1, b0); tri(t1, b1, b0);
  }
  // end caps: handle end faces -X, bowl tip faces +X
  for (let j = 0; j < M - 1; j++) {
    let a = topIdx[0][j], b = topIdx[0][j + 1], c = botIdx[0][j], d = botIdx[0][j + 1];
    tri(a, c, b); tri(b, c, d);
    a = topIdx[n - 1][j]; b = topIdx[n - 1][j + 1]; c = botIdx[n - 1][j]; d = botIdx[n - 1][j + 1];
    tri(a, b, c); tri(b, d, c);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(),
    roughness: 0.42,
    metalness: 0,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "plastic spoon";

  // centre on x so the origin is under the middle of the length
  const g = new THREE.Group();
  g.add(mesh);
  mesh.position.x = -(X_END + 77.5) * MM / 2 - 0; // x already spans -77.5..77.5
  return g;
}
