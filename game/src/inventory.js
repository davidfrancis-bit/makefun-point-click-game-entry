// The inventory: what Maren carries, in the order she picked it up. Pure data and
// small helpers, no DOM, so the logic tests can drive it directly.
import { ITEM_DEFS } from './config.js';

export const MAX_SLOTS = 8;

/** A fresh, empty inventory. */
export function createInventory() {
  return { items: [], selected: null };
}

/** Does the inventory hold `itemId`? */
export function hasItem(inventory, itemId) {
  return inventory.items.includes(itemId);
}

/** Add `itemId` once; returns true when it was newly added. */
export function addItem(inventory, itemId) {
  if (!ITEM_DEFS[itemId]) return false;
  if (inventory.items.includes(itemId)) return false;
  if (inventory.items.length >= MAX_SLOTS) return false;
  inventory.items.push(itemId);
  return true;
}

/** Remove `itemId`; returns true when it was there. */
export function removeItem(inventory, itemId) {
  const index = inventory.items.indexOf(itemId);
  if (index === -1) return false;
  inventory.items.splice(index, 1);
  if (inventory.selected === itemId) inventory.selected = null;
  return true;
}

/** Select `itemId` (or null to put the hands away); returns the new selection. */
export function selectItem(inventory, itemId) {
  if (itemId !== null && !inventory.items.includes(itemId)) return inventory.selected;
  inventory.selected = inventory.selected === itemId ? null : itemId;
  return inventory.selected;
}

/** The label the strip shows for a slot: the item's name, or an empty slot. */
export function slotLabel(inventory, slot) {
  const itemId = inventory.items[slot];
  return itemId ? ITEM_DEFS[itemId].label : '';
}
