// Emberfall Vale: the world itself. A hand-shaped valley 3400x2400 with a river,
// a golden route of roads, five landmarks, villages, woods and fields. Everything
// is generated from a fixed seed so the map the player reads matches the ground.
export const WORLD = { w: 3400, h: 2400 };

function mulberry(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const rng = mulberry(20261225);

// The river: a sine ribbon running north to south, crossed by one stone bridge.
export const riverX = (y) => 2050 + Math.sin(y / 420) * 260 + Math.sin(y / 137) * 60;
export const BRIDGE = { x: riverX(1180), y: 1180 };

// Landmarks the route visits, west to east. Each holds a lantern to relight.
export const LANDMARKS = [
  { id: 'emberwick', name: 'Emberwick Village', x: 430, y: 1280, kind: 'village', lantern: true },
  { id: 'windmill', name: 'Old Barley Windmill', x: 1080, y: 760, kind: 'windmill', lantern: true },
  { id: 'bridge', name: 'Stonebridge', x: BRIDGE.x, y: 1180, kind: 'bridge', lantern: true },
  { id: 'spire', name: 'Crystal Spire', x: 2620, y: 620, kind: 'spire', lantern: true },
  { id: 'harbor', name: 'Lantern Harbor', x: 2920, y: 1560, kind: 'harbor', lantern: true },
  { id: 'sunspire', name: 'Sunspire Lighthouse', x: 3160, y: 420, kind: 'lighthouse', lantern: true },
];

// The golden route: a polyline of roads through every landmark.
export const ROUTE = [
  [430, 1280], [720, 1120], [1080, 760], [1420, 900], [1760, 1080],
  [BRIDGE.x, 1180], [2380, 980], [2620, 620], [2920, 1560], [3060, 980], [3160, 420],
];

export function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}
export const onRoad = (x, y) => ROUTE.some((p, i) => i && distToSegment(x, y, ROUTE[i - 1][0], ROUTE[i - 1][1], p[0], p[1]) < 46);
export const inRiver = (x, y) => Math.abs(x - riverX(y)) < 74 && Math.abs(y - BRIDGE.y) > 58;

// Scenery, scattered once: pines in the north woods, oaks in the meadows,
// wheat near the windmill, rocks on the eastern hills, flowers everywhere.
function scatter(count, place) {
  const out = [];
  let guard = count * 30;
  while (out.length < count && guard-- > 0) {
    const p = place();
    if (p && !onRoad(p.x, p.y) && !inRiver(p.x, p.y) &&
        LANDMARKS.every((l) => Math.hypot(l.x - p.x, l.y - p.y) > 150)) out.push(p);
  }
  return out;
}
const anywhere = () => ({ x: 60 + rng() * (WORLD.w - 120), y: 60 + rng() * (WORLD.h - 120) });

export const PINES = scatter(240, () => { const p = anywhere(); return p.y < 900 || p.x > 2500 ? { ...p, s: .8 + rng() * .7 } : null; });
export const OAKS = scatter(150, () => { const p = anywhere(); return p.y > 700 ? { ...p, s: .8 + rng() * .8 } : null; });
export const ROCKS = scatter(90, () => { const p = anywhere(); return p.x > 2200 || p.y < 500 ? { ...p, s: .6 + rng() } : null; });
export const FLOWERS = scatter(420, () => ({ ...anywhere(), c: ['#ffd166', '#ef476f', '#c77dff', '#ffffff'][Math.floor(rng() * 4)] }));
export const WHEAT = scatter(260, () => ({ x: 820 + rng() * 620, y: 560 + rng() * 480 }));

// Houses of Emberwick and Lantern Harbor: [x, y, w, h, roof colour]
export const HOUSES = [
  [330, 1180, 92, 74, '#b5542f'], [470, 1160, 84, 68, '#8c5a2b'], [560, 1260, 96, 76, '#a03d2d'],
  [350, 1380, 88, 70, '#7d4a24'], [520, 1400, 80, 64, '#b5542f'], [440, 1330, 70, 58, '#96502e'],
  [2820, 1460, 90, 72, '#3d6e8c'], [2960, 1440, 84, 66, '#b5542f'], [3010, 1560, 92, 74, '#8c5a2b'],
  [2840, 1640, 80, 62, '#a03d2d'],
];

// Star shards: the collectible that powers each lantern. Twelve, off the road.
export const SHARDS = scatter(12, () => anywhere()).map((p, i) => ({ ...p, id: i, taken: false }));

export function groundColour(x, y) {
  const n = Math.sin(x / 211) * Math.cos(y / 173) + Math.sin((x + y) / 97) * .5;
  if (x > 2450 && y < 950) return n > .2 ? '#7a9867' : '#74925f';          // eastern hills
  if (y < 640) return n > 0 ? '#5c8759' : '#578152';                        // north woods floor
  if (x > 760 && x < 1520 && y > 500 && y < 1120) return n > 0 ? '#c7a64d' : '#c2a149'; // wheat country
  return n > .35 ? '#76a659' : n > -.4 ? '#71a055' : '#6b9850';             // meadows
}
