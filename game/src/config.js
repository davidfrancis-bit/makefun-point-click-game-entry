// Shared constants for The Lighthouse Keeper's Last Night: the canvas size, the
// scenes, the palette and the tuning numbers the other modules read. Nothing here
// touches the DOM, so the logic tests can import the game without a browser.
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;
export const GROUND_Y = 505;
export const INVENTORY_Y = 648;
export const DIALOGUE_Y = 540;
export const WALK_SPEED = 300;
export const STEP = 1 / 60;

export const SCENES = {
  CLIFF: 'cliff',
  COTTAGE: 'cottage',
  DOCK: 'dock',
  LAMP: 'lamp',
};

export const SCENE_TITLES = {
  cliff: 'The Cliff — Maren’s Lighthouse',
  cottage: 'The Keeper’s Cottage',
  dock: 'The Old Dock',
  lamp: 'The Lamp Room',
};

/** The dusk palette the whole game is painted from. */
export const PALETTE = {
  skyTop: '#141c33',
  skyMid: '#2c3a5e',
  horizon: '#e8955a',
  seaDeep: '#16283d',
  seaLight: '#2e5a72',
  rock: '#232a38',
  rockLight: '#39415a',
  lighthouseCream: '#e9dcc3',
  lighthouseRed: '#a03a2c',
  cottageWall: '#c9a276',
  cottageRoof: '#7a3b2e',
  windowWarm: '#ffcf7d',
  dockWood: '#6b4a2f',
  dockWoodLight: '#8a6242',
  cloak: '#2b3247',
  scarf: '#c8452c',
  skin: '#e8b98d',
  gullWhite: '#f4f1e6',
  ghost: '#bcd6e8',
  lampGold: '#ffd27a',
  ink: '#10141f',
  paper: '#f2ead8',
  accent: '#ffb454',
};

export const ITEM_DEFS = {
  fish: { id: 'fish', label: 'Silver fish', blurb: 'Still wriggling. Pip the gull would trade the world for this.' },
  key: { id: 'key', label: 'Brass key', blurb: 'Heavy, warm from the gull’s nest. It fits the lighthouse door.' },
  oil: { id: 'oil', label: 'Lamp oil', blurb: 'A full can of lamp oil, smelling faintly of kerosene and rain.' },
  matches: { id: 'matches', label: 'Box of matches', blurb: 'Strike anywhere. Dry, thank the saints.' },
};
