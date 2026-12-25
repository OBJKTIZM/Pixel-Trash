// Writes results/baselines.json: the accepted baselines, for the library browser's switch (library/browser/js/experiments.js).
// Run after a baseline is accepted: node experiments/baseline/tools/list.mjs
//
// Everything comes from sources.json and the measurements in results/. An object is left out when it has no
// model.js here (the milk carton: its probe is already the baseline). In sources.json, `baseline` names the
// accepted folder where it isn't the object's own name, as where a second take or another builder won.
//
// Each: {folder, class, of, detailed (the detailed model's triangles), triangles, sizeMm, meshes, draws, textures}. `of` is the detailed model it
// was made from: {scout: folder} or {probe, variant, state}, or null for one built low from the start.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = path => JSON.parse(readFileSync(join(here, path), 'utf8'));
const list = {}, problems = [];
for (const [name, source] of Object.entries(read('sources.json'))) {
  const folder = source.baseline ?? (source.module ? source.module.split('/').at(-2) : source.probe);
  const own = source.module?.startsWith('/experiments/baseline/');
  const plain = name.replaceAll(' ', '-');
  const at = [folder, plain].find(each => existsSync(join(here, each, 'model.js')));
  if (!at) { console.log(`${name}: no model.js here, left out`); continue; }
  const file = `results/${at}${own ? '-source' : ''}.json`;
  const measured = existsSync(join(here, file)) ? read(file).made : null;
  const made = measured?.[own ? 'source' : 'baseline'];
  if (!made) { problems.push(`${name}: no measurements in ${file}`); continue; }
  list[name] = {
    folder: at, class: source.class,
    of: own ? null : source.module ? { scout: source.module.split('/').at(-2) } : { probe: source.probe, variant: source.variant, state: source.state },
    ...(own ? {} : { detailed: measured.source.triangles }), triangles: made.triangles, sizeMm: made.sizeMm, meshes: made.meshes, draws: made.draws, textures: made.textures,
  };
}
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
writeFileSync(join(here, 'results/baselines.json'), JSON.stringify(list, null, 1) + '\n');
console.log(`${Object.keys(list).length} baselines written, ${Object.values(list).filter(each => each.of).length} with a detailed model`);
