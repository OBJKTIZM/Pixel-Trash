// The spec-weight experiment's models, shown as objects of their own (2026-12-07, the owner's ask): for each
// object the experiment built, a bare-prompt model, a one-shot model (the pack's card) and a built-to-spec model (the probes'), beside the library's own version
// with its full spec. Read-only, from experiments/spec-weight/, which serve.mjs serves; from a plain server
// there is nothing to read, and nothing shows. Nothing is copied here, so a rerun of the experiment's
// shoot.mjs shows on the next reload.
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
        url: `${ROOT}models/${key}/${fileName(each)}.glb`,
      })),
    })),
  };
}

// An object made here carries `experiment`: {level, name, short, name of the object, slug, result, rating, url}.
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
