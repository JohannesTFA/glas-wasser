const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const startButton = document.getElementById('start-button');

const WIDTH = canvas.width;
const HEIGHT = canvas.height;
const GRAVITY = 1800;
const MOVE_SPEED = 260;
const JUMP_SPEED = 720;
const keys = new Set();

let state = 'ready';
let game = createGame();
let lastTime = 0;
let message = '';
let messageTimer = 0;

function createGame() {
  const solids = [
    { x: 0, y: 460, w: 720, h: 80, ground: true },
    { x: 800, y: 460, w: 700, h: 80, ground: true },
    { x: 1580, y: 460, w: 620, h: 80, ground: true },
    { x: 2260, y: 460, w: 940, h: 80, ground: true },
    { x: 260, y: 350, w: 220, h: 20 },
    { x: 520, y: 260, w: 180, h: 20 },
    { x: 900, y: 350, w: 240, h: 20 },
    { x: 1200, y: 260, w: 220, h: 20 },
    { x: 1660, y: 350, w: 220, h: 20 },
    { x: 1940, y: 260, w: 200, h: 20 },
    { x: 2350, y: 350, w: 240, h: 20 },
    { x: 2700, y: 260, w: 220, h: 20 }
  ];
  const gems = [
    { x: 350, y: 310, w: 22, h: 22, collected: false },
    { x: 600, y: 220, w: 22, h: 22, collected: false },
    { x: 1000, y: 310, w: 22, h: 22, collected: false },
    { x: 1300, y: 220, w: 22, h: 22, collected: false },
    { x: 1760, y: 310, w: 22, h: 22, collected: false },
    { x: 2800, y: 220, w: 22, h: 22, collected: false }
  ];
  return {
    width: 3200,
    solids,
    gems,
    totalGems: gems.length,
    collected: 0,
    score: 0,
    time: 0,
    cameraX: 0,
    player: {
      x: 80,
      y: 408,
      w: 34,
      h: 52,
      vx: 0,
      vy: 0,
      facing: 1,
      onGround: true,
      health: 3,
      invulnerable: 0,
      shootCooldown: 0
    },
    enemies: [
      { x: 420, y: 418, w: 38, h: 42, minX: 360, maxX: 680, vx: 80, alive: true },
      { x: 950, y: 308, w: 38, h: 42, minX: 920, maxX: 1110, vx: 60, alive: true },
      { x: 1700, y: 418, w: 38, h: 42, minX: 1620, maxX: 2140, vx: 90, alive: true },
      { x: 1980, y: 218, w: 38, h: 42, minX: 1950, maxX: 2120, vx: 70, alive: true },
      { x: 2400, y: 418, w: 38, h: 42, minX: 2300, maxX: 2850, vx: 100, alive: true },
      { x: 2750, y: 218, w: 38, h: 42, minX: 2720, maxX: 2900, vx: 80, alive: true }
    ],
    bullets: [],
    particles: [],
    exit: { x: 3090, y: 360, w: 64, h: 100 }
  };
}

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function startGame() {
  game = createGame();
  state = 'playing';
  keys.clear();
  showMessage('Sammle alle sechs Schätze und erreiche den Ausgang!');
  canvas.focus();
}

function showMessage(text) {
  message = text;
  messageTimer = 2.5;
}

function spawnParticles(x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    game.particles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 240,
      vy: -Math.random() * 220,
      life: 0.5 + Math.random() * 0.4,
      color,
      size: 3 + Math.random() * 4
    });
  }
}

function shoot() {
  const player = game.player;
  if (player.shootCooldown > 0) {
    return;
  }
  player.shootCooldown = 0.24;
  game.bullets.push({
    x: player.facing > 0 ? player.x + player.w : player.x - 14,
    y: player.y + 22,
    w: 14,
    h: 6,
    vx: player.facing * 760,
    life: 1.4,
    dead: false
  });
}

function damagePlayer(sourceX) {
  const player = game.player;
  if (player.invulnerable > 0 || state !== 'playing') {
    return;
  }
  player.health -= 1;
  player.invulnerable = 1.2;
  player.vy = -320;
  spawnParticles(player.x + player.w / 2, player.y + player.h / 2, '#f87171', 10);
  if (player.health <= 0) {
    state = 'lost';
  } else if (player.x < sourceX) {
    player.x -= 18;
  } else {
    player.x += 18;
  }
}

function updatePlayer(dt) {
  const player = game.player;
  player.invulnerable = Math.max(0, player.invulnerable - dt);
  player.shootCooldown = Math.max(0, player.shootCooldown - dt);

  let direction = 0;
  if (keys.has('ArrowLeft') || keys.has('KeyA')) {
    direction -= 1;
  }
  if (keys.has('ArrowRight') || keys.has('KeyD')) {
    direction += 1;
  }
  player.vx = direction * MOVE_SPEED;
  if (direction !== 0) {
    player.facing = direction;
  }
  if (keys.has('KeyX') || keys.has('KeyJ')) {
    shoot();
  }

  player.x += player.vx * dt;
  for (const solid of game.solids) {
    if (!overlaps(player, solid)) {
      continue;
    }
    if (player.vx > 0) {
      player.x = solid.x - player.w;
    } else if (player.vx < 0) {
      player.x = solid.x + solid.w;
    }
  }
  player.x = clamp(player.x, 0, game.width - player.w);

  player.vy += GRAVITY * dt;
  player.y += player.vy * dt;
  player.onGround = false;
  for (const solid of game.solids) {
    if (!overlaps(player, solid)) {
      continue;
    }
    if (player.vy > 0) {
      player.y = solid.y - player.h;
      player.vy = 0;
      player.onGround = true;
    } else if (player.vy < 0) {
      player.y = solid.y + solid.h;
      player.vy = 0;
    }
  }
}

function updateEnemies(dt) {
  const player = game.player;
  for (const enemy of game.enemies) {
    if (!enemy.alive) {
      continue;
    }
    enemy.x += enemy.vx * dt;
    if (enemy.x < enemy.minX) {
      enemy.x = enemy.minX;
      enemy.vx = Math.abs(enemy.vx);
    }
    if (enemy.x + enemy.w > enemy.maxX) {
      enemy.x = enemy.maxX - enemy.w;
      enemy.vx = -Math.abs(enemy.vx);
    }
    if (overlaps(player, enemy)) {
      damagePlayer(enemy.x + enemy.w / 2);
      if (state !== 'playing') {
        return;
      }
    }
  }
}

function updateBullets(dt) {
  for (const bullet of game.bullets) {
    bullet.x += bullet.vx * dt;
    bullet.life -= dt;
    if (bullet.life <= 0 || bullet.x < 0 || bullet.x > game.width) {
      bullet.dead = true;
      continue;
    }
    for (const solid of game.solids) {
      if (overlaps(bullet, solid)) {
        bullet.dead = true;
        break;
      }
    }
    if (bullet.dead) {
      continue;
    }
    for (const enemy of game.enemies) {
      if (!enemy.alive || !overlaps(bullet, enemy)) {
        continue;
      }
      enemy.alive = false;
      bullet.dead = true;
      game.score += 100;
      spawnParticles(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, '#a3e635', 14);
      break;
    }
  }
  game.bullets = game.bullets.filter((bullet) => !bullet.dead);
}

function collectGems() {
  const player = game.player;
  for (const gem of game.gems) {
    if (gem.collected || !overlaps(player, gem)) {
      continue;
    }
    gem.collected = true;
    game.collected += 1;
    game.score += 50;
    spawnParticles(gem.x + gem.w / 2, gem.y + gem.h / 2, '#fbbf24', 12);
  }
}

function checkExit() {
  if (!overlaps(game.player, game.exit)) {
    return;
  }
  if (game.collected < game.totalGems) {
    if (messageTimer <= 0) {
      showMessage(`Der Ausgang ist gesperrt. Noch ${game.totalGems - game.collected} Schätze!`);
    }
    return;
  }
  game.score += 500 + game.player.health * 100;
  state = 'won';
}

function updateParticles(dt) {
  for (const particle of game.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 500 * dt;
    particle.life -= dt;
  }
  game.particles = game.particles.filter((particle) => particle.life > 0);
}

function updateCamera(dt) {
  const target = clamp(game.player.x - WIDTH * 0.35, 0, game.width - WIDTH);
  game.cameraX += (target - game.cameraX) * Math.min(1, dt * 8);
}

function update(dt) {
  game.time += dt;
  updatePlayer(dt);
  if (game.player.y > HEIGHT + 120) {
    state = 'lost';
    return;
  }
  updateEnemies(dt);
  if (state !== 'playing') {
    return;
  }
  updateBullets(dt);
  collectGems();
  checkExit();
  updateParticles(dt);
  updateCamera(dt);
}

function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  gradient.addColorStop(0, '#111827');
  gradient.addColorStop(1, '#1f2937');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const offset = -((game.cameraX * 0.15) % 96);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.09)';
  ctx.lineWidth = 2;
  let row = 0;
  for (let y = 32; y < HEIGHT; y += 48) {
    for (let x = offset - 96; x < WIDTH + 96; x += 96) {
      ctx.strokeRect(x + (row % 2) * 48, y, 96, 48);
    }
    row += 1;
  }
}

function drawSolids() {
  for (const solid of game.solids) {
    ctx.fillStyle = solid.ground ? '#3f3f46' : '#52525b';
    ctx.fillRect(solid.x, solid.y, solid.w, solid.h);
    ctx.fillStyle = solid.ground ? '#78716c' : '#71717a';
    ctx.fillRect(solid.x, solid.y, solid.w, 6);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.lineWidth = 2;
    for (let x = solid.x + 48; x < solid.x + solid.w; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, solid.y + 6);
      ctx.lineTo(x, solid.y + solid.h);
      ctx.stroke();
    }
  }
}

function drawExit() {
  const exit = game.exit;
  const unlocked = game.collected === game.totalGems;
  ctx.fillStyle = unlocked ? '#15803d' : '#7f1d1d';
  ctx.fillRect(exit.x, exit.y, exit.w, exit.h);
  ctx.fillStyle = '#020617';
  ctx.fillRect(exit.x + 10, exit.y + 16, exit.w - 20, exit.h - 16);
  ctx.fillStyle = unlocked ? '#bbf7d0' : '#fca5a5';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(unlocked ? 'OFFEN' : 'GESPERRT', exit.x + exit.w / 2, exit.y - 12);
}

function drawGems() {
  for (const gem of game.gems) {
    if (gem.collected) {
      continue;
    }
    const centerX = gem.x + gem.w / 2;
    const centerY = gem.y + gem.h / 2 + Math.sin(game.time * 4 + gem.x) * 3;
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(centerX, centerY - 12);
    ctx.lineTo(centerX + 10, centerY);
    ctx.lineTo(centerX, centerY + 12);
    ctx.lineTo(centerX - 10, centerY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(centerX - 2, centerY - 6, 4, 8);
  }
}

function drawEnemies() {
  for (const enemy of game.enemies) {
    if (!enemy.alive) {
      continue;
    }
    ctx.fillStyle = '#65a30d';
    ctx.beginPath();
    ctx.arc(enemy.x + enemy.w / 2, enemy.y + 14, enemy.w / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(enemy.x, enemy.y + 14, enemy.w, enemy.h - 14);
    ctx.fillStyle = '#ecfccb';
    ctx.fillRect(enemy.x + 8, enemy.y + 16, 7, 7);
    ctx.fillRect(enemy.x + enemy.w - 15, enemy.y + 16, 7, 7);
    ctx.fillStyle = '#1a2e05';
    ctx.fillRect(enemy.x + 10, enemy.y + 18, 3, 3);
    ctx.fillRect(enemy.x + enemy.w - 13, enemy.y + 18, 3, 3);
  }
}

function drawPlayer() {
  const player = game.player;
  if (player.invulnerable > 0 && Math.floor(game.time * 12) % 2 === 0) {
    return;
  }
  const x = Math.round(player.x);
  const y = Math.round(player.y);
  const step = player.onGround && player.vx !== 0 ? Math.sin(game.time * 16) * 3 : 0;

  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(x + 5, y + 26, 24, 20);
  ctx.fillStyle = '#fcd34d';
  ctx.fillRect(x + 7, y + 8, 20, 18);
  ctx.fillStyle = '#92400e';
  ctx.fillRect(x + 2, y + 2, 30, 7);
  ctx.fillRect(x + 8, y - 4, 18, 7);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(player.facing > 0 ? x + 21 : x + 10, y + 14, 4, 4);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x + 6, y + 44 + step, 9, 8 - step);
  ctx.fillRect(x + 19, y + 44 - step, 9, 8 + step);
  ctx.fillStyle = '#475569';
  ctx.fillRect(player.facing > 0 ? x + 28 : x - 10, y + 24, 16, 6);
}

function drawBullets() {
  ctx.fillStyle = '#fef08a';
  for (const bullet of game.bullets) {
    ctx.fillRect(bullet.x, bullet.y, bullet.w, bullet.h);
  }
}

function drawParticles() {
  for (const particle of game.particles) {
    ctx.globalAlpha = clamp(particle.life * 2, 0, 1);
    ctx.fillStyle = particle.color;
    ctx.fillRect(particle.x, particle.y, particle.size, particle.size);
  }
  ctx.globalAlpha = 1;
}

function drawHud() {
  ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
  ctx.fillRect(16, 16, 570, 44);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 16px monospace';
  ctx.textAlign = 'left';
  const player = game.player;
  ctx.fillText(`HP ${player.health} | Schätze ${game.collected}/${game.totalGems} | Punkte ${game.score}`, 28, 44);
}

function drawMessage() {
  if (messageTimer <= 0 || state !== 'playing') {
    return;
  }
  ctx.font = 'bold 18px system-ui';
  ctx.textAlign = 'center';
  const width = ctx.measureText(message).width + 40;
  ctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
  ctx.fillRect(WIDTH / 2 - width / 2, 76, width, 44);
  ctx.fillStyle = '#fde68a';
  ctx.fillText(message, WIDTH / 2, 105);
}

function drawOverlay(title, subtitle, footer) {
  ctx.fillStyle = 'rgba(2, 6, 23, 0.8)';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 52px system-ui';
  ctx.fillText(title, WIDTH / 2, 220);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '24px system-ui';
  ctx.fillText(subtitle, WIDTH / 2, 268);
  ctx.fillStyle = '#fbbf24';
  ctx.font = '18px monospace';
  ctx.fillText(footer, WIDTH / 2, 322);
}

function draw() {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  drawBackground();
  ctx.save();
  ctx.translate(-Math.round(game.cameraX), 0);
  drawSolids();
  drawExit();
  drawGems();
  drawEnemies();
  drawBullets();
  drawPlayer();
  drawParticles();
  ctx.restore();
  drawHud();
  drawMessage();

  if (state === 'ready') {
    drawOverlay('RICK DANGEROUS', 'Mini Side-Scroller', 'Enter, Klick oder Button zum Starten');
  } else if (state === 'won') {
    drawOverlay('LEVEL GESCHAFFT!', `Punkte: ${game.score}`, 'R oder Enter für Neustart');
  } else if (state === 'lost') {
    drawOverlay('GAME OVER', `Punkte: ${game.score}`, 'R oder Enter für Neustart');
  }
}

const controlledKeys = new Set([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Space',
  'KeyA',
  'KeyD',
  'KeyW',
  'KeyX',
  'KeyJ',
  'KeyR',
  'Enter'
]);

document.addEventListener('keydown', (event) => {
  if (controlledKeys.has(event.code)) {
    event.preventDefault();
  }
  if (event.code === 'KeyR' || (event.code === 'Enter' && state !== 'playing')) {
    startGame();
    return;
  }
  if ((event.code === 'Space' || event.code === 'ArrowUp' || event.code === 'KeyW') && state === 'ready') {
    startGame();
    return;
  }
  if ((event.code === 'Space' || event.code === 'ArrowUp' || event.code === 'KeyW') && !event.repeat && state === 'playing' && game.player.onGround) {
    game.player.vy = -JUMP_SPEED;
    game.player.onGround = false;
  }
  keys.add(event.code);
});

document.addEventListener('keyup', (event) => {
  keys.delete(event.code);
});

window.addEventListener('blur', () => keys.clear());
canvas.addEventListener('pointerdown', () => {
  if (state !== 'playing') {
    startGame();
  } else {
    canvas.focus();
  }
});
startButton.addEventListener('click', startGame);

function frame(timestamp) {
  const dt = lastTime ? Math.min((timestamp - lastTime) / 1000, 0.033) : 0;
  lastTime = timestamp;
  messageTimer = Math.max(0, messageTimer - dt);
  if (state === 'playing') {
    update(dt);
  }
  draw();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
