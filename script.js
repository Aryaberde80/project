const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const bestEl = document.getElementById('best');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlayTitle');
const overlayText = document.getElementById('overlayText');

const GAME_WIDTH = 420;
const GAME_HEIGHT = 640;
const GROUND_Y = 560;
const PIPE_WIDTH = 72;
const PIPE_GAP = 168;
const PIPE_SPEED = 3;

let bird;
let pipes = [];
let score = 0;
let bestScore = Number(localStorage.getItem('flappy-best') || 0);
let gameState = 'ready';
let pipeTimer = 0;
let lastTimestamp = 0;
let flashAlpha = 0;

bestEl.textContent = bestScore;

function makeBird() {
  return {
    x: 110,
    y: 250,
    r: 18,
    velocity: 0,
    gravity: 0.44,
    flapForce: -8.5,
    rotation: 0,
  };
}

function resetGame() {
  bird = makeBird();
  pipes = [];
  score = 0;
  pipeTimer = 0;
  flashAlpha = 0;
  scoreEl.textContent = '0';
}

function showOverlay(title, text) {
  overlayTitle.textContent = title;
  overlayText.textContent = text;
  overlay.classList.remove('hidden');
}

function hideOverlay() {
  overlay.classList.add('hidden');
}

function startGame() {
  if (gameState === 'ready') {
    gameState = 'playing';
    hideOverlay();
  }
}

function flap() {
  if (gameState === 'ready') {
    gameState = 'playing';
    hideOverlay();
  }

  if (gameState === 'playing') {
    bird.velocity = bird.flapForce;
  } else if (gameState === 'over') {
    resetGame();
    gameState = 'playing';
    hideOverlay();
    bird.velocity = bird.flapForce;
  }
}

function spawnPipe() {
  const minTop = 100;
  const maxTop = GROUND_Y - 170 - PIPE_GAP;
  const topHeight = minTop + Math.random() * (maxTop - minTop);

  pipes.push({
    x: GAME_WIDTH + 30,
    width: PIPE_WIDTH,
    topHeight,
    gap: PIPE_GAP,
    scored: false,
  });
}

function hitPipe(pipe) {
  const birdLeft = bird.x - bird.r;
  const birdRight = bird.x + bird.r;
  const birdTop = bird.y - bird.r;
  const birdBottom = bird.y + bird.r;

  const pipeLeft = pipe.x;
  const pipeRight = pipe.x + pipe.width;
  const pipeTopBottom = pipe.topHeight;
  const pipeBottomTop = pipe.topHeight + pipe.gap;

  const horizontalOverlap = birdRight > pipeLeft && birdLeft < pipeRight;
  const hitsTop = birdTop < pipeTopBottom;
  const hitsBottom = birdBottom > pipeBottomTop;

  return horizontalOverlap && (hitsTop || hitsBottom);
}

function endGame() {
  gameState = 'over';
  flashAlpha = 1;
  bestScore = Math.max(bestScore, score);
  localStorage.setItem('flappy-best', String(bestScore));
  bestEl.textContent = String(bestScore);
  showOverlay('Game Over', `Score: ${score} · Press Space or tap to retry`);
}

function update(dt) {
  bird.velocity += bird.gravity * dt;
  bird.y += bird.velocity * dt;
  bird.rotation = Math.max(-1.1, Math.min(1.2, bird.velocity / 10));

  if (bird.y - bird.r <= 0) {
    bird.y = bird.r;
    bird.velocity = 0;
    endGame();
    return;
  }

  if (bird.y + bird.r >= GROUND_Y) {
    bird.y = GROUND_Y - bird.r;
    endGame();
    return;
  }

  pipeTimer -= dt;
  if (pipeTimer <= 0) {
    spawnPipe();
    pipeTimer = 90;
  }

  for (let i = pipes.length - 1; i >= 0; i -= 1) {
    const pipe = pipes[i];
    pipe.x -= PIPE_SPEED * dt;

    if (!pipe.scored && pipe.x + pipe.width < bird.x) {
      pipe.scored = true;
      score += 1;
      scoreEl.textContent = String(score);
    }

    if (hitPipe(pipe)) {
      endGame();
      return;
    }

    if (pipe.x + pipe.width < -20) {
      pipes.splice(i, 1);
    }
  }

  flashAlpha = Math.max(0, flashAlpha - 0.02 * dt);
}

function drawBackground() {
  ctx.fillStyle = '#76d3ff';
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  ctx.fillStyle = '#f7d36d';
  ctx.beginPath();
  ctx.arc(330, 110, 46, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  for (let i = 0; i < 8; i += 1) {
    const x = 40 + i * 52;
    const y = 50 + (i % 3) * 22;
    ctx.beginPath();
    ctx.arc(x, y, 16, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGround() {
  ctx.fillStyle = '#8fd76d';
  ctx.fillRect(0, GROUND_Y, GAME_WIDTH, GAME_HEIGHT - GROUND_Y);

  ctx.fillStyle = '#6ab13d';
  ctx.fillRect(0, GROUND_Y, GAME_WIDTH, 8);

  for (let x = -20; x < GAME_WIDTH + 20; x += 36) {
    ctx.fillStyle = '#d7f5b6';
    ctx.fillRect(x, GROUND_Y + 16, 18, 8);
    ctx.fillStyle = '#d8f7a1';
    ctx.fillRect(x + 10, GROUND_Y + 24, 18, 8);
  }
}

function drawPipe(pipe) {
  const topHeight = pipe.topHeight;
  const bottomY = pipe.topHeight + pipe.gap;

  ctx.fillStyle = '#3ecf66';
  ctx.fillRect(pipe.x, 0, pipe.width, topHeight);
  ctx.fillRect(pipe.x - 6, topHeight - 18, pipe.width + 12, 18);

  ctx.fillRect(pipe.x, bottomY, pipe.width, GROUND_Y - bottomY);
  ctx.fillRect(pipe.x - 6, bottomY, pipe.width + 12, 18);

  ctx.fillStyle = '#2bbd57';
  ctx.fillRect(pipe.x + 8, 0, pipe.width - 16, topHeight);
  ctx.fillRect(pipe.x + 8, bottomY, pipe.width - 16, GROUND_Y - bottomY);

  ctx.fillStyle = '#d9ffe1';
  ctx.fillRect(pipe.x + 18, 12, 8, 8);
  ctx.fillRect(pipe.x + 18, bottomY + 14, 8, 8);
}

function drawBird() {
  ctx.save();
  ctx.translate(bird.x, bird.y);
  ctx.rotate(bird.rotation);

  ctx.fillStyle = '#ffd34d';
  ctx.beginPath();
  ctx.ellipse(0, 0, bird.r, bird.r * 0.9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffb703';
  ctx.beginPath();
  ctx.moveTo(12, 0);
  ctx.lineTo(25, 2);
  ctx.lineTo(12, 10);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(6, -7, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#1d3557';
  ctx.beginPath();
  ctx.arc(7, -7, 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fca311';
  ctx.beginPath();
  ctx.arc(-4, 8, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f2b63d';
  ctx.beginPath();
  ctx.arc(-11, 2, 6, 0.8, 2.2);
  ctx.fill();

  ctx.restore();
}

function drawFlash() {
  if (flashAlpha <= 0) return;
  ctx.fillStyle = `rgba(255,255,255,${flashAlpha})`;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
}

function render() {
  drawBackground();

  for (const pipe of pipes) {
    drawPipe(pipe);
  }

  drawGround();
  drawBird();
  drawFlash();
}

function animate(timestamp) {
  const delta = Math.min(2.3, (timestamp - lastTimestamp) / 16.666 || 1);
  lastTimestamp = timestamp;

  if (gameState === 'playing') {
    update(delta);
  }

  render();
  requestAnimationFrame(animate);
}

function handleInput() {
  flap();
}

document.addEventListener('keydown', (event) => {
  if (event.code === 'Space' || event.code === 'ArrowUp') {
    event.preventDefault();
    handleInput();
  }
});

canvas.addEventListener('pointerdown', handleInput);
window.addEventListener('pointerdown', (event) => {
  const canvasRect = canvas.getBoundingClientRect();
  if (event.clientX >= canvasRect.left && event.clientX <= canvasRect.right && event.clientY >= canvasRect.top && event.clientY <= canvasRect.bottom) {
    handleInput();
  }
}, { passive: true });

resetGame();
showOverlay('Flappy Bird', 'Tap, click, or press Space to start');
requestAnimationFrame(animate);
