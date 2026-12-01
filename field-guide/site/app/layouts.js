/* Which layout each demo uses. Anything not listed uses "views". */
export const LAYOUTS = [
  ["views", "Views", "One to twelve windows. Click one to enlarge it."],
  ["rows", "Rows", "Labeled rows, one compared with another."],
  ["maps", "Views and maps", "3D windows with the flat textures behind them."],
  ["spec", "View and spec", "A model beside the recipe or file that made it."],
  ["picker", "Picker", "Choose from many, look at one."],
  ["scene", "Scene", "One large place to look around."],
  ["data", "Data", "Charts and totals come first."],
  ["page", "Page", "A mock page, card or poster."],
  ["steps", "Steps", "One thing after another."],
];
const PICK = {
  rows: "texel-density-standard roughness-carries-the-material uv-seams-on-hard-edges units-and-orientation allowed-operations-only standard-tangent-space golden-set-regression grayscale-value-check gameplay-metadata readable-labels mipmap-safe-detail decay-axis families-by-construction identifying-features isometric-presets litter-clusters lods-and-billboards shared-parts-library silhouette-test",
  maps: "channel-packed-textures shared-uv-layout-per-family trim-sheets-and-atlases normal-maps-from-high-poly tint-masks curvature-based-edge-wear gpu-texture-compression 2d-sprite-renders companion-ground-kit hero-angle invented-brands lineup-scene",
  spec: "spec-as-a-recipe spec-inheritance spec-is-the-source-of-truth generators-as-the-product per-asset-versions glb-master-export",
  picker: "automated-gates near-duplicate-detection engine-import-check",
  scene: "showcase-scene synthetic-ai-training-data field-collection-sets pile-generation themed-sets",
  data: "cost-tracking",
  page: "catalog-cards one-page-per-asset trash-of-the-day phone-triage photo-to-spec viewer-search-and-api",
  steps: "ci-builds spec-pull-requests blind-id-test",
};
const OF = {};
for (const [k, ids] of Object.entries(PICK)) for (const id of ids.split(" ")) OF[id] = k;
export const layoutOf = (id) => OF[id] || "views";
export const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
