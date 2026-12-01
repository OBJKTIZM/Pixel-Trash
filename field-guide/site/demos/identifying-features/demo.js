/* Identifying features: a spray can with three features called out. Each can be taken away. */
import * as THREE from "three";
import { loadTestModel } from "../../app/engine.js";
import { makeBooth } from "../../app/booth.js";
import { lathe, makeShot } from "../../examples/lib/b04-kit.js";

/* The test model has three meshes: body, tinplate (base, shoulder and valve cup) and nozzle. The tinplate is
   cut where the body ends, so the shoulder can come off. Heights are in metres, from the model. */
const CUT = 0.1535, SHORT = 0.36;
let parts = null;
async function load() {
  if (parts) return parts;
  const model = await loadTestModel("e-aerosol-can"), list = {};
  model.updateMatrixWorld(true);
  model.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry.clone().applyMatrix4(o.matrixWorld);
    g.computeBoundingBox();
    if (o.material.map) list.body = { g, m: o.material };
    else if (g.boundingBox.min.y > 0.15) list.nozzle = { g, m: o.material };
    else {
      const half = (top) => {
        const p = g.attributes.position, keep = [], c = g.clone();
        for (let i = 0; i < g.index.count; i += 3) {
          const ids = [0, 1, 2].map((k) => g.index.getX(i + k));
          if ((Math.min(...ids.map((k) => p.getY(k))) > CUT) === top) keep.push(...ids);
        }
        return { g: c.setIndex(keep), m: o.material };
      };
      list.shoulder = half(true); list.base = half(false);
    }
  });
  const used = ({ g }) => { const b = new THREE.Box3(), v = new THREE.Vector3(); for (let i = 0; i < g.index.count; i++) b.expandByPoint(v.fromBufferAttribute(g.attributes.position, g.index.getX(i))); return b; };
  // Widths of the shoulder at its bottom and top, measured on the mesh
  let low = 0, high = 0;
  const p = list.shoulder.g.attributes.position, s = used(list.shoulder), all = new THREE.Box3();
  for (const k of Object.keys(list)) all.union(used(list[k]));
  for (const i of list.shoulder.g.index.array) { const r = Math.hypot(p.getX(i), p.getZ(i)) * 2000, y = p.getY(i); if (y < s.min.y + 0.012) low = Math.max(low, r); if (y > s.max.y - 0.006) high = Math.max(high, r); }
  const n = used(list.nozzle), size = all.getSize(new THREE.Vector3());
  return (parts = { ...list, facts: { low, high, nozzle: (n.max.x - n.min.x) * 1000, nozzleTall: (n.max.y - n.min.y) * 1000, tall: size.y, wide: size.x, seat: n.min.y, shoulder: s } });
}

// Builds the can with any of the three features left out.
function build({ nozzle = true, shoulder = true, tall = true }, view, ink) {
  const g = new THREE.Group(), paint = (m) => (view === "gray" ? new THREE.MeshStandardMaterial({ color: 0xa9a9a4, roughness: 0.75 }) : view === "shape" ? new THREE.MeshBasicMaterial({ color: ink, toneMapped: false }) : m.clone());
  const bottom = 0.01, top = 0.154, k = tall ? 1 : SHORT, drop = (top - bottom) * (1 - k);
  const add = (geo, m, y = 0) => { const o = new THREE.Mesh(geo, paint(m)); o.position.y = y; g.add(o); };
  const body = parts.body.g.clone();
  if (!tall) {
    const p = body.attributes.position, uv = body.attributes.uv;
    const vs = [...Array(uv.count).keys()].map((i) => uv.getY(i)), mid = (Math.min(...vs) + Math.max(...vs)) / 2;
    for (let i = 0; i < p.count; i++) { p.setY(i, bottom + (p.getY(i) - bottom) * k); uv.setY(i, mid + (uv.getY(i) - mid) * k); }
  }
  add(body, parts.body.m);
  add(parts.base.g.clone(), parts.base.m);
  if (shoulder) add(parts.shoulder.g.clone(), parts.shoulder.m, -drop);
  else add(lathe([[31, 153], [32.5, 155, true], [32.5, 159, true], [31, 159, true], [30.4, 156.4, true], [0, 156.4]], { sides: 18 }), parts.shoulder.m, -drop);
  if (nozzle) add(parts.nozzle.g.clone(), parts.nozzle.m, -drop - (shoulder ? 0 : parts.facts.seat - 0.1564));
  return g;
}

const FRAME = { reach: 0.036, rise: 0.103, y: 0.1 }, BIG = { ...FRAME, reach: 0.078 };
const COMPARE = [["All three", {}], ["No nozzle", { nozzle: false }], ["Flat top", { shoulder: false }], ["Short body", { tall: false }], ["None of them", { nozzle: false, shoulder: false, tall: false }]];
const NAMES = { nozzle: "Nozzle", shoulder: "Domed shoulder", tall: "Tall, narrow body" };

// The page's own colors, read when drawing, so the callouts suit light and dark.
const color = (canvas, name) => { canvas.style.color = `var(--${name})`; return getComputedStyle(canvas).color; };
function wrapped(c, text, width) {
  const out = [""];
  for (const w of text.split(" ")) { const t = `${out.at(-1)} ${w}`.trim(); if (out.at(-1) && c.measureText(t).width > width) out.push(w); else out[out.length - 1] = t; }
  return out;
}

/* Callouts: a line from each feature to a label on the right, kept apart. Drawn over the finished picture.
   where(point) gives a place on the model, 0 to 1 from the top left of the window. */
function drawCallouts(canvas, { facts, has, yaw, where }) {
  const c = canvas.getContext("2d"), k = canvas.width / canvas.clientWidth, w = canvas.clientWidth, h = canvas.clientHeight;
  if (w < 240 || h < 200) return;      // too small to read
  const info = {
    nozzle: `${facts.nozzle.toFixed(0)} mm wide, ${facts.nozzleTall.toFixed(0)} mm tall, on top`,
    shoulder: `narrows from ${facts.low.toFixed(0)} to ${facts.high.toFixed(0)} mm`,
    tall: `${(facts.tall / facts.wide).toFixed(1)} times as tall as wide`,
  };
  const off = { nozzle: "removed", shoulder: "replaced by a flat lid", tall: `body cut to ${Math.round(SHORT * 100)}% of its height` };
  const drop = has.tall ? 0 : 0.144 * (1 - SHORT), flat = has.shoulder ? 0 : facts.seat - 0.1564;
  const right = (r, y) => where([r * Math.cos(yaw), y, r * Math.sin(yaw)]);
  const end = { nozzle: right(0.008, 0.193 - drop - flat), shoulder: right(0.027, has.shoulder ? 0.17 - drop : 0.157 - drop), tall: right(0.032, 0.085 - drop * 0.5) };
  const ink = color(canvas, "ink"), mute = color(canvas, "mute"), blue = color(canvas, "blue"), bg = color(canvas, "bg"), back = color(canvas, "g1"), font = getComputedStyle(canvas).fontFamily, x = w * 0.535;
  c.save();
  c.setTransform(k, 0, 0, k, 0, 0);
  c.textBaseline = "top";
  let y = 0;
  Object.keys(NAMES).forEach((key, i) => {
    const on = has[key], [x1, y1] = [end[key][0] * w, end[key][1] * h];
    if (x1 < 0 || x1 > w || y1 < 0 || y1 > h) return;      // zoomed past it
    c.font = `13px ${font}`;
    const lines = wrapped(c, on ? info[key] : off[key], w - x - 14), tall = 24 + lines.length * 18;
    y = Math.max(y, Math.min(h - tall - 8 - (2 - i) * (tall + 8), Math.max(8, y1 - tall / 2 + (i - 1) * 24)));
    c.strokeStyle = c.fillStyle = on ? blue : mute; c.lineWidth = 2;
    c.setLineDash(on ? [] : [4, 4]);
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x, y + 13); c.stroke();
    c.setLineDash([]);
    c.fillStyle = back; c.fillRect(x, y, w - x, tall);
    c.fillStyle = c.strokeStyle; c.fillRect(x, y, 3, tall);
    c.beginPath(); c.arc(x1, y1, 4.5, 0, 7); c.fill(); c.strokeStyle = bg; c.lineWidth = 1.5; c.stroke();
    c.fillStyle = mute;
    lines.forEach((t, j) => c.fillText(t, x + 12, y + 24 + j * 18));
    const name = `${i + 1}. ${NAMES[key]}`;
    c.font = `15px ${font}`; c.fillStyle = ink; c.fillText(name, x + 12, y + 3);
    if (!on) c.fillRect(x + 12, y + 11, c.measureText(name).width, 1);
    y += tall + 8;
  });
  // Height marker for the third feature
  const a = right(0.037, 0), b = right(0.037, facts.tall - drop - (has.shoulder ? 0 : flat) - (has.nozzle ? 0 : 0.014));
  c.strokeStyle = mute; c.lineWidth = 1.5;
  c.beginPath(); c.moveTo(a[0] * w - 5, a[1] * h); c.lineTo(a[0] * w + 5, a[1] * h); c.moveTo(a[0] * w, a[1] * h); c.lineTo(b[0] * w, b[1] * h); c.moveTo(b[0] * w - 5, b[1] * h); c.lineTo(b[0] * w + 5, b[1] * h); c.stroke();
  c.restore();
}

export default {
  title: "Identifying features",
  intro: "A spray can with three features called out. Switch any of them off on the large can. The small cans compare the full can, each feature missing, and all three missing, at one scale.",
  about: "An item is often recognized from two or three features more than from its details. A spec that names them says what must survive simplification, small sizes and damage. The silhouette view shows the outline alone, without help from the label. The three called out here are a suggestion.",
  notes: "The sizes are measured from the model. The flat lid is made in code.",
  tools: [
    { key: "nozzle", label: "Nozzle", type: "switch", value: true },
    { key: "shoulder", label: "Domed shoulder", type: "switch", value: true },
    { key: "tall", label: "Tall, narrow body", type: "switch", value: true },
    { key: "view", label: "View", type: "choice", value: "paint", options: [["paint", "Painted"], ["gray", "Gray"], ["shape", "Silhouette"]] },
  ],
  async start(state, kit) {
    const { facts } = await load(), booth = makeBooth(), big = makeShot(booth), small = COMPARE.map(([name, off]) => ({ name, off, shot: makeShot(booth) }));
    // The camera as it was used, zoom included, so the callouts stay on the can.
    const seen = new THREE.Matrix4(), v = new THREE.Vector3();
    big.scene.onAfterRender = (r, s, camera) => { seen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); };
    const where = (point) => { v.set(...point).applyMatrix4(big.table.matrixWorld).applyMatrix4(seen); return [(v.x + 1) / 2, (1 - v.y) / 2]; };
    const show = () => {
      const ink = new THREE.Color(getComputedStyle(document.body).color);
      big.table.position.x = 0;      // its shadow is placed from where the can stands
      big.show(build(state, state.view, ink), BIG);
      for (const { off, shot } of small) shot.show(build(off, state.view, ink), FRAME);
    };
    show();
    new MutationObserver(() => { show(); kit.draw(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const main = { label: "With its callouts", grow: 3.6, aspect: 0.9, draw(canvas, look) {
      // The can stands left of the middle, with room for the labels on its right.
      const aspect = canvas.width / canvas.height, tall = BIG.rise * Math.cos(look.pitch) + BIG.reach * Math.abs(Math.sin(look.pitch));
      big.table.position.x = -0.23 * 2 * Math.max(tall * 1.06, (BIG.reach * 1.06) / aspect) * aspect;
      big.draw(canvas, look);
      drawCallouts(canvas, { facts, has: state, yaw: look.yaw, where });
    } };
    const others = small.map(({ name, shot }) => ({ label: name, aspect: 0.5, draw: (c, look) => shot.draw(c, look) }));
    const groups = innerWidth <= 760 ? [{ title: "The can, as switched", windows: [main] }, { title: "One scale", windows: others }] : [{ title: "The can as switched, then five to compare at one scale", windows: [main, ...others] }];
    return { groups, look: { yaw: 1.12, pitch: 0.24 }, lo: -0.3, hi: 1.2, update: show };
  },
};
