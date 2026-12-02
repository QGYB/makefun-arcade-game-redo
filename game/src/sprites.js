import { DANGER, LIME, MINT, PAPER, PESTS, TAU, UPGRADES } from './config.js';

export function circle(ctx, x, y, radius, fill, stroke, width = 1) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}

export function polygon(ctx, points, fill, stroke, width = 1) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}

function ellipse(ctx, x, y, rx, ry, angle, fill, stroke) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, angle, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

export function petals(ctx, count, radius, fill, outline) {
  ctx.save();
  for (let i = 0; i < count; i++) {
    ellipse(ctx, radius * 0.58, 0, radius * 0.55, radius * 0.24, 0, fill, outline);
    ctx.rotate(TAU / count);
  }
  ctx.restore();
}

export function keeper(ctx, player, time) {
  ctx.save();
  ctx.translate(player.x, player.y);
  circle(ctx, 0, 0, 25, '#0c3b3b', '#438579');
  if (player.shield || player.guard > 0) {
    circle(ctx, 0, 0, 32 + Math.sin(time * 15) * 2, null, player.shield ? '#adb7ff' : '#fbced7', 2);
  }
  ctx.rotate(player.angle);
  for (const side of [-1, 1]) {
    polygon(ctx, [[10, side * 5], [-18, side * 19], [-13, side * 8], [-24, side * 4]],
      '#15635d', MINT, 2);
    polygon(ctx, [[4, side * 6], [-14, side * 14], [-8, side * 5]], '#55d0b2');
  }
  polygon(ctx, [[29, 0], [10, 10], [-11, 9], [-17, 0], [-11, -9], [10, -10]], '#265d63', MINT, 2);
  polygon(ctx, [[21, 0], [1, 6], [-8, 0], [1, -6]], PAPER);
  circle(ctx, -11, 0, 2.7, LIME);
  ctx.restore();
}

export function pestSprite(ctx, pest, time) {
  const spec = PESTS[pest.kind];
  const ink = pest.flash > 0 ? PAPER : spec.color;
  const dark = pest.kind === 'husk' || pest.kind === 'grub' ? '#30355c' : '#53263e';
  ctx.save();
  ctx.translate(pest.x, pest.y);
  ctx.rotate(pest.angle);
  const scale = pest.radius / 20;
  ctx.scale(scale, scale);
  ctx.globalAlpha *= pest.warmup > 0 ? 0.46 + 0.17 * Math.sin(time * 25) : 1;

  if (pest.kind === 'orchid' || pest.kind === 'queen') {
    ctx.save();
    ctx.rotate(time * (pest.kind === 'queen' ? 0.6 : -0.85));
    petals(ctx, pest.kind === 'queen' ? 9 : 5, 19, dark, ink);
    petals(ctx, pest.kind === 'queen' ? 9 : 5, 12, ink);
    ctx.restore();
    circle(ctx, 0, 0, 8, '#241728', ink, 1.4);
    ellipse(ctx, 1, 0, 5, 2.9, 0, PAPER);
    circle(ctx, 3, 0, 1.7, '#352134');
  } else if (pest.kind === 'hornet') {
    for (const side of [-1, 1]) {
      ellipse(ctx, -5, side * 12, 17, 5, -side * (0.48 + Math.sin(time * 26) * 0.13), '#60452f', ink);
    }
    polygon(ctx, [[25, 0], [1, 9], [-18, 6], [-22, 0], [-18, -6], [1, -9]], '#735133', ink, 2);
    polygon(ctx, [[19, 0], [1, 5], [-4, 0], [1, -5]], ink);
    circle(ctx, 13, 0, 2.5, PAPER);
  } else {
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const bend = side * (12 + Math.sin(time * 23 + i * 2) * 3);
        polygon(ctx, [[8 - i * 7, side * 6], [3 - i * 7, bend + side * 6],
          [-7 - i * 7, bend + side * 3], [-2 - i * 7, bend]], ink);
      }
    }
    polygon(ctx, [[19, 0], [8, 9], [-6, 12], [-19, 5], [-19, -5], [-6, -12], [8, -9]], dark, ink, 2);
    polygon(ctx, [[5, 0], [-4, 8], [-14, 4], [-14, -4], [-4, -8]], ink);
    circle(ctx, 9, 0, 3.1, PAPER);
    if (pest.kind === 'husk') {
      polygon(ctx, [[-11, -7], [-3, -1], [-8, 2], [4, 9], [-1, 2], [4, -1]], '#252239');
    }
  }
  ctx.restore();
}

export function drawSeed(ctx, seed, time) {
  ctx.save();
  ctx.translate(seed.x, seed.y);
  ctx.globalAlpha = Math.min(1, seed.life * 2);
  const pulse = 0.5 + Math.sin(time * 9 + seed.x) * 0.5;
  circle(ctx, 0, 0, 18 + pulse * 5, '#cfff5618', '#a7d74465');
  ctx.rotate(time * 1.7);
  petals(ctx, 4, 10, seed.fuse === null ? '#556e26' : PAPER, LIME);
  circle(ctx, 0, 0, 4.4, PAPER);
  ctx.restore();
}

export function drawUpgrade(ctx, drop, time) {
  const { color } = UPGRADES[drop.kind];
  const y = drop.y + Math.sin(time * 7) * 4;
  circle(ctx, drop.x, y, 21, '#102733', color, 2);
  circle(ctx, drop.x, y, 25, null, color + '63');
  ctx.save();
  ctx.translate(drop.x, y);
  if (drop.kind === 'shell') {
    polygon(ctx, [[-9, -7], [0, -11], [9, -7], [7, 5], [0, 11], [-7, 5]], color);
  } else if (drop.kind === 'rush') {
    polygon(ctx, [[2, -12], [-9, 2], [-1, 2], [-3, 12], [10, -3], [1, -3]], color);
  } else {
    polygon(ctx, [[-11, 7], [-8, -7], [0, 1], [8, -7], [11, 7]], color);
  }
  ctx.restore();
}

export function thornSprite(ctx, thorn) {
  ctx.save();
  ctx.translate(thorn.x, thorn.y);
  ctx.rotate(thorn.angle);
  polygon(ctx, [[10, 0], [-1, 5], [-17, 0], [-1, -5]], '#9a294f', DANGER, 1.6);
  polygon(ctx, [[6, 0], [-2, 2.5], [-7, 0], [-2, -2.5]], '#fff0d8');
  ctx.restore();
}
