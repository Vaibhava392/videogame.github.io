// =======================================================
// CANVAS SETUP
// =======================================================
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const startBtn = document.getElementById("startBtn");
const restartBtn = document.getElementById("restartBtn");

// =======================================================
// IMAGES
// =======================================================
const spriteRight = new Image();
spriteRight.src = "8704c3b4-3be3-4a2a-99be-28a846a0fe67.sketchpad.png";

const spriteLeft = new Image();
spriteLeft.src = "8704c3b4-3be3-4a2a-99be-28a846a0fe67.sketchpad - Copy.png";

const enemyImg = new Image();
enemyImg.src = "Enemy.png";

// =======================================================
// CAMERA
// =======================================================
let cameraX = 0;
const LEVEL_WIDTH = 2000; // Extended level

// =======================================================
// GAME STATE
// =======================================================
let running = false;
let lastTimestamp = null;
let lasers = [];
let enemies = [];
let score = 0;
let gameWon = false;

// =======================================================
// GOAL OBJECT
// =======================================================
const goal = {
  x: 1850,
  y: 300,
  width: 50,
  height: 60
};

// =======================================================
// PLAYER
// =======================================================
const player = {
  x: 80,
  y: 260,
  width: 60,
  height: 100,
  vx: 0,
  vy: 0,
  facing: "right",
  sprite: spriteRight,
  health: 100,
  maxHealth: 100,
  onGround: false,
  coyoteTime: 0,
  jumpBuffer: 0
};

const gravity = 1400;
const moveSpeed = 200;
const jumpPower = -650;
const COYOTE_TIME = 0.15;
const JUMP_BUFFER = 0.15;

// =======================================================
// PLATFORMS (WIDER + MORE VARIETY)
// =======================================================
const platforms = [
  { x: 0, y: 360, width: 2000, height: 40 },
  { x: 200, y: 300, width: 160, height: 12 },
  { x: 420, y: 260, width: 160, height: 12 },
  { x: 640, y: 220, width: 160, height: 12 },
  { x: 860, y: 280, width: 160, height: 12 },
  { x: 1080, y: 240, width: 160, height: 12 },
  { x: 1300, y: 200, width: 160, height: 12 },
  { x: 1500, y: 260, width: 160, height: 12 },
  { x: 1700, y: 220, width: 160, height: 12 }
];

// =======================================================
// LASER CLASS
// =======================================================
class Laser {
  constructor(x, y, vx, owner) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.width = 6;
    this.height = 16;
    this.owner = owner;
  }

  update(dt) {
    this.x += this.vx * dt;
  }

  draw() {
    ctx.fillStyle = this.owner === "player" ? "red" : "orange";
    ctx.fillRect(this.x, this.y, this.width, this.height);
  }
}

// =======================================================
// ENEMY CLASS
// =======================================================
class Enemy {
  constructor(x, y, left, right) {
    this.x = x;
    this.y = y;
    this.width = 80;
    this.height = 90;
    this.vx = 100;
    this.left = left;
    this.right = right;
    this.health = 40;
    this.maxHealth = 40;
    this.shootTimer = 0;
  }

  update(dt) {
    this.x += this.vx * dt;
    if (this.x < this.left || this.x + this.width > this.right) {
      this.vx *= -1;
    }

    this.shootTimer += dt;
    if (this.shootTimer >= 1.8 && isInCameraView(this)) {
      this.shootTimer = 0;
      spawnEnemyLaser(this);
    }
  }

  draw() {
    ctx.drawImage(enemyImg, this.x, this.y, this.width, this.height);

    ctx.fillStyle = "red";
    ctx.fillRect(this.x, this.y - 6, this.width, 4);
    ctx.fillStyle = "lime";
    ctx.fillRect(
      this.x,
      this.y - 6,
      this.width * (this.health / this.maxHealth),
      4
    );
  }
}

// =======================================================
// INPUT
// =======================================================
let canShoot = true;

document.addEventListener("keydown", e => {
  if (!running) return;

  if (e.key === "ArrowRight") {
    player.vx = moveSpeed;
    player.facing = "right";
    player.sprite = spriteRight;
  }

  if (e.key === "ArrowLeft") {
    player.vx = -moveSpeed;
    player.facing = "left";
    player.sprite = spriteLeft;
  }

  if (e.key === "ArrowUp") {
    player.jumpBuffer = JUMP_BUFFER;
  }

  if ((e.key === " " || e.code === "Space") && canShoot) {
    shootPlayerLaser();
  }
});

document.addEventListener("keyup", e => {
  if (e.key === "ArrowRight" && player.vx > 0) player.vx = 0;
  if (e.key === "ArrowLeft" && player.vx < 0) player.vx = 0;
});

// =======================================================
// SHOOTING
// =======================================================
function shootPlayerLaser() {
  canShoot = false;
  const dir = player.facing === "right" ? 1 : -1;

  lasers.push(
    new Laser(
      player.x + (dir === 1 ? player.width : -6),
      player.y + player.height / 2,
      300 * dir,
      "player"
    )
  );

  setTimeout(() => (canShoot = true), 350);
}

function spawnEnemyLaser(e) {
  const dir = player.x < e.x ? -1 : 1;
  lasers.push(
    new Laser(
      e.x + e.width / 2,
      e.y + e.height / 2,
      250 * dir,
      "enemy"
    )
  );
}

// =======================================================
// START / RESTART
// =======================================================
startBtn.onclick = startGame;
restartBtn.onclick = () => location.reload();

function startGame() {
  if (running) return;

  running = true;
  gameWon = false;
  lastTimestamp = null;
  lasers = [];
  enemies = [];
  score = 0;

  player.x = 80;
  player.y = 260;
  player.vx = 0;
  player.vy = 0;
  player.health = player.maxHealth;

  enemies.push(new Enemy(420, 170, 400, 560));
  enemies.push(new Enemy(900, 130, 880, 1040));
  enemies.push(new Enemy(1400, 180, 1380, 1540));

  requestAnimationFrame(loop);
}

// =======================================================
// GAME LOOP
// =======================================================
function loop(t) {
  if (!running) return;

  if (!lastTimestamp) lastTimestamp = t;
  const dt = (t - lastTimestamp) / 1000;
  lastTimestamp = t;

  update(dt);
  draw();

  requestAnimationFrame(loop);
}

// =======================================================
// UPDATE
// =======================================================
function update(dt) {
  player.vy += gravity * dt;
  player.x += player.vx * dt;

  let nextY = player.y + player.vy * dt;

  player.coyoteTime -= dt;
  player.jumpBuffer -= dt;

  let grounded = false;
  for (let p of platforms) {
    if (
      player.x + player.width > p.x &&
      player.x < p.x + p.width &&
      player.y + player.height <= p.y &&
      nextY + player.height >= p.y
    ) {
      nextY = p.y - player.height;
      player.vy = 0;
      grounded = true;
    }
  }

  if (grounded) {
    player.onGround = true;
    player.coyoteTime = COYOTE_TIME;
  }

  if (player.jumpBuffer > 0 && player.coyoteTime > 0) {
    player.vy = jumpPower;
    player.jumpBuffer = 0;
    player.coyoteTime = 0;
  }

  player.y = nextY;

  // CAMERA
  cameraX = player.x + player.width / 2 - canvas.width / 2;
  cameraX = Math.max(0, Math.min(cameraX, LEVEL_WIDTH - canvas.width));

  // CHECK GOAL
  if (overlap(player, goal)) {
    gameWon = true;
    running = false;
  }
// Update Lasers
  lasers.forEach((l, index) => {
    l.update(dt);

    // Optional: Remove lasers that go off-screen to save memory
    if (l.x < cameraX - 100 || l.x > cameraX + canvas.width + 100) {
      lasers.splice(index, 1);
    }
  });

  enemies.forEach(e => e.update(dt));
}

// =======================================================
// DRAW
// =======================================================
function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#87CEEB";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.translate(-cameraX, 0);

  // Platforms
  ctx.fillStyle = "green";
  platforms.forEach(p =>
    ctx.fillRect(p.x, p.y, p.width, p.height)
  );

  // Goal (Finish Flag)
  ctx.fillStyle = "gold";
  ctx.fillRect(goal.x, goal.y, goal.width, goal.height);

  lasers.forEach(l => l.draw());
  enemies.forEach(e => e.draw());

  ctx.drawImage(player.sprite, player.x, player.y, player.width, player.height);

  ctx.restore();

  // UI
  ctx.fillStyle = "black";
  ctx.fillText(`Score: ${score}`, 20, 20);

  ctx.fillStyle = "red";
  ctx.fillRect(20, 30, 200, 10);
  ctx.fillStyle = "lime";
  ctx.fillRect(20, 30, 200 * (player.health / player.maxHealth), 10);

  if (gameWon) {
    ctx.fillStyle = "black";
    ctx.font = "40px Arial";
    ctx.fillText("YOU WIN!", canvas.width / 2 - 100, canvas.height / 2);
  }
}

// =======================================================
// HELPERS
// =======================================================
function overlap(a, b) {
  return !(
    a.x + a.width < b.x ||
    a.x > b.x + b.width ||
    a.y + a.height < b.y ||
    a.y > b.y + b.height
  );
}

function isInCameraView(entity) {
  return (
    entity.x + entity.width > cameraX &&
    entity.x < cameraX + canvas.width
  );
}