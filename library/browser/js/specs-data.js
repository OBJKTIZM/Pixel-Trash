// What the browser shows for each object's spec.
//
// Copied by hand for now, and behind the spec file: the drink can below matches an earlier draft of
// docs/specs/drink-can.md, which has since moved to the facts-block format in docs/specs/template.md.
// When that format is agreed, build.py should write this file from the spec files, as it does the catalog.
//
// Shapes: a variant is [name, size, years]; a size is [part, standard, range].

export const specs = {
  drink_can: {
    description: 'A sealed metal cylinder for one serving of soda or beer. It narrows to a rim, with a lid opened by a tab or ring, and a label printed all the way round. The most common litter in a ruined world.',
    variants: [
      ['Standard 12 oz', '66 × 122', 'Late 1990s to now'],
      ['330 ml', '66 × 115', 'Late 1990s to now'],
      ['Sleek 12 oz', '57 × 155', '2000s to now'],
      ['Tall 16 oz', '66 × 157', '1980s to now'],
      ['Slim 250 ml', '53 × 134', '1990s to now'],
      ['Stay tab', '66 × 122', 'About 1975 to 2000'],
      ['Pull ring', '66 × 122', 'About 1965 to late 1970s'],
      ['Flat top', '66 × 122', 'About 1935 to early 1960s'],
    ],
    variantNote: 'Each one sealed or opened. Sizes in mm, wide × tall.',
    damage: ['Whole', 'Dented', 'Side crushed', 'End crushed', 'Flattened', 'Torn', 'Shot'],
    damageNote: 'Aluminum crumples and tears; steel dents. Knocks land on the rim and the bottom edge. The pull ring comes off as a loose part.',
    looks: ['New', 'Used', 'Weathered', 'Ruined'],
    looksNote: 'Sun fade (reds go first), dirt, a water line, scratches to bare metal, soot. Aluminum dulls and pits; steel rusts from the seams and rims. The label, lid and tab each take their own tint.',
    mustShow: [
      'A tall plain cylinder, about 1.8 times as tall as wide, printed all the way round.',
      'A rim at the top with the lid set below it. Modern cans narrow before the rim.',
      'A tab or ring on the lid, and its opening.',
    ],
    mustShowNote: 'The flat top variant has a flat lid as wide as the body, and two punched holes when opened.',
    sizes: [
      ['Body diameter', '66', '50 to 70'],
      ['Height', '122', '85 to 160'],
      ['Neck height', '18', '0 to 20'],
      ['Lid below the rim', '6', '3 to 7'],
      ['Foot diameter', '48', '0.73 of the body'],
      ['Dome under the foot', '11 deep', '0 to 12'],
      ['Tab', '25 × 16', '22 to 25 long'],
    ],
    sizesNote: 'The standard 12 oz can, from a can maker’s spec sheet. The generator can make any can inside the ranges.',
    tags: [
      ['Material', 'Aluminum; steel on the old variants'],
      ['Form', 'Spun'],
      ['Era', 'About 1935 to now'],
      ['Found', 'Roadside, ditch, parking lot, campsite, kitchen, bar, beach, junkyard'],
      ['Use', 'Drinking'],
      ['Waste', 'Household recycling'],
    ],
    budget: [
      'About 150 triangles, 100 to 250; damaged up to twice that',
      'One material and one 512 × 512 texture, the label on the top half',
      'Body, neck, rim, sunken lid, foot and tab in the mesh; anything smaller in the texture',
      'Hero angle: turn 20, tilt 30',
    ],
    goesWith: ['six-pack ring', 'can carton'],
    foundNear: ['cooler', 'filled trash bag', 'beer bottle', 'cigarette butt'],
    triangleRange: [100, 150, 250],   // fewest, standard, most
    stillOpen: 'Side count, the dates of the old variants, which era is “now”, and whether labels are their own axis.',
  },
};

// What every spec holds, shown for objects with no spec yet so the layout can be reviewed.
// The words say what goes in each part.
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
