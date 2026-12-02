// 1-model.js — Moonpetal Garden: state, crop definitions, seasons and moon phases.
// Every number the game balances on lives here so the other files stay logic-only.

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const SEASON_LENGTH = 10; // days per season
export const MOON_CYCLE = 8; // days per full moon cycle
export const PLOT_COLS = 4;
export const PLOT_ROWS = 3;

export const SEASONS = [
  { name: 'Spring', color: '#8fd694', fav: 'frostfern', blurb: 'Frostfern loves the cool spring air.' },
  { name: 'Summer', color: '#ffc46b', fav: 'emberbloom', blurb: 'Emberbloom blazes in summer heat.' },
  { name: 'Autumn', color: '#e8a06a', fav: 'moonpetal', blurb: 'Moonpetal opens widest in autumn dusk.' },
  { name: 'Winter', color: '#a8c8e8', fav: 'frostfern', blurb: 'Frostfern shrugs off the winter frost.' },
];

export const MOON_PHASES = [
  { name: 'New Moon', icon: '🌑', growth: 0.8, value: 1.0, lit: 0.05 },
  { name: 'Crescent', icon: '🌒', growth: 1.0, value: 1.0, lit: 0.25 },
  { name: 'Half Moon', icon: '🌓', growth: 1.2, value: 1.1, lit: 0.5 },
  { name: 'Gibbous', icon: '🌔', growth: 1.5, value: 1.2, lit: 0.75 },
  { name: 'Full Moon', icon: '🌕', growth: 2.0, value: 1.5, lit: 1.0 },
  { name: 'Gibbous', icon: '🌖', growth: 1.5, value: 1.2, lit: 0.75 },
  { name: 'Half Moon', icon: '🌗', growth: 1.2, value: 1.1, lit: 0.5 },
  { name: 'Crescent', icon: '🌘', growth: 1.0, value: 1.0, lit: 0.25 },
];

// Crops: growth is points per day at full water (100 = bloom). value is base coins.
export const CROPS = {
  moonpetal: {
    id: 'moonpetal', name: 'Moonpetal', short: 'Moonpetal',
    color: '#c9a7ff', glow: '#b78cff', petal: '#e6d4ff', stem: '#5fae6e',
    growth: 22, value: 18, seedCost: 6, costKind: 'dust',
    seedName: 'Moonpetal Seed', days: 'slow · rare',
    desc: 'Rare moonflower. Slow, but worth a fortune under a full moon.',
  },
  emberbloom: {
    id: 'emberbloom', name: 'Emberbloom', short: 'Emberbloom',
    color: '#ff9a3d', glow: '#ff7a1a', petal: '#ffc46b', stem: '#4e9e57',
    growth: 34, value: 9, seedCost: 4, costKind: 'coins',
    seedName: 'Emberbloom Seed', days: 'medium',
    desc: 'A warm ember flower. Steady coins, loves summer.',
  },
  frostfern: {
    id: 'frostfern', name: 'Frostfern', short: 'Frostfern',
    color: '#8fd8ff', glow: '#6fc4ff', petal: '#cfeeff', stem: '#3f8f6a',
    growth: 50, value: 5, seedCost: 2, costKind: 'coins',
    seedName: 'Frostfern Seed', days: 'fast',
    desc: 'Quick icy fern. Harvest often, sell in bulk.',
  },
};

export const CROP_IDS = ['moonpetal', 'emberbloom', 'frostfern'];
export const STAGE_NAMES = ['Seed', 'Sprout', 'Bud', 'Bloom', 'Glowing Bloom'];
export const STAGE_LABELS = ['SEED', 'SPROUT', 'BUD', 'BLOOM', '✦ BLOOM ✦'];

export function newPlot() {
  return { crop: null, stage: 0, growth: 0, water: 45, dryDays: 0, pest: false, withered: false, sparkle: 0 };
}

export function newGameState() {
  const plots = [];
  for (let i = 0; i < PLOT_COLS * PLOT_ROWS; i++) plots.push(newPlot());
  return {
    screen: 'title', // 'title' | 'play' | 'over'
    totalDay: 1,
    seasonIdx: 2, // start in Autumn: Moonpetal's favourite season
    seasonDay: 1,
    moondew: 45,
    dust: 14,
    coins: 26,
    score: 0,
    seasonGoal: 120,
    seasonEarned: 0,
    harvestedCount: 0,
    harvestedValue: 0,
    pestsShooed: 0,
    selectedSeed: 'moonpetal',
    tool: 'water', // 'plant' | 'water' | 'harvest' | 'shovel'
    seeds: { moonpetal: 3, emberbloom: 5, frostfern: 6 },
    harvest: { moonpetal: 0, emberbloom: 0, frostfern: 0 },
    plots,
    log: ['Welcome to Moonpetal Garden! Plant seeds, water with moondew, harvest under the full moon.'],
    muted: false,
    mouse: { x: 640, y: 400, inside: false },
    hoverPlot: -1,
    hoverCard: null,
    seasonDone: false,
    goalMet: false,
    overReason: '',
    time: 0,
  };
}

/** Moon phase index for a total day number (1-based). */
export function moonIndex(totalDay) {
  return (totalDay - 1) % MOON_CYCLE;
}

export function moonPhase(totalDay) {
  return MOON_PHASES[moonIndex(totalDay)];
}

export function seasonOf(state) {
  return SEASONS[state.seasonIdx];
}

/** Days until the next full moon (phase index 4). */
export function daysToFullMoon(totalDay) {
  const idx = moonIndex(totalDay);
  return (4 - idx + MOON_CYCLE) % MOON_CYCLE;
}

/** Growth multiplier for a crop today: moon × season favourite. */
export function growthMultiplier(state, cropId) {
  const moon = moonPhase(state.totalDay).growth;
  const fav = seasonOf(state).fav === cropId ? 1.4 : 1.0;
  return moon * fav;
}

/** Harvest value multiplier today: moon × season favourite. */
export function valueMultiplier(state, cropId) {
  const moon = moonPhase(state.totalDay).value;
  const fav = seasonOf(state).fav === cropId ? 1.25 : 1.0;
  return moon * fav;
}
