// The game's own rules: the scenes, their hotspots, and the puzzle state machine.
// Maren must light the lamp before the storm ship rounds the point: feed Pip the
// gull a fish for the brass key, oil the lamp, strike a match. No DOM here, so the
// logic tests and the screenshot stager drive the same functions the player does.
import { GROUND_Y, ITEM_DEFS, SCENES, WALK_SPEED } from './config.js';
import { addItem, createInventory, hasItem, removeItem } from './inventory.js';
import { examineLine, hintLine, talkLine } from './dialogue.js';

/** Every hotspot, per scene: where it is, where Maren walks to, what it answers to. */
export const HOTSPOTS = {
  [SCENES.CLIFF]: [
    { id: 'lighthouseDoor', label: 'Lighthouse door', x: 640, y: 300, w: 110, h: 240, walkX: 690, kind: 'door' },
    { id: 'cottageDoor', label: 'Cottage', x: 180, y: 400, w: 130, h: 150, walkX: 245, kind: 'go' },
    { id: 'gull', label: 'Pip the gull', x: 1000, y: 380, w: 90, h: 90, walkX: 980, kind: 'talk' },
    { id: 'dockPath', label: 'Path to the dock', x: 1120, y: 500, w: 130, h: 60, walkX: 1150, kind: 'go' },
  ],
  [SCENES.COTTAGE]: [
    { id: 'oilCan', label: 'Oil can', x: 880, y: 380, w: 90, h: 90, walkX: 900, kind: 'take' },
    { id: 'matchesBox', label: 'Box of matches', x: 560, y: 420, w: 90, h: 60, walkX: 600, kind: 'take' },
    { id: 'cottageExit', label: 'Step outside', x: 120, y: 380, w: 110, h: 170, walkX: 175, kind: 'go' },
  ],
  [SCENES.DOCK]: [
    { id: 'bucket', label: 'Bucket of fish', x: 300, y: 470, w: 90, h: 70, walkX: 345, kind: 'take' },
    { id: 'ghost', label: 'Sailor ghost', x: 780, y: 330, w: 110, h: 200, walkX: 760, kind: 'talk' },
    { id: 'rowboat', label: 'Rowboat', x: 1010, y: 480, w: 150, h: 70, walkX: 1040, kind: 'examine' },
    { id: 'dockExit', label: 'Back to the cliff', x: 60, y: 440, w: 110, h: 110, walkX: 115, kind: 'go' },
  ],
  [SCENES.LAMP]: [
    { id: 'lamp', label: 'The great lamp', x: 560, y: 180, w: 160, h: 200, walkX: 640, kind: 'use' },
    { id: 'stormWindow', label: 'Storm window', x: 980, y: 200, w: 150, h: 180, walkX: 1000, kind: 'examine' },
    { id: 'lampStairs', label: 'Down the stairs', x: 120, y: 420, w: 130, h: 130, walkX: 185, kind: 'go' },
  ],
};

/** A fresh game: Maren on the cliff at dusk, the lamp cold, the ship coming. */
export function createGame() {
  return {
    scene: SCENES.CLIFF,
    player: { x: 420, facing: 1, targetX: null, walking: false },
    inventory: createInventory(),
    flags: {
      started: false,
      fedGull: false,
      doorUnlocked: false,
      lampOiled: false,
      lampLit: false,
      metGhost: false,
      won: false,
      fishTaken: false,
      oilTaken: false,
      matchesTaken: false,
    },
    dialogue: {
      speaker: 'Maren',
      text: 'One more night. Light the lamp before the ship rounds the point — or the storm takes her.',
    },
    hint: false,
    time: 0,
    pending: null,
    hovered: null,
    tabbed: null,
  };
}

/** Start over from the beginning, keeping nothing. */
export function resetGame(state) {
  const fresh = createGame();
  Object.assign(state, fresh);
  state.flags.started = true;
}

/** The hotspots of the scene Maren is in right now. */
export function hotspotsFor(state) {
  return HOTSPOTS[state.scene] ?? [];
}

/** The hotspot whose box holds (x, y), or null. */
export function hotspotAt(state, x, y) {
  for (const hotspot of hotspotsFor(state)) {
    if (x >= hotspot.x && x <= hotspot.x + hotspot.w && y >= hotspot.y && y <= hotspot.y + hotspot.h) return hotspot;
  }
  return null;
}

/** Maren says something: the dialogue line the screen shows. */
export function say(state, speaker, text) {
  state.dialogue = { speaker, text };
}

/** Close the dialogue line (Esc, or clicking it away). */
export function clearDialogue(state) {
  state.dialogue = null;
}

/** Point Maren at a ground position and let her walk there. */
export function walkTo(state, x) {
  state.player.targetX = Math.max(40, Math.min(1240, x));
  state.player.walking = true;
  state.pending = null;
}

/**
 * Click a hotspot: Maren walks to it, then the action runs on arrival. With
 * `instant` (screenshots, tests) she is already there and it runs at once.
 * Returns the events the action raised, for sound and for the tests.
 */
export function clickHotspot(state, hotspotId, instant = false) {
  const hotspot = hotspotsFor(state).find((entry) => entry.id === hotspotId);
  if (!hotspot) return [];
  if (instant) {
    state.player.x = hotspot.walkX;
    state.player.targetX = null;
    state.player.walking = false;
    return actOnHotspot(state, hotspot);
  }
  state.player.targetX = hotspot.walkX;
  state.player.walking = true;
  state.pending = hotspotId;
  return ['walk'];
}

/** Advance the walk by `dt` seconds; run the pending action on arrival. */
export function stepGame(state, dt) {
  state.time += dt;
  const player = state.player;
  if (!player.walking || player.targetX === null) return [];
  const distance = player.targetX - player.x;
  const stride = WALK_SPEED * dt;
  if (Math.abs(distance) <= Math.max(stride, 6)) {
    player.x = player.targetX;
    player.targetX = null;
    player.walking = false;
    if (state.pending) {
      const hotspotId = state.pending;
      state.pending = null;
      return actOnHotspot(state, hotspotsFor(state).find((entry) => entry.id === hotspotId));
    }
    return ['arrive'];
  }
  player.facing = distance > 0 ? 1 : -1;
  player.x += Math.sign(distance) * stride;
  return [];
}

/**
 * The action itself: what happens when Maren reaches a hotspot. An item
 * selected in the inventory is tried on the hotspot first; otherwise the
 * hotspot answers in its own way. Returns event names.
 */
export function actOnHotspot(state, hotspot) {
  if (!hotspot) return [];
  const selected = state.inventory.selected;
  if (selected) return useItemOn(state, selected, hotspot);
  switch (hotspot.kind) {
    case 'talk':
      return talkTo(state, hotspot.id);
    case 'take':
      return takeFrom(state, hotspot.id);
    case 'go':
      return goThrough(state, hotspot.id);
    case 'door':
      return useDoor(state);
    case 'use':
      return useLamp(state);
    case 'examine':
    default: {
      const line = examineLine(hotspot.id, state);
      say(state, line.speaker, line.text);
      return ['examine'];
    }
  }
}

/** Use the selected inventory item on a hotspot. */
export function useItemOn(state, itemId, hotspot) {
  // Pip trades the brass key for a fish — the gull never forgets a trade.
  if (hotspot.id === 'gull' && itemId === 'fish') {
    removeItem(state.inventory, 'fish');
    addItem(state.inventory, 'key');
    state.flags.fedGull = true;
    const line = talkLine('gull', state);
    say(state, line.speaker, line.text);
    return ['trade', 'pickup'];
  }
  // The brass key turns the lighthouse door — and Maren keeps it close.
  if (hotspot.id === 'lighthouseDoor' && itemId === 'key') {
    state.flags.doorUnlocked = true;
    state.scene = SCENES.LAMP;
    state.player.x = 640;
    state.player.targetX = null;
    state.player.walking = false;
    say(state, 'Maren', 'The key turns with a deep, honest clunk. Up the spiral stairs, the lamp waits.');
    return ['unlock', 'go'];
  }
  // Oil first, then a flame: the lamp's two-step rule.
  if (hotspot.id === 'lamp' && itemId === 'oil' && !state.flags.lampOiled) {
    state.flags.lampOiled = true;
    removeItem(state.inventory, 'oil');
    say(state, 'Maren', 'Oil glugs into the reservoir. The wick drinks it up, dark and ready.');
    return ['pour'];
  }
  if (hotspot.id === 'lamp' && itemId === 'matches' && state.flags.lampOiled && !state.flags.lampLit) {
    state.flags.lampLit = true;
    state.flags.won = true;
    say(state, 'Maren', 'The match flares — and the great lamp blooms gold across the black water. She is lit!');
    return ['light', 'win'];
  }
  if (hotspot.id === 'lamp' && itemId === 'matches' && !state.flags.lampOiled) {
    say(state, 'Maren', 'The lamp is dry as bone. A match now would only waste itself — she needs oil first.');
    return ['error'];
  }
  if (hotspot.id === 'lamp' && itemId === 'oil' && state.flags.lampOiled) {
    say(state, 'Maren', 'She is oiled already. No need to drown her.');
    return ['error'];
  }
  // Everything else: the item does not belong here.
  const item = ITEM_DEFS[itemId];
  const place = hotspot.label.replace(/^The /, '').toLowerCase();
  say(state, 'Maren', `The ${item.label.toLowerCase()} does not belong on the ${place}.`);
  return ['error'];
}

/** Talk to an NPC; the ghost remembers whether Maren has met him before. */
export function talkTo(state, npcId) {
  const line = talkLine(npcId, state);
  if (npcId === 'ghost') state.flags.metGhost = true;
  say(state, line.speaker, line.text);
  return ['talk'];
}

/** Pick something up from a hotspot. */
export function takeFrom(state, hotspotId) {
  if (hotspotId === 'bucket' && !state.flags.fishTaken) {
    state.flags.fishTaken = true;
    addItem(state.inventory, 'fish');
    say(state, 'Maren', 'A silver fish, still wriggling. Pip will trade the world for this.');
    return ['pickup'];
  }
  if (hotspotId === 'oilCan' && !state.flags.oilTaken) {
    state.flags.oilTaken = true;
    addItem(state.inventory, 'oil');
    say(state, 'Maren', 'The oil can, full to the brim. The lamp will drink well tonight.');
    return ['pickup'];
  }
  if (hotspotId === 'matchesBox' && !state.flags.matchesTaken) {
    state.flags.matchesTaken = true;
    addItem(state.inventory, 'matches');
    say(state, 'Maren', 'Matches, dry as tinder. Strike anywhere — and pray the wind holds.');
    return ['pickup'];
  }
  if (hotspotId === 'bucket' || hotspotId === 'oilCan' || hotspotId === 'matchesBox') {
    say(state, 'Maren', 'Already taken. Nothing left here but dust and draughts.');
    return ['error'];
  }
  return [];
}

/** Walk through a door or path into another scene. */
export function goThrough(state, hotspotId) {
  const destinations = {
    cottageDoor: SCENES.COTTAGE,
    cottageExit: SCENES.CLIFF,
    dockPath: SCENES.DOCK,
    dockExit: SCENES.CLIFF,
    lampStairs: SCENES.CLIFF,
  };
  const scene = destinations[hotspotId];
  if (!scene) return [];
  state.scene = scene;
  state.player.x = scene === SCENES.COTTAGE ? 300 : scene === SCENES.DOCK ? 180 : scene === SCENES.LAMP ? 640 : 420;
  state.player.targetX = null;
  state.player.walking = false;
  state.pending = null;
  const arrivals = {
    [SCENES.COTTAGE]: 'Home. The oil can on the shelf, the matches on the table — everything in its place.',
    [SCENES.DOCK]: 'The old dock creaks underfoot. The sea mutters, and someone pale stands at the end.',
    [SCENES.CLIFF]: 'Back on the cliff, the wind tugging at my cloak. The lighthouse stands over everything.',
  };
  if (arrivals[scene]) say(state, 'Maren', arrivals[scene]);
  return ['go'];
}

/** The lighthouse door: locked, unlocked, or open. */
export function useDoor(state) {
  if (state.flags.doorUnlocked) {
    state.scene = SCENES.LAMP;
    state.player.x = 640;
    state.player.targetX = null;
    state.player.walking = false;
    say(state, 'Maren', 'Up the spiral stairs, the lamp room glows faintly in the dark. Almost there.');
    return ['go'];
  }
  const line = examineLine('lighthouseDoor', state);
  say(state, line.speaker, line.text);
  return ['locked'];
}

/** Clicking the lamp itself without an item: it tells Maren what it needs. */
export function useLamp(state) {
  const line = examineLine('lamp', state);
  say(state, line.speaker, line.text);
  return ['examine'];
}

/** Is the game won? The lamp is lit and the ship can see it. */
export function hasWon(state) {
  return state.flags.won === true;
}

/** The current hint, for the H key. */
export function currentHint(state) {
  return hintLine(state);
}

/** Does Maren carry everything the lamp needs? */
export function hasLampKit(state) {
  return hasItem(state.inventory, 'oil') && hasItem(state.inventory, 'matches');
}
