// Logic tests for The Lighthouse Keeper's Last Night. Run with:
//   node --test entry/test/logic.test.mjs
// No dependencies: the game logic imports nothing from the DOM.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { addItem, createInventory, hasItem, removeItem, selectItem } from '../game/src/inventory.js';
import { examineLine, hintLine, talkLine } from '../game/src/dialogue.js';
import {
  actOnHotspot,
  clickHotspot,
  createGame,
  currentHint,
  goThrough,
  hasLampKit,
  hasWon,
  hotspotAt,
  hotspotsFor,
  say,
  stepGame,
  takeFrom,
  talkTo,
  useItemOn,
  walkTo,
} from '../game/src/world.js';
import { stageShot } from '../game/src/shots.js';
import { SCENES } from '../game/src/config.js';

describe('inventory', () => {
  it('adds each item once and selects it', () => {
    const inv = createInventory();
    assert.equal(addItem(inv, 'fish'), true);
    assert.equal(addItem(inv, 'fish'), false);
    assert.equal(hasItem(inv, 'fish'), true);
    assert.equal(selectItem(inv, 'fish'), 'fish');
    assert.equal(selectItem(inv, 'fish'), null);
  });

  it('removes items and clears a removed selection', () => {
    const inv = createInventory();
    addItem(inv, 'key');
    selectItem(inv, 'key');
    assert.equal(removeItem(inv, 'key'), true);
    assert.equal(inv.selected, null);
    assert.equal(removeItem(inv, 'key'), false);
  });

  it('refuses unknown items', () => {
    const inv = createInventory();
    assert.equal(addItem(inv, 'sword'), false);
  });
});

describe('the puzzle chain', () => {
  it('starts on the cliff with the opening line', () => {
    const game = createGame();
    assert.equal(game.scene, SCENES.CLIFF);
    assert.equal(game.dialogue.speaker, 'Maren');
    assert.match(game.dialogue.text, /Light the lamp/);
    assert.equal(hasWon(game), false);
  });

  it('the lighthouse door stays locked without the key', () => {
    const game = createGame();
    const events = clickHotspot(game, 'lighthouseDoor', true);
    assert.ok(events.includes('locked'));
    assert.equal(game.scene, SCENES.CLIFF);
    assert.match(game.dialogue.text, /Locked/);
  });

  it('the gull asks for a fish before he trades', () => {
    const game = createGame();
    const events = clickHotspot(game, 'gull', true);
    assert.ok(events.includes('talk'));
    assert.match(game.dialogue.text, /fish/);
    assert.equal(game.flags.fedGull, false);
  });

  it('a fish buys the brass key from the gull', () => {
    const game = createGame();
    clickHotspot(game, 'dockPath', true);
    clickHotspot(game, 'bucket', true);
    assert.equal(hasItem(game.inventory, 'fish'), true);
    clickHotspot(game, 'dockExit', true);
    selectItem(game.inventory, 'fish');
    const events = clickHotspot(game, 'gull', true);
    assert.ok(events.includes('trade'));
    assert.equal(game.flags.fedGull, true);
    assert.equal(hasItem(game.inventory, 'fish'), false);
    assert.equal(hasItem(game.inventory, 'key'), true);
    assert.match(game.dialogue.text, /fair trade/);
  });

  it('the key opens the lighthouse and carries Maren upstairs', () => {
    const game = createGame();
    addItem(game.inventory, 'key');
    selectItem(game.inventory, 'key');
    const events = clickHotspot(game, 'lighthouseDoor', true);
    assert.ok(events.includes('unlock'));
    assert.equal(game.flags.doorUnlocked, true);
    assert.equal(game.scene, SCENES.LAMP);
  });

  it('matches before oil are wasted, oil then matches win the game', () => {
    const game = createGame();
    game.scene = SCENES.LAMP;
    addItem(game.inventory, 'matches');
    addItem(game.inventory, 'oil');
    const lamp = hotspotsFor(game).find((spot) => spot.id === 'lamp');
    selectItem(game.inventory, 'matches');
    let events = useItemOn(game, 'matches', lamp);
    assert.ok(events.includes('error'));
    assert.equal(hasWon(game), false);
    selectItem(game.inventory, 'oil');
    events = useItemOn(game, 'oil', lamp);
    assert.ok(events.includes('pour'));
    assert.equal(game.flags.lampOiled, true);
    selectItem(game.inventory, 'matches');
    events = useItemOn(game, 'matches', lamp);
    assert.ok(events.includes('win'));
    assert.equal(hasWon(game), true);
  });

  it('a wrong item on a hotspot is refused with words, not silence', () => {
    const game = createGame();
    addItem(game.inventory, 'fish');
    selectItem(game.inventory, 'fish');
    const door = hotspotsFor(game).find((spot) => spot.id === 'lighthouseDoor');
    const events = useItemOn(game, 'fish', door);
    assert.ok(events.includes('error'));
    assert.match(game.dialogue.text, /does not belong/);
    assert.doesNotMatch(game.dialogue.text, /the the/);
  });

  it('a wrong item on the lamp reads cleanly, without a doubled article', () => {
    const game = createGame();
    game.scene = SCENES.LAMP;
    addItem(game.inventory, 'fish');
    const lamp = hotspotsFor(game).find((spot) => spot.id === 'lamp');
    useItemOn(game, 'fish', lamp);
    assert.match(game.dialogue.text, /does not belong on the great lamp/);
  });

  it('taking the same thing twice says so', () => {
    const game = createGame();
    assert.ok(takeFrom(game, 'bucket').includes('pickup'));
    assert.ok(takeFrom(game, 'bucket').includes('error'));
    assert.equal(game.inventory.items.filter((item) => item === 'fish').length, 1);
  });
});

describe('NPC memory', () => {
  it('the ghost remembers meeting Maren', () => {
    const game = createGame();
    game.scene = SCENES.DOCK;
    const first = talkLine('ghost', game);
    assert.match(first.text, /forty winters/);
    talkTo(game, 'ghost');
    assert.equal(game.flags.metGhost, true);
    const second = talkLine('ghost', game);
    assert.match(second.text, /You came back/);
    assert.notEqual(first.text, second.text);
  });

  it('the gull remembers the trade', () => {
    const game = createGame();
    game.flags.fedGull = true;
    assert.match(talkLine('gull', game).text, /fair trade/);
  });

  it('the lamp tells Maren what it needs at each step', () => {
    const game = createGame();
    assert.match(examineLine('lamp', game).text, /needs oil/);
    game.flags.lampOiled = true;
    assert.match(examineLine('lamp', game).text, /One match/);
    game.flags.lampLit = true;
    assert.match(examineLine('lamp', game).text, /Burning bright/);
  });

  it('hints follow the next true step', () => {
    const game = createGame();
    assert.match(hintLine(game), /gull/);
    assert.match(currentHint(game), /gull/);
    game.flags.fedGull = true;
    assert.match(hintLine(game), /oil can/);
    addItem(game.inventory, 'oil');
    assert.match(hintLine(game), /Matches/);
    addItem(game.inventory, 'matches');
    assert.match(hintLine(game), /brass key/);
  });
});

describe('walking and hotspots', () => {
  it('Maren walks to a hotspot and the action runs on arrival', () => {
    const game = createGame();
    const events = clickHotspot(game, 'cottageDoor', false);
    assert.ok(events.includes('walk'));
    assert.equal(game.player.walking, true);
    let arrived = [];
    for (let i = 0; i < 600 && game.player.walking; i += 1) {
      arrived = stepGame(game, 1 / 60);
    }
    assert.equal(game.player.walking, false);
    assert.ok(arrived.includes('go'));
    assert.equal(game.scene, SCENES.COTTAGE);
  });

  it('clicking bare ground just walks', () => {
    const game = createGame();
    walkTo(game, 900);
    stepGame(game, 1);
    assert.ok(game.player.x > 420);
    assert.equal(game.player.walking, true);
  });

  it('hotspotAt finds the lighthouse door by its box', () => {
    const game = createGame();
    const spot = hotspotAt(game, 690, 420);
    assert.equal(spot?.id, 'lighthouseDoor');
    assert.equal(hotspotAt(game, 10, 10), null);
  });

  it('every scene offers at least three hotspots', () => {
    const game = createGame();
    for (const scene of Object.values(SCENES)) {
      game.scene = scene;
      assert.ok(hotspotsFor(game).length >= 3, `${scene} has fewer than 3 hotspots`);
    }
  });

  it('the lamp kit is oil plus matches', () => {
    const game = createGame();
    assert.equal(hasLampKit(game), false);
    addItem(game.inventory, 'oil');
    assert.equal(hasLampKit(game), false);
    addItem(game.inventory, 'matches');
    assert.equal(hasLampKit(game), true);
  });

  it('say replaces the dialogue line', () => {
    const game = createGame();
    say(game, 'Pip the gull', 'Kree!');
    assert.equal(game.dialogue.speaker, 'Pip the gull');
    assert.equal(game.dialogue.text, 'Kree!');
  });

  it('goThrough moves between scenes', () => {
    const game = createGame();
    assert.ok(goThrough(game, 'dockPath').includes('go'));
    assert.equal(game.scene, SCENES.DOCK);
    assert.ok(goThrough(game, 'dockExit').includes('go'));
    assert.equal(game.scene, SCENES.CLIFF);
  });
});

describe('screenshot staging', () => {
  it('the cover shows the cliff, two objects and the opening line', () => {
    const game = createGame();
    const scene = stageShot('cover', game);
    assert.equal(scene.screen, 'play');
    assert.equal(game.scene, SCENES.CLIFF);
    assert.equal(game.inventory.items.length, 2);
    assert.ok(hasItem(game.inventory, 'oil'));
    assert.ok(hasItem(game.inventory, 'matches'));
    assert.match(game.dialogue.text, /One more night/);
  });

  it('the puzzle shot shows the cottage with fish and oil', () => {
    const game = createGame();
    stageShot('puzzle', game);
    assert.equal(game.scene, SCENES.COTTAGE);
    assert.ok(hasItem(game.inventory, 'fish'));
    assert.ok(hasItem(game.inventory, 'oil'));
  });

  it('the dialogue shot shows the dock, the ghost, and the key', () => {
    const game = createGame();
    stageShot('dialogue', game);
    assert.equal(game.scene, SCENES.DOCK);
    assert.match(game.dialogue.speaker, /ghost/);
    assert.ok(hasItem(game.inventory, 'key'));
    assert.equal(game.inventory.items.length, 3);
  });

  it('the ending shot wins the game with the lamp lit', () => {
    const game = createGame();
    const scene = stageShot('ending', game);
    // Staged on the play screen so the lit lamp stays visible in the frame.
    assert.equal(scene.screen, 'play');
    assert.equal(game.scene, SCENES.LAMP);
    assert.equal(hasWon(game), true);
    assert.equal(game.flags.lampLit, true);
    assert.ok(hasItem(game.inventory, 'key'));
    assert.ok(hasItem(game.inventory, 'matches'));
  });
});
