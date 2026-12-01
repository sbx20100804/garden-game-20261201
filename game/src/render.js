// Everything on screen: the garden, the plants at each growth stage, the shop and
// basket panels, the season calendar, the watering can that follows the mouse, and
// the title / pause / day-report / festival screens. No game rules live here.
import {
  CAN_CAPACITY, CROP_IDS, CROPS, DAYS_PER_SEASON, FIELD, FESTIVAL_GOAL,
  GRID, PALETTE, PLOT_ORIGIN, SEASONS, SEASON_COLORS, STAGES,
} from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_REPORT = 'report';
export const SCREEN_OVER = 'over';

const PANEL_X = 772;
const PANEL_W = 480;
const TOP_H = 64;

function plotRect(col, row) {
  return {
    x: PLOT_ORIGIN.x + col * (GRID.plot + GRID.gap),
    y: PLOT_ORIGIN.y + row * (GRID.plot + GRID.gap),
    w: GRID.plot,
    h: GRID.plot,
  };
}

/** Every clickable rectangle, so main.js can route a click without knowing layout. */
export function hitAreas() {
  const seeds = CROP_IDS.map((id, i) => ({
    id, row: { x: PANEL_X + 12, y: 214 + i * 30, w: 330, h: 28 },
    buy: { x: PANEL_X + 350, y: 214 + i * 30, w: 56, h: 28 },
  }));
  const harvest = CROP_IDS.map((id, i) => ({
    id, row: { x: PANEL_X + 12, y: 396 + i * 26, w: 456, h: 24 },
  }));
  return {
    endDay: { x: 1050, y: 12, w: 110, h: 40 },
    pause: { x: 1170, y: 12, w: 40, h: 40 },
    mute: { x: 1220, y: 12, w: 40, h: 40 },
    well: { x: 28, y: 592, w: 150, h: 96 },
    toolCan: { x: PANEL_X + 12, y: 132, w: 220, h: 52 },
    toolShovel: { x: PANEL_X + 244, y: 132, w: 212, h: 52 },
    seeds,
    harvest,
    sellAll: { x: PANEL_X + 12, y: 528, w: 456, h: 32 },
    plots: Array.from({ length: GRID.cols * GRID.rows }, (_, i) => ({
      col: i % GRID.cols, row: Math.floor(i / GRID.cols), rect: plotRect(i % GRID.cols, Math.floor(i / GRID.cols)),
    })),
  };
}

function inRect(p, r) {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let time = 0;

  function scale() {
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || FIELD.width;
    const h = canvas.clientHeight || FIELD.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform((canvas.width / FIELD.width), 0, 0, (canvas.height / FIELD.height), 0, 0);
  }

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function text(str, x, y, size, color, align = 'left', weight = '600') {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(str, x, y);
  }

  function drawSun(seasonIdx, t) {
    const cx = 1180 + Math.sin(t * 0.05) * 6;
    const cy = 108;
    ctx.fillStyle = seasonIdx === 3 ? '#f5e9c8' : '#ffd94d';
    ctx.beginPath();
    ctx.arc(cx, cy, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 217, 77, 0.5)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2 + t * 0.1;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 32, cy + Math.sin(a) * 32);
      ctx.lineTo(cx + Math.cos(a) * 42, cy + Math.sin(a) * 42);
      ctx.stroke();
    }
  }

  function drawCloud(x, y, s) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(x, y, 16 * s, 0, Math.PI * 2);
    ctx.arc(x + 18 * s, y - 6 * s, 13 * s, 0, Math.PI * 2);
    ctx.arc(x + 36 * s, y, 15 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawBackground(seasonIdx, t) {
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.55, PALETTE.skyBottom);
    g.addColorStop(0.56, PALETTE.grass);
    g.addColorStop(1, PALETTE.grassDark);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    drawSun(seasonIdx, t);
    drawCloud(120 + ((t * 6) % 1400), 52, 1);
    drawCloud(560 + ((t * 4 + 500) % 1400), 36, 0.8);
    drawCloud(900 + ((t * 5 + 900) % 1400), 70, 0.9);
    // Grass tufts along the bottom edge.
    ctx.strokeStyle = 'rgba(46, 90, 32, 0.5)';
    ctx.lineWidth = 2;
    for (let x = 20; x < FIELD.width; x += 46) {
      ctx.beginPath();
      ctx.moveTo(x, 712);
      ctx.lineTo(x + 4, 700);
      ctx.moveTo(x + 10, 712);
      ctx.lineTo(x + 12, 701);
      ctx.stroke();
    }
  }

  /** One plant, drawn by crop and growth stage, centred at (cx, baseY). */
  function drawPlant(cropId, stage, cx, baseY, t) {
    const crop = CROPS[cropId];
    const sway = Math.sin(t * 1.6 + cx * 0.05) * (stage >= 2 ? 2 : 1);
    ctx.save();
    ctx.translate(cx + sway, baseY);
    if (stage === 0) {
      // Seeds: three tiny dots in a row on the soil.
      ctx.fillStyle = '#5a3a1e';
      for (const dx of [-12, 0, 12]) {
        ctx.beginPath();
        ctx.arc(dx, -4, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (stage === 1) {
      // Sprout: two small leaves.
      ctx.strokeStyle = crop.leaf;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-2, -14, -10, -18);
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(2, -14, 10, -18);
      ctx.stroke();
      ctx.fillStyle = crop.leaf;
      ctx.beginPath();
      ctx.ellipse(-11, -19, 7, 4, -0.6, 0, Math.PI * 2);
      ctx.ellipse(11, -19, 7, 4, 0.6, 0, Math.PI * 2);
      ctx.fill();
    } else if (cropId === 'sunflower') {
      ctx.strokeStyle = '#3f7a2e';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, stage === 2 ? -34 : -52);
      ctx.stroke();
      const hy = stage === 2 ? -38 : -58;
      const r = stage === 2 ? 12 : 19;
      ctx.fillStyle = crop.color;
      for (let i = 0; i < 10; i += 1) {
        const a = (i / 10) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * r, hy + Math.sin(a) * r, 7, 4, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#6b4423';
      ctx.beginPath();
      ctx.arc(0, hy, r * 0.62, 0, Math.PI * 2);
      ctx.fill();
    } else if (cropId === 'pumpkin') {
      ctx.fillStyle = crop.leaf;
      ctx.beginPath();
      ctx.ellipse(-16, -8, 16, 7, -0.4, 0, Math.PI * 2);
      ctx.ellipse(16, -8, 16, 7, 0.4, 0, Math.PI * 2);
      ctx.fill();
      const pr = stage === 2 ? 16 : 26;
      ctx.fillStyle = crop.color;
      ctx.beginPath();
      ctx.arc(0, -pr * 0.55, pr, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b85c14';
      ctx.lineWidth = 2;
      for (const dx of [-pr * 0.45, 0, pr * 0.45]) {
        ctx.beginPath();
        ctx.ellipse(dx, -pr * 0.55, pr * 0.28, pr * 0.9, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else {
      // Radish, carrot, tomato: leafy tops with the crop showing.
      ctx.fillStyle = crop.leaf;
      ctx.beginPath();
      ctx.ellipse(-10, -16, 11, 6, -0.7, 0, Math.PI * 2);
      ctx.ellipse(0, -20, 11, 6, 0, 0, Math.PI * 2);
      ctx.ellipse(10, -16, 11, 6, 0.7, 0, Math.PI * 2);
      ctx.fill();
      if (cropId === 'radish') {
        ctx.fillStyle = crop.color;
        ctx.beginPath();
        ctx.arc(0, -6, stage === 2 ? 10 : 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f6d7d4';
        ctx.beginPath();
        ctx.arc(-4, -10, 4, 0, Math.PI * 2);
        ctx.fill();
      } else if (cropId === 'carrot') {
        ctx.fillStyle = crop.color;
        ctx.beginPath();
        ctx.moveTo(-8, -12);
        ctx.lineTo(8, -12);
        ctx.lineTo(0, stage === 2 ? 4 : 12);
        ctx.closePath();
        ctx.fill();
      } else {
        // Tomato: vine with round fruit.
        ctx.strokeStyle = '#3f7a2e';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-8, -18, 4, -30);
        ctx.stroke();
        ctx.fillStyle = crop.color;
        const fr = stage === 2 ? 6 : 9;
        for (const [fx, fy] of [[-10, -14], [8, -20], [0, -30]]) {
          ctx.beginPath();
          ctx.arc(fx, fy, fr, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
    if (stage === 3) {
      // Mature sparkle so a ready crop reads at a glance.
      const tw = 0.5 + 0.5 * Math.sin(t * 4 + cx);
      ctx.fillStyle = `rgba(255, 240, 140, ${0.5 + 0.5 * tw})`;
      ctx.beginPath();
      ctx.arc(cx - 34, baseY - 44, 3, 0, Math.PI * 2);
      ctx.arc(cx + 36, baseY - 30, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawWeed(cx, baseY, t) {
    ctx.strokeStyle = PALETTE.weed;
    ctx.lineWidth = 3;
    const sway = Math.sin(t * 2 + cx) * 2;
    for (const [dx, h] of [[-14, 22], [-4, 30], [6, 24], [15, 28]]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx, baseY);
      ctx.quadraticCurveTo(cx + dx + sway, baseY - h * 0.6, cx + dx + sway * 1.6, baseY - h);
      ctx.stroke();
    }
  }

  function drawWaterDrop(x, y, s) {
    ctx.fillStyle = PALETTE.water;
    ctx.beginPath();
    ctx.moveTo(x, y - 8 * s);
    ctx.quadraticCurveTo(x + 6 * s, y + 2 * s, x, y + 6 * s);
    ctx.quadraticCurveTo(x - 6 * s, y + 2 * s, x, y - 8 * s);
    ctx.fill();
  }

  /** The watering can, drawn at (x, y); the one the player holds. */
  function drawCan(x, y, s, tilt) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.scale(s, s);
    ctx.fillStyle = '#3f7a2e';
    ctx.beginPath();
    ctx.moveTo(-14, -16);
    ctx.lineTo(6, -16);
    ctx.lineTo(10, 14);
    ctx.lineTo(-10, 14);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#2e5c24';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-14, -16);
    ctx.lineTo(-26, -26);
    ctx.lineTo(-30, -6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(6, -12);
    ctx.quadraticCurveTo(22, -18, 22, -4);
    ctx.stroke();
    ctx.fillStyle = PALETTE.water;
    ctx.beginPath();
    ctx.arc(-30, -4, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawShovel(x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.strokeStyle = '#8a5a33';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-8, -16);
    ctx.lineTo(8, 8);
    ctx.stroke();
    ctx.fillStyle = '#9aa5b1';
    ctx.beginPath();
    ctx.moveTo(8, 8);
    ctx.lineTo(20, 12);
    ctx.lineTo(14, 24);
    ctx.lineTo(2, 20);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawTopBar(state, screen) {
    ctx.fillStyle = 'rgba(46, 36, 24, 0.82)';
    ctx.fillRect(0, 0, FIELD.width, TOP_H);
    ctx.fillStyle = '#7ec850';
    ctx.beginPath();
    ctx.arc(30, 30, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#4da34d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(30, 30);
    ctx.lineTo(30, 16);
    ctx.stroke();
    text('Sprout & Seasons', 52, 40, 26, '#fff8e7', 'left', '700');
    // Coins.
    ctx.fillStyle = PALETTE.coin;
    ctx.beginPath();
    ctx.arc(330, 32, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c79a1e';
    ctx.lineWidth = 2;
    ctx.stroke();
    text('c', 330, 37, 15, '#8a6d00', 'center', '700');
    text(`${state.coins}`, 350, 40, 24, '#fff8e7', 'left', '700');
    text(`Goal ${FESTIVAL_GOAL}c`, 420, 40, 16, '#d9c48f', 'left');
    // Day + season.
    const seasonIdx = Math.floor((state.day - 1) / DAYS_PER_SEASON) % 4;
    ctx.fillStyle = SEASON_COLORS[seasonIdx];
    rr(560, 14, 200, 36, 8);
    ctx.fill();
    text(`Day ${state.day} · ${SEASONS[seasonIdx]}`, 660, 39, 20, '#2e2418', 'center', '700');
    // Weather.
    const wx = 790;
    if (state.weather === 'rain') {
      ctx.fillStyle = '#b9c4cc';
      ctx.beginPath();
      ctx.arc(wx, 30, 12, 0, Math.PI * 2);
      ctx.arc(wx + 12, 26, 9, 0, Math.PI * 2);
      ctx.arc(wx + 24, 30, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.water;
      for (const dx of [4, 14, 24]) {
        ctx.fillRect(wx + dx, 44, 2, 6);
      }
      text('Rain', wx + 44, 38, 16, '#fff8e7');
    } else {
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath();
      ctx.arc(wx + 12, 30, 12, 0, Math.PI * 2);
      ctx.fill();
      text('Sunny', wx + 34, 38, 16, '#fff8e7');
    }
    // End Day button.
    ctx.fillStyle = screen === SCREEN_PLAY ? '#e07b1f' : '#8a7a5c';
    rr(1050, 12, 110, 40, 8);
    ctx.fill();
    text('End Day ▶', 1105, 39, 18, '#fff8e7', 'center', '700');
    // Pause + mute buttons.
    ctx.fillStyle = '#5a4a32';
    rr(1170, 12, 40, 40, 8);
    ctx.fill();
    rr(1220, 12, 40, 40, 8);
    ctx.fill();
    text(screen === SCREEN_PAUSED ? '▶' : 'II', 1190, 39, 18, '#fff8e7', 'center', '700');
    text('♪', 1240, 39, 20, '#fff8e7', 'center', '700');
  }

  function drawGarden(state, world, mouse, t) {
    const areas = hitAreas();
    for (const p of areas.plots) {
      const plot = world.plotAt(p.col, p.row);
      const r = p.rect;
      // Wooden bed frame.
      ctx.fillStyle = PALETTE.bedWood;
      rr(r.x - 3, r.y - 3, r.w + 6, r.h + 6, 10);
      ctx.fill();
      ctx.fillStyle = plot.moisture > 0 ? PALETTE.soilMoist : PALETTE.soilDry;
      rr(r.x, r.y, r.w, r.h, 8);
      ctx.fill();
      // Soil furrows.
      ctx.strokeStyle = 'rgba(0,0,0,0.12)';
      ctx.lineWidth = 3;
      for (let i = 1; i <= 3; i += 1) {
        ctx.beginPath();
        ctx.moveTo(r.x + 8, r.y + (r.h / 4) * i);
        ctx.lineTo(r.x + r.w - 8, r.y + (r.h / 4) * i);
        ctx.stroke();
      }
      if (plot.weed) drawWeed(r.x + r.w / 2, r.y + r.h - 14, t);
      else if (plot.crop) drawPlant(plot.crop, world.stageOf(plot), r.x + r.w / 2, r.y + r.h - 16, t);
      if (plot.moisture > 0) drawWaterDrop(r.x + r.w - 16, r.y + 16, 1);
      if (world.isMature(plot)) {
        ctx.strokeStyle = '#ffe98a';
        ctx.lineWidth = 3;
        rr(r.x + 2, r.y + 2, r.w - 4, r.h - 4, 8);
        ctx.stroke();
        text('READY', r.x + r.w / 2, r.y + 20, 13, '#ffe98a', 'center', '800');
      }
    }
    // Hover highlight + tooltip.
    if (mouse.inside) {
      for (const p of areas.plots) {
        if (inRect(mouse, p.rect)) {
          ctx.strokeStyle = 'rgba(255,255,255,0.85)';
          ctx.lineWidth = 2;
          rr(p.rect.x - 1, p.rect.y - 1, p.rect.w + 2, p.rect.h + 2, 9);
          ctx.stroke();
          const info = world.plotInfo(world.plotAt(p.col, p.row));
          if (info) {
            ctx.fillStyle = 'rgba(46,36,24,0.88)';
            const w = ctx.measureText(info).width + 24;
            rr(Math.min(mouse.x + 14, FIELD.width - w - 8), mouse.y - 34, w, 26, 6);
            ctx.fill();
            text(info, Math.min(mouse.x + 26, FIELD.width - w + 4), mouse.y - 16, 14, '#fff8e7');
          }
          break;
        }
      }
    }
  }

  function drawWell(state) {
    const r = hitAreas().well;
    ctx.fillStyle = 'rgba(255,248,231,0.92)';
    rr(r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#6b7a8d';
    ctx.beginPath();
    ctx.arc(r.x + 34, r.y + 48, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4aa8e0';
    ctx.beginPath();
    ctx.arc(r.x + 34, r.y + 48, 16, 0, Math.PI * 2);
    ctx.fill();
    text('Well', r.x + 66, r.y + 34, 18, PALETTE.text, 'left', '700');
    text('Click to refill', r.x + 66, r.y + 56, 13, PALETTE.muted);
    text(`Can: ${state.can}/${CAN_CAPACITY}`, r.x + 66, r.y + 78, 14, '#2f6da3', 'left', '700');
  }

  function drawMessage(state) {
    ctx.fillStyle = 'rgba(255,248,231,0.92)';
    rr(190, 592, 560, 40, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(state.message, 206, 618, 16, PALETTE.text);
    text('1-5 seeds · W can · S shovel · Space end day · P pause · M mute', 190, 664, 13, 'rgba(255,255,255,0.9)');
  }

  function drawRightPanel(state, world, mouse) {
    const x = PANEL_X;
    ctx.fillStyle = 'rgba(255,248,231,0.94)';
    rr(x, 96, PANEL_W, 604, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();

    // --- Tools ---
    text('Tools', x + 12, 122, 18, PALETTE.text, 'left', '700');
    const areas = hitAreas();
    const sel = state.selected;
    for (const [key, rect, label] of [
      ['can', areas.toolCan, 'Watering can'],
      ['shovel', areas.toolShovel, 'Shovel'],
    ]) {
      const active = sel.kind === key;
      ctx.fillStyle = active ? '#dcefc8' : '#f3e9cf';
      rr(rect.x, rect.y, rect.w, rect.h, 8);
      ctx.fill();
      ctx.strokeStyle = active ? '#4da34d' : PALETTE.panelEdge;
      ctx.lineWidth = active ? 3 : 2;
      ctx.stroke();
      if (key === 'can') {
        drawCan(rect.x + 30, rect.y + 30, 0.9, active ? -0.35 : 0);
        text(label, rect.x + 56, rect.y + 26, 16, PALETTE.text, 'left', '700');
        // Water level pips.
        for (let i = 0; i < CAN_CAPACITY; i += 1) {
          ctx.fillStyle = i < state.can ? PALETTE.water : '#d8cdb2';
          ctx.beginPath();
          ctx.arc(rect.x + 62 + i * 16, rect.y + 42, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        drawShovel(rect.x + 30, rect.y + 30, 0.9);
        text(label, rect.x + 56, rect.y + 26, 16, PALETTE.text, 'left', '700');
        text('Clear weeds · dig up', rect.x + 56, rect.y + 44, 13, PALETTE.muted);
      }
    }

    // --- Seed shop ---
    text('Seed shop  (click a row to pick it, + to buy)', x + 12, 206, 16, PALETTE.text, 'left', '700');
    CROP_IDS.forEach((id, i) => {
      const crop = CROPS[id];
      const row = areas.seeds[i].row;
      const buy = areas.seeds[i].buy;
      const active = state.selected.kind === 'seed' && state.selected.crop === id;
      ctx.fillStyle = active ? '#dcefc8' : i % 2 ? '#fbf3dd' : '#f6ecd2';
      rr(row.x, row.y, row.w, row.h, 6);
      ctx.fill();
      if (active) {
        ctx.strokeStyle = '#4da34d';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.fillStyle = crop.color;
      ctx.beginPath();
      ctx.arc(row.x + 14, row.y + 14, 7, 0, Math.PI * 2);
      ctx.fill();
      text(`${i + 1} ${crop.name}`, row.x + 28, row.y + 19, 15, PALETTE.text, 'left', '700');
      text(`${crop.days}d · ${crop.sell}c`, row.x + 150, row.y + 19, 14, PALETTE.muted);
      text(`x${state.seeds[id]}`, row.x + 250, row.y + 19, 15, PALETTE.text, 'left', '700');
      ctx.fillStyle = '#4da34d';
      rr(buy.x, buy.y, buy.w, buy.h, 6);
      ctx.fill();
      text(`+ ${crop.cost}c`, buy.x + buy.w / 2, buy.y + 19, 14, '#fff', 'center', '700');
    });

    // --- Harvest basket ---
    text('Harvest basket  (click a row to sell one)', x + 12, 388, 16, PALETTE.text, 'left', '700');
    CROP_IDS.forEach((id, i) => {
      const crop = CROPS[id];
      const row = areas.harvest[i].row;
      ctx.fillStyle = i % 2 ? '#fbf3dd' : '#f6ecd2';
      rr(row.x, row.y, row.w, row.h, 5);
      ctx.fill();
      ctx.fillStyle = crop.color;
      ctx.beginPath();
      ctx.arc(row.x + 12, row.y + 12, 6, 0, Math.PI * 2);
      ctx.fill();
      text(crop.name, row.x + 26, row.y + 17, 14, PALETTE.text, 'left', '700');
      text(`x${state.harvest[id]}`, row.x + 130, row.y + 17, 14, PALETTE.text, 'left', '700');
      const price = world.sellPrice(id);
      text(`${price}c each${world.likedSeason(id) ? ' ★ in season!' : ''}`, row.x + 200, row.y + 17, 14, world.likedSeason(id) ? '#b85c14' : PALETTE.muted, 'left', state.harvest[id] > 0 ? '700' : '400');
    });
    ctx.fillStyle = state.harvest && CROP_IDS.some((id) => state.harvest[id] > 0) ? '#e07b1f' : '#b9ac8d';
    rr(areas.sellAll.x, areas.sellAll.y, areas.sellAll.w, areas.sellAll.h, 8);
    ctx.fill();
    text('Sell all harvest', areas.sellAll.x + areas.sellAll.w / 2, areas.sellAll.y + 22, 16, '#fff', 'center', '700');

    // --- Season calendar ---
    text('Season calendar', x + 12, 584, 16, PALETTE.text, 'left', '700');
    const seasonIdx = Math.floor((state.day - 1) / DAYS_PER_SEASON) % 4;
    const dayIn = ((state.day - 1) % DAYS_PER_SEASON) + 1;
    SEASONS.forEach((name, s) => {
      const y = 596 + s * 22;
      text(name, x + 12, y + 15, 14, s === seasonIdx ? PALETTE.text : PALETTE.muted, 'left', s === seasonIdx ? '700' : '400');
      for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
        const cx = x + 96 + d * 36;
        const isCurrent = s === seasonIdx && d + 1 === dayIn;
        const isPast = s < seasonIdx || (s === seasonIdx && d + 1 < dayIn);
        ctx.fillStyle = isCurrent ? '#e07b1f' : isPast ? SEASON_COLORS[s] : '#e3d9bd';
        ctx.beginPath();
        ctx.arc(cx, y + 10, isCurrent ? 10 : 8, 0, Math.PI * 2);
        ctx.fill();
        if (isCurrent) {
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
    });
    text(`Tomorrow: ${state.forecast === 'rain' ? 'Rain — free watering!' : 'Sunny'}`, x + 12, 692, 13, PALETTE.muted);
  }

  function drawCanInHand(state, mouse) {
    if (state.selected.kind !== 'can' || !mouse.inside) return;
    drawCan(mouse.x + 6, mouse.y - 6, 1, -0.35);
    // Droplets falling from the spout.
    ctx.fillStyle = 'rgba(74,168,224,0.8)';
    for (let i = 0; i < 3; i += 1) {
      const dy = ((time * 60 + i * 14) % 42);
      ctx.beginPath();
      ctx.arc(mouse.x - 24, mouse.y + 8 + dy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawFloats(state) {
    for (const f of state.floats) {
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
      text(f.text, f.x, f.y, 16, f.color, 'center', '800');
    }
    ctx.globalAlpha = 1;
  }

  function dim() {
    ctx.fillStyle = 'rgba(20, 28, 18, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = '#fff8e7';
    rr(x, y, w, h, 14);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  function drawTitle(state, best) {
    dim();
    panel(290, 120, 700, 420);
    text('Sprout & Seasons', 640, 200, 44, PALETTE.text, 'center', '800');
    text('A year in your own garden', 640, 240, 20, PALETTE.muted, 'center');
    text('Plant seeds, water the beds, and harvest before the', 640, 300, 18, PALETTE.text, 'center');
    text('seasons turn. Sell in-season crops for a bonus and', 640, 328, 18, PALETTE.text, 'center');
    text(`earn ${FESTIVAL_GOAL} coins by the end of Winter to win the festival.`, 640, 356, 18, PALETTE.text, 'center');
    text('Mouse: plant · water · harvest      Keys: 1-5 seeds · W can · S shovel', 640, 410, 16, PALETTE.muted, 'center');
    text('Space: end the day      P: pause      M: mute', 640, 438, 16, PALETTE.muted, 'center');
    ctx.fillStyle = '#4da34d';
    rr(490, 470, 300, 48, 10);
    ctx.fill();
    text('Click to start planting', 640, 501, 20, '#fff', 'center', '700');
    if (best > 0) text(`Best festival total: ${best} coins`, 640, 556, 15, PALETTE.muted, 'center');
  }

  function drawPaused() {
    dim();
    panel(440, 260, 400, 180);
    text('Paused', 640, 330, 36, PALETTE.text, 'center', '800');
    text('Press P or click II to keep gardening', 640, 380, 17, PALETTE.muted, 'center');
  }

  function drawReport(state) {
    dim();
    const r = state.dayReport || { grew: 0, matured: 0, weeds: 0, rained: false, day: 1 };
    panel(390, 190, 500, 300);
    text(`Night falls on Day ${r.day}`, 640, 250, 30, PALETTE.text, 'center', '800');
    text(r.rained ? 'Rain watered every bed overnight.' : 'A clear night over the garden.', 640, 292, 18, PALETTE.muted, 'center');
    text(`${r.grew} crops drank and grew`, 640, 340, 19, PALETTE.text, 'center');
    text(`${r.matured} crops ripened and are ready to pick`, 640, 372, 19, PALETTE.text, 'center');
    text(r.weeds > 0 ? `${r.weeds} weeds sprouted in empty beds` : 'No new weeds — tidy garden!', 640, 404, 19, PALETTE.text, 'center');
    ctx.fillStyle = '#4da34d';
    rr(490, 432, 300, 44, 10);
    ctx.fill();
    text('Start Day ' + state.day, 640, 461, 19, '#fff', 'center', '700');
  }

  function drawOver(state, best) {
    dim();
    panel(340, 130, 600, 440);
    text(state.won ? 'Harvest Festival!' : 'The year is over', 640, 200, 38, PALETTE.text, 'center', '800');
    text(state.won
      ? `You earned ${state.totalEarned} coins — past the ${FESTIVAL_GOAL} goal!`
      : `You earned ${state.totalEarned} coins — the ${FESTIVAL_GOAL} goal slipped away.`, 640, 246, 19, PALETTE.text, 'center');
    text(`${state.totalPlanted} seeds planted · ${state.totalHarvested} crops harvested`, 640, 300, 19, PALETTE.text, 'center');
    text(`Coins in hand: ${state.coins}`, 640, 332, 19, PALETTE.text, 'center');
    text(`Best festival total: ${best} coins`, 640, 364, 18, PALETTE.muted, 'center');
    text('Spring will come again — press R to plant a new year.', 640, 420, 17, PALETTE.muted, 'center');
    ctx.fillStyle = '#4da34d';
    rr(490, 460, 300, 48, 10);
    ctx.fill();
    text('Play again', 640, 491, 20, '#fff', 'center', '700');
  }

  function draw(state, world, screen, best, mouse, dt) {
    time += dt;
    scale();
    const seasonIdx = Math.floor((state.day - 1) / DAYS_PER_SEASON) % 4;
    drawBackground(seasonIdx, time);
    drawTopBar(state, screen);
    drawGarden(state, world, mouse, time);
    drawWell(state);
    drawMessage(state);
    drawRightPanel(state, world, mouse);
    drawFloats(state);
    if (screen === SCREEN_PLAY) drawCanInHand(state, mouse);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_REPORT) drawReport(state);
    else if (screen === SCREEN_OVER) drawOver(state, best);
  }

  return { draw, hitAreas };
}
