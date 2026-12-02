// 7-main.js — Moonpetal Garden: boot, game loop, deterministic screenshot states.
// Scales the 1280×800 garden to the window, runs requestAnimationFrame, and
// honours ?shot=start|play|over so screenshots are reproducible renders.

import { VIEW_W, VIEW_H, newGameState, moonPhase } from './1-model.js';
import { render, plotRect } from './5-render.js';
import { handleClick, handleKey, handleMove } from './6-input.js';
import { ensureAudio } from './4-audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

let state = newGameState();

function restart() {
  state = newGameState();
  state.screen = 'play';
  announce('A fresh garden. Plant seeds, water with moondew, harvest under the full moon.');
}

function announce(msg) {
  if (statusEl) statusEl.textContent = msg;
}

/** To logical 1280×800 coordinates from a pointer event. */
function toLogical(e) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / VIEW_W, rect.height / VIEW_H);
  const ox = (rect.width - VIEW_W * scale) / 2;
  const oy = (rect.height - VIEW_H * scale) / 2;
  return { x: (e.clientX - rect.left - ox) / scale, y: (e.clientY - rect.top - oy) / scale };
}

canvas.addEventListener('pointermove', (e) => {
  const p = toLogical(e);
  handleMove(state, p.x, p.y);
});
canvas.addEventListener('pointerleave', () => { state.mouse.inside = false; state.hoverPlot = -1; });
canvas.addEventListener('pointerdown', (e) => {
  ensureAudio();
  const p = toLogical(e);
  handleClick(state, p.x, p.y);
  announce(state.log[state.log.length - 1] || '');
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'Tab') return;
  ensureAudio();
  handleKey(state, e.key, restart);
  if (['1', '2', '3', '4', 'n', 'N', 'm', 'M'].includes(e.key)) e.preventDefault();
});

/** Deterministic states for screenshots (?shot=start|play|over). */
function applyShot(shot) {
  if (shot === 'start') {
    state.screen = 'title';
    // a lively preview garden behind the title card
    state.plots[0].crop = 'moonpetal'; state.plots[0].stage = 4; state.plots[0].growth = 100; state.plots[0].water = 80;
    state.plots[1].crop = 'emberbloom'; state.plots[1].stage = 3; state.plots[1].growth = 70; state.plots[1].water = 60;
    state.plots[2].crop = 'frostfern'; state.plots[2].stage = 2; state.plots[2].growth = 45; state.plots[2].water = 50;
    state.plots[3].crop = 'moonpetal'; state.plots[3].stage = 1; state.plots[3].growth = 25; state.plots[3].water = 70;
    return;
  }
  if (shot === 'play') {
    state.screen = 'play';
    state.totalDay = 5; // full moon night
    state.seasonDay = 5;
    state.moondew = 60;
    state.dust = 18;
    state.coins = 74;
    state.seasonEarned = 58;
    state.score = 640;
    state.harvest = { moonpetal: 2, emberbloom: 3, frostfern: 1 };
    state.tool = 'water';
    state.selectedSeed = 'moonpetal';
    const layout = [
      ['moonpetal', 4, 100, 85], ['emberbloom', 3, 70, 60], ['frostfern', 4, 100, 75], ['moonpetal', 1, 25, 55],
      ['emberbloom', 2, 45, 40], ['moonpetal', 3, 68, 90], ['frostfern', 1, 22, 65], ['emberbloom', 4, 100, 80],
      ['frostfern', 2, 48, 35], ['moonpetal', 0, 5, 70], ['emberbloom', 1, 28, 50], ['frostfern', 3, 72, 60],
    ];
    layout.forEach(([crop, stage, growth, water], i) => {
      state.plots[i].crop = crop; state.plots[i].stage = stage;
      state.plots[i].growth = growth; state.plots[i].water = water;
    });
    state.plots[5].pest = true; // a naughty fairy to shoo
    // watering can in hand, hovering a thirsty bed
    const r = plotRect(4);
    state.mouse = { x: r.x + r.w / 2, y: r.y + r.h / 2, inside: true };
    state.hoverPlot = 4;
    state.log = [
      'Full Moon tonight! Harvests are worth 1.5× coins.',
      'A naughty fairy is sneaking around a plant — click it to shoo it!',
      'Watered the Emberbloom (+45 moisture).',
    ];
    return;
  }
  if (shot === 'over') {
    state.screen = 'over';
    state.seasonEarned = 132;
    state.seasonGoal = 120;
    state.goalMet = true;
    state.harvestedValue = 132;
    state.harvestedCount = 14;
    state.pestsShooed = 5;
    state.score = 1480;
    state.coins = 158;
    state.overReason = 'Season goal met! You earned 132 coins (goal 120).';
    state.seasonIdx = 2;
    const layout = [
      ['moonpetal', 4, 100, 60], ['emberbloom', 4, 100, 55], ['frostfern', 3, 70, 40], ['moonpetal', 2, 45, 50],
      ['emberbloom', 3, 68, 45], ['frostfern', 4, 100, 60], ['moonpetal', 1, 25, 55], ['emberbloom', 2, 45, 50],
      ['frostfern', 1, 22, 65], ['moonpetal', 3, 72, 60], ['emberbloom', 1, 28, 50], ['frostfern', 2, 48, 45],
    ];
    layout.forEach(([crop, stage, growth, water], i) => {
      state.plots[i].crop = crop; state.plots[i].stage = stage;
      state.plots[i].growth = growth; state.plots[i].water = water;
    });
  }
}

const params = new URLSearchParams(window.location.search);
applyShot(params.get('shot') || '');
window.__moonpetal = { get state() { return state; }, restart };

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  state.time += dt;
  for (const p of state.plots) if (p.sparkle > 0) p.sparkle = Math.max(0, p.sparkle - dt * 1.5);
  // fit the 1280×800 view into the window, letterboxed
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
  render(ctx, state, state.time);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
announce('Moonpetal Garden loaded. Click Start Gardening, or press Enter.');
