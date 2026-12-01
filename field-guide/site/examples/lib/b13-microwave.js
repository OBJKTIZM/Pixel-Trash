/* A microwave in separable parts, for salvage-graph. Metres, Y up, base at 0, front at +z.
   Every mesh is tagged with the part it belongs to and the material it is made of, so either can be lit on its own. */
import * as THREE from "three";
import { buildBox } from "../../shapes.js";
import { fbm, rng } from "./pilotb-booth.js";
import { TAU, canvas, texture } from "./b08-kit.js";

// Grams are sample data, chosen to be believable. The totals are added up from here.
export const MATERIALS = {
  steel: { name: "Steel", color: "#7f93a8", unit: "plate", per: 250 },
  glass: { name: "Glass", color: "#35b3a6", unit: "pane", per: 150 },
  plastic: { name: "Plastic", color: "#c18a2c", unit: "pellet bag", per: 100 },
  copper: { name: "Copper wire", color: "#e0602c", unit: "spool", per: 50 },
  aluminum: { name: "Aluminum", color: "#9a86d8", unit: "ingot", per: 50 },
  magnet: { name: "Magnets", color: "#d64f86", unit: "ring", per: 90 },
  circuit: { name: "Circuit scrap", color: "#3f9a4a", unit: "board", per: 130 },
  waste: { name: "Capacitor oil", color: "#8c8f45", unit: "waste", per: 0 },
};
export const PARTS = [
  ["cover", "Outer cover", { steel: 2600 }, [-0.03, 0.29, -0.02]],
  ["cavity", "Oven box", { steel: 3300, plastic: 30 }, [0, 0, 0]],
  ["door", "Door", { steel: 240, plastic: 590 }, [0.0, 0.0, 0.3]],
  ["doorglass", "Door glass", { glass: 540 }, [-0.0, 0.0, 0.43]],
  ["plate", "Turntable plate", { glass: 880 }, [-0.01, -0.02, 0.25]],
  ["ring", "Turntable motor", { steel: 60, copper: 15, plastic: 45 }, [0.0, -0.13, 0.22]],
  ["panel", "Control panel", { plastic: 260 }, [0.12, 0, 0.21]],
  ["board", "Circuit board", { copper: 40, circuit: 130 }, [0.15, 0.03, 0.09]],
  ["transformer", "Transformer", { steel: 2050, copper: 560 }, [0.24, -0.02, 0.0]],
  ["magnetron", "Magnetron", { steel: 330, copper: 270, aluminum: 140, magnet: 180 }, [0.22, 0.2, -0.02]],
  ["capacitor", "Capacitor", { plastic: 40, aluminum: 90, waste: 60 }, [0.2, 0.0, -0.06]],
  ["fan", "Fan", { steel: 150, copper: 60, plastic: 70 }, [0.3, 0.16, -0.16]],
  ["cord", "Power cord", { copper: 90, plastic: 110 }, [0.46, 0.0, 0.02]],
].map(([id, name, yields, away]) => ({ id, name, yields, away, total: Object.values(yields).reduce((a, b) => a + b, 0) }));
export const TOTAL = PARTS.reduce((n, p) => n + p.total, 0);
export const sumOf = (mat) => PARTS.reduce((n, p) => n + (p.yields[mat] ?? 0), 0);

/* ---------- Surfaces ---------- */
const paintOf = (w, h, fn) => { const c = canvas(w, h), x = c.getContext("2d"); fn(x, w, h); return texture(c, { srgb: true }); };
// Painted or bare sheet with age on it.
function sheet(base, { w = 256, h = 256, seed = 1, dirt = 0.3, rust = 0, lines = 0 } = {}) {
  return paintOf(w, h, (x) => {
    const img = x.createImageData(w, h), b = new THREE.Color(base).convertLinearToSRGB();
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const u = i / w, v = j / h, n = fbm(u * 5 + seed, v * 5, seed, 4), edge = Math.min(u, 1 - u, v, 1 - v), streak = fbm(u * 30, v * 2, seed + 9, 3);
      let c = [b.r, b.g, b.b].map((q) => q * (0.9 + 0.14 * n));
      const d = dirt * Math.max(0, (0.06 - edge) / 0.06) * 0.6 + dirt * Math.max(0, n - 0.52) * 1.4 + dirt * Math.max(0, streak - 0.6) * v;
      c = c.map((q, k) => q + ([0.33, 0.26, 0.17][k] - q) * Math.min(0.8, d));
      const r = rust * Math.max(0, fbm(u * 14 + 3, v * 14, seed + 4, 4) - 0.56 + Math.max(0, 0.05 - edge) * 5) * 6;
      c = c.map((q, k) => q + ([0.4, 0.18, 0.08][k] - q) * Math.min(0.95, Math.max(0, r)));
      const o = (j * w + i) * 4;
      for (let k = 0; k < 3; k++) img.data[o + k] = c[k] * 255;
      img.data[o + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    for (let i = 0; i < lines; i++) { x.fillStyle = "rgba(0,0,0,.22)"; x.fillRect(0, (i + 0.5) * h / lines, w, 1); }
    const r = rng(seed + 5);
    for (let i = 0; i < 26; i++) { x.strokeStyle = `rgba(${r() > 0.5 ? "255,255,255" : "40,30,20"},${0.1 + r() * 0.25})`; x.lineWidth = 0.6 + r(); x.beginPath(); const px = r() * w, py = r() * h; x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 40, py + (r() - 0.5) * 18); x.stroke(); }
  });
}
function coverSide(vents) {
  const c = canvas(512, 384), x = c.getContext("2d");
  x.drawImage(sheet("#c9c2b0", { w: 256, h: 192, seed: vents ? 4 : 8, dirt: 0.5, rust: 0.16 }).image, 0, 0, 512, 384);
  x.fillStyle = "#17150f";
  if (vents) for (let j = 0; j < 9; j++) for (let i = 0; i < 2; i++) { x.beginPath(); x.roundRect(300 + i * 92, 60 + j * 22, 78, 9, 4); x.fill(); }
  for (const [px, py] of [[16, 16], [496, 16], [16, 368], [496, 368]]) { x.fillStyle = "#8f8a7c"; x.beginPath(); x.arc(px, py, 6, 0, 7); x.fill(); x.fillStyle = "#4a463d"; x.fillRect(px - 5, py - 1, 10, 2); }
  return texture(c, { srgb: true });
}
function cavityWall(seed, splash) {
  const c = canvas(384, 256), x = c.getContext("2d"), r = rng(seed);
  x.drawImage(sheet("#a9aaa4", { seed, dirt: 0.5 }).image, 0, 0, 384, 256);
  for (let i = 0; i < splash; i++) { const px = r() * 384, py = 256 - r() * r() * 256, s = 2 + r() * r() * 17; x.fillStyle = `rgba(${[96, 60, 24].map((v) => v + r() * 30)},${0.2 + r() * 0.5})`; x.beginPath(); x.ellipse(px, py, s, s * (0.6 + r() * 0.5), r() * 3, 0, 7); x.fill(); if (r() > 0.7) x.fillRect(px - 1, py, 2, 10 + r() * 34); }
  return texture(c, { srgb: true });
}
const panelArt = () => paintOf(452, 1000, (x) => {
  x.fillStyle = "#1d1f21"; x.fillRect(0, 0, 452, 1000);
  x.fillStyle = "#06110d"; x.beginPath(); x.roundRect(56, 60, 340, 120, 12); x.fill();
  x.fillStyle = "#37e0a0"; x.font = "700 92px 'Courier New', monospace"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("12:00", 226, 124);
  const key = (t, px, py, w, h, f = "#e6e1d3", ink = "#222", s = 44) => { x.fillStyle = "#0d0e0f"; x.beginPath(); x.roundRect(px + 2, py + 5, w, h, 10); x.fill(); x.fillStyle = f; x.beginPath(); x.roundRect(px, py, w, h, 10); x.fill(); x.fillStyle = ink; x.font = `700 ${s}px Arial, sans-serif`; x.fillText(t, px + w / 2, py + h / 2 + 2); };
  ["DEFROST", "REHEAT"].forEach((t, i) => key(t, 56 + i * 176, 214, 164, 62, "#4d6f8c", "#fff", 28));
  [..."123456789"].forEach((t, i) => key(t, 56 + (i % 3) * 118, 300 + Math.floor(i / 3) * 92, 104, 78));
  key("STOP", 56, 576, 104, 78, "#a7362b", "#fff", 30); key("0", 174, 576, 104, 78); key("GO", 292, 576, 104, 78, "#3c8a4b", "#fff", 36);
  key("OPEN", 56, 800, 340, 120, "#c9c3b2", "#222", 54);
  x.fillStyle = "#cfc9ba"; x.font = "700 46px Georgia, serif"; x.fillText("Hearthly", 226, 730);
  const r = rng(3); for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(120,95,60,${r() * 0.2})`; x.beginPath(); x.arc(r() * 452, r() * 1000, 3 + r() * 16, 0, 7); x.fill(); }
});
const boardArt = () => paintOf(256, 448, (x) => {
  x.fillStyle = "#1f5f34"; x.fillRect(0, 0, 256, 448);
  const r = rng(6);
  x.strokeStyle = "#4f9a57"; x.lineWidth = 5;
  for (let i = 0; i < 26; i++) { let px = r() * 256, py = r() * 448; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 4; k++) { if (k % 2) px += (r() - 0.5) * 120; else py += (r() - 0.5) * 160; x.lineTo(px, py); } x.stroke(); }
  x.fillStyle = "#d3cba0"; for (let i = 0; i < 90; i++) { x.beginPath(); x.arc(r() * 256, r() * 448, 3.4, 0, 7); x.fill(); }
});
const dots = () => paintOf(512, 340, (x, w, h) => {
  x.fillStyle = "#2b2d2f"; x.fillRect(0, 0, w, h);
  x.globalCompositeOperation = "destination-out";
  for (let j = 0; j < h / 10; j++) for (let i = 0; i < w / 10; i++) { const px = 30 + i * 10 + (j % 2) * 5, py = 30 + j * 10; if (px < w - 28 && py < h - 28) { x.beginPath(); x.arc(px, py, 3.4, 0, 7); x.fill(); } }
});
const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0, ...o });

/* ---------- Model ---------- */
export function buildMicrowave() {
  const root = new THREE.Group(), groups = new Map(), meshes = [];
  for (const p of PARTS) { const g = new THREE.Group(); g.userData.away = new THREE.Vector3(...p.away); groups.set(p.id, g); root.add(g); }
  const put = (part, mat, geometry, material, pos = [0, 0, 0], rot = [0, 0, 0]) => {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(...pos); m.rotation.set(...rot);
    m.userData.part = part; m.userData.mat = mat; m.userData.own = material;
    groups.get(part).add(m); meshes.push(m);
    return m;
  };
  const slab = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const soft = (w, h, d, b = 0.003) => buildBox(null, { size: [w, h, d], bevel: b }).children[0].geometry;
  const rod = (r, h, n = 16, r2 = r) => new THREE.CylinderGeometry(r2, r, h, n);
  const rounded = (w, h, r) => { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); return s; };
  const press = (shape, depth, bevel = 0) => { const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 5 }); g.translate(0, 0, -depth / 2); return g; };
  const W = 0.46, H = 0.262, D = 0.33, F = 0.015;                    // outside, above the feet

  // Cover: top, sides and back, bent from one sheet
  const white = std({ map: sheet("#c9c2b0", { w: 384, h: 256, seed: 2, dirt: 0.5, rust: 0.12 }), roughness: 0.45 });
  put("cover", "steel", slab(W, 0.0014, D), white, [0, F + H, 0]);
  put("cover", "steel", slab(0.0014, H, D), std({ map: coverSide(true), roughness: 0.45 }), [W / 2, F + H / 2, 0]);
  put("cover", "steel", slab(0.0014, H, D), std({ map: coverSide(false), roughness: 0.45 }), [-W / 2, F + H / 2, 0]);
  put("cover", "steel", slab(W, H, 0.0014), std({ map: coverSide(true), roughness: 0.5 }), [0, F + H / 2, -D / 2]);

  // Base pan, oven box with its front flange, feet
  const enamel = (s, n) => std({ map: cavityWall(s, n), roughness: 0.35, metalness: 0.1, side: THREE.DoubleSide }), zinc = std({ map: sheet("#a3a7a8", { seed: 12, rust: 0.2, dirt: 0.4 }), roughness: 0.45, metalness: 0.85 });
  const cx = -0.052, cw = 0.318, y0 = 0.036, ch = 0.205, zb = -0.128, zf = 0.155, cd = zf - zb, zm = (zf + zb) / 2;
  put("cavity", "steel", slab(W - 0.006, 0.0016, D - 0.004), zinc, [0, F + 0.002, 0]);
  put("cavity", "steel", slab(cw, 0.0014, cd), enamel(31, 60), [cx, y0, zm]);
  put("cavity", "steel", slab(cw, 0.0014, cd), enamel(33, 8), [cx, y0 + ch, zm]);
  put("cavity", "steel", slab(0.0014, ch, cd), enamel(35, 34), [cx - cw / 2, y0 + ch / 2, zm]);
  put("cavity", "steel", slab(0.0014, ch, cd), enamel(37, 30), [cx + cw / 2, y0 + ch / 2, zm]);
  put("cavity", "steel", slab(cw, ch, 0.0014), enamel(39, 46), [cx, y0 + ch / 2, zb]);
  const flange = rounded(0.345, H - 0.012, 0.004); flange.holes.push(new THREE.Path([[-cw / 2, -ch / 2], [-cw / 2, ch / 2], [cw / 2, ch / 2], [cw / 2, -ch / 2]].map(([a, b]) => new THREE.Vector2(a - 0.002, b - 0.01))));
  put("cavity", "steel", press(flange, 0.0014), std({ color: 0x9c9d97, roughness: 0.4, metalness: 0.2 }), [cx - 0.003, F + H / 2, zf]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) put("cavity", "plastic", rod(0.013, 0.015, 14, 0.015), std({ color: 0x232323, roughness: 0.8 }), [sx * 0.19, 0.0075, sz * 0.13]);

  // Door: plastic frame, handle and the perforated screen
  const dx = -0.056, dw = 0.345, dh = 0.25, frame = rounded(dw, dh, 0.012), hole = rounded(0.232, 0.15, 0.014);
  frame.holes.push(new THREE.Path(hole.getPoints(4).map((p) => new THREE.Vector2(p.x - 0.014, p.y)).reverse()));
  const black = std({ color: 0x242628, roughness: 0.42 });
  put("door", "plastic", press(frame, 0.018, 0.002), black, [dx, F + H / 2, 0.176]);
  put("door", "plastic", soft(0.016, 0.17, 0.014, 0.004), std({ color: 0x4b4e50, roughness: 0.35 }), [dx + 0.146, F + H / 2, 0.205]);
  for (const s of [-1, 1]) put("door", "plastic", soft(0.013, 0.018, 0.016, 0.002), black, [dx + 0.146, F + H / 2 + s * 0.068, 0.193]);
  put("door", "steel", slab(0.262, 0.176, 0.0012), std({ map: dots(), alphaTest: 0.5, roughness: 0.4, metalness: 0.6, color: 0xb9bcbf }), [dx - 0.014, F + H / 2, 0.166]);
  put("doorglass", "glass", press(rounded(0.25, 0.166, 0.016), 0.004), std({ color: 0x1b2a2b, roughness: 0.06, transparent: true, opacity: 0.55 }), [dx - 0.014, F + H / 2, 0.188]);

  // Turntable plate, roller ring, motor
  const glass = std({ color: 0xbfe0da, roughness: 0.08, transparent: true, opacity: 0.55, side: THREE.DoubleSide });
  put("plate", "glass", new THREE.LatheGeometry([[0, 0.004], [0.08, 0.004], [0.112, 0.006], [0.13, 0.016], [0.134, 0.016], [0.131, 0.012], [0.114, 0.001], [0.08, -0.001], [0, -0.001]].map(([a, b]) => new THREE.Vector2(a, b)), 32), glass, [cx, 0.056, 0.012]);
  put("ring", "plastic", new THREE.TorusGeometry(0.085, 0.0042, 6, 30), std({ color: 0xd9d6cc, roughness: 0.6 }), [cx, 0.046, 0.012], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 3; i++) { const a = i * TAU / 3; put("ring", "plastic", rod(0.009, 0.007, 12), std({ color: 0xf0eee6, roughness: 0.5 }), [cx + Math.sin(a) * 0.097, 0.047, 0.012 + Math.cos(a) * 0.097], [0, a, 0]).rotateX(Math.PI / 2); }
  put("ring", "steel", rod(0.024, 0.014, 20), std({ color: 0xb7babb, roughness: 0.35, metalness: 0.9 }), [cx, 0.024, 0.012]);
  put("ring", "copper", new THREE.TorusGeometry(0.0185, 0.004, 8, 20), std({ color: 0xb5622d, roughness: 0.35, metalness: 0.9 }), [cx, 0.032, 0.012], [Math.PI / 2, 0, 0]);
  put("ring", "steel", rod(0.004, 0.02, 8), std({ color: 0xc9cbcc, roughness: 0.3, metalness: 0.9 }), [cx, 0.04, 0.012]);

  // Control panel
  const px = 0.1725;
  put("panel", "plastic", soft(0.113, dh, 0.022, 0.003), black, [px, F + H / 2, 0.176]);
  put("panel", "plastic", new THREE.PlaneGeometry(0.104, 0.236), std({ map: panelArt(), roughness: 0.4 }), [px, F + H / 2, 0.1875]);

  // Circuit board with its parts
  const bx = 0.172, by = 0.16, bz = 0.15;
  put("board", "circuit", slab(0.088, 0.154, 0.0018), std({ map: boardArt(), roughness: 0.5 }), [bx, by, bz]);
  const comp = (g, c, x, y, z, o = {}, r) => put("board", "circuit", g, std({ color: c, ...o }), [bx + x, by + y, bz - z], r);
  comp(soft(0.022, 0.026, 0.02, 0.001), 0x1f2a44, -0.02, 0.045, 0.011); comp(soft(0.022, 0.026, 0.02, 0.001), 0x1f2a44, 0.012, 0.045, 0.011);
  comp(soft(0.03, 0.028, 0.024, 0.001), 0xc7a13a, 0.018, -0.045, 0.013); comp(soft(0.034, 0.012, 0.005, 0.0005), 0x141414, -0.012, 0, 0.003);
  for (let i = 0; i < 4; i++) comp(rod(0.0055, 0.016, 12), 0x23356b, -0.03 + (i % 2) * 0.016, -0.035 - (i >> 1) * 0.018, 0.009, { roughness: 0.4 }, [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 5; i++) { const path = new THREE.CatmullRomCurve3([[0.03, 0.06 - i * 0.01, 0.002], [0.034, 0.05 - i * 0.012, 0.03], [0.02, 0.0 - i * 0.012, 0.045], [0.026, -0.06, 0.03 + i * 0.003]].map((q) => new THREE.Vector3(bx + q[0], by + q[1], bz - q[2]))); put("board", "copper", new THREE.TubeGeometry(path, 14, 0.0015, 5), std({ color: 0xb5622d, roughness: 0.4, metalness: 0.8 })); }

  // Transformer: laminated core and two coils
  const tx = 0.166, ty = 0.06, tz = -0.005;
  put("transformer", "steel", soft(0.092, 0.074, 0.052, 0.002), std({ map: sheet("#6f7376", { seed: 20, lines: 34, rust: 0.25, dirt: 0.4 }), roughness: 0.5, metalness: 0.7 }), [tx, ty, tz]);
  put("transformer", "steel", soft(0.104, 0.004, 0.07, 0.001), zinc, [tx, ty - 0.038, tz]);
  const coil = std({ map: sheet("#b5622d", { seed: 22, lines: 40, dirt: 0.2 }), roughness: 0.35, metalness: 0.8 });
  for (const s of [-1, 1]) { put("transformer", "copper", soft(0.066, 0.023, 0.032, 0.006), coil, [tx, ty + 0.016, tz + s * 0.04]); put("transformer", "copper", soft(0.062, 0.018, 0.026, 0.005), coil, [tx, ty - 0.015, tz + s * 0.037]); }

  // Magnetron: bracket, fins, ring magnets, antenna
  const mx = 0.164, my = 0.185, mz = -0.035, fin = std({ color: 0xc4c8cb, roughness: 0.35, metalness: 0.9 });
  put("magnetron", "steel", slab(0.084, 0.0018, 0.07), zinc, [mx, my + 0.044, mz]); put("magnetron", "steel", slab(0.084, 0.0018, 0.07), zinc, [mx, my - 0.044, mz]);
  for (const s of [-1, 1]) put("magnetron", "steel", slab(0.0018, 0.088, 0.07), zinc, [mx + s * 0.042, my, mz]);
  for (let i = 0; i < 6; i++) put("magnetron", "aluminum", slab(0.078, 0.0012, 0.06), fin, [mx, my - 0.02 + i * 0.008, mz]);
  for (const s of [-1, 1]) put("magnetron", "magnet", new THREE.LatheGeometry([[0.014, -0.006], [0.031, -0.006], [0.031, 0.006], [0.014, 0.006], [0.014, -0.006]].map(([a, b]) => new THREE.Vector2(a, b)), 24), std({ color: 0x3a3738, roughness: 0.75, side: THREE.DoubleSide }), [mx, my + s * 0.034, mz]);
  put("magnetron", "copper", rod(0.0125, 0.07, 18), std({ color: 0xb8662f, roughness: 0.3, metalness: 0.9 }), [mx, my, mz]);
  put("magnetron", "copper", rod(0.008, 0.02, 14), std({ color: 0xc57a3f, roughness: 0.3, metalness: 0.9 }), [mx, my + 0.055, mz]);
  put("magnetron", "steel", soft(0.042, 0.018, 0.03, 0.001), zinc, [mx, my - 0.054, mz]);

  // Capacitor: can, cap, terminals, and the oil inside
  const kx = 0.16, ky = 0.07, kz = -0.1, oval = (r, h) => { const g = rod(r, h, 22); g.scale(1, 1, 0.6); return g; };
  put("capacitor", "aluminum", oval(0.026, 0.086), std({ color: 0xbfc3c6, roughness: 0.32, metalness: 0.9 }), [kx, ky, kz]);
  put("capacitor", "waste", oval(0.0235, 0.07), std({ color: 0xb89a2e, roughness: 0.2 }), [kx, ky - 0.004, kz]);
  put("capacitor", "plastic", oval(0.0255, 0.01), std({ color: 0x2c2c2e, roughness: 0.5 }), [kx, ky + 0.047, kz]);
  for (const s of [-1, 1]) put("capacitor", "aluminum", slab(0.006, 0.014, 0.001), fin, [kx + s * 0.011, ky + 0.058, kz]);

  // Fan: shroud, blades, motor
  const fx = 0.168, fy = 0.17, fz = -0.135;
  put("fan", "steel", slab(0.034, 0.022, 0.03), std({ color: 0x8f9496, roughness: 0.45, metalness: 0.8 }), [fx, fy + 0.026, fz - 0.012]); put("fan", "steel", slab(0.006, 0.04, 0.03), zinc, [fx - 0.02, fy + 0.008, fz - 0.012]); put("fan", "steel", slab(0.006, 0.04, 0.03), zinc, [fx + 0.02, fy + 0.008, fz - 0.012]);
  put("fan", "copper", soft(0.026, 0.018, 0.04, 0.004), coil, [fx, fy + 0.026, fz - 0.012]);
  put("fan", "plastic", rod(0.012, 0.016, 16), std({ color: 0xdedbd0, roughness: 0.5 }), [fx, fy, fz + 0.016], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6, g = slab(0.026, 0.036, 0.0015); g.rotateY(0.55); g.translate(0, 0.029, 0); g.rotateZ(a); put("fan", "plastic", g, std({ color: 0xd2cec2, roughness: 0.5, side: THREE.DoubleSide }), [fx, fy, fz + 0.016]); }

  // Power cord, coiled behind, with its plug
  const pts = [[-0.03, 0.1, -0.16]];
  for (let i = 0; i <= 26; i++) { const a = i / 26 * TAU * 2.1, r = 0.062 + 0.006 * Math.sin(i * 0.8); pts.push([-0.09 + Math.cos(a) * r, 0.012 + i * 0.0006, -0.225 + Math.sin(a) * r * 0.75]); }
  pts.push([-0.2, 0.022, -0.2]);
  const path = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  put("cord", "plastic", new THREE.TubeGeometry(path, 110, 0.0042, 7), std({ color: 0x1f1f21, roughness: 0.6 }));
  put("cord", "copper", new THREE.TubeGeometry(path, 110, 0.0024, 6), std({ color: 0xc26a30, roughness: 0.35, metalness: 0.9 }));
  put("cord", "plastic", soft(0.038, 0.02, 0.026, 0.004), std({ color: 0x232325, roughness: 0.5 }), [-0.215, 0.022, -0.2]);
  for (const s of [-1, 1]) put("cord", "copper", slab(0.018, 0.0015, 0.006), std({ color: 0xd3a15e, roughness: 0.3, metalness: 0.9 }), [-0.242, 0.022, -0.2 + s * 0.007]);

  const ghost = std({ color: 0x9aa0a4, roughness: 0.8, transparent: true, opacity: 0.2, depthWrite: false });
  for (const m of meshes) if (m.material.transparent) m.renderOrder = 2;
  return {
    root, meshes,
    // 0 together, 1 fully apart
    spread(t) { for (const g of groups.values()) g.position.copy(g.userData.away).multiplyScalar(t); root.position.y = 0.135 * t; },
    // keep(mesh) decides what is lit. Lit meshes glow a little in `color`; the rest turn to ghosts.
    light(keep, colorOf) {
      for (const m of meshes) {
        const own = m.userData.own;
        if (!keep) { m.material = own; own.emissive.set(0); m.visible = m.userData.mat !== "waste"; m.castShadow = m.receiveShadow = true; continue; }
        const on = keep(m.userData);
        m.material = on ? own : ghost;
        m.visible = true;
        m.castShadow = on;
        if (on) { own.emissive.set(colorOf(m.userData)); own.emissiveIntensity = 0.42; }
      }
    },
    free() { for (const m of meshes) { m.geometry.dispose(); const o = m.userData.own; o.map?.dispose(); o.dispose(); } ghost.dispose(); },
  };
}
