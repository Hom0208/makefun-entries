// Painting the vale: layered ground, the river and golden route, scenery and
// landmarks sorted by depth, the living things, a day that turns to dusk,
// and the map that always matches the world under your feet.
import { WORLD, LANDMARKS, ROUTE, HOUSES, PINES, OAKS, ROCKS, FLOWERS, WHEAT, SHARDS, riverX, groundColour } from './world.js';

export function drawWorld(ctx, view, state) {
  const { cam, w, h, t } = view;
  const x0 = cam.x - w / 2, y0 = cam.y - h / 2;
  // Ground in soft tiles, coloured by biome.
  const tile = 60;
  for (let ty = Math.floor(y0 / tile) * tile; ty < y0 + h; ty += tile)
    for (let tx = Math.floor(x0 / tile) * tile; tx < x0 + w; tx += tile) {
      ctx.fillStyle = groundColour(tx + tile / 2, ty + tile / 2);
      ctx.fillRect(tx - x0, ty - y0, tile + 1, tile + 1);
    }
  // The river, with moving glints.
  ctx.beginPath();
  for (let y = Math.max(0, y0 - 80); y < Math.min(WORLD.h, y0 + h + 80); y += 40) {
    const x = riverX(y) - x0;
    y === Math.max(0, y0 - 80) ? ctx.moveTo(x, y - y0) : ctx.lineTo(x, y - y0);
  }
  ctx.strokeStyle = '#3f7fbf'; ctx.lineWidth = 148; ctx.lineCap = 'round'; ctx.stroke();
  ctx.strokeStyle = '#5ea3dd'; ctx.lineWidth = 118; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 3;
  for (let i = 0; i < 26; i++) {
    const y = ((i * 173 + t * 26) % WORLD.h);
    if (y < y0 - 40 || y > y0 + h + 40) continue;
    const x = riverX(y) - x0 + Math.sin(i * 7.3) * 38;
    ctx.beginPath(); ctx.moveTo(x - 16, y - y0); ctx.lineTo(x + 16, y - y0); ctx.stroke();
  }
  // The golden route.
  ctx.beginPath();
  ROUTE.forEach(([x, y], i) => i ? ctx.lineTo(x - x0, y - y0) : ctx.moveTo(x - x0, y - y0));
  ctx.strokeStyle = '#c8a15e'; ctx.lineWidth = 54; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.strokeStyle = '#dcb877'; ctx.lineWidth = 40; ctx.stroke();
  ctx.setLineDash([4, 26]); ctx.strokeStyle = 'rgba(255,240,200,.8)'; ctx.lineWidth = 5; ctx.stroke(); ctx.setLineDash([]);
  // Stonebridge deck over the river.
  const bx = riverX(1180) - x0, by = 1180 - y0;
  ctx.fillStyle = '#9a938a'; ctx.fillRect(bx - 130, by - 52, 260, 104);
  ctx.fillStyle = '#b3aa9e'; ctx.fillRect(bx - 130, by - 52, 260, 16); ctx.fillRect(bx - 130, by + 36, 260, 16);
  ctx.strokeStyle = 'rgba(70,64,58,.5)'; ctx.lineWidth = 2;
  for (let i = -5; i <= 5; i++) { ctx.beginPath(); ctx.moveTo(bx + i * 24, by - 36); ctx.lineTo(bx + i * 24, by + 36); ctx.stroke(); }

  const visible = (x, y, m = 160) => x > x0 - m && x < x0 + w + m && y > y0 - m && y < y0 + h + m;
  // Flat details first: flowers and wheat.
  for (const f of FLOWERS) if (visible(f.x, f.y, 30)) {
    ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(f.x - x0, f.y - y0, 3.4, 0, 7); ctx.fill();
  }
  ctx.strokeStyle = '#e3c565'; ctx.lineWidth = 2.4;
  for (const f of WHEAT) if (visible(f.x, f.y, 30)) {
    const sway = Math.sin(t * 1.6 + f.x * .05) * 3;
    ctx.beginPath(); ctx.moveTo(f.x - x0, f.y - y0); ctx.lineTo(f.x - x0 + sway, f.y - y0 - 17); ctx.stroke();
  }
  // Star shards, bobbing and shining.
  for (const s of SHARDS) if (!s.taken && visible(s.x, s.y)) {
    const bob = Math.sin(t * 2.4 + s.id) * 5, x = s.x - x0, y = s.y - y0 - 16 + bob;
    const glow = ctx.createRadialGradient(x, y, 2, x, y, 34);
    glow.addColorStop(0, 'rgba(255,230,150,.85)'); glow.addColorStop(1, 'rgba(255,230,150,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, 34, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffe9a8'; star(ctx, x, y, 13, t * 1.8 + s.id);
  }
  // Everything tall, painted back to front.
  const tall = [];
  for (const p of PINES) if (visible(p.x, p.y)) tall.push({ y: p.y, draw: () => pine(ctx, p.x - x0, p.y - y0, p.s) });
  for (const p of OAKS) if (visible(p.x, p.y)) tall.push({ y: p.y, draw: () => oak(ctx, p.x - x0, p.y - y0, p.s) });
  for (const p of ROCKS) if (visible(p.x, p.y)) tall.push({ y: p.y, draw: () => rock(ctx, p.x - x0, p.y - y0, p.s) });
  for (const [hx, hy, hw, hh, roof] of HOUSES) if (visible(hx, hy, 240))
    tall.push({ y: hy + hh, draw: () => house(ctx, hx - x0, hy - y0, hw, hh, roof, state.lit.has(hx > 2000 ? 'harbor' : 'emberwick'), t) });
  for (const l of LANDMARKS) if (visible(l.x, l.y, 420))
    tall.push({ y: l.y + 30, draw: () => landmark(ctx, l, l.x - x0, l.y - y0, state, t) });
  for (const v of state.villagers) if (visible(v.x, v.y))
    tall.push({ y: v.y, draw: () => person(ctx, v.x - x0, v.y - y0, v.colour, 0, t, v.name) });
  for (const s of state.slimes) if (s.alive && visible(s.x, s.y))
    tall.push({ y: s.y, draw: () => slime(ctx, s.x - x0, s.y - y0, s, t) });
  if (!state.player.riding && visible(state.pony.x, state.pony.y))
    tall.push({ y: state.pony.y, draw: () => ponyDraw(ctx, state.pony.x - x0, state.pony.y - y0, state.pony.dir, Math.sin(t * .8) > .4, t) });
  tall.push({ y: state.player.y, draw: () => hero(ctx, state, x0, y0, t) });
  tall.sort((a, b) => a.y - b.y).forEach((o) => o.draw());
  // Quest beacon: a pillar of light over the current lantern.
  const q = LANDMARKS[state.quest];
  if (q && visible(q.x, q.y, 900)) {
    const x = q.x - x0, y = q.y - y0;
    const beam = ctx.createLinearGradient(x, y - 340, x, y);
    beam.addColorStop(0, 'rgba(255,217,138,0)'); beam.addColorStop(1, 'rgba(255,217,138,.4)');
    ctx.fillStyle = beam; ctx.fillRect(x - 15, y - 340, 30, 340);
    ctx.fillStyle = '#ffd98a'; star(ctx, x, y - 150 + Math.sin(t * 2.6) * 8, 15, t * 2);
  }
  // Particles: lantern sparks, sword arcs, shard bursts.
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.colour;
    ctx.beginPath(); ctx.arc(p.x - x0, p.y - y0, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Dusk: the day wheel tints the whole vale; lit lanterns push it back.
  const dusk = state.dusk;
  if (dusk > .02) {
    ctx.fillStyle = `rgba(24,20,58,${(dusk * .52).toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    for (const l of LANDMARKS) if (state.lit.has(l.id) && visible(l.x, l.y, 500)) {
      const x = l.x - x0, y = l.y - y0 - 60;
      const g = ctx.createRadialGradient(x, y, 8, x, y, 300);
      g.addColorStop(0, 'rgba(255,190,90,.5)'); g.addColorStop(1, 'rgba(255,190,90,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 300, 0, 7); ctx.fill();
    }
    const px = state.player.x - x0, py = state.player.y - y0 - 20;
    const g = ctx.createRadialGradient(px, py, 6, px, py, 170);
    g.addColorStop(0, 'rgba(255,205,120,.55)'); g.addColorStop(1, 'rgba(255,205,120,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, 170, 0, 7); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }
}

function star(ctx, x, y, r, rot) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = rot + (i * Math.PI) / 4, rr = i % 2 ? r * .42 : r;
    i ? ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath(); ctx.fill();
}
function shadow(ctx, x, y, rx) {
  ctx.fillStyle = 'rgba(20,30,20,.28)'; ctx.beginPath(); ctx.ellipse(x, y, rx, rx * .34, 0, 0, 7); ctx.fill();
}
function pine(ctx, x, y, s) {
  shadow(ctx, x, y, 26 * s);
  ctx.fillStyle = '#6b4632'; ctx.fillRect(x - 4 * s, y - 26 * s, 8 * s, 26 * s);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = ['#2e5d43', '#35704e', '#3f8459'][i];
    const wdt = (58 - i * 14) * s, top = y - (96 - i * 26) * s;
    ctx.beginPath(); ctx.moveTo(x - wdt / 2, top + 44 * s); ctx.lineTo(x, top); ctx.lineTo(x + wdt / 2, top + 44 * s); ctx.closePath(); ctx.fill();
  }
}
function oak(ctx, x, y, s) {
  shadow(ctx, x, y, 34 * s);
  ctx.fillStyle = '#77512f'; ctx.fillRect(x - 5 * s, y - 34 * s, 10 * s, 34 * s);
  for (const [dx, dy, r, c] of [[0, -66, 38, '#4d7c3a'], [-26, -48, 27, '#598a42'], [26, -50, 28, '#679a4b'], [0, -88, 26, '#74a854']]) {
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, 7); ctx.fill();
  }
}
function rock(ctx, x, y, s) {
  shadow(ctx, x, y, 24 * s);
  ctx.fillStyle = '#8d9299';
  ctx.beginPath(); ctx.moveTo(x - 26 * s, y); ctx.lineTo(x - 12 * s, y - 30 * s); ctx.lineTo(x + 10 * s, y - 38 * s);
  ctx.lineTo(x + 27 * s, y - 12 * s); ctx.lineTo(x + 24 * s, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a7adb4'; ctx.beginPath(); ctx.moveTo(x - 12 * s, y - 30 * s); ctx.lineTo(x + 10 * s, y - 38 * s); ctx.lineTo(x + 8 * s, y - 8 * s); ctx.closePath(); ctx.fill();
}
function house(ctx, x, y, w, h, roof, litWindows, t) {
  shadow(ctx, x + w / 2, y + h, w * .62);
  ctx.fillStyle = '#e8dcc0'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#d9c8a4'; ctx.fillRect(x, y + h - 12, w, 12);
  ctx.fillStyle = roof;
  ctx.beginPath(); ctx.moveTo(x - 10, y + 6); ctx.lineTo(x + w / 2, y - h * .62); ctx.lineTo(x + w + 10, y + 6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.18)';
  ctx.beginPath(); ctx.moveTo(x + w / 2, y - h * .62); ctx.lineTo(x + w + 10, y + 6); ctx.lineTo(x + w / 2, y + 6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6b4632'; ctx.fillRect(x + w / 2 - 11, y + h - 40, 22, 40);
  const win = litWindows ? (Math.sin(t * 7 + x) > -.7 ? '#ffd98a' : '#f5c86e') : '#5a6a7a';
  ctx.fillStyle = win;
  ctx.fillRect(x + 13, y + 20, 17, 19); ctx.fillRect(x + w - 30, y + 20, 17, 19);
  ctx.strokeStyle = '#6b4632'; ctx.lineWidth = 2;
  ctx.strokeRect(x + 13, y + 20, 17, 19); ctx.strokeRect(x + w - 30, y + 20, 17, 19);
}
function lanternPost(ctx, x, y, lit, t) {
  ctx.fillStyle = '#4a3a28'; ctx.fillRect(x - 3, y - 64, 6, 64);
  ctx.fillStyle = lit ? '#ffd98a' : '#7a7f88';
  ctx.beginPath(); ctx.arc(x, y - 72, 11, 0, 7); ctx.fill();
  ctx.strokeStyle = '#4a3a28'; ctx.lineWidth = 3; ctx.stroke();
  if (lit) {
    const g = ctx.createRadialGradient(x, y - 72, 4, x, y - 72, 74 + Math.sin(t * 5) * 6);
    g.addColorStop(0, 'rgba(255,205,110,.65)'); g.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 72, 80, 0, 7); ctx.fill();
  }
}
function landmark(ctx, l, x, y, state, t) {
  const lit = state.lit.has(l.id);
  if (l.kind === 'windmill') {
    shadow(ctx, x, y + 66, 62);
    ctx.fillStyle = '#e3d3ae';
    ctx.beginPath(); ctx.moveTo(x - 42, y + 66); ctx.lineTo(x - 24, y - 96); ctx.lineTo(x + 24, y - 96); ctx.lineTo(x + 42, y + 66); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a03d2d';
    ctx.beginPath(); ctx.moveTo(x - 32, y - 94); ctx.lineTo(x, y - 138); ctx.lineTo(x + 32, y - 94); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.translate(x, y - 104); ctx.rotate(t * .45);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2); ctx.fillStyle = '#f2e6c8';
      ctx.fillRect(-7, -118, 14, 112); ctx.strokeStyle = '#8a6a42'; ctx.strokeRect(-7, -118, 14, 112);
    }
    ctx.restore();
    ctx.fillStyle = '#6b4632'; ctx.fillRect(x - 13, y + 22, 26, 44);
  } else if (l.kind === 'spire') {
    shadow(ctx, x, y + 40, 56);
    const grad = ctx.createLinearGradient(x - 40, y, x + 40, y);
    grad.addColorStop(0, '#7b5cc9'); grad.addColorStop(.5, '#c4a6ff'); grad.addColorStop(1, '#6a4bb8');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.moveTo(x - 44, y + 42); ctx.lineTo(x - 12, y - 190); ctx.lineTo(x + 6, y - 238);
    ctx.lineTo(x + 30, y - 120); ctx.lineTo(x + 46, y + 42); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    ctx.beginPath(); ctx.moveTo(x - 12, y - 190); ctx.lineTo(x + 6, y - 238); ctx.lineTo(x + 14, y - 110); ctx.lineTo(x - 2, y - 60); ctx.closePath(); ctx.fill();
    if (lit) for (let i = 0; i < 7; i++) {
      const a = t * 1.4 + i * .9;
      ctx.fillStyle = '#e9dcff'; star(ctx, x + Math.cos(a) * 66, y - 120 + Math.sin(a * 1.3) * 60, 7, a);
    }
  } else if (l.kind === 'lighthouse') {
    shadow(ctx, x, y + 70, 66);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? '#c94f4f' : '#f4ead2';
      const wdt = 76 - i * 8;
      ctx.fillRect(x - wdt / 2, y + 66 - (i + 1) * 52, wdt, 52);
    }
    ctx.fillStyle = '#3c4454'; ctx.fillRect(x - 30, y - 216, 60, 16);
    ctx.fillStyle = lit ? '#ffe9a8' : '#8a93a3'; ctx.fillRect(x - 20, y - 200, 40, 34);
    ctx.fillStyle = '#c94f4f';
    ctx.beginPath(); ctx.moveTo(x - 34, y - 216); ctx.lineTo(x, y - 258); ctx.lineTo(x + 34, y - 216); ctx.closePath(); ctx.fill();
    if (lit) {
      ctx.save(); ctx.translate(x, y - 183); ctx.rotate(Math.sin(t * .55) * .8);
      const beam = ctx.createLinearGradient(0, 0, 520, 0);
      beam.addColorStop(0, 'rgba(255,233,168,.55)'); beam.addColorStop(1, 'rgba(255,233,168,0)');
      ctx.fillStyle = beam;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(520, -86); ctx.lineTo(520, 86); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  } else if (l.kind === 'harbor') {
    // A jetty with two bobbing boats on the harbor pond.
    ctx.fillStyle = '#4d8fc4'; ctx.beginPath(); ctx.ellipse(x + 150, y + 130, 210, 92, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#6fb1dd'; ctx.beginPath(); ctx.ellipse(x + 150, y + 122, 188, 78, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#8a6a42'; ctx.fillRect(x + 20, y + 96, 190, 20);
    for (const [bx2, c] of [[x + 120, '#c94f4f'], [x + 250, '#3d6e8c']]) {
      const bob = Math.sin(t * 1.8 + bx2) * 4;
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.moveTo(bx2 - 42, y + 150 + bob); ctx.lineTo(bx2 + 42, y + 150 + bob);
      ctx.lineTo(bx2 + 26, y + 176 + bob); ctx.lineTo(bx2 - 26, y + 176 + bob); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f4ead2';
      ctx.beginPath(); ctx.moveTo(bx2, y + 148 + bob); ctx.lineTo(bx2, y + 84 + bob); ctx.lineTo(bx2 + 34, y + 148 + bob); ctx.closePath(); ctx.fill();
    }
  } else if (l.kind === 'village') {
    // The village well and market stalls.
    shadow(ctx, x, y + 26, 40);
    ctx.fillStyle = '#9a938a'; ctx.beginPath(); ctx.ellipse(x, y + 14, 38, 20, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#4d8fc4'; ctx.beginPath(); ctx.ellipse(x, y + 10, 29, 14, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#6b4632'; ctx.fillRect(x - 36, y - 52, 7, 58); ctx.fillRect(x + 29, y - 52, 7, 58);
    ctx.fillStyle = '#b5542f';
    ctx.beginPath(); ctx.moveTo(x - 48, y - 50); ctx.lineTo(x, y - 82); ctx.lineTo(x + 48, y - 50); ctx.closePath(); ctx.fill();
    for (const [sx, c] of [[x - 150, '#c94f6d'], [x + 140, '#00b4a2']]) {
      ctx.fillStyle = '#8a6a42'; ctx.fillRect(sx - 44, y + 34, 88, 12);
      ctx.fillStyle = c;
      for (let i = 0; i < 4; i++) ctx.fillRect(sx - 48 + i * 24, y - 6, 24, 42);
      ctx.fillStyle = '#f4ead2';
      for (let i = 0; i < 4; i += 2) ctx.fillRect(sx - 48 + i * 24, y - 6, 24, 42);
    }
  }
  lanternPost(ctx, x + 64, y + 44, lit, t);
  // Name plate, readable in screenshots and at a glance in play.
  ctx.font = '600 19px Georgia, serif'; ctx.textAlign = 'center';
  const label = (lit ? '✦ ' : '') + l.name;
  const wdt = ctx.measureText(label).width + 26;
  ctx.fillStyle = 'rgba(16,19,31,.68)';
  ctx.beginPath(); ctx.roundRect(x - wdt / 2, y + 62, wdt, 30, 9); ctx.fill();
  ctx.fillStyle = lit ? '#ffd98a' : '#f0e6cc'; ctx.fillText(label, x, y + 84);
}
function person(ctx, x, y, colour, walk, t, name) {
  shadow(ctx, x, y + 4, 17);
  const bob = Math.abs(Math.sin(walk)) * 3;
  ctx.fillStyle = '#4a3a5e';
  ctx.fillRect(x - 9, y - 20 - bob + Math.sin(walk) * 3, 7, 20);
  ctx.fillRect(x + 2, y - 20 - bob - Math.sin(walk) * 3, 7, 20);
  ctx.fillStyle = colour;
  ctx.beginPath(); ctx.roundRect(x - 13, y - 52 - bob, 26, 36, 9); ctx.fill();
  ctx.fillStyle = '#f2c79b'; ctx.beginPath(); ctx.arc(x, y - 64 - bob, 12, 0, 7); ctx.fill();
  ctx.fillStyle = '#5a3d24'; ctx.beginPath(); ctx.arc(x, y - 69 - bob, 12.5, Math.PI, 0); ctx.fill();
  if (name) {
    ctx.font = '600 14px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(16,19,31,.6)';
    const wdt = ctx.measureText(name).width + 16;
    ctx.beginPath(); ctx.roundRect(x - wdt / 2, y - 104 - bob, wdt, 22, 7); ctx.fill();
    ctx.fillStyle = '#f5ecd7'; ctx.fillText(name, x, y - 88 - bob);
  }
}
function ponyDraw(ctx, x, y, dir, grazing, t) {
  shadow(ctx, x, y + 6, 44);
  const legSwing = grazing ? 0 : Math.sin(t * 9) * 7;
  ctx.fillStyle = '#7a5230';
  for (const [lx, ph] of [[-26, 0], [-14, 1], [20, 1], [32, 0]])
    ctx.fillRect(x + lx * dir - 4, y - 34 + (ph ? legSwing : -legSwing) * .4, 8, 38);
  ctx.fillStyle = '#96683c';
  ctx.beginPath(); ctx.ellipse(x, y - 48, 46, 25, 0, 0, 7); ctx.fill();
  const headY = grazing ? y - 26 : y - 76, headX = x + 52 * dir;
  ctx.strokeStyle = '#96683c'; ctx.lineWidth = 19; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 34 * dir, y - 58); ctx.lineTo(headX, headY); ctx.stroke();
  ctx.fillStyle = '#a57647';
  ctx.beginPath(); ctx.ellipse(headX + 10 * dir, headY + 4, 21, 13, dir * .5, 0, 7); ctx.fill();
  ctx.fillStyle = '#5a3d24';
  ctx.beginPath(); ctx.ellipse(x - 48 * dir, y - 52, 9, 26, dir * .35, 0, 7); ctx.fill();
  ctx.fillRect(x + 26 * dir - 5, y - 96, 12, 34);
  ctx.fillStyle = '#c94f6d'; ctx.fillRect(x - 20, y - 76, 42, 13);
  ctx.fillStyle = '#8c5a2b'; ctx.fillRect(x - 14, y - 84, 30, 12);
  ctx.fillStyle = '#2c2118'; ctx.beginPath(); ctx.arc(headX + 8 * dir, headY - 2, 3, 0, 7); ctx.fill();
}
function slime(ctx, x, y, s, t) {
  shadow(ctx, x, y + 4, 26);
  const squash = 1 + Math.sin(t * 6 + s.phase) * .14;
  ctx.fillStyle = s.flash > 0 ? '#ffe9a8' : '#4e7a3a';
  ctx.beginPath(); ctx.ellipse(x, y - 16 * squash, 27, 21 * squash, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#385c2a';
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * 11 - 5, y - 30 * squash); ctx.lineTo(x + i * 11, y - 50 * squash); ctx.lineTo(x + i * 11 + 5, y - 30 * squash);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(x - 9, y - 20 * squash, 5.5, 0, 7); ctx.arc(x + 9, y - 20 * squash, 5.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#1d2b16';
  ctx.beginPath(); ctx.arc(x - 9, y - 19 * squash, 2.6, 0, 7); ctx.arc(x + 9, y - 19 * squash, 2.6, 0, 7); ctx.fill();
  if (s.hp < 3) {
    ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(x - 22, y - 62, 44, 6);
    ctx.fillStyle = '#e0524d'; ctx.fillRect(x - 22, y - 62, 44 * s.hp / 3, 6);
  }
}
function hero(ctx, state, x0, y0, t) {
  const p = state.player, x = p.x - x0, y = p.y - y0;
  if (p.riding) {
    ponyDraw(ctx, x, y, p.dir, false, t);
    person(ctx, x - 2, y - 62, '#2e6f8e', 0, t, null);
  } else {
    if (p.hurt > 0 && Math.floor(t * 14) % 2) ctx.globalAlpha = .45;
    person(ctx, x, y, '#2e6f8e', p.walk, t, null);
    ctx.globalAlpha = 1;
  }
  // The lantern Wren carries, always lit.
  const lx = x + 20 * p.dir, ly = y - (p.riding ? 96 : 34) + Math.sin(t * 3.2) * 2;
  const g = ctx.createRadialGradient(lx, ly, 2, lx, ly, 46);
  g.addColorStop(0, 'rgba(255,215,140,.9)'); g.addColorStop(1, 'rgba(255,215,140,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx, ly, 46, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.arc(lx, ly, 7, 0, 7); ctx.fill();
  ctx.strokeStyle = '#4a3a28'; ctx.lineWidth = 2.4; ctx.stroke();
  // Sword swing arc.
  if (p.swing > 0) {
    ctx.strokeStyle = 'rgba(230,240,255,.9)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    const a = -1.1 + (1 - p.swing / .28) * 2.2;
    ctx.beginPath(); ctx.arc(x, y - 40, 52, p.dir > 0 ? a : Math.PI - a, p.dir > 0 ? a + .9 : Math.PI - a - .9, p.dir < 0); ctx.stroke();
  }
}

// The map: minimap in the corner, or the whole vale with M. Landmarks,
// the golden route, shards and Wren, drawn from the same world data.
export function drawMap(ctx, view, state, big) {
  const w = big ? Math.min(view.w * .82, 1040) : 252;
  const h = w * WORLD.h / WORLD.w;
  const ox = big ? (view.w - w) / 2 : view.w - w - 16;
  const oy = big ? (view.h - h) / 2 : 16;
  const sx = (x) => ox + x / WORLD.w * w, sy = (y) => oy + y / WORLD.h * h;
  ctx.fillStyle = 'rgba(238,226,192,.94)';
  ctx.beginPath(); ctx.roundRect(ox - 8, oy - 8, w + 16, h + 16, 14); ctx.fill();
  ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 3; ctx.stroke();
  ctx.save(); ctx.beginPath(); ctx.roundRect(ox, oy, w, h, 9); ctx.clip();
  ctx.fillStyle = '#8fb573'; ctx.fillRect(ox, oy, w, h);
  ctx.fillStyle = '#5d8a5a'; ctx.fillRect(ox, oy, w, h * 640 / WORLD.h);
  ctx.fillStyle = '#c9a94e'; ctx.fillRect(sx(760), sy(500), (1520 - 760) / WORLD.w * w, 620 / WORLD.h * h);
  ctx.beginPath();
  for (let y = 0; y <= WORLD.h; y += 60) y ? ctx.lineTo(sx(riverX(y)), sy(y)) : ctx.moveTo(sx(riverX(y)), sy(y));
  ctx.strokeStyle = '#4d8fc4'; ctx.lineWidth = big ? 13 : 8; ctx.stroke();
  ctx.beginPath();
  ROUTE.forEach(([x, y], i) => i ? ctx.lineTo(sx(x), sy(y)) : ctx.moveTo(sx(x), sy(y)));
  ctx.strokeStyle = '#b8862f'; ctx.lineWidth = big ? 5 : 3.4; ctx.setLineDash([7, 5]); ctx.stroke(); ctx.setLineDash([]);
  for (const s of SHARDS) if (!s.taken) {
    ctx.fillStyle = '#e8a812'; star(ctx, sx(s.x), sy(s.y), big ? 7 : 4.5, 0);
  }
  ctx.textAlign = 'center';
  for (const l of LANDMARKS) {
    const lit = state.lit.has(l.id);
    ctx.fillStyle = lit ? '#ffb703' : '#6b7280';
    ctx.beginPath(); ctx.arc(sx(l.x), sy(l.y), big ? 9 : 6, 0, 7); ctx.fill();
    ctx.strokeStyle = '#fff8e6'; ctx.lineWidth = 2; ctx.stroke();
    if (big) {
      ctx.font = '600 16px Georgia, serif'; ctx.fillStyle = '#43331c';
      ctx.fillText((lit ? '✦ ' : '') + l.name, sx(l.x), sy(l.y) - 15);
    }
  }
  const q = LANDMARKS[state.quest];
  if (q) {
    ctx.strokeStyle = '#e0524d'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(sx(q.x), sy(q.y), (big ? 17 : 12) + Math.sin(view.t * 4) * 3, 0, 7); ctx.stroke();
  }
  ctx.fillStyle = '#1d4ed8';
  ctx.beginPath(); ctx.arc(sx(state.player.x), sy(state.player.y), big ? 8 : 5.5, 0, 7); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.restore();
  ctx.font = '600 14px Georgia, serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#43331c';
  ctx.fillText(big ? 'EMBERFALL VALE — the golden route' : 'Emberfall Vale', ox + 6, oy + h - 7);
}
