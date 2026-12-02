// 3-moon.js — Moonpetal Garden: the moon & season calendar.
// Turns day numbers into the calendar the player plans around: moon phase,
// days to full moon, season progress, and the "plant now or wait?" advice.

import { MOON_PHASES, SEASONS, SEASON_LENGTH, MOON_CYCLE, moonIndex, moonPhase, daysToFullMoon } from './1-model.js';

/** The 8-day moon cycle as calendar cells: {phase, isToday, isFull}. */
export function moonCycleCells(totalDay) {
  const today = moonIndex(totalDay);
  return MOON_PHASES.map((phase, i) => ({
    phase,
    isToday: i === today,
    isFull: phase.name === 'Full Moon',
    dayLabel: `D${i + 1}`,
  }));
}

/** Season calendar: 10 day cells, past days filled, today marked. */
export function seasonCells(state) {
  const cells = [];
  for (let d = 1; d <= SEASON_LENGTH; d++) {
    cells.push({ day: d, past: d < state.seasonDay, today: d === state.seasonDay });
  }
  return cells;
}

/** Advice line shown under the calendar: plant now, or wait for the full moon? */
export function moonAdvice(state) {
  const days = daysToFullMoon(state.totalDay);
  const phase = moonPhase(state.totalDay);
  if (phase.name === 'Full Moon') return 'FULL MOON TONIGHT — harvest rare blooms now for 1.5× coins!';
  if (days === 1) return 'Full moon tomorrow! Water everything tonight so blooms peak.';
  if (days <= 2) return `Full moon in ${days} days — plant Moonpetal now, harvest at full moon.`;
  return `Full moon in ${days} days — fast Frostfern pays off now, Moonpetal can wait.`;
}

/** Short label for the moon strip, e.g. "🌕 Full Moon · 2× growth · 1.5× value". */
export function moonStripLabel(state) {
  const phase = moonPhase(state.totalDay);
  return `${phase.icon} ${phase.name} · ${phase.growth}× growth · ${phase.value}× harvest value`;
}

/** Season name + colour for the calendar header. */
export function seasonHeader(state) {
  const s = SEASONS[state.seasonIdx];
  return { name: s.name, color: s.color, blurb: s.blurb, day: state.seasonDay, length: SEASON_LENGTH };
}

/** How many days of this moon cycle remain after today. */
export function moonCycleRemaining(totalDay) {
  return MOON_CYCLE - 1 - moonIndex(totalDay);
}
