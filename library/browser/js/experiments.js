// Where these show is js/catalog.js's: since 2026-12-09 (the owner's ask) each in its object's own category, and
// the takes that lost to a pick, and the models never picked, in a Review group. Below, how they came, by source.
//
// The spec-weight experiment's models, shown as objects of their own (2026-12-07, the owner's ask): for each
// object the experiment built, a bare-prompt model, an imported model (the pack's card) and a built-to-spec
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
// The pack's code (2026-12-08, the owner's ask): pack/trailer-park/ holds the same game's models as the code that
// builds them, each a file under code/ that makes its own shape and draws its own print, picking some of it by chance:
// each is built from a seed, its copies (js/models.js). pack/trailer-park/objects.json names the library object each is for. They have no category of their own:
// each shows on its object in the library, as its model where the object shows nothing else, or as a second tile
// beside it (js/catalog.js). The 21 already here as files (above, and the pack's card) are left out of the list.
//
// A sixth source, Cup detail (2026-12-08, the owner's ask): experiments/cup-detail/ builds the paper cup at four
// rungs of triangles from one generator, model.js, whose build(rung) makes each, rebuilt and never cut down. It shows
// in the library's own Paper cup, before the pack's (the owner's pick: "paper cup with slider"), with a Shape tab whose
// Triangles slider steps between the rungs, rung 3 as built. Read from results/cup.json and model.js; the pack's cup
// stays in Pack.
//
// The baselines (2026-12-24, the owner's ask): experiments/baseline/ holds a lowest-triangle version of a model that
// still looks as detailed. results/baselines.json lists them. One made from a scout model goes with that model
// (made.baseline), and one made from a probe with the library's object (js/catalog.js): the picture's switch shows
// it (js/baseline.js). One built low from the start, with no detailed model, is its object's own model.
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
const CUP = 'experiments/cup-detail/';
const BASELINE = 'experiments/baseline/';
// The small size class's triangles (library/docs/shared-lists.md), which the cup's rungs are judged against
const SMALL = { lo: 100, mid: 200, hi: 300, sizeClass: 'small' };
// [the experiment's key, the level's name, the word in an object's name]. The owner's names, 2026-12-07: the probes'
// models built from the full specs are "Built to spec". Since 2026-12-09 (the owner's ask) every model from the
// Trailer Park Simulator is "Imported", however it came over (the pack's card, once "One shot"; the pack's files;
// the pack's code), apart from the models built here, each named for how it was made.
const IMPORTED = { name: 'Imported', short: 'imported' };
const LEVELS = [['bare', 'Bare prompt', 'bare prompt'], ['card', IMPORTED.name, IMPORTED.short], ['full', 'Built to spec', 'built to spec']];

const read = (path, root = ROOT) => fetch(new URL(root + path, document.baseURI))
  .then(answer => (answer.ok ? answer.json() : null))
  .catch(() => null);

export const fileName = name => String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

export async function loadExperiment() {
  const [bare, card, full, ratings, scout, picks, pack, cup, coded, low] = await Promise.all([read('results/bare.json'), read('results/card.json'), read('results/full.json'), read('sheets/ratings.json'), read('results/scout.json', SCOUT), read('picks.json', SCOUT), read('index.json', PACK), read('results/cup.json', CUP), read('trailer-park/objects.json', PACK), read('results/baselines.json', BASELINE)]);
  const results = { bare, card, full };
  if (!bare && !card && !full && !scout && !pack && !cup && !coded && !low) return null;
  const baselines = baselinesOf(low);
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
        ...(baselines.scout[fileName(each)] ? { baseline: baselines.scout[fileName(each)] } : {}),
      })),
    });
  }
  // The owner's pack (pack/index.json): each model's files are its looks; the first look's numbers stand for it
  if (pack?.models?.length) {
    levels.push({
      key: 'pack', name: IMPORTED.name, short: IMPORTED.short,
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
  // The picks: the library object's name -> its scout model, as above, then the cup's ladder, then the pack's
  const picked = {};
  const pick = (key, chosen) => {
    const level = levels.find(each => each.key === key);
    for (const [own, name] of Object.entries(chosen || {})) {
      const made = level?.objects.find(each => each.name === name);
      if (made && !picked[own]) picked[own] = { ...made, level: key, levelName: level.name, short: level.short, picked: true };
    }
  };
  pick('scout', picks?.picks);
  const ladder = cup && cupLadder(cup);
  if (ladder && !picked['paper cup']) picked['paper cup'] = ladder;
  pick('pack', pack?.picks);
  // The pack's code, by the library object each is for (js/catalog.js places them)
  const trailerPark = (coded?.models || []).map(model => ({
    name: model.name,
    slug: fileName(model.name),
    base: model.object,   // the library object it is for, as a scout take's base
    result: model,
    rating: {},
    experiment: 'pack', level: 'pack', levelName: IMPORTED.name, short: IMPORTED.short,
    trailerPark: true,
    code: `${PACK}trailer-park/${model.file}`,
    // Each build picks its shape, colors and damage by chance: objects.json's copies are seeds that come out
    // different (2026-12-09, the owner's ask), shown as its versions, each the same every time (js/models.js)
    seed: model.copies?.[0] ?? 1,
    ...(model.copies?.length > 1 ? { looks: model.copies.map((seed, i) => ({ name: `Copy ${i + 1}`, seed, copy: true })) } : {}),
  }));
  return { levels, picked, trailerPark, baselines };
}

// The baselines by what each was made from: {scout: {folder: made}, probe: {probe: made}, alone: [made]}
function baselinesOf(low) {
  const found = { scout: {}, probe: {}, alone: [] };
  for (const [name, each] of Object.entries(low || {})) {
    const made = {
      name, slug: each.folder, result: each, detailed: each.detailed, of: each.of, rating: {},
      experiment: 'baseline', level: 'baseline', levelName: 'Baseline', short: 'baseline',
      code: `${BASELINE}${each.folder}/model.js`,   // the builders' notes are tables of measurements, so About leaves them out
    };
    if (each.of?.scout) found.scout[each.of.scout] = made;
    else if (each.of?.probe) found.probe[each.of.probe] = made;
    else found.alone.push(made);
  }
  return found;
}

// The cup's ladder (experiments/cup-detail/results/cup.json): its rungs in order, each {rung, name, sides, rings,
// triangles, parts, ...}, and rung 3 as built, as the experiment's own README calls it the sweet spot.
function cupLadder(cup) {
  const rungs = Object.values(cup).filter(each => each?.rung && !each.errors?.length).sort((a, b) => a.rung - b.rung);
  const asBuilt = rungs.find(each => each.rung === 3) || rungs.at(-1);
  if (!asBuilt) return null;
  return {
    name: 'paper cup', slug: 'paper-cup', result: asBuilt, rating: {}, picked: true,
    experiment: 'cup-detail', level: 'cup', levelName: 'Cup detail', short: 'cup detail',
    code: CUP + 'model.js', rungs, asBuilt: asBuilt.rung,
    range: { lo: SMALL.lo, hi: SMALL.hi, sizeClass: SMALL.sizeClass }, triangleRange: [SMALL.lo, SMALL.mid, SMALL.hi],
  };
}

// A ladder's rung at a step from as built (0, -1, +1...), or null past its ends
export const rungOf = (made, step = 0) => made?.rungs?.[made.rungs.findIndex(each => each.rung === made.asBuilt) + step] ?? null;

// An object made here carries `experiment`: {level, levelName, short, name (the object's), slug, result, rating}, and
// code (bare), url (the pack's card, and the pack's first look) or probe (built to spec). A pack model also has its
// looks, each {name, file, url, triangles, ...}, and its damage.
export const looksOf = object => object?.experiment?.looks || null;
// A pack model's looks are its files, and its damage the state it was made in ("Broken" for the mug).
export const modelOnlySpec = object => ({
  modelOnly: true,
  isTemplate: false,
  variants: [object.experiment.levelName],
  damage: [object.experiment.damage || 'Whole'],
  looks: object.experiment.looks?.map(look => look.name) || ['New'],
  ...(object.experiment.looks?.[0]?.copy ? { copies: true } : {}),   // the pack's code: its looks are copies (js/object.js)
  sizes: [],
  tags: [],
  facts: {},
  source: '',
  ...(object.experiment.triangleRange ? { triangleRange: object.experiment.triangleRange } : {}),   // the cup's ladder
});
