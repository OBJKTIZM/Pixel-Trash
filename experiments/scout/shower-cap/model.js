import * as THREE from "three";

// Discarded elastic shower cap: sagging dome, puckered elastic gather, ruffled brim, one tear.
export default function make() {
  const N = 24;
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // ---- texture (planar top-down map, 0.46 m across) ----
  const S = 512, SPAN = 0.46;
  const cv = document_canvas(S);
  const g = cv.getContext("2d");
  const px = (m) => (m / SPAN) * S;
  const c = S / 2;
  g.fillStyle = "#a9c0c4"; g.fillRect(0, 0, S, S);
  // faded printed flowers and dots
  for (let i = 0; i < 70; i++) {
    const a = rnd() * 6.283, r = Math.sqrt(rnd()) * px(0.225);
    const x = c + Math.cos(a) * r, y = c + Math.sin(a) * r, s = 7 + rnd() * 6;
    g.fillStyle = "#d9a0a8";
    for (let p = 0; p < 5; p++) {
      const q = p * 1.2566 + a;
      g.beginPath(); g.arc(x + Math.cos(q) * s * 0.7, y + Math.sin(q) * s * 0.7, s * 0.55, 0, 6.283); g.fill();
    }
    g.fillStyle = "#e9d58a"; g.beginPath(); g.arc(x, y, s * 0.4, 0, 6.283); g.fill();
  }
  for (let i = 0; i < 80; i++) {
    g.fillStyle = "rgba(255,255,255,0.45)";
    const a = rnd() * 6.283, r = Math.sqrt(rnd()) * px(0.225);
    g.beginPath(); g.arc(c + Math.cos(a) * r, c + Math.sin(a) * r, 2 + rnd() * 3, 0, 6.283); g.fill();
  }
  // elastic gather band (darker, puckered ring) at the rim radius
  g.strokeStyle = "rgba(70,85,90,0.75)"; g.lineWidth = 7;
  g.beginPath(); g.arc(c, c, px(0.168), 0, 6.283); g.stroke();
  g.strokeStyle = "rgba(240,248,250,0.4)"; g.lineWidth = 3;
  g.beginPath(); g.arc(c, c, px(0.176), 0, 6.283); g.stroke();
  // yellowed ageing and grime toward the brim
  const gr = g.createRadialGradient(c, c, px(0.10), c, c, px(0.23));
  gr.addColorStop(0, "rgba(120,100,50,0)"); gr.addColorStop(1, "rgba(100,80,45,0.7)");
  g.fillStyle = gr; g.fillRect(0, 0, S, S);
  // water stains, dirt, mildew: soft layered blotches
  for (let i = 0; i < 26; i++) {
    const a = rnd() * 6.283, r = rnd() * px(0.22);
    const x = c + Math.cos(a) * r, y = c + Math.sin(a) * r, rr = 14 + rnd() * 40;
    const sg = g.createRadialGradient(x, y, 0, x, y, rr);
    const dark = rnd() < 0.3;
    sg.addColorStop(0, dark ? "rgba(60,48,35,0.45)" : "rgba(125,100,55,0.30)"); sg.addColorStop(1, "rgba(110,85,50,0)");
    g.fillStyle = sg; g.beginPath(); g.arc(x, y, rr, 0, 6.283); g.fill();
  }
  // mud fingers creeping up from the brim
  for (let i = 0; i < 18; i++) {
    const a = rnd() * 6.283, r = px(0.17 + rnd() * 0.05);
    const x = c + Math.cos(a) * r, y = c + Math.sin(a) * r;
    const sg = g.createRadialGradient(x, y, 0, x, y, 30);
    sg.addColorStop(0, "rgba(50,40,30,0.6)"); sg.addColorStop(1, "rgba(50,40,30,0)");
    g.fillStyle = sg; g.beginPath(); g.arc(x, y, 30, 0, 6.283); g.fill();
  }
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(${40 + rnd() * 30},${45 + rnd() * 30},35,${0.25 + rnd() * 0.3})`;
    g.beginPath(); g.arc(rnd() * S, rnd() * S, 2 + rnd() * 7, 0, 6.283); g.fill();
  }
  // dark grime streak where it lay in the dirt (front-left)
  g.fillStyle = "rgba(55,45,35,0.5)";
  g.beginPath(); g.ellipse(c - px(0.12), c + px(0.12), px(0.05), px(0.025), 0.7, 0, 6.283); g.fill();
  // crease lines
  g.strokeStyle = "rgba(255,255,255,0.35)"; g.lineWidth = 2;
  for (let i = 0; i < 16; i++) {
    const a = rnd() * 6.283, r0 = px(0.03 + rnd() * 0.1), l = px(0.03 + rnd() * 0.05);
    g.beginPath(); g.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0);
    g.lineTo(c + Math.cos(a + 0.2) * (r0 + l), c + Math.sin(a + 0.2) * (r0 + l)); g.stroke();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  // ---- geometry ----
  // rings from apex: [radius, height]
  const prof = [
    [0.045, 0.108], [0.09, 0.098], [0.13, 0.078], [0.158, 0.048], // dome
    [0.168, 0.016],                                                // elastic gather
    [0.205, 0.004],                                                // ruffled brim edge
  ];
  const pos = [], uv = [], idx = [];
  const pt = (r, a, y, ex, ez) => {
    let x = Math.cos(a) * r * ex, z = Math.sin(a) * r * ez;
    return [x, y, z];
  };
  const ring = (ri, rowK) => {
    const [r0, y0] = prof[ri];
    const row = [];
    for (let k = 0; k <= N; k++) {
      const kk = k % N;
      const a = (kk / N) * 6.283185;
      let r = r0, y = y0;
      // lopsided shape: slumped to +x,+z, one dent in the dome
      const sag = 1 + 0.07 * Math.cos(a - 0.6) * (ri / 5);
      if (ri <= 3) y *= 1 - 0.35 * Math.pow(Math.max(0, Math.cos(a - 3.6)), 2) - 0.10 * Math.max(0, Math.cos(a - 0.5)) * (ri / 3);
      if (ri === 4) y *= 1 - 0.4 * Math.pow(Math.max(0, Math.cos(a - 3.6)), 2);
      if (ri === 4) { r *= 1 + 0.03 * (kk % 2 ? 1 : -1); y += 0.008 * (kk % 2 ? 1 : 0) + 0.008 * Math.sin(a * 2); }
      if (ri === 5) {
        // ruffle: soft irregular waves, some lobes curling up, some drooping flat
        const w = Math.sin(kk * 1.9 + 0.4) * 0.6 + Math.sin(kk * 3.3 + 2.0) * 0.4;
        r = r0 + 0.012 + 0.016 * w;
        y = 0.006 + 0.016 * Math.max(0, w) + 0.012 * Math.max(0, Math.sin(a * 2 + 1));
      }
      r *= sag;
      const p = pt(r, a, y, 1.05, 0.96);
      row.push(pos.length / 3);
      pos.push(p[0], Math.max(0, p[1]), p[2]);
      uv.push(0.5 + p[0] / SPAN, 0.5 - p[2] / SPAN);
    }
    return row;
  };
  // apex vertex
  pos.push(0.0, 0.114, 0.0); uv.push(0.5, 0.5);
  const apex = 0;
  const rows = [];
  for (let i = 0; i < prof.length; i++) rows.push(ring(i));
  for (let k = 0; k < N; k++) idx.push(apex, rows[0][k + 1], rows[0][k]);
  const skip = new Set();
  for (let i = 0; i < rows.length - 1; i++) {
    for (let k = 0; k < N; k++) {
      const a = rows[i][k], b = rows[i][k + 1], c2 = rows[i + 1][k], d = rows[i + 1][k + 1];
      // torn edge: a notch missing from the ruffle
      if (i === 4 && (k === 7 || k === 8)) continue;
      idx.push(a, b, c2, b, d, c2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    map: tex, roughness: 0.55, metalness: 0.0, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  const grp = new THREE.Group();
  grp.add(mesh);
  grp.name = "shower-cap";
  return grp;
}

function document_canvas(s) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = s;
  return cv;
}
