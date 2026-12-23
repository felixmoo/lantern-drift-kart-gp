// Race simulation: kart physics, drift, items, AI rivals, laps and standings.
// Pure state + step functions (no drawing), so a headless test can run a full
// three-lap race and the screenshot scenes can stage real simulated frames.
import { SAMPLES, ROAD_HALF, KERB_HALF, buildTrack, pointAt, nearestIndex, shortcutAt, seededRandom } from './tracks.js';

export const LAPS = 3;
export const ITEM_BOX_ROWS = [0.035, 0.24, 0.46, 0.68, 0.88];
export const BOOST_PADS = [0.15, 0.38, 0.59, 0.79, 0.955];
export const ITEMS = ['turbo', 'rind', 'shield'];
export const ITEM_NAMES = { turbo: 'TURBO PEPPER', rind: 'MELON RIND', shield: 'LANTERN SHIELD' };

export const RACERS = [
  { name: 'YOU', body: '#12b5a5', trim: '#ffb02e', helmet: '#fff3d6', skill: 1.0 },
  { name: 'MILO', body: '#e8452c', trim: '#ffffff', helmet: '#ffd23e', skill: 0.962 },
  { name: 'SANA', body: '#ff5e9c', trim: '#7a1f4d', helmet: '#ffffff', skill: 0.978 },
  { name: 'REX', body: '#2e7fd9', trim: '#ffd23e', helmet: '#123a6b', skill: 0.955 },
  { name: 'IVY', body: '#57b83e', trim: '#fff3d6', helmet: '#1e5c2e', skill: 0.972 },
  { name: 'JUNO', body: '#8a5cf6', trim: '#2ee6ff', helmet: '#ffe9ff', skill: 0.958 },
  { name: 'PICO', body: '#ffb02e', trim: '#8a3a12', helmet: '#e8452c', skill: 0.945 },
  { name: 'VERA', body: '#f2f2f2', trim: '#e8452c', helmet: '#22242e', skill: 0.982 },
];

const TOP_SPEED = 430;          // px/s on asphalt
const BOOST_SPEED = 610;
const ACCEL = 340;
const TURN_RATE = 2.55;         // rad/s at full lock

export function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function makeKart(def, i, track) {
  // Grid: four rows of two, tucked behind the start line. Player starts 4th.
  const order = [1, 7, 2, 0, 4, 3, 5, 6];
  const slot = order.indexOf(i);
  const row = Math.floor(slot / 2), col = slot % 2;
  const back = 84 + row * 104;
  const lane = col === 0 ? -36 : 36;
  const start = pointAt(track, 0, lane);
  const p = track.centre[0];
  return {
    id: i, name: def.name, body: def.body, trim: def.trim, helmet: def.helmet,
    skill: def.skill, isPlayer: i === 0,
    x: start.x - p.tx * back, y: start.y - p.ty * back,
    angle: p.angle, vx: 0, vy: 0, steerVis: 0,
    index: SAMPLES - Math.round(back / (track.length / SAMPLES)),
    lap: 1, started: false, maxIndexThisLap: 0, progress: -(back + slot * 6) / track.length,
    item: null, boostT: 0, shieldT: 0, spinT: 0, spinDir: 1,
    driftT: 0, drifting: false, surface: 'road', offroad: false,
    finished: false, finishTime: null, lapStart: 0, bestLap: null, lastLap: null,
    laneBias: (i % 3 - 1) * 26, aiItemT: 2 + i, wobble: i * 1.7,
    place: slot + 1,
  };
}

/** Fresh race state for a built track. `seed` only flavours AI item timing. */
export function createRace(track, seed = 7) {
  const rand = seededRandom(seed * 7919 + 13);
  const boxes = [];
  for (const frac of ITEM_BOX_ROWS) {
    for (const lane of [-40, 0, 40]) {
      const p = pointAt(track, frac, lane);
      boxes.push({ x: p.x, y: p.y, frac, lane, active: true, respawnT: 0, spin: rand() * 6.28 });
    }
  }
  const pads = BOOST_PADS.map((frac, i) => {
    const lane = [-34, 30, -28, 34, 0][i];
    const p = pointAt(track, frac, lane);
    return { x: p.x, y: p.y, angle: p.angle, frac, lane };
  });
  return {
    track, rand, time: 0, countdown: 3.6, phase: 'countdown',
    karts: RACERS.map((def, i) => makeKart(def, i, track)),
    boxes, pads, peels: [], particles: [], events: [],
    banner: '', bannerT: 0, playerFinishedAt: null,
  };
}

function surfaceAt(race, kart) {
  const near = nearestIndex(race.track, kart.x, kart.y, kart.index);
  const cut = shortcutAt(race.track, kart.x, kart.y);
  // On the chord, progress follows the chord; that is what makes it a shortcut.
  if (cut && cut.dist < near.dist) {
    return { kind: 'gravel', index: Math.round(cut.index), dist: cut.dist };
  }
  if (near.dist <= ROAD_HALF) return { kind: 'road', index: near.index, dist: near.dist };
  if (near.dist <= KERB_HALF) return { kind: 'kerb', index: near.index, dist: near.dist };
  return { kind: 'offroad', index: near.index, dist: near.dist };
}

function grantItem(race, kart) {
  // Comeback weighting: the further back you are, the likelier a turbo.
  const r = race.rand();
  const back = (kart.place - 1) / 7;
  if (r < 0.30 + back * 0.38) return 'turbo';
  if (r < 0.68) return 'rind';
  return 'shield';
}

export function useItem(race, kart) {
  if (!kart.item || kart.spinT > 0) return;
  const item = kart.item;
  kart.item = null;
  if (item === 'turbo') {
    kart.boostT = Math.max(kart.boostT, 1.7);
    race.events.push({ type: 'boost', kart: kart.id });
  } else if (item === 'shield') {
    kart.shieldT = 7;
    race.events.push({ type: 'shield', kart: kart.id });
  } else if (item === 'rind') {
    const bx = kart.x - Math.cos(kart.angle) * 42;
    const by = kart.y - Math.sin(kart.angle) * 42;
    race.peels.push({ x: bx, y: by, age: 0, owner: kart.id, angle: race.rand() * 6.28 });
    race.events.push({ type: 'drop', kart: kart.id });
  }
}

/** Steering/throttle decision for an AI rival (also drives the player in shot scenes). */
export function aiControl(race, kart, dt) {
  const speed = Math.hypot(kart.vx, kart.vy);
  const look = 90 + speed * 0.55;
  const ahead = Math.round(look / (race.track.length / SAMPLES));
  const targetIndex = (kart.index + ahead) % SAMPLES;
  const c = race.track.centre[targetIndex];
  const lane = kart.laneBias + Math.sin(race.time * 0.35 + kart.wobble) * 14;
  const tx = c.x + c.nx * lane, ty = c.y + c.ny * lane;
  const want = Math.atan2(ty - kart.y, tx - kart.x);
  const diff = wrapAngle(want - kart.angle);
  const steer = Math.max(-1, Math.min(1, diff * 2.4));
  const sharp = Math.abs(diff) > 0.62;
  // Rubber-banding, kept gentle: leaders ease a touch, trailers find a little pace.
  const player = race.karts[0];
  const gap = kart.isPlayer ? 0 : Math.max(-0.05, Math.min(0.055, (player.progress - kart.progress) * 0.10));
  return {
    steer,
    throttle: sharp && speed > 300 ? 0.25 : 1,
    brake: sharp && speed > 360,
    drift: Math.abs(diff) > 0.5 && speed > 260,
    pace: kart.skill + gap,
  };
}

function stepKart(race, kart, control, dt) {
  const surf = surfaceAt(race, kart);
  const prevIndex = kart.index;
  kart.index = surf.index;
  kart.surface = surf.kind;
  kart.offroad = surf.kind === 'offroad';

  // Lap counting: crossing the line only counts after visiting the far half.
  if (prevIndex > SAMPLES * 0.82 && kart.index < SAMPLES * 0.18 && !kart.started) {
    // First crossing of the line from the grid starts lap 1; it is not a lap done.
    kart.started = true;
    kart.lapStart = race.time;
    kart.maxIndexThisLap = kart.index;
  } else if (prevIndex > SAMPLES * 0.82 && kart.index < SAMPLES * 0.18 && kart.maxIndexThisLap > SAMPLES * 0.5) {
    const lapTime = race.time - kart.lapStart;
    kart.lastLap = lapTime;
    if (kart.bestLap === null || lapTime < kart.bestLap) kart.bestLap = lapTime;
    kart.lapStart = race.time;
    kart.lap += 1;
    kart.maxIndexThisLap = kart.index;
    if (kart.lap > LAPS && !kart.finished) {
      kart.finished = true;
      kart.finishTime = race.time;
      race.events.push({ type: 'finish', kart: kart.id });
      if (kart.isPlayer) race.playerFinishedAt = race.time;
    } else if (kart.isPlayer && race.phase === 'racing') {
      race.banner = kart.lap === LAPS ? 'FINAL LAP!' : `LAP ${kart.lap} / ${LAPS}`;
      race.bannerT = 2.2;
      race.events.push({ type: 'lap', kart: kart.id });
    }
  } else if (prevIndex < SAMPLES * 0.18 && kart.index > SAMPLES * 0.82 && kart.lap > 1) {
    kart.lap -= 1; // drove back over the line
  }
  if (kart.index > kart.maxIndexThisLap && !(prevIndex > SAMPLES * 0.82 && kart.index < SAMPLES * 0.18)) {
    kart.maxIndexThisLap = kart.index;
  }
  kart.progress = (kart.lap - 1) + kart.index / SAMPLES;

  const fx = Math.cos(kart.angle), fy = Math.sin(kart.angle);
  let fSpeed = kart.vx * fx + kart.vy * fy;
  const latX = kart.vx - fx * fSpeed, latY = kart.vy - fy * fSpeed;

  if (kart.spinT > 0) {
    kart.spinT -= dt;
    kart.angle += kart.spinDir * 9.5 * dt * Math.max(0.25, kart.spinT);
    kart.vx *= Math.pow(0.12, dt); kart.vy *= Math.pow(0.12, dt);
    kart.steerVis = 0;
    kart.x += kart.vx * dt; kart.y += kart.vy * dt;
    return;
  }

  const pace = control.pace ?? 1;
  let top = TOP_SPEED * pace;
  if (surf.kind === 'offroad') top *= 0.42;
  else if (surf.kind === 'gravel') top *= 0.72;
  else if (surf.kind === 'kerb') top *= 0.88;
  if (kart.boostT > 0) { kart.boostT -= dt; top = Math.max(top, BOOST_SPEED * pace); }
  if (kart.shieldT > 0) kart.shieldT -= dt;

  // Drift: hold it through a corner, release for a mini-boost.
  const wantDrift = control.drift && Math.abs(control.steer) > 0.25 && fSpeed > 210;
  if (wantDrift) { kart.drifting = true; kart.driftT += dt; }
  else {
    if (kart.drifting && kart.driftT > 0.65) {
      kart.boostT = Math.max(kart.boostT, 0.55 + Math.min(0.5, kart.driftT * 0.25));
      race.events.push({ type: 'driftboost', kart: kart.id });
    }
    kart.drifting = false; kart.driftT = 0;
  }

  const speedFactor = Math.max(0, Math.min(1, Math.abs(fSpeed) / 150));
  const turn = TURN_RATE * (kart.drifting ? 1.45 : 1) * speedFactor;
  kart.angle += control.steer * turn * dt * (fSpeed < 0 ? -1 : 1);
  kart.steerVis += (control.steer - kart.steerVis) * Math.min(1, dt * 12);

  const nfx = Math.cos(kart.angle), nfy = Math.sin(kart.angle);
  if (control.throttle > 0) fSpeed += ACCEL * control.throttle * dt * (fSpeed < top ? 1 : 0.15);
  if (control.brake) fSpeed -= (fSpeed > 12 ? 520 : 190) * dt;
  // Drag toward the surface top speed; grip kills sideways slide (less while drifting).
  const drag = surf.kind === 'offroad' ? 1.5 : 0.55;
  fSpeed -= fSpeed * drag * dt * (Math.abs(fSpeed) > top ? 2.4 : 0.35);
  fSpeed = Math.max(-130, Math.min(BOOST_SPEED + 60, fSpeed));
  const grip = kart.drifting ? 2.2 : 7.5;
  const keep = Math.pow(0.5, dt * grip);
  kart.vx = nfx * fSpeed + latX * keep;
  kart.vy = nfy * fSpeed + latY * keep;
  kart.x += kart.vx * dt;
  kart.y += kart.vy * dt;
  kart.speed = fSpeed;
}

function collideKarts(race) {
  const ks = race.karts;
  for (let i = 0; i < ks.length; i++) {
    for (let j = i + 1; j < ks.length; j++) {
      const a = ks[i], b = ks[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d2 = dx * dx + dy * dy;
      if (d2 > 46 * 46 || d2 === 0) continue;
      const d = Math.sqrt(d2), push = (46 - d) / 2;
      const ux = dx / d, uy = dy / d;
      a.x -= ux * push; a.y -= uy * push;
      b.x += ux * push; b.y += uy * push;
      const rel = (b.vx - a.vx) * ux + (b.vy - a.vy) * uy;
      if (rel < 0) {
        a.vx += ux * rel * 0.45; a.vy += uy * rel * 0.45;
        b.vx -= ux * rel * 0.45; b.vy -= uy * rel * 0.45;
        if (rel < -120) race.events.push({ type: 'bump', kart: a.id });
      }
    }
  }
}

function stepPickups(race, dt) {
  for (const box of race.boxes) {
    if (!box.active) {
      box.respawnT -= dt;
      if (box.respawnT <= 0) box.active = true;
      continue;
    }
    for (const kart of race.karts) {
      if (kart.item || kart.finished) continue;
      if (Math.hypot(kart.x - box.x, kart.y - box.y) < 40) {
        box.active = false; box.respawnT = 6;
        kart.item = grantItem(race, kart);
        race.events.push({ type: 'pickup', kart: kart.id, item: kart.item });
        break;
      }
    }
  }
  for (const pad of race.pads) {
    for (const kart of race.karts) {
      if (kart.boostT > 0.4 || kart.spinT > 0) continue;
      if (Math.hypot(kart.x - pad.x, kart.y - pad.y) < 52) {
        kart.boostT = Math.max(kart.boostT, 1.05);
        race.events.push({ type: 'pad', kart: kart.id });
      }
    }
  }
  race.peels = race.peels.filter((peel) => {
    peel.age += dt;
    if (peel.age > 26) return false;
    for (const kart of race.karts) {
      if (peel.age < 0.7 && kart.id === peel.owner) continue;
      if (Math.hypot(kart.x - peel.x, kart.y - peel.y) < 34 && kart.spinT <= 0) {
        if (kart.shieldT > 0) {
          kart.shieldT = 0;
          race.events.push({ type: 'shieldblock', kart: kart.id });
        } else {
          kart.spinT = 1.15;
          kart.spinDir = kart.id % 2 === 0 ? 1 : -1;
          kart.boostT = 0;
          race.events.push({ type: 'spin', kart: kart.id });
        }
        return false;
      }
    }
    return true;
  });
}

export function updateStandings(race) {
  const sorted = [...race.karts].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });
  sorted.forEach((kart, i) => { kart.place = i + 1; });
  return sorted;
}

/**
 * Advance the race. `playerControl` is {steer, throttle, brake, drift, useItem}
 * or the string 'ai' to autopilot the player (shot scenes and headless tests).
 */
export function stepRace(race, playerControl, dt) {
  race.events.length = 0;
  if (race.bannerT > 0) race.bannerT -= dt;
  if (race.phase === 'countdown') {
    race.countdown -= dt;
    if (race.countdown <= 0) {
      race.phase = 'racing';
      race.banner = 'GO!';
      race.bannerT = 1.1;
      for (const kart of race.karts) kart.lapStart = 0;
      race.events.push({ type: 'go', kart: 0 });
    }
    return race;
  }
  race.time += dt;
  for (const kart of race.karts) {
    let control;
    if (kart.isPlayer && playerControl !== 'ai') {
      control = playerControl;
      if (control.useItem) useItem(race, kart);
    } else {
      control = aiControl(race, kart, dt);
      if (kart.item && race.phase === 'racing') {
        kart.aiItemT -= dt;
        if (kart.aiItemT <= 0) { useItem(race, kart); kart.aiItemT = 2.5 + race.rand() * 4; }
      }
    }
    stepKart(race, kart, control, dt);
  }
  collideKarts(race);
  stepPickups(race, dt);
  updateStandings(race);
  return race;
}

/** Put a kart back on the centreline facing along the track (R key / recovery). */
export function respawnKart(race, kart) {
  const c = race.track.centre[kart.index];
  kart.x = c.x; kart.y = c.y; kart.angle = c.angle;
  kart.vx = 0; kart.vy = 0; kart.spinT = 0;
}

export { buildTrack };
