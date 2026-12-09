import * as THREE from "three";

// A disposable pair of wooden chopsticks, snapped apart but still joined at the head.
// Units: metres. Long axis along X (head at -X, tips at +X), front faces +Z, Y up.
const L = 210; // mm

function rng(seed) {
  let s = seed;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function makeTexture() {
  const S = 512;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  const r = rng(7);
  g.fillStyle = "#cfae78";
  g.fillRect(0, 0, S, S);
  // face bands: 8 around, 64 px each; v = j/8, canvas y = (1 - v) * S
  const bandY = (j) => (1 - (j + 1) / 8) * S;
  for (let j = 0; j < 8; j++) {
    const y = bandY(j);
    const shade = 0.94 + r() * 0.1;
    g.fillStyle = `rgba(${Math.round(212 * shade)},${Math.round(180 * shade)},${Math.round(124 * shade)},1)`;
    g.fillRect(0, y, S, 64);
  }
  // long grain streaks
  for (let i = 0; i < 520; i++) {
    const y = r() * S, x = r() * S, len = 60 + r() * 260;
    g.strokeStyle = `rgba(${120 + r() * 40},${85 + r() * 30},${40 + r() * 20},${0.1 + r() * 0.22})`;
    g.lineWidth = 0.6 + r() * 1.6;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + len, y + (r() - 0.5) * 3); g.stroke();
  }
  // raw split faces: pale, fibrous, with dark slivers (stick A inner = faces 2,3; stick B inner = faces 6,7)
  for (const j of [2, 3, 6, 7]) {
    const y = bandY(j);
    g.fillStyle = "rgba(232,214,170,0.7)";
    g.fillRect(0, y, S, 64);
    for (let i = 0; i < 90; i++) {
      const yy = y + r() * 64, x = r() * S, len = 20 + r() * 120;
      g.strokeStyle = r() < 0.35 ? "rgba(110,76,40,0.55)" : "rgba(255,246,220,0.6)";
      g.lineWidth = 0.7 + r() * 1.2;
      g.beginPath(); g.moveTo(x, yy); g.lineTo(x + len, yy + (r() - 0.5) * 6); g.stroke();
    }
  }
  // printed band near the head: thin dark-red double ring (invented, no words)
  for (const [x, w, a] of [[92, 6, 0.6], [108, 3, 0.5]]) {
    g.fillStyle = `rgba(150,40,30,${a})`;
    g.fillRect(x, 0, w, S);
  }
  // food stain at the tips
  for (let k = 0; k < 8; k++) {
    const y = r() * S;
    const gr = g.createRadialGradient(S - 10, y, 4, S - 10, y, 90 + r() * 60);
    gr.addColorStop(0, "rgba(95,55,25,0.75)");
    gr.addColorStop(1, "rgba(95,55,25,0)");
    g.fillStyle = gr; g.fillRect(S * 0.55, 0, S * 0.45, S);
  }
  // darker grime at the head end and random smudges
  const hg = g.createLinearGradient(0, 0, 90, 0);
  hg.addColorStop(0, "rgba(90,60,30,0.35)"); hg.addColorStop(1, "rgba(90,60,30,0)");
  g.fillStyle = hg; g.fillRect(0, 0, 90, S);
  for (let i = 0; i < 26; i++) {
    const x = r() * S, y = r() * S, rad = 14 + r() * 36;
    const gr = g.createRadialGradient(x, y, 1, x, y, rad);
    gr.addColorStop(0, "rgba(70,48,26,0.38)"); gr.addColorStop(1, "rgba(80,58,34,0)");
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export default function make() {
  const rand = rng(21);
  const pos = [], uv = [], idx = [];
  const pushV = (x, y, z, u, v) => { pos.push(x, y, z); uv.push(u, v); return pos.length / 3 - 1; };

  const thick = (x) => (x <= 60 ? 6 : 6 - 2 * (x - 60) / (L - 60));
  const round = (x) => Math.min(1, Math.max(0, (x - 40) / 80));
  const split = (x, k) => (x <= 28 ? 0 : 8 * k * ((x - 28) / (L - 28)));
  // inner-edge z (mm) of a stick at distance x, for sign s (+1 front, -1 back)
  const innerZ = (x, s, k) => s * (3 + split(x, k)) - s * thick(x) / 2;
  const centreZ = (x, s, k) => s * (3 + split(x, k));

  const RXA = [0, 25, 60, 100, 140, 180, 210];
const RXB = [0, 25, 60, 100, 140, 172, 189];
  const innerJ = { 1: [2, 3, 4], "-1": [6, 7, 0] };

  function stick(s, k, snapped) {
    const RX = snapped ? RXB : RXA;
    const rings = [];
    RX.forEach((x, i) => {
      const t = thick(x), hw = t / 2, hh = t / 2, r = round(x);
      const row = [];
      for (let j = 0; j < 8; j++) {
        const th = ((45 * j + 45) * Math.PI) / 180;
        const c = Math.cos(th), sn = Math.sin(th);
        let lz, ly;
        if (j % 2 === 0) {
          const sx = Math.sign(c), sy = Math.sign(sn);
          const q = 1 + (0.7071 - 1) * r;
          lz = sx * hw * q; ly = sy * hh * q;
        } else { lz = Math.round(c) * hw; ly = Math.round(sn) * hh; }
        let z = centreZ(x, s, k) + lz, y = hh + ly, xx = x;
        // ragged split along the inner side
        if (innerJ[s].includes(j) && i > 0 && i < 6) {
          const amp = i === 1 ? 0.4 : 0.9;
          z -= s * (rand() * 1.3 - 0.4) * amp;
        }
        // snapped, angled break on the tip of one stick
        if (snapped && i === 6) xx -= 1.5 + (ly > 0 ? 0 : 4.5) + rand() * 1.5;
        row.push([xx, y, z, j]);
      }
      rings.push({ row, x });
    });
    const base = [];
    rings.forEach((rg) => {
      const b = [];
      for (let j = 0; j <= 8; j++) {
        const [x, y, z] = rg.row[j % 8];
        b.push(pushV((x - L / 2), y, z, rg.x / L, j / 8));
      }
      base.push(b);
    });
    for (let i = 0; i < RX.length - 1; i++)
      for (let j = 0; j < 8; j++) {
        const a = base[i][j], b = base[i + 1][j], c = base[i][j + 1], d = base[i + 1][j + 1];
        idx.push(a, b, c, c, b, d);
      }
    // end caps (separate verts, a fan from vertex 0)
    for (const [ri, u] of [[0, 0.01], [RX.length - 1, 0.99]]) {
      const ids = rings[ri].row.map(([x, y, z, j]) => pushV(x - L / 2, y, z, u, j / 8));
      for (let j = 1; j < 7; j++) ri === 0 ? idx.push(ids[0], ids[j + 1], ids[j]) : idx.push(ids[0], ids[j], ids[j + 1]);
    }
  }

  stick(1, 1.0, false);
  stick(-1, 0.8, true);

  // wood fibres still bridging the split, and two loose splinters
  const bridge = (x0, x1, y0, y1) => {
    const f = (x, y) => [
      pushV(x - L / 2, y, innerZ(x, 1, 1.0) + 0.3, x / L, 0.4),
      pushV(x - L / 2, y, innerZ(x, -1, 0.8) - 0.3, x / L, 0.9),
    ];
    const [a1, b1] = f(x0, y0), [a2, b2] = f(x1, y1);
    idx.push(a1, b1, a2, a2, b1, b2);
  };
  bridge(34, 38, 2.6, 3.4);
  bridge(52, 55, 1.4, 3.8);
  bridge(76, 79, 3.0, 4.2);
  const splinter = (x, s, k, y) => {
    const z = innerZ(x, s, k) + s * 0.2;
    const a = pushV(x - L / 2, y, z, x / L, 0.3);
    const b = pushV(x - L / 2 + 0.0, y + 1.0, z, x / L, 0.4);
    const c = pushV(x + 11 - L / 2, y + 0.4, z - s * 2.0, (x + 11) / L, 0.35);
    idx.push(a, b, c);
  };
  splinter(112, 1, 1.0, 2.2);
  splinter(150, -1, 0.8, 1.8);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos.map((v) => v * 0.001), 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(),
    roughness: 0.85,
    metalness: 0,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "chopsticks";
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
