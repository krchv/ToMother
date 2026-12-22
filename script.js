const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const scoreEl = document.getElementById('score');
const stageEl = document.getElementById('stage');
const bestScoreEl = document.getElementById('best-score');
const stageBanner = document.getElementById('stage-banner');

const startOverlay = document.getElementById('start-overlay');
const pauseOverlay = document.getElementById('pause-overlay');
const gameoverOverlay = document.getElementById('gameover-overlay');

const pauseScoreEl = document.getElementById('pause-score');
const finalScoreEl = document.getElementById('final-score');
const finalBestEl = document.getElementById('final-best');

const startBtn = document.getElementById('start-btn');
const pauseBtn = document.getElementById('pause-btn');
const resumeBtn = document.getElementById('resume-btn');
const pauseMenuBtn = document.getElementById('pause-menu-btn');
const restartBtn = document.getElementById('restart-btn');
const gameoverMenuBtn = document.getElementById('gameover-menu-btn');
const pauseRestartBtn = document.getElementById('pause-restart-btn');

let isRunning = false;
let isPaused = false;
let animationId = null;
let lastTimestamp = 0;

let score = 0;
let bestScore = Number(localStorage.getItem('toMotherBest')) || 0;
bestScoreEl.textContent = bestScore;

const baseSpeed = 4.3;
const speedStep = 0.5;
const maxGameSpeed = 9.2;
let currentSpeed = baseSpeed;
let stage = 1;
let animTime = 0;
let campTime = 0;
let lastPlayerY = canvas.height / 2;

const keys = { up: false, down: false };

function resetInputs() {
  keys.up = false;
  keys.down = false;
  pointerY = null;
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'ArrowUp' || e.code === 'KeyW') keys.up = true;
  if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.down = true;
  if ((e.code === 'Escape' || e.code === 'KeyP') && isRunning) togglePause();
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowUp' || e.code === 'KeyW') keys.up = false;
  if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.down = false;
});

window.addEventListener('blur', resetInputs);

let pointerY = null;
function movePlayerToPointer(clientY) {
  const rect = canvas.getBoundingClientRect();
  const scaleY = canvas.height / rect.height;
  const margin = 24;
  const rawY = (clientY - rect.top) * scaleY;
  player.y = Math.max(margin, Math.min(canvas.height - margin, rawY));
  player.vy = 0;
}

canvas.addEventListener('pointerdown', (e) => {
  if (isRunning && !isPaused) {
    pointerY = e.clientY;
    movePlayerToPointer(e.clientY);
  }
});

canvas.addEventListener('pointermove', (e) => {
  if (pointerY !== null && isRunning && !isPaused) {
    movePlayerToPointer(e.clientY);
  }
});

window.addEventListener('pointerup', () => {
  pointerY = null;
});

window.addEventListener('pointercancel', () => {
  pointerY = null;
});

const langBtn = document.getElementById('lang-btn');

const translations = {
  en: {
    langLabel: '🌐 EN',
    scoreLabel: 'Score:',
    levelLabel: 'Level:',
    bestLabel: 'Best:',
    subtitle: 'Dodge the red blood cells and swim as far as you can',
    controlsHint: 'Controls: <b>W / S</b> or <b>↑ / ↓</b> • Pause: <b>Esc / P</b>',
    startBtn: 'Start Swim',
    pauseTitle: 'Paused',
    currentScore: 'Current Score:',
    resumeBtn: 'Resume',
    restartBtn: 'Restart',
    menuBtn: 'Main Menu',
    gameOverTitle: 'Journey Ended',
    yourScore: 'Your Score:',
    bestScoreLabel: 'Best Score:',
    tryAgainBtn: 'Try Again',
    levelUp: (lvl) => `Level ${lvl}! Speed Up`
  },
  ru: {
    langLabel: '🌐 RU',
    scoreLabel: 'Счёт:',
    levelLabel: 'Уровень:',
    bestLabel: 'Рекорд:',
    subtitle: 'Уворачивайся от клеток крови и плыви как можно дальше',
    controlsHint: 'Управление: <b>W / S</b> или <b>↑ / ↓</b> • Пауза: <b>Esc / P</b>',
    startBtn: 'Начать заплыв',
    pauseTitle: 'Пауза',
    currentScore: 'Текущий счёт:',
    resumeBtn: 'Продолжить',
    restartBtn: 'Рестарт',
    menuBtn: 'В главное меню',
    gameOverTitle: 'Путь прерван',
    yourScore: 'Твой результат:',
    bestScoreLabel: 'Лучший рекорд:',
    tryAgainBtn: 'Попробовать снова',
    levelUp: (lvl) => `Уровень ${lvl}! Скорость выше`
  }
};

let currentLang = localStorage.getItem('toMotherLang') || 'en';

function applyLanguage(lang) {
  currentLang = lang;
  localStorage.setItem('toMotherLang', lang);
  document.documentElement.lang = lang;

  const dict = translations[lang];
  langBtn.textContent = dict.langLabel;

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (dict[key]) el.textContent = dict[key];
  });

  document.querySelectorAll('[data-i18n-html]').forEach((el) => {
    const key = el.getAttribute('data-i18n-html');
    if (dict[key]) el.innerHTML = dict[key];
  });
}

const player = {
  x: 150,
  y: canvas.height / 2,
  radiusX: 18,
  radiusY: 12,
  vy: 0,
  maxSpeed: 6.5,
  tailPoints: [],
  tailLength: 26,

  reset() {
    this.y = canvas.height / 2;
    this.vy = 0;
    lastPlayerY = this.y;
    this.tailPoints = [];
    for (let i = 0; i < this.tailLength; i++) {
      this.tailPoints.push({ x: this.x - i * 3.5, y: this.y });
    }
  },

  update(dt) {
    if (keys.up) this.vy -= 0.7 * dt;
    if (keys.down) this.vy += 0.7 * dt;

    this.vy *= Math.pow(0.88, dt);
    if (this.vy > this.maxSpeed) this.vy = this.maxSpeed;
    if (this.vy < -this.maxSpeed) this.vy = -this.maxSpeed;

    this.y += this.vy * dt;

    const margin = 24;
    if (this.y < margin) {
      this.y = margin;
      this.vy = 0;
    }
    if (this.y > canvas.height - margin) {
      this.y = canvas.height - margin;
      this.vy = 0;
    }

    // Анти-кемпинг: срабатывает как у краёв, так и при неподвижном удержании пальца/мыши
    const nearEdge = this.y <= margin + 15 || this.y >= canvas.height - margin - 15;
    const barelyMoved = Math.abs(this.y - lastPlayerY) < 1.2 * dt;

    if (nearEdge || barelyMoved) {
      campTime += dt;
    } else {
      campTime = Math.max(0, campTime - 2 * dt);
    }
    lastPlayerY = this.y;

    this.tailPoints[0] = { x: this.x - 14, y: this.y };
    const followFactor = 1 - Math.pow(1 - 0.35, dt);

    for (let i = 1; i < this.tailLength; i++) {
      const prev = this.tailPoints[i - 1];
      const curr = this.tailPoints[i];
      const wave = Math.sin(animTime * 0.22 - i * 0.45) * (i * 0.22);
      curr.x = prev.x - 3.6;
      curr.y += (prev.y + wave - curr.y) * followFactor;
    }
  },

  draw() {
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 1; i < this.tailLength; i++) {
      const p1 = this.tailPoints[i - 1];
      const p2 = this.tailPoints[i];
      const ratio = 1 - i / this.tailLength;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.strokeStyle = `rgba(255, 253, 252, ${ratio * 0.9})`;
      ctx.lineWidth = Math.max(1.2, ratio * 6.5);
      ctx.stroke();
    }

    ctx.translate(this.x, this.y);
    ctx.rotate(this.vy * 0.04);
    ctx.shadowColor = 'rgba(255, 255, 255, 0.8)';
    ctx.shadowBlur = 14;

    ctx.beginPath();
    ctx.ellipse(0, 0, this.radiusX, this.radiusY, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#fffdfc';
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.ellipse(-3, -3, 7, 3.5, -0.2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(248, 225, 232, 0.6)';
    ctx.fill();
    ctx.restore();
  }
};

const particles = Array.from({ length: 24 }, () => ({
  x: Math.random() * canvas.width,
  y: Math.random() * canvas.height,
  r: 3 + Math.random() * 10,
  speedFactor: 0.2 + Math.random() * 0.4,
  alpha: 0.15 + Math.random() * 0.25
}));

function updateAndDrawParticles(move = true, dt = 1) {
  for (const p of particles) {
    if (move) {
      p.x -= currentSpeed * p.speedFactor * dt;
      if (p.x + p.r < 0) {
        p.x = canvas.width + p.r;
        p.y = Math.random() * canvas.height;
      }
    }
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha})`;
    ctx.fill();
  }
}

let enemies = [];
let spawnTimer = 0;

function spawnEnemy() {
  const radius = 20 + Math.random() * 16;
  let y;
  if (campTime > 75) {
    y = player.y;
    campTime = 0;
  } else {
    y = 16 + Math.random() * (canvas.height - 32);
  }

  enemies.push({
    x: canvas.width + radius + 10,
    y,
    radius,
    wobbleOffset: Math.random() * Math.PI * 2,
    rotation: Math.random() * Math.PI,
    rotSpeed: (Math.random() - 0.5) * 0.03
  });
}

function updateAndDrawEnemies(dt) {
  spawnTimer -= dt;
  const minInterval = Math.max(16, 33 - stage * 2.5);
  if (spawnTimer <= 0) {
    spawnEnemy();
    // Со 2-го уровня иногда спавним вторую клетку для более плотного потока
    if (stage >= 2 && Math.random() < 0.35) {
      spawnEnemy();
    }
    spawnTimer = minInterval + Math.random() * 12;
  }

  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    e.x -= currentSpeed * dt;
    e.y += Math.sin(animTime * 0.04 + e.wobbleOffset) * 0.6 * dt;
    e.rotation += e.rotSpeed * dt;

    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(e.rotation);

    ctx.beginPath();
    ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
    ctx.fillStyle = '#d96b76';
    ctx.fill();

    ctx.lineWidth = 3;
    ctx.strokeStyle = '#c45864';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, e.radius * 0.52, 0, Math.PI * 2);
    ctx.fillStyle = '#bd535f';
    ctx.fill();
    ctx.restore();

    const distance = Math.hypot(player.x - e.x, player.y - e.y);
    if (distance < e.radius + player.radiusY - 3) {
      endGame();
      return true;
    }

    if (e.x + e.radius < -20) enemies.splice(i, 1);
  }

  return false;
}

function getNextStageThreshold(currentStage) {
  return 5000 + (5000 * currentStage * (currentStage - 1)) / 2;
}

function checkStageProgression() {
  if (score >= getNextStageThreshold(stage)) {
    stage++;
    currentSpeed = Math.min(maxGameSpeed, baseSpeed + (stage - 1) * speedStep);
    stageEl.textContent = stage;
    showStageBanner(translations[currentLang].levelUp(stage));
  }
}

let bannerFadeTimeout;
let bannerHideTimeout;
function showStageBanner(text) {
  stageBanner.textContent = text;
  stageBanner.classList.remove('hidden', 'fade-out');
  clearTimeout(bannerFadeTimeout);
  clearTimeout(bannerHideTimeout);

  bannerFadeTimeout = setTimeout(() => {
    stageBanner.classList.add('fade-out');
  }, 1500);

  bannerHideTimeout = setTimeout(() => {
    stageBanner.classList.add('hidden');
  }, 1800);
}

function togglePause() {
  if (!isRunning) return;
  isPaused = !isPaused;
  resetInputs();

  if (isPaused) {
    cancelAnimationFrame(animationId);
    pauseScoreEl.textContent = Math.floor(score);
    pauseOverlay.classList.remove('hidden');
  } else {
    pauseOverlay.classList.add('hidden');
    lastTimestamp = performance.now();
    animationId = requestAnimationFrame(gameLoop);
  }
}

function goToMenu() {
  isRunning = false;
  isPaused = false;
  resetInputs();
  cancelAnimationFrame(animationId);

  enemies = [];
  score = 0;
  stage = 1;
  campTime = 0;
  currentSpeed = baseSpeed;
  scoreEl.textContent = '0';
  stageEl.textContent = '1';

  pauseOverlay.classList.add('hidden');
  gameoverOverlay.classList.add('hidden');
  stageBanner.classList.add('hidden');
  pauseBtn.classList.add('hidden');
  startOverlay.classList.remove('hidden');

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  updateAndDrawParticles(false);
  player.reset();
  player.draw();
}

function startGame() {
  cancelAnimationFrame(animationId);
  resetInputs();
  isRunning = true;
  isPaused = false;
  score = 0;
  stage = 1;
  campTime = 0;
  currentSpeed = baseSpeed;
  enemies = [];
  spawnTimer = 30;
  animTime = 0;

  scoreEl.textContent = '0';
  stageEl.textContent = '1';
  player.reset();

  startOverlay.classList.add('hidden');
  pauseOverlay.classList.add('hidden');
  gameoverOverlay.classList.add('hidden');
  stageBanner.classList.add('hidden');
  pauseBtn.classList.remove('hidden');

  lastTimestamp = performance.now();
  animationId = requestAnimationFrame(gameLoop);
}

function endGame() {
  isRunning = false;
  isPaused = false;
  resetInputs();
  cancelAnimationFrame(animationId);
  pauseBtn.classList.add('hidden');

  const finalIntScore = Math.floor(score);
  if (finalIntScore > bestScore) {
    bestScore = finalIntScore;
    localStorage.setItem('toMotherBest', bestScore);
    bestScoreEl.textContent = bestScore;
  }

  finalScoreEl.textContent = finalIntScore;
  finalBestEl.textContent = bestScore;
  gameoverOverlay.classList.remove('hidden');
}

function gameLoop(timestamp) {
  if (!isRunning || isPaused) return;

  // Нормализуем время под эталонные 60 FPS и ограничиваем скачок при сворачивании вкладки
  const dt = Math.min((timestamp - lastTimestamp) / (1000 / 60), 3);
  lastTimestamp = timestamp;
  animTime += dt;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  updateAndDrawParticles(true, dt);
  player.update(dt);
  player.draw();

  if (updateAndDrawEnemies(dt)) return;

  score += currentSpeed * 0.45 * dt;
  scoreEl.textContent = Math.floor(score);
  checkStageProgression();

  animationId = requestAnimationFrame(gameLoop);
}

updateAndDrawParticles(false);
player.reset();
player.draw();

function bindButton(btn, handler) {
  btn.addEventListener('click', (e) => {
    e.currentTarget.blur();
    handler();
  });
}

bindButton(startBtn, startGame);
bindButton(restartBtn, startGame);
bindButton(pauseBtn, togglePause);
bindButton(resumeBtn, togglePause);
bindButton(pauseMenuBtn, goToMenu);
bindButton(gameoverMenuBtn, goToMenu);
bindButton(pauseRestartBtn, startGame);
bindButton(langBtn, () => {
  applyLanguage(currentLang === 'en' ? 'ru' : 'en');
});

applyLanguage(currentLang);
