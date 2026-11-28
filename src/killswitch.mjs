// killswitch.mjs — the agent stops when told to, at the next safe point.
// A file named STOP in the project root (or WATCHTOWER_STOP=1) makes the
// agent finish the item it is on, write its state, and exit cleanly (code 3).

import { access } from 'node:fs/promises';
import { constants } from 'node:fs';

export async function killSwitchActive(projectRoot) {
  if (process.env.WATCHTOWER_STOP === '1') return true;
  try {
    await access(`${projectRoot}/STOP`, constants.F_OK);
    return true;
  } catch {
    return false;
  }
}
