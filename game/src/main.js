// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps, and the renderer paints what is there. The game moves between five
// screens: title, play, paused, the night report, and the festival summary.
//
// ?seed=N fixes the weather and weeds. ?shot=start|play|harvest|season (with
// &seed=N) stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, CROP_IDS, CROPS, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  createWorld, EVENT_BUY, EVENT_DAY, EVENT_ERROR, EVENT_HARVEST,
  EVENT_OVER, EVENT_PLANT, EVENT_SELL, EVENT_WATER,
} from './world.js';
import { createInput } from './input.js';
import {
  createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_REPORT,
  SCREEN_TITLE, hitAreas,
} from './render.js';
import { stageShot } from './shots.js';
import { createSound } from './sound.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const sound = createSound();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  // In the play scenes the watering can hangs from the cursor over a bed,
  // as if the player were about to water it; elsewhere the cursor stays out.
  const mouse = (name === 'play' || name === 'harvest')
    ? { x: 420, y: 400, inside: true }
    : { x: 640, y: 360, inside: false };
  let painted = 0;
  function paint() {
    renderer.draw(world.state, world, scene.screen, scene.best, mouse, STEP);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  const areas = hitAreas();
  let screen = SCREEN_TITLE;
  let best = readBest();
  let muted = false;
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each harvest.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Plant seeds, water them, harvest when ready.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    const total = world.state.coins + world.state.totalEarned;
    if (total > best) {
      best = total;
      saveBest(best);
    }
    announce(world.state.won
      ? `Harvest Festival! You earned ${world.state.totalEarned} coins.`
      : `The year is over. You earned ${world.state.totalEarned} coins.`);
  }

  function playSound(events) {
    if (events & EVENT_PLANT) sound.plant();
    else if (events & EVENT_WATER) sound.water();
    else if (events & EVENT_HARVEST) sound.harvest();
    else if (events & (EVENT_BUY | EVENT_SELL)) sound.coin();
    else if (events & EVENT_DAY) sound.day();
    else if (events & EVENT_ERROR) sound.error();
  }

  /** Route one click: panels and buttons first, then the garden beds. */
  function handleClick(p) {
    if (screen === SCREEN_TITLE) {
      startGame();
      return;
    }
    if (screen === SCREEN_OVER) {
      startGame();
      return;
    }
    if (screen === SCREEN_REPORT) {
      screen = SCREEN_PLAY;
      announce(`Day ${world.state.day}. Keep gardening.`);
      return;
    }
    if (screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      return;
    }
    // Top bar buttons.
    if (p.x >= areas.endDay.x && p.x <= areas.endDay.x + areas.endDay.w
      && p.y >= areas.endDay.y && p.y <= areas.endDay.y + areas.endDay.h) {
      const events = world.endDay();
      playSound(events);
      if (events & EVENT_OVER) endGame();
      else screen = SCREEN_REPORT;
      return;
    }
    if (p.x >= areas.pause.x && p.x <= areas.pause.x + areas.pause.w
      && p.y >= areas.pause.y && p.y <= areas.pause.y + areas.pause.h) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
      return;
    }
    if (p.x >= areas.mute.x && p.x <= areas.mute.x + areas.mute.w
      && p.y >= areas.mute.y && p.y <= areas.mute.y + areas.mute.h) {
      muted = sound.toggleMute();
      world.state.message = muted ? 'Sound off.' : 'Sound on.';
      return;
    }
    // Well: refill the can.
    if (p.x >= areas.well.x && p.x <= areas.well.x + areas.well.w
      && p.y >= areas.well.y && p.y <= areas.well.y + areas.well.h) {
      playSound(world.refillCan());
      return;
    }
    // Tools.
    if (p.x >= areas.toolCan.x && p.x <= areas.toolCan.x + areas.toolCan.w
      && p.y >= areas.toolCan.y && p.y <= areas.toolCan.y + areas.toolCan.h) {
      world.state.selected = { kind: 'can' };
      world.state.message = 'Watering can in hand — click a bed to water it.';
      return;
    }
    if (p.x >= areas.toolShovel.x && p.x <= areas.toolShovel.x + areas.toolShovel.w
      && p.y >= areas.toolShovel.y && p.y <= areas.toolShovel.y + areas.toolShovel.h) {
      world.state.selected = { kind: 'shovel' };
      world.state.message = 'Shovel in hand — click a weed to clear it.';
      return;
    }
    // Seed shop rows and buy buttons.
    for (const s of areas.seeds) {
      if (p.x >= s.buy.x && p.x <= s.buy.x + s.buy.w && p.y >= s.buy.y && p.y <= s.buy.y + s.buy.h) {
        playSound(world.buySeed(s.id));
        return;
      }
      if (p.x >= s.row.x && p.x <= s.row.x + s.row.w && p.y >= s.row.y && p.y <= s.row.y + s.row.h) {
        world.state.selected = { kind: 'seed', crop: s.id };
        world.state.message = `${CROPS[s.id].name} seeds selected — click an empty bed to plant.`;
        return;
      }
    }
    // Harvest basket rows (sell one) and Sell all.
    if (p.x >= areas.sellAll.x && p.x <= areas.sellAll.x + areas.sellAll.w
      && p.y >= areas.sellAll.y && p.y <= areas.sellAll.y + areas.sellAll.h) {
      playSound(world.sellAll());
      return;
    }
    for (const h of areas.harvest) {
      if (p.x >= h.row.x && p.x <= h.row.x + h.row.w && p.y >= h.row.y && p.y <= h.row.y + h.row.h) {
        playSound(world.sellOne(h.id));
        return;
      }
    }
    // Garden beds: harvest a ripe crop, else apply the selected tool/seed.
    for (const plot of areas.plots) {
      const r = plot.rect;
      if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) {
        const target = world.plotAt(plot.col, plot.row);
        if (target && world.isMature(target) && world.state.selected.kind !== 'shovel') {
          const events = world.harvestAt(plot.col, plot.row, p.x, p.y);
          playSound(events);
          if (events & EVENT_HARVEST) announce(world.state.message);
        } else {
          const events = world.actOn(plot.col, plot.row, p.x, p.y);
          playSound(events);
        }
        return;
      }
    }
  }

  function handleKeys() {
    for (const key of input.takeKeys()) {
      if (key === ' ' || key === 'enter') {
        if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame();
        else if (screen === SCREEN_REPORT) screen = SCREEN_PLAY;
        else if (screen === SCREEN_PLAY) {
          const events = world.endDay();
          playSound(events);
          if (events & EVENT_OVER) endGame();
          else screen = SCREEN_REPORT;
        } else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
      } else if (key === 'p') {
        if (screen === SCREEN_PLAY) {
          screen = SCREEN_PAUSED;
          announce('Paused.');
        } else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
      } else if (key === 'm') {
        muted = sound.toggleMute();
        world.state.message = muted ? 'Sound off.' : 'Sound on.';
      } else if (key === 'w') {
        world.state.selected = { kind: 'can' };
        world.state.message = 'Watering can in hand — click a bed to water it.';
      } else if (key === 's') {
        world.state.selected = { kind: 'shovel' };
        world.state.message = 'Shovel in hand — click a weed to clear it.';
      } else if (key === 'r' && screen === SCREEN_PLAY) {
        playSound(world.refillCan());
      } else if (key >= '1' && key <= '5' && screen === SCREEN_PLAY) {
        const id = CROP_IDS[Number(key) - 1];
        world.state.selected = { kind: 'seed', crop: id };
        world.state.message = `${CROPS[id].name} seeds selected — click an empty bed to plant.`;
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleKeys();
    for (const click of input.takeClicks()) handleClick(click);
    if (screen === SCREEN_PLAY || screen === SCREEN_TITLE) {
      while (accumulator >= STEP && (screen === SCREEN_PLAY || screen === SCREEN_TITLE)) {
        world.step(STEP);
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, world, screen, best, input.mouse, STEP);
  }

  // Leaving the tab pauses a running game rather than letting a day sit unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Sprout and Seasons. Click to start planting.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
