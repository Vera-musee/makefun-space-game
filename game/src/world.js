// world.js — the Veridia Reach: its worlds, station, asteroid belt and fuel caches.
import { mulberry32, range } from './random.js';
import { WORLD, SEED } from './config.js';

// Eight worlds worth reaching. Each has a resource, a survey blurb, and
// five of them hide a Precursor relic.
export const PLANETS = [
  { name: 'Ember',    kind: 'Lava world',    x: 760,  y: 620,  r: 95,  base: '#c1440e', dark: '#5e1f08', lite: '#ff8c42', resource: 'Magma ore',    relic: null,            blurb: 'Rivers of molten basalt. Heat-shielded ore veins everywhere.' },
  { name: 'Thessaly', kind: 'Ocean world',   x: 1560, y: 420,  r: 110, base: '#1d6fb8', dark: '#0b3a66', lite: '#6fc3ff', resource: 'Brine crystals', relic: 'Tide Engine',   blurb: 'A world-spanning sea. Something hums beneath the ice shelf.' },
  { name: 'Varkesh',  kind: 'Desert world',  x: 2380, y: 780,  r: 120, base: '#c98f2e', dark: '#6e4a12', lite: '#ffd98a', resource: 'Dune glass',    relic: null,            blurb: 'Buried cities under the dunes. Glass fields glint at noon.' },
  { name: 'Mire',     kind: 'Jungle world',  x: 3150, y: 480,  r: 105, base: '#2e8b57', dark: '#123f27', lite: '#7fe0a0', resource: 'Spore samples', relic: 'Seed Vault',    blurb: 'A canopy that never ends. The spores glow when scanned.' },
  { name: 'Karnak',   kind: 'Crystal world', x: 3980, y: 900,  r: 100, base: '#7b5cff', dark: '#33206e', lite: '#c9b8ff', resource: 'Shard lattice', relic: 'Choir Stone',   blurb: 'Crystal spires sing in the wind. The lattice stores light.' },
  { name: 'Halcyon',  kind: 'Ice world',     x: 4450, y: 1900, r: 130, base: '#a8d8ea', dark: '#4a7d99', lite: '#ffffff', resource: 'Glacier ice',   relic: null,            blurb: 'Frozen methane seas. Geysers mark the old landing sites.' },
  { name: 'Ghor',     kind: 'Gas giant',     x: 3400, y: 2400, r: 170, base: '#b5651d', dark: '#5e2f0e', lite: '#ffb347', resource: 'Storm gas',     relic: 'Storm Core',    blurb: 'A storm bigger than moons. Harvesters skim its edge.' },
  { name: 'Nadir',    kind: 'Dead world',    x: 1200, y: 2650, r: 90,  base: '#6b7280', dark: '#2f333a', lite: '#c7ccd6', resource: 'Relic scrap',   relic: 'Star Chart',    blurb: 'A silent ruin. The chart points to worlds no one mapped.' },
];

export const STATION = {
  name: 'Kestrel Station', x: 420, y: 1800, r: 70,
  blurb: 'Home base. Refuel here — 10 credits a tank.',
};

export function buildWorld() {
  const rng = mulberry32(SEED);
  const stars = [];
  for (let i = 0; i < 420; i++) {
    stars.push({
      x: rng() * WORLD.w, y: rng() * WORLD.h,
      r: 0.6 + rng() * 1.7, tw: rng() * Math.PI * 2,
      layer: 1 + Math.floor(rng() * 3),
    });
  }
  // Asteroid belt: a diagonal band across the middle of the map.
  const asteroids = [];
  for (let i = 0; i < 30; i++) {
    const t = rng();
    asteroids.push({
      x: 700 + t * 3600 + range(rng, -260, 260),
      y: 1500 + t * 900 + range(rng, -320, 320),
      r: 9 + rng() * 17,
      vx: range(rng, -14, 14), vy: range(rng, -10, 10),
      rot: rng() * Math.PI * 2, vr: range(rng, -0.4, 0.4),
      seed: rng() * 100,
    });
  }
  // Fuel caches drifting in open space.
  const caches = [];
  const cacheSpots = [[900, 1500], [2100, 1600], [2900, 1500], [3900, 1600], [4600, 1200], [1800, 2900]];
  for (const [x, y] of cacheSpots) {
    caches.push({ x: x + range(rng, -60, 60), y: y + range(rng, -60, 60), taken: false });
  }
  return {
    planets: PLANETS.map((p) => ({ ...p, surveyed: false, surveyProgress: 0 })),
    station: { ...STATION },
    stars, asteroids, caches,
  };
}
