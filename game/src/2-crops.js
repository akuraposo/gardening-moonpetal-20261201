// 2-crops.js — Moonpetal Garden: planting, watering, growth, harvest, pests, days.
// Pure game rules: every function takes the state, mutates it, and returns a log line.

import {
  CROPS, CROP_IDS, SEASON_LENGTH, SEASONS, moonPhase, daysToFullMoon,
  growthMultiplier, valueMultiplier, newPlot,
} from './1-model.js';

export const WATER_COST = 5; // moondew per watering
export const WATER_GAIN = 45; // moisture added per watering
export const DEW_PER_DAY = 15; // moondew collected each morning
export const DEW_FULL_MOON_BONUS = 10;

function pushLog(state, line) {
  state.log.push(line);
  if (state.log.length > 4) state.log.shift();
}

/** Plant the selected seed in a plot. Returns true when planted. */
export function plantSeed(state, plotIdx) {
  const plot = state.plots[plotIdx];
  const crop = CROPS[state.selectedSeed];
  if (!plot || plot.crop) return false;
  if (plot.withered) return false;
  if (state.seeds[crop.id] <= 0) {
    pushLog(state, `No ${crop.seedName}s left — buy more in the Seed Shop (right panel).`);
    return false;
  }
  state.seeds[crop.id]--;
  plot.crop = crop.id;
  plot.stage = 0;
  plot.growth = 0;
  plot.dryDays = 0;
  plot.withered = false;
  pushLog(state, `Planted a ${crop.name} seed. Water it with moondew!`);
  return true;
}

/** Water a plot with the watering can (moondew). Returns true when watered. */
export function waterPlot(state, plotIdx) {
  const plot = state.plots[plotIdx];
  if (!plot || !plot.crop || plot.withered) return false;
  if (state.moondew < WATER_COST) {
    pushLog(state, 'Out of moondew! End the day to collect fresh morning dew.');
    return false;
  }
  if (plot.water >= 100) {
    pushLog(state, 'This soil is already soaked — save your moondew.');
    return false;
  }
  state.moondew -= WATER_COST;
  plot.water = Math.min(100, plot.water + WATER_GAIN);
  plot.dryDays = 0;
  plot.sparkle = 1;
  pushLog(state, `Watered the ${CROPS[plot.crop].name} (+${WATER_GAIN} moisture).`);
  return true;
}

/** Harvest a glowing bloom. Returns the coins earned, or 0. */
export function harvestPlot(state, plotIdx) {
  const plot = state.plots[plotIdx];
  if (!plot || !plot.crop || plot.stage < 4 || plot.withered) return 0;
  const crop = CROPS[plot.crop];
  const mult = valueMultiplier(state, crop.id);
  const coins = Math.max(1, Math.round(crop.value * mult));
  state.harvest[crop.id]++;
  state.coins += coins;
  state.seasonEarned += coins;
  state.harvestedValue += coins;
  state.harvestedCount++;
  state.score += coins * 10 + (crop.id === 'moonpetal' ? 50 : 0);
  // A bloom sometimes shakes loose fairy dust.
  const dustGain = crop.id === 'moonpetal' ? 3 : crop.id === 'emberbloom' ? 1 : 0;
  state.dust += dustGain;
  pushLog(state, `Harvested ${crop.name} for ${coins} coins${dustGain ? ` + ${dustGain} fairy dust` : ''}!`);
  state.plots[plotIdx] = newPlot();
  return coins;
}

/** Clear a withered plant with the shovel. */
export function clearPlot(state, plotIdx) {
  const plot = state.plots[plotIdx];
  if (!plot || !plot.withered) return false;
  state.plots[plotIdx] = newPlot();
  pushLog(state, 'Cleared the withered plant. The bed is ready again.');
  return true;
}

/** Buy one seed of a crop with coins or fairy dust. */
export function buySeed(state, cropId) {
  const crop = CROPS[cropId];
  if (crop.costKind === 'coins') {
    if (state.coins < crop.seedCost) {
      pushLog(state, `Need ${crop.seedCost} coins for a ${crop.name} seed.`);
      return false;
    }
    state.coins -= crop.seedCost;
  } else {
    if (state.dust < crop.seedCost) {
      pushLog(state, `Need ${crop.seedCost} fairy dust for a ${crop.name} seed — harvest Moonpetals!`);
      return false;
    }
    state.dust -= crop.seedCost;
  }
  state.seeds[cropId]++;
  pushLog(state, `Bought 1 ${crop.seedName}.`);
  return true;
}

/** Sell the whole harvest basket at once for a small bulk bonus. */
export function sellBasket(state) {
  const total = CROP_IDS.reduce((n, id) => n + state.harvest[id], 0);
  if (total === 0) {
    pushLog(state, 'Your harvest basket is empty — harvest a bloom first.');
    return 0;
  }
  const bonus = Math.round(total * 1.5);
  state.coins += bonus;
  state.seasonEarned += bonus;
  state.score += bonus * 5;
  for (const id of CROP_IDS) state.harvest[id] = 0;
  pushLog(state, `Sold the harvest basket (+${bonus} coins bulk bonus)!`);
  return bonus;
}

/** Shoo a mischievous fairy pest off a plot. */
export function shooFairy(state, plotIdx) {
  const plot = state.plots[plotIdx];
  if (!plot || !plot.pest) return false;
  plot.pest = false;
  state.dust += 2;
  state.pestsShooed++;
  state.score += 15;
  pushLog(state, 'Shooed the naughty fairy away! It dropped 2 fairy dust.');
  return true;
}

/** Advance one day: growth, moisture, moon, pests, dew, season end. */
export function endDay(state) {
  const moon = moonPhase(state.totalDay);
  const fullMoon = moon.name === 'Full Moon';
  // Unshooed fairies steal dust overnight.
  let stolen = 0;
  for (const plot of state.plots) {
    if (plot.pest) { plot.pest = false; stolen += 3; }
  }
  if (stolen > 0) {
    state.dust = Math.max(0, state.dust - stolen);
    pushLog(state, `Naughty fairies stole ${stolen} fairy dust overnight! Click them to shoo them next time.`);
  }
  // Growth per plot.
  for (const plot of state.plots) {
    if (!plot.crop || plot.withered) continue;
    if (plot.water <= 0) {
      plot.dryDays++;
      if (plot.dryDays >= 2) {
        plot.withered = true;
        pushLog(state, `A ${CROPS[plot.crop].name} withered from thirst! Clear it with the shovel.`);
      }
      continue;
    }
    plot.dryDays = 0;
    const waterFactor = 0.4 + (plot.water / 100) * 0.6;
    const gain = CROPS[plot.crop].growth * waterFactor * growthMultiplier(state, plot.crop);
    plot.growth = Math.min(100, plot.growth + gain);
    plot.stage = Math.min(4, Math.floor(plot.growth / 20));
    plot.water = Math.max(0, plot.water - 30);
  }
  // Morning dew.
  const dew = DEW_PER_DAY + (fullMoon ? DEW_FULL_MOON_BONUS : 0);
  state.moondew = Math.min(99, state.moondew + dew);
  // A new fairy may sneak in.
  const grown = state.plots.map((p, i) => (p.crop && !p.withered && p.stage >= 1 ? i : -1)).filter((i) => i >= 0);
  if (grown.length > 0 && Math.random() < 0.35) {
    const idx = grown[Math.floor(Math.random() * grown.length)];
    state.plots[idx].pest = true;
    pushLog(state, 'A naughty fairy is sneaking around a plant — click it to shoo it!');
  }
  state.totalDay++;
  state.seasonDay++;
  if (fullMoon) pushLog(state, 'The Full Moon shines! Growth doubled and harvests are worth 1.5×.');
  else if (daysToFullMoon(state.totalDay) === 0) pushLog(state, 'Tonight is the Full Moon — harvest your rare blooms!');
  // Season end?
  if (state.seasonDay > SEASON_LENGTH) {
    state.seasonDay = 1;
    state.seasonIdx = (state.seasonIdx + 1) % SEASONS.length;
    state.seasonDone = true;
    state.goalMet = state.seasonEarned >= state.seasonGoal;
    state.overReason = state.goalMet
      ? `Season goal met! You earned ${state.seasonEarned} coins (goal ${state.seasonGoal}).`
      : `Season goal missed — ${state.seasonEarned} of ${state.seasonGoal} coins. The garden keeps growing, though!`;
    state.screen = 'over';
    pushLog(state, state.overReason);
  }
}

/** Start the next season after the season summary. */
export function nextSeason(state) {
  state.seasonGoal = Math.round(state.seasonGoal * 1.35);
  state.seasonEarned = 0;
  state.seasonDone = false;
  state.screen = 'play';
  pushLog(state, `A new ${SEASONS[state.seasonIdx].name} begins — goal: ${state.seasonGoal} coins.`);
}
