const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const overlay = document.getElementById('overlay');
const titleText = document.getElementById('title-text');
const subText = document.getElementById('sub-text');
const scoreEl = document.getElementById('score');
const hiScoreEl = document.getElementById('hi-score');

const W = canvas.width;
const H = canvas.height;
const GROUND_Y = H - 40;

// ─── Pixel art drawing helpers ───────────────────────────────────────────────

const COLOR = {
  dark: '#535353',
  mid:  '#888',
  light:'#ccc',
};

function px(x, y, w, h, color) {
  ctx.fillStyle = color || COLOR.dark;
  ctx.fillRect(x, y, w, h);
}

// ─── Dino sprite (pixel art) ─────────────────────────────────────────────────

const DINO_W = 44;
const DINO_H = 48;

// Each run frame is described as an array of [col, row, w, h] rects in a 44×48 grid
const DINO_BODY = [
  // head
  [8, 0, 28, 4],
  [4, 4, 32, 4],
  [4, 8, 36, 4],
  [4, 12, 36, 4],
  // eye
  [28, 4, 4, 4],
  // body
  [0, 16, 40, 4],
  [0, 20, 44, 4],
  [0, 24, 44, 4],
  [4, 28, 36, 4],
  [8, 32, 28, 4],
  // tail
  [0, 28, 4, 12],
];

const DINO_EYE = [28, 4, 4, 4];

// Leg positions per frame (two run frames + standing)
const LEG_FRAMES = {
  stand: [
    [12, 36, 8, 12], // left leg down
    [24, 36, 8, 12], // right leg down
  ],
  run1: [
    [12, 36, 8, 12],
    [24, 36, 4, 8], [28, 40, 8, 8],
  ],
  run2: [
    [12, 36, 4, 8], [8, 40, 8, 8],
    [24, 36, 8, 12],
  ],
  duck1: [
    [8, 40, 8, 8],
    [32, 40, 8, 8],
  ],
  duck2: [
    [8, 40, 12, 4], [8, 44, 8, 4],
    [28, 40, 12, 4], [32, 44, 8, 4],
  ],
};

function drawDino(x, y, frame, isDucking, isDead) {
  const baseColor = isDead ? '#888' : COLOR.dark;
  const eyeColor  = isDead ? '#888' : '#f7f7f7';

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));

  const offsetY = isDucking ? 14 : 0;

  if (!isDucking) {
    for (const [rx, ry, rw, rh] of DINO_BODY) {
      px(rx, ry + offsetY, rw, rh, baseColor);
    }
    // eye
    px(DINO_EYE[0], DINO_EYE[1] + offsetY, DINO_EYE[2], DINO_EYE[3], eyeColor);
  } else {
    // Ducking: smaller head, long body
    const duckBody = [
      [0, 14, 44, 4],
      [0, 18, 44, 4],
      [0, 22, 44, 4],
      [4, 26, 36, 4],
      [8, 10, 28, 4],
      [8, 6, 24, 4],
    ];
    for (const [rx, ry, rw, rh] of duckBody) {
      px(rx, ry, rw, rh, baseColor);
    }
    px(28, 10, 4, 4, eyeColor);
  }

  // Legs
  let legKey = 'stand';
  if (isDucking) legKey = frame === 0 ? 'duck1' : 'duck2';
  else           legKey = frame === 0 ? 'run1'  : 'run2';

  for (const [rx, ry, rw, rh] of LEG_FRAMES[legKey]) {
    px(rx, ry + offsetY, rw, rh, baseColor);
  }

  // Dead X eyes
  if (isDead) {
    ctx.fillStyle = COLOR.dark;
    ctx.font = 'bold 14px monospace';
    ctx.fillText('X', 24, 18 + offsetY);
  }

  ctx.restore();
}

// ─── Cactus sprites ───────────────────────────────────────────────────────────

const CACTUS_TYPES = [
  // [columnGroups], each group: {x, y, w, h}
  { // small single
    parts: [{x:4, y:0, w:8, h:32}, {x:0, y:8, w:16, h:4}, {x:0, y:8, w:4, h:-4+8}],
    w: 16, h: 32,
  },
  { // small double
    parts: [
      {x:4,  y:0,  w:8, h:32},
      {x:0,  y:8,  w:16, h:4},
      {x:18, y:0,  w:8, h:32},
      {x:14, y:8,  w:16, h:4},
    ],
    w: 34, h: 32,
  },
  { // tall single
    parts: [{x:4, y:0, w:8, h:48}, {x:0, y:12, w:16, h:4}, {x:0, y:20, w:4, h:-8}],
    w: 16, h: 48,
  },
  { // triple cluster
    parts: [
      {x:4,  y:0,  w:8, h:32},
      {x:0,  y:8,  w:16, h:4},
      {x:18, y:0,  w:8, h:44},
      {x:14, y:8,  w:16, h:4},
      {x:32, y:0,  w:8, h:32},
      {x:28, y:12, w:16, h:4},
    ],
    w: 48, h: 44,
  },
];

function drawCactus(x, y, type) {
  const ct = CACTUS_TYPES[type];
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y - ct.h));
  for (const p of ct.parts) {
    px(p.x, p.y, p.w, p.h, COLOR.dark);
  }
  ctx.restore();
}

// ─── Bird (pterodactyl) sprite ────────────────────────────────────────────────

function drawBird(x, y, wingUp) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  // body
  px(8, 8, 32, 8, COLOR.dark);
  px(4, 4, 40, 4, COLOR.dark);
  px(0, 4, 4, 12, COLOR.dark);
  // beak
  px(40, 8, 8, 4, COLOR.dark);
  // eye
  px(32, 6, 4, 4, '#f7f7f7');
  // wings
  if (wingUp) {
    px(8, 0, 28, 4, COLOR.dark);
    px(12, 4, 20, 4, COLOR.dark);
  } else {
    px(8, 16, 28, 4, COLOR.dark);
    px(12, 20, 20, 4, COLOR.dark);
  }
  ctx.restore();
}

// ─── Ground & clouds ─────────────────────────────────────────────────────────

function drawGround(offset) {
  ctx.fillStyle = COLOR.dark;
  ctx.fillRect(0, GROUND_Y, W, 2);

  // pebbles / dashes
  ctx.fillStyle = COLOR.mid;
  const pebbles = [20, 80, 150, 230, 310, 400, 480, 560, 640, 720];
  for (const bx of pebbles) {
    const rx = ((bx - offset % 800) + 800) % 800;
    ctx.fillRect(rx, GROUND_Y + 4, 6, 2);
    ctx.fillRect(rx + 12, GROUND_Y + 6, 3, 2);
  }
}

function drawCloud(x, y) {
  ctx.fillStyle = '#e0e0e0';
  const parts = [
    [0, 8, 16, 8], [16, 4, 8, 12], [24, 0, 8, 16], [32, 4, 8, 12], [40, 8, 16, 8],
  ];
  for (const [rx, ry, rw, rh] of parts) {
    ctx.fillRect(Math.round(x) + rx, Math.round(y) + ry, rw, rh);
  }
}

// ─── Game state ───────────────────────────────────────────────────────────────

const INITIAL_SPEED = 6;
const MAX_SPEED = 18;
const SPEED_INCREMENT = 0.0008;

let state;

function initState() {
  return {
    phase: 'idle',    // idle | running | dead
    score: 0,
    hiScore: state ? state.hiScore : 0,
    speed: INITIAL_SPEED,
    groundOffset: 0,
    frameTimer: 0,
    animFrame: 0,
    dino: {
      x: 60,
      y: GROUND_Y - DINO_H,
      vy: 0,
      jumping: false,
      ducking: false,
    },
    obstacles: [],
    birds: [],
    clouds: [
      { x: 200, y: 60 },
      { x: 500, y: 40 },
      { x: 700, y: 80 },
    ],
    nextObstacle: randomObstacleGap(),
    nextBird: randomBirdGap(),
    birdWingTimer: 0,
    birdWingFrame: 0,
  };
}

function randomObstacleGap() { return 400 + Math.random() * 400; }
function randomBirdGap()     { return 600 + Math.random() * 600; }

state = initState();

// ─── Input ────────────────────────────────────────────────────────────────────

function jump() {
  if (state.phase === 'idle') { startGame(); return; }
  if (state.phase === 'dead') { restartGame(); return; }
  if (!state.dino.jumping) {
    state.dino.vy = -18;
    state.dino.jumping = true;
    state.dino.ducking = false;
  }
}

function duck(active) {
  if (state.phase !== 'running') return;
  if (active && state.dino.jumping) {
    state.dino.vy = Math.max(state.dino.vy, 4); // fast-fall
  }
  state.dino.ducking = active && !state.dino.jumping;
}

document.addEventListener('keydown', e => {
  if (e.code === 'Space' || e.code === 'ArrowUp') { e.preventDefault(); jump(); }
  if (e.code === 'ArrowDown') { e.preventDefault(); duck(true); }
});
document.addEventListener('keyup', e => {
  if (e.code === 'ArrowDown') duck(false);
});
canvas.addEventListener('touchstart', e => { e.preventDefault(); jump(); }, { passive: false });
document.getElementById('overlay').addEventListener('click', () => {
  if (state.phase === 'idle') startGame();
  else if (state.phase === 'dead') restartGame();
});

// ─── Game flow ────────────────────────────────────────────────────────────────

function startGame() {
  state.phase = 'running';
  overlay.classList.add('hidden');
}

function restartGame() {
  const hi = state.hiScore;
  state = initState();
  state.hiScore = hi;
  state.phase = 'running';
  overlay.classList.add('hidden');
}

function gameOver() {
  if (state.score > state.hiScore) state.hiScore = state.score;
  state.phase = 'dead';
  titleText.textContent = 'Game Over';
  subText.innerHTML = 'Press <kbd>Space</kbd> or <kbd>↑</kbd> to restart';
  overlay.classList.remove('hidden');
}

// ─── Collision ────────────────────────────────────────────────────────────────

function hitBox(dino) {
  const pad = 6;
  if (dino.ducking) {
    return { x: dino.x + pad, y: dino.y + 14 + pad, w: DINO_W - pad * 2, h: DINO_H - 14 - pad * 2 };
  }
  return { x: dino.x + pad, y: dino.y + pad, w: DINO_W - pad * 2, h: DINO_H - pad * 2 };
}

function cactusHitBox(obs) {
  const ct = CACTUS_TYPES[obs.type];
  return { x: obs.x + 2, y: obs.y - ct.h + 2, w: ct.w - 4, h: ct.h - 4 };
}

function birdHitBox(b) {
  return { x: b.x + 4, y: b.y + 4, w: 44, h: 20 };
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x &&
         a.y < b.y + b.h && a.y + a.h > b.y;
}

// ─── Update ───────────────────────────────────────────────────────────────────

function update(dt) {
  if (state.phase !== 'running') return;

  // Speed ramp
  state.speed = Math.min(MAX_SPEED, state.speed + SPEED_INCREMENT * dt);

  // Score
  state.score = Math.min(99999, state.score + state.speed * dt * 0.01);

  // Ground scroll
  state.groundOffset += state.speed * dt * 0.1;

  // Clouds scroll slowly
  for (const c of state.clouds) {
    c.x -= 1.2 * dt * 0.05;
    if (c.x < -60) { c.x = W + 20; c.y = 30 + Math.random() * 60; }
  }

  // Dino physics
  const d = state.dino;
  if (d.jumping) {
    d.vy += 0.9 * (dt / 16);
    d.y += d.vy * (dt / 16);
    if (d.y >= GROUND_Y - DINO_H) {
      d.y = GROUND_Y - DINO_H;
      d.vy = 0;
      d.jumping = false;
    }
  }

  // Animation frame
  state.frameTimer += dt;
  if (state.frameTimer > 120) {
    state.frameTimer = 0;
    state.animFrame ^= 1;
  }

  // Bird wing
  state.birdWingTimer += dt;
  if (state.birdWingTimer > 200) {
    state.birdWingTimer = 0;
    state.birdWingFrame ^= 1;
  }

  // Spawn obstacles
  state.nextObstacle -= state.speed * dt * 0.1;
  if (state.nextObstacle <= 0) {
    state.obstacles.push({ x: W + 10, y: GROUND_Y, type: Math.floor(Math.random() * CACTUS_TYPES.length) });
    state.nextObstacle = randomObstacleGap();
  }

  // Move obstacles
  for (const obs of state.obstacles) obs.x -= state.speed * dt * 0.1;
  state.obstacles = state.obstacles.filter(o => o.x > -60);

  // Spawn birds (only after score 200)
  if (state.score > 200) {
    state.nextBird -= state.speed * dt * 0.1;
    if (state.nextBird <= 0) {
      const heights = [GROUND_Y - 60, GROUND_Y - 90, GROUND_Y - 120];
      const by = heights[Math.floor(Math.random() * heights.length)];
      state.birds.push({ x: W + 10, y: by });
      state.nextBird = randomBirdGap();
    }
  }

  for (const b of state.birds) b.x -= (state.speed + 1) * dt * 0.1;
  state.birds = state.birds.filter(b => b.x > -60);

  // Collision check
  const dbox = hitBox(d);
  for (const obs of state.obstacles) {
    if (rectsOverlap(dbox, cactusHitBox(obs))) { gameOver(); return; }
  }
  for (const b of state.birds) {
    if (rectsOverlap(dbox, birdHitBox(b))) { gameOver(); return; }
  }
}

// ─── Draw ─────────────────────────────────────────────────────────────────────

function draw() {
  ctx.clearRect(0, 0, W, H);

  // Background
  ctx.fillStyle = '#f7f7f7';
  ctx.fillRect(0, 0, W, H);

  // Clouds
  for (const c of state.clouds) drawCloud(c.x, c.y);

  // Ground
  drawGround(state.groundOffset);

  // Obstacles
  for (const obs of state.obstacles) drawCactus(obs.x, obs.y, obs.type);

  // Birds
  for (const b of state.birds) drawBird(b.x, b.y - 28, state.birdWingFrame === 0);

  // Dino
  const d = state.dino;
  drawDino(d.x, d.y, state.animFrame, d.ducking, state.phase === 'dead');

  // Score display
  const sc = Math.floor(state.score).toString().padStart(5, '0');
  scoreEl.textContent = sc;
  hiScoreEl.textContent = Math.floor(state.hiScore).toString().padStart(5, '0');

  // Flash score every 100 pts milestone
  if (Math.floor(state.score) % 100 === 0 && state.score > 0) {
    scoreEl.style.opacity = (Date.now() % 400 < 200) ? '0' : '1';
  } else {
    scoreEl.style.opacity = '1';
  }
}

// ─── Loop ─────────────────────────────────────────────────────────────────────

let last = null;
function loop(ts) {
  const dt = last ? Math.min(ts - last, 50) : 16;
  last = ts;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

// Initial draw so canvas isn't blank behind overlay
draw();
requestAnimationFrame(loop);
