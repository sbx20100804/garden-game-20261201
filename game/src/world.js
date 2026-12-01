// The garden itself: plots, crops, water, seasons, coins and the day cycle.
// No drawing here and no input: the renderer paints this state, main.js drives it.
import {
  CAN_CAPACITY, CROP_IDS, CROPS, DAYS_PER_SEASON, FESTIVAL_GOAL, GRID,
  RAIN_CHANCE, SEASONS, STAGES, START_COINS, WEED_CHANCE,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_DAY = 8;
export const EVENT_OVER = 16;
export const EVENT_ERROR = 32;
export const EVENT_BUY = 64;
export const EVENT_SELL = 128;

export function createWorld(random) {
  const state = {
    day: 1,
    coins: START_COINS,
    seeds: { radish: 3, carrot: 2, sunflower: 1, tomato: 0, pumpkin: 0 },
    harvest: { radish: 0, carrot: 0, sunflower: 0, tomato: 0, pumpkin: 0 },
    can: CAN_CAPACITY,
    weather: 'sun',
    forecast: 'sun',
    plots: [],
    selected: { kind: 'seed', crop: 'radish' },
    floats: [],
    message: 'Plant some radishes, then water them.',
    dayReport: null,
    over: false,
    won: false,
    totalEarned: 0,
    totalHarvested: 0,
    totalPlanted: 0,
  };

  function seasonName() {
    return SEASONS[Math.floor((state.day - 1) / DAYS_PER_SEASON) % 4];
  }
  function dayInSeason() {
    return ((state.day - 1) % DAYS_PER_SEASON) + 1;
  }
  function seasonIndex() {
    return Math.floor((state.day - 1) / DAYS_PER_SEASON) % 4;
  }
  function likedSeason(cropId) {
    return CROPS[cropId].seasons.includes(seasonName());
  }
  function sellPrice(cropId) {
    const base = CROPS[cropId].sell;
    return likedSeason(cropId) ? Math.round(base * 1.5) : base;
  }
  function canGrowHere(cropId) {
    // Winter is too cold for tomato and pumpkin: they will not grow at all.
    return !(seasonName() === 'Winter' && (cropId === 'tomato' || cropId === 'pumpkin'));
  }
  function stageOf(plot) {
    if (!plot.crop) return 0;
    const crop = CROPS[plot.crop];
    const ratio = Math.min(1, plot.progress / crop.days);
    if (ratio >= 1) return 3;
    if (ratio >= 0.66) return 2;
    if (ratio > 0) return 1;
    return 0;
  }
  function isMature(plot) {
    return !!plot.crop && plot.progress >= CROPS[plot.crop].days;
  }
  function plotAt(col, row) {
    if (col < 0 || col >= GRID.cols || row < 0 || row >= GRID.rows) return null;
    return state.plots[row * GRID.cols + col];
  }

  function reset() {
    state.day = 1;
    state.coins = START_COINS;
    state.seeds = { radish: 3, carrot: 2, sunflower: 1, tomato: 0, pumpkin: 0 };
    state.harvest = { radish: 0, carrot: 0, sunflower: 0, tomato: 0, pumpkin: 0 };
    state.can = CAN_CAPACITY;
    state.weather = 'sun';
    state.forecast = random() < RAIN_CHANCE ? 'rain' : 'sun';
    state.plots = [];
    for (let i = 0; i < GRID.cols * GRID.rows; i += 1) {
      state.plots.push({ crop: null, progress: 0, moisture: 0, weed: false });
    }
    state.selected = { kind: 'seed', crop: 'radish' };
    state.floats = [];
    state.message = 'Plant some radishes, then water them.';
    state.dayReport = null;
    state.over = false;
    state.won = false;
    state.totalEarned = 0;
    state.totalHarvested = 0;
    state.totalPlanted = 0;
  }

  function addFloat(x, y, text, color) {
    state.floats.push({ x, y, text, color, life: 1 });
  }

  /** Apply the selected tool/seed to a plot. Returns an event bitmask. */
  function actOn(col, row, px, py) {
    const plot = plotAt(col, row);
    if (!plot || state.over) return EVENT_NONE;
    const sel = state.selected;
    if (sel.kind === 'seed') {
      const cropId = sel.crop;
      if (plot.weed) {
        state.message = 'A weed blocks this bed — clear it with the shovel first.';
        return EVENT_ERROR;
      }
      if (plot.crop) {
        state.message = 'Something is already growing here.';
        return EVENT_ERROR;
      }
      if (state.seeds[cropId] <= 0) {
        state.message = `No ${CROPS[cropId].name} seeds left — buy more in the shop.`;
        return EVENT_ERROR;
      }
      if (!canGrowHere(cropId)) {
        state.message = `Too cold for ${CROPS[cropId].name} in ${seasonName()}.`;
        return EVENT_ERROR;
      }
      state.seeds[cropId] -= 1;
      plot.crop = cropId;
      plot.progress = 0;
      state.totalPlanted += 1;
      state.message = `${CROPS[cropId].name} planted. Keep it watered!`;
      addFloat(px, py - 10, 'planted', '#3f8f3a');
      return EVENT_PLANT;
    }
    if (sel.kind === 'can') {
      if (state.can <= 0) {
        state.message = 'The can is empty — refill it at the well.';
        return EVENT_ERROR;
      }
      if (plot.moisture >= 2) {
        state.message = 'This bed is soaked already.';
        return EVENT_ERROR;
      }
      state.can -= 1;
      plot.moisture = Math.min(2, plot.moisture + 1);
      addFloat(px, py - 10, '+water', '#4aa8e0');
      return EVENT_WATER;
    }
    // Shovel: clear a weed, or dig up a crop to free the bed.
    if (plot.weed) {
      plot.weed = false;
      state.message = 'Weed cleared.';
      return EVENT_PLANT;
    }
    if (plot.crop) {
      plot.crop = null;
      plot.progress = 0;
      state.message = 'Dug up. The bed is free again.';
      return EVENT_PLANT;
    }
    state.message = 'Nothing to dig here.';
    return EVENT_ERROR;
  }

  /** Harvest a mature crop into the harvest basket (sell it from the panel). */
  function harvestAt(col, row, px, py) {
    const plot = plotAt(col, row);
    if (!plot || state.over || !isMature(plot)) return EVENT_NONE;
    const cropId = plot.crop;
    state.harvest[cropId] += 1;
    state.totalHarvested += 1;
    plot.crop = null;
    plot.progress = 0;
    state.message = `${CROPS[cropId].name} harvested — sell it from the basket.`;
    addFloat(px, py - 10, `+1 ${CROPS[cropId].name}`, CROPS[cropId].color);
    return EVENT_HARVEST;
  }

  function buySeed(cropId) {
    const crop = CROPS[cropId];
    if (state.coins < crop.cost) {
      state.message = `Not enough coins for ${crop.name} seeds (${crop.cost}c).`;
      return EVENT_ERROR;
    }
    state.coins -= crop.cost;
    state.seeds[cropId] += 1;
    state.message = `Bought 1 ${crop.name} seed for ${crop.cost}c.`;
    return EVENT_BUY;
  }

  function sellOne(cropId) {
    if (state.harvest[cropId] <= 0) return EVENT_NONE;
    const price = sellPrice(cropId);
    state.harvest[cropId] -= 1;
    state.coins += price;
    state.totalEarned += price;
    state.message = `Sold ${CROPS[cropId].name} for ${price}c${likedSeason(cropId) ? ' (in-season bonus!)' : ''}.`;
    return EVENT_SELL;
  }

  function sellAll() {
    let earned = 0;
    let count = 0;
    for (const id of CROP_IDS) {
      while (state.harvest[id] > 0) {
        earned += sellPrice(id);
        state.harvest[id] -= 1;
        count += 1;
      }
    }
    if (count === 0) {
      state.message = 'The basket is empty — harvest something first.';
      return EVENT_ERROR;
    }
    state.coins += earned;
    state.totalEarned += earned;
    state.message = `Sold ${count} crops for ${earned}c.`;
    return EVENT_SELL;
  }

  function refillCan() {
    if (state.can >= CAN_CAPACITY) {
      state.message = 'The can is already full.';
      return EVENT_NONE;
    }
    state.can = CAN_CAPACITY;
    state.message = 'Can refilled at the well.';
    return EVENT_WATER;
  }

  /** End the day: crops drink, grow, weeds sprout, weather rolls for tomorrow. */
  function endDay() {
    if (state.over) return EVENT_NONE;
    let grew = 0;
    let matured = 0;
    let weeds = 0;
    const rained = state.forecast === 'rain';
    for (const plot of state.plots) {
      if (plot.crop) {
        const before = stageOf(plot);
        if (plot.moisture > 0) {
          plot.progress += likedSeason(plot.crop) ? 2 : 1;
          grew += 1;
        }
        plot.moisture = Math.max(0, plot.moisture - 1);
        if (before < 3 && isMature(plot)) matured += 1;
      } else if (!plot.weed && random() < WEED_CHANCE) {
        plot.weed = true;
        weeds += 1;
      }
    }
    if (rained) {
      for (const plot of state.plots) plot.moisture = 2;
    }
    state.weather = state.forecast;
    state.forecast = random() < RAIN_CHANCE ? 'rain' : 'sun';
    state.day += 1;
    state.dayReport = { grew, matured, weeds, rained, day: state.day - 1 };
    if (state.day > DAYS_PER_SEASON * 4) {
      state.over = true;
      state.won = state.coins + state.totalEarned >= FESTIVAL_GOAL;
      state.message = state.won
        ? 'Harvest Festival! You beat the goal — what a garden!'
        : 'The year is over. The festival goal was out of reach this time.';
      return EVENT_DAY | EVENT_OVER;
    }
    state.message = rained
      ? `Day ${state.day}: rain watered every bed for free!`
      : `Day ${state.day} of ${seasonName()} — keep the beds watered.`;
    return EVENT_DAY;
  }

  function step(dt) {
    // Floating texts drift up and fade; nothing else ticks in real time.
    for (const f of state.floats) {
      f.y -= 28 * dt;
      f.life -= dt * 0.9;
    }
    state.floats = state.floats.filter((f) => f.life > 0);
  }

  function plotInfo(plot) {
    if (!plot) return '';
    if (plot.weed) return 'Weed — clear it with the shovel.';
    if (!plot.crop) return plot.moisture > 0 ? 'Empty bed — moist soil.' : 'Empty bed — dry soil.';
    const crop = CROPS[plot.crop];
    const stage = STAGES[stageOf(plot)];
    const water = plot.moisture === 0 ? 'dry' : plot.moisture === 1 ? 'moist' : 'soaked';
    if (isMature(plot)) return `${crop.name} — ready to harvest! (${water})`;
    return `${crop.name} — ${stage}, ${water} soil.`;
  }

  reset();
  return {
    state, reset, seasonName, dayInSeason, seasonIndex, likedSeason, sellPrice,
    canGrowHere, stageOf, isMature, plotAt, actOn, harvestAt, buySeed, sellOne,
    sellAll, refillCan, endDay, step, plotInfo,
  };
}
