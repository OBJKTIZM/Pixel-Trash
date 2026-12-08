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
// What it reads: results/<level>.json and sheets/ratings.json here; the models themselves only when a tile
// comes near the screen or the object is opened (js/models.js): bare/<object>/model.js, models/card/<object>.glb,
// or the probe's build.js.
//
// - loadExperiment(): the experiment's data, or null: {levels: [{key, name, short, objects: [...]}]}.
// - modelOnlySpec(object): what stands in for a spec on these objects. They have no variants, damage or
//   looks to choose, so their panels are About and Export (js/about.js).
const ROOT = 'experiments/spec-weight/';
const SCOUT = 'experiments/scout/';
// [the experiment's key, the category's name, the word in an object's name]. The owner's names, 2026-12-07:
// the pack's card is "One shot", the probes' models built from the full specs are "Built to spec".
const LEVELS = [['bare', 'Bare prompt', 'bare prompt'], ['card', 'One shot', 'one shot'], ['full', 'Built to spec', 'built to spec']];

const read = (path, root = ROOT) => fetch(new URL(root + path, document.baseURI), { cache: 'no-store' })
  .then(answer => (answer.ok ? answer.json() : null))
  .catch(() => null);

export const fileName = name => String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

export async function loadExperiment() {
  const [bare, card, full, ratings, scout, picks] = await Promise.all([read('results/bare.json'), read('results/card.json'), read('results/full.json'), read('sheets/ratings.json'), read('results/scout.json', SCOUT), read('picks.json', SCOUT)]);
  const results = { bare, card, full };
  if (!bare && !card && !full && !scout) return null;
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
  // The picks: the library object's name -> its scout model, as above
  const scoutLevel = levels.find(level => level.key === 'scout');
  const picked = {};
  for (const [own, take] of Object.entries(picks?.picks || {})) {
    const made = scoutLevel?.objects.find(each => each.name === take);
    if (made) picked[own] = { ...made, level: 'scout', levelName: scoutLevel.name, short: scoutLevel.short, picked: true };
  }
  return { levels, picked };
}

// An object made here carries `experiment`: {level, levelName, short, name (the object's), slug, result, rating}, and
// code (bare), url (one shot) or probe (built to spec).
export const modelOnlySpec = object => ({
  modelOnly: true,
  isTemplate: false,
  variants: [object.experiment.levelName],
  damage: ['Whole'],
  looks: ['New'],
  sizes: [],
  tags: [],
  facts: {},
  source: '',
});
