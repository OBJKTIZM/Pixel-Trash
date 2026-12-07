// Runs one probe in headless Chrome: saves results.json and the screenshots in probes/<object>/.
// Usage: node field-guide/probes/tools/run.mjs drink-can      (run read-spec.mjs first)
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { start, root } from "../../tools/chrome.mjs";

const object = process.argv[2];
if (!object) { console.error("Name the object, like: drink-can"); process.exit(1); }
const dir = join(root, "probes", object), shots = join(dir, "shots");
mkdirSync(shots, { recursive: true });

const c = await start();
try {
  await c.view(1920, 1080);
  await c.call("Page.navigate", { url: `http://localhost:${c.port}/probes/tools/probe.html?object=${object}` });
  if (!(await c.until("window.probe && window.probe.ready", 30))) throw new Error(`the probe page didn't start: ${c.errors.join("; ")}`);

  const results = await c.ev("window.probe.results()");
  const variants = [...new Set(results.models.map((m) => m.variant))];
  const statesOf = (v) => [...new Set(results.models.filter((m) => m.variant === v).map((m) => m.state))];   // a variant may have its own states
  const first = variants[0], damage = results.damaged[0]?.damage;
  const shot = async (name, opts, clip) => {
    const info = await c.ev(`window.probe.show(${JSON.stringify(opts)})`);
    await c.shot(join(shots, `${name}.png`), clip ? { clip: { ...clip, scale: 1 } } : {});
    return info;
  };
  const centre = (w, h) => ({ x: (1920 - w) / 2, y: (1080 - h) / 2, width: w, height: h });

  results.views = {
    sheet: await shot("sheet", { view: "sheet" }),
    sheetDamaged: damage ? await shot("sheet-damaged", { view: "sheet", rows: [{ damage }] }) : null,
    ends: results.ends.list.length ? await shot("ends", { view: "ends" }) : null,   // each ranged size at its low end (front) and high end (back)
  };
  // Every variant is in the sheets. Single views are kept only for the first variant and for variants the build knew by name.
  const slug = (t) => t.replace(/\W+/g, "-");
  const showcase = await c.ev("window.probe.showcase");   // an object may name the variants worth a single view
  const own = [...new Set([first, ...(showcase || results.models.filter((m) => m.named.length).map((m) => m.variant))])];
  for (const v of own) for (const s of statesOf(v)) {
    await shot(`hero-${slug(v)}-${slug(s)}`, { variant: v, state: s }, centre(900, 900));
    await shot(`top-${slug(v)}-${slug(s)}`, { variant: v, state: s, tilt: 60 }, centre(900, 900));   // the top from higher up
  }
  // Each pick option that isn't the variant's own: a hero shot, named by the option
  for (const x of results.picked.filter((x, i, all) => all.findIndex((y) => y.pick === x.pick && y.option === x.option && y.state === x.state) === i))
    await shot(`hero-${slug(x.variant)}-${slug(x.state)}-${slug(x.option)}`, { variant: x.variant, state: x.state, options: { picks: { [x.pick]: x.option } } }, centre(900, 900));
  // Each curve a drag can move (map part 6), at both ends of its limits: straight, then as far out as a drag goes (about 0.8)
  for (const id of results.models[0].outline?.curves || []) for (const [end, out] of [["straight", 0], ["round", results.models[0].outline.curveMax?.[id] ?? 1]])
    await shot(`curve-${slug(first)}-${slug(id)}-${end}`, { variant: first, options: { curves: { [id]: { out, up: 0.5 } } } }, centre(900, 900));
  for (const d of [...new Set(results.damaged.map((x) => x.damage))]) await shot(`hero-${slug(first)}-${slug(d)}`, { variant: first, damage: d }, centre(900, 900));   // every damage the probe builds
  // The judging distance and 10 m: a crop of the full 1920 by 1080 frame, at its real pixel size.
  results.views.near = await shot("near", { variant: first, view: "near" }, centre(480, 360));
  results.views.far = await shot("far-10m", { variant: first, view: "far" }, centre(160, 120));
  const tex = await c.ev(`window.probe.texture(${JSON.stringify({ variant: first, state: statesOf(first).at(-1) })})`);
  writeFileSync(join(shots, "texture.png"), Buffer.from(tex.split(",")[1], "base64"));

  results.errors = c.errors;
  writeFileSync(join(dir, "results.json"), JSON.stringify(results, null, 2) + "\n");
  const pass = (k) => results.models.filter((m) => m[k]).length;
  console.log(`${object}: ${results.models.length} models, range ends broken ${results.ends.list.filter((e) => e.problems.length).length} of ${results.ends.list.length}${results.ends.anchor.length ? ` (and ${results.ends.anchor.length} problems with no size moved)` : ""}, triangles pass ${pass("trianglesPass")}${results.models.filter((m) => m.under).length ? ` (${results.models.filter((m) => m.under).length} under)` : ""}, ${results.damaged.length} damaged${results.damaged.filter((m) => !m.trianglesPass).length ? ` (${results.damaged.filter((m) => !m.trianglesPass).length} over the damaged top)` : ""}, ${results.picked.length} pick builds (triangles pass ${results.picked.filter((m) => m.trianglesPass).length}${results.notOffered?.length ? `, ${results.notOffered.length} options no variant offers` : ""}), ranges broken ${results.ranges.broken} of ${results.ranges.tested}, named parts pass ${[...results.models, ...results.picked, ...results.damaged].filter((m) => m.namedParts?.pass).length} of ${results.models.length + results.picked.length + results.damaged.length}, outline points ${(() => { const o = results.models.map((m) => m.outline); return o[0]?.pass === null ? "none (recipe)" : `pass ${o.filter((x) => x.pass).length} of ${o.length}, ${o[0].points} points, ${o[0].dragged} dragged`; })()}, triangle steps ${(() => { const o = results.models.map((m) => m.steps); return o[0]?.pass === null ? "none" : `pass ${o.filter((x) => x.pass).length} of ${o.length}, ${o[0].lowest} to ${o[0].highest} in ${o[0].steps.length} steps (${o[0].inRange} in range${o[0].under ? `, ${o[0].under} under` : ""})`; })()}${(() => { const o = [...results.models, ...results.picked].filter((m) => m.slides); return o.length ? `, slides pass ${o.filter((m) => !m.slides.problems.length).length} of ${o.length}` : ""; })()}, errors ${c.errors.length}`);
} finally { c.stop(); }
