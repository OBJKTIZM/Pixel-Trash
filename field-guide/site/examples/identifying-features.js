/* Identifying features: a spray can with three features called out. Each can be taken away. */
import * as THREE from "three";
import { loadTestModel } from "../viewer.js";
import { make, mountCard } from "../lesson.js";
import { makeBooth, makeTiles } from "./lib/pilotb-booth.js";
import { contactSheet, lathe, makeShot } from "./lib/b04-kit.js";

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

const FRAME = { reach: 0.036, rise: 0.103, y: 0.1 };
const COMPARE = [["All three", {}], ["No nozzle", { nozzle: false }], ["Flat top", { shoulder: false }], ["Short body", { tall: false }], ["None of them", { nozzle: false, shoulder: false, tall: false }]];
const NAMES = { nozzle: "Nozzle", shoulder: "Domed shoulder", tall: "Tall, narrow body" };
const inkOf = (el) => new THREE.Color(getComputedStyle(el).color);

async function body(el, { state }) {
  await load();
  const { facts } = parts, booth = makeBooth(), turn = { yaw: 1.12, pitch: 0.24, shift: 0.22 }, side = { yaw: 1.12, pitch: 0.24 }, tiles = [];
  const ink = inkOf(el), main = make("div"), canvas = make("canvas"), strip = make("div"), wrap = make("div", {}, main, strip);
  wrap.style.cssText = "display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr))";
  main.style.cssText = "position:relative;background:var(--g1);border-radius:10px;overflow:hidden;min-width:0";
  canvas.style.cssText = "display:block;width:100%;height:clamp(320px,66vh,800px)";
  strip.style.cssText = "display:grid;grid-template-columns:repeat(auto-fit,minmax(88px,1fr));gap:6px;align-content:stretch;min-width:0";
  main.append(canvas);
  el.append(wrap);

  // Callouts: a line from each feature to a label on the right, kept apart.
  const lines = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  lines.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
  lines.setAttribute("aria-hidden", "true");
  main.append(lines);
  const info = {
    nozzle: `${facts.nozzle.toFixed(0)} mm wide, ${facts.nozzleTall.toFixed(0)} mm tall, on top`,
    shoulder: `narrows from ${facts.low.toFixed(0)} to ${facts.high.toFixed(0)} mm`,
    tall: `${(facts.tall / facts.wide).toFixed(1)} times as tall as wide`,
  };
  const labels = Object.keys(NAMES).map((key, i) => {
    const name = make("b", { textContent: `${i + 1}. ${NAMES[key]}` }), text = make("span", { textContent: info[key] }), box = make("div", {}, name, text);
    box.style.cssText = "position:absolute;left:53%;right:8px;font-size:13px;line-height:1.35;color:var(--mute);border-left:4px solid var(--blue);padding:2px 0 2px 8px;pointer-events:none";
    name.style.cssText = "display:block;font-size:15px;color:var(--ink)";
    text.style.display = "block";
    main.append(box);
    return { key, box, name, text };
  });
  const shot = makeShot(booth);
  const placeLabels = () => {
    const w = main.clientWidth, h = canvas.clientHeight, has = { nozzle: state.nozzle, shoulder: state.shoulder, tall: state.tall };
    const drop = has.tall ? 0 : 0.144 * (1 - SHORT), flat = has.shoulder ? 0 : facts.seat - 0.1564;
    const right = (r, y) => shot.where([r * Math.cos(turn.yaw), y, r * Math.sin(turn.yaw)]);
    const end = { nozzle: right(0.008, 0.193 - drop - flat), shoulder: right(0.027, has.shoulder ? 0.17 - drop : 0.157 - drop), tall: right(0.032, 0.085 - drop * 0.5) };
    let y = 0, marks = "";
    labels.forEach(({ key, box, name, text }, i) => {
      const on = has[key];
      name.textContent = `${i + 1}. ${NAMES[key]}`;
      name.style.textDecoration = on ? "none" : "line-through";
      text.textContent = on ? info[key] : { nozzle: "removed", shoulder: "replaced by a flat lid", tall: `body cut to ${Math.round(SHORT * 100)}% of its height` }[key];
      box.style.borderLeftColor = on ? "var(--blue)" : "var(--line)";
      const tall = box.offsetHeight, want = end[key][1] * h - tall / 2 + (i - 1) * 24;
      y = Math.max(y, Math.min(h - tall - 8 - (2 - i) * (tall + 8), Math.max(8, want)));
      box.style.top = `${y}px`;
      const x1 = end[key][0] * w, y1 = end[key][1] * h;
      marks += `<line x1="${x1}" y1="${y1}" x2="${w * 0.53}" y2="${y + 13}" style="stroke:${on ? "var(--blue)" : "var(--mute)"};stroke-width:2" ${on ? "" : 'stroke-dasharray="4 4"'}/><circle cx="${x1}" cy="${y1}" r="4.5" style="fill:${on ? "var(--blue)" : "var(--mute)"};stroke:var(--bg);stroke-width:1.5"/>`;
      y += tall + 8;
    });
    // Height marker for the third feature
    const a = right(0.037, 0), b = right(0.037, facts.tall - drop - (has.shoulder ? 0 : flat) - (has.nozzle ? 0 : 0.014));
    marks += `<path d="M${a[0] * w - 5} ${a[1] * h} h10 M${a[0] * w} ${a[1] * h} L${b[0] * w} ${b[1] * h} m-5 0 h10" style="stroke:var(--mute);stroke-width:1.5;fill:none"/>`;
    lines.innerHTML = marks;
  };
  tiles.push({ canvas, draw(c) { shot.draw(c, turn); placeLabels(); } });

  const small = COMPARE.map(([name, off]) => {
    const s = makeShot(booth), c = make("canvas"), cap = make("div", { textContent: name }), box = make("div", {}, c, cap);
    box.style.cssText = "background:var(--g1);border-radius:10px;overflow:hidden;min-width:0;display:flex;flex-direction:column";
    c.style.cssText = "display:block;width:100%;flex:1 1 0;height:0;min-height:170px";
    cap.style.cssText = "padding:5px 8px 7px;font-size:14px;font-weight:400;text-align:center;line-height:1.25";
    strip.append(box);
    tiles.push({ canvas: c, draw: (q) => s.draw(q, side) });
    return { s, off };
  });
  const show = (view) => {
    shot.show(build(state, view, ink), FRAME);
    for (const { s, off } of small) s.show(build(off, view, ink), FRAME);
  };
  show(state.view);
  const run = makeTiles(wrap, tiles, { turn: (dx, dy) => { turn.yaw += dx; side.yaw += dx; turn.pitch = side.pitch = Math.max(-0.3, Math.min(1.2, turn.pitch + dy)); } });
  return {
    update(s) { show(s.view); run.schedule(); },
    dispose() { run.dispose(); shot.free(); for (const q of small) q.s.free(); booth.free(); },
  };
}

const lesson = {
  id: "identifying-features",
  title: "Identifying features",
  intro: "A spray can with three features called out. Switch any of them off on the large can. The small cans compare the full can, each feature missing, and all three missing, at one scale.",
  look: "Switch to the silhouette view, then remove one feature at a time. Which one hurts most? Does the label do more work than the shape? The three features are a suggestion: would you pick a different set, and would two be enough?",
  controls: [
    { key: "nozzle", label: "Nozzle", type: "toggle", value: true },
    { key: "shoulder", label: "Domed shoulder", type: "toggle", value: true },
    { key: "tall", label: "Tall, narrow body", type: "toggle", value: true },
    { key: "view", label: "View", type: "choice", value: "paint", options: [["paint", "Painted"], ["gray", "Gray"], ["shape", "Silhouette"]] },
  ],
  body,
};

let still = null;
export async function mount(stage) {
  if (!still) {
    await load();
    const booth = makeBooth();
    still = contactSheet(booth, COMPARE.slice(0, 4).map(([, off]) => ({ object: build(off, "paint"), frame: FRAME, turn: { yaw: 1.12, pitch: 0.24 } })), 4, 640, 400);
    booth.free();
  }
  mountCard(stage, still, lesson);
}
