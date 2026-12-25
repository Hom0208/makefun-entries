// Emberfall Vale — main loop. Wren the lantern-keeper crosses a living vale
// on foot or on Bramble the pony, relighting six lanterns along the golden
// route before the long dusk swallows the valley.
import { WORLD, LANDMARKS, SHARDS, inRiver } from './world.js';
import { player, pony, VILLAGERS, QUESTS, makeSlimes } from './entities.js';
import { drawWorld, drawMap } from './render.js';
import { startAudio, musicTick, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const $ = (id) => document.getElementById(id);

const state = {
  player, pony, villagers: VILLAGERS, slimes: makeSlimes(),
  quest: 0, lit: new Set(), particles: [], dusk: 0,
  started: false, won: false, bigMap: false, dialogue: null, line: 0,
  dayT: .18, toastUntil: 0,
};
const keys = new Set();
let cam = { x: player.x, y: player.y };
let view = { w: innerWidth, h: innerHeight, cam, t: 0 };

function resize() {
  canvas.width = innerWidth * devicePixelRatio;
  canvas.height = innerHeight * devicePixelRatio;
  view.w = innerWidth; view.h = innerHeight;
}
addEventListener('resize', resize); resize();

function toast(text, secs = 3.4) {
  $('toast').textContent = text;
  $('toast').style.opacity = 1;
  state.toastUntil = performance.now() / 1000 + secs;
}
function burst(x, y, colour, n = 26, speed = 130) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = speed * (.3 + Math.random());
    state.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 1, r: 2 + Math.random() * 3.4, colour });
  }
}
function questUi() {
  const q = QUESTS[state.quest];
  if (state.won) {
    $('questTitle').textContent = '✦ The Vale Relit';
    $('questText').textContent = 'Every lantern burns. Dawn breaks over Emberfall Vale — you did that, Wren.';
    $('questSub').textContent = 'Free-roam the vale, or press R to play again.';
    return;
  }
  $('questTitle').textContent = `Quest ${state.quest + 1}/6 — ${q.title}`;
  $('questText').textContent = q.text;
  $('questSub').textContent = `Lanterns lit ${state.lit.size}/6 · shards ${player.shards} (a lantern needs 2)`;
  $('purse').textContent = `✦ Star shards ${player.shards}  ·  🪙 Coins ${player.coins}`;
}
questUi();

function start() {
  if (state.started) return;
  state.started = true;
  $('title').classList.add('hidden');
  startAudio();
  toast('Elder Marigold is waiting by the well — press E to talk.', 4.5);
}
addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
  if (!state.started && (e.key === 'Enter' || e.key === ' ')) { start(); return; }
  keys.add(e.key.toLowerCase());
  if (e.key.toLowerCase() === 'm') state.bigMap = !state.bigMap;
  if (e.key.toLowerCase() === 'r' && state.won) location.reload();
  if (e.key.toLowerCase() === 'e') interact();
  if (e.key === ' ') swing();
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('pointerdown', () => { state.started ? swing() : start(); });
$('title').addEventListener('pointerdown', start);

function near(x, y, r) { return Math.hypot(player.x - x, player.y - y) < r; }

function interact() {
  if (!state.started || state.won) return;
  // Dialogue first: E advances the conversation.
  if (state.dialogue) {
    state.line++;
    sfx.talk();
    if (state.line >= state.dialogue.lines.length) { state.dialogue = null; toast(''); $('toast').style.opacity = 0; }
    else toast(`${state.dialogue.name}: “${state.dialogue.lines[state.line]}”`, 6);
    return;
  }
  // The current lantern.
  const target = LANDMARKS[state.quest];
  if (target && near(target.x + 64, target.y + 44, 120)) {
    if (player.shards >= 2) {
      player.shards -= 2;
      state.lit.add(target.id);
      sfx.lantern();
      burst(target.x + 64, target.y - 30, '#ffd98a', 60, 190);
      state.quest++;
      if (state.quest >= QUESTS.length) {
        state.won = true; state.dayT = .02; sfx.win();
        toast('✦ SUNSPIRE BURNS — dawn returns to Emberfall Vale! ✦', 8);
      } else {
        toast(`✦ ${target.name} lantern relit! Next: ${LANDMARKS[state.quest].name}.`, 4.5);
      }
      questUi();
    } else {
      toast(`The ${target.name} lantern needs 2 star shards — you carry ${player.shards}. Shards shine on the map.`, 4);
    }
    return;
  }
  // Villagers.
  for (const v of VILLAGERS) if (near(v.x, v.y, 86)) {
    state.dialogue = v; state.line = 0; sfx.talk();
    toast(`${v.name}: “${v.lines[0]}”  (E to continue)`, 6);
    return;
  }
  // Bramble the pony: mount and dismount.
  if (player.riding) {
    player.riding = false;
    pony.x = player.x + 40; pony.y = player.y + 16;
    toast('You hop down. Bramble grazes happily.', 2.4);
  } else if (near(pony.x, pony.y, 96)) {
    player.riding = true; sfx.talk();
    toast('You ride Bramble — twice as fast, and the route flies by!', 3);
  }
}

function swing() {
  if (!state.started || player.swing > 0) return;
  player.swing = .28; sfx.swing();
  for (const s of state.slimes) {
    if (s.alive && near(s.x, s.y, 104)) {
      s.hp--; s.flash = .18; sfx.hit();
      s.x += (s.x - player.x) * .45; s.y += (s.y - player.y) * .45;
      burst(s.x, s.y - 20, '#8fce62', 14, 110);
      if (s.hp <= 0) {
        s.alive = false; player.coins += 3;
        burst(s.x, s.y - 16, '#ffd166', 30, 150);
        toast('Thornslime scattered! +3 coins.', 2.2); questUi();
      }
    }
  }
}

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  view.t = now / 1000;
  if (state.toastUntil && view.t > state.toastUntil) { $('toast').style.opacity = 0; state.toastUntil = 0; }
  // The day wheel: a full cycle in four minutes, dusk deepening as quests pass.
  if (state.started && !state.won) state.dayT = (state.dayT + dt / 240) % 1;
  const sun = Math.sin(state.dayT * Math.PI * 2 - .6);
  state.dusk = state.won ? Math.max(0, state.dusk - dt * .2) : Math.max(0, Math.min(1, .62 - sun));
  musicTick(state.dusk);

  if (state.started) {
    let mx = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
    let my = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0);
    const len = Math.hypot(mx, my) || 1; mx /= len; my /= len;
    const sprint = keys.has('shift') && player.stamina > 1 && (mx || my);
    const speed = (player.riding ? 430 : sprint ? 330 : 215);
    if (sprint) player.stamina = Math.max(0, player.stamina - dt * 26);
    else player.stamina = Math.min(100, player.stamina + dt * 15);
    const nx = player.x + mx * speed * dt, ny = player.y + my * speed * dt;
    if (!inRiver(nx, player.y) || player.riding) player.x = Math.max(50, Math.min(WORLD.w - 50, nx));
    if (!inRiver(player.x, ny) || player.riding) player.y = Math.max(50, Math.min(WORLD.h - 50, ny));
    if (mx) player.dir = mx > 0 ? 1 : -1;
    if (mx || my) player.walk += dt * (player.riding ? 13 : 10);
    if (player.riding) { pony.x = player.x; pony.y = player.y; pony.dir = player.dir; }
    player.swing = Math.max(0, player.swing - dt);
    player.hurt = Math.max(0, player.hurt - dt);
    player.hp = Math.min(100, player.hp + dt * 1.1);
    // Shard pickups.
    for (const s of SHARDS) if (!s.taken && near(s.x, s.y, 52)) {
      s.taken = true; player.shards++; sfx.shard();
      burst(s.x, s.y - 18, '#ffe9a8', 30, 140);
      toast(`✦ Star shard gathered (${player.shards} carried).`, 2.4); questUi();
    }
    // Thornslimes wander, chase, and bump.
    for (const s of state.slimes) {
      if (!s.alive) continue;
      s.flash = Math.max(0, s.flash - dt);
      const d = Math.hypot(player.x - s.x, player.y - s.y);
      const chase = d < 330;
      const vx = chase ? (player.x - s.x) / d * 92 : Math.sin(view.t * .5 + s.phase) * 34;
      const vy = chase ? (player.y - s.y) / d * 92 : Math.cos(view.t * .4 + s.phase) * 34;
      s.x += vx * dt; s.y += vy * dt;
      if (d < 46 && player.hurt <= 0) {
        player.hp -= 9; player.hurt = .9; sfx.hurt();
        player.x += (player.x - s.x) * .8; player.y += (player.y - s.y) * .8;
        burst(player.x, player.y - 30, '#e0524d', 16, 120);
        if (player.hp <= 0) {
          player.hp = 100; player.x = 430; player.y = 1360; player.riding = false;
          toast('The vale carries you home to Emberwick. The lanterns still wait.', 4);
        }
      }
    }
    // Fireflies at dusk.
    if (state.dusk > .45 && Math.random() < .25)
      state.particles.push({ x: cam.x + (Math.random() - .5) * view.w, y: cam.y + (Math.random() - .5) * view.h,
        vx: (Math.random() - .5) * 22, vy: -12 - Math.random() * 16, life: 2.4, r: 2.2, colour: '#ffe9a8' });
  }
  for (const p of state.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 46 * dt; p.life -= dt * .8; }
  state.particles = state.particles.filter((p) => p.life > 0);
  // Camera: smooth follow, clamped to the vale.
  cam.x += (player.x - cam.x) * Math.min(1, dt * 4.5);
  cam.y += (player.y - cam.y) * Math.min(1, dt * 4.5);
  cam.x = Math.max(view.w / 2 - 60, Math.min(WORLD.w - view.w / 2 + 60, cam.x));
  cam.y = Math.max(view.h / 2 - 60, Math.min(WORLD.h - view.h / 2 + 60, cam.y));
  if (WORLD.w < view.w) cam.x = WORLD.w / 2;
  if (WORLD.h < view.h) cam.y = WORLD.h / 2;

  ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  drawWorld(ctx, view, state);
  if (state.started) drawMap(ctx, view, state, state.bigMap);
  document.querySelector('#hp i').style.width = `${Math.max(0, player.hp)}%`;
  document.querySelector('#st i').style.width = `${player.stamina}%`;
}
requestAnimationFrame(frame);

// Screenshot scenes: #shot=1..4 stages the game for its own screenshots —
// real renders of this code at landmark moments along the route.
const shot = new URLSearchParams(location.hash.slice(1)).get('shot');
if (shot) {
  const scenes = {
    1: () => { player.x = 470; player.y = 1410; state.dayT = .16; },
    2: () => { player.x = 1120; player.y = 860; player.riding = true; state.lit.add('emberwick'); state.quest = 1; player.shards = 3; state.dayT = .3; },
    3: () => { player.x = 2490; player.y = 830; state.lit.add('emberwick'); state.lit.add('windmill'); state.lit.add('bridge');
               state.quest = 3; player.shards = 4; player.coins = 9; state.dayT = .52; },
    4: () => { player.x = 2840; player.y = 800; player.riding = true;
               ['emberwick', 'windmill', 'bridge', 'spire', 'harbor'].forEach((id) => state.lit.add(id));
               state.quest = 5; player.shards = 2; player.coins = 21; state.dayT = .66; },
  };
  (scenes[shot] || scenes[1])();
  cam.x = player.x; cam.y = player.y;
  start(); questUi();
  const captions = {
    1: 'Emberwick Village — where the golden route begins.',
    2: 'Riding Bramble through the wheat country — the windmill lantern waits.',
    3: 'The Crystal Spire, with thornslimes in the pines.',
    4: 'Sunspire at dusk — one lantern left.',
  };
  toast(captions[shot] || captions[1], 30);
}
