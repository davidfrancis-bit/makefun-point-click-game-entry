// The screenshot scenes behind ?shot=cover|puzzle|dialogue|ending. Each one plays
// the real rules forward from a fresh game — the same clicks a player would make,
// run instantly — so the frame is what a short game really looks like, and the
// same shot always gives the same frame. Every shot shows the full game at its
// best: the painted scene, Maren, the glowing hotspots, a dialogue line, and an
// inventory strip holding two objects.
import { SCENES } from './config.js';
import { selectItem } from './inventory.js';
import { clickHotspot, createGame, say } from './world.js';

/** The fixed clock each shot is painted at, so waves and pulses never vary. */
const SHOT_TIME = 12.5;

/** Walk the real path: cottage, take the oil can and the matches, back outside. */
function gatherLampKit(state) {
  clickHotspot(state, 'cottageDoor', true);
  clickHotspot(state, 'oilCan', true);
  clickHotspot(state, 'matchesBox', true);
  clickHotspot(state, 'cottageExit', true);
}

/** Walk the real path: dock, take a fish, trade it to Pip for the brass key. */
function tradeForKey(state) {
  clickHotspot(state, 'dockPath', true);
  clickHotspot(state, 'bucket', true);
  clickHotspot(state, 'dockExit', true);
  selectItem(state.inventory, 'fish');
  clickHotspot(state, 'gull', true);
}

/** Play the whole story through to the lit lamp, the way a player would. */
function playToTheEnd(state) {
  tradeForKey(state);
  gatherLampKit(state);
  selectItem(state.inventory, 'key');
  clickHotspot(state, 'lighthouseDoor', true);
  selectItem(state.inventory, 'oil');
  clickHotspot(state, 'lamp', true);
  selectItem(state.inventory, 'matches');
  clickHotspot(state, 'lamp', true);
}

/**
 * Set `state` to the named scene and return the screen to draw over it. The
 * ending is staged on the play screen, not the win overlay, so the lit lamp
 * itself — the payoff of the whole game — stays visible in the frame.
 */
export function stageShot(name, state) {
  const fresh = createGame();
  Object.assign(state, fresh);
  state.flags.started = true;
  if (name === 'puzzle') {
    clickHotspot(state, 'dockPath', true);
    clickHotspot(state, 'bucket', true);
    clickHotspot(state, 'dockExit', true);
    clickHotspot(state, 'cottageDoor', true);
    clickHotspot(state, 'oilCan', true);
    say(state, 'Maren', 'The oil can, full to the brim. The lamp will drink well tonight.');
  } else if (name === 'dialogue') {
    tradeForKey(state);
    gatherLampKit(state);
    clickHotspot(state, 'dockPath', true);
    clickHotspot(state, 'ghost', true);
  } else if (name === 'ending') {
    playToTheEnd(state);
    // Step aside so the lit lamp itself is the picture, not Maren's back.
    state.player.x = 520;
    state.player.facing = 1;
    say(state, 'Maren', 'The lamp blooms gold across the black water. Far out, the ship turns toward the light.');
  } else {
    gatherLampKit(state);
    state.scene = SCENES.CLIFF;
    state.player.x = 420;
    say(state, 'Maren', 'One more night. Light the lamp before the ship rounds the point — or the storm takes her.');
  }
  state.time = SHOT_TIME;
  state.hovered = null;
  state.tabbed = null;
  state.hint = false;
  return { screen: 'play' };
}
