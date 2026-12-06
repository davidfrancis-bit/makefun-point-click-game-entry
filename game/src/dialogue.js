// Every spoken line in the game, and the memory behind it: what Pip the gull and
// the sailor ghost say depends on what Maren has already done, so talking to them
// twice is never the same conversation. Pure text, no DOM.
import { ITEM_DEFS } from './config.js';

/**
 * The line an NPC says when Maren talks to them. `flags` is the game's memory:
 * fedGull, lampLit, metGhost, and what Maren carries. Returns { speaker, text }.
 */
export function talkLine(npcId, state) {
  if (npcId === 'gull') return gullLine(state);
  if (npcId === 'ghost') return ghostLine(state);
  return { speaker: 'Maren', text: 'Nothing to say to that.' };
}

function gullLine(state) {
  if (state.flags.fedGull) {
    return {
      speaker: 'Pip the gull',
      text: '“Kree-kree! A fair trade, keeper! The key was shiny, but fish is better. Fish is always better.”',
    };
  }
  if (state.inventory.items.includes('fish')) {
    return {
      speaker: 'Pip the gull',
      text: '“Kree! Is that — fish? Give it here and the shiny brass thing in my nest is yours. A gull never forgets a trade.”',
    };
  }
  return {
    speaker: 'Pip the gull',
    text: '“Kree! The key? It shines, and shiny things are mine. Bring me a fish and we can talk, keeper.”',
  };
}

function ghostLine(state) {
  if (state.flags.lampLit) {
    return {
      speaker: 'The sailor ghost',
      text: '“There she burns. Gold on the black water, just like the old nights. I can rest now, keeper. Thank you.”',
    };
  }
  if (state.flags.metGhost) {
    return {
      speaker: 'The sailor ghost',
      text: '“You came back. Good. The ship rounds the point before the storm breaks — light the lamp, and she will see it. I am counting on you, keeper.”',
    };
  }
  return {
    speaker: 'The sailor ghost',
    text: '“I sailed this point forty winters, keeper. The lamp went dark once. Only once. The sea does not forgive twice.”',
  };
}

/**
 * The line Maren says to herself when she examines a hotspot. `hotspotId` is the
 * hotspot, `flags` the game's memory. Returns { speaker, text }.
 */
export function examineLine(hotspotId, state) {
  switch (hotspotId) {
    case 'lighthouseDoor':
      if (state.flags.doorUnlocked) return { speaker: 'Maren', text: 'The door stands open. Up the stairs, the lamp waits.' };
      return { speaker: 'Maren', text: 'Locked fast. The brass key would turn this — if I had it.' };
    case 'cottageDoor':
      return { speaker: 'Maren', text: 'My cottage. Warm, small, and smelling of bread and lamp oil.' };
    case 'gull':
      return { speaker: 'Maren', text: 'Pip, king of the cliff. He collects shiny things and owes me nothing.' };
    case 'dockPath':
      return { speaker: 'Maren', text: 'The path down to the old dock. The sea mutters below.' };
    case 'oilCan':
      return { speaker: 'Maren', text: `The oil can — ${ITEM_DEFS.oil.blurb}` };
    case 'matchesBox':
      return { speaker: 'Maren', text: `The matches — ${ITEM_DEFS.matches.blurb}` };
    case 'cottageExit':
      return { speaker: 'Maren', text: 'Back out into the wind. The lamp will not light itself.' };
    case 'bucket':
      return { speaker: 'Maren', text: 'A bucket of silver fish from this morning’s catch. Pip would kill for one.' };
    case 'ghost':
      return { speaker: 'Maren', text: 'Old Tomas, lost to the storm of ’86. He still keeps his watch.' };
    case 'rowboat':
      return { speaker: 'Maren', text: 'The rowboat, tied and patient. No sailing tonight — the storm would eat it.' };
    case 'dockExit':
      return { speaker: 'Maren', text: 'Back up the cliff path. The lighthouse is waiting.' };
    case 'lamp':
      if (state.flags.lampLit) return { speaker: 'Maren', text: 'Burning bright and steady. The whole sea can see it now.' };
      if (state.flags.lampOiled) return { speaker: 'Maren', text: 'Oiled and ready. One match and she will blaze.' };
      return { speaker: 'Maren', text: 'The great lamp, cold and dry. She needs oil first, then a flame.' };
    case 'stormWindow':
      return { speaker: 'Maren', text: 'Through the glass, the storm stacks black clouds over the point. The ship is out there.' };
    case 'lampStairs':
      return { speaker: 'Maren', text: 'Down the spiral stairs, back to the cliff and the wind.' };
    default:
      return { speaker: 'Maren', text: 'Nothing more to see here.' };
  }
}

/** The hint the H key shows: always about the next true step, never a spoiler. */
export function hintLine(state) {
  if (state.flags.lampLit) return 'The lamp is lit. Talk to the old sailor at the dock — he has waited forty years for this.';
  if (state.flags.doorUnlocked) return 'Up the stairs: oil the lamp, then strike a match.';
  if (!state.flags.fedGull) {
    if (state.inventory.items.includes('fish')) return 'Pip the gull wants that fish. Give it to him — gulls never forget a trade.';
    return 'Something shiny sits in the gull’s nest. The dock bucket might hold what he wants.';
  }
  if (!state.inventory.items.includes('oil')) return 'The cottage shelf holds the oil can. The lamp cannot burn dry.';
  if (!state.inventory.items.includes('matches')) return 'Matches sit on the cottage table. Keep them dry.';
  return 'The brass key opens the lighthouse door. Up the stairs, the lamp waits.';
}
