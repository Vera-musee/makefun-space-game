// main.js — Starlight Prospector: loop, physics, survey, states, screenshots staging.
import { WORLD, SHIP, SURVEY_TIME, DOCK_SPEED, REFUEL_COST, RELIC_BONUS } from './config.js';
import { buildWorld } from './world.js';
import { Input } from './input.js';
import { Sfx } from './audio.js';
import { Renderer } from './render.js';

const canvas = document.getElementById('game');
const input = new Input(canvas);
const sfx = new Sfx();
const renderer = new Renderer(canvas);
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');

const state = {
  screen: 'title', // title | playing | paused | over | win
  time: 0,
  clock: '00:00',
  elapsed: 0,
  world: buildWorld(),
  ship: { x: 420, y: 1560, vx: 0, vy: 0, angle: -Math.PI / 2, fuel: 100, hull: 100, thrusting: false },
  camera: { x: 0, y: 0 },
  particles: [],
  log: ['Kestrel Station: good hunting, Prospector.', 'Chart the Reach: survey 8 worlds, find 5 relics.'],
  credits: 40,
  ore: 0,
  relics: 0,
  relicTotal: 5,
  surveyedCount: 0,
  prompt: null,
  overReason: '',
  navTarget: null,
  invuln: 0,
  input,
  startButton: null,
};

function logLine(text) {
  state.log.push(`${state.clock}  ${text}`);
  if (state.log.length > 40) state.log.shift();
}

function fmtClock(s) {
  const m = Math.floor(s / 60).toString().padStart(2, '0');
  const ss = Math.floor(s % 60).toString().padStart(2, '0');
  return `${m}:${ss}`;
}

function spawnParticles(x, y, color, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + Math.random() * 0.6);
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      life: 0.5 + Math.random() * 0.4, max: 0.9,
      r: 1.5 + Math.random() * 2.5, color,
    });
  }
}

function nearestPlanet() {
  let best = null, bd = Infinity;
  for (const p of state.world.planets) {
    const d = Math.hypot(p.x - state.ship.x, p.y - state.ship.y) - p.r;
    if (d < bd) { bd = d; best = p; }
  }
  return { planet: best, gap: bd };
}

function nearestStation() {
  const s = state.world.station;
  return Math.hypot(s.x - state.ship.x, s.y - state.ship.y) - s.r;
}

function update(dt) {
  state.time += dt;
  if (state.screen === 'playing') state.elapsed += dt;
  state.clock = fmtClock(state.elapsed);
  const s = state.ship;
  s.thrusting = false;

  if (state.screen === 'playing') {
    // steering
    if (input.down('arrowleft', 'a')) s.angle -= 3.4 * dt;
    if (input.down('arrowright', 'd')) s.angle += 3.4 * dt;
    if (input.down('arrowup', 'w') && s.fuel > 0) {
      s.vx += Math.cos(s.angle) * SHIP.accel * dt;
      s.vy += Math.sin(s.angle) * SHIP.accel * dt;
      s.fuel = Math.max(0, s.fuel - 5.5 * dt);
      s.thrusting = true;
      if (Math.random() < 0.6) {
        state.particles.push({
          x: s.x - Math.cos(s.angle) * 14, y: s.y - Math.sin(s.angle) * 14,
          vx: -Math.cos(s.angle) * 60 + (Math.random() - 0.5) * 30,
          vy: -Math.sin(s.angle) * 60 + (Math.random() - 0.5) * 30,
          life: 0.35, max: 0.35, r: 2, color: '#ff9f43',
        });
      }
    }
    if (input.down('arrowdown', 's', ' ')) {
      s.vx *= Math.max(0, 1 - 2.2 * dt);
      s.vy *= Math.max(0, 1 - 2.2 * dt);
    }
    // drag + speed cap
    s.vx *= Math.max(0, 1 - SHIP.drag * dt);
    s.vy *= Math.max(0, 1 - SHIP.drag * dt);
    const sp = Math.hypot(s.vx, s.vy);
    if (sp > SHIP.maxSpeed) { s.vx *= SHIP.maxSpeed / sp; s.vy *= SHIP.maxSpeed / sp; }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.x = Math.max(30, Math.min(WORLD.w - 30, s.x));
    s.y = Math.max(30, Math.min(WORLD.h - 30, s.y));
    if (state.invuln > 0) state.invuln -= dt;

    // mouse: click a planet to set a course
    if (input.mouse.clicked) {
      const wx = state.camera.x + input.mouse.x;
      const wy = state.camera.y + input.mouse.y;
      let hit = null;
      for (const p of state.world.planets) {
        if (Math.hypot(p.x - wx, p.y - wy) < p.r + 14) { hit = p; break; }
      }
      if (!hit) {
        const st = state.world.station;
        if (Math.hypot(st.x - wx, st.y - wy) < st.r + 14) hit = st;
      }
      if (hit) {
        state.navTarget = hit;
        logLine(`Course set: ${hit.name}.`);
        sfx.ensure(); sfx.blip(520, 0.07, 'sine', 0.04);
      }
    }

    // asteroids drift + collide
    for (const a of state.world.asteroids) {
      a.x += a.vx * dt; a.y += a.vy * dt; a.rot += a.vr * dt;
      if (a.x < 0) a.x += WORLD.w; if (a.x > WORLD.w) a.x -= WORLD.w;
      if (a.y < 0) a.y += WORLD.h; if (a.y > WORLD.h) a.y -= WORLD.h;
      const d = Math.hypot(a.x - s.x, a.y - s.y);
      if (d < a.r + SHIP.radius && state.invuln <= 0) {
        s.hull -= 9;
        state.invuln = 1.0;
        spawnParticles(s.x, s.y, '#ffb347', 14, 160);
        s.vx += (s.x - a.x) / d * 160; s.vy += (s.y - a.y) / d * 160;
        sfx.ensure(); sfx.hit();
        logLine('Hull hit — asteroid strike, -9 hull.');
        if (s.hull <= 0) { s.hull = 0; return endGame(false, 'Hull breached by an asteroid.'); }
      }
    }

    // fuel caches
    for (const c of state.world.caches) {
      if (!c.taken && Math.hypot(c.x - s.x, c.y - s.y) < 26) {
        c.taken = true;
        s.fuel = Math.min(100, s.fuel + 30);
        spawnParticles(c.x, c.y, '#ffb347', 10, 120);
        sfx.ensure(); sfx.pickup();
        logLine('Fuel cache recovered (+30 fuel).');
      }
    }

    // survey / dock prompt
    const { planet, gap } = nearestPlanet();
    const speed = Math.hypot(s.vx, s.vy);
    state.prompt = null;
    if (planet && gap < 30 && speed < DOCK_SPEED) {
      if (planet.surveyed) {
        state.prompt = `${planet.name} already surveyed.`;
      } else {
        state.prompt = `Hold E — surveying ${planet.name}… ${Math.round(planet.surveyProgress / SURVEY_TIME * 100)}%`;
        if (input.down('e')) {
          planet.surveyProgress += dt;
          if (Math.random() < 0.25) spawnParticles(s.x, s.y, '#5ee6a8', 2, 60);
          if (planet.surveyProgress >= SURVEY_TIME) completeSurvey(planet);
        } else {
          planet.surveyProgress = Math.max(0, planet.surveyProgress - dt * 0.5);
        }
      }
    } else if (nearestStation() < 30 && speed < DOCK_SPEED) {
      state.prompt = 'Hold E — refuel at Kestrel Station (10 cr a tank)';
      if (input.pressed('e')) {
        if (state.credits >= REFUEL_COST && s.fuel < 100) {
          state.credits -= REFUEL_COST;
          s.fuel = 100;
          sfx.ensure(); sfx.pickup();
          logLine('Tanks full. Kestrel Station thanks you (10 cr).');
        } else if (s.fuel >= 100) {
          logLine('Tanks already full.');
        } else {
          logLine('Not enough credits to refuel — survey a world first.');
        }
      }
    }

    // stranded?
    if (s.fuel <= 0 && speed < 12 && nearestStation() > 200) {
      return endGame(false, 'Out of fuel, adrift in the dark.');
    }
  }

  // particles
  for (const p of state.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);

  // camera follows ship
  const W = canvas.width, H = canvas.height;
  state.camera.x = Math.max(0, Math.min(WORLD.w - W, state.ship.x - W / 2));
  state.camera.y = Math.max(0, Math.min(WORLD.h - H, state.ship.y - H / 2));

  // global keys
  if (input.pressed('p') && (state.screen === 'playing' || state.screen === 'paused')) {
    state.screen = state.screen === 'playing' ? 'paused' : 'playing';
  }
  if (input.pressed('m')) { sfx.muted = !sfx.muted; }
  if (input.pressed('r') && state.screen !== 'title') resetGame();
  if (state.screen === 'title' && (input.pressed('enter') || input.pressed(' '))) startGame();
  if (state.screen === 'title' && input.mouse.clicked && state.startButton) {
    const b = state.startButton, m = input.mouse;
    if (m.x >= b.x && m.x <= b.x + b.w && m.y >= b.y && m.y <= b.y + b.h) startGame();
  }
  if ((state.screen === 'over' || state.screen === 'win') && input.pressed('enter')) resetGame();
}

function completeSurvey(planet) {
  planet.surveyed = true;
  planet.surveyProgress = 0;
  state.surveyedCount++;
  state.ore += 12;
  state.credits += 25;
  logLine(`Surveyed ${planet.name} (${planet.kind}) — ${planet.resource} secured.`);
  if (planet.relic) {
    state.relics++;
    state.credits += RELIC_BONUS;
    logLine(`✦ RELIC FOUND: the ${planet.relic}! (+${RELIC_BONUS} cr)`);
    sfx.ensure(); sfx.relic();
  } else {
    sfx.ensure(); sfx.scan();
  }
  if (state.surveyedCount >= 8) endGame(true);
}

function endGame(won, reason = '') {
  if (won) {
    state.screen = 'win';
    state.credits += Math.max(0, 120 - Math.floor(state.elapsed / 10)) ;
    sfx.ensure(); sfx.win();
    logLine('All 8 worlds surveyed. The Reach is charted!');
  } else {
    state.screen = 'over';
    state.overReason = reason;
    logLine(reason);
  }
}

function startGame() {
  state.screen = 'playing';
  sfx.ensure();
  logLine('Kestrel away. Survey the Reach.');
}

function resetGame() {
  const keepLog = state.log.slice(0, 2);
  Object.assign(state, {
    screen: 'playing',
    elapsed: 0,
    world: buildWorld(),
    ship: { x: 420, y: 1560, vx: 0, vy: 0, angle: -Math.PI / 2, fuel: 100, hull: 100, thrusting: false },
    particles: [],
    log: [...keepLog, 'New sortie. The Reach waits.'],
    credits: 40, ore: 0, relics: 0, surveyedCount: 0,
    prompt: null, overReason: '', navTarget: null, invuln: 0,
  });
}

// ---- screenshot staging: ?shot=start|play|survey sets up a real game state ----
function stageShot(mode) {
  const w = state.world;
  const byName = (n) => w.planets.find((p) => p.name === n);
  const survey = (p, relic) => {
    p.surveyed = true;
    state.surveyedCount++;
    state.ore += 12; state.credits += 25;
    logLine(`Surveyed ${p.name} (${p.kind}) — ${p.resource} secured.`);
    if (relic) { state.relics++; state.credits += RELIC_BONUS; logLine(`✦ RELIC FOUND: the ${p.relic}! (+${RELIC_BONUS} cr)`); }
  };
  if (mode === 'start') {
    state.screen = 'title';
    return;
  }
  state.screen = 'playing';
  state.elapsed = 274;
  state.clock = fmtClock(274);
  if (mode === 'play') {
    // mid-flight closing on Varkesh, two worlds done, chasing the third
    survey(byName('Ember'));
    survey(byName('Thessaly'), true);
    state.ship = { x: 2250, y: 640, vx: 140, vy: -30, angle: -0.35, fuel: 62, hull: 88, thrusting: true };
    state.navTarget = byName('Varkesh');
    state.credits = 265;
    logLine('Course set: Varkesh.');
    logLine('Asteroid belt ahead — shields up.');
  } else if (mode === 'survey') {
    // landed at Karnak, survey nearly done, log full of finds
    survey(byName('Ember'));
    survey(byName('Thessaly'), true);
    survey(byName('Varkesh'));
    survey(byName('Mire'), true);
    const k = byName('Karnak');
    k.surveyProgress = SURVEY_TIME * 0.78;
    state.ship = { x: k.x, y: k.y + k.r + 26, vx: 0, vy: 0, angle: -Math.PI / 2, fuel: 41, hull: 76, thrusting: false };
    state.credits = 540;
    state.ore = 48;
    state.navTarget = null;
    logLine('Fuel cache recovered (+30 fuel).');
    logLine('Holding E — surveying Karnak…');
  }
}

function resize() {
  renderer.resize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', resize);
resize();

if (SHOT) stageShot(SHOT);

// Debug/test handle: lets a play-test drive the real game (read state, move
// the ship, send keys) without touching the game's own code paths.
window.__game = state;

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  renderer.draw(state);
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
