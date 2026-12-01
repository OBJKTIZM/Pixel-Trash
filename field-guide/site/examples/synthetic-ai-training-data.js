/* Synthetic AI training data: a rendered litter scene whose boxes, masks and hidden shares are counted from the render itself. */
import { mountCard } from "../lesson.js";
import { makeBooth } from "./lib/pilotb-booth.js";
import { once } from "./lib/b12-kit.js";
import { STYLE, TEXT, canvasOf, el, jsonOf, kb, mark, num, oncePerFrame, pngOf, save, table } from "./lib/b18-kit.js";
import { CLASSES, HUES, makeLitter, randomLight, recipe, runs, settleScene, unrun } from "./lib/b18-scene.js";

const W = 1280, H = 800, START = { scene: 4, light: 7 };
const CSS = `.b18-sad{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:16px 28px;align-items:start}.b18-sad>*{display:grid;gap:12px;align-content:start}
.b18-pic{position:relative;border-radius:12px;overflow:hidden;background:var(--g2)}.b18-pic canvas{width:100%;aspect-ratio:16/10;cursor:pointer}
.b18-pic .wait{position:absolute;left:12px;top:12px;background:rgb(0 0 0/.72);color:#fff;border-radius:4px;padding:4px 12px;font-size:13px;font-weight:400}
.b18-rows{max-height:420px;overflow-y:auto}.b18-rows table{font-size:13.5px}.b18-rows tr{cursor:pointer}.b18-rows tr[aria-selected=true] td{background:var(--g2)}.b18-rows tr.out td{color:var(--mute);opacity:.6;text-decoration:line-through}
.pt-lesson .b18-rows td button{border:0;padding:0;min-height:26px;border-radius:4px;font-weight:500;text-align:left;font-size:13.5px}.b18-rows i{display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:7px;vertical-align:-1px;flex:none}
.b18-data{max-height:230px;overflow:auto}.b18-data:focus-visible,.b18-rows:focus-visible{outline:3px solid var(--blue)}.b18 .pt-card .b18-data{background:var(--card)}
@media(max-width:900px){.b18-sad{grid-template-columns:minmax(0,1fr)}}`;
const pct = (v) => `${Math.round(v * 100)}%`;
// Short, honest wording: 99.6% hidden shouldn't read as 100%.
const hiddenText = (o) => (!o.pixels ? "not visible" : o.pixels === o.all ? "0%" : o.hidden < 0.01 ? "<1%" : o.hidden > 0.99 ? ">99%" : pct(o.hidden));

// The mask in class colors, as saved: no smoothing, no outlines.
function maskCanvas(label, edges = false) {
  const { w, h, mask, list } = label, c = canvasOf(w, h), x = c.getContext("2d"), img = x.createImageData(w, h), d = img.data, rgb = HUES.map((s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)));
  for (let i = 0; i < mask.length; i++) {
    const id = mask[i], col = id ? rgb[list[id - 1].cls] : edges ? [22, 24, 27] : [0, 0, 0];
    const rim = edges && id && (mask[i + 1] !== id || mask[i + w] !== id || mask[i + 2] !== id || mask[i + 2 * w] !== id);
    d[i * 4] = rim ? 255 : col[0]; d[i * 4 + 1] = rim ? 255 : col[1]; d[i * 4 + 2] = rim ? 255 : col[2]; d[i * 4 + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  return c;
}
function drawLabels(c, label, boxes, chosen, phone) {
  const x = c.getContext("2d"), k = c.width / label.w, u = c.width / (c.clientWidth || c.width), size = (phone ? 11 : 12.5) * u, taken = [];
  x.lineJoin = "round"; x.textBaseline = "middle"; x.font = `600 ${size}px ${TEXT}`;
  const list = [...boxes].sort((a, b) => (a.o === chosen) - (b.o === chosen));
  for (const { o, box } of list) {
    const r = box.map((v) => v * k), on = o === chosen;
    x.lineWidth = (on ? 5.5 : 4.4) * u; x.strokeStyle = "rgba(0,0,0,.45)"; x.strokeRect(...r);
    x.lineWidth = (on ? 3.2 : 2.4) * u; x.strokeStyle = on ? "#fff" : HUES[o.cls]; x.strokeRect(...r);
    if (on) { x.lineWidth = 1.2 * u; x.strokeStyle = HUES[o.cls]; x.strokeRect(...r); }
  }
  for (const { o, box } of list.reverse()) {
    const on = o === chosen, [bx, by, bw, bh] = box.map((v) => v * k), text = phone && !on ? CLASSES[o.cls] : `${CLASSES[o.cls]}${o.hidden >= 0.01 ? `, ${hiddenText(o)} hidden` : ""}`, tw = x.measureText(text).width + 8 * u, th = size * 1.45;
    const spots = [[bx, by - th], [bx, by + bh], [bx + bw - tw, by - th], [bx + bw - tw, by + bh], [bx, by]].map(([px, py]) => [Math.max(0, Math.min(c.width - tw, px)), Math.max(0, Math.min(c.height - th, py))]);
    const hit = ([px, py]) => taken.some((t) => px < t[0] + t[2] && px + tw > t[0] && py < t[1] + t[3] && py + th > t[1]), at = spots.find((s) => !hit(s)) ?? (on ? spots[0] : null);
    if (!at) continue;
    taken.push([...at, tw, th]);
    x.fillStyle = HUES[o.cls]; x.fillRect(...at, tw, th);
    x.fillStyle = [2, 7, 11, 10, 4].includes(o.cls) ? (o.cls === 4 ? "#fff" : "#111") : "#fff"; x.fillText(text, at[0] + 4 * u, at[1] + th / 2 + 0.5 * u);
  }
}

async function body(root, { state }) {
  const booth = makeBooth(), litter = await makeLitter(booth), photo = canvasOf(W, H), screen = el("canvas", { ariaLabel: "The rendered scene with its labels", role: "img" }), wait = el("span", { className: "wait", hidden: true, role: "status" });
  const rows = el("div", { className: "b18-rows", tabIndex: 0, ariaLabel: "Labeled items" }), facts = el("div", {}), sum = el("p", { className: "fine" }), code = el("pre", { className: "pt-code b18-data", tabIndex: 0, ariaLabel: "Annotations as JSON" }), said = el("p", { className: "fine", role: "status" });
  const keepJson = el("button", { type: "button", className: "go", textContent: "Save annotations" }), keepPic = el("button", { type: "button", textContent: "Save picture" }), keepMask = el("button", { type: "button", textContent: "Save mask" });
  let seeds = { ...START }, r = null, light = null, label = null, masked = null, chosen = null, dead = false, job = 0;

  const kept = () => label.list.filter((o) => o.pixels && Math.round(o.hidden * 100) <= state.most);
  const boxOf = (o) => (state.kind === "whole" ? o.full : o.box).map((v) => Math.round(v * 10) / 10);
  function paint() {
    const dpr = Math.min(2, devicePixelRatio || 1), w = Math.round(screen.clientWidth * dpr), h = Math.round((w * H) / W);
    if (!w || !label) return;
    if (screen.width !== w || screen.height !== h) { screen.width = w; screen.height = h; }
    const x = screen.getContext("2d");
    x.imageSmoothingEnabled = state.view !== "mask";
    x.drawImage(state.view === "mask" ? (masked ??= maskCanvas(label, true)) : photo, 0, 0, w, h);
    if (state.view === "boxes" || (state.view === "mask" && chosen?.pixels)) drawLabels(screen, label, (state.view === "boxes" ? kept() : [chosen]).map((o) => ({ o, box: boxOf(o) })), chosen, screen.clientWidth < 600);
  }
  const later = oncePerFrame(paint);
  function annotations() {
    return {
      info: { description: "Rendered litter scene with labels counted from the render. Synthetic: not a photograph. No detector was trained on it.", scene_seed: seeds.scene, light_seed: seeds.light, light: { kind: light.kind, sun_height_deg: light.height, sun_direction_deg: light.direction }, ground: r.ground },
      images: [{ id: 1, file_name: `litter-${seeds.scene}-${seeds.light}.png`, width: W, height: H }],
      categories: CLASSES.map((name, i) => ({ id: i + 1, name, color: HUES[i] })),
      annotations: kept().map((o) => ({ id: o.id, image_id: 1, category_id: o.cls + 1, bbox: o.box, bbox_whole: o.full.map((v) => Math.round(v * 10) / 10), area: o.pixels, hidden: Number(o.hidden.toFixed(4)), cut_by_frame: o.cut, iscrowd: 0, segmentation: { size: [H, W], counts: runs(label.mask, W, H, o.id) } })),
    };
  }
  function tell() {
    const list = kept(), out = label.list.length - list.length;
    const t = table(["Item", "Pixels", "Hidden"], [...label.list].sort((a, b) => b.pixels - a.pixels).map((o) => {
      const b = el("button", { type: "button" }, el("i", { style: `background:${HUES[o.cls]}` }), CLASSES[o.cls]);
      return [b, num(o.pixels), `${hiddenText(o)}${o.cut && o.pixels ? ", cut" : ""}`];
    }));
    const order = [...label.list].sort((a, b) => b.pixels - a.pixels);
    t.querySelectorAll("tbody tr").forEach((tr, i) => {
      const o = order[i];
      tr.className = list.includes(o) ? "" : "out";
      tr.setAttribute("aria-selected", o === chosen);
      tr.addEventListener("click", () => { chosen = chosen === o ? null : o; for (const x of t.querySelectorAll("tbody tr")) x.setAttribute("aria-selected", order[[...tr.parentNode.children].indexOf(x)] === chosen); later(); });
    });
    rows.replaceChildren(t);
    const seen = new Set(list.map((o) => o.cls)).size;
    sum.textContent = `${list.length} labels in ${seen} classes.${out ? ` ${out} left out: too hidden, or not visible at all.` : ""} "Cut" means the frame cuts it off: hidden then counts only the part inside.`;
    facts.replaceChildren(el("p", { className: "fine", textContent: `Picture ${W} × ${H}. ${label.list.length + 1} extra renders counted for the labels in ${num(label.ms)} ms. Check: ${label.agree.items ? `for the ${label.agree.items} item${label.agree.items === 1 ? "" : "s"} nothing covers, the box from counted pixels and the box from projected vertices differ by ${num(label.agree.off, 1)} pixels at most.` : "no item is completely uncovered in this view, so the two ways of finding a box can't be compared."} Scene ${seeds.scene}, light ${seeds.light}: ${light.kind}, sun ${light.height}° high, on ${r.ground}.` }));
    const a = annotations(), short = { ...a, categories: a.categories.slice(0, 2), annotations: a.annotations.slice(0, 2).map((n) => ({ ...n, segmentation: { size: n.segmentation.size, counts: n.segmentation.counts.slice(0, 6) } })) };
    code.textContent = `${jsonOf(short)}\n\nShortened: ${a.categories.length} categories, ${a.annotations.length} annotations, ${num(a.annotations.reduce((n, x) => n + x.segmentation.counts.length, 0))} run lengths.`;
  }
  function render() { litter.draw(photo); label = litter.label(W, H); masked = null; tell(); paint(); }
  async function build(scene, lit) {
    const mine = ++job;
    wait.hidden = false; wait.textContent = "Dropping the items…";
    const next = recipe(scene), run = await settleScene(next);
    if (dead || mine !== job) return;
    seeds = { scene, light: lit }; r = next; light = randomLight(lit); chosen = null;
    litter.build(r, run, light);
    said.textContent = "";
    render();
    wait.hidden = true;
  }
  screen.addEventListener("click", (e) => {
    if (!label) return;
    const b = screen.getBoundingClientRect(), x = ((e.clientX - b.left) / b.width) * W, y = ((e.clientY - b.top) / b.height) * H, id = label.mask[Math.floor(y) * W + Math.floor(x)];
    chosen = id && chosen?.id !== id ? label.list[id - 1] : null;
    tell(); later();
  });
  keepJson.addEventListener("click", () => {
    if (!label) return;
    const text = JSON.stringify(annotations()), back = JSON.parse(text);
    let wrong = 0;
    for (const a of back.annotations) { const m = unrun(a.segmentation.counts, W, H); for (let i = 0; i < m.length; i++) wrong += (m[i] === 1) !== (label.mask[i] === a.id); }
    save(`litter-${seeds.scene}-${seeds.light}.json`, new Blob([text], { type: "application/json" }));
    said.textContent = `litter-${seeds.scene}-${seeds.light}.json, ${kb(text.length)}. Read back: ${back.annotations.length} annotations, ${wrong} mask pixels different from the render.`;
  });
  keepPic.addEventListener("click", async () => { if (!label) return; const b = await pngOf(photo); save(`litter-${seeds.scene}-${seeds.light}.png`, b); said.textContent = `Saved the picture without labels, ${kb(b.size)}.`; });
  keepMask.addEventListener("click", async () => { if (!label) return; const b = await pngOf(maskCanvas(label)); save(`litter-${seeds.scene}-${seeds.light}-mask.png`, b); said.textContent = `Saved the mask, ${kb(b.size)}. One color per class; the colors are listed in the annotations.`; });

  root.append(el("style", { textContent: STYLE + CSS }), el("div", { className: "b18" },
    el("div", { className: "b18-sad" },
      el("div", {}, el("div", { className: "b18-pic" }, screen, wait), facts),
      el("div", {}, el("div", { className: "pt-card" }, el("h3", { textContent: "Labels" }), sum, rows))),
    el("div", { className: "pt-card", style: "display:grid;gap:10px" }, el("div", { className: "line" }, el("h3", { textContent: "Annotations", style: "margin:0 auto 0 0" }), mark("", "COCO-style layout"), keepJson, keepPic, keepMask), said, code),
    el("p", { className: "fine", textContent: "No detector was trained on this, so nothing here shows that such pictures help one. The class list is one way to sort the items. Pebbles and leaves are in the picture but unlabeled. The models are the ones in assets/test and assets/extra." })));
  const watch = new ResizeObserver(later);
  watch.observe(screen);
  await build(START.scene, START.light);
  return {
    update(s, key) {
      state = s;
      if (key === "scene") return build(seeds.scene + 1, seeds.light + 1).catch((e) => { if (!dead) console.error(e); });
      if (!label) return;
      if (key === "light") { seeds.light++; light = randomLight(seeds.light); litter.light(light); litter.draw(photo); tell(); }
      if (key === "most") tell();
      later();
    },
    dispose() { dead = true; later.stop(); watch.disconnect(); litter.dispose(); booth.free(); },
  };
}

const lesson = {
  id: "synthetic-ai-training-data",
  title: "Synthetic AI training data",
  intro: "A litter scene dropped by a small simulation and rendered here. Every box, mask and share hidden is counted from the render: nobody drew them.",
  look: "Start with the plain picture and find the items yourself, then turn on the boxes: which did you miss? Should something that is 90% hidden still have a label? Switch the boxes to whole items and decide which one you'd want. Make several new scenes and lights: what do they all have in common that a street wouldn't?",
  controls: [
    { key: "view", label: "Show", type: "choice", value: "boxes", options: [["picture", "Picture"], ["boxes", "Boxes"], ["mask", "Mask"]] },
    { key: "kind", label: "Boxes around", type: "choice", value: "seen", options: [["seen", "What is visible"], ["whole", "The whole item"]] },
    { key: "most", label: "Label items hidden up to", type: "range", min: 0, max: 100, step: 5, value: 90, format: (v) => `${v}%` },
    { key: "scene", label: "New scene", type: "action" },
    { key: "light", label: "New light", type: "action" },
  ],
  body,
};

const picture = once(async () => {
  const booth = makeBooth(), litter = await makeLitter(booth), r = recipe(START.scene), c = canvasOf(640, 400);
  litter.build(r, await settleScene(r), randomLight(START.light));
  litter.draw(c);
  const label = litter.label(640, 400), x = c.getContext("2d");
  for (const o of label.list) if (o.pixels && o.hidden <= 0.9) { x.lineWidth = 5; x.strokeStyle = "rgba(0,0,0,.4)"; x.strokeRect(...o.box); x.lineWidth = 3.4; x.strokeStyle = HUES[o.cls]; x.strokeRect(...o.box); }
  litter.dispose(); booth.free();
  return c.toDataURL("image/png");
});
export async function mount(stage) { mountCard(stage, await picture(), lesson); }
