import { STEP } from './config.js';
import { createAudio } from './audio.js';
import { bindControls } from './input.js';
import { createCabinet } from './render.js';
import { stageScene } from './shots.js';
import { newRun, stepRun } from './world.js';

const canvas = document.querySelector('#cabinet');
const announcer = document.querySelector('#announcer');
const draw = createCabinet(canvas);
const query = new URLSearchParams(location.search);
const requestedSeed = query.get('seed');
const shot = query.get('shot');
const seed = () => requestedSeed === null ? (Math.random() * 4294967296) >>> 0 : Number(requestedSeed) >>> 0;
const recordKey = 'arcbloom.record';

function announce(message) {
  announcer.textContent = message;
}

function readRecord() {
  try {
    return Math.max(0, Number(localStorage.getItem(recordKey)) || 0);
  } catch {
    return 0;
  }
}

function launch() {
  let world = newRun(seed());
  let best = readRecord();
  let screen = 'title';
  let last = performance.now();
  let debt = 0;
  const audio = createAudio();
  const controls = bindControls(canvas, handleAction);

  function start() {
    world = newRun(seed());
    screen = 'play';
    debt = STEP;
    last = performance.now();
    announce('Wave 1. 3 lives.');
  }

  function handleAction(action) {
    audio.unlock();
    if (action === 'mute') {
      announce(audio.toggle() ? 'Sound muted.' : 'Sound enabled.');
    } else if (action === 'restart' || (action === 'confirm' && (screen === 'over' || screen === 'title'))) {
      start();
    } else if (action === 'pause' || action === 'confirm') {
      if (screen === 'paused') {
        screen = 'play';
        announce('Resumed.');
      } else if (screen === 'play' && action === 'pause') {
        screen = 'paused';
        controls.clear();
        announce('Paused.');
      }
    }
  }

  function frame(now) {
    const elapsed = Math.max(0, Math.min((now - last) / 1000, 0.075));
    last = now;
    const events = [];
    if (screen === 'play') {
      debt += elapsed;
      const input = controls.sample();
      while (debt >= STEP && world.lives) {
        stepRun(world, input, STEP);
        events.push(...world.events);
        debt -= STEP;
      }
      if (world.score > best) {
        best = world.score;
        try { localStorage.setItem(recordKey, String(best)); } catch {}
      }
      if (!world.lives) {
        screen = 'over';
        announce('Game over. Final score ' + world.score + '. Last hit: ' + world.cause + '.');
      } else if (events.includes('hit')) {
        announce(world.cause + '. Lives left: ' + world.lives + '.');
      } else if (events.includes('wave')) {
        announce('Wave ' + world.wave + (world.wave % 5 === 0 ? '. Crown orchid incoming.' : '.'));
      }
    } else {
      debt = 0;
    }
    audio.play(events, screen === 'play');
    draw(world, screen, best, controls.aim, screen === 'title' ? now / 1000 : world.time);
    requestAnimationFrame(frame);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === 'play') {
      screen = 'paused';
      controls.clear();
      announce('Paused.');
    }
  });
  announce('Arcbloom. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (['start', 'play', 'end'].includes(shot)) {
  const scene = stageScene(newRun(requestedSeed === null ? 24 : seed()), shot);
  const { world } = scene;
  draw(world, scene.screen, world.score, scene.aim, scene.time);
  announce(shot + ' scene. Score ' + world.score + '. Lives ' + world.lives + '. Wave ' + world.wave + '.');
  document.documentElement.dataset.shot = scene.screen;
  window.__shotReady = true;
} else {
  launch();
}
