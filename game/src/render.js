// Rendering: a richly painted off-screen circuit (ground, kerbs, grandstand,
// themed props, finish arch) plus dynamic karts, item boxes, boost pads,
// particles and weather. Everything is drawn with Canvas 2D shapes — no images.
import { SAMPLES, ROAD_HALF, KERB_HALF, seededRandom } from './tracks.js';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function pathCentre(ctx, track, ox, oy) {
  ctx.beginPath();
  track.centre.forEach((p, i) => {
    if (i === 0) ctx.moveTo(p.x - ox, p.y - oy);
    else ctx.lineTo(p.x - ox, p.y - oy);
  });
  ctx.closePath();
}

function distToRoad(track, x, y) {
  let best = Infinity;
  for (let i = 0; i < SAMPLES; i += 6) {
    const p = track.centre[i];
    const d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
    if (d < best) best = d;
  }
  const s = track.shortcut;
  const dx = s.bx - s.ax, dy = s.by - s.ay;
  let t = ((x - s.ax) * dx + (y - s.ay) * dy) / (dx * dx + dy * dy);
  t = Math.max(0, Math.min(1, t));
  const sd = Math.hypot(x - (s.ax + dx * t), y - (s.ay + dy * t));
  return Math.min(Math.sqrt(best), sd + 26);
}

// ---------------------------------------------------------------- props
function drawTree(ctx, x, y, s, rand, theme) {
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.ellipse(x + 8 * s, y + 10 * s, 30 * s, 12 * s, 0, 0, 6.29); ctx.fill();
  if (theme.prop === 'pine') {
    ctx.fillStyle = '#5a4030';
    ctx.fillRect(x - 3 * s, y + 8 * s, 6 * s, 16 * s);
    for (let i = 0; i < 3; i++) {
      const w = (34 - i * 8) * s, yy = y + 14 * s - i * 20 * s;
      ctx.fillStyle = ['#2e6b4f', '#35805e', '#3f9570'][i];
      ctx.beginPath();
      ctx.moveTo(x - w, yy); ctx.lineTo(x + w, yy); ctx.lineTo(x, yy - 34 * s);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.moveTo(x - w * 0.45, yy - 16 * s); ctx.lineTo(x + w * 0.45, yy - 16 * s); ctx.lineTo(x, yy - 34 * s);
      ctx.closePath(); ctx.fill();
    }
  } else if (theme.prop === 'mesa') {
    // Cactus with arms, or a scrub bush.
    if (rand() < 0.55) {
      ctx.fillStyle = '#3e7d4e';
      roundRect(ctx, x - 6 * s, y - 34 * s, 12 * s, 48 * s, 6 * s); ctx.fill();
      roundRect(ctx, x - 20 * s, y - 22 * s, 9 * s, 22 * s, 4 * s); ctx.fill();
      roundRect(ctx, x + 11 * s, y - 28 * s, 9 * s, 26 * s, 4 * s); ctx.fill();
      ctx.fillStyle = '#ff5e78';
      ctx.beginPath(); ctx.arc(x, y - 38 * s, 5 * s, 0, 6.29); ctx.fill();
    } else {
      ctx.fillStyle = '#7a5a34';
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(x + (rand() - 0.5) * 34 * s, y + (rand() - 0.5) * 14 * s, (10 + rand() * 9) * s, 0, 6.29);
        ctx.fill();
      }
      ctx.fillStyle = '#a87c46';
      ctx.beginPath(); ctx.arc(x - 6 * s, y - 6 * s, 11 * s, 0, 6.29); ctx.fill();
    }
  } else {
    // Dockyard crate stack with a stencilled stripe.
    const cols = ['#c94f36', '#2e7fd9', '#e8a13a', '#3fae8a'];
    const c = cols[Math.floor(rand() * cols.length)];
    ctx.fillStyle = c;
    ctx.fillRect(x - 30 * s, y - 16 * s, 60 * s, 32 * s);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    for (let i = -2; i <= 2; i++) ctx.fillRect(x + i * 12 * s - 2 * s, y - 16 * s, 4 * s, 32 * s);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillRect(x - 30 * s, y - 3 * s, 60 * s, 5 * s);
  }
}

function drawBuilding(ctx, x, y, w, h, rand, theme) {
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.fillRect(x - w / 2 + 12, y - h / 2 + 14, w, h);
  if (theme.prop === 'dock') {
    ctx.fillStyle = ['#1d2c4c', '#24365c', '#182642'][Math.floor(rand() * 3)];
    ctx.fillRect(x - w / 2, y - h / 2, w, h);
    ctx.strokeStyle = theme.accent; ctx.lineWidth = 3;
    ctx.strokeRect(x - w / 2, y - h / 2, w, h);
    // Lit windows.
    for (let wy = y - h / 2 + 14; wy < y + h / 2 - 10; wy += 22) {
      for (let wx = x - w / 2 + 12; wx < x + w / 2 - 8; wx += 24) {
        if (rand() < 0.55) {
          ctx.fillStyle = rand() < 0.3 ? '#7ef0ff' : '#ffd98a';
          ctx.fillRect(wx, wy, 11, 13);
        }
      }
    }
    // Neon sign.
    ctx.fillStyle = theme.accent2;
    ctx.shadowColor = theme.accent2; ctx.shadowBlur = 16;
    ctx.fillRect(x - w / 2 + 10, y - h / 2 + 8, w * 0.55, 7);
    ctx.shadowBlur = 0;
  } else if (theme.prop === 'pine') {
    // Chalet: walls, steep snow roof, warm windows, chimney smoke dot.
    ctx.fillStyle = '#8a5f43';
    ctx.fillRect(x - w / 2, y - h / 2 + 14, w, h - 14);
    ctx.fillStyle = '#5a4030';
    ctx.beginPath();
    ctx.moveTo(x - w / 2 - 12, y - h / 2 + 20); ctx.lineTo(x + w / 2 + 12, y - h / 2 + 20);
    ctx.lineTo(x, y - h / 2 - 26); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(x - w / 2 - 12, y - h / 2 + 20); ctx.lineTo(x + w / 2 + 12, y - h / 2 + 20);
    ctx.lineTo(x, y - h / 2 - 26); ctx.lineTo(x + w * 0.28, y - h / 2 + 6);
    ctx.lineTo(x - w * 0.28, y - h / 2 + 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd98a';
    ctx.fillRect(x - w / 4 - 8, y + 2, 16, 18);
    ctx.fillRect(x + w / 4 - 8, y + 2, 16, 18);
  } else {
    // Flat-roof adobe block with awning and lanterns.
    ctx.fillStyle = ['#b4704a', '#c47f52', '#a86440'][Math.floor(rand() * 3)];
    ctx.fillRect(x - w / 2, y - h / 2, w, h);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(x - w / 2, y - h / 2, w, 12);
    ctx.fillStyle = theme.accent2;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(x - w / 2 + i * (w / 6), y + h / 2 - 16);
      ctx.lineTo(x - w / 2 + (i + 1) * (w / 6), y + h / 2 - 16);
      ctx.lineTo(x - w / 2 + (i + 0.5) * (w / 6), y + h / 2 - 2);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#ffe9c9';
    ctx.fillRect(x - 14, y - 6, 28, 30);
  }
}

function drawLanternPost(ctx, x, y, theme, lit) {
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(x + 5, y + 7, 13, 5, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#2c2430'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x, y + 8); ctx.lineTo(x, y - 26); ctx.stroke();
  if (lit) {
    const g = ctx.createRadialGradient(x, y - 32, 2, x, y - 32, 46);
    g.addColorStop(0, 'rgba(255,205,110,0.85)');
    g.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y - 32, 46, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = theme.accent;
  roundRect(ctx, x - 8, y - 42, 16, 20, 6); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillRect(x - 3, y - 38, 6, 12);
  ctx.fillStyle = '#2c2430';
  ctx.fillRect(x - 10, y - 46, 20, 5);
}

function drawGrandstand(ctx, track, ox, oy) {
  const theme = track.def.theme;
  const c = track.centre[0];
  // Outside the start straight, facing the grid.
  const gx = c.x + c.nx * -310 - ox, gy = c.y + c.ny * -310 - oy;
  ctx.save();
  ctx.translate(gx, gy);
  ctx.rotate(c.angle);
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.fillRect(-215, -72 + 14, 430, 144);
  // Tiered seats with a crowd of coloured dots.
  const rand = seededRandom(4242);
  for (let tier = 0; tier < 5; tier++) {
    ctx.fillStyle = ['#3a3f58', '#454b6b', '#50587c', '#5c6690', '#68739f'][tier];
    ctx.fillRect(-210, -70 + tier * 26, 420, 26);
    for (let i = 0; i < 64; i++) {
      const cols = ['#ffd23e', '#ff5e78', '#2ee6ff', '#ffffff', '#57b83e', '#ffb02e'];
      ctx.fillStyle = cols[Math.floor(rand() * cols.length)];
      ctx.beginPath();
      ctx.arc(-202 + i * 6.4 + rand() * 3, -58 + tier * 26 + rand() * 8, 2.6, 0, 6.29);
      ctx.fill();
    }
  }
  // Roof + banner.
  ctx.fillStyle = theme.banner;
  ctx.fillRect(-222, -96, 444, 30);
  ctx.fillStyle = theme.bannerText;
  ctx.font = '900 21px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(`★ ${track.def.name.toUpperCase()} GRAND PRIX ★`, 0, -80);
  ctx.fillStyle = '#2c2430';
  ctx.fillRect(-222, 60, 444, 10);
  ctx.restore();
}

function drawFinishArch(ctx, track, ox, oy) {
  const theme = track.def.theme;
  const c = track.centre[0];
  ctx.save();
  ctx.translate(c.x - ox, c.y - oy);
  ctx.rotate(c.angle);
  // Posts.
  for (const side of [-1, 1]) {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(-12, side * (ROAD_HALF + 34) - 8 + 8, 26, 20);
    ctx.fillStyle = theme.banner;
    ctx.fillRect(-13, side * (ROAD_HALF + 34) - 13, 26, 26);
    ctx.fillStyle = theme.accent;
    ctx.beginPath(); ctx.arc(0, side * (ROAD_HALF + 34), 9, 0, 6.29); ctx.fill();
  }
  // Banner beam across the road.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(-24 + 7, -(ROAD_HALF + 34) + 9, 48, (ROAD_HALF + 34) * 2);
  ctx.fillStyle = theme.banner;
  ctx.fillRect(-24, -(ROAD_HALF + 34), 48, (ROAD_HALF + 34) * 2);
  // Chequered trim.
  for (let i = 0; i < 14; i++) {
    for (let j = 0; j < 2; j++) {
      ctx.fillStyle = (i + j) % 2 ? '#14141c' : '#ffffff';
      ctx.fillRect(-24 + j * 12, -(ROAD_HALF + 34) + i * 16, 12, 16);
      ctx.fillRect(0 + j * 12, -(ROAD_HALF + 34) + i * 16, 12, 16);
    }
  }
  ctx.save();
  ctx.rotate(Math.PI / 2);
  ctx.fillStyle = theme.bannerText;
  ctx.font = '900 25px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('FINISH', 0, 1);
  ctx.restore();
  ctx.restore();
}

/** Paint the whole circuit once into an off-screen canvas. */
export function prerenderTrack(track) {
  const theme = track.def.theme;
  const b = track.bounds;
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(b.w);
  canvas.height = Math.ceil(b.h);
  const ctx = canvas.getContext('2d');
  const ox = b.minX, oy = b.minY;
  const rand = seededRandom(track.def.id.length * 131 + 17);

  // Ground with large soft patches and speckle.
  const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  grad.addColorStop(0, theme.ground);
  grad.addColorStop(1, theme.ground2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < 130; i++) {
    ctx.fillStyle = theme.patch;
    ctx.globalAlpha = 0.16 + rand() * 0.22;
    ctx.beginPath();
    ctx.ellipse(rand() * canvas.width, rand() * canvas.height, 60 + rand() * 220, 40 + rand() * 130, rand() * 3, 0, 6.29);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 5200; i++) {
    ctx.fillStyle = rand() < 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.13)';
    ctx.fillRect(rand() * canvas.width, rand() * canvas.height, 3, 3);
  }
  if (track.def.weather === 'rain') {
    // Puddles catching the neon.
    for (let i = 0; i < 90; i++) {
      const x = rand() * canvas.width, y = rand() * canvas.height;
      ctx.fillStyle = rand() < 0.5 ? 'rgba(46,230,255,0.14)' : 'rgba(255,46,136,0.12)';
      ctx.beginPath(); ctx.ellipse(x, y, 26 + rand() * 60, 8 + rand() * 16, rand() * 3, 0, 6.29); ctx.fill();
    }
  }

  // Shortcut gravel chord, under the main road at both mouths.
  const s = track.shortcut;
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = s.half * 2 + 16;
  ctx.beginPath(); ctx.moveTo(s.ax - ox, s.ay - oy + 8); ctx.lineTo(s.bx - ox, s.by - oy + 8); ctx.stroke();
  ctx.strokeStyle = track.def.id === 'alpine' ? '#b9c9de' : track.def.id === 'harbor' ? '#3a4666' : '#c99a68';
  ctx.lineWidth = s.half * 2;
  ctx.beginPath(); ctx.moveTo(s.ax - ox, s.ay - oy); ctx.lineTo(s.bx - ox, s.by - oy); ctx.stroke();
  ctx.setLineDash([16, 18]);
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(s.ax - ox, s.ay - oy); ctx.lineTo(s.bx - ox, s.by - oy); ctx.stroke();
  ctx.setLineDash([]);
  // Shortcut sign at the entry mouth.
  const signA = track.centre[s.a];
  ctx.save();
  ctx.translate(s.ax - ox + signA.nx * -118, s.ay - oy + signA.ny * -118);
  ctx.rotate(signA.angle);
  ctx.fillStyle = '#2c2430'; ctx.fillRect(-4, -4, 8, 34);
  ctx.fillStyle = '#ffd23e'; roundRect(ctx, -64, -40, 128, 34, 7); ctx.fill();
  ctx.fillStyle = '#2c2430';
  ctx.font = '900 17px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('SHORTCUT →', 0, -22);
  ctx.restore();

  // Kerbs: alternating segments under the asphalt edge.
  ctx.lineWidth = KERB_HALF * 2;
  for (let i = 0; i < SAMPLES; i += 6) {
    const a = track.centre[i], c = track.centre[(i + 6) % SAMPLES];
    ctx.strokeStyle = (i / 6) % 2 ? theme.kerbA : theme.kerbB;
    ctx.beginPath(); ctx.moveTo(a.x - ox, a.y - oy); ctx.lineTo(c.x - ox, c.y - oy); ctx.stroke();
  }
  // Asphalt with a soft centre sheen.
  pathCentre(ctx, track, ox, oy);
  ctx.strokeStyle = theme.road;
  ctx.lineWidth = ROAD_HALF * 2;
  ctx.stroke();
  pathCentre(ctx, track, ox, oy);
  ctx.strokeStyle = 'rgba(255,255,255,0.055)';
  ctx.lineWidth = ROAD_HALF * 1.25;
  ctx.stroke();
  // Edge lines.
  for (const side of [-1, 1]) {
    ctx.beginPath();
    track.centre.forEach((p, i) => {
      const x = p.x + p.nx * side * (ROAD_HALF - 7) - ox;
      const y = p.y + p.ny * side * (ROAD_HALF - 7) - oy;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.strokeStyle = theme.roadEdge;
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // Centre dashes + direction chevrons.
  ctx.fillStyle = theme.line;
  for (let i = 0; i < SAMPLES; i += 18) {
    const p = track.centre[i];
    ctx.save();
    ctx.translate(p.x - ox, p.y - oy);
    ctx.rotate(p.angle);
    ctx.globalAlpha = 0.75;
    ctx.fillRect(-13, -3, 26, 6);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  for (let i = 60; i < SAMPLES; i += 120) {
    const p = track.centre[i];
    ctx.save();
    ctx.translate(p.x - ox, p.y - oy);
    ctx.rotate(p.angle);
    ctx.strokeStyle = theme.accent;
    ctx.globalAlpha = 0.8;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-16, -30); ctx.lineTo(14, 0); ctx.lineTo(-16, 30);
    ctx.stroke();
    ctx.restore();
  }
  ctx.globalAlpha = 1;

  // Start/finish chequer strip + grid slots.
  const c0 = track.centre[0];
  ctx.save();
  ctx.translate(c0.x - ox, c0.y - oy);
  ctx.rotate(c0.angle);
  for (let r = 0; r < 2; r++) {
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = (i + r) % 2 ? '#14141c' : '#ffffff';
      ctx.fillRect(-13 + r * 13, -ROAD_HALF + i * (ROAD_HALF * 2 / 12), 13, ROAD_HALF * 2 / 12);
    }
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 4;
  for (let row = 0; row < 4; row++) {
    for (const lane of [-36, 36]) {
      ctx.strokeRect(-84 - row * 104 - 32, lane - 25, 64, 50);
    }
  }
  ctx.restore();

  // Props scattered clear of the road, then buildings, then lanterns along it.
  let placed = 0, guard = 0;
  while (placed < 150 && guard++ < 2600) {
    const x = b.minX + rand() * b.w, y = b.minY + rand() * b.h;
    if (distToRoad(track, x, y) < 138) continue;
    drawTree(ctx, x - ox, y - oy, 0.8 + rand() * 0.9, rand, theme);
    placed++;
  }
  placed = 0; guard = 0;
  while (placed < 26 && guard++ < 1400) {
    const x = b.minX + rand() * b.w, y = b.minY + rand() * b.h;
    if (distToRoad(track, x, y) < 215) continue;
    drawBuilding(ctx, x - ox, y - oy, 110 + rand() * 90, 84 + rand() * 60, rand, theme);
    placed++;
  }
  for (let i = 24; i < SAMPLES; i += 48) {
    const p = track.centre[i];
    const side = (i / 48) % 2 ? 1 : -1;
    drawLanternPost(ctx, p.x + p.nx * side * 122 - ox, p.y + p.ny * side * 122 - oy, theme, true);
  }
  // Bunting flags strung across the start straight.
  for (const back of [150, 300]) {
    const idx = ((SAMPLES - Math.round(back / (track.length / SAMPLES))) % SAMPLES + SAMPLES) % SAMPLES;
    const p = track.centre[idx];
    ctx.strokeStyle = 'rgba(20,16,28,0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.x + p.nx * -150 - ox, p.y + p.ny * -150 - oy);
    ctx.quadraticCurveTo(p.x - ox, p.y - oy + 26, p.x + p.nx * 150 - ox, p.y + p.ny * 150 - oy);
    ctx.stroke();
    const cols = ['#ff5e78', '#ffd23e', '#2ee6ff', '#57b83e', '#ff9e5e'];
    for (let i = 0; i < 11; i++) {
      const t = i / 10;
      const fx = p.x + p.nx * (-150 + 300 * t) - ox;
      const fy = p.y + p.ny * (-150 + 300 * t) - oy + Math.sin(t * Math.PI) * 22;
      ctx.fillStyle = cols[i % cols.length];
      ctx.beginPath();
      ctx.moveTo(fx - 11, fy); ctx.lineTo(fx + 11, fy); ctx.lineTo(fx, fy + 24);
      ctx.closePath(); ctx.fill();
    }
  }
  drawGrandstand(ctx, track, ox, oy);
  drawFinishArch(ctx, track, ox, oy);
  return canvas;
}

// ---------------------------------------------------------------- dynamic
export function drawItemBox(ctx, box, time) {
  const bob = Math.sin(time * 3 + box.spin) * 5;
  const pulse = 1 + Math.sin(time * 5 + box.spin) * 0.07;
  ctx.save();
  ctx.translate(box.x, box.y + bob);
  ctx.scale(pulse, pulse);
  const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 52);
  g.addColorStop(0, 'rgba(255,210,62,0.55)');
  g.addColorStop(1, 'rgba(255,210,62,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, 52, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(0, 24 - bob, 24, 8, 0, 0, 6.29); ctx.fill();
  // Isometric-ish cube: top, left, right faces.
  ctx.fillStyle = '#ffe98a';
  ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(24, -13); ctx.lineTo(0, 0); ctx.lineTo(-24, -13); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f5a623';
  ctx.beginPath(); ctx.moveTo(-24, -13); ctx.lineTo(0, 0); ctx.lineTo(0, 27); ctx.lineTo(-24, 14); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d97c16';
  ctx.beginPath(); ctx.moveTo(24, -13); ctx.lineTo(0, 0); ctx.lineTo(0, 27); ctx.lineTo(24, 14); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(24, -13); ctx.lineTo(24, 14); ctx.lineTo(0, 27);
  ctx.lineTo(-24, 14); ctx.lineTo(-24, -13); ctx.closePath(); ctx.stroke();
  ctx.fillStyle = '#7a3a06';
  ctx.font = '900 26px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('?', 0, 8);
  // Sparkles.
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 3; i++) {
    const a = time * 2.4 + box.spin + i * 2.1;
    const sx = Math.cos(a) * 34, sy = Math.sin(a) * 20 - 8;
    ctx.beginPath(); ctx.arc(sx, sy, 2.6, 0, 6.29); ctx.fill();
  }
  ctx.restore();
}

export function drawBoostPad(ctx, pad, time) {
  ctx.save();
  ctx.translate(pad.x, pad.y);
  ctx.rotate(pad.angle);
  const pulse = 0.72 + Math.sin(time * 6 + pad.frac * 40) * 0.28;
  ctx.fillStyle = 'rgba(20,24,40,0.55)';
  roundRect(ctx, -44, -34, 88, 68, 12); ctx.fill();
  ctx.strokeStyle = `rgba(46,230,255,${pulse})`;
  ctx.lineWidth = 4;
  roundRect(ctx, -44, -34, 88, 68, 12); ctx.stroke();
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = `rgba(255,210,62,${0.45 + pulse * 0.55 - i * 0.18})`;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(-26 + i * 22, -20); ctx.lineTo(-6 + i * 22, 0); ctx.lineTo(-26 + i * 22, 20);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawPeel(ctx, peel, time) {
  ctx.save();
  ctx.translate(peel.x, peel.y);
  ctx.rotate(peel.angle);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(3, 6, 22, 8, 0, 0, 6.29); ctx.fill();
  // Melon rind: green crescent with pale flesh and pips.
  ctx.fillStyle = '#2e8b47';
  ctx.beginPath(); ctx.arc(0, 0, 21, 0.15 * Math.PI, 0.85 * Math.PI); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#dff5c8';
  ctx.beginPath(); ctx.arc(0, -3, 17, 0.15 * Math.PI, 0.85 * Math.PI); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ff7d9c';
  ctx.beginPath(); ctx.arc(0, -6, 13, 0.15 * Math.PI, 0.85 * Math.PI); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3a2430';
  for (const [px, py] of [[-8, 2], [0, 5], [8, 2], [-4, -2], [5, -2]]) {
    ctx.beginPath(); ctx.ellipse(px, py, 2, 3, 0, 0, 6.29); ctx.fill();
  }
  if (Math.sin(time * 7 + peel.x) > 0.55) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(14, -14, 3, 0, 6.29); ctx.fill();
  }
  ctx.restore();
}

export function drawKart(ctx, kart, time) {
  ctx.save();
  ctx.translate(kart.x, kart.y);
  // Soft shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath(); ctx.ellipse(6, 12, 40, 20, kart.angle, 0, 6.29); ctx.fill();
  ctx.rotate(kart.angle);
  const speed = Math.hypot(kart.vx, kart.vy);
  // Boost flames.
  if (kart.boostT > 0) {
    const flick = 0.8 + Math.sin(time * 42 + kart.id * 3) * 0.3;
    for (const side of [-11, 11]) {
      const grad = ctx.createLinearGradient(-34, side, -34 - 62 * flick, side);
      grad.addColorStop(0, 'rgba(255,255,255,0.95)');
      grad.addColorStop(0.35, 'rgba(255,176,46,0.9)');
      grad.addColorStop(1, 'rgba(255,62,62,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-32, side - 7);
      ctx.lineTo(-34 - 64 * flick, side);
      ctx.lineTo(-32, side + 7);
      ctx.closePath(); ctx.fill();
    }
  }
  // Wheels (front pair steers).
  for (const [wx, wy, front] of [[24, -24, 1], [24, 24, 1], [-24, -25, 0], [-24, 25, 0]]) {
    ctx.save();
    ctx.translate(wx, wy);
    if (front) ctx.rotate(kart.steerVis * 0.45);
    ctx.fillStyle = '#17181f';
    roundRect(ctx, -13, -8, 26, 16, 6); ctx.fill();
    ctx.fillStyle = '#3c4050';
    roundRect(ctx, -13, -3, 26, 6, 3); ctx.fill();
    ctx.fillStyle = kart.trim;
    ctx.beginPath(); ctx.arc(0, 0, 5.5, 0, 6.29); ctx.fill();
    ctx.restore();
  }
  // Body: tapered nose, side pods, cockpit.
  ctx.fillStyle = kart.body;
  ctx.beginPath();
  ctx.moveTo(42, 0);
  ctx.quadraticCurveTo(40, -17, 18, -20);
  ctx.lineTo(-22, -23);
  ctx.quadraticCurveTo(-38, -22, -38, -10);
  ctx.lineTo(-38, 10);
  ctx.quadraticCurveTo(-38, 22, -22, 23);
  ctx.lineTo(18, 20);
  ctx.quadraticCurveTo(40, 17, 42, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.20)';
  ctx.beginPath();
  ctx.moveTo(42, 0);
  ctx.quadraticCurveTo(40, -17, 18, -20);
  ctx.lineTo(-22, -23);
  ctx.quadraticCurveTo(-38, -22, -38, -14);
  ctx.lineTo(20, -8);
  ctx.quadraticCurveTo(38, -6, 42, 0);
  ctx.closePath(); ctx.fill();
  // Nose stripe + number roundel.
  ctx.fillStyle = kart.trim;
  ctx.beginPath();
  ctx.moveTo(42, 0); ctx.lineTo(14, -8); ctx.lineTo(14, 8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(22, 0, 10, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#22242e';
  ctx.font = '900 13px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(kart.id + 1), 22, 1);
  // Side pods.
  ctx.fillStyle = kart.trim;
  roundRect(ctx, -16, -27, 30, 9, 4); ctx.fill();
  roundRect(ctx, -16, 18, 30, 9, 4); ctx.fill();
  // Seat + driver.
  ctx.fillStyle = '#22242e';
  roundRect(ctx, -24, -15, 26, 30, 9); ctx.fill();
  ctx.fillStyle = kart.body;
  ctx.beginPath(); ctx.ellipse(-8, 0, 13, 14, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = kart.body;
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(-4, -11); ctx.lineTo(8, -8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-4, 11); ctx.lineTo(8, 8); ctx.stroke();
  // Steering wheel.
  ctx.strokeStyle = '#17181f'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(9, 0, 8, 0, 6.29); ctx.stroke();
  // Helmet with visor and stripe.
  ctx.fillStyle = kart.helmet;
  ctx.beginPath(); ctx.arc(-10, 0, 12.5, 0, 6.29); ctx.fill();
  ctx.fillStyle = kart.trim;
  ctx.beginPath(); ctx.arc(-10, 0, 12.5, -0.5, 0.5); ctx.lineTo(-10, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1d2738';
  ctx.beginPath(); ctx.ellipse(-1, 0, 5, 8.5, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath(); ctx.ellipse(-13, -6, 5, 3.4, -0.6, 0, 6.29); ctx.fill();
  // Rear spoiler on struts.
  ctx.fillStyle = '#22242e';
  ctx.fillRect(-36, -16, 6, 5);
  ctx.fillRect(-36, 11, 6, 5);
  ctx.fillStyle = kart.trim;
  roundRect(ctx, -44, -27, 13, 54, 5); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(-44, -27, 13, 9);
  ctx.fillRect(-44, 18, 13, 9);
  // Exhausts.
  ctx.fillStyle = '#9aa3b5';
  ctx.beginPath(); ctx.arc(-38, -11, 4.5, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(-38, 11, 4.5, 0, 6.29); ctx.fill();
  ctx.restore();

  // Shield bubble.
  if (kart.shieldT > 0) {
    ctx.save();
    ctx.translate(kart.x, kart.y);
    const g = ctx.createRadialGradient(-14, -16, 6, 0, 0, 58);
    g.addColorStop(0, 'rgba(255,240,190,0.50)');
    g.addColorStop(0.75, 'rgba(255,176,46,0.18)');
    g.addColorStop(1, 'rgba(255,176,46,0.55)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, 56, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(255,220,140,0.95)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 56, time * 2 + kart.id, time * 2 + kart.id + 4.4); ctx.stroke();
    ctx.restore();
  }
  // Spin stars.
  if (kart.spinT > 0) {
    ctx.save();
    ctx.translate(kart.x, kart.y - 34);
    ctx.fillStyle = '#ffd23e';
    for (let i = 0; i < 3; i++) {
      const a = time * 9 + i * 2.09;
      const sx = Math.cos(a) * 22, sy = Math.sin(a) * 7;
      ctx.beginPath(); ctx.arc(sx, sy, 4.5, 0, 6.29); ctx.fill();
    }
    ctx.restore();
  }
  void speed;
}

/** Name tag above a kart; the player also gets a bouncing arrow. */
export function drawNameTag(ctx, kart, time) {
  ctx.save();
  ctx.translate(kart.x, kart.y - 58);
  ctx.font = '800 14px system-ui, sans-serif';
  const w = ctx.measureText(kart.name).width + 18;
  ctx.fillStyle = kart.isPlayer ? 'rgba(18,181,165,0.92)' : 'rgba(16,18,30,0.72)';
  roundRect(ctx, -w / 2, -13, w, 24, 12); ctx.fill();
  ctx.fillStyle = kart.body;
  ctx.beginPath(); ctx.arc(-w / 2 + 12, 0, 5, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(kart.name, 6, 1);
  if (kart.isPlayer) {
    const bounce = Math.sin(time * 5) * 4;
    ctx.fillStyle = '#ffb02e';
    ctx.beginPath();
    ctx.moveTo(-11, -34 + bounce); ctx.lineTo(11, -34 + bounce); ctx.lineTo(0, -18 + bounce);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- particles & weather
export function spawnParticles(race, x, y, kind, n = 10) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.28;
    const sp = kind === 'confetti' ? 120 + Math.random() * 260 : 40 + Math.random() * 130;
    race.particles.push({
      x, y, kind,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (kind === 'confetti' ? 190 : 30),
      life: 0, max: kind === 'smoke' ? 0.8 : kind === 'confetti' ? 2.4 : 0.55,
      size: kind === 'smoke' ? 9 + Math.random() * 13 : 3 + Math.random() * 5,
      color: ['#ff5e78', '#ffd23e', '#2ee6ff', '#57b83e', '#ffb02e'][Math.floor(Math.random() * 5)],
      rot: Math.random() * 6.28,
    });
  }
  if (race.particles.length > 900) race.particles.splice(0, race.particles.length - 900);
}

export function stepParticles(race, dt) {
  for (const p of race.particles) {
    p.life += dt;
    if (p.kind === 'confetti') { p.vy += 330 * dt; p.vx *= Math.pow(0.4, dt); p.rot += dt * 9; }
    else if (p.kind === 'smoke') { p.vx *= Math.pow(0.2, dt); p.vy = p.vy * Math.pow(0.2, dt) - 26 * dt; p.size += dt * 22; }
    else { p.vx *= Math.pow(0.1, dt); p.vy *= Math.pow(0.1, dt); }
    p.x += p.vx * dt; p.y += p.vy * dt;
  }
  race.particles = race.particles.filter((p) => p.life < p.max);
}

export function drawParticles(ctx, race) {
  for (const p of race.particles) {
    const t = 1 - p.life / p.max;
    if (p.kind === 'smoke') {
      ctx.fillStyle = `rgba(235,238,245,${0.34 * t})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 6.29); ctx.fill();
    } else if (p.kind === 'confetti') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = Math.min(1, t * 2);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx.restore();
    } else {
      ctx.fillStyle = p.kind === 'spark' ? `rgba(255,210,62,${t})` : `rgba(255,176,46,${t})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * t + 1, 0, 6.29); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

/** Screen-space weather: rain streaks, falling snow, or drifting sunset embers. */
export function drawWeather(ctx, weather, w, h, time) {
  const rand = seededRandom(99);
  if (weather === 'rain') {
    ctx.strokeStyle = 'rgba(170,225,255,0.42)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 150; i++) {
      const rx = rand() * (w + 200) - 100;
      const ry = (rand() * h + time * 780) % (h + 60) - 30;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 9, ry + 30);
    }
    ctx.stroke();
  } else if (weather === 'snow') {
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    for (let i = 0; i < 130; i++) {
      const rx = (rand() * w + Math.sin(time * 0.9 + i) * 26 + w) % w;
      const ry = (rand() * h + time * (46 + (i % 5) * 13)) % (h + 20) - 10;
      ctx.beginPath(); ctx.arc(rx, ry, 1.8 + (i % 4), 0, 6.29); ctx.fill();
    }
  } else {
    for (let i = 0; i < 70; i++) {
      const rx = (rand() * w + time * (18 + (i % 4) * 9)) % (w + 30) - 15;
      const ry = (rand() * h - time * (12 + (i % 3) * 8) % h + h) % h;
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 2.2 + i * 1.7));
      ctx.fillStyle = `rgba(255,${170 + (i % 3) * 26},90,${0.55 * tw})`;
      ctx.beginPath(); ctx.arc(rx, ry, 2 + (i % 3), 0, 6.29); ctx.fill();
    }
  }
}

/** Warm/cool atmosphere wash + vignette over the whole frame. */
export function drawAtmosphere(ctx, track, w, h) {
  const theme = track.def.theme;
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, theme.sky[3] + '2e');
  sky.addColorStop(0.5, 'rgba(0,0,0,0)');
  sky.addColorStop(1, theme.sky[0] + '38');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  const v = ctx.createRadialGradient(w / 2, h / 2, h * 0.42, w / 2, h / 2, h * 0.95);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(8,6,18,0.42)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, w, h);
}
