// Lantern Drift Kart GP — track definitions and centreline geometry.
// Three original circuits, each a closed Catmull-Rom loop sampled once at load.
// A gravel shortcut chords one corner of every circuit: shorter, but slower
// than asphalt, so taking it is a real racing decision.

export const SAMPLES = 720;
export const ROAD_HALF = 78;
export const KERB_HALF = 90;

export const TRACKS = [
  {
    id: 'plateau',
    name: 'Ember Plateau',
    sub: 'Sunset · mesa switchbacks',
    weather: 'embers',
    points: [
      [0, -640], [520, -580], [880, -320], [760, 60], [990, 430], [560, 660],
      [40, 560], [-430, 700], [-900, 440], [-740, 30], [-1000, -330], [-530, -620],
    ],
    shortcut: [0.30, 0.435],
    theme: {
      sky: ['#2b1a4a', '#7a2d5e', '#e86a4e', '#ffb36b'],
      ground: '#8a4b32', ground2: '#6e3a28', patch: '#9c5a38',
      road: '#4a3a44', roadEdge: '#f6e3c8', kerbA: '#e8452c', kerbB: '#fff3e0',
      line: '#ffd98a', accent: '#ffb36b', accent2: '#ff5e78',
      prop: 'mesa', banner: '#7a2d5e', bannerText: '#ffe9c9',
      hud: 'rgba(43,20,44,0.78)', minimap: '#ffd98a',
    },
  },
  {
    id: 'harbor',
    name: 'Neon Harbor',
    sub: 'Rain night · dockyard hairpins',
    weather: 'rain',
    points: [
      [-920, -520], [-320, -670], [340, -530], [910, -640], [1040, -120],
      [600, 70], [900, 440], [340, 640], [-170, 440], [-670, 670],
      [-1040, 300], [-700, -90],
    ],
    shortcut: [0.55, 0.685],
    theme: {
      sky: ['#050914', '#0b1e3f', '#123a6b', '#1d6f8e'],
      ground: '#16233c', ground2: '#101a2e', patch: '#1c2c4a',
      road: '#232c42', roadEdge: '#7ef0ff', kerbA: '#ff2e88', kerbB: '#e8fbff',
      line: '#7ef0ff', accent: '#2ee6ff', accent2: '#ff2e88',
      prop: 'dock', banner: '#0b1e3f', bannerText: '#aef4ff',
      hud: 'rgba(6,16,38,0.82)', minimap: '#2ee6ff',
    },
  },
  {
    id: 'alpine',
    name: 'Alpine Dawn',
    sub: 'Snow morning · pine chicanes',
    weather: 'snow',
    points: [
      [0, -720], [640, -500], [520, -90], [940, 230], [620, 640], [70, 490],
      [-400, 720], [-920, 390], [-620, -50], [-1000, -440], [-430, -640],
    ],
    shortcut: [0.16, 0.285],
    theme: {
      sky: ['#3a4a8a', '#8a7ec2', '#f2a7b8', '#ffe3c2'],
      ground: '#e8eef7', ground2: '#cfdcee', patch: '#f6f9fd',
      road: '#4c5468', roadEdge: '#ffffff', kerbA: '#2e7fd9', kerbB: '#ffffff',
      line: '#ffe9a8', accent: '#ff9e5e', accent2: '#2e7fd9',
      prop: 'pine', banner: '#33507e', bannerText: '#fff4e0',
      hud: 'rgba(30,44,78,0.80)', minimap: '#ffffff',
    },
  },
];

/** Deterministic RNG so every visit (and every screenshot) lays out the same world. */
export function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

/** Build the sampled centreline, tangents, normals, bounds and shortcut chord for a track. */
export function buildTrack(def) {
  const pts = def.points;
  const n = pts.length;
  const centre = [];
  for (let i = 0; i < SAMPLES; i++) {
    const f = (i / SAMPLES) * n;
    const k = Math.floor(f) % n;
    const t = f - Math.floor(f);
    const [x, y] = catmull(pts[(k - 1 + n) % n], pts[k], pts[(k + 1) % n], pts[(k + 2) % n], t);
    centre.push({ x: x * 1.28, y: y * 1.28 });
  }
  let length = 0;
  for (let i = 0; i < SAMPLES; i++) {
    const a = centre[i], b = centre[(i + 1) % SAMPLES];
    length += Math.hypot(b.x - a.x, b.y - a.y);
    const prev = centre[(i - 1 + SAMPLES) % SAMPLES];
    const dx = b.x - prev.x, dy = b.y - prev.y;
    const m = Math.hypot(dx, dy) || 1;
    a.tx = dx / m; a.ty = dy / m;
    a.nx = -a.ty; a.ny = a.tx;
    a.angle = Math.atan2(a.ty, a.tx);
  }
  let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
  for (const p of centre) {
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
  }
  const margin = 520;
  const bounds = { minX: minX - margin, minY: minY - margin, maxX: maxX + margin, maxY: maxY + margin };
  bounds.w = bounds.maxX - bounds.minX;
  bounds.h = bounds.maxY - bounds.minY;
  const sA = Math.floor(def.shortcut[0] * SAMPLES);
  const sB = Math.floor(def.shortcut[1] * SAMPLES);
  const shortcut = { a: sA, b: sB, ax: centre[sA].x, ay: centre[sA].y, bx: centre[sB].x, by: centre[sB].y, half: 52 };
  return { def, centre, length, bounds, shortcut };
}

/** Point on the centreline at a fractional lap position, offset sideways by `lane`. */
export function pointAt(track, frac, lane = 0) {
  const i = ((Math.floor(frac * SAMPLES) % SAMPLES) + SAMPLES) % SAMPLES;
  const p = track.centre[i];
  return { x: p.x + p.nx * lane, y: p.y + p.ny * lane, angle: p.angle, index: i };
}

/**
 * Nearest centreline sample to (x, y), searching a window around `hint` so a
 * kart on a parallel straight never snaps to the wrong leg of the circuit.
 */
export function nearestIndex(track, x, y, hint) {
  let best = hint, bestD = Infinity;
  for (let o = -70; o <= 70; o++) {
    const i = (((hint + o) % SAMPLES) + SAMPLES) % SAMPLES;
    const p = track.centre[i];
    const d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
    if (d < bestD) { bestD = d; best = i; }
  }
  return { index: best, dist: Math.sqrt(bestD) };
}

/** Distance to the shortcut chord and the lap fraction it corresponds to, or null. */
export function shortcutAt(track, x, y) {
  const s = track.shortcut;
  const dx = s.bx - s.ax, dy = s.by - s.ay;
  const len2 = dx * dx + dy * dy;
  let t = ((x - s.ax) * dx + (y - s.ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const px = s.ax + dx * t, py = s.ay + dy * t;
  const dist = Math.hypot(x - px, y - py);
  if (dist > s.half) return null;
  return { dist, index: s.a + (s.b - s.a) * t, t };
}
