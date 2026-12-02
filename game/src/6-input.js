// 6-input.js — Moonpetal Garden: mouse + keyboard.
// Maps a click to a bed, a seed card, a tool or a button, and runs the matching
// crop action. All hit-testing uses the rectangles render.js publishes.

import { CROP_IDS } from './1-model.js';
import { plantSeed, waterPlot, harvestPlot, clearPlot, buySeed, sellBasket, shooFairy, endDay, nextSeason } from './2-crops.js';
import { soundPlant, soundWater, soundHarvest, soundSparkle, soundClick, soundMoon, soundWither, setMuted } from './4-audio.js';
import { uiRects } from './5-render.js';

function inside(r, x, y) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function plotAt(state, x, y) {
  const r = uiRects(state);
  for (let i = 0; i < r.plots.length; i++) if (inside(r.plots[i], x, y)) return i;
  return -1;
}

/** Apply the current tool to a plot click. */
function useToolOnPlot(state, idx) {
  const plot = state.plots[idx];
  if (plot.pest && shooFairy(state, idx)) { soundSparkle(); return; }
  if (state.tool === 'plant') {
    if (plantSeed(state, idx)) soundPlant();
  } else if (state.tool === 'water') {
    if (waterPlot(state, idx)) soundWater();
  } else if (state.tool === 'harvest') {
    if (harvestPlot(state, idx)) soundHarvest();
  } else if (state.tool === 'shovel') {
    if (clearPlot(state, idx)) soundClick();
  }
}

/** Handle a click at logical canvas coordinates (x, y). */
export function handleClick(state, x, y) {
  const r = uiRects(state);
  if (state.screen === 'title') {
    if (inside(r.start, x, y)) { state.screen = 'play'; soundClick(); }
    return;
  }
  if (state.screen === 'over') {
    if (inside(r.nextSeason, x, y)) { nextSeason(state); soundMoon(); }
    return;
  }
  // seed cards: select seed, or the + BUY button
  for (const id of CROP_IDS) {
    if (inside(r[`buy_${id}`], x, y)) { buySeed(state, id); soundClick(); return; }
    if (inside(r.seedCards[id], x, y)) {
      state.selectedSeed = id;
      state.tool = 'plant';
      soundClick();
      return;
    }
  }
  // tools
  for (const t of ['plant', 'water', 'harvest', 'shovel']) {
    if (inside(r.tools[t], x, y)) { state.tool = t; soundClick(); return; }
  }
  if (inside(r.sell, x, y)) { if (sellBasket(state)) soundHarvest(); return; }
  if (inside(r.endDay, x, y)) { endDay(state); soundMoon(); return; }
  if (inside(r.mute, x, y)) { state.muted = !state.muted; setMuted(state.muted); soundClick(); return; }
  if (inside(r.help, x, y)) { state.screen = 'title'; return; }
  const idx = plotAt(state, x, y);
  if (idx >= 0) useToolOnPlot(state, idx);
}

/** Handle a key press. `restart` is a callback that resets the state. */
export function handleKey(state, key, restart) {
  const k = key.toLowerCase();
  if (state.screen === 'title' && (k === 'enter' || k === ' ')) { state.screen = 'play'; soundClick(); return; }
  if (state.screen === 'over' && (k === 'n' || k === 'enter')) { nextSeason(state); soundMoon(); return; }
  if (k === 'r') { restart(); return; }
  if (state.screen !== 'play') return;
  if (k === '1') { state.tool = 'plant'; soundClick(); }
  else if (k === '2') { state.tool = 'water'; soundClick(); }
  else if (k === '3') { state.tool = 'harvest'; soundClick(); }
  else if (k === '4') { state.tool = 'shovel'; soundClick(); }
  else if (k === 'n') { const before = state.plots.filter((p) => p.withered).length; endDay(state); if (state.plots.filter((p) => p.withered).length > before) soundWither(); else soundMoon(); }
  else if (k === 'm') { state.muted = !state.muted; setMuted(state.muted); }
  else if (k === 'q' || k === 'e') {
    // cycle the selected seed
    const i = CROP_IDS.indexOf(state.selectedSeed);
    state.selectedSeed = CROP_IDS[(i + (k === 'e' ? 1 : CROP_IDS.length - 1)) % CROP_IDS.length];
    state.tool = 'plant';
    soundClick();
  }
}

/** Update hover state from a mouse move at logical coordinates. */
export function handleMove(state, x, y) {
  state.mouse.x = x;
  state.mouse.y = y;
  state.mouse.inside = true;
  state.hoverPlot = state.screen === 'play' ? plotAt(state, x, y) : -1;
}
