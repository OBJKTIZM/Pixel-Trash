// The spec-weight experiment's models, shown as objects of their own (2026-12-07, the owner's ask): for each
// object the experiment built, a bare-prompt model, a one-shot model (the pack's card) and a built-to-spec
// model (the probes'), beside the library's own version with its full spec. Read-only, from
// experiments/spec-weight/: serve.mjs serves it locally, and the Pages workflow copies the files this reads
// (README, "Experiment models"). Where they aren't, nothing shows.
//
// What it reads: results/<level>.json and sheets/ratings.json here; the models themselves only when a tile
// comes near the screen or the object is opened (js/models.js): bare/<object>/model.js, models/card/<object>.glb,
// or the probe's build.js.
//
// - loadExperiment(): the experiment's data, or null: {levels: [{key, name, short, objects: [...]}]}.
// - modelOnlySpec(object): what stands in for a spec on these objects. They have no variants, damage or
//   looks to choose, so their panels are About and Export (js/about.js).
const ROOT = 'experiments/spec-weight/';
// [the experiment's key, the category's name, the word in an object's name]. The owner's names, 2026-12-07:
// the pack's card is "One shot", the probes' models built from the full specs are "Built to spec".
const LEVELS = [['bare', 'Bare prompt', 'bare prompt'], ['card', 'One shot', 'one shot'], ['full', 'Built to spec', 'built to spec']];

const read = path => fetch(new URL(ROOT + path, document.baseURI), { cache: 'no-store' })
  .then(answer => (answer.ok ? answer.json() : null))
  .catch(() => null);

export const fileName = name => String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

export async function loadExperiment() {
  const [bare, card, full, ratings] = await Promise.all([read('results/bare.json'), read('results/card.json'), read('results/full.json'), read('sheets/ratings.json')]);
  const results = { bare, card, full };
  if (!bare && !card && !full) return null;
  const order = Object.keys(bare || card || full);   // the experiment's own order
  return {
    levels: LEVELS.filter(([key]) => results[key]).map(([key, name, short]) => ({
      key, name, short,
      objects: order.filter(each => results[key][each] && !results[key][each].errors?.length).map(each => ({
        name: each,
        slug: fileName(each),
        result: results[key][each],
        rating: ratings?.models?.[`${each}|${key}`] || {},
        // Where the model comes from (js/models.js): the builder's code, the experiment's file, or the probe
        ...(key === 'bare' ? { code: `${ROOT}bare/${fileName(each)}/model.js` }
          : key === 'card' ? { url: `${ROOT}models/card/${fileName(each)}.glb` }
          : { probe: String(results[key][each].from || '').replace(/^probes\//, '') || fileName(each) }),
      })),
    })),
  };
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
