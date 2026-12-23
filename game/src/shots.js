// Screenshot scenes behind ?shot=grid|race|neon|finish.
// Each scene sets up a real race state (grid slots, laps, items, standings)
// and then steps the actual simulation with the AI autopilot, so every frame
// is the game's own rendering of a moment that can really happen in play.
import { SAMPLES, pointAt } from './tracks.js';
import { createRace, stepRace, updateStandings } from './race.js';
import { spawnParticles } from './render.js';

const STEP = 1 / 60;

function placeKart(race, kart, frac, lane, lap, speed) {
  const p = pointAt(race.track, frac, lane);
  kart.x = p.x; kart.y = p.y; kart.angle = p.angle;
  kart.vx = Math.cos(p.angle) * speed;
  kart.vy = Math.sin(p.angle) * speed;
  kart.index = p.index;
  kart.lap = lap;
  kart.started = true;
  kart.maxIndexThisLap = Math.max(p.index, Math.floor(SAMPLES * 0.6));
  kart.progress = (lap - 1) + frac;
  kart.speed = speed;
}

function runSteps(race, seconds) {
  const n = Math.round(seconds / STEP);
  for (let i = 0; i < n; i++) stepRace(race, 'ai', STEP);
}

/**
 * Stage a named scene. Returns { race, trackIndex, screen, focus } where
 * screen is 'race' or 'results' and focus is the camera target {x, y, zoom}.
 */
export function stageShot(name, builtTracks) {
  if (name === 'neon') {
    const race = createRace(builtTracks[1], 21);
    race.phase = 'racing'; race.time = 33.8; race.countdown = 0;
    // Mid-pack on lap 2, closing on an item row, shield up, rind in hand.
    const spots = [
      [0.403, -18, 2, 392], [0.426, 30, 2, 388], [0.430, -42, 2, 384],
      [0.383, 36, 2, 396], [0.376, -34, 2, 390], [0.450, 8, 2, 380],
      [0.360, 6, 2, 394], [0.464, -24, 2, 378],
    ];
    race.karts.forEach((kart, i) => placeKart(race, kart, ...spots[i]));
    race.karts[0].shieldT = 5.2;
    race.karts[0].item = 'rind';
    race.karts[0].bestLap = 17.4;
    race.banner = ''; race.bannerT = 0;
    runSteps(race, 0.55);
    race.karts[0].shieldT = Math.max(race.karts[0].shieldT, 4.6);
    updateStandings(race);
    const p = race.karts[0];
    return { race, trackIndex: 1, screen: 'race', focus: { x: p.x + 90, y: p.y, zoom: 1.02 } };
  }

  if (name === 'finish') {
    const race = createRace(builtTracks[2], 33);
    race.phase = 'racing'; race.time = 51.8; race.countdown = 0;
    // Player has just crossed first; rivals stream over the line behind.
    const spots = [
      [0.018, -10, 4, 402], [0.985, 34, 3, 398], [0.972, -38, 3, 392],
      [0.958, 14, 3, 388], [0.944, -16, 3, 384], [0.929, 40, 3, 380],
      [0.912, -42, 3, 376], [0.896, 4, 3, 372],
    ];
    race.karts.forEach((kart, i) => placeKart(race, kart, ...spots[i]));
    const player = race.karts[0];
    player.finished = true;
    player.finishTime = 51.8;
    player.bestLap = 16.8;
    player.item = 'turbo';
    race.playerFinishedAt = 51.8;
    race.banner = '';
    runSteps(race, 0.4);
    player.finished = true;
    player.finishTime = 51.8;
    updateStandings(race);
    player.place = 1;
    // Confetti over the finish arch.
    const arch = race.track.centre[0];
    for (let i = 0; i < 5; i++) {
      spawnParticles(race, arch.x + (i - 2) * 70, arch.y - 40, 'confetti', 26);
    }
    for (let i = 0; i < 26; i++) {
      for (const p of race.particles) { p.x += p.vx * STEP; p.y += p.vy * STEP; p.vy += 330 * STEP; p.rot += STEP * 9; p.life += STEP * 0.4; }
    }
    return { race, trackIndex: 2, screen: 'results', focus: { x: arch.x + arch.tx * 300, y: arch.y + arch.ty * 300, zoom: 0.9 } };
  }

  if (name === 'race') {
    const race = createRace(builtTracks[0], 14);
    race.phase = 'racing'; race.time = 25.4; race.countdown = 0;
    // Lap 2, player boosting through the pack toward the item row, rind ahead.
    const spots = [
      [0.205, -14, 2, 430], [0.228, 34, 2, 398], [0.234, -40, 2, 392],
      [0.172, 38, 2, 404], [0.164, -36, 2, 398], [0.252, 4, 2, 386],
      [0.150, 2, 2, 402], [0.266, -26, 2, 382],
    ];
    race.karts.forEach((kart, i) => placeKart(race, kart, ...spots[i]));
    race.karts[0].boostT = 1.3;
    race.karts[0].item = 'shield';
    race.karts[0].bestLap = 16.9;
    const rindSpot = pointAt(race.track, 0.243, -6);
    race.peels.push({ x: rindSpot.x, y: rindSpot.y, age: 3, owner: 7, angle: 0.7 });
    race.banner = 'LAP 2 / 3';
    race.bannerT = 2.0;
    runSteps(race, 0.5);
    race.karts[0].boostT = Math.max(race.karts[0].boostT, 1.25);
    race.banner = 'LAP 2 / 3';
    race.bannerT = 2.0;
    updateStandings(race);
    const p = race.karts[0];
    return { race, trackIndex: 0, screen: 'race', focus: { x: p.x + 110, y: p.y, zoom: 1.04 } };
  }

  // Default: the start grid under the arch, countdown at 2, item row ahead.
  const race = createRace(builtTracks[0], 7);
  race.phase = 'countdown';
  race.countdown = 2.35;
  updateStandings(race);
  const start = race.track.centre[0];
  return {
    race, trackIndex: 0, screen: 'race',
    focus: { x: start.x - start.tx * 90, y: start.y - start.ty * 90, zoom: 0.82 },
  };
}
