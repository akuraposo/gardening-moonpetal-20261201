// 5-render.js — Moonpetal Garden: every pixel, drawn in code.
// Night-sky garden, glowing hand-drawn plants, the watering can in the player's
// hand, seed & harvest inventory, and the season / moon calendar. No images.

import { VIEW_W, VIEW_H, CROPS, CROP_IDS, STAGE_LABELS, PLOT_COLS, PLOT_ROWS, moonPhase, seasonOf, daysToFullMoon } from './1-model.js';
import { moonCycleCells, seasonCells, moonAdvice, moonStripLabel, seasonHeader } from './3-moon.js';

export const GARDEN = { x: 24, y: 88, w: 856, h: 552 };
export const PANEL = { x: 904, y: 88, w: 352, h: 552 };
export const PLOT_W = 200, PLOT_H = 168, PLOT_GAP = 12;

/** Plot rectangle by index (0..11). */
export function plotRect(i) {
  const col = i % PLOT_COLS, row = Math.floor(i / PLOT_COLS);
  return {
    x: GARDEN.x + col * (PLOT_W + PLOT_GAP),
    y: GARDEN.y + row * (PLOT_H + PLOT_GAP),
    w: PLOT_W, h: PLOT_H,
  };
}

/** Named clickable rectangles, shared with the input module. */
export function uiRects(state) {
  const r = {};
  r.endDay = { x: 1080, y: 716, w: 176, h: 56 };
  r.mute = { x: 1000, y: 716, w: 64, h: 56 };
  r.help = { x: 920, y: 716, w: 64, h: 56 };
  r.sell = { x: PANEL.x + 16, y: PANEL.y + 314, w: 320, h: 34 };
  r.nextSeason = { x: 490, y: 500, w: 300, h: 56 };
  r.start = { x: 490, y: 500, w: 300, h: 60 };
  r.seedCards = {};
  CROP_IDS.forEach((id, i) => {
    r.seedCards[id] = { x: PANEL.x + 16, y: 132 + i * 64, w: 320, h: 56 };
    r[`buy_${id}`] = { x: PANEL.x + 276, y: 140 + i * 64, w: 48, h: 40 };
  });
  r.tools = {};
  ['plant', 'water', 'harvest', 'shovel'].forEach((t, i) => {
    r.tools[t] = { x: PANEL.x + 16 + i * 82, y: PANEL.y + 388, w: 74, h: 52 };
  });
  r.plots = state.plots.map((_, i) => plotRect(i));
  return r;
}

function rr(ctx, x, y, w, h, rad) {
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'left', weight = 'bold') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function drawDroplet(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.bezierCurveTo(x + s * 0.8, y - s * 0.1, x + s * 0.7, y + s * 0.7, x, y + s * 0.7);
  ctx.bezierCurveTo(x - s * 0.7, y + s * 0.7, x - s * 0.8, y - s * 0.1, x, y - s);
  ctx.fill();
}

function drawCoin(ctx, x, y, r) {
  ctx.fillStyle = '#f7c948';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, 'C', x, y + 1, r + 4, '#8a6508', 'center');
}

function drawStar(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.45;
    ctx[i === 0 ? 'moveTo' : 'lineTo'](x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  ctx.closePath(); ctx.fill();
}

function drawMoonIcon(ctx, x, y, r, lit) {
  ctx.save();
  ctx.fillStyle = '#fdf6d8';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  if (lit < 0.99) {
    ctx.fillStyle = 'rgba(13,16,38,0.85)';
    const off = r * 2 * (1 - lit);
    ctx.beginPath(); ctx.arc(x + off, y, r * 0.95, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

/** The watering can, drawn at (x,y) — the player's hand tool. scale ~1 = 64px wide. */
export function drawWateringCan(ctx, x, y, s, tilt = -0.25) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(s, s);
  // spout
  ctx.strokeStyle = '#7f8ea8'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-18, -6); ctx.lineTo(-44, -26); ctx.stroke();
  ctx.fillStyle = '#9fb2cc';
  ctx.beginPath(); ctx.arc(-46, -28, 7, 0, Math.PI * 2); ctx.fill();
  // body
  ctx.fillStyle = '#5b7fa6';
  rr(ctx, -22, -22, 46, 40, 8); ctx.fill();
  ctx.fillStyle = '#6f97bd';
  rr(ctx, -22, -22, 46, 14, 8); ctx.fill();
  // handle
  ctx.strokeStyle = '#42586e'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(26, -2, 14, -Math.PI / 2, Math.PI / 2); ctx.stroke();
  // moon emblem on the can
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(2, 2, 8, 0.4, Math.PI * 2 - 0.4); ctx.fill();
  ctx.restore();
}

/** One plant, drawn by species and stage, rooted at (x, y) = soil line. */
function drawPlant(ctx, cropId, stage, cx, baseY, t, sparkle) {
  const crop = CROPS[cropId];
  const sway = Math.sin(t * 1.4 + cx * 0.05) * 2;
  ctx.save();
  ctx.translate(cx + sway, baseY);
  if (stage === 0) {
    // seed mound
    ctx.fillStyle = '#6b4a2f';
    ctx.beginPath(); ctx.ellipse(0, -2, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = crop.color;
    ctx.beginPath(); ctx.arc(0, -6, 3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }
  const h = [0, 26, 44, 62, 78][stage];
  // stem
  ctx.strokeStyle = crop.stem; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(4, -h / 2, 0, -h); ctx.stroke();
  // leaves
  ctx.fillStyle = crop.stem;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(dir * 12, -h * 0.45, 13, 6, dir * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (cropId === 'frostfern') {
    // icy fronds instead of a flower head
    ctx.strokeStyle = crop.color; ctx.lineWidth = 3;
    for (let f = -2; f <= 2; f++) {
      ctx.beginPath();
      ctx.moveTo(0, -h * 0.5);
      ctx.quadraticCurveTo(f * 14, -h - 8, f * 20, -h - 22 - Math.abs(f) * -4);
      ctx.stroke();
    }
    ctx.fillStyle = crop.petal;
    for (let f = -2; f <= 2; f++) {
      ctx.beginPath(); ctx.arc(f * 16, -h - 14, 3, 0, Math.PI * 2); ctx.fill();
    }
  } else if (stage === 1) {
    ctx.fillStyle = '#7cc98a';
    ctx.beginPath(); ctx.ellipse(-8, -h - 4, 9, 4, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(8, -h - 4, 9, 4, 0.4, 0, Math.PI * 2); ctx.fill();
  } else if (stage === 2) {
    // closed bud
    ctx.fillStyle = crop.color;
    ctx.beginPath(); ctx.ellipse(0, -h - 8, 9, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = crop.petal;
    ctx.beginPath(); ctx.ellipse(0, -h - 10, 4, 7, 0, 0, Math.PI * 2); ctx.fill();
  } else {
    // open bloom
    const glow = stage === 4;
    const R = glow ? 26 : 19;
    if (glow) {
      ctx.save();
      ctx.shadowColor = crop.glow; ctx.shadowBlur = 26;
      ctx.fillStyle = crop.glow;
      ctx.beginPath(); ctx.arc(0, -h - 6, R + 6, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    for (let p = 0; p < 5; p++) {
      const a = -Math.PI / 2 + (p * Math.PI * 2) / 5;
      ctx.fillStyle = crop.petal;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * R * 0.62, -h - 6 + Math.sin(a) * R * 0.62, R * 0.52, R * 0.34, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = crop.id === 'emberbloom' ? '#fff3c4' : crop.color;
    ctx.beginPath(); ctx.arc(0, -h - 6, R * 0.34, 0, Math.PI * 2); ctx.fill();
    if (glow) {
      for (let s = 0; s < 3; s++) {
        const a = t * 2 + s * 2.1;
        drawStar(ctx, Math.cos(a) * 30, -h - 6 + Math.sin(a) * 22, 4, '#fff7c4');
      }
    }
  }
  if (sparkle > 0) {
    ctx.globalAlpha = sparkle;
    drawStar(ctx, -14, -h - 20, 6, '#bfe8ff');
    drawStar(ctx, 16, -h - 34, 5, '#bfe8ff');
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawFairy(ctx, x, y, t) {
  const bob = Math.sin(t * 3) * 4;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = 'rgba(255,214,120,0.35)';
  ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill();
  // wings
  ctx.fillStyle = 'rgba(190,230,255,0.85)';
  ctx.beginPath(); ctx.ellipse(-10, -8, 9, 5, -0.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(10, -8, 9, 5, 0.6, 0, Math.PI * 2); ctx.fill();
  // body + head
  ctx.fillStyle = '#ff9ad5';
  ctx.beginPath(); ctx.arc(0, 2, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd76e';
  ctx.beginPath(); ctx.arc(0, -8, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2b4d';
  ctx.beginPath(); ctx.arc(-2, -9, 1.4, 0, Math.PI * 2); ctx.arc(2, -9, 1.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  text(ctx, 'CLICK TO SHOO!', x, y + 30, 11, '#ffd76e', 'center');
}

function drawPlot(ctx, state, i, t) {
  const plot = state.plots[i];
  const r = plotRect(i);
  const hover = state.hoverPlot === i;
  // bed
  ctx.fillStyle = hover ? '#4a3220' : '#3a2818';
  rr(ctx, r.x, r.y, r.w, r.h, 14); ctx.fill();
  ctx.strokeStyle = hover ? '#ffd76e' : '#5a4028';
  ctx.lineWidth = hover ? 3 : 2; ctx.stroke();
  // soil
  ctx.fillStyle = '#54371f';
  rr(ctx, r.x + 10, r.y + 34, r.w - 20, r.h - 48, 10); ctx.fill();
  ctx.fillStyle = '#6b4a2f';
  for (let s = 0; s < 5; s++) {
    ctx.beginPath(); ctx.ellipse(r.x + 30 + s * 36, r.y + r.h - 24, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
  }
  // water bar
  ctx.fillStyle = '#1d2b45';
  rr(ctx, r.x + 12, r.y + 12, r.w - 24, 8, 4); ctx.fill();
  ctx.fillStyle = plot.water > 25 ? '#4db2ff' : '#ff7a5c';
  rr(ctx, r.x + 12, r.y + 12, (r.w - 24) * (plot.water / 100), 8, 4); ctx.fill();
  drawDroplet(ctx, r.x + 16, r.y + 16, 4, '#9fd8ff');
  // plant or empty hint
  if (plot.withered) {
    ctx.strokeStyle = '#8a7a5c'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(r.x + r.w / 2 - 8, r.y + r.h - 40); ctx.lineTo(r.x + r.w / 2 + 8, r.y + r.h - 90); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(r.x + r.w / 2 + 10, r.y + r.h - 40); ctx.lineTo(r.x + r.w / 2 - 6, r.y + r.h - 78); ctx.stroke();
    text(ctx, 'WITHERED — SHOVEL IT', r.x + r.w / 2, r.y + r.h - 22, 11, '#d8b48a', 'center');
  } else if (plot.crop) {
    drawPlant(ctx, plot.crop, plot.stage, r.x + r.w / 2, r.y + r.h - 26, t, plot.sparkle);
    const label = plot.stage >= 4 ? STAGE_LABELS[4] : `${CROPS[plot.crop].short.toUpperCase()} · ${STAGE_LABELS[plot.stage]}`;
    text(ctx, label, r.x + r.w / 2, r.y + r.h - 8, 11, plot.stage >= 4 ? '#ffe9a8' : '#d8c8f0', 'center');
    if (plot.stage >= 4) text(ctx, 'READY TO HARVEST', r.x + r.w / 2, r.y + 28, 10, '#ffe9a8', 'center');
  } else {
    text(ctx, 'EMPTY BED', r.x + r.w / 2, r.y + r.h / 2 + 6, 13, '#a98f6a', 'center');
    text(ctx, 'plant a seed here', r.x + r.w / 2, r.y + r.h / 2 + 26, 11, '#8a7350', 'center');
  }
  if (plot.pest) drawFairy(ctx, r.x + r.w - 34, r.y + 52, t);
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(10,14,36,0.92)';
  rr(ctx, 12, 8, VIEW_W - 24, 62, 14); ctx.fill();
  ctx.strokeStyle = '#2c3a5e'; ctx.lineWidth = 1.5; ctx.stroke();
  // title + crescent
  drawMoonIcon(ctx, 44, 39, 14, 0.35);
  text(ctx, 'MOONPETAL GARDEN', 66, 32, 22, '#f2e9ff');
  text(ctx, 'a magical moonlit garden', 66, 55, 11, '#9a8fc0', 'left', 'normal');
  // season calendar (centre)
  const s = seasonHeader(state);
  text(ctx, `${s.name.toUpperCase()} · DAY ${s.day}/${s.length}`, 640, 26, 14, s.color, 'center');
  const cells = seasonCells(state);
  cells.forEach((c, i) => {
    const x = 500 + i * 28;
    ctx.fillStyle = c.today ? s.color : c.past ? '#3d4a6b' : '#1d2b45';
    rr(ctx, x, 38, 22, 20, 5); ctx.fill();
    text(ctx, String(c.day), x + 11, 48, 10, c.today ? '#14102a' : '#cfd6ea', 'center');
  });
  // moon phase
  const phase = moonPhase(state.totalDay);
  drawMoonIcon(ctx, 800, 39, 13, phase.lit);
  text(ctx, phase.name, 820, 30, 13, '#fdf6d8');
  const dtf = daysToFullMoon(state.totalDay);
  text(ctx, dtf === 0 ? 'FULL MOON TONIGHT!' : `full moon in ${dtf}d`, 820, 50, 11, '#c9b8e8', 'left', 'normal');
  // resources (right)
  let x = 1010;
  drawDroplet(ctx, x, 39, 9, '#7cc8ff');
  text(ctx, `${state.moondew}`, x + 14, 39, 16, '#bfe3ff');
  text(ctx, 'MOONDEW', x + 14, 56, 9, '#7fa3c8', 'left', 'normal');
  x = 1100;
  drawStar(ctx, x, 39, 9, '#ffd76e');
  text(ctx, `${state.dust}`, x + 14, 39, 16, '#ffe9a8');
  text(ctx, 'FAIRY DUST', x + 14, 56, 9, '#c8a95c', 'left', 'normal');
  x = 1200;
  drawCoin(ctx, x, 39, 9);
  text(ctx, `${state.coins}`, x + 14, 39, 16, '#f7c948');
  text(ctx, 'COINS', x + 14, 56, 9, '#c8a95c', 'left', 'normal');
}

function drawRightPanel(ctx, state, t) {
  const p = PANEL;
  ctx.fillStyle = 'rgba(10,14,36,0.92)';
  rr(ctx, p.x, p.y, p.w, p.h, 14); ctx.fill();
  ctx.strokeStyle = '#2c3a5e'; ctx.lineWidth = 1.5; ctx.stroke();
  // --- seed shop / inventory
  text(ctx, 'SEED SHOP & INVENTORY', p.x + 16, p.y + 20, 13, '#f2e9ff');
  text(ctx, 'click a seed to select it · + to buy', p.x + 16, p.y + 38, 10, '#9a8fc0', 'left', 'normal');
  CROP_IDS.forEach((id, i) => {
    const crop = CROPS[id];
    const y = p.y + 44 + i * 64;
    const sel = state.selectedSeed === id;
    ctx.fillStyle = sel ? 'rgba(183,140,255,0.25)' : 'rgba(255,255,255,0.05)';
    rr(ctx, p.x + 16, y, 320, 56, 10); ctx.fill();
    ctx.strokeStyle = sel ? crop.glow : '#2c3a5e'; ctx.lineWidth = sel ? 2.5 : 1.5; ctx.stroke();
    // mini plant icon, scaled down so it stays inside its card
    ctx.save();
    ctx.beginPath(); ctx.rect(p.x + 16, y, 56, 56); ctx.clip();
    ctx.translate(p.x + 44, y + 50);
    ctx.scale(0.42, 0.42);
    drawPlant(ctx, id, 3, 0, 0, t, 0);
    ctx.restore();
    text(ctx, crop.name, p.x + 76, y + 18, 14, '#ffffff');
    text(ctx, `${crop.days} · ${crop.value} coins · ${crop.seedCost} ${crop.costKind}`, p.x + 76, y + 38, 10, '#c9b8e8', 'left', 'normal');
    text(ctx, `× ${state.seeds[id]}`, p.x + 236, y + 28, 16, '#ffffff', 'center');
    ctx.fillStyle = '#2c7a4b';
    rr(ctx, p.x + 276, y + 8, 48, 40, 8); ctx.fill();
    text(ctx, '+ BUY', p.x + 300, y + 28, 11, '#eafff0', 'center');
  });
  // --- harvest basket
  text(ctx, 'HARVEST BASKET', p.x + 16, p.y + 252, 13, '#f2e9ff');
  let hx = p.x + 16;
  CROP_IDS.forEach((id) => {
    const crop = CROPS[id];
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    rr(ctx, hx, p.y + 268, 100, 40, 8); ctx.fill();
    ctx.fillStyle = crop.color;
    ctx.beginPath(); ctx.arc(hx + 16, p.y + 288, 7, 0, Math.PI * 2); ctx.fill();
    text(ctx, `${crop.short} × ${state.harvest[id]}`, hx + 30, p.y + 288, 11, '#ffffff');
    hx += 108;
  });
  ctx.fillStyle = '#8a6508';
  rr(ctx, p.x + 16, p.y + 314, 320, 34, 8); ctx.fill();
  text(ctx, 'SELL BASKET  (+bulk bonus)', p.x + 176, p.y + 331, 12, '#ffe9a8', 'center');
  // --- tools in hand
  text(ctx, 'TOOLS — IN YOUR HAND', p.x + 16, p.y + 372, 13, '#f2e9ff');
  const tools = [
    { id: 'plant', label: 'PLANT', key: '1' },
    { id: 'water', label: 'WATER', key: '2' },
    { id: 'harvest', label: 'HARVEST', key: '3' },
    { id: 'shovel', label: 'SHOVEL', key: '4' },
  ];
  tools.forEach((tool, i) => {
    const x = p.x + 16 + i * 82;
    const y = p.y + 388;
    const sel = state.tool === tool.id;
    ctx.fillStyle = sel ? '#ffd76e' : 'rgba(255,255,255,0.07)';
    rr(ctx, x, y, 74, 52, 10); ctx.fill();
    ctx.strokeStyle = sel ? '#fff3c4' : '#2c3a5e'; ctx.lineWidth = sel ? 2.5 : 1.5; ctx.stroke();
    if (tool.id === 'water') drawWateringCan(ctx, x + 37, y + 22, 0.55, -0.2);
    else if (tool.id === 'plant') { ctx.fillStyle = '#8fd694'; ctx.beginPath(); ctx.arc(x + 37, y + 22, 8, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#5fae6e'; ctx.fillRect(x + 35, y + 22, 4, 12); }
    else if (tool.id === 'harvest') { ctx.fillStyle = '#f7c948'; ctx.beginPath(); ctx.arc(x + 37, y + 22, 9, 0, Math.PI * 2); ctx.fill(); text(ctx, '✦', x + 37, y + 23, 12, '#8a6508', 'center'); }
    else { ctx.strokeStyle = '#c9a7ff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x + 28, y + 34); ctx.lineTo(x + 46, y + 12); ctx.stroke(); ctx.fillStyle = '#c9a7ff'; ctx.beginPath(); ctx.moveTo(x + 46, y + 8); ctx.lineTo(x + 54, y + 20); ctx.lineTo(x + 42, y + 22); ctx.closePath(); ctx.fill(); }
    text(ctx, tool.label, x + 37, y + 44, 9, sel ? '#14102a' : '#cfd6ea', 'center');
  });
  const toolName = state.tool === 'water' ? 'Watering Can — holds moondew' : state.tool === 'plant' ? 'Seed Pouch — plant a seed' : state.tool === 'harvest' ? 'Harvest Gloves — pick blooms' : 'Shovel — clear withered plants';
  text(ctx, `In hand: ${toolName}`, p.x + 16, p.y + 458, 11, '#ffd76e', 'left', 'normal');
  // --- moon calendar
  text(ctx, 'MOON CALENDAR', p.x + 16, p.y + 482, 13, '#f2e9ff');
  moonCycleCells(state.totalDay).forEach((c, i) => {
    const x = p.x + 16 + i * 41;
    ctx.fillStyle = c.isToday ? '#fdf6d8' : c.isFull ? 'rgba(253,246,216,0.25)' : 'rgba(255,255,255,0.06)';
    rr(ctx, x, p.y + 500, 34, 34, 8); ctx.fill();
    drawMoonIcon(ctx, x + 17, p.y + 517, 10, c.phase.lit);
    if (c.isToday) text(ctx, '▼', x + 17, p.y + 544, 10, '#fdf6d8', 'center');
  });
  text(ctx, moonStripLabel(state), p.x + 176, p.y + 560, 11, '#fdf6d8', 'center', 'normal');
}

function drawBottomBar(ctx, state) {
  ctx.fillStyle = 'rgba(10,14,36,0.92)';
  rr(ctx, 12, 656, VIEW_W - 24, 132, 14); ctx.fill();
  ctx.strokeStyle = '#2c3a5e'; ctx.lineWidth = 1.5; ctx.stroke();
  // goal progress
  const pct = Math.min(1, state.seasonEarned / state.seasonGoal);
  text(ctx, `SEASON GOAL — earn ${state.seasonGoal} coins this ${seasonOf(state).name}`, 32, 680, 13, '#f2e9ff');
  text(ctx, `${state.seasonEarned} / ${state.seasonGoal} coins`, 560, 680, 13, '#f7c948', 'left', 'normal');
  ctx.fillStyle = '#1d2b45';
  rr(ctx, 32, 694, 560, 12, 6); ctx.fill();
  ctx.fillStyle = pct >= 1 ? '#8fd694' : '#f7c948';
  rr(ctx, 32, 694, 560 * pct, 12, 6); ctx.fill();
  text(ctx, moonAdvice(state), 32, 730, 12, '#c9b8e8', 'left', 'normal');
  // log
  state.log.slice(-2).forEach((line, i) => {
    text(ctx, line, 32, 754 + i * 18, 11, i === 1 ? '#e8e2f5' : '#9a8fc0', 'left', 'normal');
  });
  // buttons
  const r = uiRects(state);
  ctx.fillStyle = '#2c7a4b';
  rr(ctx, r.endDay.x, r.endDay.y, r.endDay.w, r.endDay.h, 10); ctx.fill();
  text(ctx, 'END DAY  (N)', r.endDay.x + r.endDay.w / 2, r.endDay.y + 28, 15, '#eafff0', 'center');
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  rr(ctx, r.mute.x, r.mute.y, r.mute.w, r.mute.h, 10); ctx.fill();
  text(ctx, state.muted ? 'MUTED' : 'SOUND', r.mute.x + 32, r.mute.y + 28, 11, '#cfd6ea', 'center');
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  rr(ctx, r.help.x, r.help.y, r.help.w, r.help.h, 10); ctx.fill();
  text(ctx, 'HELP ?', r.help.x + 32, r.help.y + 28, 12, '#cfd6ea', 'center');
  text(ctx, 'Keys: 1 plant · 2 water · 3 harvest · 4 shovel · N end day · M mute', 640, 776, 11, '#7f8bb0', 'center', 'normal');
}

function drawBackground(ctx, state, t) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#141a3d');
  g.addColorStop(0.55, '#1c2450');
  g.addColorStop(1, '#0d1026');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // stars
  for (let i = 0; i < 90; i++) {
    const sx = (i * 137.5) % VIEW_W;
    const sy = (i * 89.3) % 620;
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.8 + i));
    ctx.fillStyle = `rgba(255,255,255,${0.25 * tw})`;
    ctx.fillRect(sx, sy, 2, 2);
  }
  // big moon over the garden
  const phase = moonPhase(state.totalDay);
  ctx.save();
  ctx.shadowColor = '#fdf6d8'; ctx.shadowBlur = 40;
  ctx.fillStyle = '#fdf6d8';
  ctx.beginPath(); ctx.arc(830, 130, 30, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(20,26,61,0.9)';
  const off = 60 * (1 - phase.lit);
  ctx.beginPath(); ctx.arc(830 + off, 130, 29, 0, Math.PI * 2); ctx.fill();
  // fireflies
  for (let i = 0; i < 12; i++) {
    const fx = 60 + ((i * 173 + t * 12 * (i % 3 + 1)) % 780);
    const fy = 120 + ((i * 97) % 480) + Math.sin(t + i) * 8;
    ctx.fillStyle = `rgba(255,240,150,${0.3 + 0.5 * Math.abs(Math.sin(t * 2 + i * 2))})`;
    ctx.beginPath(); ctx.arc(fx, fy, 2.5, 0, Math.PI * 2); ctx.fill();
  }
  // garden ground glow
  ctx.fillStyle = 'rgba(38,58,32,0.35)';
  rr(ctx, GARDEN.x - 8, GARDEN.y - 8, GARDEN.w + 16, GARDEN.h + 16, 18); ctx.fill();
}

function drawHandTool(ctx, state) {
  const m = state.mouse;
  if (!m.inside || state.screen !== 'play') return;
  if (state.tool === 'water') {
    drawWateringCan(ctx, m.x, m.y - 8, 1.0, -0.25);
    // falling drops when hovering a bed
    if (state.hoverPlot >= 0) {
      ctx.fillStyle = 'rgba(140,200,255,0.9)';
      for (let d = 0; d < 3; d++) {
        const dy = ((state.time * 120 + d * 18) % 36);
        ctx.beginPath(); ctx.arc(m.x - 44 + d * 6, m.y + 6 + dy, 2.5, 0, Math.PI * 2); ctx.fill();
      }
    }
    text(ctx, 'WATERING CAN', m.x, m.y + 34, 10, '#bfe3ff', 'center', 'normal');
  } else if (state.tool === 'plant') {
    const crop = CROPS[state.selectedSeed];
    ctx.fillStyle = crop.color;
    ctx.beginPath(); ctx.arc(m.x, m.y, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = crop.stem; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(m.x, m.y + 8); ctx.lineTo(m.x, m.y + 20); ctx.stroke();
    text(ctx, `${crop.name.toUpperCase()} SEED`, m.x, m.y + 34, 10, '#e6d4ff', 'center', 'normal');
  } else if (state.tool === 'harvest') {
    ctx.strokeStyle = '#f7c948'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(m.x, m.y, 12, 0, Math.PI * 2); ctx.stroke();
    text(ctx, 'HARVEST', m.x, m.y + 28, 10, '#f7c948', 'center', 'normal');
  } else {
    ctx.strokeStyle = '#c9a7ff'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(m.x - 8, m.y + 12); ctx.lineTo(m.x + 10, m.y - 12); ctx.stroke();
    text(ctx, 'SHOVEL', m.x, m.y + 28, 10, '#c9a7ff', 'center', 'normal');
  }
}

function drawTitle(ctx, state, t) {
  ctx.fillStyle = 'rgba(8,10,28,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = 'rgba(16,20,48,0.95)';
  rr(ctx, 290, 120, 700, 480, 20); ctx.fill();
  ctx.strokeStyle = '#b78cff'; ctx.lineWidth = 2; ctx.stroke();
  drawMoonIcon(ctx, 640, 190, 42, 1);
  text(ctx, 'MOONPETAL GARDEN', 640, 260, 40, '#f2e9ff', 'center');
  text(ctx, 'a magical moonlit garden', 640, 296, 16, '#c9b8e8', 'center', 'normal');
  text(ctx, 'Plant rare glowing flowers — Moonpetal, Emberbloom, Frostfern.', 640, 340, 14, '#e8e2f5', 'center', 'normal');
  text(ctx, 'Water them with moondew. Shoo the naughty fairies.', 640, 366, 14, '#e8e2f5', 'center', 'normal');
  text(ctx, 'Harvest under the FULL MOON for 1.5× coins — or sell fast', 640, 392, 14, '#e8e2f5', 'center', 'normal');
  text(ctx, 'and plant quick Frostfern instead. Your garden, your call.', 640, 418, 14, '#e8e2f5', 'center', 'normal');
  text(ctx, 'Mouse to plant, water & harvest · Keys 1-4 tools · N ends the day', 640, 452, 12, '#9a8fc0', 'center', 'normal');
  const pulse = 0.75 + 0.25 * Math.sin(t * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#2c7a4b';
  rr(ctx, 490, 500, 300, 60, 12); ctx.fill();
  ctx.globalAlpha = 1;
  text(ctx, 'START GARDENING', 640, 530, 18, '#eafff0', 'center');
  text(ctx, 'click or press Enter', 640, 578, 11, '#9a8fc0', 'center', 'normal');
}

function drawOver(ctx, state, t) {
  ctx.fillStyle = 'rgba(8,10,28,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = 'rgba(16,20,48,0.95)';
  rr(ctx, 290, 110, 700, 500, 20); ctx.fill();
  ctx.strokeStyle = state.goalMet ? '#8fd694' : '#e8a06a'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, state.goalMet ? 'SEASON COMPLETE!' : 'SEASON OVER', 640, 170, 34, state.goalMet ? '#8fd694' : '#e8a06a', 'center');
  text(ctx, state.overReason, 640, 210, 14, '#e8e2f5', 'center', 'normal');
  const rows = [
    ['Coins earned this season', `${state.seasonEarned}`],
    ['Total harvest value', `${state.harvestedValue} coins`],
    ['Flowers harvested', `${state.harvestedCount}`],
    ['Fairies shooed', `${state.pestsShooed}`],
    ['Score', `${state.score}`],
  ];
  rows.forEach(([k, v], i) => {
    const y = 260 + i * 36;
    text(ctx, k, 380, y, 15, '#c9b8e8', 'left', 'normal');
    text(ctx, v, 900, y, 15, '#ffffff', 'right');
  });
  text(ctx, `Next season: ${seasonOf(state).name} — goal ${Math.round(state.seasonGoal * 1.35)} coins`, 640, 470, 13, '#9a8fc0', 'center', 'normal');
  ctx.fillStyle = '#2c7a4b';
  rr(ctx, 490, 500, 300, 56, 12); ctx.fill();
  text(ctx, 'NEXT SEASON  (N)', 640, 528, 16, '#eafff0', 'center');
  text(ctx, 'or press R to start a fresh garden', 640, 580, 11, '#9a8fc0', 'center', 'normal');
}

/** Draw the whole game for the current state. */
export function render(ctx, state, t) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawBackground(ctx, state, t);
  drawTopBar(ctx, state);
  for (let i = 0; i < state.plots.length; i++) drawPlot(ctx, state, i, t);
  drawRightPanel(ctx, state, t);
  drawBottomBar(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state, t);
  if (state.screen === 'over') drawOver(ctx, state, t);
  drawHandTool(ctx, state);
}
