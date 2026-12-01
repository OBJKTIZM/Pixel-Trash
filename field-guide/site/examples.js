/* Example registry for the Field Guide.
   Each entry mounts a live example into a card's stage (the 16:10 area at the top of the card).

   window.EXAMPLES["card-id"] = (stage) => { ... };

   - "card-id" is the slug of the card title (each card title links to #card-id).
   - `stage` is an empty, position:relative element.
   - Registered cards count toward "built" in the side panel.
   - Each 3D example is a module in site/examples/<card-id>.js that exports mount(stage).
     Add its id to the list at the bottom. See docs/building-examples.md.
   - Use the shared test assets in assets/test/ (see docs/test-assets.md) so every card
     compares the same objects.
   - Modules and models only load through the local server: node tools/serve.mjs */
window.EXAMPLES = window.EXAMPLES || {};
{
  // Examples load when their card comes near the screen, one at a time.
  let queue = Promise.resolve();
  const load = (id, stage) => {
    queue = queue.then(() => stage.isConnected && import(`./examples/${id}.js`).then((m) => m.mount(stage))).catch((err) => {
      console.error(err);
      const note = document.createElement("p");
      note.className = "pt-offline";
      note.textContent = location.protocol === "file:" ? "Run node tools/serve.mjs to see this example" : "This example couldn't load";
      stage.prepend(note);
    });
  };
  const near = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      near.unobserve(target);
      load(target.dataset.example, target);
    }
  }, { rootMargin: "400px" });
  const lesson = (id) => {
    window.EXAMPLES[id] = (stage) => { stage.dataset.example = id; near.observe(stage); };
  };
  for (const id of [
    "segment-counts", "hard-and-soft-edges", "single-chamfer-bevels", "triangle-budgets-by-size",
    "silhouette-first", "count-vertices-not-triangles", "no-sliver-triangles", "no-hidden-faces",
    "generators-not-one-offs", "spec-as-a-recipe", "seeded-and-deterministic", "trash-builder",
    "texel-density-standard", "roughness-carries-the-material", "pbr-material-library", "mipmap-safe-detail",
    "cutout-planes", "double-sided-planes", "wind-mask", "deformable-variant", "grounding-details",
    "families-by-construction", "shared-parts-library", "identifying-features", "golden-set", "easiest-families-first",
    "normal-maps-from-high-poly", "standard-tangent-space", "detail-split-rule", "channel-packed-textures", "curvature-based-edge-wear", "baked-ambient-occlusion",
    "spec-inheritance", "spec-is-the-source-of-truth", "spec-evolution", "generators-as-the-product", "per-asset-versions",
    "trim-sheets-and-atlases", "shared-uv-layout-per-family", "uv-seams-on-hard-edges", "tint-masks", "decals", "invented-brands",
    "damage-post-pass", "material-based-damage", "damage-where-it-happens", "decay-axis", "states-and-pieces",
    "era-as-a-parameter", "era-accurate-details", "litter-clusters", "companion-ground-kit", "lods-and-billboards",
    "allowed-operations-only", "units-and-orientation", "material-budget-per-item", "readable-labels", "shared-materials",
    "silhouette-test", "blind-id-test", "photo-match-test", "grayscale-value-check", "lighting-rigs", "golden-set-regression",
    "salvage-graph", "attach-points", "automated-gates", "near-duplicate-detection", "compressed-meshes", "gpu-texture-compression",
    "collision-proxies", "gameplay-metadata", "weight-distribution", "rest-poses", "containers", "pile-generation",
    "turntable-thumbnails", "hero-angle", "glb-master-export", "engine-import-check", "2d-sprite-renders", "isometric-presets",
    "lineup-scene", "coverage-tracking", "phone-triage", "cost-tracking", "ci-builds", "spec-pull-requests",
    "photo-to-spec", "real-world-dimensions", "field-collection-sets", "catalog-cards", "themed-sets", "viewer-search-and-api", "one-page-per-asset", "synthetic-ai-training-data", "showcase-scene", "trash-of-the-day",
  ]) lesson(id);
}
