// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps, and the renderer paints what is there. The game moves between
// three screens: title, play and win.
//
// ?shot=cover|puzzle|dialogue|ending stages that scene instead of running the loop,
// paints it twice and sets window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { createGame, hasWon, stepGame } from './world.js';
import { createInput, takeInputEvents } from './input.js';
import { createRenderer } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const state = createGame();
const renderer = createRenderer(canvas);
const audio = createAudio();
// A read handle for play-testing and debugging; the game never calls it.
window.__game = state;

function runShot(name) {
  const scene = stageShot(name, state);
  let painted = 0;
  function paint() {
    renderer.draw(state, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, state, { onFirstGesture: () => audio.ensure() });
  let screen = 'title';
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function playEvents(events) {
    for (const event of events) {
      if (event === 'win') {
        screen = 'win';
        announce('The lamp is lit. The ship is safe. You win.');
      }
      audio.play(event);
    }
  }

  function handleInput() {
    const events = takeInputEvents(input);
    if (events.includes('mute')) audio.setMuted(!audio.muted);
    if (events.includes('restart')) screen = 'play';
    playEvents(events);
    if (screen === 'title' && state.flags.started) {
      screen = 'play';
      announce('Playing. Light the lamp before the ship rounds the point.');
    }
    if (screen === 'play' && hasWon(state)) screen = 'win';
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleInput();
    if (screen === 'play') {
      while (accumulator >= STEP) {
        playEvents(stepGame(state, STEP));
        accumulator -= STEP;
        if (hasWon(state)) screen = 'win';
      }
    } else {
      accumulator = 0;
      state.time += 1 / 60;
    }
    renderer.draw(state, screen);
  }

  // Leaving the tab keeps the world still rather than letting time run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) accumulator = 0;
  });

  announce('The Lighthouse Keeper’s Last Night. Click anywhere to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
