/* Synthetic AI training data: a rendered litter scene whose boxes, masks and hidden shares are counted from the render itself. */
import { el, makeBooth } from "../../app/booth.js";
import { makeZoom, zoomGestures } from "../../app/zoom.js";
import { TEXT, canvasOf, kb, num, oncePerFrame, pngOf, save } from "../../examples/lib/b18-kit.js";
import { CLASSES, HUES, makeLitter, randomLight, recipe, runs, settleScene, unrun } from "../../examples/lib/b18-scene.js";

const W = 1280, H = 800, START = { scene: 4, light: 7 };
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

// The lines of a card: two columns, or one where the card is narrow.
const facts = (rows) => (innerWidth > 760 ? el("dl", {}, ...rows.flatMap(([a, b]) => [el("dt", {}, a), el("dd", {}, b)])) : el("div", {}, ...rows.map(([a, b]) => el("div", {}, a ? `${a}: ${b}` : b))));

export default {
  title: "Synthetic AI training data",
  intro: "A litter scene dropped by a small simulation and rendered here. Every box, mask and share hidden is counted from the render: nobody drew them.",
  sample: "Rendered, not a photograph. No detector was trained on it",
  about: "A rendered scene knows what is where, so boxes, masks and how much of each item is hidden can be counted instead of drawn by hand. That gives labeled pictures for teaching a program to spot litter. How hidden an item can be and still get a label is a choice, and rendered scenes share habits a real street doesn't have.",
  notes: "No detector was trained on this, so nothing here shows that such pictures help one. The class list is one way to sort the items. Pebbles and leaves are in the picture but unlabeled. \"Cut\" means the frame cuts an item off: hidden then counts only the part inside. The box check compares the box from counted pixels with the box from projected vertices, for items nothing covers. Annotations are saved in a COCO-style layout, and read back against the render. The models are the ones in assets/test and assets/extra.",
  tools: [
    { key: "view", label: "Show", type: "choice", value: "boxes", options: [["picture", "Picture"], ["boxes", "Boxes"], ["mask", "Mask"]] },
    { key: "kind", label: "Boxes around", type: "choice", value: "seen", options: [["seen", "What is visible"], ["whole", "The whole item"]] },
    { key: "most", label: "Hidden at most", type: "slider", min: 0, max: 100, step: 5, value: 90, format: (v) => `${v}%` },
    { key: "next", label: "Next item", type: "action" },
    { key: "scene", label: "New scene", type: "action" },
    { key: "light", label: "New light", type: "action" },
    { key: "json", label: "Save annotations", type: "action" },
    { key: "png", label: "Save picture", type: "action" },
    { key: "mask", label: "Save mask", type: "action" },
  ],
  async start(state, kit) {
    const booth = makeBooth(), litter = await makeLitter(booth), photo = canvasOf(W, H), screen = el("canvas", { ariaLabel: "The rendered scene with its labels" }), zoom = makeZoom();
    let seeds = { ...START }, r = null, light = null, label = null, masked = null, chosen = null, card = null, busy = "", job = 0;
    screen.setAttribute("role", "img");
    screen.style.cssText = "cursor:pointer;touch-action:pan-y";

    const kept = () => label.list.filter((o) => o.pixels && Math.round(o.hidden * 100) <= state.most);
    const boxOf = (o) => (state.kind === "whole" ? o.full : o.box).map((v) => Math.round(v * 10) / 10);
    const ordered = () => [...label.list].sort((a, b) => b.pixels - a.pixels);
    // Where the picture is on the canvas, whole and centered (at the top where it is tall), then zoomed: its left, top and size of one picture pixel
    const placed = (w, h) => { const k = Math.min(w / W, h / H), px = ((w - W * k) / 2 / w - zoom.x) * zoom.z * w + w / 2, py = ((w < h ? 0 : (h - H * k) / 2 / h) - zoom.y) * zoom.z * h + h / 2; return [px, py, k * zoom.z]; };
    function paint() {
      const dpr = Math.min(2, devicePixelRatio || 1), w = Math.round(screen.clientWidth * dpr), h = Math.round(screen.clientHeight * dpr);
      if (!w || !h || !label) return;
      if (screen.width !== w || screen.height !== h) { screen.width = w; screen.height = h; }
      const x = screen.getContext("2d"), [px, py, k] = placed(w, h);
      x.clearRect(0, 0, w, h);
      x.imageSmoothingEnabled = state.view !== "mask" && k < 4 * dpr;
      x.imageSmoothingQuality = "high";
      x.drawImage(state.view === "mask" ? (masked ??= maskCanvas(label, true)) : photo, px, py, W * k, H * k);
      const list = state.view === "boxes" ? kept() : [];
      if (chosen?.pixels && !list.includes(chosen)) list.push(chosen);
      const scale = w / W, onto = ([a, b, c, d]) => [px + a * k, py + b * k, c * k, d * k].map((v) => v / scale);
      const boxes = list.map((o) => ({ o, box: onto(boxOf(o)) })).filter(({ box: [a, b, c, d] }) => a < W && a + c > 0 && b * scale < h && (b + d) * scale > 0);
      drawLabels(screen, label, boxes, chosen, screen.clientWidth < 600);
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
    function choose(o) {
      chosen = o;
      card = null;
      if (o) {
        const at = (box) => (box ? box.map((v) => num(v)).join(", ") : "none");
        card = el("div", {}, el("b", {}, `${CLASSES[o.cls]}, item ${o.id}`), kept().includes(o) ? "Labeled" : o.pixels ? "Left out: too hidden" : "Left out: not visible",
          facts([["Hidden", hiddenText(o)], ["Pixels seen", num(o.pixels)], ["Pixels on its own", num(o.all)], ["Box", at(o.box)], ["Whole box", at(o.full)], ["Cut by the frame", o.cut ? "yes" : "no"], ["Mask", o.pixels ? `${num(runs(label.mask, W, H, o.id).length)} run lengths` : "none"]]));
      }
      kit.refresh();
      later();
    }
    function render() { litter.draw(photo); label = litter.label(W, H); masked = null; choose(null); }
    async function build(scene, lit) {
      const mine = ++job;
      busy = "Dropping the items…";
      kit.refresh();
      const next = recipe(scene), run = await settleScene(next);
      if (mine !== job) return;
      seeds = { scene, light: lit }; r = next; light = randomLight(lit);
      litter.build(r, run, light);
      busy = "";
      Object.assign(zoom, makeZoom());
      render();
    }
    const clamp = (v) => Math.min(1 - 0.5 / zoom.z, Math.max(0.5 / zoom.z, v));
    zoomGestures(screen, zoom, {
      cellAt: () => screen.getBoundingClientRect(), changed: later,
      turn(dx, dy) {
        if (zoom.z === 1) return;
        const b = screen.getBoundingClientRect(), k = 100 * Math.sqrt(zoom.z) / zoom.z;
        zoom.x = clamp(zoom.x - dx * k / b.width); zoom.y = clamp(zoom.y - dy * k / b.height);
        later();
      },
      tap(e) {
        if (!label) return;
        const b = screen.getBoundingClientRect(), [px, py, k] = placed(b.width, b.height), x = Math.floor((e.clientX - b.left - px) / k), y = Math.floor((e.clientY - b.top - py) / k), id = x >= 0 && x < W && y >= 0 && y < H ? label.mask[y * W + x] : 0;
        choose(id && chosen?.id !== id ? label.list[id - 1] : null);
      },
    });
    async function keep(key) {
      const name = `litter-${seeds.scene}-${seeds.light}`;
      if (key === "json") {
        const text = JSON.stringify(annotations()), back = JSON.parse(text);
        let wrong = 0;
        for (const a of back.annotations) { const m = unrun(a.segmentation.counts, W, H); for (let i = 0; i < m.length; i++) wrong += (m[i] === 1) !== (label.mask[i] === a.id); }
        save(`${name}.json`, new Blob([text], { type: "application/json" }));
        kit.say(`${name}.json, ${kb(text.length)}. Read back: ${back.annotations.length} annotations, ${wrong} mask pixels different from the render.`);
      } else if (key === "png") { const b = await pngOf(photo); save(`${name}.png`, b); kit.say(`Saved the picture without labels, ${kb(b.size)}.`); }
      else { const b = await pngOf(maskCanvas(label)); save(`${name}-mask.png`, b); kit.say(`Saved the mask, ${kb(b.size)}. One color per class; the colors are listed in the annotations.`); }
    }
    await build(START.scene, START.light);
    return {
      mount(box) { box.append(screen); new ResizeObserver(later).observe(screen); },
      tags: () => [busy],
      card: () => card,
      numbers() {
        const list = kept(), out = label.list.length - list.length, a = label.agree;
        const colors = [...new Set(list.map((o) => o.cls))].sort((p, q) => p - q);
        return [
          ["Labels", `${list.length} in ${colors.length} classes`], ["Left out", num(out)], ["Picture", `${W} × ${H}`],
          ["Extra renders", `${label.list.length + 1}, in ${num(label.ms)} ms`],
          ["Box check", a.items ? `${a.items} item${a.items === 1 ? "" : "s"}, ${num(a.off, 1)} px at most` : "none uncovered"],
          [`Scene ${seeds.scene}`, `on ${r.ground}`], [`Light ${seeds.light}`, `${light.kind}, ${light.height}° high`],
          ["Colors", el("span", {}, ...colors.flatMap((c) => [el("span", { style: `color:${HUES[c]}` }, "■"), `\u00a0${CLASSES[c].replace(" ", "\u00a0")}  `]))],
        ];
      },
      table: () => ({ head: ["Item", "Pixels", "Hidden", "Label"], rows: ordered().map((o) => [CLASSES[o.cls], num(o.pixels), `${hiddenText(o)}${o.cut && o.pixels ? ", cut" : ""}`, kept().includes(o) ? "yes" : "left out"]) }),
      update(key) {
        if (key === "scene") return void build(seeds.scene + 1, seeds.light + 1).catch((e) => console.error(e));
        if (key === "light") { seeds.light++; light = randomLight(seeds.light); litter.light(light); litter.draw(photo); }
        if (key === "most" && chosen) choose(chosen);
        if (key === "next") { const l = ordered(); choose(l[(l.indexOf(chosen) + 1) % l.length]); }
        if (["json", "png", "mask"].includes(key)) keep(key);
        later();
      },
    };
  },
};
