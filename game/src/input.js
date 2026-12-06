// Mouse and keyboard: click to walk, click a hotspot to use it, click an item
// then a hotspot to use it there. Hover says what will answer back; Tab cycles
// the hotspots; H shows a hint; Esc closes dialogue. No waiting anywhere.
import { INVENTORY_Y, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { clearDialogue, clickHotspot, currentHint, hotspotAt, hotspotsFor, resetGame, say, stepGame, walkTo } from './world.js';
import { selectItem } from './inventory.js';

export const ACTION_NONE = 0;
export const ACTION_CLICK = 1;
export const ACTION_CLOSE = 2;
export const ACTION_HINT = 4;
export const ACTION_MUTE = 8;
export const ACTION_RESTART = 16;

const SLOT_SIZE = 52;
const SLOT_GAP = 10;
const SLOT_X0 = 24;
const SLOT_Y0 = INVENTORY_Y + 28;

/** Bind the canvas to the game state; returns the per-frame input state. */
export function createInput(canvas, state, hooks) {
  const input = {
    /** The hotspot the mouse is over, for the marker highlight. */
    hovered: null,
    /** The inventory slot the mouse is over, for the item name. */
    hoverSlot: -1,
    /** The last click's events, drained once a frame by the loop. */
    events: [],
  };

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW_WIDTH,
      y: ((event.clientY - rect.top) / rect.height) * VIEW_HEIGHT,
    };
  }

  function slotAt(x, y) {
    if (y < SLOT_Y0 || y > SLOT_Y0 + SLOT_SIZE) return -1;
    const slot = Math.floor((x - SLOT_X0) / (SLOT_SIZE + SLOT_GAP));
    if (slot < 0 || slot >= 8) return -1;
    if (x - SLOT_X0 - slot * (SLOT_SIZE + SLOT_GAP) > SLOT_SIZE) return -1;
    return slot;
  }

  function handleClick(event) {
    const point = canvasPoint(event);
    const stateRef = state;
    if (hooks.onFirstGesture) hooks.onFirstGesture();
    if (!stateRef.flags.started) {
      stateRef.flags.started = true;
      say(stateRef, 'Maren', 'One more night. Light the lamp before the ship rounds the point — or the storm takes her.');
      input.events.push('start');
      return;
    }
    if (stateRef.flags.won) {
      resetGame(stateRef);
      input.events.push('restart');
      return;
    }
    // Clicking the dialogue box dismisses it.
    if (stateRef.dialogue && point.y >= 534 && point.y <= 632 && point.x >= 90 && point.x <= VIEW_WIDTH - 90) {
      clearDialogue(stateRef);
      input.events.push('close');
      return;
    }
    // The inventory strip: pick an item up, or put it away.
    if (point.y >= INVENTORY_Y) {
      const slot = slotAt(point.x, point.y);
      if (slot >= 0) {
        const itemId = stateRef.inventory.items[slot] ?? null;
        if (itemId) {
          selectItem(stateRef.inventory, itemId);
          input.events.push('select');
        }
      }
      return;
    }
    // A hotspot: walk there, then use it.
    const hotspot = hotspotAt(stateRef, point.x, point.y);
    if (hotspot) {
      input.events.push(...clickHotspot(stateRef, hotspot.id));
      return;
    }
    // Bare ground: just walk.
    if (point.y >= 430) {
      walkTo(stateRef, point.x);
      input.events.push('walk');
    }
  }

  function handleMove(event) {
    const point = canvasPoint(event);
    state.cursorX = point.x;
    state.cursorY = point.y;
    const hotspot = hotspotAt(state, point.x, point.y);
    state.hovered = hotspot ? hotspot.id : null;
    input.hovered = state.hovered;
    state.cursorLabel = hotspot ? hotspot.label : null;
    if (point.y >= INVENTORY_Y) {
      const slot = slotAt(point.x, point.y);
      input.hoverSlot = slot;
      state.hoverItem = slot >= 0 ? state.inventory.items[slot] ?? null : null;
      if (state.hoverItem) state.cursorLabel = null;
    } else {
      input.hoverSlot = -1;
      state.hoverItem = null;
    }
    canvas.style.cursor = hotspot || input.hoverSlot >= 0 ? 'pointer' : 'default';
  }

  function handleKey(event) {
    if (event.key === 'Escape') {
      if (state.dialogue) clearDialogue(state);
      else if (state.inventory.selected) selectItem(state.inventory, state.inventory.selected);
      state.hint = false;
      input.events.push('close');
    } else if (event.key === 'Tab') {
      event.preventDefault();
      const spots = hotspotsFor(state);
      if (spots.length === 0) return;
      const current = spots.findIndex((spot) => spot.id === state.tabbed);
      const next = spots[(current + 1) % spots.length];
      state.tabbed = next.id;
      state.hovered = next.id;
      say(state, 'Maren', `${next.label} — press Enter to use it.`);
      input.events.push('tab');
    } else if (event.key === 'Enter' && state.tabbed) {
      input.events.push(...clickHotspot(state, state.tabbed));
    } else if (event.key === 'h' || event.key === 'H') {
      state.hint = !state.hint ? currentHint(state) : false;
      input.events.push('hint');
    } else if (event.key === 'm' || event.key === 'M') {
      input.events.push('mute');
    }
  }

  canvas.addEventListener('click', handleClick);
  canvas.addEventListener('mousemove', handleMove);
  window.addEventListener('keydown', handleKey);
  return input;
}

/** Drain the events the input raised since the last frame. */
export function takeInputEvents(input) {
  const events = input.events;
  input.events = [];
  return events;
}

/** Step the world once; a thin wrapper so main.js reads plainly. */
export function stepInput(state, dt) {
  return stepGame(state, dt);
}
