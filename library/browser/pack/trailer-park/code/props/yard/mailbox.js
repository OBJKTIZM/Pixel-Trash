import { createMailbox } from '../../mailbox.js';

// mailbox: the yard's mailbox on its post, from src/mailbox.js in Trailer Park
// Simulator (copied unchanged to ../../mailbox.js). In the game it is set in the
// scene by hand, so it returns more than the pieces do; this wraps it in the same
// shape as them. Its wear came from the shared weathering layer, which the export
// leaves out.

export const meta = {
  name: 'mailbox',
  ready: true,
  size: [0.256, 1.33, 0.812], // one copy as it rests, measured for the export
  lie: 'flat',
  notes: 'The returned `mailbox` has setFlag(up) and update(dt), which swings the flag.',
  from: 'src/mailbox.js',
};

export default function makeMailbox() {
  const mailbox = createMailbox();
  return { obj: mailbox.group, groundY: 0, lie: 'flat', mailbox };
}
