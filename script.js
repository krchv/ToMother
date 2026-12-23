(() => {
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
let isVertical = false;

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;

  isVertical = window.innerWidth <= 680 && window.innerHeight > window.innerWidth;
  const targetWidth = isVertical ? 540 : 900;
  const targetHeight = Math.round(targetWidth * (rect.height / rect.width));

  if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
    canvas.width = targetWidth;
    canvas.height = targetHeight;
  }
}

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
const HYPER_DURATION = 390; // 6.5 секунд
const HYPER_WARN_THRESHOLD = 120; // мигание в последние 2 секунды
let hyperTimer = 0;
let hyperCombo = 0;

const keys = { up: false, down: false, left: false, right: false };

function resetInputs() {
  keys.up = false;
  keys.down = false;
  keys.left = false;
  keys.right = false;
  pointerPos = null;
  pointerStartPlayerPos = null;
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'ArrowUp' || e.code === 'KeyW') keys.up = true;
  if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.down = true;
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = true;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = true;
  if ((e.code === 'Escape' || e.code === 'KeyP') && isRunning) togglePause();
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowUp' || e.code === 'KeyW') keys.up = false;
  if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.down = false;
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
});

window.addEventListener('blur', resetInputs);

let pointerPos = null;
let pointerStartPlayerPos = null;

function movePlayerToPointer(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const margin = 28;
  if (isVertical) {
    const scaleX = canvas.width / rect.width;
    const deltaX = (clientX - pointerPos) * scaleX;
    player.x = Math.max(margin, Math.min(canvas.width - margin, pointerStartPlayerPos + deltaX));
    player.vx = 0;
  } else {
    const scaleY = canvas.height / rect.height;
    const deltaY = (clientY - pointerPos) * scaleY;
    player.y = Math.max(margin, Math.min(canvas.height - margin, pointerStartPlayerPos + deltaY));
    player.vy = 0;
  }
}

canvas.addEventListener('pointerdown', (e) => {
  if (isRunning && !isPaused) {
    pointerPos = isVertical ? e.clientX : e.clientY;
    pointerStartPlayerPos = isVertical ? player.x : player.y;
  }
});

canvas.addEventListener('pointermove', (e) => {
  if (pointerPos !== null && isRunning && !isPaused) {
    movePlayerToPointer(e.clientX, e.clientY);
  }
});

window.addEventListener('pointerup', () => { pointerPos = null; pointerStartPlayerPos = null; });
window.addEventListener('pointercancel', () => { pointerPos = null; pointerStartPlayerPos = null; });


const langBtn = document.getElementById('lang-btn');
const soundBtn = document.getElementById('sound-btn');
let isMuted = localStorage.getItem('toMotherMuted') === 'true';
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function updateSoundBtn() {
  soundBtn.textContent = isMuted ? '🔇' : '🔊';
}
updateSoundBtn();

function playTone(freq, type, duration, endFreq = null, vol = 0.14) {
  if (isMuted) return;
  if (audioCtx.state === 'suspended') audioCtx.resume();

  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
  if (endFreq) {
    osc.frequency.exponentialRampToValueAtTime(endFreq, audioCtx.currentTime + duration);
  }

  gain.gain.setValueAtTime(vol, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

  osc.connect(gain);
  gain.connect(audioCtx.destination);

  osc.start();
  osc.stop(audioCtx.currentTime + duration);
}

// Мягкий подводный пульс при плавании (сам меняется в бусте и возвращается в норму!)
function updateSwimSound(dt) {
  if (!isRunning || isPaused || isMuted) return;

  const isHyper = hyperTimer > 0;
  const isWarning = isHyper && hyperTimer <= HYPER_WARN_THRESHOLD;

  // В бусте пульс чаще, в обычном режиме — спокойный размеренный
  swimPulseTimer -= dt;
  const interval = isWarning ? 12 : isHyper ? 16 : 28;

  if (swimPulseTimer <= 0) {
    swimPulseTimer = interval;
    if (isWarning) {
      // Тревожное тиканье в последние 2 секунды
      playTone(520, 'sine', 0.06, 440, 0.06);
    } else if (isHyper) {
      // Энергичный пульс гиперактивации
      playTone(220, 'sine', 0.09, 290, 0.06);
    } else {
      // Спокойный глубокий подводный пульс (всегда возвращается сюда!)
      playTone(85, 'sine', 0.12, 110, 0.05);
    }
  }
}

const sfx = {
  // 1. Звук включения режима гиперактивации
  hyperStart() {
    playTone(240, 'triangle', 0.35, 760, 0.16);
  },
  // 2. Таран клетки крови
  smash(combo) {
    const baseFreq = Math.min(820, 260 + combo * 45);
    playTone(baseFreq, 'triangle', 0.13, baseFreq * 1.5, 0.17);
  },
  // 3. Новый уровень
  levelUp() {
    playTone(440, 'sine', 0.12, null, 0.13);
    setTimeout(() => playTone(554, 'sine', 0.12, null, 0.13), 100);
    setTimeout(() => playTone(659, 'sine', 0.25, null, 0.14), 200);
  },
  // 4. Проигрыш
  gameOver() {
    playTone(220, 'sawtooth', 0.28, 65, 0.14);
    setTimeout(() => playTone(140, 'triangle', 0.35, 45, 0.16), 120);
  },
  // 5. Появлении фруктозы
  bonusSpawn() {
  playTone(680, 'sine', 0.14, 960, 0.08);
},
 nearMiss() {
    playTone(760, 'sine', 0.08, 1080, 0.11);
  }
};

// Двухслойный генеративный саундтрек (тёплый бас + живая мелодия с паузами)
const chordProgression = [
  { bass: 174.61, notes: [349.23, 440.00, 523.25, 659.25] }, // Fmaj7
  { bass: 164.81, notes: [329.63, 392.00, 493.88, 587.33] }, // Em7
  { bass: 146.83, notes: [293.66, 349.23, 440.00, 523.25] }, // Dm7
  { bass: 130.81, notes: [261.63, 329.63, 392.00, 493.88] }  // Cmaj7
];

let chordStep = 0;
let melodyTimer = null;
let bassTimer = null;

function scheduleNextMelodyNote() {
  if (!bgMusicActive) return;

  const isHyper = hyperTimer > 0;
  // Разная длина пауз (в мс), чтобы мелодия не звучала как метроном
  const delays = isHyper ? new Array(220, 320, 440) : new Array(420, 560, 740);
  const nextDelay = delays[Math.floor(Math.random() * delays.length)];

  if (isRunning && !isPaused && !isMuted) {
    // 25% шанс сделать естественную музыкальную паузу
    if (Math.random() > 0.25) {
      const currentChord = chordProgression[chordStep % chordProgression.length];
      const note = currentChord.notes[Math.floor(Math.random() * currentChord.notes.length)];
      // Иногда играем ноту на октаву выше для воздушности
      const finalFreq = Math.random() > 0.78 ? note * 2 : note;
      playTone(finalFreq, 'sine', 0.75, finalFreq * 1.003, 0.045);
    }
  }

  melodyTimer = setTimeout(scheduleNextMelodyNote, nextDelay);
}

let bgMusicActive = false;

function startBgMusic() {
  if (bgMusicActive) return;
  bgMusicActive = true;
  chordStep = 0;

  // Сразу запускаем первый мягкий басовый аккорд
  const playBassChord = () => {
    if (!isRunning || isPaused || isMuted) return;
    const chord = chordProgression[chordStep % chordProgression.length];
    playTone(chord.bass, 'triangle', 2.2, chord.bass * 0.998, 0.055);
    playTone(chord.notes[0] / 2, 'sine', 2.0, null, 0.035);
    chordStep++;
  };

  playBassChord();
  bassTimer = setInterval(playBassChord, 2600);
  scheduleNextMelodyNote();
}

function stopBgMusic() {
  bgMusicActive = false;
  clearInterval(bassTimer);
  clearTimeout(melodyTimer);
  bassTimer = null;
  melodyTimer = null;
}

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
    hyperBanner: 'Hyperactivation! Smash Cells!',
    nearMissText: '+50 Risk!',
    loginBtn: 'Login',
    topBtn: 'Top 10',
    authLoginTitle: 'Account Login',
    authRegisterTitle: 'Create Account',
    signInBtn: 'Sign In',
    signUpBtn: 'Register',
    noAccountBtn: 'No account? Register',
    hasAccountBtn: 'Already have an account? Sign In',
    cloudBestLabel: 'Cloud Best:',
    logoutBtn: 'Log Out',
    closeBtn: 'Close',
    leaderboardTitle: 'Top 10 Players',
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
    hyperBanner: 'Гиперактивация! Тарань клетки!',
    nearMissText: '+50 Риск!',
    loginBtn: 'Войти',
    topBtn: 'Топ 10',
    authLoginTitle: 'Вход в аккаунт',
    authRegisterTitle: 'Регистрация',
    signInBtn: 'Войти',
    signUpBtn: 'Создать аккаунт',
    noAccountBtn: 'Нет аккаунта? Регистрация',
    hasAccountBtn: 'Уже есть аккаунт? Войти',
    cloudBestLabel: 'Рекорд в облаке:',
    logoutBtn: 'Выйти',
    closeBtn: 'Закрыть',
    leaderboardTitle: 'Топ-10 игроков',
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

let lastPlayerPos = 0;

const player = {
  x: 150,
  y: canvas.height / 2,
  radiusX: 18,
  radiusY: 12,
  vx: 0,
  vy: 0,
  maxSpeed: 6.5,
  tailPoints: [],
  tailLength: 26,

  reset() {
    this.vx = 0;
    this.vy = 0;
    this.tailPoints = [];
    if (isVertical) {
      this.x = canvas.width / 2;
      this.y = Math.max(200, canvas.height - 155);
      lastPlayerPos = this.x;
      for (let i = 0; i < this.tailLength; i++) {
        this.tailPoints.push({ x: this.x, y: this.y + i * 3.5 });
      }
    } else {
      this.x = 150;
      this.y = canvas.height / 2;
      lastPlayerPos = this.y;
      for (let i = 0; i < this.tailLength; i++) {
        this.tailPoints.push({ x: this.x - i * 3.5, y: this.y });
      }
    }
  },

  update(dt) {
    const margin = 28;
    const followFactor = 1 - Math.pow(1 - 0.35, dt);

    if (isVertical) {
      if (keys.left) this.vx -= 0.75 * dt;
      if (keys.right) this.vx += 0.75 * dt;

      this.vx *= Math.pow(0.88, dt);
      if (this.vx > this.maxSpeed) this.vx = this.maxSpeed;
      if (this.vx < -this.maxSpeed) this.vx = -this.maxSpeed;

      this.x += this.vx * dt;
      if (this.x < margin) { this.x = margin; this.vx = 0; }
      if (this.x > canvas.width - margin) { this.x = canvas.width - margin; this.vx = 0; }

      const nearEdge = this.x <= margin + 15 || this.x >= canvas.width - margin - 15;
      const barelyMoved = Math.abs(this.x - lastPlayerPos) < 1.2 * dt;
      campTime = (nearEdge || barelyMoved) ? campTime + dt : Math.max(0, campTime - 2 * dt);
      lastPlayerPos = this.x;

      this.tailPoints[0] = { x: this.x, y: this.y + 14 };
      for (let i = 1; i < this.tailLength; i++) {
        const prev = this.tailPoints[i - 1];
        const curr = this.tailPoints[i];
        const wave = Math.sin(animTime * 0.22 - i * 0.45) * (i * 0.22);
        curr.y = prev.y + 3.6;
        curr.x += (prev.x + wave - curr.x) * followFactor;
      }
    } else {
      if (keys.up) this.vy -= 0.7 * dt;
      if (keys.down) this.vy += 0.7 * dt;

      this.vy *= Math.pow(0.88, dt);
      if (this.vy > this.maxSpeed) this.vy = this.maxSpeed;
      if (this.vy < -this.maxSpeed) this.vy = -this.maxSpeed;

      this.y += this.vy * dt;
      if (this.y < margin) { this.y = margin; this.vy = 0; }
      if (this.y > canvas.height - margin) { this.y = canvas.height - margin; this.vy = 0; }

      const nearEdge = this.y <= margin + 15 || this.y >= canvas.height - margin - 15;
      const barelyMoved = Math.abs(this.y - lastPlayerPos) < 1.2 * dt;
      campTime = (nearEdge || barelyMoved) ? campTime + dt : Math.max(0, campTime - 2 * dt);
      lastPlayerPos = this.y;

      this.tailPoints[0] = { x: this.x - 14, y: this.y };
      for (let i = 1; i < this.tailLength; i++) {
        const prev = this.tailPoints[i - 1];
        const curr = this.tailPoints[i];
        const wave = Math.sin(animTime * 0.22 - i * 0.45) * (i * 0.22);
        curr.x = prev.x - 3.6;
        curr.y += (prev.y + wave - curr.y) * followFactor;
      }
    }
  },

  draw() {
    ctx.save();
    const isHyper = hyperTimer > 0;
    const showAura = isHyper && (hyperTimer > HYPER_WARN_THRESHOLD || Math.floor(hyperTimer / 6) % 2 === 0);

    ctx.lineCap = 'round';
    for (let i = 1; i < this.tailLength; i++) {
      const p1 = this.tailPoints[i - 1];
      const p2 = this.tailPoints[i];
      const ratio = 1 - i / this.tailLength;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.strokeStyle = showAura ? `rgba(255, 223, 115, ${ratio * 0.95})` : `rgba(255, 253, 252, ${ratio * 0.9})`;
      ctx.lineWidth = Math.max(1.2, ratio * (showAura ? 8 : 6.5));
      ctx.stroke();
    }

    ctx.translate(this.x, this.y);
    if (isVertical) {
      ctx.rotate(-Math.PI / 2 + this.vx * 0.04);
    } else {
      ctx.rotate(this.vy * 0.04);
    }


    if (showAura) {
      const pulse = 1 + Math.sin(animTime * 0.3) * 0.12;
      ctx.beginPath();
      ctx.ellipse(0, 0, (this.radiusX + 10) * pulse, (this.radiusY + 10) * pulse, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 215, 90, 0.28)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(255, 200, 60, 0.85)';
      ctx.stroke();
    }

    ctx.shadowColor = showAura ? 'rgba(255, 210, 70, 0.95)' : 'rgba(255, 255, 255, 0.8)';
    ctx.shadowBlur = showAura ? 20 : 14;

    ctx.beginPath();
    ctx.ellipse(0, 0, this.radiusX, this.radiusY, 0, 0, Math.PI * 2);
    ctx.fillStyle = showAura ? '#fff8d6' : '#fffdfc';
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.ellipse(-3, -3, 7, 3.5, -0.2, 0, Math.PI * 2);
    ctx.fillStyle = showAura ? 'rgba(255, 215, 100, 0.7)' : 'rgba(248, 225, 232, 0.6)';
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
      if (isVertical) {
        p.y += currentSpeed * p.speedFactor * dt;
        if (p.y - p.r > canvas.height) {
          p.y = -p.r;
          p.x = Math.random() * canvas.width;
        }
      } else {
        p.x -= currentSpeed * p.speedFactor * dt;
        if (p.x + p.r < 0) {
          p.x = canvas.width + p.r;
          p.y = Math.random() * canvas.height;
        }
      }
    }
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha})`;
    ctx.fill();
  }
}

let burstParticles = [];
let floatingTexts = [];
let powerups = [];
let powerupSpawnTimer = 480;

function createCellBurst(x, y, label, isRisk = false) {
  const count = isRisk ? 7 : 12;
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const speed = isRisk ? 1.4 + Math.random() * 2.2 : 2 + Math.random() * 4;
    const color = isRisk
      ? (i % 2 === 0 ? '#ffffff' : '#ffb8c6')
      : (i % 2 === 0 ? '#d96b76' : '#ffd55a');
    burstParticles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      r: isRisk ? 2 + Math.random() * 2.5 : 3 + Math.random() * 4,
      alpha: 1,
      color
    });
  }
  const text = typeof label === 'number' ? `+${label}` : label;
  floatingTexts.push({ x, y: y - 10, text, alpha: 1, isRisk });
}

function updateAndDrawPowerupsAndEffects(dt) {
    powerupSpawnTimer -= dt;
  if (powerupSpawnTimer <= 0) {
    powerups.push({
      x: isVertical ? 40 + Math.random() * (canvas.width - 80) : canvas.width + 25,
      y: isVertical ? -25 : 40 + Math.random() * (canvas.height - 80),
      radius: 15,
      wobble: Math.random() * 6
    });
    powerupSpawnTimer = 840 + Math.random() * 360;
    sfx.bonusSpawn();
  }

  for (let i = powerups.length - 1; i >= 0; i--) {
    const p = powerups[i];
    if (isVertical) {
      p.y += currentSpeed * 0.92 * dt;
      p.x += Math.sin(animTime * 0.06 + p.wobble) * 0.9 * dt;
    } else {
      p.x -= currentSpeed * 0.92 * dt;
      p.y += Math.sin(animTime * 0.06 + p.wobble) * 0.9 * dt;
    }

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.beginPath();
    ctx.arc(0, 0, p.radius * 1.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 215, 95, 0.25)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
    ctx.fillStyle = '#ffcf56';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#fff9db';
    ctx.stroke();
    ctx.restore();

    if (Math.hypot(player.x - p.x, player.y - p.y) < p.radius + player.radiusX) {
      hyperTimer = HYPER_DURATION;
      hyperCombo = 0;
      score += 50;
      sfx.hyperStart();
      showStageBanner(translations[currentLang].hyperBanner);
      createCellBurst(p.x, p.y, 50);
      powerups.splice(i, 1);
    } else if (isVertical ? p.y - p.radius > canvas.height + 25 : p.x + p.radius < -25) {
      powerups.splice(i, 1);

    }
  }

  for (let i = burstParticles.length - 1; i >= 0; i--) {
    const bp = burstParticles[i];
    bp.x += bp.vx * dt;
    bp.y += bp.vy * dt;
    bp.alpha -= 0.035 * dt;
    if (bp.alpha <= 0) { burstParticles.splice(i, 1); continue; }
    ctx.save();
    ctx.globalAlpha = bp.alpha;
    ctx.beginPath();
    ctx.arc(bp.x, bp.y, bp.r, 0, Math.PI * 2);
    ctx.fillStyle = bp.color;
    ctx.fill();
    ctx.restore();
  }

  for (let i = floatingTexts.length - 1; i >= 0; i--) {
    const ft = floatingTexts[i];
    ft.y -= 1.2 * dt;
    ft.alpha -= 0.022 * dt;
    if (ft.alpha <= 0) { floatingTexts.splice(i, 1); continue; }
    ctx.save();
    ctx.globalAlpha = ft.alpha;
    ctx.font = '800 20px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#c97a16';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();

    
  }
}

let enemies = [];
let spawnTimer = 0;

function spawnEnemy() {
  const radius = 20 + Math.random() * 15;
  const roll = Math.random();

  // Уровень 4+: сцепка из 3 тромбоцитов с узким коридором для двойного +50 Risk!
  if (stage >= 4 && roll < 0.22) {
    const pRadius = 17;
    const spacing = 54;
    const gapIndex = Math.floor(Math.random() * 4);
    const span = isVertical ? canvas.width : canvas.height;
    const startPos = Math.max(40, Math.min(span - 40 - spacing * 3, (span - spacing * 3) / 2 + (Math.random() - 0.5) * 140));

    for (let k = 0; k < 4; k++) {
      if (k === gapIndex) continue;
      const pos = startPos + k * spacing;
      enemies.push({
        x: isVertical ? pos : canvas.width + pRadius + 15,
        y: isVertical ? -pRadius - 15 : pos,
        radius: pRadius,
        type: 'platelet',
        grazed: false,
        wobbleOffset: k * 0.5,
        rotation: Math.random() * Math.PI,
        rotSpeed: (Math.random() - 0.5) * 0.04
      });
    }
    return;
  }

  let type = 'red';
  if (stage >= 5 && roll < 0.44) {
    type = 'zigzag'; // Уровень 5+: пульсирующие волновые клетки
  } else if (stage >= 3 && roll < 0.66) {
    type = 'hunter'; // Уровень 3+: лейкоциты-охотники
  }

  if (isVertical) {
    const x = campTime > 75 ? player.x : 26 + Math.random() * (canvas.width - 52);
    if (campTime > 75) campTime = 0;
    enemies.push({
      x,
      y: -radius - 10,
      radius,
      type,
      grazed: false,
      wobbleOffset: Math.random() * Math.PI * 2,
      rotation: Math.random() * Math.PI,
      rotSpeed: (Math.random() - 0.5) * 0.03
    });
  } else {
    const y = campTime > 75 ? player.y : 26 + Math.random() * (canvas.height - 52);
    if (campTime > 75) campTime = 0;
    enemies.push({
      x: canvas.width + radius + 10,
      y,
      radius,
      type,
      grazed: false,
      wobbleOffset: Math.random() * Math.PI * 2,
      rotation: Math.random() * Math.PI,
      rotSpeed: (Math.random() - 0.5) * 0.03
    });
  }
}

function updateAndDrawEnemies(dt) {
  spawnTimer -= dt;
  const minInterval = Math.max(16, 33 - stage * 2.5);
  if (spawnTimer <= 0) {
    spawnEnemy();
    if (stage >= 2 && Math.random() < 0.35) {
      spawnEnemy();
    }
    spawnTimer = minInterval + Math.random() * 12;
  }

  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    const speedMult = e.type === 'platelet' ? 0.85 : 1;
    const waveAmp = e.type === 'zigzag' ? 2.4 : e.type === 'platelet' ? 0.2 : 0.6;
    const waveFreq = e.type === 'zigzag' ? 0.085 : 0.04;

    if (isVertical) {
      e.y += currentSpeed * speedMult * dt;
      e.x += Math.sin(animTime * waveFreq + e.wobbleOffset) * waveAmp * dt;
      if (e.type === 'hunter' && e.y < player.y - 60) {
        e.x += Math.sign(player.x - e.x) * 1.15 * dt;
      }
    } else {
      e.x -= currentSpeed * speedMult * dt;
      e.y += Math.sin(animTime * waveFreq + e.wobbleOffset) * waveAmp * dt;
      if (e.type === 'hunter' && e.x > player.x + 60) {
        e.y += Math.sign(player.y - e.y) * 1.15 * dt;
      }
    }
    e.rotation += e.rotSpeed * dt;

    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(e.rotation);

    const drawRadius = e.type === 'zigzag'
      ? e.radius * (1 + Math.sin(animTime * 0.14 + e.wobbleOffset) * 0.12)
      : e.radius;

    if (e.type === 'hunter') {
      ctx.beginPath();
      ctx.arc(0, 0, drawRadius, 0, Math.PI * 2);
      ctx.fillStyle = '#f3e6f5';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#c89fd1';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, drawRadius * 0.48, 0, Math.PI * 2);
      ctx.fillStyle = '#b682c2';
      ctx.fill();
    } else if (e.type === 'zigzag') {
      ctx.beginPath();
      ctx.arc(0, 0, drawRadius, 0, Math.PI * 2);
      ctx.fillStyle = '#e85d75';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#ffb3c1';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, drawRadius * 0.42, 0, Math.PI * 2);
      ctx.fillStyle = '#a4133c';
      ctx.fill();
    } else if (e.type === 'platelet') {
      ctx.beginPath();
      for (let s = 0; s < 6; s++) {
        const ang = (Math.PI * 2 * s) / 6;
        const r = s % 2 === 0 ? drawRadius * 1.12 : drawRadius * 0.78;
        if (s === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
        else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
      }
      ctx.closePath();
      ctx.fillStyle = '#f6bd60';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#fff3d6';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, drawRadius * 0.35, 0, Math.PI * 2);
      ctx.fillStyle = '#e09f3e';
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, drawRadius, 0, Math.PI * 2);
      ctx.fillStyle = '#d96b76';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#c45864';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, drawRadius * 0.52, 0, Math.PI * 2);
      ctx.fillStyle = '#bd535f';
      ctx.fill();
    }
    ctx.restore();

    const hitRadius = isVertical ? player.radiusY - 5 : player.radiusY - 6;
    const distance = Math.hypot(player.x - e.x, player.y - e.y);

    if (distance < drawRadius + hitRadius) {
      if (hyperTimer > 0) {
        const pts = 50 + hyperCombo * 25;
        hyperCombo++;
        score += pts;
        sfx.smash(hyperCombo);
        createCellBurst(e.x, e.y, pts, false);
        enemies.splice(i, 1);
        continue;
      }
      endGame();
      return true;
    }

    const riskZone = drawRadius + hitRadius + 24;
    if (!e.grazed && hyperTimer <= 0 && distance < riskZone) {
      e.grazed = true;
      score += 50;
      sfx.nearMiss();
      createCellBurst(player.x, player.y, translations[currentLang].nearMissText, true);
    }

    const isOffscreen = isVertical
      ? e.y - drawRadius > canvas.height + 20
      : e.x + drawRadius < -20;
    if (isOffscreen) enemies.splice(i, 1);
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
    sfx.levelUp();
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

function resetGameState() {
  enemies = [];
  powerups = [];
  burstParticles = [];
  floatingTexts = [];
  hyperTimer = 0;
  hyperCombo = 0;
  powerupSpawnTimer = 480;
  score = 0;
  stage = 1;
  campTime = 0;
  currentSpeed = baseSpeed;
  scoreEl.textContent = '0';
  stageEl.textContent = '1';
}

function goToMenu() {
  isRunning = false;
  isPaused = false;
  resetInputs();
  cancelAnimationFrame(animationId);
  resetGameState();

  pauseOverlay.classList.add('hidden');
  gameoverOverlay.classList.add('hidden');
  stageBanner.classList.add('hidden');
  pauseBtn.classList.add('hidden');
  startOverlay.classList.remove('hidden');

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  updateAndDrawParticles(false);
  player.reset();
  player.draw();
  stopBgMusic();
}

function startGame() {
  resizeCanvas();
  cancelAnimationFrame(animationId);
  resetInputs();
  resetGameState();

  isRunning = true;
  isPaused = false;
  spawnTimer = 30;
  animTime = 0;
  player.reset();

  startOverlay.classList.add('hidden');
  pauseOverlay.classList.add('hidden');
  gameoverOverlay.classList.add('hidden');
  stageBanner.classList.add('hidden');
  pauseBtn.classList.remove('hidden');

  lastTimestamp = performance.now();
  animationId = requestAnimationFrame(gameLoop);
  startBgMusic();
}

function endGame() {
  isRunning = false;
  isPaused = false;
  hyperTimer = 0;
  resetInputs();
  cancelAnimationFrame(animationId);
  pauseBtn.classList.add('hidden');

  const finalIntScore = Math.floor(score);
  if (finalIntScore > bestScore) {
    bestScore = finalIntScore;
    localStorage.setItem('toMotherBest', bestScore);
    bestScoreEl.textContent = bestScore;
    syncScoreToCloud(bestScore);
  }

  finalScoreEl.textContent = finalIntScore;
  finalBestEl.textContent = bestScore;
  gameoverOverlay.classList.remove('hidden');
  sfx.gameOver();
  stopBgMusic();
}

function gameLoop(timestamp) {
  if (!isRunning || isPaused) return;

  const dt = Math.min((timestamp - lastTimestamp) / (1000 / 60), 3);
  lastTimestamp = timestamp;
  animTime += dt;

  if (hyperTimer > 0) {
    hyperTimer = Math.max(0, hyperTimer - dt);
  }

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  updateAndDrawParticles(true, dt);
  player.update(dt);
  player.draw();

  if (updateAndDrawEnemies(dt)) return;

  updateAndDrawPowerupsAndEffects(dt);

  score += currentSpeed * 0.45 * dt;
  scoreEl.textContent = Math.floor(score);
  checkStageProgression();

  animationId = requestAnimationFrame(gameLoop);
}

resizeCanvas();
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
bindButton(soundBtn, () => {
  isMuted = !isMuted;
  localStorage.setItem('toMotherMuted', isMuted);
  updateSoundBtn();
  if (!isMuted) playTone(520, 'sine', 0.1, 680, 0.1);
});

bindButton(langBtn, () => {
  applyLanguage(currentLang === 'en' ? 'ru' : 'en');
});

applyLanguage(currentLang);

const wrapper = document.getElementById('game-wrapper');
new ResizeObserver(() => {
  if (!isRunning) {
    resizeCanvas();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    updateAndDrawParticles(false);
    player.reset();
    player.draw();
  }
}).observe(wrapper);

  // === SUPABASE DIRECT REST API (БЕЗ ВНЕШНИХ CDN) ===
  const SUPABASE_URL = 'https://dabvvvydaxzuokysodnm.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_F074RWqxOEbxVizbllZHQA_vx3vUntt';

  let authSession = JSON.parse(localStorage.getItem('toMotherSession') || 'null');
  let currentProfile = null;
  let isRegisterMode = false;

  const authOverlay = document.getElementById('auth-overlay');
  const leaderboardOverlay = document.getElementById('leaderboard-overlay');
  const profileBtnText = document.getElementById('profile-btn-text');
  const authTitle = document.getElementById('auth-title');
  const authForm = document.getElementById('auth-form');
  const profileView = document.getElementById('profile-view');
  const authEmail = document.getElementById('auth-email');
  const authUsername = document.getElementById('auth-username');
  const authPassword = document.getElementById('auth-password');
  const authError = document.getElementById('auth-error');
  const authSubmitBtn = document.getElementById('auth-submit-btn');
  const authSwitchBtn = document.getElementById('auth-switch-btn');

    async function sbRequest(path, options = {}) {
    const headers = {
      'apikey': SUPABASE_KEY,
      'Content-Type': 'application/json',
      ...(authSession?.access_token ? { 'Authorization': `Bearer ${authSession.access_token}` } : {}),
      ...options.headers
    };
    const res = await fetch(`${SUPABASE_URL}${path}`, { ...options, headers });
    const text = await res.text();
    const data = text ? JSON.parse(text) : null;
    if (!res.ok) throw new Error(data?.msg || data?.message || data?.error_description || `Ошибка ${res.status}`);
    return data;
  }

  function updateAuthUI() {
    const dict = translations[currentLang];
    if (authSession && currentProfile) {
      profileBtnText.textContent = currentProfile.username;
      authForm.classList.add('hidden');
      profileView.classList.remove('hidden');
      authTitle.textContent = dict.authLoginTitle;
      document.getElementById('logged-username').textContent = currentProfile.username;
      document.getElementById('logged-best').textContent = Math.max(bestScore, currentProfile.best_score || 0);
    } else {
      profileBtnText.textContent = dict.loginBtn;
      authForm.classList.remove('hidden');
      profileView.classList.add('hidden');
      authTitle.textContent = isRegisterMode ? dict.authRegisterTitle : dict.authLoginTitle;
      authUsername.classList.toggle('hidden', !isRegisterMode);
      authSubmitBtn.textContent = isRegisterMode ? dict.signUpBtn : dict.signInBtn;
      authSwitchBtn.textContent = isRegisterMode ? dict.hasAccountBtn : dict.noAccountBtn;
    }
  }

    async function loadUserProfile() {
    if (!authSession?.user?.id) return;
    try {
      const rows = await sbRequest(`/rest/v1/profiles?id=eq.${authSession.user.id}&select=*`);
      if (rows && rows[0]) {
        currentProfile = rows[0];
        if (currentProfile.best_score > bestScore) {
          bestScore = currentProfile.best_score;
          localStorage.setItem('toMotherBest', bestScore);
          bestScoreEl.textContent = bestScore;
        } else if (bestScore > currentProfile.best_score) {
          await syncScoreToCloud(bestScore);
        }
      } else {
        const fallbackName = (authSession.user.email || 'Player').split('@')[0].slice(0, 16);
        const created = await sbRequest('/rest/v1/profiles', {
          method: 'POST',
          headers: { 'Prefer': 'return=representation' },
          body: JSON.stringify({
            id: authSession.user.id,
            username: fallbackName,
            best_score: Math.floor(bestScore)
          })
        });
        if (created && created[0]) currentProfile = created[0];
      }
    } catch (err) {
      console.error('Profile load error:', err);
      authSession = null;
      localStorage.removeItem('toMotherSession');
    }
    updateAuthUI();
  }

  async function syncScoreToCloud(newBest) {
    if (!authSession?.user?.id || !currentProfile) return;
    if (newBest <= (currentProfile.best_score || 0)) return;
    try {
      const rows = await sbRequest(`/rest/v1/profiles?id=eq.${authSession.user.id}`, {
        method: 'PATCH',
        headers: { 'Prefer': 'return=representation' },
        body: JSON.stringify({ best_score: newBest, updated_at: new Date().toISOString() })
      });
      if (rows && rows[0]) {
        currentProfile = rows[0];
        updateAuthUI();
      }
    } catch {}
  }

  async function openLeaderboard() {
    leaderboardOverlay.classList.remove('hidden');
    const listEl = document.getElementById('leaderboard-list');
    listEl.textContent = currentLang === 'ru' ? 'Загрузка...' : 'Loading...';
    try {
      const data = await sbRequest('/rest/v1/profiles?select=id,username,best_score&order=best_score.desc&limit=10');
      if (!data || data.length === 0) {
        listEl.textContent = currentLang === 'ru' ? 'Пока нет рекордов — стань первым!' : 'No scores yet — be the first!';
        return;
      }
      listEl.innerHTML = data.map((row, idx) => {
        const isMe = authSession?.user?.id === row.id;
        const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${idx + 1}.`;
        return `<div class="lb-row ${isMe ? 'lb-me' : ''}">
          <span class="lb-rank">${medal}</span>
          <span class="lb-name">${row.username.replace(/</g, '&lt;')}</span>
          <span class="lb-score">${row.best_score}</span>
        </div>`;
      }).join('');
    } catch {
      listEl.textContent = currentLang === 'ru' ? 'Не удалось загрузить таблицу' : 'Failed to load leaderboard';
    }
  }

  bindButton(document.getElementById('profile-btn'), () => {
    authError.classList.add('hidden');
    updateAuthUI();
    authOverlay.classList.remove('hidden');
  });

  bindButton(document.getElementById('auth-close-btn'), () => authOverlay.classList.add('hidden'));
  bindButton(document.getElementById('leaderboard-btn'), openLeaderboard);
  bindButton(document.getElementById('leaderboard-close-btn'), () => leaderboardOverlay.classList.add('hidden'));

  bindButton(authSwitchBtn, () => {
    isRegisterMode = !isRegisterMode;
    authError.classList.add('hidden');
    updateAuthUI();
  });

  bindButton(authSubmitBtn, async () => {
    const email = authEmail.value.trim();
    const password = authPassword.value;
    const username = authUsername.value.trim();
    authError.classList.add('hidden');

    if (!email || password.length < 6) {
      authError.textContent = currentLang === 'ru' ? 'Введите почту и пароль (мин. 6 символов)' : 'Enter email & password (min 6 chars)';
      authError.classList.remove('hidden');
      return;
    }

    authSubmitBtn.disabled = true;
    try {
      if (isRegisterMode) {
        if (username.length < 3) {
          throw new Error(currentLang === 'ru' ? 'Ник должен быть от 3 символов' : 'Nickname must be at least 3 chars');
        }
        const signUpData = await sbRequest('/auth/v1/signup', {
          method: 'POST',
          body: JSON.stringify({ email, password })
        });
        const session = signUpData.access_token ? signUpData : signUpData.session;
        const user = signUpData.user || session?.user;
        if (!session || !user) throw new Error('Отключите Confirm email в настройках Supabase');

        authSession = { access_token: session.access_token, user };
        localStorage.setItem('toMotherSession', JSON.stringify(authSession));

                try {
          await sbRequest('/rest/v1/profiles', {
            method: 'POST',
            body: JSON.stringify({ id: user.id, username, best_score: Math.floor(bestScore) })
          });
        } catch (profErr) {
          throw new Error(profErr.message.includes('duplicate') ? (currentLang === 'ru' ? 'Этот ник уже занят!' : 'Nickname already taken!') : profErr.message);
        }
        await loadUserProfile();
        authOverlay.classList.add('hidden');
      } else {
        const signInData = await sbRequest('/auth/v1/token?grant_type=password', {
          method: 'POST',
          body: JSON.stringify({ email, password })
        });
        authSession = { access_token: signInData.access_token, user: signInData.user };
        localStorage.setItem('toMotherSession', JSON.stringify(authSession));
        await loadUserProfile();
        authOverlay.classList.add('hidden');
      }
    } catch (err) {
      authError.textContent = err.message;
      authError.classList.remove('hidden');
    } finally {
      authSubmitBtn.disabled = false;
    }
  });

  bindButton(document.getElementById('logout-btn'), () => {
    authSession = null;
    currentProfile = null;
    localStorage.removeItem('toMotherSession');
    updateAuthUI();
  });

  if (authSession) loadUserProfile();

})();
