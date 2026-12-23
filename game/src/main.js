// Lantern Drift Kart GP — game shell: screens, input, camera, fixed-step loop.
// Keyboard (WASD/arrows, Shift drift, Space item) and mouse (menus, buttons).
import { TRACKS, buildTrack } from './tracks.js';
import { createRace, stepRace, respawnKart, updateStandings } from './race.js';
import {
  prerenderTrack, drawItemBox, drawBoostPad, drawPeel, drawKart, drawNameTag,
  spawnParticles, stepParticles, drawParticles, drawWeather, drawAtmosphere,
} from './render.js';
import { drawHud, drawMenu, drawResults } from './hud.js';
import { KartAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const audio = new KartAudio();

const builtTracks = TRACKS.map(buildTrack);
const trackCanvases = builtTracks.map(prerenderTrack);

let view = { w: 1280, h: 720 };
let screen = 'menu'; // menu | race | results
let selectedTrack = 0;
let race = null;
let paused = false;
let menuRects = null;
let resultRects = null;
let camera = { x: 0, y: 0, zoom: 1 };
let shotFocus = null;
let lastCountdownBeep = 99;
let finishCelebrated = false;
const keys = new Set();

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  view = { w: window.innerWidth, h: window.innerHeight };
  canvas.width = Math.round(view.w * dpr);
  canvas.height = Math.round(view.h * dpr);
  canvas.style.width = `${view.w}px`;
  canvas.style.height = `${view.h}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function startRace(trackIndex) {
  selectedTrack = trackIndex;
  race = createRace(builtTracks[trackIndex], 1000 + trackIndex * 37);
  screen = 'race';
  paused = false;
  finishCelebrated = false;
  lastCountdownBeep = 99;
  const p = race.karts[0];
  camera = { x: p.x, y: p.y, zoom: 1 };
  announce(`Race started on ${TRACKS[trackIndex].name}. Three laps against seven rivals.`);
}

function playerControl() {
  const left = keys.has('arrowleft') || keys.has('a');
  const right = keys.has('arrowright') || keys.has('d');
  const up = keys.has('arrowup') || keys.has('w');
  const down = keys.has('arrowdown') || keys.has('s');
  return {
    steer: (right ? 1 : 0) - (left ? 1 : 0),
    throttle: up ? 1 : 0,
    brake: down,
    drift: keys.has('shift'),
    useItem: keys.has(' '),
    pace: 1,
  };
}

function handleEvents() {
  for (const ev of race.events) {
    const kart = race.karts[ev.kart];
    if (ev.type === 'pickup') {
      spawnParticles(race, kart.x, kart.y - 18, 'spark', 14);
      if (kart.isPlayer) { audio.pickup(); announce(`Picked up ${ev.item}. Press Space to use it.`); }
    } else if (ev.type === 'boost' || ev.type === 'pad' || ev.type === 'driftboost') {
      spawnParticles(race, kart.x, kart.y, 'flame', 12);
      if (kart.isPlayer) audio.boost();
    } else if (ev.type === 'shield' || ev.type === 'shieldblock') {
      spawnParticles(race, kart.x, kart.y, 'spark', 16);
      if (kart.isPlayer) audio.shield();
    } else if (ev.type === 'drop') {
      if (kart.isPlayer) audio.drop();
    } else if (ev.type === 'spin') {
      spawnParticles(race, kart.x, kart.y, 'smoke', 16);
      if (kart.isPlayer) { audio.spin(); announce('You spun out on a melon rind!'); }
    } else if (ev.type === 'bump') {
      if (kart.isPlayer) audio.bump();
    } else if (ev.type === 'lap') {
      audio.lap(race.karts[0].lap >= 3);
      announce(`Lap ${race.karts[0].lap} of 3, position ${race.karts[0].place} of 8.`);
    } else if (ev.type === 'go') {
      audio.beep(true);
    } else if (ev.type === 'finish' && kart.isPlayer) {
      audio.fanfare();
      announce(`Finished in position ${kart.place} of 8.`);
    }
  }
}

function emitKartParticles(dt) {
  for (const kart of race.karts) {
    const speed = Math.hypot(kart.vx, kart.vy);
    if (kart.drifting && speed > 200 && Math.random() < dt * 46) {
      spawnParticles(race, kart.x - Math.cos(kart.angle) * 26, kart.y - Math.sin(kart.angle) * 26, 'smoke', 2);
      if (kart.driftT > 0.65) spawnParticles(race, kart.x, kart.y + 16, 'spark', 2);
    }
    if (kart.offroad && speed > 150 && Math.random() < dt * 30) {
      spawnParticles(race, kart.x, kart.y + 14, 'smoke', 2);
    }
    if (kart.boostT > 0 && Math.random() < dt * 60) {
      spawnParticles(race, kart.x - Math.cos(kart.angle) * 44, kart.y - Math.sin(kart.angle) * 44, 'flame', 2);
    }
  }
}

function update(dt) {
  if (screen === 'menu') return;
  if (!race || paused) return;
  if (race.phase === 'countdown') {
    const n = Math.ceil(race.countdown - 0.6);
    if (n >= 1 && n !== lastCountdownBeep) { lastCountdownBeep = n; audio.beep(false); }
  }
  // Fixed substeps keep physics stable at any refresh rate.
  const steps = Math.max(1, Math.round(dt / (1 / 120)));
  const sub = dt / steps;
  for (let i = 0; i < steps; i++) {
    stepRace(race, playerControl(), sub);
    handleEvents();
  }
  emitKartParticles(dt);
  stepParticles(race, dt);
  const player = race.karts[0];
  audio.engine(Math.min(1, Math.abs(player.speed || 0) / 560), player.boostT > 0);
  if (player.finished && !finishCelebrated) {
    finishCelebrated = true;
    const arch = race.track.centre[0];
    for (let i = 0; i < 6; i++) spawnParticles(race, arch.x + (i - 2.5) * 80, arch.y - 30, 'confetti', 24);
    setTimeout(() => { if (screen === 'race') screen = 'results'; }, 1600);
  }
}

function drawWorld(time) {
  const track = race.track;
  const trackCanvas = trackCanvases[TRACKS.findIndex((t) => t.id === track.def.id)];
  const player = race.karts[0];
  let targetX, targetY, zoom;
  if (shotFocus) {
    targetX = shotFocus.x; targetY = shotFocus.y; zoom = shotFocus.zoom;
    camera.x = targetX; camera.y = targetY; camera.zoom = zoom;
  } else if (screen === 'menu') {
    const c = track.centre[Math.floor((time * 14) % 720)];
    targetX = c.x; targetY = c.y; zoom = 0.72;
    camera.x += (targetX - camera.x) * 0.02;
    camera.y += (targetY - camera.y) * 0.02;
    camera.zoom += (zoom - camera.zoom) * 0.03;
  } else {
    const lookX = player.x + player.vx * 0.34;
    const lookY = player.y + player.vy * 0.34;
    const speed = Math.hypot(player.vx, player.vy);
    zoom = speed > 480 ? 0.92 : 1.04;
    camera.x += (lookX - camera.x) * 0.085;
    camera.y += (lookY - camera.y) * 0.085;
    camera.zoom += (zoom - camera.zoom) * 0.04;
  }

  // Sky-coloured backdrop beyond the painted circuit.
  const sky = ctx.createLinearGradient(0, 0, 0, view.h);
  sky.addColorStop(0, track.def.theme.sky[1]);
  sky.addColorStop(1, track.def.theme.sky[0]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, view.w, view.h);

  ctx.save();
  ctx.translate(view.w / 2, view.h / 2);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);
  ctx.drawImage(trackCanvas, track.bounds.minX, track.bounds.minY);
  for (const pad of race.pads) drawBoostPad(ctx, pad, time);
  for (const peel of race.peels) drawPeel(ctx, peel, time);
  for (const box of race.boxes) if (box.active) drawItemBox(ctx, box, time);
  drawParticles(ctx, race);
  const sorted = [...race.karts].sort((a, b) => a.y - b.y);
  for (const kart of sorted) drawKart(ctx, kart, time);
  for (const kart of sorted) drawNameTag(ctx, kart, time);
  ctx.restore();

  drawWeather(ctx, track.def.weather, view.w, view.h, time);
  drawAtmosphere(ctx, track, view.w, view.h);
}

function draw(time) {
  if (screen === 'menu') {
    if (!race || race.track.def.id !== TRACKS[selectedTrack].id) {
      race = createRace(builtTracks[selectedTrack], 5);
      race.phase = 'racing';
      updateStandings(race);
      const c = race.track.centre[0];
      camera = { x: c.x, y: c.y, zoom: 0.72 };
    }
    drawWorld(time);
    menuRects = drawMenu(ctx, TRACKS, builtTracks, selectedTrack, view, time);
    return;
  }
  drawWorld(time);
  drawHud(ctx, race, view, time);
  if (paused) {
    ctx.fillStyle = 'rgba(10,8,24,0.55)';
    ctx.fillRect(0, 0, view.w, view.h);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 64px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', view.w / 2, view.h / 2 - 10);
    ctx.font = '700 24px system-ui, sans-serif';
    ctx.fillText('P resume · R respawn · ESC track select', view.w / 2, view.h / 2 + 42);
  }
  if (screen === 'results') {
    resultRects = drawResults(ctx, race, view, time);
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  update(dt);
  draw(now / 1000);
  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------- input
window.addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) e.preventDefault();
  audio.ensure();
  if (key === 'm') { announce(audio.toggleMute() ? 'Sound muted.' : 'Sound on.'); return; }
  if (screen === 'menu') {
    if (key === '1' || key === '2' || key === '3') selectedTrack = Number(key) - 1;
    else if (key === 'arrowleft' || key === 'a') selectedTrack = (selectedTrack + 2) % 3;
    else if (key === 'arrowright' || key === 'd') selectedTrack = (selectedTrack + 1) % 3;
    else if (key === 'enter' || key === ' ') startRace(selectedTrack);
    return;
  }
  keys.add(key === 'shift' ? 'shift' : key);
  if (key === 'p') paused = !paused;
  if (key === 'r' && race) respawnKart(race, race.karts[0]);
  if (key === 'escape') { screen = 'menu'; audio.engineOff(); }
  if (screen === 'results' && key === 'enter') startRace(selectedTrack);
});
window.addEventListener('keyup', (e) => {
  keys.delete(e.key.toLowerCase());
});
canvas.addEventListener('pointerdown', (e) => {
  audio.ensure();
  const x = e.clientX, y = e.clientY;
  const hit = (r) => r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  if (screen === 'menu' && menuRects) {
    menuRects.cards.forEach((rect, i) => {
      if (hit(rect)) {
        if (selectedTrack === i) startRace(i);
        else selectedTrack = i;
      }
    });
    if (hit(menuRects.start)) startRace(selectedTrack);
  } else if (screen === 'results' && resultRects) {
    if (hit(resultRects.again)) startRace(selectedTrack);
    else if (hit(resultRects.change)) { screen = 'menu'; audio.engineOff(); }
  }
});

// Screenshot scenes: ?shot=grid|race|neon|finish renders one staged frame.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  const staged = stageShot(shot, builtTracks);
  race = staged.race;
  selectedTrack = staged.trackIndex;
  screen = staged.screen;
  shotFocus = staged.focus;
  camera = { x: shotFocus.x, y: shotFocus.y, zoom: shotFocus.zoom };
  draw(12.5);
  document.title = `Lantern Drift — ${shot}`;
} else {
  requestAnimationFrame(frame);
}
