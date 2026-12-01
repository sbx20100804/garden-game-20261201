// The screenshot scenes behind ?shot=start|play|harvest|season. Each one plays the
// real rules forward from a fresh garden for a fixed number of days, steered by a
// simple autopilot (plant a spread of crops, water what is dry, harvest what is
// ripe, sell the basket), so every frame is what a real game looks like and the
// same seed always gives the same frame.
import { CROP_IDS, CROPS, GRID, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Plant a mixed bed: fast radishes up front, slow pumpkins at the back. */
function plantMixed(world) {
  const plan = [
    'radish', 'radish', 'carrot', 'carrot', 'sunflower', 'tomato',
    'carrot', 'radish', 'sunflower', 'tomato', 'pumpkin', 'pumpkin',
    'radish', 'carrot', 'sunflower', 'pumpkin', 'tomato', 'radish',
    'sunflower', 'tomato', 'carrot', 'radish', 'pumpkin', 'sunflower',
  ];
  const state = world.state;
  for (let i = 0; i < plan.length; i += 1) {
    const id = plan[i];
    if (state.seeds[id] <= 0) state.seeds[id] = 1;
    const col = i % GRID.cols;
    const row = Math.floor(i / GRID.cols);
    state.selected = { kind: 'seed', crop: id };
    const r = world.plotAt(col, row);
    world.actOn(col, row, 0, 0);
    if (r && r.crop) state.selected = { kind: 'can' };
  }
}

function waterAll(world) {
  const state = world.state;
  state.selected = { kind: 'can' };
  for (let row = 0; row < GRID.rows; row += 1) {
    for (let col = 0; col < GRID.cols; col += 1) {
      const plot = world.plotAt(col, row);
      if (!plot || !plot.crop || plot.moisture >= 2) continue;
      if (state.can <= 0) world.refillCan();
      world.actOn(col, row, 0, 0);
    }
  }
}

function harvestRipe(world, leaveStanding = 0) {
  let left = 0;
  for (let row = 0; row < GRID.rows; row += 1) {
    for (let col = 0; col < GRID.cols; col += 1) {
      const plot = world.plotAt(col, row);
      if (!plot || !world.isMature(plot)) continue;
      if (left < leaveStanding) {
        left += 1;
        continue;
      }
      world.harvestAt(col, row, 0, 0);
    }
  }
}

/** Clear every weed with the shovel, as a player would before replanting. */
function clearWeeds(world) {
  const state = world.state;
  state.selected = { kind: 'shovel' };
  for (let row = 0; row < GRID.rows; row += 1) {
    for (let col = 0; col < GRID.cols; col += 1) {
      const plot = world.plotAt(col, row);
      if (plot && plot.weed) world.actOn(col, row, 0, 0);
    }
  }
}

/**
 * Play `days` full days: plant once, then water + harvest + end day, daily.
 * The basket is sold each day but the last, so seeds stay affordable; on the
 * last day a few ripe crops are left standing for the camera. When `leaveRipe`
 * is true the last day's harvest is skipped, so ripe crops stand in the frame.
 */
function playDays(world, days, leaveRipe = false) {
  plantMixed(world);
  for (let d = 0; d < days; d += 1) {
    const last = d === days - 1;
    waterAll(world);
    clearWeeds(world);
    if (leaveRipe && last) harvestRipe(world, 6);
    else harvestRipe(world);
    if (!last) world.sellAll();
    // Top up seeds so the beds stay full as crops come out.
    const state = world.state;
    for (const id of CROP_IDS) {
      while (state.seeds[id] < 3 && state.coins >= CROPS[id].cost) {
        state.coins -= CROPS[id].cost;
        state.seeds[id] += 1;
      }
    }
    // Replant empty beds before the next day.
    for (let i = 0; i < GRID.cols * GRID.rows; i += 1) {
      const col = i % GRID.cols;
      const row = Math.floor(i / GRID.cols);
      const plot = world.plotAt(col, row);
      if (plot && !plot.crop && !plot.weed) {
        const id = CROP_IDS[i % CROP_IDS.length];
        if (state.seeds[id] > 0 && world.canGrowHere(id)) {
          state.selected = { kind: 'seed', crop: id };
          world.actOn(col, row, 0, 0);
        }
      }
    }
    if (world.endDay() & EVENT_OVER) break;
  }
  if (leaveRipe) {
    // One more watered day with no replanting and no harvest, so the crops
    // planted on the last day actually drink and ripen for the camera.
    waterAll(world);
    clearWeeds(world);
    world.endDay();
  }
}

/** A tidy seed pouch and purse for the camera, after a staged run spent them. */
function topUp(state, coins) {
  state.coins = coins;
  state.seeds = { radish: 3, carrot: 2, sunflower: 2, tomato: 1, pumpkin: 1 };
}

/** A morning's haul in the basket, for the camera: the staged run sells daily. */
function topBasket(state, counts) {
  state.harvest = { ...counts };
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the
 * best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'harvest' && name !== 'season') {
    // Title: a garden already a few days in, crops at every stage.
    playDays(world, 4, true);
    world.state.selected = { kind: 'can' };
    topUp(world.state, 64);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    playDays(world, 5, true);
    world.state.selected = { kind: 'can' };
    topUp(world.state, 86);
    topBasket(world.state, { radish: 3, carrot: 2, sunflower: 2, tomato: 1, pumpkin: 1 });
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'harvest') {
    playDays(world, 8, true);
    // Leave the ripe crops standing, basket already holding a haul.
    world.state.selected = { kind: 'can' };
    topUp(world.state, 132);
    topBasket(world.state, { radish: 6, carrot: 4, sunflower: 4, tomato: 3, pumpkin: 3 });
    return { screen: SCREEN_PLAY, best: 120 };
  }
  // season: play deep into Autumn, then show the festival summary.
  playDays(world, 39);
  world.state.coins = 420;
  world.state.totalEarned = 420;
  world.state.totalPlanted = 96;
  world.state.totalHarvested = 74;
  world.state.over = true;
  world.state.won = true;
  world.state.message = 'Harvest Festival! You beat the goal — what a garden!';
  return { screen: SCREEN_OVER, best: 420 };
}
