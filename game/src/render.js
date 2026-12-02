import { ARENA, CHAIN_TIME, DANGER, HEIGHT, INK, LIME, MINT, PAPER, TAU, UPGRADES, WIDTH, clamp } from './config.js';
import { circle, drawSeed, drawUpgrade, keeper, petals, pestSprite, thornSprite } from './sprites.js';
import { multiplier } from './world.js';

const MUTED = '#a0b9b2';
const RULE = '#3b5955';
const PANEL = '#132028';
const DISPLAY = 'Impact, "Arial Black", system-ui, sans-serif';
const MONO = '"Courier New", monospace';

function type(ctx, value, x, y, size, color = PAPER, face = MONO, align = 'left') {
  ctx.font = '900 ' + size + 'px ' + face;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

function line(ctx, x1, y1, x2, y2, color, width = 1) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

const digits = (value, count = 2) => String(value).padStart(count, '0');

function cabinet(ctx) {
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = LIME;
  ctx.fillRect(32, 23, 38, 36);
  ctx.save();
  ctx.translate(51, 41);
  ctx.rotate(Math.PI / 4);
  petals(ctx, 4, 12, INK);
  circle(ctx, 0, 0, 3, LIME);
  ctx.restore();
  type(ctx, 'ARCBLOOM', 84, 55, 41, PAPER, DISPLAY);
  type(ctx, 'GREENHOUSE DEFENSE', 33, 91, 16, MUTED);
  line(ctx, 32, 109, 1248, 109, RULE);
  line(ctx, 32, 747, 1248, 747, RULE);
  type(ctx, 'WASD / ARROWS  MOVE', 33, 778, 17, MUTED);
  type(ctx, 'MOUSE  AIM  /  HOLD CLICK  FIRE', 314, 778, 17, MUTED);
  type(ctx, 'R  RESTART   P  PAUSE   M  SOUND', 1248, 778, 17, MUTED, MONO, 'right');
}

function paintGreenhouse(ctx) {
  const { left, right, top, bottom } = ARENA;
  const floor = ctx.createRadialGradient(505, 420, 10, 505, 420, 650);
  floor.addColorStop(0, '#23493f');
  floor.addColorStop(0.58, '#17352f');
  floor.addColorStop(1, '#101c24');
  ctx.fillStyle = floor;
  ctx.fillRect(left, top, right - left, bottom - top);
  ctx.save();
  ctx.beginPath();
  ctx.rect(left, top, right - left, bottom - top);
  ctx.clip();
  for (let x = left + 16; x < right; x += 24) {
    line(ctx, x, top, x, bottom, (x - left - 16) % 96 === 0 ? '#9fe3b924' : '#9fe3b90b');
  }
  for (let y = top + 12; y < bottom; y += 24) {
    line(ctx, left, y, right, y, (y - top - 12) % 96 === 0 ? '#9fe3b924' : '#9fe3b90b');
  }
  circle(ctx, 509, 426, 235, null, '#91d6af28', 2);
  circle(ctx, 509, 426, 182, null, '#91d6af22');
  circle(ctx, 509, 426, 68, null, '#91d6af35');
  for (let i = 0; i < 48; i++) {
    const angle = i * TAU / 48;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const length = i % 6 === 0 ? 13 : 5;
    line(ctx, 509 + dx * 235, 426 + dy * 235, 509 + dx * (235 + length), 426 + dy * (235 + length), '#91d6af4d');
  }
  ctx.save();
  ctx.translate(509, 426);
  ctx.rotate(Math.PI / 6);
  petals(ctx, 6, 62, '#76bda50e', '#76bda521');
  ctx.restore();
  for (const x of [left + 12, right - 12]) {
    for (let y = top + 32; y < bottom - 15; y += 36) {
      ctx.fillStyle = '#72bba62e';
      ctx.fillRect(x - 3, y, 6, 17);
    }
  }
  for (const y of [top + 10, bottom - 10]) {
    for (const x of [left + 100, 509, right - 100]) {
      line(ctx, x - 34, y, x + 34, y, '#75ba9b60', 2);
      for (let tick = -29; tick <= 29; tick += 7) {
        line(ctx, x + tick, y - 4, x + tick + 4, y + 4, '#75ba9b42');
      }
    }
  }
  for (const x of [186, 827]) {
    for (const y of [236, 615]) {
      circle(ctx, x, y, 47, '#122e29', '#6fbca447', 2);
      circle(ctx, x, y, 39, null, '#6fbca465');
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(x + y);
      petals(ctx, 7, 24, '#265044', '#57907a');
      circle(ctx, 0, 0, 6, '#7ea773');
      ctx.restore();
    }
  }
  ctx.restore();
  ctx.strokeStyle = '#628b7c';
  ctx.lineWidth = 2;
  ctx.strokeRect(left, top, right - left, bottom - top);
}

function hud(ctx, world, best) {
  type(ctx, 'SCORE', 402, 42, 19, MINT);
  type(ctx, digits(world.score, 7), 397, 88, 50, PAPER, DISPLAY);
  type(ctx, 'WAVE', 745, 42, 19, MINT);
  type(ctx, digits(world.wave), 743, 88, 50, PAPER, DISPLAY);
  type(ctx, 'LIVES', 1248, 42, 19, MINT, MONO, 'right');
  for (let i = 0; i < 3; i++) {
    drawSeed(ctx, { x: 1098 + i * 43, y: 74, life: 1, fuse: null }, 0);
    if (i >= world.lives) circle(ctx, 1098 + i * 43, 74, 23, '#0a1016d9', RULE);
  }
  type(ctx, String(world.lives), 1248, 86, 36, PAPER, DISPLAY, 'right');

  ctx.fillStyle = PANEL;
  ctx.fillRect(1008, 126, 240, 601);
  ctx.strokeStyle = RULE;
  ctx.lineWidth = 1;
  ctx.strokeRect(1008.5, 126.5, 239, 600);
  type(ctx, 'COMBO', 1027, 163, 20, MINT);
  type(ctx, multiplier(world) + '×', 1025, 251, 100, LIME, DISPLAY);
  type(ctx, world.streak + ' KILL CHAIN', 1027, 283, 18, PAPER);
  ctx.fillStyle = '#30463c';
  ctx.fillRect(1027, 300, 202, 9);
  ctx.fillStyle = LIME;
  ctx.fillRect(1027, 300, 202 * world.chainTime / CHAIN_TIME, 9);
  line(ctx, 1027, 334, 1229, 334, RULE);
  const remaining = world.enemies.length + world.pending;
  type(ctx, 'PESTS', 1027, 369, 18, MINT);
  type(ctx, digits(remaining), 1027, 421, 56, PAPER, DISPLAY);
  type(ctx, 'BLOOMS', 1135, 369, 18, LIME);
  type(ctx, digits(world.blooms), 1134, 421, 56, PAPER, DISPLAY);
  line(ctx, 1027, 449, 1229, 449, RULE);
  const power = world.player.weapon && UPGRADES[world.player.weapon];
  type(ctx, 'GEAR', 1027, 481, 18, MINT);
  type(ctx, power ? power.name.toUpperCase() : 'STANDARD BOLT', 1027, 509, 18, power ? power.color : PAPER);
  type(ctx, world.player.shield ? 'SHIELD READY' : power ? Math.ceil(world.player.boost) + 's REMAINING' : '', 1027, 534, 16, MUTED);
  line(ctx, 1027, 554, 1229, 554, RULE);
  type(ctx, 'SHOOT SEEDS', 1027, 586, 20, LIME);
  type(ctx, 'Chain nearby', 1027, 613, 17, PAPER);
  type(ctx, 'blooms for points.', 1027, 635, 17, PAPER);
  type(ctx, 'BEST  ' + digits(best, 7), 1027, 700, 20, MUTED);
}

function drawAttackTell(ctx, pest) {
  if (pest.warmup > 0) {
    circle(ctx, pest.x, pest.y, pest.radius + 9 + pest.warmup * 15, null, '#ffaf8295', 2);
  } else if (pest.kind === 'hornet' && pest.winding) {
    const dx = Math.cos(pest.angle);
    const dy = Math.sin(pest.angle);
    ctx.setLineDash([7, 6]);
    line(ctx, pest.x, pest.y, pest.x + dx * 233, pest.y + dy * 233, '#ffd07eb5', 3);
    ctx.setLineDash([]);
  }
}

function drawBlast(ctx, ring) {
  const progress = 1 - ring.life / 0.55;
  ctx.save();
  ctx.translate(ring.x, ring.y);
  ctx.rotate(progress * 0.38);
  ctx.globalAlpha = clamp(ring.life * 1.6, 0, 0.86);
  const radius = ring.max * (0.28 + 0.72 * Math.sqrt(progress));
  const light = ctx.createRadialGradient(0, 0, 1, 0, 0, radius);
  light.addColorStop(0, ring.color + 'db');
  light.addColorStop(0.29, ring.color + '49');
  light.addColorStop(1, ring.color + '12');
  circle(ctx, 0, 0, radius, light, ring.color, 3);
  petals(ctx, 8, radius * 0.85, ring.color + '24', ring.color + 'bb');
  circle(ctx, 0, 0, radius * 0.26, null, ring.color, 2);
  for (let i = 0; i < 12; i++) {
    const angle = i * TAU / 12;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    line(ctx, dx * (radius + 4), dy * (radius + 4), dx * (radius + 12), dy * (radius + 12), ring.color, 2);
  }
  ctx.restore();
}

function playfield(ctx, world, aim, animatedTime) {
  const { left, right, top, bottom } = ARENA;
  ctx.save();
  ctx.beginPath();
  ctx.rect(left + 1, top + 1, right - left - 2, bottom - top - 2);
  ctx.clip();
  ctx.translate(Math.sin(world.time * 89) * world.shake * 0.45, Math.cos(world.time * 113) * world.shake * 0.35);
  for (const pest of world.enemies) drawAttackTell(ctx, pest);
  for (const ring of world.rings) drawBlast(ctx, ring);
  for (const seed of world.seeds) drawSeed(ctx, seed, animatedTime);
  for (const drop of world.drops) drawUpgrade(ctx, drop, animatedTime);
  for (const pest of world.enemies) pestSprite(ctx, pest, animatedTime);
  for (const thorn of world.thorns) thornSprite(ctx, thorn);
  for (const bolt of world.bolts) {
    line(ctx, bolt.x - bolt.vx * 0.034, bolt.y - bolt.vy * 0.034, bolt.x, bolt.y, '#53efd55e', 8);
    line(ctx, bolt.x - bolt.vx * 0.024, bolt.y - bolt.vy * 0.024, bolt.x, bolt.y, MINT, 3);
    circle(ctx, bolt.x, bolt.y, 3.2, PAPER);
  }
  for (const spark of world.particles) {
    ctx.globalAlpha = Math.min(1, spark.life * 5);
    ctx.fillStyle = spark.color;
    ctx.fillRect(spark.x, spark.y, spark.size + 1, spark.size);
  }
  ctx.globalAlpha = 1;
  keeper(ctx, world.player, animatedTime);
  for (const tag of world.labels) {
    ctx.globalAlpha = Math.min(1, tag.life * 3);
    ctx.font = '900 19px ' + MONO;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK;
    ctx.strokeText(tag.text, tag.x, tag.y);
    ctx.fillStyle = tag.color;
    ctx.fillText(tag.text, tag.x, tag.y);
  }
  ctx.globalAlpha = 1;
  if (aim) {
    circle(ctx, aim.x, aim.y, 13, null, PAPER, 1.5);
    for (let n = 0; n < 4; n++) {
      const dx = Math.cos(n * TAU / 4);
      const dy = Math.sin(n * TAU / 4);
      line(ctx, aim.x + dx * 9, aim.y + dy * 9, aim.x + dx * 18, aim.y + dy * 18, PAPER, 2);
    }
  }
  if (world.damage > 0) {
    ctx.strokeStyle = '#ff6689' + Math.round(world.damage * 190).toString(16).padStart(2, '0');
    ctx.lineWidth = 8;
    ctx.strokeRect(left + 5, top + 5, right - left - 10, bottom - top - 10);
  }
  ctx.restore();

  const boss = world.enemies.find(pest => pest.kind === 'queen');
  if (boss) {
    ctx.fillStyle = '#130e1c';
    ctx.fillRect(53, 674, 363, 37);
    type(ctx, 'CROWN ORCHID', 66, 699, 16, '#ffc3e2');
    ctx.fillStyle = '#5c2c50';
    ctx.fillRect(202, 689, 200, 8);
    ctx.fillStyle = '#ff86ca';
    ctx.fillRect(202, 689, 200 * boss.hp / boss.maxHp, 8);
  } else if (world.breakTime > 0) {
    type(ctx, 'WAVE CLEAR  +' + world.wave * 250, 508, 390, 36, LIME, DISPLAY, 'center');
  }
  if (world.damage > 0 && world.lives > 0) {
    ctx.fillStyle = '#351c2c';
    ctx.fillRect(278, 140, 460, 34);
    type(ctx, 'LIFE LOST  /  ' + world.cause.toUpperCase(), 508, 163, 18, '#ffd3dc', MONO, 'center');
  }
}

function modal(ctx, screen, world, time) {
  ctx.fillStyle = '#080f16b5';
  ctx.fillRect(ARENA.left + 1, ARENA.top + 1, ARENA.right - ARENA.left - 2, ARENA.bottom - ARENA.top - 2);
  const title = screen === 'title';
  const over = screen === 'over';
  const left = 122;
  const top = 188;
  const width = 774;
  const height = 473;
  ctx.fillStyle = '#111e25';
  ctx.fillRect(left, top, width, height);
  ctx.strokeStyle = over ? DANGER : '#567f70';
  ctx.lineWidth = 2;
  ctx.strokeRect(left, top, width, height);
  ctx.fillStyle = over ? DANGER : LIME;
  ctx.fillRect(left, top, width, 5);

  if (title) {
    ctx.save();
    ctx.translate(746, 370);
    for (let radius = 29; radius < 124; radius += 23) circle(ctx, 0, 0, radius, null, '#426f61');
    ctx.rotate(time * 0.19 + 0.3);
    petals(ctx, 8, 87, '#345c48', MINT);
    ctx.rotate(0.4);
    petals(ctx, 8, 53, '#688348', LIME);
    circle(ctx, 0, 0, 27, '#28493d', LIME, 2);
    circle(ctx, 0, 0, 15, PAPER);
    circle(ctx, 0, 0, 8, '#406655');
    ctx.restore();
    type(ctx, 'GREENHOUSE DEFENSE', 156, 246, 22, MINT);
    type(ctx, 'ARCBLOOM', 152, 351, 76, PAPER, DISPLAY);
    type(ctx, 'Shoot pests. Burst their seeds.', 157, 408, 23);
    type(ctx, 'Link blooms before the combo fades.', 157, 445, 20, MUTED);
    line(ctx, 157, 489, 858, 489, RULE);
    type(ctx, 'WASD / ARROWS', 157, 529, 20, MINT);
    type(ctx, 'MOVE', 157, 554, 18, PAPER);
    type(ctx, 'MOUSE + HOLD CLICK', 497, 529, 20, MINT);
    type(ctx, 'AIM & FIRE', 497, 554, 18, PAPER);
  } else if (over) {
    type(ctx, 'GAME OVER', 509, 290, 80, '#ffabc0', DISPLAY, 'center');
    type(ctx, 'FINAL SCORE', 509, 334, 22, MINT, MONO, 'center');
    type(ctx, digits(world.score, 7), 509, 424, 83, PAPER, DISPLAY, 'center');
    line(ctx, 205, 453, 812, 453, RULE);
    type(ctx, 'WAVE ' + digits(world.wave) + '     BEST COMBO ' + world.bestChain + '×     BLOOMS ' + world.blooms,
      509, 494, 21, PAPER, MONO, 'center');
    type(ctx, 'LAST HIT  /  ' + world.cause.toUpperCase(), 509, 540, 21, '#ffabc0', MONO, 'center');
  } else {
    type(ctx, 'PAUSED', 509, 365, 85, PAPER, DISPLAY, 'center');
    type(ctx, 'The greenhouse is on hold.', 509, 438, 23, MINT, MONO, 'center');
  }

  ctx.fillStyle = LIME;
  ctx.fillRect(226, 582, 566, 52);
  type(ctx, title ? 'CLICK / SPACE TO START' : over ? 'CLICK / R TO RESTART' : 'CLICK / P TO RESUME',
    509, 616, 24, INK, MONO, 'center');
}

export function createCabinet(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const backdrop = document.createElement('canvas');
  backdrop.width = WIDTH;
  backdrop.height = HEIGHT;
  const background = backdrop.getContext('2d');
  cabinet(background);
  paintGreenhouse(background);
  return (world, screen, best, aim, time = world.time) => {
    ctx.drawImage(backdrop, 0, 0);
    playfield(ctx, world, screen === 'play' ? aim : null, time);
    hud(ctx, world, best);
    if (screen !== 'play') modal(ctx, screen, world, time);
  };
}
