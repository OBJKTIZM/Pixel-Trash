// What the page shows for an object with no spec yet, so the layout can be reviewed.
// The words say what goes in each part. Written by hand: it is the page's placeholder, not data.
// Real specs are in specs/, one file each, which build.py writes (js/specs.js reads them).
export const template = {
  isTemplate: true,
  description: 'One or two sentences: what it is, what it is for, and why it turns up in a ruined world.',
  variants: [['Standard', 'size', 'years'], ['Variant', 'size', 'years'], ['Variant', 'size', 'years'], ['Old', 'size', 'years']],
  variantNote: 'A short named list where real standard sizes exist, each with its size and years. Open and closed count as variants.',
  damage: ['Whole', 'Dented', 'Crushed', 'Broken'],
  damageNote: 'How its shape can change, and how its material gives way: crumples, tears, dents or shatters. Loose parts are listed here.',
  looks: ['New', 'Used', 'Weathered', 'Ruined'],
  looksNote: 'How its surface can change: fading, dirt, rust, soot. Which parts take their own tint.',
  mustShow: [
    'The main shape that makes it read as this object.',
    'The second thing people know it by.',
    'A detail that must show, even from a distance.',
  ],
  mustShowNote: 'Variants can override these.',
  sizes: [['Width', '—', '—'], ['Height', '—', '—'], ['Depth', '—', '—']],
  sizesNote: 'A real standard size, with its source, rounded to 1 mm, and the ranges a generator can use.',
  tags: [['Material', '—'], ['Form', '—'], ['Era', '—'], ['Found', '—'], ['Use', '—'], ['Waste', '—']],
  budget: [
    'Triangles: about —, range —',
    'Materials and texture size',
    'What goes in the mesh, and what in the texture',
    'Hero angle: turn —, tilt —',
  ],
  goesWith: ['—'],
  foundNear: ['—'],
  stillOpen: 'What is not decided yet.',
};
