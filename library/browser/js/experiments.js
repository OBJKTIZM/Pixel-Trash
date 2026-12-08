// The spec-weight experiment's models, shown as objects of their own (2026-12-07, the owner's ask): for each
// object the experiment built, a bare-prompt model, a one-shot model (the pack's card) and a built-to-spec
// model (the probes'), beside the library's own version with its full spec. Read-only, from
// experiments/spec-weight/: serve.mjs serves it locally, and the Pages workflow copies the files this reads
// (README, "Experiment models"). Where they aren't, nothing shows.
//
// A fourth category, Scout (2026-12-07), comes from a second experiment, experiments/scout/: quick bare-prompt
// models for scouting an object before its spec. Same way: results/scout.json, and each model's own code and
// notes. Online since 2026-12-07 (the owner's go-ahead): the Pages workflow copies what this reads.
//
// The owner's picks (2026-12-07): experiments/scout/picks.json names, for objects of the library with no spec yet
// (the Litter group's), the scout model each shows in its own category. Such an object carries that model's
// `experiment`, with `picked: true`, so it draws, opens and exports like the scout's; the takes stay in Scout.
//
// A fifth, Pack (2026-12-08, the owner's ask): the owner's own Trailer Park Simulator models, copied into this
// folder's pack/ with pack/index.json listing them, so they are always here, served or not. A model with more than
// one file has them as its looks (the aerosol can's five labels). pack/index.json's picks name, for objects of the
// library that show nothing else, the pack model each shows; a scout pick comes first.
//
// What it reads: results/<level>.json and sheets/ratings.json here; the models themselves only when a tile
// comes near the screen or the object is opened (js/models.js): bare/<object>/model.js, models/card/<object>.glb,
// or the probe's build.js.
//
// - loadExperiment(): the experiment's data, or null: {levels: [{key, name, short, objects: [...]}]}.
// - modelOnlySpec(object): what stands in for a spec on these objects. They have no variants, damage or
//   looks to choose, so their panels are About and Export (js/about.js).
const ROOT = 'experiments/spec-weight/';
const SCOUT = 'experiments/scout/';
const PACK = 'pack/';
// [the experiment's key, the category's name, the word in an object's name]. The owner's names, 2026-12-07:
// the pack's card is "One shot", the probes' models built from the full specs are "Built to spec".
const LEVELS = [['bare', 'Bare prompt', 'bare prompt'], ['card', 'One shot', 'one shot'], ['full', 'Built to spec', 'built to spec']];

const read = (path, root = ROOT) => fetch(new URL(root + path, document.baseURI), { cache: 'no-store' })
  .then(answer => (answer.ok ? answer.json() : null))
  .catch(() => null);

export const fileName = name => String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

export async function loadExperiment() {
  const [bare, card, full, ratings, scout, picks, pack] = await Promise.all([read('results/bare.json'), read('results/card.json'), read('results/full.json'), read('sheets/ratings.json'), read('results/scout.json', SCOUT), read('picks.json', SCOUT), read('index.json', PACK)]);
  const results = { bare, card, full };
  if (!bare && !card && !full && !scout && !pack) return null;
  const order = Object.keys(bare || card || full || {});   // the experiment's own order
  const levels = LEVELS.filter(([key]) => results[key]).map(([key, name, short]) => ({
      key, name, short,
      objects: order.filter(each => results[key][each] && !results[key][each].errors?.length).map(each => ({
        name: each,
        slug: fileName(each),
        result: results[key][each],
        rating: ratings?.models?.[`${each}|${key}`] || {},
        experiment: 'spec-weight',
        notes: key === 'bare' ? `${ROOT}bare/${fileName(each)}/notes.md` : null,
        // Where the model comes from (js/models.js): the builder's code, the experiment's file, or the probe
        ...(key === 'bare' ? { code: `${ROOT}bare/${fileName(each)}/model.js` }
          : key === 'card' ? { url: `${ROOT}models/card/${fileName(each)}.glb` }
          : { probe: String(results[key][each].from || '').replace(/^probes\//, '') || fileName(each) }),
      })),
  }));
  // The scout experiment's models (experiments/scout/<object>/model.js and notes.md), in its own order
  if (scout) {
    levels.push({
      key: 'scout', name: 'Scout', short: 'scout',
      objects: Object.keys(scout).filter(each => scout[each] && !scout[each].failed && !scout[each].errors?.length).map(each => ({
        name: each,
        slug: fileName(each),
        result: scout[each],
        rating: ratings?.models?.[`${each}|scout`] || {},
        experiment: 'scout',
        base: each.replace(/ take \d+$/, ''),   // a repeat take ("office chair take 2") is still that object
        code: `${SCOUT}${fileName(each)}/model.js`,
        notes: `${SCOUT}${fileName(each)}/notes.md`,
      })),
    });
  }
  // The owner's pack (pack/index.json): each model's files are its looks; the first look's numbers stand for it
  if (pack?.models?.length) {
    levels.push({
      key: 'pack', name: 'Pack', short: 'pack',
      objects: pack.models.map(model => ({
        name: model.name,
        slug: fileName(model.name),
        result: model.looks[0],
        rating: {},
        experiment: 'pack',
        damage: model.damage || 'Whole',
        looks: model.looks.map(look => ({ ...look, url: PACK + look.file })),
        url: PACK + model.looks[0].file,
      })),
    });
  }
  // The picks: the library object's name -> its scout model, as above, then the pack's where no scout pick is
  const picked = {};
  for (const [key, chosen] of [['scout', picks?.picks], ['pack', pack?.picks]]) {
    const level = levels.find(each => each.key === key);
    for (const [own, name] of Object.entries(chosen || {})) {
      const made = level?.objects.find(each => each.name === name);
      if (made && !picked[own]) picked[own] = { ...made, level: key, levelName: level.name, short: level.short, picked: true };
    }
  }
  return { levels, picked };
}

// An object made here carries `experiment`: {level, levelName, short, name (the object's), slug, result, rating}, and
// code (bare), url (one shot, and the pack's first look) or probe (built to spec). A pack model also has its
// looks, each {name, file, url, triangles, ...}, and its damage.
export const looksOf = object => object?.experiment?.looks || null;
// A pack model's looks are its files, and its damage the state it was made in ("Broken" for the mug).
export const modelOnlySpec = object => ({
  modelOnly: true,
  isTemplate: false,
  variants: [object.experiment.levelName],
  damage: [object.experiment.damage || 'Whole'],
  looks: object.experiment.looks?.map(look => look.name) || ['New'],
  sizes: [],
  tags: [],
  facts: {},
  source: '',
});
