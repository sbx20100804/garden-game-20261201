// Sprout & Seasons — every tuning number, crop, season and colour in one place.
// The garden is a fixed 1280x720 logical area; the renderer scales it to the window,
// so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

// The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate.
export const STEP = 1 / 60;

// Garden grid: 6 beds across, 4 down. Plots are laid out from PLOT_ORIGIN.
export const GRID = { cols: 6, rows: 4, plot: 112, gap: 10 };
export const PLOT_ORIGIN = { x: 28, y: 96 };

/** Days in each season; a year is 4 seasons, 40 days, then the harvest festival. */
export const DAYS_PER_SEASON = 10;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const SEASON_COLORS = ['#7ec850', '#f2b13c', '#d97b2f', '#7fa8c9'];

export const START_COINS = 40;
/** Coins at the end of day 40 that wins the Harvest Festival. */
export const FESTIVAL_GOAL = 400;
/** How many plots one full watering can waters before it needs a refill at the well. */
export const CAN_CAPACITY = 8;
/** Chance a dry empty plot grows a weed overnight. */
export const WEED_CHANCE = 0.12;
/** Chance of rain on a new day (rain waters every plot for free). */
export const RAIN_CHANCE = 0.25;

/**
 * Crops. `days` is how many watered days it takes to mature. `seasons` lists the
 * seasons a crop likes: there it grows one extra step per watered day and sells
 * for 1.5x. Winter is too cold for tomato and pumpkin — they simply will not grow.
 */
export const CROPS = {
  radish:    { name: 'Radish',    days: 1, cost: 3,  sell: 8,  seasons: ['Spring', 'Summer', 'Autumn', 'Winter'], color: '#e5534b', leaf: '#4da34d' },
  carrot:    { name: 'Carrot',    days: 2, cost: 5,  sell: 15, seasons: ['Spring', 'Autumn', 'Winter'],                       color: '#ef8f2e', leaf: '#5aa843' },
  sunflower: { name: 'Sunflower', days: 2, cost: 6,  sell: 18, seasons: ['Spring', 'Summer'],                             color: '#f2c94c', leaf: '#4da34d' },
  tomato:    { name: 'Tomato',    days: 3, cost: 8,  sell: 28, seasons: ['Summer'],                                       color: '#d9392b', leaf: '#3f8f3a' },
  pumpkin:   { name: 'Pumpkin',   days: 4, cost: 12, sell: 45, seasons: ['Autumn'],                                       color: '#e07b1f', leaf: '#4d8a3f' },
};
export const CROP_IDS = ['radish', 'carrot', 'sunflower', 'tomato', 'pumpkin'];
/** Growth stages shown on the plant: seed, sprout, growing, mature. */
export const STAGES = ['seed', 'sprout', 'growing', 'mature'];

export const TOOLS = { CAN: 'can', SHOVEL: 'shovel' };

export const PALETTE = {
  skyTop: '#aee3f5',
  skyBottom: '#e8f7d9',
  grass: '#79b657',
  grassDark: '#639c46',
  soilDry: '#8a5a33',
  soilMoist: '#5f3d22',
  soilEdge: '#6e4526',
  bedWood: '#a4713f',
  panel: '#fff8e7',
  panelEdge: '#d9c48f',
  text: '#2e2418',
  muted: '#7a6a52',
  coin: '#f2c94c',
  water: '#4aa8e0',
  weed: '#3f7a2e',
  well: '#8d99ae',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best festival score is kept between visits (this browser only). */
export const BEST_KEY = 'sprout-and-seasons.best';
