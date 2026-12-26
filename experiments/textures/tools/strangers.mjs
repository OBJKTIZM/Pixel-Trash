// How much of each stranger object is left plain, slightly changed and covered: the original and the kit's version.
//   node experiments/textures/tools/strangers.mjs        writes results/strangers.json
//   node experiments/textures/tools/strangers.mjs 2      the second four objects, results/strangers-2.json
// It reads the colour at the same 6,000 points of the surface, clean and worn. Plain: the colour moved less than 0.05 on the
// OKLab scale (the wear survey's limit). Slight: 0.05 to 0.10. Covered: more. Strength is the average colour strength, worn.
import { writeFileSync } from "node:fs";
import { open } from "./headless.mjs";
import { lab, apart, strength, mean } from "./oklab.mjs";

const kit = (o) => `/experiments/textures/${o}/model.js`, tiers = (o) => `/experiments/tiers/${o}/model.js`;
// The original drum can't be built clean, so it is held against the kit's clean drum, which has the same shape and paint.
const FIRST = {
  "oil-drum": { original: ["/experiments/spec-weight/bare/oil-drum/model.js", []], clean: [kit("oil-drum"), ["lowest", { age: 0 }]] },
  "toaster": { original: [tiers("toaster"), ["lowest"]], clean: [tiers("toaster"), ["lowest", { clean: true }]] },
  "milk-carton": { original: [tiers("milk-carton"), ["lowest"]], clean: [tiers("milk-carton"), ["lowest", { clean: true }]] },
};
// The tire, bottle and crate can't be built clean either.
const SECOND = {
  "car-tire": { original: ["/experiments/spec-weight/bare/car-tire/model.js", []], clean: [kit("car-tire"), ["lowest", { age: 0 }]] },
  "teddy-bear": { original: [tiers("teddy-bear"), ["lowest"]], clean: [tiers("teddy-bear"), ["lowest", { clean: true }]] },
  "wine-bottle": { original: ["/experiments/scout/wine-bottle/model.js", []], clean: [kit("wine-bottle"), ["lowest", { age: 0 }]] },
  "wood-crate": { original: ["/experiments/scout/wood-crate/model.js", []], clean: [kit("wood-crate"), ["lowest", { age: 0 }]] },
};
const two = process.argv[2] === "2", OBJECTS = two ? SECOND : FIRST;
const page = await open("/experiments/textures/tools/colour-stage.html", "window.colour?.ready"), out = {};
const read = async ([module, args]) => { const r = JSON.parse(await page.evaluate(`window.colour.measure(${JSON.stringify(module)}, ${JSON.stringify(args)}, true).then(JSON.stringify)`)), b = Buffer.from(r.rgb, "base64"); return new Map(r.kept.map((k, i) => [k, lab([b[3 * i], b[3 * i + 1], b[3 * i + 2]])])); };
const share = (clean, worn) => {
  const both = [...clean.keys()].filter((k) => worn.has(k)); if (both.length < 5500) throw new Error("not the same points");   // a chipped print shows fewer
  const d = both.map((k) => apart(clean.get(k), worn.get(k)) / 100), part = (f) => +(d.filter(f).length / d.length).toFixed(3);
  return { plain: part((v) => v < 0.05), slight: part((v) => v >= 0.05 && v < 0.1), covered: part((v) => v >= 0.1), strength: +mean([...worn.values()].map(strength)).toFixed(1) };
};
for (const [name, { original, clean }] of Object.entries(OBJECTS)) {
  const mine = await read([kit(name), ["lowest", { age: 0 }]]), base = await read(clean);
  out[name] = { original: share(base, await read(original)), kit: share(mine, await read([kit(name), ["lowest"]])), "kit, half age": share(mine, await read([kit(name), ["lowest", { age: 0.5 }]])), "clean kit against clean original": clean[0] === kit(name) ? null : share(base, mine) };
  console.log(name); console.table(out[name]);
}
page.stop(); writeFileSync(new URL(`../results/strangers${two ? "-2" : ""}.json`, import.meta.url), JSON.stringify(out, null, 1) + "\n"); process.exit(0);
