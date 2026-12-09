import { createTrashCan } from '../../trashcan.js';

// trash can: the yard's dented steel can, from src/trashcan.js in Trailer Park
// Simulator (copied unchanged to ../../trashcan.js). In the game it is set in the
// scene by hand rather than tossed about, so it returns more than the pieces do;
// this wraps it in the same shape as them. Its own crust under the rim and runs
// down the side are part of it (setGrime); the rest of its wear came from the
// shared weathering layer, which the export leaves out.

export const meta = {
  name: 'trash can',
  ready: true,
  size: [1.238, 0.963, 0.931], // one copy as it rests, measured for the export
  lie: 'flat',
  notes: 'The lid leans open against its side; createTrashCan({ lidAngle }) turns where. The returned `can` has setGrime(0..1), setFill(height) and update(dt) for the rubbish inside.',
  from: 'src/trashcan.js',
};

export default function makeTrashCan(options) {
  const can = createTrashCan(options);
  can.setFill(can.height * 0.7);
  can.update(1);
  return { obj: can.group, groundY: 0, lie: 'flat', can };
}
