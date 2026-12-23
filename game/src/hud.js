// HUD, menus and results: lap counter, live position, minimap, item slot,
// countdown lights, track-select cards and the finish standings table.
import { LAPS, ITEM_NAMES } from './race.js';
import { roundRect } from './render.js';

export function formatTime(sec) {
  if (sec === null || sec === undefined || !isFinite(sec)) return '--:--.-';
  const m = Math.floor(sec / 60);
  const s = sec - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

export function ordinal(n) {
  return ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'][n - 1] || `${n}th`;
}

function panel(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 16);
  ctx.stroke();
}

/** Item icon drawn inside a slot: turbo pepper, melon rind, or lantern shield. */
export function drawItemIcon(ctx, item, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (item === 'turbo') {
    // Chilli pepper with a flame.
    ctx.fillStyle = '#e8321e';
    ctx.beginPath();
    ctx.moveTo(-6, -20);
    ctx.quadraticCurveTo(22, -8, 16, 14);
    ctx.quadraticCurveTo(10, 30, -14, 26);
    ctx.quadraticCurveTo(6, 14, 2, -2);
    ctx.quadraticCurveTo(-2, -14, -6, -20);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath(); ctx.ellipse(8, 2, 4, 11, 0.5, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#2e8b47'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-6, -20); ctx.quadraticCurveTo(-14, -30, -4, -34); ctx.stroke();
    ctx.fillStyle = '#ffb02e';
    ctx.beginPath();
    ctx.moveTo(-18, 26); ctx.quadraticCurveTo(-30, 12, -22, 2);
    ctx.quadraticCurveTo(-14, 12, -8, 22); ctx.closePath(); ctx.fill();
  } else if (item === 'rind') {
    ctx.fillStyle = '#2e8b47';
    ctx.beginPath(); ctx.arc(0, -6, 30, 0.12 * Math.PI, 0.88 * Math.PI); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#dff5c8';
    ctx.beginPath(); ctx.arc(0, -10, 25, 0.12 * Math.PI, 0.88 * Math.PI); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff7d9c';
    ctx.beginPath(); ctx.arc(0, -14, 20, 0.12 * Math.PI, 0.88 * Math.PI); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3a2430';
    for (const [px, py] of [[-12, 2], [0, 6], [12, 2], [-6, -4], [7, -4]]) {
      ctx.beginPath(); ctx.ellipse(px, py, 2.6, 4, 0, 0, 6.29); ctx.fill();
    }
  } else if (item === 'shield') {
    const g = ctx.createRadialGradient(-8, -12, 4, 0, 0, 36);
    g.addColorStop(0, 'rgba(255,244,200,0.95)');
    g.addColorStop(1, 'rgba(255,176,46,0.35)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, 34, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#ffb02e'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, 34, 0, 6.29); ctx.stroke();
    // Lantern inside the bubble.
    ctx.fillStyle = '#ff9e3e';
    roundRect(ctx, -11, -18, 22, 34, 9); ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.fillRect(-4, -13, 8, 24);
    ctx.fillStyle = '#7a3a06';
    ctx.fillRect(-13, -23, 26, 6);
    ctx.fillRect(-13, 15, 26, 6);
  } else {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 4;
    ctx.setLineDash([7, 7]);
    ctx.beginPath(); ctx.arc(0, 0, 26, 0, 6.29); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.font = '900 30px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('?', 0, 2);
  }
  ctx.restore();
}

function drawMinimap(ctx, race, x, y, w, h) {
  const theme = race.track.def.theme;
  panel(ctx, x, y, w, h, theme.hud);
  const b = race.track.bounds;
  const sx = (w - 28) / b.w, sy = (h - 28) / b.h;
  const s = Math.min(sx, sy);
  const ox = x + (w - b.w * s) / 2, oy = y + (h - b.h * s) / 2;
  ctx.beginPath();
  race.track.centre.forEach((p, i) => {
    const px = ox + (p.x - b.minX) * s, py = oy + (p.y - b.minY) * s;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.lineWidth = 9;
  ctx.stroke();
  ctx.strokeStyle = theme.minimap;
  ctx.lineWidth = 5;
  ctx.stroke();
  // Shortcut on the map.
  const sc = race.track.shortcut;
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(ox + (sc.ax - b.minX) * s, oy + (sc.ay - b.minY) * s);
  ctx.lineTo(ox + (sc.bx - b.minX) * s, oy + (sc.by - b.minY) * s);
  ctx.stroke();
  ctx.setLineDash([]);
  // Start tick.
  const c0 = race.track.centre[0];
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(ox + (c0.x - b.minX) * s - 5, oy + (c0.y - b.minY) * s - 2, 10, 4);
  for (const kart of race.karts) {
    const px = ox + (kart.x - b.minX) * s, py = oy + (kart.y - b.minY) * s;
    ctx.fillStyle = kart.body;
    ctx.strokeStyle = kart.isPlayer ? '#ffffff' : 'rgba(0,0,0,0.6)';
    ctx.lineWidth = kart.isPlayer ? 3 : 1.5;
    ctx.beginPath(); ctx.arc(px, py, kart.isPlayer ? 7 : 5, 0, 6.29); ctx.fill(); ctx.stroke();
  }
}

/** Full in-race HUD. `view` is {w, h} in CSS pixels. */
export function drawHud(ctx, race, view, time) {
  const theme = race.track.def.theme;
  const player = race.karts[0];
  const { w, h } = view;

  // Position + lap, top-left.
  panel(ctx, 22, 20, 238, 118, theme.hud);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffd23e';
  ctx.font = '900 58px system-ui, sans-serif';
  ctx.fillText(ordinal(player.place), 40, 82);
  const placeW = ctx.measureText(ordinal(player.place)).width;
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.fillText('/ 8', 48 + placeW, 82);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillText(`LAP ${Math.min(player.lap, LAPS)}/${LAPS}`, 40, 122);
  // Lap progress pips.
  for (let i = 0; i < LAPS; i++) {
    ctx.fillStyle = i < player.lap - 1 ? '#57b83e' : i === player.lap - 1 ? '#ffd23e' : 'rgba(255,255,255,0.28)';
    roundRect(ctx, 168 + i * 28, 104, 22, 12, 6); ctx.fill();
  }

  // Track name + clock, top-centre.
  const title = `${race.track.def.name.toUpperCase()}  ·  ${formatTime(race.time)}`;
  ctx.font = '900 24px system-ui, sans-serif';
  const tw = ctx.measureText(title).width + 44;
  panel(ctx, w / 2 - tw / 2, 20, tw, 48, theme.hud);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(title, w / 2, 53);

  drawMinimap(ctx, race, w - 252, 20, 230, 168);

  // Speed, bottom-left.
  const kmh = Math.round(Math.abs(player.speed || 0) * 0.36);
  panel(ctx, 22, h - 122, 216, 100, theme.hud);
  ctx.textAlign = 'left';
  ctx.fillStyle = player.boostT > 0 ? '#ffb02e' : '#ffffff';
  ctx.font = '900 52px system-ui, sans-serif';
  ctx.fillText(String(kmh), 40, h - 58);
  const kmhW = ctx.measureText(String(kmh)).width;
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText('km/h', 48 + kmhW, h - 58);
  // Speed bar.
  ctx.fillStyle = 'rgba(255,255,255,0.20)';
  roundRect(ctx, 40, h - 44, 180, 12, 6); ctx.fill();
  const frac = Math.min(1, Math.abs(player.speed || 0) / 620);
  const grad = ctx.createLinearGradient(40, 0, 220, 0);
  grad.addColorStop(0, '#12b5a5'); grad.addColorStop(0.7, '#ffd23e'); grad.addColorStop(1, '#ff5e3e');
  ctx.fillStyle = grad;
  if (frac > 0.02) { roundRect(ctx, 40, h - 44, 180 * frac, 12, 6); ctx.fill(); }
  if (player.drifting) {
    ctx.fillStyle = player.driftT > 0.65 ? '#ffb02e' : '#2ee6ff';
    ctx.font = '900 19px system-ui, sans-serif';
    ctx.fillText(player.driftT > 0.65 ? 'DRIFT BOOST READY!' : 'DRIFTING…', 40, h - 132);
  } else if (player.offroad) {
    ctx.fillStyle = '#ff8a7a';
    ctx.font = '900 19px system-ui, sans-serif';
    ctx.fillText('OFF ROAD — SLOW!', 40, h - 132);
  }

  // Item slot, bottom-right.
  panel(ctx, w - 178, h - 178, 156, 156, theme.hud);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillText('ITEM', w - 100, h - 148);
  const bob = player.item ? Math.sin(time * 4) * 3 : 0;
  drawItemIcon(ctx, player.item, w - 100, h - 102 + bob, 0.92);
  ctx.fillStyle = player.item ? '#ffd23e' : 'rgba(255,255,255,0.55)';
  ctx.font = '900 16px system-ui, sans-serif';
  ctx.fillText(player.item ? ITEM_NAMES[player.item] : 'grab a ? box', w - 100, h - 48);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText('[ SPACE ] use', w - 100, h - 30);

  // Live standings strip, bottom-centre.
  const sorted = [...race.karts].sort((a, b) => a.place - b.place);
  const stripW = 8 * 92;
  panel(ctx, w / 2 - stripW / 2, h - 58, stripW, 42, theme.hud);
  sorted.forEach((kart, i) => {
    const cx = w / 2 - stripW / 2 + i * 92 + 46;
    ctx.fillStyle = kart.body;
    ctx.beginPath(); ctx.arc(cx - 28, h - 37, 9, 0, 6.29); ctx.fill();
    ctx.strokeStyle = kart.isPlayer ? '#ffffff' : 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = kart.isPlayer ? '#ffd23e' : '#ffffff';
    ctx.font = `${kart.isPlayer ? '900' : '700'} 16px system-ui, sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText(`${i + 1} ${kart.name}`, cx - 14, h - 31);
  });

  // Shield timer ring note.
  if (player.shieldT > 0) {
    ctx.fillStyle = '#ffd98a';
    ctx.font = '900 19px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`🛡 SHIELD ${player.shieldT.toFixed(0)}s`, w / 2, 96);
  }

  // Centre banner (GO / LAP 2 / FINAL LAP).
  if (race.bannerT > 0 && race.banner) {
    const scale = 1 + Math.max(0, race.bannerT - 1.9) * 0.9;
    ctx.save();
    ctx.translate(w / 2, h * 0.30);
    ctx.scale(scale, scale);
    ctx.font = '900 64px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 12;
    ctx.strokeStyle = 'rgba(16,12,30,0.85)';
    ctx.strokeText(race.banner, 0, 0);
    ctx.fillStyle = race.banner === 'GO!' ? '#57e85e' : '#ffd23e';
    ctx.fillText(race.banner, 0, 0);
    ctx.restore();
  }

  // Countdown lights + number.
  if (race.phase === 'countdown') {
    const n = Math.ceil(race.countdown - 0.6);
    panel(ctx, w / 2 - 130, h * 0.16, 260, 86, 'rgba(14,14,24,0.88)');
    for (let i = 0; i < 3; i++) {
      const lit = race.countdown - 0.6 <= 3 - i;
      ctx.fillStyle = lit ? '#ff3b30' : 'rgba(255,255,255,0.18)';
      if (lit) { ctx.shadowColor = '#ff3b30'; ctx.shadowBlur = 22; }
      ctx.beginPath(); ctx.arc(w / 2 - 72 + i * 72, h * 0.16 + 43, 27, 0, 6.29); ctx.fill();
      ctx.shadowBlur = 0;
    }
    ctx.font = '900 104px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 16;
    ctx.strokeStyle = 'rgba(16,12,30,0.88)';
    const label = n >= 1 ? String(n) : 'GO!';
    ctx.strokeText(label, w / 2, h * 0.345);
    ctx.fillStyle = n >= 1 ? '#ffffff' : '#57e85e';
    ctx.fillText(label, w / 2, h * 0.345);
    panel(ctx, w / 2 - 330, h - 118, 660, 44, 'rgba(14,14,24,0.82)');
    ctx.font = '800 21px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.fillText('W / ↑ to launch · hold SHIFT + steer to drift · SPACE uses items', w / 2, h - 89);
  }
}

/** Track-select menu over the live circuit backdrop. Returns card rects for clicks. */
export function drawMenu(ctx, tracks, built, selected, view, time) {
  const { w, h } = view;
  ctx.fillStyle = 'rgba(10,8,24,0.52)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  // Lantern row.
  for (let i = 0; i < 9; i++) {
    const x = w / 2 - 320 + i * 80;
    const y = 54 + Math.sin(time * 2 + i * 1.3) * 5;
    const cols = ['#ffb02e', '#ff5e78', '#2ee6ff', '#ffd23e'];
    const g = ctx.createRadialGradient(x, y, 2, x, y, 40);
    g.addColorStop(0, 'rgba(255,220,150,0.8)');
    g.addColorStop(1, 'rgba(255,220,150,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, 40, 0, 6.29); ctx.fill();
    ctx.fillStyle = cols[i % cols.length];
    roundRect(ctx, x - 13, y - 17, 26, 34, 11); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillRect(x - 4, y - 12, 8, 24);
  }
  ctx.font = '900 92px system-ui, sans-serif';
  ctx.lineWidth = 14;
  ctx.strokeStyle = 'rgba(16,10,34,0.9)';
  ctx.strokeText('LANTERN DRIFT', w / 2, 168);
  const grad = ctx.createLinearGradient(w / 2 - 340, 0, w / 2 + 340, 0);
  grad.addColorStop(0, '#ffd23e'); grad.addColorStop(0.5, '#ff9e3e'); grad.addColorStop(1, '#ff5e78');
  ctx.fillStyle = grad;
  ctx.fillText('LANTERN DRIFT', w / 2, 168);
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('K A R T   G R A N D   P R I X', w / 2, 212);
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.fillText('8 karts · 3 laps · items, drift boosts & a gravel shortcut on every circuit', w / 2, 246);

  const cardW = 330, cardH = 252, gap = 28;
  const totalW = cardW * 3 + gap * 2;
  const rects = [];
  tracks.forEach((def, i) => {
    const x = w / 2 - totalW / 2 + i * (cardW + gap);
    const y = 282;
    rects.push({ x, y, w: cardW, h: cardH });
    const theme = def.theme;
    ctx.fillStyle = i === selected ? 'rgba(255,255,255,0.96)' : 'rgba(18,18,34,0.86)';
    roundRect(ctx, x, y, cardW, cardH, 20); ctx.fill();
    if (i === selected) {
      ctx.strokeStyle = '#ffb02e'; ctx.lineWidth = 6;
      roundRect(ctx, x, y, cardW, cardH, 20); ctx.stroke();
    }
    // Mini circuit outline.
    const track = built[i];
    const b = track.bounds;
    const s = Math.min((cardW - 56) / b.w, 128 / b.h);
    const ox = x + (cardW - b.w * s) / 2, oy = y + 18 + (128 - b.h * s) / 2;
    ctx.beginPath();
    track.centre.forEach((p, j) => {
      const px = ox + (p.x - b.minX) * s, py = oy + (p.y - b.minY) * s;
      if (j === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.strokeStyle = theme.road;
    ctx.lineWidth = 13; ctx.stroke();
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 5; ctx.stroke();
    const sc = track.shortcut;
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(ox + (sc.ax - b.minX) * s, oy + (sc.ay - b.minY) * s);
    ctx.lineTo(ox + (sc.bx - b.minX) * s, oy + (sc.by - b.minY) * s);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.textAlign = 'center';
    ctx.fillStyle = i === selected ? '#22242e' : '#ffffff';
    ctx.font = '900 30px system-ui, sans-serif';
    ctx.fillText(`${i + 1}. ${def.name}`, x + cardW / 2, y + 182);
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.fillStyle = i === selected ? '#5a5f78' : 'rgba(255,255,255,0.75)';
    ctx.fillText(def.sub, x + cardW / 2, y + 210);
    ctx.font = '800 16px system-ui, sans-serif';
    ctx.fillStyle = i === selected ? '#e86a2c' : theme.accent;
    ctx.fillText(i === selected ? '● SELECTED — press ENTER' : 'click or press ' + (i + 1), x + cardW / 2, y + 236);
  });

  // Start button.
  const bw = 340, bh = 66, bx = w / 2 - bw / 2, by = 566;
  const pulse = 1 + Math.sin(time * 4) * 0.02;
  ctx.save();
  ctx.translate(w / 2, by + bh / 2);
  ctx.scale(pulse, pulse);
  const bg = ctx.createLinearGradient(-bw / 2, 0, bw / 2, 0);
  bg.addColorStop(0, '#12b5a5'); bg.addColorStop(1, '#57b83e');
  ctx.fillStyle = bg;
  roundRect(ctx, -bw / 2, -bh / 2, bw, bh, 33); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 3;
  roundRect(ctx, -bw / 2, -bh / 2, bw, bh, 33); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 32px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('🏁  START RACE', 0, 2);
  ctx.restore();
  ctx.textBaseline = 'alphabetic';
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.fillText('WASD / arrows drive · SHIFT drift · SPACE item · R respawn · P pause · M mute', w / 2, by + bh + 36);
  return { cards: rects, start: { x: bx, y: by, w: bw, h: bh } };
}

/** Finish standings table over the still-visible circuit. Returns button rects. */
export function drawResults(ctx, race, view, time) {
  const { w, h } = view;
  const player = race.karts[0];
  ctx.fillStyle = 'rgba(10,8,24,0.38)';
  ctx.fillRect(0, 0, w, h);
  const pw = 560, ph = 560;
  const px = w - pw - 56, py = h / 2 - ph / 2;
  panel(ctx, px, py, pw, ph, 'rgba(16,16,34,0.92)');
  ctx.textAlign = 'center';
  ctx.font = '900 46px system-ui, sans-serif';
  ctx.fillStyle = player.place === 1 ? '#ffd23e' : '#ffffff';
  ctx.fillText(player.place === 1 ? '🏆 YOU WIN!' : `FINISHED ${ordinal(player.place)}`, px + pw / 2, py + 62);
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.fillText(`${race.track.def.name} · 3 laps · your best lap ${formatTime(player.bestLap)}`, px + pw / 2, py + 94);

  const sorted = [...race.karts].sort((a, b) => a.place - b.place);
  sorted.forEach((kart, i) => {
    const ry = py + 122 + i * 44;
    if (kart.isPlayer) {
      ctx.fillStyle = 'rgba(255,210,62,0.20)';
      roundRect(ctx, px + 18, ry - 30, pw - 36, 40, 12); ctx.fill();
    }
    ctx.textAlign = 'left';
    ctx.font = '900 24px system-ui, sans-serif';
    ctx.fillStyle = i === 0 ? '#ffd23e' : i === 1 ? '#e8ecf5' : i === 2 ? '#ffb98a' : 'rgba(255,255,255,0.85)';
    ctx.fillText(`${i + 1}`, px + 38, ry);
    ctx.fillStyle = kart.body;
    ctx.beginPath(); ctx.arc(px + 82, ry - 8, 13, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = `${kart.isPlayer ? '900' : '700'} 23px system-ui, sans-serif`;
    ctx.fillText(kart.name + (kart.isPlayer ? '  ★' : ''), px + 108, ry);
    ctx.textAlign = 'right';
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    const label = kart.finished
      ? formatTime(kart.finishTime)
      : `+${Math.max(0, (sorted[0].progress - kart.progress) * 14).toFixed(1)}s · lap ${Math.min(kart.lap, LAPS)}`;
    ctx.fillText(label, px + pw - 36, ry);
  });

  const bw = 238, bh = 56;
  const again = { x: px + 34, y: py + ph - 82, w: bw, h: bh };
  const change = { x: px + pw - 34 - bw, y: py + ph - 82, w: bw, h: bh };
  for (const [rect, label, fill] of [
    [again, '↻ RACE AGAIN', '#12b5a5'],
    [change, 'CHANGE TRACK', '#3a3f58'],
  ]) {
    ctx.fillStyle = fill;
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 28); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2;
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 28); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 21px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, rect.x + rect.w / 2, rect.y + 37);
  }
  void time;
  return { again, change };
}
