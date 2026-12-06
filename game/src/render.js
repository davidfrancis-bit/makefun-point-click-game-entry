// Everything the player sees: the painted scenes, Maren, the gull and the ghost,
// the hotspot markers, the dialogue line and the inventory strip. All art is drawn
// in code on one canvas — no image files, no fonts from the network.
import { DIALOGUE_Y, GROUND_Y, INVENTORY_Y, ITEM_DEFS, PALETTE, SCENES, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { hotspotsFor } from './world.js';

const TITLE_FONT = 'Georgia, "Times New Roman", serif';
const UI_FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Create the renderer bound to a canvas. */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW_WIDTH;
  canvas.height = VIEW_HEIGHT;
  return {
    draw(state, screen) {
      ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
      drawSky(ctx, state);
      if (state.scene === SCENES.CLIFF) drawCliff(ctx, state);
      else if (state.scene === SCENES.COTTAGE) drawCottage(ctx, state);
      else if (state.scene === SCENES.DOCK) drawDock(ctx, state);
      else drawLampRoom(ctx, state);
      drawMaren(ctx, state);
      drawHotspotMarkers(ctx, state);
      drawDialogue(ctx, state);
      drawInventory(ctx, state);
      if (state.hint) drawHint(ctx, state);
      if (screen === 'title') drawTitle(ctx, state);
      if (screen === 'win') drawWin(ctx, state);
    },
  };
}

/* ---------- the sky and the sea, behind every scene ---------- */

function drawSky(ctx, state) {
  const sky = ctx.createLinearGradient(0, 0, 0, 420);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.55, PALETTE.skyMid);
  sky.addColorStop(1, PALETTE.horizon);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_WIDTH, 430);
  // Stars, fixed by index so they never twinkle differently between runs.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 70; i += 1) {
    const x = (i * 173 + 41) % VIEW_WIDTH;
    const y = (i * 97 + 13) % 220;
    const r = (i % 3) * 0.5 + 0.8;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // The moon, low and fat over the water.
  ctx.fillStyle = '#f6ead0';
  ctx.beginPath();
  ctx.arc(1080, 130, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(246,234,208,0.18)';
  ctx.beginPath();
  ctx.arc(1080, 130, 62, 0, Math.PI * 2);
  ctx.fill();
  // The sea, with slow deterministic waves.
  ctx.fillStyle = PALETTE.seaDeep;
  ctx.fillRect(0, 430, VIEW_WIDTH, 220);
  ctx.strokeStyle = PALETTE.seaLight;
  ctx.lineWidth = 2;
  for (let row = 0; row < 4; row += 1) {
    ctx.beginPath();
    const y = 455 + row * 38;
    for (let x = 0; x <= VIEW_WIDTH; x += 16) {
      const wave = Math.sin((x + state.time * 22 + row * 60) / 90) * 5;
      if (x === 0) ctx.moveTo(x, y + wave);
      else ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }
  // A thin moon-road on the water.
  ctx.fillStyle = 'rgba(246,234,208,0.16)';
  ctx.fillRect(1030, 455, 100, 190);
}

/* ---------- the cliff: lighthouse, cottage, gull, dock path ---------- */

function drawCliff(ctx, state) {
  // The cliff rock the whole scene stands on.
  ctx.fillStyle = PALETTE.rock;
  ctx.beginPath();
  ctx.moveTo(0, 500);
  ctx.lineTo(0, VIEW_HEIGHT);
  ctx.lineTo(VIEW_WIDTH, VIEW_HEIGHT);
  ctx.lineTo(VIEW_WIDTH, 520);
  ctx.lineTo(900, 500);
  ctx.lineTo(700, 540);
  ctx.lineTo(420, 510);
  ctx.lineTo(180, 545);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.rockLight;
  ctx.beginPath();
  ctx.moveTo(0, 540);
  ctx.lineTo(260, 520);
  ctx.lineTo(520, 545);
  ctx.lineTo(820, 520);
  ctx.lineTo(VIEW_WIDTH, 545);
  ctx.lineTo(VIEW_WIDTH, VIEW_HEIGHT);
  ctx.lineTo(0, VIEW_HEIGHT);
  ctx.closePath();
  ctx.fill();

  drawCottageHouse(ctx, 130, 400, 1);
  drawLighthouse(ctx, 640, 90, state.flags.lampLit, state.time);
  drawGullPost(ctx, 1010, 400, state);
  drawDockPath(ctx);
}

function drawLighthouse(ctx, x, top, lit, time) {
  // The tower: cream with deep-red bands, a clear focal point against the dusk.
  const towerTop = top + 60;
  const towerBottom = 560;
  const widthTop = 64;
  const widthBottom = 96;
  ctx.fillStyle = PALETTE.lighthouseCream;
  ctx.beginPath();
  ctx.moveTo(x - widthTop / 2, towerTop);
  ctx.lineTo(x + widthTop / 2, towerTop);
  ctx.lineTo(x + widthBottom / 2, towerBottom);
  ctx.lineTo(x - widthBottom / 2, towerBottom);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.lighthouseRed;
  const bands = 3;
  for (let i = 0; i < bands; i += 1) {
    const y0 = towerTop + ((towerBottom - towerTop) * (i * 2 + 1)) / (bands * 2 + 1);
    const y1 = towerTop + ((towerBottom - towerTop) * (i * 2 + 2)) / (bands * 2 + 1);
    const w0 = widthTop + ((widthBottom - widthTop) * (y0 - towerTop)) / (towerBottom - towerTop);
    const w1 = widthTop + ((widthBottom - widthTop) * (y1 - towerTop)) / (towerBottom - towerTop);
    ctx.beginPath();
    ctx.moveTo(x - w0 / 2, y0);
    ctx.lineTo(x + w0 / 2, y0);
    ctx.lineTo(x + w1 / 2, y1);
    ctx.lineTo(x - w1 / 2, y1);
    ctx.closePath();
    ctx.fill();
  }
  // The lamp room and its light.
  ctx.fillStyle = '#3a2c22';
  ctx.fillRect(x - 44, top + 18, 88, 44);
  ctx.fillStyle = lit ? PALETTE.lampGold : '#5a5348';
  ctx.fillRect(x - 36, top + 24, 72, 32);
  ctx.fillStyle = '#2b3247';
  ctx.beginPath();
  ctx.moveTo(x - 50, top + 18);
  ctx.lineTo(x + 50, top + 18);
  ctx.lineTo(x, top - 14);
  ctx.closePath();
  ctx.fill();
  if (lit) {
    const flicker = 0.75 + Math.sin(time * 3) * 0.08;
    ctx.fillStyle = `rgba(255,210,122,${0.16 * flicker})`;
    ctx.beginPath();
    ctx.moveTo(x - 30, top + 40);
    ctx.lineTo(x - 320, top - 40);
    ctx.lineTo(x - 320, top + 120);
    ctx.lineTo(x - 30, top + 40);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 30, top + 40);
    ctx.lineTo(x + 320, top - 40);
    ctx.lineTo(x + 320, top + 120);
    ctx.lineTo(x + 30, top + 40);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = `rgba(255,210,122,${0.35 * flicker})`;
    ctx.beginPath();
    ctx.arc(x, top + 40, 90, 0, Math.PI * 2);
    ctx.fill();
  }
  // The door at the tower's foot.
  ctx.fillStyle = '#4a3226';
  ctx.fillRect(x - 26, 470, 52, 90);
  ctx.fillStyle = '#2e2018';
  ctx.fillRect(x - 26, 470, 52, 10);
  ctx.fillStyle = '#d8b25a';
  ctx.beginPath();
  ctx.arc(x + 16, 515, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawCottageHouse(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = PALETTE.cottageWall;
  ctx.fillRect(0, 40, 150, 100);
  ctx.fillStyle = PALETTE.cottageRoof;
  ctx.beginPath();
  ctx.moveTo(-14, 44);
  ctx.lineTo(75, -6);
  ctx.lineTo(164, 44);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5a3a28';
  ctx.fillRect(96, 26, 22, 34);
  ctx.fillStyle = PALETTE.windowWarm;
  ctx.fillRect(18, 66, 34, 34);
  ctx.fillStyle = '#4a3226';
  ctx.fillRect(96, 82, 34, 58);
  ctx.strokeStyle = '#4a3226';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(35, 66);
  ctx.lineTo(35, 100);
  ctx.moveTo(18, 83);
  ctx.lineTo(52, 83);
  ctx.stroke();
  ctx.restore();
}

function drawGullPost(ctx, x, y, state) {
  ctx.fillStyle = '#4a3826';
  ctx.fillRect(x - 4, y, 8, 70);
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(x - 26, y - 6, 52, 10);
  // Pip, white against the dark, head cocked at Maren.
  const bob = Math.sin(state.time * 2) * 3;
  ctx.fillStyle = PALETTE.gullWhite;
  ctx.beginPath();
  ctx.ellipse(x, y - 26 + bob, 26, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 22, y - 38 + bob, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8a13c';
  ctx.beginPath();
  ctx.moveTo(x + 31, y - 40 + bob);
  ctx.lineTo(x + 44, y - 36 + bob);
  ctx.lineTo(x + 31, y - 33 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1c2436';
  ctx.beginPath();
  ctx.arc(x + 25, y - 40 + bob, 2.5, 0, Math.PI * 2);
  ctx.fill();
  if (state.flags.fedGull) {
    ctx.fillStyle = '#d8b25a';
    ctx.beginPath();
    ctx.arc(x - 18, y - 46 + bob, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDockPath(ctx) {
  ctx.fillStyle = PALETTE.dockWood;
  ctx.beginPath();
  ctx.moveTo(1120, 520);
  ctx.lineTo(1280, 500);
  ctx.lineTo(1280, 560);
  ctx.lineTo(1120, 580);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.dockWoodLight;
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo(1150 + i * 32, 522 + i * 2);
    ctx.lineTo(1150 + i * 32, 578);
    ctx.stroke();
  }
}

/* ---------- the cottage interior ---------- */

function drawCottage(ctx, state) {
  ctx.fillStyle = '#3a2a1e';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.fillStyle = '#5a4030';
  ctx.fillRect(0, 0, VIEW_WIDTH, 470);
  ctx.fillStyle = '#7a5a42';
  ctx.fillRect(0, 470, VIEW_WIDTH, 180);
  // A warm fire glow in the hearth, between the door and the table.
  const glow = ctx.createRadialGradient(375, 420, 10, 375, 420, 220);
  glow.addColorStop(0, 'rgba(255,180,90,0.5)');
  glow.addColorStop(1, 'rgba(255,180,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(160, 200, 430, 420);
  ctx.fillStyle = '#2b1d12';
  ctx.fillRect(305, 330, 150, 140);
  ctx.fillStyle = '#ff9a3c';
  ctx.beginPath();
  ctx.moveTo(335, 460);
  ctx.quadraticCurveTo(355, 380, 380, 440);
  ctx.quadraticCurveTo(400, 400, 420, 460);
  ctx.closePath();
  ctx.fill();
  // A framed picture of the lighthouse on the wall, and a hanging lantern.
  ctx.fillStyle = '#2b3247';
  ctx.fillRect(680, 130, 110, 140);
  ctx.fillStyle = '#e9dcc3';
  ctx.fillRect(688, 138, 94, 124);
  ctx.fillStyle = '#a03a2c';
  ctx.fillRect(724, 150, 22, 112);
  ctx.fillStyle = '#2c3a5e';
  ctx.fillRect(688, 138, 94, 40);
  ctx.strokeStyle = '#4a3226';
  ctx.lineWidth = 4;
  ctx.strokeRect(680, 130, 110, 140);
  ctx.strokeStyle = '#2b3247';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(520, 0);
  ctx.lineTo(520, 110);
  ctx.stroke();
  ctx.fillStyle = '#2b3247';
  ctx.fillRect(508, 110, 24, 34);
  ctx.fillStyle = PALETTE.windowWarm;
  ctx.fillRect(512, 116, 16, 22);
  ctx.fillStyle = 'rgba(255,207,125,0.25)';
  ctx.beginPath();
  ctx.arc(520, 127, 34, 0, Math.PI * 2);
  ctx.fill();
  // The shelf with the oil can.
  ctx.fillStyle = '#4a3226';
  ctx.fillRect(820, 380, 220, 14);
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(840, 394, 10, 60);
  ctx.fillRect(1000, 394, 10, 60);
  if (!state.flags.oilTaken) drawOilCanIcon(ctx, 905, 330, 1);
  // The table with the matches.
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(480, 440, 260, 16);
  ctx.fillStyle = '#4a3226';
  ctx.fillRect(500, 456, 14, 100);
  ctx.fillRect(706, 456, 14, 100);
  if (!state.flags.matchesTaken) drawMatchesIcon(ctx, 600, 415, 1);
  ctx.fillStyle = PALETTE.windowWarm;
  ctx.fillRect(980, 120, 110, 130);
  ctx.strokeStyle = '#4a3226';
  ctx.lineWidth = 4;
  ctx.strokeRect(980, 120, 110, 130);
  ctx.beginPath();
  ctx.moveTo(1035, 120);
  ctx.lineTo(1035, 250);
  ctx.moveTo(980, 185);
  ctx.lineTo(1090, 185);
  ctx.stroke();
  // The door back out.
  ctx.fillStyle = '#4a3226';
  ctx.fillRect(120, 380, 110, 170);
  ctx.fillStyle = '#2e2018';
  ctx.fillRect(120, 380, 110, 10);
  ctx.fillStyle = '#d8b25a';
  ctx.beginPath();
  ctx.arc(210, 465, 4, 0, Math.PI * 2);
  ctx.fill();
  drawRug(ctx);
}

function drawRug(ctx) {
  ctx.fillStyle = '#7a3b2e';
  ctx.beginPath();
  ctx.ellipse(640, 600, 190, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d8b25a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(640, 600, 150, 24, 0, 0, Math.PI * 2);
  ctx.stroke();
}

/* ---------- the old dock ---------- */

function drawDock(ctx, state) {
  // The dock boards run out over the sea.
  ctx.fillStyle = PALETTE.dockWood;
  ctx.fillRect(0, 480, VIEW_WIDTH, 120);
  ctx.strokeStyle = PALETTE.dockWoodLight;
  ctx.lineWidth = 3;
  for (let x = 40; x < VIEW_WIDTH; x += 72) {
    ctx.beginPath();
    ctx.moveTo(x, 480);
    ctx.lineTo(x, 600);
    ctx.stroke();
  }
  ctx.fillStyle = '#3a2a1e';
  ctx.fillRect(0, 600, VIEW_WIDTH, 50);
  // The bucket of fish.
  if (!state.flags.fishTaken) {
    ctx.fillStyle = '#5a5348';
    ctx.beginPath();
    ctx.moveTo(300, 470);
    ctx.lineTo(380, 470);
    ctx.lineTo(372, 530);
    ctx.lineTo(308, 530);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#8a7a5a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(340, 470, 34, Math.PI, 0);
    ctx.stroke();
    drawFishIcon(ctx, 340, 462, 0.8);
  }
  // Old Tomas, the sailor ghost, pale and patient at the dock's end.
  drawGhost(ctx, 830, 340, state);
  // The rowboat, bobbing beside the dock.
  const bob = Math.sin(state.time * 1.4) * 4;
  ctx.fillStyle = '#5a3a28';
  ctx.beginPath();
  ctx.moveTo(1000, 500 + bob);
  ctx.quadraticCurveTo(1080, 560 + bob, 1160, 500 + bob);
  ctx.lineTo(1150, 520 + bob);
  ctx.quadraticCurveTo(1080, 545 + bob, 1010, 520 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7a5a42';
  ctx.fillRect(1040, 500 + bob, 80, 8);
  // The path back up the cliff.
  ctx.fillStyle = PALETTE.rockLight;
  ctx.beginPath();
  ctx.moveTo(0, 600);
  ctx.lineTo(150, 470);
  ctx.lineTo(200, 470);
  ctx.lineTo(120, 600);
  ctx.closePath();
  ctx.fill();
}

function drawGhost(ctx, x, y, state) {
  const shimmer = 0.75 + Math.sin(state.time * 1.8) * 0.12;
  ctx.save();
  ctx.globalAlpha = shimmer;
  ctx.fillStyle = PALETTE.ghost;
  // A sailor's coat, a cap, and a beard of sea-mist.
  ctx.beginPath();
  ctx.moveTo(x - 42, y + 190);
  ctx.quadraticCurveTo(x - 48, y + 60, x - 18, y + 30);
  ctx.lineTo(x + 18, y + 30);
  ctx.quadraticCurveTo(x + 48, y + 60, x + 42, y + 190);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y + 14, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7fa3bd';
  ctx.beginPath();
  ctx.ellipse(x, y - 6, 30, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 30, y - 10, 60, 8);
  ctx.fillStyle = '#1c2436';
  ctx.beginPath();
  ctx.arc(x - 9, y + 12, 3, 0, Math.PI * 2);
  ctx.arc(x + 9, y + 12, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(188,214,232,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 8, y + 24);
  ctx.quadraticCurveTo(x, y + 30, x + 8, y + 24);
  ctx.stroke();
  ctx.restore();
}

/* ---------- the lamp room ---------- */

function drawLampRoom(ctx, state) {
  ctx.fillStyle = '#2b2430';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.fillStyle = '#3a3040';
  ctx.fillRect(0, 0, VIEW_WIDTH, 470);
  ctx.fillStyle = '#241d28';
  ctx.fillRect(0, 470, VIEW_WIDTH, 180);
  // The great lamp, centre of the room and of the story.
  const cx = 640;
  const lit = state.flags.lampLit;
  if (lit) {
    const glow = ctx.createRadialGradient(cx, 280, 20, cx, 280, 420);
    glow.addColorStop(0, 'rgba(255,210,122,0.55)');
    glow.addColorStop(1, 'rgba(255,210,122,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(180, 0, 920, 640);
  }
  ctx.fillStyle = '#1c1620';
  ctx.fillRect(cx - 130, 380, 260, 90);
  ctx.fillStyle = '#3a2c22';
  ctx.fillRect(cx - 90, 330, 180, 60);
  ctx.fillStyle = lit ? PALETTE.lampGold : '#5a5348';
  ctx.beginPath();
  ctx.arc(cx, 270, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1c1620';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(cx, 270, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#1c1620';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx, 208);
  ctx.lineTo(cx, 332);
  ctx.moveTo(cx - 62, 270);
  ctx.lineTo(cx + 62, 270);
  ctx.stroke();
  ctx.fillStyle = '#2b3247';
  ctx.beginPath();
  ctx.moveTo(cx - 110, 200);
  ctx.lineTo(cx + 110, 200);
  ctx.lineTo(cx, 150);
  ctx.closePath();
  ctx.fill();
  if (lit) {
    ctx.fillStyle = 'rgba(255,210,122,0.35)';
    ctx.beginPath();
    ctx.moveTo(cx - 50, 270);
    ctx.lineTo(cx - 260, 180);
    ctx.lineTo(cx - 260, 360);
    ctx.lineTo(cx - 50, 270);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx + 50, 270);
    ctx.lineTo(cx + 260, 180);
    ctx.lineTo(cx + 260, 360);
    ctx.lineTo(cx + 50, 270);
    ctx.closePath();
    ctx.fill();
  }
  // The storm window: black clouds and the ship's far light.
  ctx.fillStyle = '#141c33';
  ctx.fillRect(980, 200, 150, 180);
  ctx.fillStyle = '#2c3a5e';
  ctx.beginPath();
  ctx.ellipse(1020, 240, 60, 26, 0, 0, Math.PI * 2);
  ctx.ellipse(1080, 260, 70, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = lit ? '#ffd27a' : '#8a7a5a';
  ctx.beginPath();
  ctx.arc(1055, 340, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#4a3226';
  ctx.lineWidth = 5;
  ctx.strokeRect(980, 200, 150, 180);
  // The stairs down.
  ctx.fillStyle = '#4a3226';
  for (let i = 0; i < 4; i += 1) {
    ctx.fillRect(120, 470 + i * 16, 130 - i * 18, 12);
  }
}

/* ---------- Maren ---------- */

function drawMaren(ctx, state) {
  const player = state.player;
  const x = player.x;
  const y = GROUND_Y + 4;
  const bob = player.walking ? Math.sin(state.time * 10) * 3 : Math.sin(state.time * 2) * 1.5;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(player.facing, 1);
  // Cloak: a dark silhouette with a red scarf, readable at a glance.
  ctx.fillStyle = PALETTE.cloak;
  ctx.beginPath();
  ctx.moveTo(-26, 0);
  ctx.quadraticCurveTo(-30, -70, -12, -84);
  ctx.lineTo(12, -84);
  ctx.quadraticCurveTo(30, -70, 26, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.scarf;
  ctx.fillRect(-14, -82, 28, 10);
  ctx.beginPath();
  ctx.moveTo(10, -74);
  ctx.quadraticCurveTo(26, -60, 22, -44);
  ctx.lineTo(14, -48);
  ctx.quadraticCurveTo(16, -62, 6, -72);
  ctx.closePath();
  ctx.fill();
  // Head, hair bun, and a face in profile.
  ctx.fillStyle = PALETTE.skin;
  ctx.beginPath();
  ctx.arc(0, -98, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a2a1e';
  ctx.beginPath();
  ctx.arc(-2, -104, 14, Math.PI, 0);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-12, -112, 7, 0, Math.PI * 2);
  ctx.fill();
  // The lantern in her hand: a small warm glow.
  ctx.fillStyle = '#2b3247';
  ctx.fillRect(18, -52, 14, 20);
  ctx.fillStyle = state.flags.lampLit ? PALETTE.lampGold : PALETTE.windowWarm;
  ctx.fillRect(21, -48, 8, 12);
  ctx.fillStyle = `rgba(255,207,125,${state.flags.lampLit ? 0.4 : 0.22})`;
  ctx.beginPath();
  ctx.arc(25, -42, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/* ---------- hotspot markers, dialogue, inventory ---------- */

function drawHotspotMarkers(ctx, state) {
  const pulse = 0.6 + Math.sin(state.time * 3) * 0.25;
  for (const hotspot of hotspotsFor(state)) {
    const cx = hotspot.x + hotspot.w / 2;
    const cy = hotspot.y + hotspot.h / 2;
    const hovered = state.hovered === hotspot.id || state.tabbed === hotspot.id;
    ctx.strokeStyle = hovered ? '#ffd27a' : `rgba(255,210,122,${pulse})`;
    ctx.lineWidth = hovered ? 3 : 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 12 + (hovered ? 3 : 0), 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = hovered ? '#ffd27a' : `rgba(255,210,122,${pulse})`;
    ctx.beginPath();
    ctx.arc(cx, cy, 3.5, 0, Math.PI * 2);
    ctx.fill();
    // The label pill: every hotspot says what it is, so the scene reads at a glance.
    ctx.font = `600 13px ${UI_FONT}`;
    const labelWidth = ctx.measureText(hotspot.label).width + 16;
    const lx = Math.max(6, Math.min(VIEW_WIDTH - labelWidth - 6, cx - labelWidth / 2));
    const ly = hotspot.y - 26;
    ctx.fillStyle = 'rgba(16,20,31,0.82)';
    ctx.beginPath();
    ctx.roundRect(lx, ly, labelWidth, 20, 10);
    ctx.fill();
    ctx.fillStyle = '#f2ead8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(hotspot.label, lx + labelWidth / 2, ly + 11);
  }
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

function drawDialogue(ctx, state) {
  if (!state.dialogue) return;
  const boxX = 90;
  const boxY = DIALOGUE_Y - 6;
  const boxW = VIEW_WIDTH - 180;
  const boxH = 92;
  ctx.fillStyle = 'rgba(16,20,31,0.88)';
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 12);
  ctx.stroke();
  ctx.fillStyle = PALETTE.accent;
  ctx.font = `700 15px ${UI_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(state.dialogue.speaker.toUpperCase(), boxX + 22, boxY + 26);
  ctx.fillStyle = PALETTE.paper;
  ctx.font = `18px ${TITLE_FONT}`;
  wrapText(ctx, state.dialogue.text, boxX + 22, boxY + 54, boxW - 44, 24);
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let lineY = y;
  for (const word of words) {
    const trial = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(trial).width > maxWidth && line !== '') {
      ctx.fillText(line, x, lineY);
      line = word;
      lineY += lineHeight;
    } else {
      line = trial;
    }
  }
  ctx.fillText(line, x, lineY);
}

function drawInventory(ctx, state) {
  ctx.fillStyle = 'rgba(16,20,31,0.94)';
  ctx.fillRect(0, INVENTORY_Y, VIEW_WIDTH, VIEW_HEIGHT - INVENTORY_Y);
  ctx.strokeStyle = 'rgba(255,180,84,0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, INVENTORY_Y + 0.5);
  ctx.lineTo(VIEW_WIDTH, INVENTORY_Y + 0.5);
  ctx.stroke();
  ctx.fillStyle = '#c9b896';
  ctx.font = `700 12px ${UI_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('MAREN’S PACK', 24, INVENTORY_Y + 26);
  ctx.fillStyle = '#8a7a5a';
  ctx.font = `12px ${UI_FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText('Click an item, then click where to use it  ·  H hints  ·  Esc close', VIEW_WIDTH - 24, INVENTORY_Y + 26);
  ctx.textAlign = 'left';
  const slotSize = 52;
  const slotGap = 10;
  const startX = 24;
  for (let slot = 0; slot < 8; slot += 1) {
    const x = startX + slot * (slotSize + slotGap);
    const y = INVENTORY_Y + 36 - 8;
    const itemId = state.inventory.items[slot];
    const selected = itemId && state.inventory.selected === itemId;
    ctx.fillStyle = selected ? 'rgba(255,180,84,0.28)' : 'rgba(255,255,255,0.06)';
    ctx.beginPath();
    ctx.roundRect(x, y, slotSize, slotSize, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? PALETTE.accent : 'rgba(255,255,255,0.22)';
    ctx.lineWidth = selected ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, slotSize, slotSize, 8);
    ctx.stroke();
    if (itemId) drawItemIcon(ctx, itemId, x + slotSize / 2, y + slotSize / 2, 0.9);
  }
  // The hovered or selected item's name, beside the slots.
  const named = state.inventory.selected ?? state.hoverItem ?? null;
  if (named) {
    ctx.fillStyle = PALETTE.paper;
    ctx.font = `600 14px ${UI_FONT}`;
    ctx.fillText(ITEM_DEFS[named].label, startX + 8 * (slotSize + slotGap) + 8, INVENTORY_Y + 30);
    ctx.fillStyle = '#c9b896';
    ctx.font = `13px ${UI_FONT}`;
    wrapText(ctx, ITEM_DEFS[named].blurb, startX + 8 * (slotSize + slotGap) + 8, INVENTORY_Y + 52, 560, 18);
  }
  // The hover label follows the cursor.
  if (state.cursorLabel) {
    ctx.font = `600 13px ${UI_FONT}`;
    const w = ctx.measureText(state.cursorLabel).width + 16;
    const lx = Math.max(6, Math.min(VIEW_WIDTH - w - 6, state.cursorX + 14));
    const ly = Math.max(6, state.cursorY - 30);
    ctx.fillStyle = 'rgba(16,20,31,0.9)';
    ctx.beginPath();
    ctx.roundRect(lx, ly, w, 22, 11);
    ctx.fill();
    ctx.fillStyle = PALETTE.accent;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.cursorLabel, lx + w / 2, ly + 12);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }
}

function drawHint(ctx, state) {
  const { hint } = state;
  ctx.font = `15px ${UI_FONT}`;
  const w = ctx.measureText(hint).width + 32;
  const x = (VIEW_WIDTH - w) / 2;
  const y = 24;
  ctx.fillStyle = 'rgba(16,20,31,0.9)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, 34, 17);
  ctx.fill();
  ctx.strokeStyle = PALETTE.accent;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, 34, 17);
  ctx.stroke();
  ctx.fillStyle = PALETTE.paper;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`Hint: ${hint}`, VIEW_WIDTH / 2, y + 18);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(10,13,24,0.72)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.fillStyle = PALETTE.paper;
  ctx.font = `700 54px ${TITLE_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('The Lighthouse Keeper’s', VIEW_WIDTH / 2, 250);
  ctx.fillText('Last Night', VIEW_WIDTH / 2, 316);
  ctx.fillStyle = PALETTE.accent;
  ctx.font = `20px ${TITLE_FONT}`;
  ctx.fillText('A small point-and-click story about one lamp, one storm, and one gull.', VIEW_WIDTH / 2, 368);
  ctx.fillStyle = '#c9b896';
  ctx.font = `16px ${UI_FONT}`;
  ctx.fillText('Click to walk · Click a glowing marker to use it · Click an item, then where to use it', VIEW_WIDTH / 2, 430);
  ctx.fillText('H hints · Tab cycle hotspots · Esc close · M sound on/off', VIEW_WIDTH / 2, 458);
  const pulse = 0.65 + Math.sin(state.time * 3) * 0.3;
  ctx.fillStyle = `rgba(255,180,84,${pulse})`;
  ctx.font = `700 22px ${UI_FONT}`;
  ctx.fillText('— Click anywhere to begin —', VIEW_WIDTH / 2, 530);
  ctx.textAlign = 'left';
}

function drawWin(ctx, state) {
  ctx.fillStyle = 'rgba(10,13,24,0.6)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.fillStyle = PALETTE.paper;
  ctx.font = `700 46px ${TITLE_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('The Lamp Is Lit', VIEW_WIDTH / 2, 200);
  ctx.fillStyle = PALETTE.accent;
  ctx.font = `20px ${TITLE_FONT}`;
  ctx.fillText('Far out on the black water, the ship turns toward the light.', VIEW_WIDTH / 2, 252);
  ctx.fillText('Maren smiles. The last night is the brightest.', VIEW_WIDTH / 2, 284);
  ctx.fillStyle = '#c9b896';
  ctx.font = `16px ${UI_FONT}`;
  ctx.fillText('Click anywhere to play again.', VIEW_WIDTH / 2, 340);
  ctx.textAlign = 'left';
}

/* ---------- inventory item icons, drawn in code ---------- */

export function drawItemIcon(ctx, itemId, cx, cy, scale) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  if (itemId === 'fish') drawFishIcon(ctx, 0, 0, 1);
  else if (itemId === 'key') drawKeyIcon(ctx, 0, 0, 1);
  else if (itemId === 'oil') drawOilCanIcon(ctx, 0, 0, 1);
  else if (itemId === 'matches') drawMatchesIcon(ctx, 0, 0, 1);
  ctx.restore();
}

function drawFishIcon(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#c8d8e8';
  ctx.beginPath();
  ctx.ellipse(0, 0, 18, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-16, 0);
  ctx.lineTo(-28, -9);
  ctx.lineTo(-28, 9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1c2436';
  ctx.beginPath();
  ctx.arc(10, -2, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawKeyIcon(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = '#d8b25a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(-8, 0, 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(20, 0);
  ctx.moveTo(14, 0);
  ctx.lineTo(14, 8);
  ctx.moveTo(20, 0);
  ctx.lineTo(20, 8);
  ctx.stroke();
  ctx.restore();
}

function drawOilCanIcon(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#7a4a2e';
  ctx.fillRect(-14, -12, 28, 26);
  ctx.fillStyle = '#5a3620';
  ctx.fillRect(-14, -18, 28, 8);
  ctx.strokeStyle = '#7a4a2e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(14, -8);
  ctx.quadraticCurveTo(26, -12, 24, -22);
  ctx.stroke();
  ctx.fillStyle = '#d8b25a';
  ctx.beginPath();
  ctx.arc(0, 2, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMatchesIcon(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#a03a2c';
  ctx.fillRect(-16, -10, 32, 20);
  ctx.fillStyle = '#e9dcc3';
  ctx.fillRect(-16, -10, 32, 5);
  ctx.strokeStyle = '#e9dcc3';
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * 9, 10);
    ctx.lineTo(i * 9 + 4, -4);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffd27a';
  ctx.beginPath();
  ctx.arc(-5, -6, 2.5, 0, Math.PI * 2);
  ctx.arc(4, -6, 2.5, 0, Math.PI * 2);
  ctx.arc(13, -6, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
