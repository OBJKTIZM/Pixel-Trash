// Reads one library spec's facts block into probes/<object>/spec.json, so a probe builds from the spec and nothing else.
// Also records the commit the spec was read at, whether it had unsaved changes, and the size class the library's check works out.
// Usage: node field-guide/probes/tools/read-spec.mjs drink-can      (needs python3 with PyYAML, like the library's check)
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const object = process.argv[2];
if (!object) { console.error("Name the object, like: drink-can"); process.exit(1); }
const repo = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const specPath = `library/docs/specs/${object}.md`;
const run = (cmd, args) => execFileSync(cmd, args, { cwd: repo, encoding: "utf8" });

const facts = JSON.parse(run("python3", ["-c", `
import json, sys, yaml
text = open(sys.argv[1]).read()
block = text.split("---")[1]
print(json.dumps(yaml.safe_load(block)))`, specPath]));

// The size class per variant, as the library's check works it out, so a probe never disagrees with the library.
// It exits with 1 when any spec has a problem, often another session's unfinished spec, so read its output either way.
let checkOut;
try { checkOut = run("python3", ["library/tools/check.py"]); } catch (e) { checkOut = e.stdout || ""; }
const classes = {};
let inSpec = false;
for (const line of checkOut.split("\n")) {
  if (/^\S.*\.md:/.test(line)) inSpec = line.startsWith(`${object}.md:`);
  else if (inSpec) { const m = line.match(/^\s+(.+?): (\w+) \((\d+) mm\)/); if (m) classes[m[1]] = { class: m[2], longest: Number(m[3]) }; }
}

// The size class table and the hero angle, read from the shared lists rather than copied by hand.
const sharedText = readFileSync(join(repo, "library/docs/shared-lists.md"), "utf8");
const classSection = sharedText.split("## Size classes")[1].split("\n## ")[0];
const num = (s) => (s.match(/[\d,.]+/g) || []).map((x) => Number(x.replace(/,/g, "")));
const classTable = {};
for (const row of classSection.split("\n").filter((l) => l.startsWith("|")).slice(2)) {
  const [name, , tris, tex, sides, judged] = row.split("|").slice(1, -1).map((c) => c.trim());
  classTable[name.toLowerCase()] = { triangles: num(tris), texture: num(tex)[0] ?? null, sides: num(sides), judgedAt: num(judged).at(-1) ?? null, text: { tris, tex, sides, judged } };
}
const hero = classSection.match(/turn (\d+), tilt (\d+)/);
const damageFactor = /[Dd]amaged models may use up to twice|twice the triangles/.test(classSection) ? 2 : 1;
const glassText = sharedText.match(/glass object may use ([\d.]+) times its class's triangles/);   // the glass allowance, for the inside
const glassFactor = glassText ? Number(glassText[1]) : 1;

const clean = (path) => run("git", ["status", "--porcelain", "--", path]).trim() === "";
const shared = ["library/docs/shared-lists.md", "library/docs/builder-notes.md", "library/docs/map.md", "library/docs/specs/template.md"];
const out = {
  spec: specPath,
  status: facts.status,
  read: new Date().toISOString().slice(0, 10),
  head: run("git", ["rev-parse", "--short", "HEAD"]).trim(),
  specCommit: run("git", ["log", "-1", "--format=%h", "--", specPath]).trim(),
  specSaved: clean(specPath),
  sharedSaved: Object.fromEntries(shared.map((p) => [p, clean(p)])),
  classes,
  shared: { classTable, hero: hero ? { turn: Number(hero[1]), tilt: Number(hero[2]) } : null, damageFactor, glassFactor },
  facts,
};
mkdirSync(join(repo, "field-guide/probes", object), { recursive: true });
writeFileSync(join(repo, "field-guide/probes", object, "spec.json"), JSON.stringify(out, null, 2) + "\n");
console.log(`${object}: ${facts.status}, spec at ${out.specCommit}${out.specSaved ? "" : " (unsaved changes)"}, ${Object.keys(classes).length} variants`);
