(() => {
  // src/config.ts
  var BOARD_ROWS = 5;
  var BOARD_COLS = 10;
  var TOTAL_SQUARES = 50;
  var PLAYER_THEMES = [
    { name: "Player 1", shortLabel: "P1", color: "#F5D061", glow: "rgba(245, 208, 97, 0.85)" },
    { name: "Player 2", shortLabel: "P2", color: "#38E8FF", glow: "rgba(56, 232, 255, 0.85)" },
    { name: "Player 3", shortLabel: "P3", color: "#FF4D7D", glow: "rgba(255, 77, 125, 0.85)" },
    { name: "Player 4", shortLabel: "P4", color: "#B36BFF", glow: "rgba(179, 107, 255, 0.85)" }
  ];
  var LADDERS = [
    { id: "L1", from: 3, to: 16 },
    { id: "L2", from: 11, to: 28 },
    { id: "L3", from: 20, to: 37 },
    { id: "L4", from: 32, to: 46 }
  ];
  var SNAKES = [
    {
      id: "Sim",
      name: "Simon sir",
      head: 47,
      tail: 19,
      imagePath: "assets/snakes/Sim.png",
      bodyPrimary: "#2F9E44",
      bodySecondary: "#F5D061",
      bellyColor: "#E9C46A",
      captions: [
        "Simon sir got you! Poli sanam!",
        "Simon sir says: Ente ponno, down you go!"
      ],
      curveSign: 1
    },
    {
      id: "Sij",
      name: "Siju sir",
      head: 38,
      tail: 14,
      imagePath: "assets/snakes/Sij.png",
      bodyPrimary: "#2F9E44",
      bodySecondary: "#F5D061",
      bellyColor: "#E9C46A",
      captions: [
        "Siju sir says: Back you go, mone!",
        "Siju sir caught you! Adipoli slide!"
      ],
      curveSign: -1
    },
    {
      id: "Sher",
      name: "Sherin Miss",
      head: 29,
      tail: 9,
      imagePath: "assets/snakes/Sher.png",
      bodyPrimary: "#2F9E44",
      bodySecondary: "#F5D061",
      bellyColor: "#E9C46A",
      captions: [
        "Sherin Miss strikes! Scene contra!",
        "Sherin Miss says: Poyi poyi, back to 9!"
      ],
      curveSign: 1
    },
    {
      id: "Aid",
      name: "Aida Miss",
      head: 22,
      tail: 4,
      imagePath: "assets/snakes/Aid.png",
      bodyPrimary: "#2F9E44",
      bodySecondary: "#F5D061",
      bellyColor: "#E9C46A",
      captions: [
        "Aida Miss caught you slipping! Ayyo!",
        "Aida Miss says: Nice try, machane!"
      ],
      curveSign: -1
    }
  ];
  function squareToGrid(sq) {
    const clamped = Math.max(1, Math.min(TOTAL_SQUARES, sq));
    const zeroBased = clamped - 1;
    const row = Math.floor(zeroBased / BOARD_COLS);
    const offset = zeroBased % BOARD_COLS;
    const col = row % 2 === 0 ? offset : BOARD_COLS - 1 - offset;
    return { row, col };
  }
  function squareToCenter(sq, layout) {
    const { row, col } = squareToGrid(sq);
    const visualRow = BOARD_ROWS - 1 - row;
    return {
      x: layout.boardX + (col + 0.5) * layout.cellW,
      y: layout.boardY + (visualRow + 0.5) * layout.cellH
    };
  }
  function sampleSnakeSpine(snake, layout, t) {
    const p0 = squareToCenter(snake.head, layout);
    const p3 = squareToCenter(snake.tail, layout);
    const dx = p3.x - p0.x;
    const dy = p3.y - p0.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const amp = Math.min(layout.cellW * 1.15, len * 0.24) * snake.curveSign;
    const p1 = {
      x: p0.x + dx * 0.33 + nx * amp,
      y: p0.y + dy * 0.33 + ny * amp
    };
    const p2 = {
      x: p0.x + dx * 0.68 - nx * amp * 0.9,
      y: p0.y + dy * 0.68 - ny * amp * 0.9
    };
    const u = 1 - t;
    const tt = t * t;
    const uu = u * u;
    const uuu = uu * u;
    const ttt = tt * t;
    return {
      x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
      y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y
    };
  }
  function computeBoardLayout(canvasW, canvasH) {
    const padX = Math.max(14, canvasW * 0.032);
    const padTop = Math.max(22, canvasH * 0.065);
    const padBottom = Math.max(14, canvasH * 0.038);
    const availW = Math.max(100, canvasW - padX * 2);
    const availH = Math.max(100, canvasH - padTop - padBottom);
    const aspect = canvasW < canvasH ? 1.52 : 1.92;
    let boardW = availW;
    let boardH = boardW / aspect;
    if (boardH > availH) {
      boardH = availH;
      boardW = boardH * aspect;
    }
    const boardX = (canvasW - boardW) / 2;
    const boardY = padTop + (availH - boardH) / 2;
    return {
      canvasW,
      canvasH,
      boardX,
      boardY,
      boardW,
      boardH,
      cellW: boardW / BOARD_COLS,
      cellH: boardH / BOARD_ROWS
    };
  }

  // src/game.ts
  function makeTokenLabel(name, index, isAI) {
    if (isAI) return "AI";
    const trimmed = name.trim();
    if (!trimmed || /^player\s*\d+$/i.test(trimmed)) {
      return `P${index + 1}`;
    }
    const words = trimmed.split(/\s+/).filter(Boolean);
    if (words.length >= 2) {
      return (words[0][0] + words[1][0]).toUpperCase();
    }
    return trimmed.slice(0, 2).toUpperCase();
  }
  var SnakesAndLaddersGame = class {
    constructor(renderer, sound, ui, initialW, initialH) {
      this.renderer = renderer;
      this.sound = sound;
      this.ui = ui;
      this.layout = computeBoardLayout(initialW, initialH);
      this.resetCameraImmediate();
      this.setupPlayers("ai", 2);
    }
    renderer;
    sound;
    ui;
    screen = "title";
    mode = "ai";
    playerCount = 2;
    customNames = [];
    players = [];
    currentPlayerIdx = 0;
    phase = "idle";
    lastRoll = 6;
    winner = null;
    paused = false;
    layout;
    time = 0;
    particles = [];
    // Camera state
    cameraZoom = 1;
    targetZoom = 1;
    cameraFocusX = 0;
    cameraFocusY = 0;
    targetFocusX = 0;
    targetFocusY = 0;
    shakeTimer = 0;
    shakeIntensity = 0;
    // Turn animation state
    rollTimer = 0;
    pendingRollValue = 1;
    queuedRollOverride = null;
    aiThinkTimer = 0;
    luckySixEarned = false;
    // Hop queue
    hopQueue = [];
    hopFrom = 1;
    hopTo = 1;
    hopProgress = 0;
    hopDuration = 0.22;
    // Ladder lift & Snake eat states
    ladderLift = null;
    snakeEat = null;
    highlightSquare = null;
    toastTimer = 0;
    resize(w, h) {
      this.layout = computeBoardLayout(w, h);
      if (this.phase === "idle" || this.screen !== "playing") {
        this.resetCameraImmediate();
      }
      this.syncAllPlayerPositions();
    }
    setupPlayers(mode, count, customNames) {
      this.mode = mode;
      this.playerCount = Math.max(1, Math.min(4, count));
      if (customNames) {
        this.customNames = customNames.slice();
      }
      this.players = [];
      const total = mode === "ai" ? 2 : this.playerCount;
      for (let i = 0; i < total; i++) {
        const theme = PLAYER_THEMES[i];
        const isAI = mode === "ai" && i === 1;
        const rawName = (this.customNames[i] ?? "").trim();
        const displayName = isAI ? "AI" : rawName || theme.name;
        const startPt = squareToCenter(1, this.layout);
        this.players.push({
          id: i,
          name: displayName,
          shortLabel: makeTokenLabel(displayName, i, isAI),
          isAI,
          color: theme.color,
          glow: theme.glow,
          position: 1,
          visualX: startPt.x,
          visualY: startPt.y,
          hopHeight: 0,
          scale: 1,
          alpha: 1,
          rolls: 0,
          laddersClimbed: 0,
          snakeBites: 0
        });
      }
      this.currentPlayerIdx = 0;
      this.phase = "idle";
      this.winner = null;
      this.ladderLift = null;
      this.snakeEat = null;
      this.hopQueue = [];
      this.highlightSquare = null;
      this.luckySixEarned = false;
      this.aiThinkTimer = 0;
      this.particles = [];
      this.resetCameraImmediate();
      this.ui.onSnakePopup(null);
      this.ui.onToast(null);
      this.ui.onPlayersChanged(this.players, this.currentPlayerIdx);
      this.updateTurnPrompt();
    }
    startMatch(mode, count, customNames) {
      this.sound.unlockAndStartBgm();
      this.sound.play("ui_click");
      this.setupPlayers(mode, count, customNames);
      this.screen = "playing";
      this.ui.onScreenChanged("playing", null);
      this.ui.onDiceVisual(this.lastRoll, false);
    }
    restartMatch() {
      this.sound.unlockAndStartBgm();
      this.sound.play("ui_click");
      this.setupPlayers(this.mode, this.playerCount, this.customNames);
      this.screen = "playing";
      this.ui.onScreenChanged("playing", null);
      this.ui.onDiceVisual(this.lastRoll, false);
    }
    openSetup() {
      this.sound.play("ui_click");
      this.setupPlayers(this.mode, this.playerCount, this.customNames);
      this.screen = "title";
      this.ui.onScreenChanged("title", null);
    }
    forceRoll(value) {
      this.queuedRollOverride = Math.max(1, Math.min(6, Math.round(value)));
    }
    triggerSnakeDemo(snakeId = "Sim") {
      if (this.screen !== "playing") {
        this.startMatch(this.mode, this.playerCount);
      }
      const snake = SNAKES.find((s) => s.id === snakeId) ?? SNAKES[0];
      const p = this.players[this.currentPlayerIdx];
      p.position = snake.head;
      const pt = squareToCenter(snake.head, this.layout);
      p.visualX = pt.x;
      p.visualY = pt.y;
      p.hopHeight = 0;
      p.scale = 1;
      p.alpha = 1;
      this.hopQueue = [];
      this.ladderLift = null;
      this.beginSnakeEat(snake);
    }
    requestRoll() {
      if (this.screen !== "playing" || this.phase !== "idle") return;
      const current = this.players[this.currentPlayerIdx];
      if (!current || current.isAI) return;
      this.sound.unlockAndStartBgm();
      this.beginDiceRoll();
    }
    beginDiceRoll() {
      this.phase = "rolling";
      this.rollTimer = 0.56;
      const roll = this.queuedRollOverride ?? Math.floor(Math.random() * 6) + 1;
      this.queuedRollOverride = null;
      this.pendingRollValue = roll;
      this.players[this.currentPlayerIdx].rolls += 1;
      this.sound.play("dice_roll");
      this.ui.onDiceVisual(roll, true);
      this.ui.onTurnStatus(`${this.players[this.currentPlayerIdx].name} rolling...`, false, "ROLLING...");
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate(14);
      }
    }
    update(dt) {
      if (this.paused) return;
      const clampedDt = Math.min(dt, 0.05);
      this.time += clampedDt;
      const camLerp = 1 - Math.exp(-clampedDt * 7.5);
      this.cameraZoom += (this.targetZoom - this.cameraZoom) * camLerp;
      this.cameraFocusX += (this.targetFocusX - this.cameraFocusX) * camLerp;
      this.cameraFocusY += (this.targetFocusY - this.cameraFocusY) * camLerp;
      if (this.shakeTimer > 0) {
        this.shakeTimer = Math.max(0, this.shakeTimer - clampedDt);
      }
      if (this.toastTimer > 0) {
        this.toastTimer -= clampedDt;
        if (this.toastTimer <= 0) {
          this.ui.onToast(null);
        }
      }
      this.updateParticles(clampedDt);
      if (this.screen === "gameover") {
        if (Math.random() < clampedDt * 24) {
          this.spawnConfettiBurst(3);
        }
        return;
      }
      if (this.screen !== "playing") return;
      if (this.phase === "idle") {
        const current = this.players[this.currentPlayerIdx];
        if (current?.isAI) {
          this.aiThinkTimer += clampedDt;
          if (this.aiThinkTimer >= 0.65) {
            this.aiThinkTimer = 0;
            this.beginDiceRoll();
          }
        }
        return;
      }
      if (this.phase === "rolling") {
        this.rollTimer -= clampedDt;
        if (this.rollTimer <= 0) {
          this.lastRoll = this.pendingRollValue;
          this.ui.onDiceVisual(this.lastRoll, false);
          this.startHopSequence(this.lastRoll);
        }
        return;
      }
      if (this.phase === "hopping") {
        this.updateHopping(clampedDt);
        return;
      }
      if (this.phase === "ladder_lift") {
        this.updateLadderLift(clampedDt);
        return;
      }
      if (this.phase === "snake_zoom" || this.phase === "snake_chomp" || this.phase === "snake_bulge" || this.phase === "snake_spit" || this.phase === "snake_settle") {
        this.updateSnakeEat(clampedDt);
      }
    }
    render(ctx) {
      const shakeMag = this.shakeTimer > 0 ? this.shakeIntensity * (this.shakeTimer / 0.35) : 0;
      const shakeX = shakeMag > 0 ? Math.sin(this.time * 75) * shakeMag : 0;
      const shakeY = shakeMag > 0 ? Math.cos(this.time * 63) * shakeMag * 0.7 : 0;
      this.renderer.render(ctx, {
        layout: this.layout,
        players: this.players,
        currentPlayerIdx: this.currentPlayerIdx,
        time: this.time,
        cameraZoom: this.cameraZoom,
        cameraFocusX: this.cameraFocusX,
        cameraFocusY: this.cameraFocusY,
        shakeX,
        shakeY,
        snakeEat: this.snakeEat,
        ladderLift: this.ladderLift,
        particles: this.particles,
        highlightSquare: this.highlightSquare
      });
    }
    startHopSequence(roll) {
      const player = this.players[this.currentPlayerIdx];
      this.luckySixEarned = roll === 6;
      if (this.luckySixEarned) {
        this.sound.play("lucky_six");
        this.showToast("LUCKY 6 BOOST! BONUS TURN!", 1.8);
        this.spawnSparkles(player.visualX, player.visualY, 16, "#FFE68A");
      }
      const path = [];
      let cur = player.position;
      let dir = 1;
      let bounced = false;
      for (let step = 0; step < roll; step++) {
        if (cur === TOTAL_SQUARES) {
          dir = -1;
          bounced = true;
        }
        cur += dir;
        path.push(cur);
      }
      if (bounced && !this.luckySixEarned) {
        this.showToast("BOUNCE BACK FROM 50!", 1.5);
      }
      this.hopQueue = path;
      this.phase = "hopping";
      this.advanceNextHop();
    }
    advanceNextHop() {
      const player = this.players[this.currentPlayerIdx];
      const nextSq = this.hopQueue.shift();
      if (nextSq === void 0) {
        player.hopHeight = 0;
        this.highlightSquare = null;
        this.resolveLandingSquare();
        return;
      }
      this.hopFrom = player.position;
      this.hopTo = nextSq;
      this.hopProgress = 0;
      this.highlightSquare = nextSq;
      this.sound.play("hop", 0.93 + Math.random() * 0.14);
    }
    updateHopping(dt) {
      const player = this.players[this.currentPlayerIdx];
      this.hopProgress += dt / this.hopDuration;
      const p0 = squareToCenter(this.hopFrom, this.layout);
      const p1 = squareToCenter(this.hopTo, this.layout);
      const t = Math.min(1, this.hopProgress);
      player.visualX = p0.x + (p1.x - p0.x) * t;
      player.visualY = p0.y + (p1.y - p0.y) * t;
      const maxArc = Math.max(14, Math.min(this.layout.cellW, this.layout.cellH) * 0.38);
      player.hopHeight = Math.sin(t * Math.PI) * maxArc;
      if (t >= 1) {
        player.position = this.hopTo;
        player.visualX = p1.x;
        player.visualY = p1.y;
        player.hopHeight = 0;
        this.ui.onPlayersChanged(this.players, this.currentPlayerIdx);
        this.advanceNextHop();
      }
    }
    resolveLandingSquare() {
      const player = this.players[this.currentPlayerIdx];
      if (player.position === TOTAL_SQUARES) {
        this.triggerVictory(player);
        return;
      }
      const ladder = LADDERS.find((l) => l.from === player.position);
      if (ladder) {
        player.laddersClimbed += 1;
        this.sound.play("ladder_chime");
        this.showToast(`GOLDEN LADDER! ${ladder.from} \u2192 ${ladder.to}`, 1.7);
        this.ladderLift = {
          ladder,
          playerIdx: this.currentPlayerIdx,
          t: 0,
          startPos: squareToCenter(ladder.from, this.layout),
          endPos: squareToCenter(ladder.to, this.layout)
        };
        this.phase = "ladder_lift";
        return;
      }
      const snake = SNAKES.find((s) => s.head === player.position);
      if (snake) {
        player.snakeBites += 1;
        this.beginSnakeEat(snake);
        return;
      }
      this.finishTurn();
    }
    updateLadderLift(dt) {
      if (!this.ladderLift) return;
      const lift = this.ladderLift;
      const player = this.players[lift.playerIdx];
      lift.t = Math.min(1, lift.t + dt / 0.92);
      const ease = 1 - Math.pow(1 - lift.t, 3);
      player.visualX = lift.startPos.x + (lift.endPos.x - lift.startPos.x) * ease;
      player.visualY = lift.startPos.y + (lift.endPos.y - lift.startPos.y) * ease;
      player.hopHeight = Math.sin(lift.t * Math.PI) * 10;
      if (Math.random() < dt * 36) {
        this.spawnSparkles(player.visualX, player.visualY + 8, 2, "#FFE68A");
      }
      if (lift.t >= 1) {
        player.position = lift.ladder.to;
        player.visualX = lift.endPos.x;
        player.visualY = lift.endPos.y;
        player.hopHeight = 0;
        this.spawnSparkles(lift.endPos.x, lift.endPos.y, 18, "#F5D061");
        this.ladderLift = null;
        this.ui.onPlayersChanged(this.players, this.currentPlayerIdx);
        if (player.position === TOTAL_SQUARES) {
          this.triggerVictory(player);
        } else {
          this.finishTurn();
        }
      }
    }
    beginSnakeEat(snake) {
      const caption = snake.captions[Math.floor(Math.random() * snake.captions.length)];
      this.snakeEat = {
        snake,
        playerIdx: this.currentPlayerIdx,
        phaseTimer: 0,
        bulgeT: -1,
        headScale: 1,
        headOffsetX: 0,
        headOffsetY: 0,
        caption
      };
      const headPt = squareToCenter(snake.head, this.layout);
      const tailPt = squareToCenter(snake.tail, this.layout);
      this.targetZoom = 1.38;
      this.targetFocusX = headPt.x * 0.72 + tailPt.x * 0.28;
      this.targetFocusY = headPt.y * 0.72 + tailPt.y * 0.28;
      this.phase = "snake_zoom";
      this.ui.onTurnStatus(`${snake.name} strikes!`, false, "CHOMP!");
    }
    updateSnakeEat(dt) {
      if (!this.snakeEat) return;
      const eat = this.snakeEat;
      const player = this.players[eat.playerIdx];
      const headPt = squareToCenter(eat.snake.head, this.layout);
      const tailPt = squareToCenter(eat.snake.tail, this.layout);
      eat.phaseTimer += dt;
      if (this.phase === "snake_zoom") {
        const t = Math.min(1, eat.phaseTimer / 0.38);
        eat.headScale = 1 + t * 0.14;
        if (eat.phaseTimer >= 0.38) {
          this.phase = "snake_chomp";
          eat.phaseTimer = 0;
          this.sound.play("snake_chomp");
          this.ui.onSnakePopup(eat.snake, eat.caption, player);
          this.triggerShake(6, 0.22);
        }
        return;
      }
      if (this.phase === "snake_chomp") {
        const dur = 0.82;
        const t = Math.min(1, eat.phaseTimer / dur);
        const lunge = Math.sin(t * Math.PI);
        eat.headScale = 1.14 + lunge * 0.3;
        eat.headOffsetY = -lunge * 10;
        const mouthX = headPt.x;
        const mouthY = headPt.y - Math.min(this.layout.cellW, this.layout.cellH) * 0.22;
        player.visualX = headPt.x + (mouthX - headPt.x) * t;
        player.visualY = headPt.y + (mouthY - headPt.y) * t;
        player.scale = Math.max(0.05, 1 - t * 0.95);
        player.alpha = Math.max(0, 1 - Math.max(0, (t - 0.55) / 0.45));
        if (t > 0.35 && t < 0.45 && Math.random() < 0.5) {
          this.spawnSparkles(mouthX, mouthY, 4, "#FF8C69");
        }
        if (eat.phaseTimer >= dur) {
          eat.headScale = 1.06;
          eat.headOffsetY = 0;
          player.alpha = 0;
          eat.bulgeT = 0;
          eat.phaseTimer = 0;
          this.phase = "snake_bulge";
          this.sound.play("snake_bulge");
          this.targetFocusX = headPt.x * 0.35 + tailPt.x * 0.65;
          this.targetFocusY = headPt.y * 0.35 + tailPt.y * 0.65;
        }
        return;
      }
      if (this.phase === "snake_bulge") {
        const dur = 0.98;
        const t = Math.min(1, eat.phaseTimer / dur);
        eat.bulgeT = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const pt = sampleSnakeSpine(eat.snake, this.layout, eat.bulgeT);
        player.visualX = pt.x;
        player.visualY = pt.y;
        if (eat.phaseTimer >= dur) {
          eat.bulgeT = -1;
          eat.phaseTimer = 0;
          this.phase = "snake_spit";
          player.position = eat.snake.tail;
          player.visualX = tailPt.x;
          player.visualY = tailPt.y;
          player.alpha = 1;
          player.scale = 0.2;
          this.sound.play("snake_boing");
          this.triggerShake(10, 0.32);
          this.spawnSparkles(tailPt.x, tailPt.y, 20, player.color);
          if (typeof navigator !== "undefined" && navigator.vibrate) {
            navigator.vibrate([25, 40, 25]);
          }
          this.ui.onPlayersChanged(this.players, this.currentPlayerIdx);
        }
        return;
      }
      if (this.phase === "snake_spit") {
        const dur = 0.52;
        const t = Math.min(1, eat.phaseTimer / dur);
        const overshoot = 1 + Math.sin(t * Math.PI * 1.5) * (1 - t) * 0.45;
        player.scale = Math.min(1.25, 0.2 + t * 0.8) * overshoot;
        player.hopHeight = Math.abs(Math.sin(t * Math.PI * 2)) * (1 - t * 0.6) * 28;
        eat.headScale = 1.06 - t * 0.06;
        if (eat.phaseTimer >= dur) {
          player.scale = 1;
          player.hopHeight = 0;
          eat.headScale = 1;
          eat.phaseTimer = 0;
          this.phase = "snake_settle";
          this.resetCameraTarget();
        }
        return;
      }
      if (this.phase === "snake_settle") {
        if (eat.phaseTimer >= 0.42) {
          this.snakeEat = null;
          this.ui.onSnakePopup(null);
          this.finishTurn();
        }
      }
    }
    finishTurn() {
      this.phase = "idle";
      this.aiThinkTimer = 0;
      if (!this.luckySixEarned) {
        this.currentPlayerIdx = (this.currentPlayerIdx + 1) % this.players.length;
      } else {
        this.luckySixEarned = false;
      }
      this.ui.onPlayersChanged(this.players, this.currentPlayerIdx);
      this.updateTurnPrompt();
    }
    triggerVictory(winner) {
      this.winner = winner;
      this.screen = "gameover";
      this.phase = "idle";
      this.resetCameraTarget();
      this.sound.play("victory");
      this.spawnConfettiBurst(85);
      this.ui.onScreenChanged("gameover", winner);
    }
    updateTurnPrompt() {
      const p = this.players[this.currentPlayerIdx];
      if (!p) return;
      if (p.isAI) {
        this.ui.onTurnStatus(`${p.name} thinking...`, false, "BOT TURN");
      } else {
        this.ui.onTurnStatus(`${p.name}'s Turn`, true, "ROLL DICE");
      }
    }
    showToast(text, duration = 1.6) {
      this.toastTimer = duration;
      this.ui.onToast(text);
    }
    triggerShake(intensity, duration) {
      this.shakeIntensity = intensity;
      this.shakeTimer = duration;
    }
    resetCameraImmediate() {
      this.cameraZoom = 1;
      this.targetZoom = 1;
      this.cameraFocusX = this.layout.canvasW / 2;
      this.cameraFocusY = this.layout.canvasH / 2;
      this.targetFocusX = this.cameraFocusX;
      this.targetFocusY = this.cameraFocusY;
    }
    resetCameraTarget() {
      this.targetZoom = 1;
      this.targetFocusX = this.layout.canvasW / 2;
      this.targetFocusY = this.layout.canvasH / 2;
    }
    syncAllPlayerPositions() {
      for (const p of this.players) {
        const pt = squareToCenter(p.position, this.layout);
        p.visualX = pt.x;
        p.visualY = pt.y;
      }
    }
    spawnSparkles(x, y, count, color) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 35 + Math.random() * 115;
        const life = 0.45 + Math.random() * 0.45;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 20,
          size: 4 + Math.random() * 5,
          color: i % 3 === 0 ? "#FFFFFF" : color,
          alpha: 1,
          life,
          maxLife: life,
          shape: "sparkle",
          rotation: Math.random() * Math.PI,
          vRot: (Math.random() - 0.5) * 8
        });
      }
    }
    spawnConfettiBurst(count) {
      const colors = ["#F5D061", "#FFE89A", "#38E8FF", "#FF4D7D", "#B36BFF", "#52D17A"];
      for (let i = 0; i < count; i++) {
        const life = 2.2 + Math.random() * 1.8;
        this.particles.push({
          x: Math.random() * this.layout.canvasW,
          y: -12 - Math.random() * 40,
          vx: (Math.random() - 0.5) * 90,
          vy: 85 + Math.random() * 140,
          size: 6 + Math.random() * 6,
          color: colors[i % colors.length],
          alpha: 1,
          life,
          maxLife: life,
          shape: "confetti",
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 10
        });
      }
    }
    updateParticles(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rotation += p.vRot * dt;
        if (p.shape === "confetti") {
          p.vx += Math.sin(this.time * 5 + i) * 12 * dt;
        } else {
          p.vy += 120 * dt;
        }
        p.alpha = Math.min(1, p.life / (p.maxLife * 0.4));
      }
    }
  };

  // src/renderer.ts
  var BoardRenderer = class {
    snakeImages = /* @__PURE__ */ new Map();
    async loadImages() {
      await Promise.all(
        SNAKES.map(
          (s) => new Promise((resolve) => {
            const img = new Image();
            img.onload = () => {
              this.snakeImages.set(s.id, img);
              resolve();
            };
            img.onerror = () => resolve();
            img.src = s.imagePath;
          })
        )
      );
    }
    render(ctx, state) {
      const { layout, time, cameraZoom, cameraFocusX, cameraFocusY, shakeX, shakeY } = state;
      const { canvasW, canvasH } = layout;
      ctx.save();
      ctx.clearRect(0, 0, canvasW, canvasH);
      const cx = canvasW / 2;
      const cy = canvasH / 2;
      ctx.translate(cx + shakeX, cy + shakeY);
      ctx.scale(cameraZoom, cameraZoom);
      ctx.translate(-cameraFocusX, -cameraFocusY);
      this.drawBoardBase(ctx, layout, time, state.highlightSquare);
      this.drawLadders(ctx, layout, time);
      const activeSnakeId = state.snakeEat?.snake.id ?? null;
      for (const snake of SNAKES) {
        if (snake.id !== activeSnakeId) {
          this.drawSnakeBody(ctx, snake, layout, time, null, null);
        }
      }
      for (const snake of SNAKES) {
        if (snake.id !== activeSnakeId) {
          this.drawSnakeHead(ctx, snake, layout, time, null);
        }
      }
      if (state.snakeEat) {
        ctx.save();
        ctx.fillStyle = "rgba(6, 6, 10, 0.56)";
        ctx.fillRect(-canvasW, -canvasH, canvasW * 3, canvasH * 3);
        ctx.restore();
        const victim = state.players[state.snakeEat.playerIdx];
        this.drawSnakeBody(ctx, state.snakeEat.snake, layout, time, state.snakeEat, victim);
      }
      if (state.ladderLift) {
        this.drawMagicCarpet(ctx, state.ladderLift, layout, time);
      }
      this.drawPlayers(ctx, state);
      if (state.snakeEat) {
        this.drawSnakeHead(ctx, state.snakeEat.snake, layout, time, state.snakeEat);
      }
      this.drawParticles(ctx, state.particles, false);
      ctx.restore();
      this.drawParticles(ctx, state.particles, true);
    }
    drawBoardBase(ctx, layout, time, highlightSquare) {
      const { boardX, boardY, boardW, boardH, cellW, cellH } = layout;
      const fontFamily = '"Montserrat", "Century Gothic", "Avenir Next", system-ui, sans-serif';
      const framePad = Math.max(9, Math.min(cellW, cellH) * 0.19);
      const fx = boardX - framePad;
      const fy = boardY - framePad;
      const fw = boardW + framePad * 2;
      const fh = boardH + framePad * 2;
      const outerRadius = 14;
      ctx.save();
      ctx.shadowColor = "rgba(245, 208, 97, 0.42)";
      ctx.shadowBlur = 28;
      ctx.shadowOffsetY = 0;
      this.roundRect(ctx, fx, fy, fw, fh, outerRadius);
      ctx.fillStyle = "#C99B2E";
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.shadowColor = "rgba(0, 0, 0, 0.82)";
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 10;
      const frameGrad = ctx.createLinearGradient(fx, fy, fx + fw, fy + fh);
      frameGrad.addColorStop(0, "#FFF5C4");
      frameGrad.addColorStop(0.14, "#E8C04F");
      frameGrad.addColorStop(0.32, "#9E7318");
      frameGrad.addColorStop(0.5, "#FFF8D6");
      frameGrad.addColorStop(0.68, "#C99728");
      frameGrad.addColorStop(0.86, "#7E5A0F");
      frameGrad.addColorStop(1, "#F6D778");
      this.roundRect(ctx, fx, fy, fw, fh, outerRadius);
      ctx.fillStyle = frameGrad;
      ctx.fill();
      ctx.restore();
      ctx.save();
      this.roundRect(ctx, fx, fy, fw, fh, outerRadius);
      ctx.clip();
      const sheenPos = (Math.sin(time * 0.55) + 1) * 0.5 * (fw + fh) - fh * 0.5;
      const sheenGrad = ctx.createLinearGradient(
        fx + sheenPos - 80,
        fy,
        fx + sheenPos + 80,
        fy + fh * 0.65
      );
      sheenGrad.addColorStop(0, "rgba(255, 250, 220, 0)");
      sheenGrad.addColorStop(0.5, "rgba(255, 252, 232, 0.36)");
      sheenGrad.addColorStop(1, "rgba(255, 250, 220, 0)");
      ctx.fillStyle = sheenGrad;
      ctx.fillRect(fx, fy, fw, fh);
      ctx.restore();
      ctx.save();
      this.roundRect(ctx, fx + 1, fy + 1, fw - 2, fh - 2, outerRadius - 1);
      const bevelGrad = ctx.createLinearGradient(fx, fy, fx + fw, fy + fh);
      bevelGrad.addColorStop(0, "rgba(255, 252, 230, 0.92)");
      bevelGrad.addColorStop(0.45, "rgba(245, 208, 97, 0.45)");
      bevelGrad.addColorStop(1, "rgba(92, 62, 10, 0.85)");
      ctx.strokeStyle = bevelGrad;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      const inlayPad = Math.max(3, framePad * 0.36);
      this.roundRect(
        ctx,
        boardX - inlayPad,
        boardY - inlayPad,
        boardW + inlayPad * 2,
        boardH + inlayPad * 2,
        9
      );
      ctx.fillStyle = "#09090D";
      ctx.fill();
      this.roundRect(ctx, boardX - 1.5, boardY - 1.5, boardW + 3, boardH + 3, 7);
      ctx.strokeStyle = "rgba(255, 232, 148, 0.72)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
      const snakeHeadSet = new Set(SNAKES.map((s) => s.head));
      const ladderStartSet = new Set(LADDERS.map((l) => l.from));
      for (let sq = 1; sq <= 50; sq++) {
        const { row, col } = squareToGrid(sq);
        const visualRow = BOARD_ROWS - 1 - row;
        const x = boardX + col * cellW;
        const y = boardY + visualRow * cellH;
        const isGoldTile = sq % 2 === 1;
        if (sq === 50) {
          const g = ctx.createRadialGradient(
            x + cellW * 0.5,
            y + cellH * 0.5,
            2,
            x + cellW * 0.5,
            y + cellH * 0.5,
            Math.max(cellW, cellH) * 0.78
          );
          g.addColorStop(0, "#3D2F0E");
          g.addColorStop(0.65, "#19140A");
          g.addColorStop(1, "#0E0E12");
          ctx.fillStyle = g;
        } else if (isGoldTile) {
          const g = ctx.createLinearGradient(x, y, x + cellW, y + cellH);
          g.addColorStop(0, "#E6C460");
          g.addColorStop(0.5, "#CCA034");
          g.addColorStop(1, "#B38520");
          ctx.fillStyle = g;
        } else {
          const g = ctx.createLinearGradient(x, y, x + cellW, y + cellH);
          g.addColorStop(0, "#18181F");
          g.addColorStop(1, "#0D0D12");
          ctx.fillStyle = g;
        }
        ctx.fillRect(x + 0.6, y + 0.6, cellW - 1.2, cellH - 1.2);
        if (isGoldTile) {
          ctx.fillStyle = "rgba(255, 248, 212, 0.14)";
          ctx.fillRect(x + 1, y + 1, cellW - 2, Math.max(2, cellH * 0.14));
        }
        ctx.strokeStyle = sq === 50 ? "#F6D778" : highlightSquare === sq ? "#FFF5C4" : isGoldTile ? "rgba(72, 50, 8, 0.32)" : "rgba(212, 175, 55, 0.24)";
        ctx.lineWidth = sq === 50 || highlightSquare === sq ? 2 : 0.85;
        ctx.strokeRect(x + 1, y + 1, cellW - 2, cellH - 2);
        if (ladderStartSet.has(sq)) {
          const pulse = 0.12 + 0.07 * Math.sin(time * 3 + sq);
          ctx.fillStyle = isGoldTile ? `rgba(255, 250, 215, ${(pulse * 1.4).toFixed(3)})` : `rgba(245, 208, 97, ${pulse.toFixed(3)})`;
          ctx.fillRect(x + 2, y + 2, cellW - 4, cellH - 4);
        } else if (snakeHeadSet.has(sq)) {
          const pulse = 0.1 + 0.06 * Math.sin(time * 3.8 + sq);
          ctx.fillStyle = `rgba(220, 58, 58, ${pulse.toFixed(3)})`;
          ctx.fillRect(x + 2, y + 2, cellW - 4, cellH - 4);
        }
        const fontSize = Math.max(9.5, Math.min(cellW, cellH) * 0.23);
        ctx.font = `700 ${fontSize}px ${fontFamily}`;
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillStyle = sq === 50 ? "#FFE89A" : isGoldTile ? "#15120A" : "#F2CE68";
        ctx.fillText(String(sq), x + Math.max(4, cellW * 0.085), y + Math.max(3, cellH * 0.08));
        if (sq === 1) {
          ctx.font = `700 ${Math.max(8, fontSize * 0.72)}px ${fontFamily}`;
          ctx.textAlign = "right";
          ctx.textBaseline = "bottom";
          ctx.fillStyle = "rgba(20, 17, 10, 0.82)";
          ctx.fillText("START", x + cellW - 4, y + cellH - 3);
        } else if (sq === 50) {
          const crownPulse = 0.85 + 0.15 * Math.sin(time * 3.6);
          ctx.font = `700 ${Math.max(9.5, fontSize * 1.05)}px ${fontFamily}`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillStyle = `rgba(255, 228, 128, ${crownPulse.toFixed(2)})`;
          ctx.fillText("\u2605 WIN", x + cellW * 0.52, y + cellH * 0.62);
        }
        if (sq === 10 || sq === 20 || sq === 30 || sq === 40) {
          ctx.fillStyle = isGoldTile ? "rgba(20, 17, 10, 0.42)" : "rgba(242, 206, 104, 0.36)";
          ctx.font = `700 ${Math.max(9, fontSize * 0.88)}px ${fontFamily}`;
          ctx.textAlign = "right";
          ctx.textBaseline = "top";
          ctx.fillText("\u2191", x + cellW - 4, y + 3);
        } else if (sq % 10 === 5) {
          ctx.fillStyle = isGoldTile ? "rgba(20, 17, 10, 0.36)" : "rgba(242, 206, 104, 0.24)";
          ctx.font = `700 ${Math.max(8, fontSize * 0.82)}px ${fontFamily}`;
          ctx.textAlign = "right";
          ctx.textBaseline = "bottom";
          ctx.fillText(row % 2 === 0 ? "\u2192" : "\u2190", x + cellW - 4, y + cellH - 3);
        }
      }
    }
    drawLadders(ctx, layout, time) {
      const railHalf = Math.max(6, Math.min(layout.cellW, layout.cellH) * 0.16);
      for (const ladder of LADDERS) {
        const p0 = squareToCenter(ladder.from, layout);
        const p1 = squareToCenter(ladder.to, layout);
        const dx = p1.x - p0.x;
        const dy = p1.y - p0.y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len * railHalf;
        const ny = dx / len * railHalf;
        ctx.save();
        ctx.lineCap = "round";
        ctx.strokeStyle = "rgba(0, 0, 0, 0.62)";
        ctx.lineWidth = Math.max(5.5, railHalf * 0.68);
        ctx.beginPath();
        ctx.moveTo(p0.x + nx + 2, p0.y + ny + 4);
        ctx.lineTo(p1.x + nx + 2, p1.y + ny + 4);
        ctx.moveTo(p0.x - nx + 2, p0.y - ny + 4);
        ctx.lineTo(p1.x - nx + 2, p1.y - ny + 4);
        ctx.stroke();
        const grad = ctx.createLinearGradient(p0.x, p0.y, p1.x, p1.y);
        const shimmer = 0.5 + 0.5 * Math.sin(time * 2.5 + ladder.from);
        grad.addColorStop(0, "#C89926");
        grad.addColorStop(0.32 + shimmer * 0.22, "#FFF7C8");
        grad.addColorStop(0.7, "#E8BE48");
        grad.addColorStop(1, "#FFF6C2");
        const rungCount = Math.max(4, Math.floor(len / (Math.min(layout.cellW, layout.cellH) * 0.34)));
        for (let i = 1; i < rungCount; i++) {
          const t = i / rungCount;
          const rx = p0.x + dx * t;
          const ry = p0.y + dy * t;
          ctx.strokeStyle = "rgba(12, 10, 6, 0.85)";
          ctx.lineWidth = Math.max(4.2, railHalf * 0.48);
          ctx.beginPath();
          ctx.moveTo(rx + nx * 0.92, ry + ny * 0.92);
          ctx.lineTo(rx - nx * 0.92, ry - ny * 0.92);
          ctx.stroke();
          ctx.strokeStyle = grad;
          ctx.lineWidth = Math.max(2.4, railHalf * 0.3);
          ctx.beginPath();
          ctx.moveTo(rx + nx * 0.92, ry + ny * 0.92);
          ctx.lineTo(rx - nx * 0.92, ry - ny * 0.92);
          ctx.stroke();
        }
        ctx.lineWidth = Math.max(5.2, railHalf * 0.58);
        ctx.strokeStyle = "#120E06";
        ctx.beginPath();
        ctx.moveTo(p0.x + nx, p0.y + ny);
        ctx.lineTo(p1.x + nx, p1.y + ny);
        ctx.moveTo(p0.x - nx, p0.y - ny);
        ctx.lineTo(p1.x - nx, p1.y - ny);
        ctx.stroke();
        ctx.lineWidth = Math.max(2.6, railHalf * 0.33);
        ctx.strokeStyle = grad;
        ctx.beginPath();
        ctx.moveTo(p0.x + nx, p0.y + ny);
        ctx.lineTo(p1.x + nx, p1.y + ny);
        ctx.moveTo(p0.x - nx, p0.y - ny);
        ctx.lineTo(p1.x - nx, p1.y - ny);
        ctx.stroke();
        ctx.restore();
      }
    }
    drawMagicCarpet(ctx, lift, layout, time) {
      const ease = 1 - Math.pow(1 - lift.t, 3);
      const x = lift.startPos.x + (lift.endPos.x - lift.startPos.x) * ease;
      const y = lift.startPos.y + (lift.endPos.y - lift.startPos.y) * ease + 8;
      const w = Math.min(layout.cellW, layout.cellH) * 0.62;
      const h = w * 0.36;
      ctx.save();
      ctx.translate(x, y + Math.sin(time * 16) * 2.5);
      ctx.shadowColor = "rgba(245, 208, 97, 0.9)";
      ctx.shadowBlur = 16;
      const grad = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
      grad.addColorStop(0, "#9E7316");
      grad.addColorStop(0.5, "#FFF2AE");
      grad.addColorStop(1, "#9E7316");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(0, 0, w * 0.55, h * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#FFF9D6";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }
    drawSnakeBody(ctx, snake, layout, time, eatState, victim) {
      const baseRadius = Math.max(5.5, Math.min(layout.cellW, layout.cellH) * 0.145);
      const coarseSamples = 32;
      let totalLen = 0;
      let prevPt = sampleSnakeSpine(snake, layout, 0);
      for (let i = 1; i <= coarseSamples; i++) {
        const pt = sampleSnakeSpine(snake, layout, i / coarseSamples);
        totalLen += Math.hypot(pt.x - prevPt.x, pt.y - prevPt.y);
        prevPt = pt;
      }
      const stepSpacing = Math.max(3.4, baseRadius * 0.36);
      const steps = Math.max(24, Math.round(totalLen / stepSpacing));
      const pts = [];
      const cumLen = [0];
      for (let i = 0; i <= steps; i++) {
        const pt = sampleSnakeSpine(snake, layout, i / steps);
        pts.push(pt);
        if (i > 0) {
          cumLen.push(cumLen[i - 1] + Math.hypot(pt.x - pts[i - 1].x, pt.y - pts[i - 1].y));
        }
      }
      const bandPeriod = baseRadius * 2.05;
      ctx.save();
      ctx.beginPath();
      pts.forEach((p, idx) => idx === 0 ? ctx.moveTo(p.x + 2, p.y + 4) : ctx.lineTo(p.x + 2, p.y + 4));
      ctx.strokeStyle = "rgba(0, 0, 0, 0.5)";
      ctx.lineWidth = baseRadius * 2.1;
      ctx.lineCap = "round";
      ctx.stroke();
      for (let i = steps; i >= 0; i--) {
        const t = i / steps;
        const p = pts[i];
        let r = baseRadius * (0.95 - t * 0.62);
        if (t > 0.88) {
          r *= Math.max(0.22, (1 - t) / 0.12);
        }
        let bulgeIntensity = 0;
        if (eatState && eatState.bulgeT >= 0 && eatState.bulgeT <= 1.05) {
          const dist = Math.abs(t - eatState.bulgeT);
          if (dist < 0.13) {
            bulgeIntensity = Math.cos(dist / 0.13 * (Math.PI / 2));
            bulgeIntensity = bulgeIntensity * bulgeIntensity;
            r += baseRadius * 0.92 * bulgeIntensity;
          }
        }
        const slither = Math.sin(time * 4 - t * 10) * 0.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y + slither, r + 1.5, 0, Math.PI * 2);
        ctx.fillStyle = "#0D2212";
        ctx.fill();
        const isGoldBand = cumLen[i] % bandPeriod < bandPeriod * 0.32;
        ctx.beginPath();
        ctx.arc(p.x, p.y + slither, r, 0, Math.PI * 2);
        ctx.fillStyle = isGoldBand ? snake.bodySecondary : snake.bodyPrimary;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(p.x - r * 0.22, p.y + slither - r * 0.22, r * 0.44, 0, Math.PI * 2);
        ctx.fillStyle = snake.bellyColor;
        ctx.globalAlpha = 0.55;
        ctx.fill();
        ctx.globalAlpha = 1;
        if (bulgeIntensity > 0.25 && victim) {
          ctx.beginPath();
          ctx.arc(p.x, p.y + slither, r * 0.72, 0, Math.PI * 2);
          ctx.fillStyle = victim.color;
          ctx.globalAlpha = bulgeIntensity * 0.55;
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }
      const tailPt = pts[steps];
      ctx.beginPath();
      ctx.arc(tailPt.x, tailPt.y, Math.max(4, baseRadius * 0.55), 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(245, 208, 97, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }
    drawSnakeHead(ctx, snake, layout, time, eatState) {
      const headPt = squareToCenter(snake.head, layout);
      const img = this.snakeImages.get(snake.id);
      const unit = Math.min(layout.cellW, layout.cellH);
      const isActive = Boolean(eatState);
      const idleBob = Math.sin(time * 2.6 + snake.head) * 2.2;
      const scale = isActive ? eatState.headScale : 1;
      const ox = isActive ? eatState.headOffsetX : 0;
      const oy = isActive ? eatState.headOffsetY : 0;
      ctx.save();
      ctx.translate(headPt.x + ox, headPt.y + oy + idleBob);
      ctx.scale(scale, scale);
      if (isActive) {
        ctx.beginPath();
        ctx.arc(0, -unit * 0.08, unit * 0.58, 0, Math.PI * 2);
        const glow = ctx.createRadialGradient(0, -unit * 0.08, unit * 0.1, 0, -unit * 0.08, unit * 0.62);
        glow.addColorStop(0, "rgba(245, 208, 97, 0.65)");
        glow.addColorStop(1, "rgba(245, 208, 97, 0)");
        ctx.fillStyle = glow;
        ctx.fill();
      }
      if (img && img.complete && img.naturalWidth > 0) {
        const maxW = unit * 0.88;
        const maxH = snake.id === "Aid" ? unit * 1.06 : unit * 0.96;
        const fitScale = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight);
        const drawW = img.naturalWidth * fitScale;
        const drawH = img.naturalHeight * fitScale;
        const anchorY = snake.id === "Aid" ? -drawH * 0.56 : -drawH * 0.74;
        ctx.shadowColor = isActive ? "rgba(245, 208, 97, 0.85)" : "rgba(0, 0, 0, 0.75)";
        ctx.shadowBlur = isActive ? 18 : 10;
        ctx.shadowOffsetY = 3;
        ctx.drawImage(img, -drawW / 2, anchorY, drawW, drawH);
        ctx.shadowBlur = 0;
      }
      const pillFont = Math.max(7.5, Math.min(unit * 0.142, 11));
      ctx.font = `700 ${pillFont}px "Montserrat", "Century Gothic", "Avenir Next", system-ui, sans-serif`;
      const label = `${snake.name} \u2193${snake.tail}`;
      const textW = ctx.measureText(label).width;
      const pillW = textW + 10;
      const pillH = pillFont + 5;
      const pillY = unit * 0.28;
      this.roundRect(ctx, -pillW / 2, pillY, pillW, pillH, pillH / 2);
      ctx.fillStyle = isActive ? "#3A1414" : "rgba(10, 10, 14, 0.94)";
      ctx.fill();
      ctx.strokeStyle = isActive ? "#FFE68A" : "rgba(229, 193, 88, 0.85)";
      ctx.lineWidth = isActive ? 1.8 : 1.1;
      ctx.stroke();
      ctx.fillStyle = "#FFEBA6";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, 0, pillY + pillH / 2 + 0.5);
      ctx.restore();
    }
    drawPlayers(ctx, state) {
      const { players, currentPlayerIdx, layout, time } = state;
      const tokenR = Math.max(9, Math.min(layout.cellW, layout.cellH) * 0.25);
      const countsBySq = /* @__PURE__ */ new Map();
      players.forEach((p, idx) => {
        const list = countsBySq.get(p.position) ?? [];
        list.push(idx);
        countsBySq.set(p.position, list);
      });
      players.forEach((p, idx) => {
        if (p.alpha <= 0.02 || p.scale <= 0.02) return;
        const isCurrent = idx === currentPlayerIdx;
        const peers = countsBySq.get(p.position) ?? [idx];
        let offsetX = 0;
        let offsetY = 0;
        if (peers.length > 1 && p.hopHeight === 0 && p.scale > 0.9) {
          const slot = peers.indexOf(idx);
          const angle = slot / peers.length * Math.PI * 2 - Math.PI / 4;
          const spread = tokenR * 0.78;
          offsetX = Math.cos(angle) * spread;
          offsetY = Math.sin(angle) * spread * 0.72;
        }
        const x = p.visualX + offsetX;
        const y = p.visualY + offsetY;
        const r = tokenR * p.scale;
        ctx.save();
        ctx.globalAlpha = p.alpha;
        const shadowScale = Math.max(0.45, 1 - p.hopHeight / 45);
        ctx.beginPath();
        ctx.ellipse(x, y + r * 0.56, r * 0.88 * shadowScale, r * 0.38 * shadowScale, 0, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(0, 0, 0, 0.65)";
        ctx.fill();
        const drawY = y - p.hopHeight;
        if (isCurrent) {
          const pulse = 1.3 + 0.14 * Math.sin(time * 5.5);
          ctx.beginPath();
          ctx.arc(x, drawY, r * pulse, 0, Math.PI * 2);
          ctx.strokeStyle = p.glow;
          ctx.lineWidth = 2.2;
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(x, drawY, r + 1.8, 0, Math.PI * 2);
        ctx.fillStyle = "#0B0A0D";
        ctx.fill();
        ctx.shadowColor = p.glow;
        ctx.shadowBlur = isCurrent ? 14 : 6;
        ctx.beginPath();
        ctx.arc(x, drawY, r, 0, Math.PI * 2);
        ctx.fillStyle = "#FFF0A8";
        ctx.fill();
        const coreGrad = ctx.createRadialGradient(
          x - r * 0.28,
          drawY - r * 0.3,
          r * 0.1,
          x,
          drawY,
          r * 0.86
        );
        coreGrad.addColorStop(0, "#FFFFFF");
        coreGrad.addColorStop(0.28, p.color);
        coreGrad.addColorStop(1, "#121218");
        ctx.beginPath();
        ctx.arc(x, drawY, r * 0.82, 0, Math.PI * 2);
        ctx.fillStyle = coreGrad;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.font = `700 ${Math.max(8, r * 0.74)}px "Montserrat", "Century Gothic", "Avenir Next", system-ui, sans-serif`;
        ctx.fillStyle = "#0D0D12";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(p.shortLabel, x, drawY + 0.5);
        ctx.restore();
      });
    }
    drawParticles(ctx, particles, screenSpaceOnly) {
      for (const pt of particles) {
        const isConfetti = pt.shape === "confetti";
        if (isConfetti !== screenSpaceOnly) continue;
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.alpha);
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rotation);
        ctx.fillStyle = pt.color;
        if (pt.shape === "confetti") {
          ctx.fillRect(-pt.size * 0.6, -pt.size * 0.35, pt.size * 1.2, pt.size * 0.7);
        } else if (pt.shape === "sparkle" || pt.shape === "star") {
          const s = pt.size;
          ctx.beginPath();
          for (let i = 0; i < 4; i++) {
            const a = i * Math.PI / 2;
            ctx.lineTo(Math.cos(a) * s, Math.sin(a) * s);
            ctx.lineTo(Math.cos(a + Math.PI / 4) * (s * 0.35), Math.sin(a + Math.PI / 4) * (s * 0.35));
          }
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, pt.size * 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
    roundRect(ctx, x, y, w, h, r) {
      const rr = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    }
  };

  // ../opt/pillowfort/web-kit/platform.ts
  var HOST_STORAGE_TIMEOUT_MS = 2e3;
  var timedOutStorages = /* @__PURE__ */ new WeakSet();
  function getPillowfort() {
    return globalThis.pillowfort;
  }
  function callHostStorage(storage, fn) {
    if (timedOutStorages.has(storage)) {
      return Promise.reject(new Error("Host storage timed out"));
    }
    return new Promise((resolve, reject) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        timedOutStorages.add(storage);
        console.warn(
          "[web-kit] host storage timed out; falling back to localStorage for this session."
        );
        reject(new Error("Host storage timed out"));
      }, HOST_STORAGE_TIMEOUT_MS);
      Promise.resolve().then(fn).then(
        (value) => {
          clearTimeout(timer);
          if (!settled) {
            settled = true;
            resolve(value);
          }
        },
        (err) => {
          clearTimeout(timer);
          if (!settled) {
            settled = true;
            reject(err);
          }
        }
      );
    });
  }
  function readLocalStorage(key, defaultValue) {
    try {
      const raw = globalThis.localStorage?.getItem(key);
      if (raw === null || raw === void 0) return defaultValue;
      return JSON.parse(raw);
    } catch {
      return defaultValue;
    }
  }
  function writeLocalStorage(key, value) {
    try {
      if (value === void 0) {
        globalThis.localStorage?.removeItem(key);
        return;
      }
      const serialized = JSON.stringify(value);
      if (serialized !== void 0) {
        globalThis.localStorage?.setItem(key, serialized);
      }
    } catch {
    }
  }
  async function loadState(key, defaultValue) {
    const storage = getPillowfort()?.storage;
    if (storage?.get) {
      try {
        const value = await callHostStorage(
          storage,
          () => storage.get(key, defaultValue)
        );
        return value === null || value === void 0 ? defaultValue : value;
      } catch {
      }
    }
    return readLocalStorage(key, defaultValue);
  }
  async function saveState(key, value) {
    const storage = getPillowfort()?.storage;
    if (storage?.set) {
      try {
        return await callHostStorage(storage, () => storage.set(key, value));
      } catch {
      }
    }
    writeLocalStorage(key, value);
    return value;
  }

  // ../opt/pillowfort/web-kit/audio.ts
  function clamp01(v) {
    return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0;
  }
  async function readSavedMute(key) {
    const val = await loadState(key, null);
    return typeof val === "boolean" ? val : null;
  }
  function writeSavedMute(key, muted) {
    void saveState(key, muted);
  }
  function createAudio(options = {}) {
    let bgmVolume = clamp01(options.bgmVolume ?? 0.5);
    let sfxVolume = clamp01(options.sfxVolume ?? 0.8);
    let muted = Boolean(options.muted ?? false);
    const muteStorageKey = options.muteStorageKey;
    const defaultSfxMinGapMs = Math.max(0, options.defaultSfxMinGapMs ?? 40);
    const now = options.now ?? (() => performance.now());
    let ctx = null;
    let masterGain = null;
    let bgmGain = null;
    let sfxGain = null;
    let disposed = false;
    let muteExplicitlySet = false;
    const rawBytes = /* @__PURE__ */ new Map();
    const decoded = /* @__PURE__ */ new Map();
    const pendingLoads = /* @__PURE__ */ new Map();
    const registeredKeys = /* @__PURE__ */ new Set();
    const pendingDecodes = /* @__PURE__ */ new Map();
    const lastSfxAt = /* @__PURE__ */ new Map();
    let currentBgm = null;
    let pendingBgm = null;
    let loadingBgmKey = null;
    let bgmGeneration = 0;
    if (muteStorageKey) {
      void readSavedMute(muteStorageKey).then((saved) => {
        if (!disposed && !muteExplicitlySet && saved !== null) {
          muted = saved;
          syncGains();
        }
      });
    }
    function syncGains() {
      if (masterGain) masterGain.gain.value = muted ? 0 : 1;
      if (bgmGain) bgmGain.gain.value = bgmVolume;
      if (sfxGain) sfxGain.gain.value = sfxVolume;
    }
    function ensureContext() {
      if (disposed) return null;
      if (ctx) return ctx;
      const ctor = options.createContext ?? (() => {
        const AudioCtx = globalThis.AudioContext ?? globalThis.webkitAudioContext;
        if (!AudioCtx) throw new Error("AudioContext unavailable");
        return new AudioCtx();
      });
      try {
        ctx = ctor();
        masterGain = ctx.createGain();
        bgmGain = ctx.createGain();
        sfxGain = ctx.createGain();
        bgmGain.connect(masterGain);
        sfxGain.connect(masterGain);
        masterGain.connect(ctx.destination);
        syncGains();
        return ctx;
      } catch {
        ctx = null;
        return null;
      }
    }
    async function fetchBytes(url) {
      try {
        const res = await fetch(String(url));
        if (!res.ok) return null;
        return await res.arrayBuffer();
      } catch {
        return null;
      }
    }
    async function resolveBuffer(keyOrUrl) {
      if (disposed) return null;
      const cached = decoded.get(keyOrUrl);
      if (cached) return cached;
      const inflight = pendingDecodes.get(keyOrUrl);
      if (inflight) return inflight;
      const task = (async () => {
        try {
          const pendingLoad = pendingLoads.get(keyOrUrl);
          if (pendingLoad) {
            await pendingLoad;
            if (disposed) return null;
            const afterLoad = decoded.get(keyOrUrl);
            if (afterLoad) return afterLoad;
          }
          const audioCtx = ensureContext();
          if (!audioCtx) return null;
          let bytes = rawBytes.get(keyOrUrl);
          if (!bytes) {
            if (registeredKeys.has(keyOrUrl)) return null;
            const fetched = await fetchBytes(keyOrUrl);
            if (!fetched || disposed) return null;
            bytes = fetched;
          }
          const buf = await audioCtx.decodeAudioData(bytes.slice(0));
          if (disposed) return null;
          rawBytes.delete(keyOrUrl);
          decoded.set(keyOrUrl, buf);
          return buf;
        } catch {
          rawBytes.delete(keyOrUrl);
          return null;
        } finally {
          pendingDecodes.delete(keyOrUrl);
        }
      })();
      pendingDecodes.set(keyOrUrl, task);
      return task;
    }
    function stopBgm(fadeMs = 0) {
      bgmGeneration++;
      pendingBgm = null;
      loadingBgmKey = null;
      if (!currentBgm) return;
      const active = currentBgm;
      currentBgm = null;
      try {
        if (fadeMs > 0 && ctx && active.gain.gain.linearRampToValueAtTime) {
          const t = ctx.currentTime;
          active.gain.gain.cancelScheduledValues?.(t);
          active.gain.gain.setValueAtTime?.(active.gain.gain.value, t);
          active.gain.gain.linearRampToValueAtTime(0, t + fadeMs / 1e3);
          active.source.stop(t + fadeMs / 1e3);
        } else {
          active.source.stop();
        }
      } catch {
      }
    }
    function startBgmNow(key, opts, gen) {
      loadingBgmKey = key;
      void resolveBuffer(key).then((buffer) => {
        if (gen === bgmGeneration && loadingBgmKey === key) {
          loadingBgmKey = null;
        }
        if (disposed || gen !== bgmGeneration || !buffer || !ctx || !bgmGain) {
          return;
        }
        if (ctx.state === "suspended") {
          pendingBgm = { key, opts };
          return;
        }
        const source = ctx.createBufferSource();
        const gain = ctx.createGain();
        const targetVol = clamp01(opts.volume ?? 1);
        source.buffer = buffer;
        source.loop = opts.loop ?? true;
        source.connect(gain);
        gain.connect(bgmGain);
        const fadeMs = Math.max(0, opts.fadeMs ?? 0);
        if (fadeMs > 0 && gain.gain.linearRampToValueAtTime) {
          const t = ctx.currentTime;
          gain.gain.setValueAtTime?.(0, t);
          gain.gain.linearRampToValueAtTime(targetVol, t + fadeMs / 1e3);
        } else {
          gain.gain.value = targetVol;
        }
        source.onended = () => {
          if (currentBgm?.source === source) {
            currentBgm = null;
          }
        };
        source.start();
        currentBgm = { key, source, gain };
      });
    }
    function playBgm(keyOrUrl, opts = {}) {
      if (disposed) return;
      if (currentBgm?.key === keyOrUrl || loadingBgmKey === keyOrUrl) return;
      stopBgm(opts.fadeMs ?? 0);
      const gen = ++bgmGeneration;
      const audioCtx = ensureContext();
      if (!audioCtx || audioCtx.state === "suspended") {
        pendingBgm = { key: keyOrUrl, opts };
        return;
      }
      startBgmNow(keyOrUrl, opts, gen);
    }
    async function unlock() {
      if (disposed) return;
      const audioCtx = ensureContext();
      if (!audioCtx) return;
      if (audioCtx.state === "suspended") {
        try {
          await audioCtx.resume();
        } catch {
          return;
        }
      }
      if (audioCtx.state === "running") {
        abort.abort();
        if (pendingBgm && !disposed) {
          const { key, opts } = pendingBgm;
          pendingBgm = null;
          startBgmNow(key, opts, bgmGeneration);
        }
      }
    }
    const abort = new AbortController();
    const win = globalThis.window;
    if (win?.addEventListener) {
      const onGesture = () => {
        void unlock();
      };
      win.addEventListener("pointerdown", onGesture, { signal: abort.signal });
      win.addEventListener("keydown", onGesture, { signal: abort.signal });
    }
    return {
      get context() {
        return ctx;
      },
      get bgmGain() {
        return bgmGain;
      },
      get sfxGain() {
        return sfxGain;
      },
      unlock,
      async load(tracks) {
        if (disposed) return { loaded: [], failed: Object.keys(tracks) };
        const loaded = [];
        const failed = [];
        await Promise.all(
          Object.entries(tracks).map(([key, url]) => {
            registeredKeys.add(key);
            const task = (async () => {
              const bytes = await fetchBytes(url);
              if (!bytes || disposed) {
                failed.push(key);
                return;
              }
              if (ctx) {
                try {
                  const buf = await ctx.decodeAudioData(bytes.slice(0));
                  if (disposed) {
                    failed.push(key);
                    return;
                  }
                  decoded.set(key, buf);
                  loaded.push(key);
                  return;
                } catch {
                  failed.push(key);
                  return;
                }
              }
              rawBytes.set(key, bytes);
              loaded.push(key);
            })();
            const tracked = task.finally(() => {
              if (pendingLoads.get(key) === tracked) {
                pendingLoads.delete(key);
              }
            });
            pendingLoads.set(key, tracked);
            return tracked;
          })
        );
        return { loaded, failed };
      },
      playBgm,
      stopBgm,
      playSfx(keyOrUrl, opts = {}) {
        if (disposed || muted) return;
        const audioCtx = ensureContext();
        if (!audioCtx || audioCtx.state === "suspended" || !sfxGain) return;
        const minGap = opts.minGapMs ?? defaultSfxMinGapMs;
        const t = now();
        const prev = lastSfxAt.get(keyOrUrl);
        if (minGap > 0 && prev !== void 0 && t - prev < minGap) return;
        lastSfxAt.set(keyOrUrl, t);
        void resolveBuffer(keyOrUrl).then((buffer) => {
          if (disposed || muted || !buffer || !ctx || !sfxGain) return;
          const source = ctx.createBufferSource();
          const gain = ctx.createGain();
          source.buffer = buffer;
          const baseRate = opts.rate ?? 1;
          const jitter = opts.jitter ?? 0;
          if (source.playbackRate) {
            source.playbackRate.value = jitter > 0 ? Math.max(0.25, baseRate + (Math.random() * 2 - 1) * jitter) : baseRate;
          }
          gain.gain.value = clamp01(opts.volume ?? 1);
          source.connect(gain);
          gain.connect(sfxGain);
          source.start();
        });
      },
      setMuted(next) {
        muteExplicitlySet = true;
        muted = Boolean(next);
        syncGains();
        if (muteStorageKey) writeSavedMute(muteStorageKey, muted);
      },
      toggleMute() {
        muteExplicitlySet = true;
        muted = !muted;
        syncGains();
        if (muteStorageKey) writeSavedMute(muteStorageKey, muted);
        return muted;
      },
      isMuted: () => muted,
      setBgmVolume(volume) {
        bgmVolume = clamp01(volume);
        syncGains();
      },
      setSfxVolume(volume) {
        sfxVolume = clamp01(volume);
        syncGains();
      },
      dispose() {
        disposed = true;
        stopBgm();
        abort.abort();
        const toClose = ctx;
        ctx = null;
        masterGain = null;
        bgmGain = null;
        sfxGain = null;
        void toClose?.close?.().catch(() => {
        });
      }
    };
  }

  // src/sound.ts
  var SoundController = class {
    audio;
    loaded = false;
    bgmStarted = false;
    lastHopVariant = -1;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.36,
        sfxVolume: 0.78,
        muteStorageKey: "mac_adholokam_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load({
        bgm: "assets/audio/bgm_forest.mp3",
        ui_click: "assets/audio/ui_click.wav",
        dice_roll: "assets/audio/dice_roll.wav",
        hop: "assets/audio/hop.wav",
        hop_2: "assets/audio/hop_2.wav",
        hop_3: "assets/audio/hop_3.wav",
        ladder_chime: "assets/audio/ladder_chime.wav",
        lucky_six: "assets/audio/lucky_six.wav",
        snake_chomp: "assets/audio/snake_chomp.wav",
        snake_bulge: "assets/audio/snake_bulge.wav",
        snake_boing: "assets/audio/snake_boing.wav",
        victory: "assets/audio/victory.wav"
      });
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.36, fadeMs: 800 });
      }
    }
    play(key, rate = 1) {
      if (key === "hop") {
        const variants = ["hop", "hop_2", "hop_3"];
        let idx = Math.floor(Math.random() * variants.length);
        if (idx === this.lastHopVariant) {
          idx = (idx + 1) % variants.length;
        }
        this.lastHopVariant = idx;
        this.audio.playSfx(variants[idx], { rate, jitter: 0.05 });
        return;
      }
      const jitter = key === "dice_roll" ? 0.05 : 0.02;
      this.audio.playSfx(key, { rate, jitter });
    }
    toggleMute() {
      const muted = this.audio.toggleMute();
      if (!muted && this.bgmStarted) {
        this.audio.unlock();
      }
      return muted;
    }
    isMuted() {
      return this.audio.isMuted();
    }
  };

  // src/main.ts
  var DICE_ROTATIONS = {
    1: { x: 0, y: 0 },
    2: { x: 0, y: -90 },
    3: { x: -90, y: 0 },
    4: { x: 90, y: 0 },
    5: { x: 0, y: 90 },
    6: { x: 0, y: 180 }
  };
  async function boot() {
    const canvas = document.getElementById("board-canvas");
    const boardWrap = document.getElementById("board-wrap");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const playerListEl = document.getElementById("player-list");
    const turnStatusEl = document.getElementById("turn-status");
    const rollBtn = document.getElementById("roll-btn");
    const rollBtnLabel = document.getElementById("roll-btn-label");
    const diceCube = document.getElementById("dice-cube");
    const toastEl = document.getElementById("toast-banner");
    const snakePopup = document.getElementById("snake-popup");
    const snakePopupImg = document.getElementById("snake-popup-img");
    const snakePopupTag = document.getElementById("snake-popup-tag");
    const snakePopupCaption = document.getElementById("snake-popup-caption");
    const snakePopupDrop = document.getElementById("snake-popup-drop");
    const titleOverlay = document.getElementById("title-overlay");
    const victoryOverlay = document.getElementById("victory-overlay");
    const victoryTitle = document.getElementById("victory-title");
    const victorySub = document.getElementById("victory-sub");
    const statRolls = document.getElementById("stat-rolls");
    const statLadders = document.getElementById("stat-ladders");
    const statSnakes = document.getElementById("stat-snakes");
    const btnStart = document.getElementById("btn-start");
    const btnPlayAgain = document.getElementById("btn-play-again");
    const btnChangePlayers = document.getElementById("btn-change-players");
    const btnMute = document.getElementById("btn-mute");
    const iconSoundOn = document.getElementById("icon-sound-on");
    const iconSoundOff = document.getElementById("icon-sound-off");
    const btnFullscreen = document.getElementById("btn-fullscreen");
    const btnRestart = document.getElementById("btn-restart");
    const modeGrid = document.getElementById("mode-grid");
    const nameInputsContainer = document.getElementById("player-name-inputs");
    const renderer = new BoardRenderer();
    const sound = new SoundController();
    await Promise.all([
      document.fonts?.ready.catch(() => void 0),
      renderer.loadImages(),
      sound.preload().catch(() => void 0)
    ]);
    let selectedMode = "ai";
    let selectedCount = 2;
    const enteredNames = ["", "", "", ""];
    let diceSpinX = -16;
    let diceSpinY = 20;
    let diceRolling = false;
    const syncMuteIcon = () => {
      const muted = sound.isMuted();
      iconSoundOn.style.display = muted ? "none" : "block";
      iconSoundOff.style.display = muted ? "block" : "none";
    };
    syncMuteIcon();
    const getCustomNames = () => enteredNames.map((n, idx) => n.trim() || PLAYER_THEMES[idx].name);
    const renderPlayerList = (players, activeIdx) => {
      playerListEl.innerHTML = "";
      players.forEach((p, idx) => {
        const chip = document.createElement("div");
        chip.className = `player-chip${idx === activeIdx ? " active" : ""}`;
        chip.title = `${p.name} (${p.shortLabel}) \u2014 Square ${p.position}`;
        const dot = document.createElement("span");
        dot.className = "player-dot";
        dot.style.background = p.color;
        dot.style.boxShadow = `0 0 10px ${p.glow}`;
        const meta = document.createElement("div");
        meta.className = "player-meta";
        const nameEl = document.createElement("span");
        nameEl.className = "player-name";
        nameEl.textContent = p.name;
        const subEl = document.createElement("span");
        subEl.className = "player-sub";
        subEl.textContent = idx === activeIdx ? "Active Turn" : p.isAI ? "Computer" : "Waiting";
        meta.appendChild(nameEl);
        meta.appendChild(subEl);
        const sqEl = document.createElement("span");
        sqEl.className = "player-sq";
        sqEl.textContent = String(p.position);
        chip.appendChild(dot);
        chip.appendChild(meta);
        chip.appendChild(sqEl);
        playerListEl.appendChild(chip);
      });
    };
    const applyDiceFace = (value, rolling) => {
      diceRolling = rolling;
      if (rolling) {
        diceCube.classList.add("rolling");
        return;
      }
      diceCube.classList.remove("rolling");
      const target = DICE_ROTATIONS[value] ?? DICE_ROTATIONS[1];
      diceSpinX = Math.round(diceSpinX / 360) * 360 + 360 + target.x;
      diceSpinY = Math.round(diceSpinY / 360) * 360 + 360 + target.y;
      diceCube.style.transform = `rotateX(${diceSpinX}deg) rotateY(${diceSpinY}deg)`;
    };
    const getCanvasSize = () => {
      const rect = boardWrap.getBoundingClientRect();
      return {
        w: Math.max(240, Math.floor(rect.width)),
        h: Math.max(180, Math.floor(rect.height))
      };
    };
    const initial = getCanvasSize();
    const game = new SnakesAndLaddersGame(
      renderer,
      sound,
      {
        onPlayersChanged: renderPlayerList,
        onTurnStatus: (text, enabled, btnLabel) => {
          turnStatusEl.textContent = text;
          rollBtn.disabled = !enabled;
          rollBtnLabel.textContent = btnLabel;
        },
        onDiceVisual: applyDiceFace,
        onToast: (text) => {
          if (text) {
            toastEl.textContent = text;
            toastEl.classList.add("visible");
          } else {
            toastEl.classList.remove("visible");
          }
        },
        onSnakePopup: (snake, caption, victim) => {
          if (!snake) {
            snakePopup.classList.remove("visible");
            return;
          }
          snakePopupImg.src = snake.imagePath;
          snakePopupImg.alt = snake.name;
          snakePopupTag.textContent = `${snake.name.toUpperCase()} AMBUSH!`;
          snakePopupCaption.textContent = caption ?? `${snake.name} got you!`;
          const victimLabel = victim?.name ? `${victim.name} caught` : "Swallowed";
          snakePopupDrop.textContent = `${victimLabel} at ${snake.head} \u2192 drops to ${snake.tail}`;
          snakePopup.classList.add("visible");
        },
        onScreenChanged: (screen, winner) => {
          titleOverlay.classList.toggle("hidden", screen !== "title");
          victoryOverlay.classList.toggle("hidden", screen !== "gameover");
          if (screen === "gameover" && winner) {
            victoryTitle.textContent = `${winner.name.toUpperCase()} WINS!`;
            victorySub.textContent = winner.isAI ? "AI conquered Square 50! Fancy a rematch?" : `${winner.name} is the Champion of MAC Adholokam!`;
            statRolls.textContent = String(winner.rolls);
            statLadders.textContent = String(winner.laddersClimbed);
            statSnakes.textContent = String(winner.snakeBites);
          }
        }
      },
      initial.w,
      initial.h
    );
    const renderNameInputs = () => {
      const humanCount = selectedMode === "ai" ? 1 : selectedCount;
      nameInputsContainer.innerHTML = "";
      nameInputsContainer.classList.toggle("single-col", humanCount === 1);
      for (let i = 0; i < humanCount; i++) {
        const theme = PLAYER_THEMES[i];
        const field = document.createElement("label");
        field.className = "name-field";
        const dot = document.createElement("span");
        dot.className = "name-dot";
        dot.style.background = theme.color;
        dot.style.boxShadow = `0 0 8px ${theme.glow}`;
        const input = document.createElement("input");
        input.type = "text";
        input.className = "name-input";
        input.maxLength = 14;
        input.autocomplete = "off";
        input.spellcheck = false;
        input.placeholder = theme.name;
        input.value = enteredNames[i];
        input.setAttribute("aria-label", `${theme.name} name`);
        input.addEventListener("input", () => {
          enteredNames[i] = input.value;
          game.setupPlayers(selectedMode, selectedCount, getCustomNames());
        });
        field.appendChild(dot);
        field.appendChild(input);
        if (selectedMode === "ai" && i === 0) {
          const aiTag = document.createElement("span");
          aiTag.className = "ai-opponent-tag";
          aiTag.textContent = "vs AI";
          field.appendChild(aiTag);
        }
        nameInputsContainer.appendChild(field);
      }
    };
    renderNameInputs();
    const handleResize = () => {
      const { w, h } = getCanvasSize();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      game.resize(w, h);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(() => handleResize());
      ro.observe(boardWrap);
    }
    modeGrid.addEventListener("click", (e) => {
      const target = e.target.closest(".mode-pill");
      if (!target) return;
      sound.unlockAndStartBgm();
      sound.play("ui_click");
      modeGrid.querySelectorAll(".mode-pill").forEach((el) => el.classList.remove("selected"));
      target.classList.add("selected");
      selectedMode = target.dataset.mode ?? "ai";
      selectedCount = Number(target.dataset.count) || 2;
      renderNameInputs();
      game.setupPlayers(selectedMode, selectedCount, getCustomNames());
    });
    btnStart.addEventListener("click", () => {
      game.startMatch(selectedMode, selectedCount, getCustomNames());
    });
    btnPlayAgain.addEventListener("click", () => {
      game.restartMatch();
    });
    btnChangePlayers.addEventListener("click", () => {
      renderNameInputs();
      game.openSetup();
    });
    rollBtn.addEventListener("click", () => {
      game.requestRoll();
    });
    btnMute.addEventListener("click", () => {
      sound.toggleMute();
      syncMuteIcon();
    });
    btnRestart.addEventListener("click", () => {
      if (game.screen === "title") {
        game.startMatch(selectedMode, selectedCount, getCustomNames());
      } else {
        game.restartMatch();
      }
    });
    btnFullscreen.addEventListener("click", () => {
      sound.play("ui_click");
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => void 0);
      } else {
        document.exitFullscreen?.().catch(() => void 0);
      }
    });
    window.addEventListener("keydown", (e) => {
      const activeTag = document.activeElement?.tagName;
      const isTyping = activeTag === "INPUT" || activeTag === "TEXTAREA";
      if (isTyping) {
        if (e.code === "Enter" && game.screen === "title") {
          e.preventDefault();
          document.activeElement.blur();
          game.startMatch(selectedMode, selectedCount, getCustomNames());
        }
        return;
      }
      if (e.code === "Space" || e.code === "Enter") {
        e.preventDefault();
        if (game.screen === "title") {
          game.startMatch(selectedMode, selectedCount, getCustomNames());
        } else if (game.screen === "gameover") {
          game.restartMatch();
        } else {
          game.requestRoll();
        }
      } else if (e.code === "KeyM") {
        sound.toggleMute();
        syncMuteIcon();
      } else if (e.code === "KeyR" && game.screen !== "title") {
        game.restartMatch();
      } else if (e.code === "KeyF") {
        btnFullscreen.click();
      }
    });
    let prevGamepadA = false;
    const pollGamepad = () => {
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      for (const pad of pads) {
        if (!pad) continue;
        const aPressed = Boolean(pad.buttons[0]?.pressed);
        if (aPressed && !prevGamepadA) {
          if (game.screen === "title") {
            game.startMatch(selectedMode, selectedCount, getCustomNames());
          } else if (game.screen === "gameover") {
            game.restartMatch();
          } else {
            game.requestRoll();
          }
        }
        prevGamepadA = aPressed;
        break;
      }
    };
    window.game = {
      get state() {
        const active = game.players[game.currentPlayerIdx] ?? game.players[0];
        return {
          screen: game.screen,
          score: active ? active.position : 1,
          lives: 1,
          player: {
            x: active ? Math.round(active.visualX) : 0,
            y: active ? Math.round(active.visualY) : 0,
            position: active ? active.position : 1,
            turn: game.currentPlayerIdx
          },
          players: game.players.map((p) => ({
            name: p.name,
            position: p.position,
            isAI: p.isAI
          })),
          phase: game.phase,
          lastRoll: game.lastRoll,
          winner: game.winner?.name ?? null,
          muted: sound.isMuted()
        };
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const stepDt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          game.update(stepDt);
        }
        game.render(ctx);
      },
      pause() {
        game.paused = true;
      },
      resume() {
        game.paused = false;
      },
      forceRoll(value) {
        game.forceRoll(value);
      },
      triggerSnakeDemo(snakeId) {
        game.triggerSnakeDemo(snakeId);
      }
    };
    let lastTs = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1e3));
      lastTs = now;
      pollGamepad();
      if (diceRolling) {
        diceSpinX += dt * 780;
        diceSpinY += dt * 960;
        diceCube.style.transform = `rotateX(${diceSpinX}deg) rotateY(${diceSpinY}deg)`;
      }
      game.update(dt);
      game.render(ctx);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vc3JjL2NvbmZpZy50cyIsICIuLi9zcmMvZ2FtZS50cyIsICIuLi9zcmMvcmVuZGVyZXIudHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9zb3VuZC50cyIsICIuLi9zcmMvbWFpbi50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiaW1wb3J0IHR5cGUgeyBCb2FyZExheW91dCwgTGFkZGVyRGVmLCBQb2ludCwgU25ha2VEZWYgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IEJPQVJEX1JPV1MgPSA1O1xuZXhwb3J0IGNvbnN0IEJPQVJEX0NPTFMgPSAxMDtcbmV4cG9ydCBjb25zdCBUT1RBTF9TUVVBUkVTID0gNTA7XG5cbmV4cG9ydCBjb25zdCBQTEFZRVJfVEhFTUVTID0gW1xuICB7IG5hbWU6ICdQbGF5ZXIgMScsIHNob3J0TGFiZWw6ICdQMScsIGNvbG9yOiAnI0Y1RDA2MScsIGdsb3c6ICdyZ2JhKDI0NSwgMjA4LCA5NywgMC44NSknIH0sXG4gIHsgbmFtZTogJ1BsYXllciAyJywgc2hvcnRMYWJlbDogJ1AyJywgY29sb3I6ICcjMzhFOEZGJywgZ2xvdzogJ3JnYmEoNTYsIDIzMiwgMjU1LCAwLjg1KScgfSxcbiAgeyBuYW1lOiAnUGxheWVyIDMnLCBzaG9ydExhYmVsOiAnUDMnLCBjb2xvcjogJyNGRjREN0QnLCBnbG93OiAncmdiYSgyNTUsIDc3LCAxMjUsIDAuODUpJyB9LFxuICB7IG5hbWU6ICdQbGF5ZXIgNCcsIHNob3J0TGFiZWw6ICdQNCcsIGNvbG9yOiAnI0IzNkJGRicsIGdsb3c6ICdyZ2JhKDE3OSwgMTA3LCAyNTUsIDAuODUpJyB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IExBRERFUlM6IExhZGRlckRlZltdID0gW1xuICB7IGlkOiAnTDEnLCBmcm9tOiAzLCB0bzogMTYgfSxcbiAgeyBpZDogJ0wyJywgZnJvbTogMTEsIHRvOiAyOCB9LFxuICB7IGlkOiAnTDMnLCBmcm9tOiAyMCwgdG86IDM3IH0sXG4gIHsgaWQ6ICdMNCcsIGZyb206IDMyLCB0bzogNDYgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBTTkFLRVM6IFNuYWtlRGVmW10gPSBbXG4gIHtcbiAgICBpZDogJ1NpbScsXG4gICAgbmFtZTogJ1NpbW9uIHNpcicsXG4gICAgaGVhZDogNDcsXG4gICAgdGFpbDogMTksXG4gICAgaW1hZ2VQYXRoOiAnYXNzZXRzL3NuYWtlcy9TaW0ucG5nJyxcbiAgICBib2R5UHJpbWFyeTogJyMyRjlFNDQnLFxuICAgIGJvZHlTZWNvbmRhcnk6ICcjRjVEMDYxJyxcbiAgICBiZWxseUNvbG9yOiAnI0U5QzQ2QScsXG4gICAgY2FwdGlvbnM6IFtcbiAgICAgICdTaW1vbiBzaXIgZ290IHlvdSEgUG9saSBzYW5hbSEnLFxuICAgICAgJ1NpbW9uIHNpciBzYXlzOiBFbnRlIHBvbm5vLCBkb3duIHlvdSBnbyEnLFxuICAgIF0sXG4gICAgY3VydmVTaWduOiAxLFxuICB9LFxuICB7XG4gICAgaWQ6ICdTaWonLFxuICAgIG5hbWU6ICdTaWp1IHNpcicsXG4gICAgaGVhZDogMzgsXG4gICAgdGFpbDogMTQsXG4gICAgaW1hZ2VQYXRoOiAnYXNzZXRzL3NuYWtlcy9TaWoucG5nJyxcbiAgICBib2R5UHJpbWFyeTogJyMyRjlFNDQnLFxuICAgIGJvZHlTZWNvbmRhcnk6ICcjRjVEMDYxJyxcbiAgICBiZWxseUNvbG9yOiAnI0U5QzQ2QScsXG4gICAgY2FwdGlvbnM6IFtcbiAgICAgICdTaWp1IHNpciBzYXlzOiBCYWNrIHlvdSBnbywgbW9uZSEnLFxuICAgICAgJ1NpanUgc2lyIGNhdWdodCB5b3UhIEFkaXBvbGkgc2xpZGUhJyxcbiAgICBdLFxuICAgIGN1cnZlU2lnbjogLTEsXG4gIH0sXG4gIHtcbiAgICBpZDogJ1NoZXInLFxuICAgIG5hbWU6ICdTaGVyaW4gTWlzcycsXG4gICAgaGVhZDogMjksXG4gICAgdGFpbDogOSxcbiAgICBpbWFnZVBhdGg6ICdhc3NldHMvc25ha2VzL1NoZXIucG5nJyxcbiAgICBib2R5UHJpbWFyeTogJyMyRjlFNDQnLFxuICAgIGJvZHlTZWNvbmRhcnk6ICcjRjVEMDYxJyxcbiAgICBiZWxseUNvbG9yOiAnI0U5QzQ2QScsXG4gICAgY2FwdGlvbnM6IFtcbiAgICAgICdTaGVyaW4gTWlzcyBzdHJpa2VzISBTY2VuZSBjb250cmEhJyxcbiAgICAgICdTaGVyaW4gTWlzcyBzYXlzOiBQb3lpIHBveWksIGJhY2sgdG8gOSEnLFxuICAgIF0sXG4gICAgY3VydmVTaWduOiAxLFxuICB9LFxuICB7XG4gICAgaWQ6ICdBaWQnLFxuICAgIG5hbWU6ICdBaWRhIE1pc3MnLFxuICAgIGhlYWQ6IDIyLFxuICAgIHRhaWw6IDQsXG4gICAgaW1hZ2VQYXRoOiAnYXNzZXRzL3NuYWtlcy9BaWQucG5nJyxcbiAgICBib2R5UHJpbWFyeTogJyMyRjlFNDQnLFxuICAgIGJvZHlTZWNvbmRhcnk6ICcjRjVEMDYxJyxcbiAgICBiZWxseUNvbG9yOiAnI0U5QzQ2QScsXG4gICAgY2FwdGlvbnM6IFtcbiAgICAgICdBaWRhIE1pc3MgY2F1Z2h0IHlvdSBzbGlwcGluZyEgQXl5byEnLFxuICAgICAgJ0FpZGEgTWlzcyBzYXlzOiBOaWNlIHRyeSwgbWFjaGFuZSEnLFxuICAgIF0sXG4gICAgY3VydmVTaWduOiAtMSxcbiAgfSxcbl07XG5cbi8qKlxuICogQ29udmVydHMgYSAxLWJhc2VkIHNxdWFyZSBudW1iZXIgKDEuLjUwKSBpbnRvIDAtYmFzZWQgZ3JpZCBjb29yZGluYXRlcy5cbiAqIFJvdyAwIGlzIHRoZSBib3R0b20gcm93IChzcXVhcmVzIDEuLjEwIGxlZnQtdG8tcmlnaHQpLlxuICogT2RkIHJvd3MgZ28gcmlnaHQtdG8tbGVmdCwgZXZlbiByb3dzIGdvIGxlZnQtdG8tcmlnaHQgKGNvbnRpbnVvdXMgemlnLXphZykuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzcXVhcmVUb0dyaWQoc3E6IG51bWJlcik6IHsgcm93OiBudW1iZXI7IGNvbDogbnVtYmVyIH0ge1xuICBjb25zdCBjbGFtcGVkID0gTWF0aC5tYXgoMSwgTWF0aC5taW4oVE9UQUxfU1FVQVJFUywgc3EpKTtcbiAgY29uc3QgemVyb0Jhc2VkID0gY2xhbXBlZCAtIDE7XG4gIGNvbnN0IHJvdyA9IE1hdGguZmxvb3IoemVyb0Jhc2VkIC8gQk9BUkRfQ09MUyk7XG4gIGNvbnN0IG9mZnNldCA9IHplcm9CYXNlZCAlIEJPQVJEX0NPTFM7XG4gIGNvbnN0IGNvbCA9IHJvdyAlIDIgPT09IDAgPyBvZmZzZXQgOiBCT0FSRF9DT0xTIC0gMSAtIG9mZnNldDtcbiAgcmV0dXJuIHsgcm93LCBjb2wgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHNxdWFyZVRvQ2VudGVyKHNxOiBudW1iZXIsIGxheW91dDogQm9hcmRMYXlvdXQpOiBQb2ludCB7XG4gIGNvbnN0IHsgcm93LCBjb2wgfSA9IHNxdWFyZVRvR3JpZChzcSk7XG4gIGNvbnN0IHZpc3VhbFJvdyA9IEJPQVJEX1JPV1MgLSAxIC0gcm93OyAvLyByb3cgNCBpcyBhdCB0b3AgKHkgPSAwKVxuICByZXR1cm4ge1xuICAgIHg6IGxheW91dC5ib2FyZFggKyAoY29sICsgMC41KSAqIGxheW91dC5jZWxsVyxcbiAgICB5OiBsYXlvdXQuYm9hcmRZICsgKHZpc3VhbFJvdyArIDAuNSkgKiBsYXlvdXQuY2VsbEgsXG4gIH07XG59XG5cbi8qKlxuICogRXZhbHVhdGVzIGEgc21vb3RoIGN1YmljIFMtY3VydmUgc3BpbmUgZm9yIGEgc25ha2UgZnJvbSBoZWFkICh0PTApIHRvIHRhaWwgKHQ9MSkuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzYW1wbGVTbmFrZVNwaW5lKHNuYWtlOiBTbmFrZURlZiwgbGF5b3V0OiBCb2FyZExheW91dCwgdDogbnVtYmVyKTogUG9pbnQge1xuICBjb25zdCBwMCA9IHNxdWFyZVRvQ2VudGVyKHNuYWtlLmhlYWQsIGxheW91dCk7XG4gIGNvbnN0IHAzID0gc3F1YXJlVG9DZW50ZXIoc25ha2UudGFpbCwgbGF5b3V0KTtcbiAgY29uc3QgZHggPSBwMy54IC0gcDAueDtcbiAgY29uc3QgZHkgPSBwMy55IC0gcDAueTtcbiAgY29uc3QgbGVuID0gTWF0aC5oeXBvdChkeCwgZHkpIHx8IDE7XG4gIGNvbnN0IG54ID0gLWR5IC8gbGVuO1xuICBjb25zdCBueSA9IGR4IC8gbGVuO1xuICBjb25zdCBhbXAgPSBNYXRoLm1pbihsYXlvdXQuY2VsbFcgKiAxLjE1LCBsZW4gKiAwLjI0KSAqIHNuYWtlLmN1cnZlU2lnbjtcblxuICBjb25zdCBwMSA9IHtcbiAgICB4OiBwMC54ICsgZHggKiAwLjMzICsgbnggKiBhbXAsXG4gICAgeTogcDAueSArIGR5ICogMC4zMyArIG55ICogYW1wLFxuICB9O1xuICBjb25zdCBwMiA9IHtcbiAgICB4OiBwMC54ICsgZHggKiAwLjY4IC0gbnggKiBhbXAgKiAwLjksXG4gICAgeTogcDAueSArIGR5ICogMC42OCAtIG55ICogYW1wICogMC45LFxuICB9O1xuXG4gIGNvbnN0IHUgPSAxIC0gdDtcbiAgY29uc3QgdHQgPSB0ICogdDtcbiAgY29uc3QgdXUgPSB1ICogdTtcbiAgY29uc3QgdXV1ID0gdXUgKiB1O1xuICBjb25zdCB0dHQgPSB0dCAqIHQ7XG5cbiAgcmV0dXJuIHtcbiAgICB4OiB1dXUgKiBwMC54ICsgMyAqIHV1ICogdCAqIHAxLnggKyAzICogdSAqIHR0ICogcDIueCArIHR0dCAqIHAzLngsXG4gICAgeTogdXV1ICogcDAueSArIDMgKiB1dSAqIHQgKiBwMS55ICsgMyAqIHUgKiB0dCAqIHAyLnkgKyB0dHQgKiBwMy55LFxuICB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY29tcHV0ZUJvYXJkTGF5b3V0KGNhbnZhc1c6IG51bWJlciwgY2FudmFzSDogbnVtYmVyKTogQm9hcmRMYXlvdXQge1xuICBjb25zdCBwYWRYID0gTWF0aC5tYXgoMTQsIGNhbnZhc1cgKiAwLjAzMik7XG4gIGNvbnN0IHBhZFRvcCA9IE1hdGgubWF4KDIyLCBjYW52YXNIICogMC4wNjUpOyAvLyBleHRyYSBoZWFkcm9vbSBmb3IgdG9wLXJvdyBzbmFrZSBoZWFkIChTaW0gb24gNDcpXG4gIGNvbnN0IHBhZEJvdHRvbSA9IE1hdGgubWF4KDE0LCBjYW52YXNIICogMC4wMzgpO1xuXG4gIGNvbnN0IGF2YWlsVyA9IE1hdGgubWF4KDEwMCwgY2FudmFzVyAtIHBhZFggKiAyKTtcbiAgY29uc3QgYXZhaWxIID0gTWF0aC5tYXgoMTAwLCBjYW52YXNIIC0gcGFkVG9wIC0gcGFkQm90dG9tKTtcblxuICAvLyBUYXJnZXQgYXNwZWN0IHJhdGlvIG9mIDEwIGNvbHMgeCA1IHJvd3MgPSAyIDogMSAoc2xpZ2h0bHkgdGFsbGVyIGNlbGxzIG9uIHBvcnRyYWl0IGZvciByZWFkYWJpbGl0eSlcbiAgY29uc3QgYXNwZWN0ID0gY2FudmFzVyA8IGNhbnZhc0ggPyAxLjUyIDogMS45MjtcbiAgbGV0IGJvYXJkVyA9IGF2YWlsVztcbiAgbGV0IGJvYXJkSCA9IGJvYXJkVyAvIGFzcGVjdDtcblxuICBpZiAoYm9hcmRIID4gYXZhaWxIKSB7XG4gICAgYm9hcmRIID0gYXZhaWxIO1xuICAgIGJvYXJkVyA9IGJvYXJkSCAqIGFzcGVjdDtcbiAgfVxuXG4gIGNvbnN0IGJvYXJkWCA9IChjYW52YXNXIC0gYm9hcmRXKSAvIDI7XG4gIGNvbnN0IGJvYXJkWSA9IHBhZFRvcCArIChhdmFpbEggLSBib2FyZEgpIC8gMjtcblxuICByZXR1cm4ge1xuICAgIGNhbnZhc1csXG4gICAgY2FudmFzSCxcbiAgICBib2FyZFgsXG4gICAgYm9hcmRZLFxuICAgIGJvYXJkVyxcbiAgICBib2FyZEgsXG4gICAgY2VsbFc6IGJvYXJkVyAvIEJPQVJEX0NPTFMsXG4gICAgY2VsbEg6IGJvYXJkSCAvIEJPQVJEX1JPV1MsXG4gIH07XG59XG4iLCAiaW1wb3J0IHtcbiAgTEFEREVSUyxcbiAgUExBWUVSX1RIRU1FUyxcbiAgU05BS0VTLFxuICBUT1RBTF9TUVVBUkVTLFxuICBjb21wdXRlQm9hcmRMYXlvdXQsXG4gIHNhbXBsZVNuYWtlU3BpbmUsXG4gIHNxdWFyZVRvQ2VudGVyLFxufSBmcm9tICcuL2NvbmZpZyc7XG5pbXBvcnQgeyBCb2FyZFJlbmRlcmVyIH0gZnJvbSAnLi9yZW5kZXJlcic7XG5pbXBvcnQgeyBTb3VuZENvbnRyb2xsZXIgfSBmcm9tICcuL3NvdW5kJztcbmltcG9ydCB0eXBlIHtcbiAgQm9hcmRMYXlvdXQsXG4gIEdhbWVNb2RlLFxuICBHYW1lU2NyZWVuLFxuICBMYWRkZXJMaWZ0U3RhdGUsXG4gIFBhcnRpY2xlLFxuICBQbGF5ZXIsXG4gIFNuYWtlRGVmLFxuICBTbmFrZUVhdFN0YXRlLFxuICBUdXJuUGhhc2UsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFVJSG9va3Mge1xuICBvblBsYXllcnNDaGFuZ2VkKHBsYXllcnM6IFBsYXllcltdLCBhY3RpdmVJZHg6IG51bWJlcik6IHZvaWQ7XG4gIG9uVHVyblN0YXR1cyh0ZXh0OiBzdHJpbmcsIHJvbGxFbmFibGVkOiBib29sZWFuLCBidG5MYWJlbDogc3RyaW5nKTogdm9pZDtcbiAgb25EaWNlVmlzdWFsKHZhbHVlOiBudW1iZXIsIHJvbGxpbmc6IGJvb2xlYW4pOiB2b2lkO1xuICBvblRvYXN0KHRleHQ6IHN0cmluZyB8IG51bGwpOiB2b2lkO1xuICBvblNuYWtlUG9wdXAoc25ha2U6IFNuYWtlRGVmIHwgbnVsbCwgY2FwdGlvbj86IHN0cmluZywgdmljdGltPzogUGxheWVyIHwgbnVsbCk6IHZvaWQ7XG4gIG9uU2NyZWVuQ2hhbmdlZChzY3JlZW46IEdhbWVTY3JlZW4sIHdpbm5lcj86IFBsYXllciB8IG51bGwpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBtYWtlVG9rZW5MYWJlbChuYW1lOiBzdHJpbmcsIGluZGV4OiBudW1iZXIsIGlzQUk6IGJvb2xlYW4pOiBzdHJpbmcge1xuICBpZiAoaXNBSSkgcmV0dXJuICdBSSc7XG4gIGNvbnN0IHRyaW1tZWQgPSBuYW1lLnRyaW0oKTtcbiAgaWYgKCF0cmltbWVkIHx8IC9ecGxheWVyXFxzKlxcZCskL2kudGVzdCh0cmltbWVkKSkge1xuICAgIHJldHVybiBgUCR7aW5kZXggKyAxfWA7XG4gIH1cbiAgY29uc3Qgd29yZHMgPSB0cmltbWVkLnNwbGl0KC9cXHMrLykuZmlsdGVyKEJvb2xlYW4pO1xuICBpZiAod29yZHMubGVuZ3RoID49IDIpIHtcbiAgICByZXR1cm4gKHdvcmRzWzBdWzBdICsgd29yZHNbMV1bMF0pLnRvVXBwZXJDYXNlKCk7XG4gIH1cbiAgcmV0dXJuIHRyaW1tZWQuc2xpY2UoMCwgMikudG9VcHBlckNhc2UoKTtcbn1cblxuZXhwb3J0IGNsYXNzIFNuYWtlc0FuZExhZGRlcnNHYW1lIHtcbiAgcHVibGljIHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIHB1YmxpYyBtb2RlOiBHYW1lTW9kZSA9ICdhaSc7XG4gIHB1YmxpYyBwbGF5ZXJDb3VudCA9IDI7XG4gIHB1YmxpYyBjdXN0b21OYW1lczogc3RyaW5nW10gPSBbXTtcbiAgcHVibGljIHBsYXllcnM6IFBsYXllcltdID0gW107XG4gIHB1YmxpYyBjdXJyZW50UGxheWVySWR4ID0gMDtcbiAgcHVibGljIHBoYXNlOiBUdXJuUGhhc2UgPSAnaWRsZSc7XG4gIHB1YmxpYyBsYXN0Um9sbCA9IDY7XG4gIHB1YmxpYyB3aW5uZXI6IFBsYXllciB8IG51bGwgPSBudWxsO1xuICBwdWJsaWMgcGF1c2VkID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSBsYXlvdXQ6IEJvYXJkTGF5b3V0O1xuICBwcml2YXRlIHRpbWUgPSAwO1xuICBwcml2YXRlIHBhcnRpY2xlczogUGFydGljbGVbXSA9IFtdO1xuXG4gIC8vIENhbWVyYSBzdGF0ZVxuICBwcml2YXRlIGNhbWVyYVpvb20gPSAxO1xuICBwcml2YXRlIHRhcmdldFpvb20gPSAxO1xuICBwcml2YXRlIGNhbWVyYUZvY3VzWCA9IDA7XG4gIHByaXZhdGUgY2FtZXJhRm9jdXNZID0gMDtcbiAgcHJpdmF0ZSB0YXJnZXRGb2N1c1ggPSAwO1xuICBwcml2YXRlIHRhcmdldEZvY3VzWSA9IDA7XG4gIHByaXZhdGUgc2hha2VUaW1lciA9IDA7XG4gIHByaXZhdGUgc2hha2VJbnRlbnNpdHkgPSAwO1xuXG4gIC8vIFR1cm4gYW5pbWF0aW9uIHN0YXRlXG4gIHByaXZhdGUgcm9sbFRpbWVyID0gMDtcbiAgcHJpdmF0ZSBwZW5kaW5nUm9sbFZhbHVlID0gMTtcbiAgcHJpdmF0ZSBxdWV1ZWRSb2xsT3ZlcnJpZGU6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGFpVGhpbmtUaW1lciA9IDA7XG4gIHByaXZhdGUgbHVja3lTaXhFYXJuZWQgPSBmYWxzZTtcblxuICAvLyBIb3AgcXVldWVcbiAgcHJpdmF0ZSBob3BRdWV1ZTogbnVtYmVyW10gPSBbXTtcbiAgcHJpdmF0ZSBob3BGcm9tID0gMTtcbiAgcHJpdmF0ZSBob3BUbyA9IDE7XG4gIHByaXZhdGUgaG9wUHJvZ3Jlc3MgPSAwO1xuICBwcml2YXRlIHJlYWRvbmx5IGhvcER1cmF0aW9uID0gMC4yMjtcblxuICAvLyBMYWRkZXIgbGlmdCAmIFNuYWtlIGVhdCBzdGF0ZXNcbiAgcHJpdmF0ZSBsYWRkZXJMaWZ0OiBMYWRkZXJMaWZ0U3RhdGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzbmFrZUVhdDogU25ha2VFYXRTdGF0ZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGhpZ2hsaWdodFNxdWFyZTogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgdG9hc3RUaW1lciA9IDA7XG5cbiAgY29uc3RydWN0b3IoXG4gICAgcHJpdmF0ZSByZW5kZXJlcjogQm9hcmRSZW5kZXJlcixcbiAgICBwcml2YXRlIHNvdW5kOiBTb3VuZENvbnRyb2xsZXIsXG4gICAgcHJpdmF0ZSB1aTogVUlIb29rcyxcbiAgICBpbml0aWFsVzogbnVtYmVyLFxuICAgIGluaXRpYWxIOiBudW1iZXJcbiAgKSB7XG4gICAgdGhpcy5sYXlvdXQgPSBjb21wdXRlQm9hcmRMYXlvdXQoaW5pdGlhbFcsIGluaXRpYWxIKTtcbiAgICB0aGlzLnJlc2V0Q2FtZXJhSW1tZWRpYXRlKCk7XG4gICAgdGhpcy5zZXR1cFBsYXllcnMoJ2FpJywgMik7XG4gIH1cblxuICByZXNpemUodzogbnVtYmVyLCBoOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmxheW91dCA9IGNvbXB1dGVCb2FyZExheW91dCh3LCBoKTtcbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ2lkbGUnIHx8IHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMucmVzZXRDYW1lcmFJbW1lZGlhdGUoKTtcbiAgICB9XG4gICAgdGhpcy5zeW5jQWxsUGxheWVyUG9zaXRpb25zKCk7XG4gIH1cblxuICBzZXR1cFBsYXllcnMobW9kZTogR2FtZU1vZGUsIGNvdW50OiBudW1iZXIsIGN1c3RvbU5hbWVzPzogc3RyaW5nW10pOiB2b2lkIHtcbiAgICB0aGlzLm1vZGUgPSBtb2RlO1xuICAgIHRoaXMucGxheWVyQ291bnQgPSBNYXRoLm1heCgxLCBNYXRoLm1pbig0LCBjb3VudCkpO1xuICAgIGlmIChjdXN0b21OYW1lcykge1xuICAgICAgdGhpcy5jdXN0b21OYW1lcyA9IGN1c3RvbU5hbWVzLnNsaWNlKCk7XG4gICAgfVxuICAgIHRoaXMucGxheWVycyA9IFtdO1xuXG4gICAgY29uc3QgdG90YWwgPSBtb2RlID09PSAnYWknID8gMiA6IHRoaXMucGxheWVyQ291bnQ7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0b3RhbDsgaSsrKSB7XG4gICAgICBjb25zdCB0aGVtZSA9IFBMQVlFUl9USEVNRVNbaV07XG4gICAgICBjb25zdCBpc0FJID0gbW9kZSA9PT0gJ2FpJyAmJiBpID09PSAxO1xuICAgICAgY29uc3QgcmF3TmFtZSA9ICh0aGlzLmN1c3RvbU5hbWVzW2ldID8/ICcnKS50cmltKCk7XG4gICAgICBjb25zdCBkaXNwbGF5TmFtZSA9IGlzQUkgPyAnQUknIDogcmF3TmFtZSB8fCB0aGVtZS5uYW1lO1xuICAgICAgY29uc3Qgc3RhcnRQdCA9IHNxdWFyZVRvQ2VudGVyKDEsIHRoaXMubGF5b3V0KTtcbiAgICAgIHRoaXMucGxheWVycy5wdXNoKHtcbiAgICAgICAgaWQ6IGksXG4gICAgICAgIG5hbWU6IGRpc3BsYXlOYW1lLFxuICAgICAgICBzaG9ydExhYmVsOiBtYWtlVG9rZW5MYWJlbChkaXNwbGF5TmFtZSwgaSwgaXNBSSksXG4gICAgICAgIGlzQUksXG4gICAgICAgIGNvbG9yOiB0aGVtZS5jb2xvcixcbiAgICAgICAgZ2xvdzogdGhlbWUuZ2xvdyxcbiAgICAgICAgcG9zaXRpb246IDEsXG4gICAgICAgIHZpc3VhbFg6IHN0YXJ0UHQueCxcbiAgICAgICAgdmlzdWFsWTogc3RhcnRQdC55LFxuICAgICAgICBob3BIZWlnaHQ6IDAsXG4gICAgICAgIHNjYWxlOiAxLFxuICAgICAgICBhbHBoYTogMSxcbiAgICAgICAgcm9sbHM6IDAsXG4gICAgICAgIGxhZGRlcnNDbGltYmVkOiAwLFxuICAgICAgICBzbmFrZUJpdGVzOiAwLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgdGhpcy5jdXJyZW50UGxheWVySWR4ID0gMDtcbiAgICB0aGlzLnBoYXNlID0gJ2lkbGUnO1xuICAgIHRoaXMud2lubmVyID0gbnVsbDtcbiAgICB0aGlzLmxhZGRlckxpZnQgPSBudWxsO1xuICAgIHRoaXMuc25ha2VFYXQgPSBudWxsO1xuICAgIHRoaXMuaG9wUXVldWUgPSBbXTtcbiAgICB0aGlzLmhpZ2hsaWdodFNxdWFyZSA9IG51bGw7XG4gICAgdGhpcy5sdWNreVNpeEVhcm5lZCA9IGZhbHNlO1xuICAgIHRoaXMuYWlUaGlua1RpbWVyID0gMDtcbiAgICB0aGlzLnBhcnRpY2xlcyA9IFtdO1xuICAgIHRoaXMucmVzZXRDYW1lcmFJbW1lZGlhdGUoKTtcblxuICAgIHRoaXMudWkub25TbmFrZVBvcHVwKG51bGwpO1xuICAgIHRoaXMudWkub25Ub2FzdChudWxsKTtcbiAgICB0aGlzLnVpLm9uUGxheWVyc0NoYW5nZWQodGhpcy5wbGF5ZXJzLCB0aGlzLmN1cnJlbnRQbGF5ZXJJZHgpO1xuICAgIHRoaXMudXBkYXRlVHVyblByb21wdCgpO1xuICB9XG5cbiAgc3RhcnRNYXRjaChtb2RlOiBHYW1lTW9kZSwgY291bnQ6IG51bWJlciwgY3VzdG9tTmFtZXM/OiBzdHJpbmdbXSk6IHZvaWQge1xuICAgIHRoaXMuc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLnNvdW5kLnBsYXkoJ3VpX2NsaWNrJyk7XG4gICAgdGhpcy5zZXR1cFBsYXllcnMobW9kZSwgY291bnQsIGN1c3RvbU5hbWVzKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnVpLm9uU2NyZWVuQ2hhbmdlZCgncGxheWluZycsIG51bGwpO1xuICAgIHRoaXMudWkub25EaWNlVmlzdWFsKHRoaXMubGFzdFJvbGwsIGZhbHNlKTtcbiAgfVxuXG4gIHJlc3RhcnRNYXRjaCgpOiB2b2lkIHtcbiAgICB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5zb3VuZC5wbGF5KCd1aV9jbGljaycpO1xuICAgIHRoaXMuc2V0dXBQbGF5ZXJzKHRoaXMubW9kZSwgdGhpcy5wbGF5ZXJDb3VudCwgdGhpcy5jdXN0b21OYW1lcyk7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy51aS5vblNjcmVlbkNoYW5nZWQoJ3BsYXlpbmcnLCBudWxsKTtcbiAgICB0aGlzLnVpLm9uRGljZVZpc3VhbCh0aGlzLmxhc3RSb2xsLCBmYWxzZSk7XG4gIH1cblxuICBvcGVuU2V0dXAoKTogdm9pZCB7XG4gICAgdGhpcy5zb3VuZC5wbGF5KCd1aV9jbGljaycpO1xuICAgIHRoaXMuc2V0dXBQbGF5ZXJzKHRoaXMubW9kZSwgdGhpcy5wbGF5ZXJDb3VudCwgdGhpcy5jdXN0b21OYW1lcyk7XG4gICAgdGhpcy5zY3JlZW4gPSAndGl0bGUnO1xuICAgIHRoaXMudWkub25TY3JlZW5DaGFuZ2VkKCd0aXRsZScsIG51bGwpO1xuICB9XG5cbiAgZm9yY2VSb2xsKHZhbHVlOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnF1ZXVlZFJvbGxPdmVycmlkZSA9IE1hdGgubWF4KDEsIE1hdGgubWluKDYsIE1hdGgucm91bmQodmFsdWUpKSk7XG4gIH1cblxuICB0cmlnZ2VyU25ha2VEZW1vKHNuYWtlSWQ6ICdTaW0nIHwgJ1NpaicgfCAnU2hlcicgfCAnQWlkJyA9ICdTaW0nKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMuc3RhcnRNYXRjaCh0aGlzLm1vZGUsIHRoaXMucGxheWVyQ291bnQpO1xuICAgIH1cbiAgICBjb25zdCBzbmFrZSA9IFNOQUtFUy5maW5kKChzKSA9PiBzLmlkID09PSBzbmFrZUlkKSA/PyBTTkFLRVNbMF07XG4gICAgY29uc3QgcCA9IHRoaXMucGxheWVyc1t0aGlzLmN1cnJlbnRQbGF5ZXJJZHhdO1xuICAgIHAucG9zaXRpb24gPSBzbmFrZS5oZWFkO1xuICAgIGNvbnN0IHB0ID0gc3F1YXJlVG9DZW50ZXIoc25ha2UuaGVhZCwgdGhpcy5sYXlvdXQpO1xuICAgIHAudmlzdWFsWCA9IHB0Lng7XG4gICAgcC52aXN1YWxZID0gcHQueTtcbiAgICBwLmhvcEhlaWdodCA9IDA7XG4gICAgcC5zY2FsZSA9IDE7XG4gICAgcC5hbHBoYSA9IDE7XG4gICAgdGhpcy5ob3BRdWV1ZSA9IFtdO1xuICAgIHRoaXMubGFkZGVyTGlmdCA9IG51bGw7XG4gICAgdGhpcy5iZWdpblNuYWtlRWF0KHNuYWtlKTtcbiAgfVxuXG4gIHJlcXVlc3RSb2xsKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGhhc2UgIT09ICdpZGxlJykgcmV0dXJuO1xuICAgIGNvbnN0IGN1cnJlbnQgPSB0aGlzLnBsYXllcnNbdGhpcy5jdXJyZW50UGxheWVySWR4XTtcbiAgICBpZiAoIWN1cnJlbnQgfHwgY3VycmVudC5pc0FJKSByZXR1cm47XG4gICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuYmVnaW5EaWNlUm9sbCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBiZWdpbkRpY2VSb2xsKCk6IHZvaWQge1xuICAgIHRoaXMucGhhc2UgPSAncm9sbGluZyc7XG4gICAgdGhpcy5yb2xsVGltZXIgPSAwLjU2O1xuICAgIGNvbnN0IHJvbGwgPSB0aGlzLnF1ZXVlZFJvbGxPdmVycmlkZSA/PyBNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiA2KSArIDE7XG4gICAgdGhpcy5xdWV1ZWRSb2xsT3ZlcnJpZGUgPSBudWxsO1xuICAgIHRoaXMucGVuZGluZ1JvbGxWYWx1ZSA9IHJvbGw7XG4gICAgdGhpcy5wbGF5ZXJzW3RoaXMuY3VycmVudFBsYXllcklkeF0ucm9sbHMgKz0gMTtcblxuICAgIHRoaXMuc291bmQucGxheSgnZGljZV9yb2xsJyk7XG4gICAgdGhpcy51aS5vbkRpY2VWaXN1YWwocm9sbCwgdHJ1ZSk7XG4gICAgdGhpcy51aS5vblR1cm5TdGF0dXMoYCR7dGhpcy5wbGF5ZXJzW3RoaXMuY3VycmVudFBsYXllcklkeF0ubmFtZX0gcm9sbGluZy4uLmAsIGZhbHNlLCAnUk9MTElORy4uLicpO1xuICAgIGlmICh0eXBlb2YgbmF2aWdhdG9yICE9PSAndW5kZWZpbmVkJyAmJiBuYXZpZ2F0b3IudmlicmF0ZSkge1xuICAgICAgbmF2aWdhdG9yLnZpYnJhdGUoMTQpO1xuICAgIH1cbiAgfVxuXG4gIHVwZGF0ZShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGF1c2VkKSByZXR1cm47XG4gICAgY29uc3QgY2xhbXBlZER0ID0gTWF0aC5taW4oZHQsIDAuMDUpO1xuICAgIHRoaXMudGltZSArPSBjbGFtcGVkRHQ7XG5cbiAgICAvLyBTbW9vdGggY2FtZXJhIGludGVycG9sYXRpb25cbiAgICBjb25zdCBjYW1MZXJwID0gMSAtIE1hdGguZXhwKC1jbGFtcGVkRHQgKiA3LjUpO1xuICAgIHRoaXMuY2FtZXJhWm9vbSArPSAodGhpcy50YXJnZXRab29tIC0gdGhpcy5jYW1lcmFab29tKSAqIGNhbUxlcnA7XG4gICAgdGhpcy5jYW1lcmFGb2N1c1ggKz0gKHRoaXMudGFyZ2V0Rm9jdXNYIC0gdGhpcy5jYW1lcmFGb2N1c1gpICogY2FtTGVycDtcbiAgICB0aGlzLmNhbWVyYUZvY3VzWSArPSAodGhpcy50YXJnZXRGb2N1c1kgLSB0aGlzLmNhbWVyYUZvY3VzWSkgKiBjYW1MZXJwO1xuXG4gICAgaWYgKHRoaXMuc2hha2VUaW1lciA+IDApIHtcbiAgICAgIHRoaXMuc2hha2VUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMuc2hha2VUaW1lciAtIGNsYW1wZWREdCk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMudG9hc3RUaW1lciA+IDApIHtcbiAgICAgIHRoaXMudG9hc3RUaW1lciAtPSBjbGFtcGVkRHQ7XG4gICAgICBpZiAodGhpcy50b2FzdFRpbWVyIDw9IDApIHtcbiAgICAgICAgdGhpcy51aS5vblRvYXN0KG51bGwpO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMudXBkYXRlUGFydGljbGVzKGNsYW1wZWREdCk7XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgIC8vIEtlZXAgY2VsZWJyYXRvcnkgY29uZmV0dGkgZmFsbGluZyBnZW50bHlcbiAgICAgIGlmIChNYXRoLnJhbmRvbSgpIDwgY2xhbXBlZER0ICogMjQpIHtcbiAgICAgICAgdGhpcy5zcGF3bkNvbmZldHRpQnVyc3QoMyk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgIC8vIEFJIGF1dG8tcm9sbCB3aGVuIGlkbGVcbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ2lkbGUnKSB7XG4gICAgICBjb25zdCBjdXJyZW50ID0gdGhpcy5wbGF5ZXJzW3RoaXMuY3VycmVudFBsYXllcklkeF07XG4gICAgICBpZiAoY3VycmVudD8uaXNBSSkge1xuICAgICAgICB0aGlzLmFpVGhpbmtUaW1lciArPSBjbGFtcGVkRHQ7XG4gICAgICAgIGlmICh0aGlzLmFpVGhpbmtUaW1lciA+PSAwLjY1KSB7XG4gICAgICAgICAgdGhpcy5haVRoaW5rVGltZXIgPSAwO1xuICAgICAgICAgIHRoaXMuYmVnaW5EaWNlUm9sbCgpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICdyb2xsaW5nJykge1xuICAgICAgdGhpcy5yb2xsVGltZXIgLT0gY2xhbXBlZER0O1xuICAgICAgaWYgKHRoaXMucm9sbFRpbWVyIDw9IDApIHtcbiAgICAgICAgdGhpcy5sYXN0Um9sbCA9IHRoaXMucGVuZGluZ1JvbGxWYWx1ZTtcbiAgICAgICAgdGhpcy51aS5vbkRpY2VWaXN1YWwodGhpcy5sYXN0Um9sbCwgZmFsc2UpO1xuICAgICAgICB0aGlzLnN0YXJ0SG9wU2VxdWVuY2UodGhpcy5sYXN0Um9sbCk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICdob3BwaW5nJykge1xuICAgICAgdGhpcy51cGRhdGVIb3BwaW5nKGNsYW1wZWREdCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICdsYWRkZXJfbGlmdCcpIHtcbiAgICAgIHRoaXMudXBkYXRlTGFkZGVyTGlmdChjbGFtcGVkRHQpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChcbiAgICAgIHRoaXMucGhhc2UgPT09ICdzbmFrZV96b29tJyB8fFxuICAgICAgdGhpcy5waGFzZSA9PT0gJ3NuYWtlX2Nob21wJyB8fFxuICAgICAgdGhpcy5waGFzZSA9PT0gJ3NuYWtlX2J1bGdlJyB8fFxuICAgICAgdGhpcy5waGFzZSA9PT0gJ3NuYWtlX3NwaXQnIHx8XG4gICAgICB0aGlzLnBoYXNlID09PSAnc25ha2Vfc2V0dGxlJ1xuICAgICkge1xuICAgICAgdGhpcy51cGRhdGVTbmFrZUVhdChjbGFtcGVkRHQpO1xuICAgIH1cbiAgfVxuXG4gIHJlbmRlcihjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCk6IHZvaWQge1xuICAgIGNvbnN0IHNoYWtlTWFnID0gdGhpcy5zaGFrZVRpbWVyID4gMCA/IHRoaXMuc2hha2VJbnRlbnNpdHkgKiAodGhpcy5zaGFrZVRpbWVyIC8gMC4zNSkgOiAwO1xuICAgIGNvbnN0IHNoYWtlWCA9IHNoYWtlTWFnID4gMCA/IE1hdGguc2luKHRoaXMudGltZSAqIDc1KSAqIHNoYWtlTWFnIDogMDtcbiAgICBjb25zdCBzaGFrZVkgPSBzaGFrZU1hZyA+IDAgPyBNYXRoLmNvcyh0aGlzLnRpbWUgKiA2MykgKiBzaGFrZU1hZyAqIDAuNyA6IDA7XG5cbiAgICB0aGlzLnJlbmRlcmVyLnJlbmRlcihjdHgsIHtcbiAgICAgIGxheW91dDogdGhpcy5sYXlvdXQsXG4gICAgICBwbGF5ZXJzOiB0aGlzLnBsYXllcnMsXG4gICAgICBjdXJyZW50UGxheWVySWR4OiB0aGlzLmN1cnJlbnRQbGF5ZXJJZHgsXG4gICAgICB0aW1lOiB0aGlzLnRpbWUsXG4gICAgICBjYW1lcmFab29tOiB0aGlzLmNhbWVyYVpvb20sXG4gICAgICBjYW1lcmFGb2N1c1g6IHRoaXMuY2FtZXJhRm9jdXNYLFxuICAgICAgY2FtZXJhRm9jdXNZOiB0aGlzLmNhbWVyYUZvY3VzWSxcbiAgICAgIHNoYWtlWCxcbiAgICAgIHNoYWtlWSxcbiAgICAgIHNuYWtlRWF0OiB0aGlzLnNuYWtlRWF0LFxuICAgICAgbGFkZGVyTGlmdDogdGhpcy5sYWRkZXJMaWZ0LFxuICAgICAgcGFydGljbGVzOiB0aGlzLnBhcnRpY2xlcyxcbiAgICAgIGhpZ2hsaWdodFNxdWFyZTogdGhpcy5oaWdobGlnaHRTcXVhcmUsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0SG9wU2VxdWVuY2Uocm9sbDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgcGxheWVyID0gdGhpcy5wbGF5ZXJzW3RoaXMuY3VycmVudFBsYXllcklkeF07XG4gICAgdGhpcy5sdWNreVNpeEVhcm5lZCA9IHJvbGwgPT09IDY7XG5cbiAgICBpZiAodGhpcy5sdWNreVNpeEVhcm5lZCkge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5KCdsdWNreV9zaXgnKTtcbiAgICAgIHRoaXMuc2hvd1RvYXN0KCdMVUNLWSA2IEJPT1NUISBCT05VUyBUVVJOIScsIDEuOCk7XG4gICAgICB0aGlzLnNwYXduU3BhcmtsZXMocGxheWVyLnZpc3VhbFgsIHBsYXllci52aXN1YWxZLCAxNiwgJyNGRkU2OEEnKTtcbiAgICB9XG5cbiAgICAvLyBCdWlsZCB0aWxlLWJ5LXRpbGUgcGF0aDsgYm91bmNlIGJhY2sgY2xlYW5seSBpZiBvdmVyc2hvb3RpbmcgNTBcbiAgICBjb25zdCBwYXRoOiBudW1iZXJbXSA9IFtdO1xuICAgIGxldCBjdXIgPSBwbGF5ZXIucG9zaXRpb247XG4gICAgbGV0IGRpciA9IDE7XG4gICAgbGV0IGJvdW5jZWQgPSBmYWxzZTtcbiAgICBmb3IgKGxldCBzdGVwID0gMDsgc3RlcCA8IHJvbGw7IHN0ZXArKykge1xuICAgICAgaWYgKGN1ciA9PT0gVE9UQUxfU1FVQVJFUykge1xuICAgICAgICBkaXIgPSAtMTtcbiAgICAgICAgYm91bmNlZCA9IHRydWU7XG4gICAgICB9XG4gICAgICBjdXIgKz0gZGlyO1xuICAgICAgcGF0aC5wdXNoKGN1cik7XG4gICAgfVxuXG4gICAgaWYgKGJvdW5jZWQgJiYgIXRoaXMubHVja3lTaXhFYXJuZWQpIHtcbiAgICAgIHRoaXMuc2hvd1RvYXN0KCdCT1VOQ0UgQkFDSyBGUk9NIDUwIScsIDEuNSk7XG4gICAgfVxuXG4gICAgdGhpcy5ob3BRdWV1ZSA9IHBhdGg7XG4gICAgdGhpcy5waGFzZSA9ICdob3BwaW5nJztcbiAgICB0aGlzLmFkdmFuY2VOZXh0SG9wKCk7XG4gIH1cblxuICBwcml2YXRlIGFkdmFuY2VOZXh0SG9wKCk6IHZvaWQge1xuICAgIGNvbnN0IHBsYXllciA9IHRoaXMucGxheWVyc1t0aGlzLmN1cnJlbnRQbGF5ZXJJZHhdO1xuICAgIGNvbnN0IG5leHRTcSA9IHRoaXMuaG9wUXVldWUuc2hpZnQoKTtcbiAgICBpZiAobmV4dFNxID09PSB1bmRlZmluZWQpIHtcbiAgICAgIHBsYXllci5ob3BIZWlnaHQgPSAwO1xuICAgICAgdGhpcy5oaWdobGlnaHRTcXVhcmUgPSBudWxsO1xuICAgICAgdGhpcy5yZXNvbHZlTGFuZGluZ1NxdWFyZSgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMuaG9wRnJvbSA9IHBsYXllci5wb3NpdGlvbjtcbiAgICB0aGlzLmhvcFRvID0gbmV4dFNxO1xuICAgIHRoaXMuaG9wUHJvZ3Jlc3MgPSAwO1xuICAgIHRoaXMuaGlnaGxpZ2h0U3F1YXJlID0gbmV4dFNxO1xuICAgIHRoaXMuc291bmQucGxheSgnaG9wJywgMC45MyArIE1hdGgucmFuZG9tKCkgKiAwLjE0KTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlSG9wcGluZyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgcGxheWVyID0gdGhpcy5wbGF5ZXJzW3RoaXMuY3VycmVudFBsYXllcklkeF07XG4gICAgdGhpcy5ob3BQcm9ncmVzcyArPSBkdCAvIHRoaXMuaG9wRHVyYXRpb247XG5cbiAgICBjb25zdCBwMCA9IHNxdWFyZVRvQ2VudGVyKHRoaXMuaG9wRnJvbSwgdGhpcy5sYXlvdXQpO1xuICAgIGNvbnN0IHAxID0gc3F1YXJlVG9DZW50ZXIodGhpcy5ob3BUbywgdGhpcy5sYXlvdXQpO1xuICAgIGNvbnN0IHQgPSBNYXRoLm1pbigxLCB0aGlzLmhvcFByb2dyZXNzKTtcblxuICAgIHBsYXllci52aXN1YWxYID0gcDAueCArIChwMS54IC0gcDAueCkgKiB0O1xuICAgIHBsYXllci52aXN1YWxZID0gcDAueSArIChwMS55IC0gcDAueSkgKiB0O1xuICAgIGNvbnN0IG1heEFyYyA9IE1hdGgubWF4KDE0LCBNYXRoLm1pbih0aGlzLmxheW91dC5jZWxsVywgdGhpcy5sYXlvdXQuY2VsbEgpICogMC4zOCk7XG4gICAgcGxheWVyLmhvcEhlaWdodCA9IE1hdGguc2luKHQgKiBNYXRoLlBJKSAqIG1heEFyYztcblxuICAgIGlmICh0ID49IDEpIHtcbiAgICAgIHBsYXllci5wb3NpdGlvbiA9IHRoaXMuaG9wVG87XG4gICAgICBwbGF5ZXIudmlzdWFsWCA9IHAxLng7XG4gICAgICBwbGF5ZXIudmlzdWFsWSA9IHAxLnk7XG4gICAgICBwbGF5ZXIuaG9wSGVpZ2h0ID0gMDtcbiAgICAgIHRoaXMudWkub25QbGF5ZXJzQ2hhbmdlZCh0aGlzLnBsYXllcnMsIHRoaXMuY3VycmVudFBsYXllcklkeCk7XG4gICAgICB0aGlzLmFkdmFuY2VOZXh0SG9wKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZXNvbHZlTGFuZGluZ1NxdWFyZSgpOiB2b2lkIHtcbiAgICBjb25zdCBwbGF5ZXIgPSB0aGlzLnBsYXllcnNbdGhpcy5jdXJyZW50UGxheWVySWR4XTtcblxuICAgIC8vIENoZWNrIFZpY3RvcnkgZmlyc3QhXG4gICAgaWYgKHBsYXllci5wb3NpdGlvbiA9PT0gVE9UQUxfU1FVQVJFUykge1xuICAgICAgdGhpcy50cmlnZ2VyVmljdG9yeShwbGF5ZXIpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIENoZWNrIEdvbGRlbiBMYWRkZXJzXG4gICAgY29uc3QgbGFkZGVyID0gTEFEREVSUy5maW5kKChsKSA9PiBsLmZyb20gPT09IHBsYXllci5wb3NpdGlvbik7XG4gICAgaWYgKGxhZGRlcikge1xuICAgICAgcGxheWVyLmxhZGRlcnNDbGltYmVkICs9IDE7XG4gICAgICB0aGlzLnNvdW5kLnBsYXkoJ2xhZGRlcl9jaGltZScpO1xuICAgICAgdGhpcy5zaG93VG9hc3QoYEdPTERFTiBMQURERVIhICR7bGFkZGVyLmZyb219IFx1MjE5MiAke2xhZGRlci50b31gLCAxLjcpO1xuICAgICAgdGhpcy5sYWRkZXJMaWZ0ID0ge1xuICAgICAgICBsYWRkZXIsXG4gICAgICAgIHBsYXllcklkeDogdGhpcy5jdXJyZW50UGxheWVySWR4LFxuICAgICAgICB0OiAwLFxuICAgICAgICBzdGFydFBvczogc3F1YXJlVG9DZW50ZXIobGFkZGVyLmZyb20sIHRoaXMubGF5b3V0KSxcbiAgICAgICAgZW5kUG9zOiBzcXVhcmVUb0NlbnRlcihsYWRkZXIudG8sIHRoaXMubGF5b3V0KSxcbiAgICAgIH07XG4gICAgICB0aGlzLnBoYXNlID0gJ2xhZGRlcl9saWZ0JztcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBDaGVjayBGcmllbmQgU25ha2VzIVxuICAgIGNvbnN0IHNuYWtlID0gU05BS0VTLmZpbmQoKHMpID0+IHMuaGVhZCA9PT0gcGxheWVyLnBvc2l0aW9uKTtcbiAgICBpZiAoc25ha2UpIHtcbiAgICAgIHBsYXllci5zbmFrZUJpdGVzICs9IDE7XG4gICAgICB0aGlzLmJlZ2luU25ha2VFYXQoc25ha2UpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMuZmluaXNoVHVybigpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVMYWRkZXJMaWZ0KGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMubGFkZGVyTGlmdCkgcmV0dXJuO1xuICAgIGNvbnN0IGxpZnQgPSB0aGlzLmxhZGRlckxpZnQ7XG4gICAgY29uc3QgcGxheWVyID0gdGhpcy5wbGF5ZXJzW2xpZnQucGxheWVySWR4XTtcblxuICAgIGxpZnQudCA9IE1hdGgubWluKDEsIGxpZnQudCArIGR0IC8gMC45Mik7XG4gICAgY29uc3QgZWFzZSA9IDEgLSBNYXRoLnBvdygxIC0gbGlmdC50LCAzKTtcbiAgICBwbGF5ZXIudmlzdWFsWCA9IGxpZnQuc3RhcnRQb3MueCArIChsaWZ0LmVuZFBvcy54IC0gbGlmdC5zdGFydFBvcy54KSAqIGVhc2U7XG4gICAgcGxheWVyLnZpc3VhbFkgPSBsaWZ0LnN0YXJ0UG9zLnkgKyAobGlmdC5lbmRQb3MueSAtIGxpZnQuc3RhcnRQb3MueSkgKiBlYXNlO1xuICAgIHBsYXllci5ob3BIZWlnaHQgPSBNYXRoLnNpbihsaWZ0LnQgKiBNYXRoLlBJKSAqIDEwO1xuXG4gICAgaWYgKE1hdGgucmFuZG9tKCkgPCBkdCAqIDM2KSB7XG4gICAgICB0aGlzLnNwYXduU3BhcmtsZXMocGxheWVyLnZpc3VhbFgsIHBsYXllci52aXN1YWxZICsgOCwgMiwgJyNGRkU2OEEnKTtcbiAgICB9XG5cbiAgICBpZiAobGlmdC50ID49IDEpIHtcbiAgICAgIHBsYXllci5wb3NpdGlvbiA9IGxpZnQubGFkZGVyLnRvO1xuICAgICAgcGxheWVyLnZpc3VhbFggPSBsaWZ0LmVuZFBvcy54O1xuICAgICAgcGxheWVyLnZpc3VhbFkgPSBsaWZ0LmVuZFBvcy55O1xuICAgICAgcGxheWVyLmhvcEhlaWdodCA9IDA7XG4gICAgICB0aGlzLnNwYXduU3BhcmtsZXMobGlmdC5lbmRQb3MueCwgbGlmdC5lbmRQb3MueSwgMTgsICcjRjVEMDYxJyk7XG4gICAgICB0aGlzLmxhZGRlckxpZnQgPSBudWxsO1xuICAgICAgdGhpcy51aS5vblBsYXllcnNDaGFuZ2VkKHRoaXMucGxheWVycywgdGhpcy5jdXJyZW50UGxheWVySWR4KTtcblxuICAgICAgaWYgKHBsYXllci5wb3NpdGlvbiA9PT0gVE9UQUxfU1FVQVJFUykge1xuICAgICAgICB0aGlzLnRyaWdnZXJWaWN0b3J5KHBsYXllcik7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmZpbmlzaFR1cm4oKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJlZ2luU25ha2VFYXQoc25ha2U6IFNuYWtlRGVmKTogdm9pZCB7XG4gICAgY29uc3QgY2FwdGlvbiA9IHNuYWtlLmNhcHRpb25zW01hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIHNuYWtlLmNhcHRpb25zLmxlbmd0aCldO1xuICAgIHRoaXMuc25ha2VFYXQgPSB7XG4gICAgICBzbmFrZSxcbiAgICAgIHBsYXllcklkeDogdGhpcy5jdXJyZW50UGxheWVySWR4LFxuICAgICAgcGhhc2VUaW1lcjogMCxcbiAgICAgIGJ1bGdlVDogLTEsXG4gICAgICBoZWFkU2NhbGU6IDEsXG4gICAgICBoZWFkT2Zmc2V0WDogMCxcbiAgICAgIGhlYWRPZmZzZXRZOiAwLFxuICAgICAgY2FwdGlvbixcbiAgICB9O1xuXG4gICAgY29uc3QgaGVhZFB0ID0gc3F1YXJlVG9DZW50ZXIoc25ha2UuaGVhZCwgdGhpcy5sYXlvdXQpO1xuICAgIGNvbnN0IHRhaWxQdCA9IHNxdWFyZVRvQ2VudGVyKHNuYWtlLnRhaWwsIHRoaXMubGF5b3V0KTtcbiAgICAvLyBGb2N1cyBzbGlnaHRseSB0b3dhcmQgdGhlIGhlYWQgZmlyc3RcbiAgICB0aGlzLnRhcmdldFpvb20gPSAxLjM4O1xuICAgIHRoaXMudGFyZ2V0Rm9jdXNYID0gaGVhZFB0LnggKiAwLjcyICsgdGFpbFB0LnggKiAwLjI4O1xuICAgIHRoaXMudGFyZ2V0Rm9jdXNZID0gaGVhZFB0LnkgKiAwLjcyICsgdGFpbFB0LnkgKiAwLjI4O1xuXG4gICAgdGhpcy5waGFzZSA9ICdzbmFrZV96b29tJztcbiAgICB0aGlzLnVpLm9uVHVyblN0YXR1cyhgJHtzbmFrZS5uYW1lfSBzdHJpa2VzIWAsIGZhbHNlLCAnQ0hPTVAhJyk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVNuYWtlRWF0KGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuc25ha2VFYXQpIHJldHVybjtcbiAgICBjb25zdCBlYXQgPSB0aGlzLnNuYWtlRWF0O1xuICAgIGNvbnN0IHBsYXllciA9IHRoaXMucGxheWVyc1tlYXQucGxheWVySWR4XTtcbiAgICBjb25zdCBoZWFkUHQgPSBzcXVhcmVUb0NlbnRlcihlYXQuc25ha2UuaGVhZCwgdGhpcy5sYXlvdXQpO1xuICAgIGNvbnN0IHRhaWxQdCA9IHNxdWFyZVRvQ2VudGVyKGVhdC5zbmFrZS50YWlsLCB0aGlzLmxheW91dCk7XG5cbiAgICBlYXQucGhhc2VUaW1lciArPSBkdDtcblxuICAgIGlmICh0aGlzLnBoYXNlID09PSAnc25ha2Vfem9vbScpIHtcbiAgICAgIGNvbnN0IHQgPSBNYXRoLm1pbigxLCBlYXQucGhhc2VUaW1lciAvIDAuMzgpO1xuICAgICAgZWF0LmhlYWRTY2FsZSA9IDEgKyB0ICogMC4xNDtcbiAgICAgIGlmIChlYXQucGhhc2VUaW1lciA+PSAwLjM4KSB7XG4gICAgICAgIHRoaXMucGhhc2UgPSAnc25ha2VfY2hvbXAnO1xuICAgICAgICBlYXQucGhhc2VUaW1lciA9IDA7XG4gICAgICAgIHRoaXMuc291bmQucGxheSgnc25ha2VfY2hvbXAnKTtcbiAgICAgICAgdGhpcy51aS5vblNuYWtlUG9wdXAoZWF0LnNuYWtlLCBlYXQuY2FwdGlvbiwgcGxheWVyKTtcbiAgICAgICAgdGhpcy50cmlnZ2VyU2hha2UoNiwgMC4yMik7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICdzbmFrZV9jaG9tcCcpIHtcbiAgICAgIGNvbnN0IGR1ciA9IDAuODI7XG4gICAgICBjb25zdCB0ID0gTWF0aC5taW4oMSwgZWF0LnBoYXNlVGltZXIgLyBkdXIpO1xuXG4gICAgICAvLyBTbmFrZSBsdW5nZXMgJiBncm93cyBzbGlnaHRseSB0byBjaG9tcCB0aGUgdG9rZW5cbiAgICAgIGNvbnN0IGx1bmdlID0gTWF0aC5zaW4odCAqIE1hdGguUEkpO1xuICAgICAgZWF0LmhlYWRTY2FsZSA9IDEuMTQgKyBsdW5nZSAqIDAuMztcbiAgICAgIGVhdC5oZWFkT2Zmc2V0WSA9IC1sdW5nZSAqIDEwO1xuXG4gICAgICAvLyBQbGF5ZXIgdG9rZW4gc2xpZGVzIHJpZ2h0IGludG8gdGhlIHNuYWtlJ3MgbW91dGggYW5kIHNocmlua3NcbiAgICAgIGNvbnN0IG1vdXRoWCA9IGhlYWRQdC54O1xuICAgICAgY29uc3QgbW91dGhZID0gaGVhZFB0LnkgLSBNYXRoLm1pbih0aGlzLmxheW91dC5jZWxsVywgdGhpcy5sYXlvdXQuY2VsbEgpICogMC4yMjtcbiAgICAgIHBsYXllci52aXN1YWxYID0gaGVhZFB0LnggKyAobW91dGhYIC0gaGVhZFB0LngpICogdDtcbiAgICAgIHBsYXllci52aXN1YWxZID0gaGVhZFB0LnkgKyAobW91dGhZIC0gaGVhZFB0LnkpICogdDtcbiAgICAgIHBsYXllci5zY2FsZSA9IE1hdGgubWF4KDAuMDUsIDEgLSB0ICogMC45NSk7XG4gICAgICBwbGF5ZXIuYWxwaGEgPSBNYXRoLm1heCgwLCAxIC0gTWF0aC5tYXgoMCwgKHQgLSAwLjU1KSAvIDAuNDUpKTtcblxuICAgICAgaWYgKHQgPiAwLjM1ICYmIHQgPCAwLjQ1ICYmIE1hdGgucmFuZG9tKCkgPCAwLjUpIHtcbiAgICAgICAgdGhpcy5zcGF3blNwYXJrbGVzKG1vdXRoWCwgbW91dGhZLCA0LCAnI0ZGOEM2OScpO1xuICAgICAgfVxuXG4gICAgICBpZiAoZWF0LnBoYXNlVGltZXIgPj0gZHVyKSB7XG4gICAgICAgIGVhdC5oZWFkU2NhbGUgPSAxLjA2O1xuICAgICAgICBlYXQuaGVhZE9mZnNldFkgPSAwO1xuICAgICAgICBwbGF5ZXIuYWxwaGEgPSAwO1xuICAgICAgICBlYXQuYnVsZ2VUID0gMDtcbiAgICAgICAgZWF0LnBoYXNlVGltZXIgPSAwO1xuICAgICAgICB0aGlzLnBoYXNlID0gJ3NuYWtlX2J1bGdlJztcbiAgICAgICAgdGhpcy5zb3VuZC5wbGF5KCdzbmFrZV9idWxnZScpO1xuICAgICAgICAvLyBQYW4gY2FtZXJhIHNtb290aGx5IGRvd24gdG93YXJkIHRoZSB0YWlsXG4gICAgICAgIHRoaXMudGFyZ2V0Rm9jdXNYID0gaGVhZFB0LnggKiAwLjM1ICsgdGFpbFB0LnggKiAwLjY1O1xuICAgICAgICB0aGlzLnRhcmdldEZvY3VzWSA9IGhlYWRQdC55ICogMC4zNSArIHRhaWxQdC55ICogMC42NTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ3NuYWtlX2J1bGdlJykge1xuICAgICAgY29uc3QgZHVyID0gMC45ODtcbiAgICAgIGNvbnN0IHQgPSBNYXRoLm1pbigxLCBlYXQucGhhc2VUaW1lciAvIGR1cik7XG4gICAgICAvLyBTbW9vdGggZWFzZS1pbi1vdXQgYnVsZ2UgdHJhdmVsaW5nIGZyb20gaGVhZCAoMCkgdG8gdGFpbCAoMSlcbiAgICAgIGVhdC5idWxnZVQgPSB0IDwgMC41ID8gMiAqIHQgKiB0IDogMSAtIE1hdGgucG93KC0yICogdCArIDIsIDIpIC8gMjtcblxuICAgICAgY29uc3QgcHQgPSBzYW1wbGVTbmFrZVNwaW5lKGVhdC5zbmFrZSwgdGhpcy5sYXlvdXQsIGVhdC5idWxnZVQpO1xuICAgICAgcGxheWVyLnZpc3VhbFggPSBwdC54O1xuICAgICAgcGxheWVyLnZpc3VhbFkgPSBwdC55O1xuXG4gICAgICBpZiAoZWF0LnBoYXNlVGltZXIgPj0gZHVyKSB7XG4gICAgICAgIGVhdC5idWxnZVQgPSAtMTtcbiAgICAgICAgZWF0LnBoYXNlVGltZXIgPSAwO1xuICAgICAgICB0aGlzLnBoYXNlID0gJ3NuYWtlX3NwaXQnO1xuICAgICAgICBwbGF5ZXIucG9zaXRpb24gPSBlYXQuc25ha2UudGFpbDtcbiAgICAgICAgcGxheWVyLnZpc3VhbFggPSB0YWlsUHQueDtcbiAgICAgICAgcGxheWVyLnZpc3VhbFkgPSB0YWlsUHQueTtcbiAgICAgICAgcGxheWVyLmFscGhhID0gMTtcbiAgICAgICAgcGxheWVyLnNjYWxlID0gMC4yO1xuICAgICAgICB0aGlzLnNvdW5kLnBsYXkoJ3NuYWtlX2JvaW5nJyk7XG4gICAgICAgIHRoaXMudHJpZ2dlclNoYWtlKDEwLCAwLjMyKTtcbiAgICAgICAgdGhpcy5zcGF3blNwYXJrbGVzKHRhaWxQdC54LCB0YWlsUHQueSwgMjAsIHBsYXllci5jb2xvcik7XG4gICAgICAgIGlmICh0eXBlb2YgbmF2aWdhdG9yICE9PSAndW5kZWZpbmVkJyAmJiBuYXZpZ2F0b3IudmlicmF0ZSkge1xuICAgICAgICAgIG5hdmlnYXRvci52aWJyYXRlKFsyNSwgNDAsIDI1XSk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy51aS5vblBsYXllcnNDaGFuZ2VkKHRoaXMucGxheWVycywgdGhpcy5jdXJyZW50UGxheWVySWR4KTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ3NuYWtlX3NwaXQnKSB7XG4gICAgICBjb25zdCBkdXIgPSAwLjUyO1xuICAgICAgY29uc3QgdCA9IE1hdGgubWluKDEsIGVhdC5waGFzZVRpbWVyIC8gZHVyKTtcbiAgICAgIC8vIENhcnRvb24gc3ByaW5nIGJvaW5nIHBvcC1vdXRcbiAgICAgIGNvbnN0IG92ZXJzaG9vdCA9IDEgKyBNYXRoLnNpbih0ICogTWF0aC5QSSAqIDEuNSkgKiAoMSAtIHQpICogMC40NTtcbiAgICAgIHBsYXllci5zY2FsZSA9IE1hdGgubWluKDEuMjUsIDAuMiArIHQgKiAwLjgpICogb3ZlcnNob290O1xuICAgICAgcGxheWVyLmhvcEhlaWdodCA9IE1hdGguYWJzKE1hdGguc2luKHQgKiBNYXRoLlBJICogMikpICogKDEgLSB0ICogMC42KSAqIDI4O1xuICAgICAgZWF0LmhlYWRTY2FsZSA9IDEuMDYgLSB0ICogMC4wNjtcblxuICAgICAgaWYgKGVhdC5waGFzZVRpbWVyID49IGR1cikge1xuICAgICAgICBwbGF5ZXIuc2NhbGUgPSAxO1xuICAgICAgICBwbGF5ZXIuaG9wSGVpZ2h0ID0gMDtcbiAgICAgICAgZWF0LmhlYWRTY2FsZSA9IDE7XG4gICAgICAgIGVhdC5waGFzZVRpbWVyID0gMDtcbiAgICAgICAgdGhpcy5waGFzZSA9ICdzbmFrZV9zZXR0bGUnO1xuICAgICAgICB0aGlzLnJlc2V0Q2FtZXJhVGFyZ2V0KCk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICdzbmFrZV9zZXR0bGUnKSB7XG4gICAgICBpZiAoZWF0LnBoYXNlVGltZXIgPj0gMC40Mikge1xuICAgICAgICB0aGlzLnNuYWtlRWF0ID0gbnVsbDtcbiAgICAgICAgdGhpcy51aS5vblNuYWtlUG9wdXAobnVsbCk7XG4gICAgICAgIHRoaXMuZmluaXNoVHVybigpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZmluaXNoVHVybigpOiB2b2lkIHtcbiAgICB0aGlzLnBoYXNlID0gJ2lkbGUnO1xuICAgIHRoaXMuYWlUaGlua1RpbWVyID0gMDtcblxuICAgIGlmICghdGhpcy5sdWNreVNpeEVhcm5lZCkge1xuICAgICAgdGhpcy5jdXJyZW50UGxheWVySWR4ID0gKHRoaXMuY3VycmVudFBsYXllcklkeCArIDEpICUgdGhpcy5wbGF5ZXJzLmxlbmd0aDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5sdWNreVNpeEVhcm5lZCA9IGZhbHNlO1xuICAgIH1cblxuICAgIHRoaXMudWkub25QbGF5ZXJzQ2hhbmdlZCh0aGlzLnBsYXllcnMsIHRoaXMuY3VycmVudFBsYXllcklkeCk7XG4gICAgdGhpcy51cGRhdGVUdXJuUHJvbXB0KCk7XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJWaWN0b3J5KHdpbm5lcjogUGxheWVyKTogdm9pZCB7XG4gICAgdGhpcy53aW5uZXIgPSB3aW5uZXI7XG4gICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIHRoaXMucGhhc2UgPSAnaWRsZSc7XG4gICAgdGhpcy5yZXNldENhbWVyYVRhcmdldCgpO1xuICAgIHRoaXMuc291bmQucGxheSgndmljdG9yeScpO1xuICAgIHRoaXMuc3Bhd25Db25mZXR0aUJ1cnN0KDg1KTtcbiAgICB0aGlzLnVpLm9uU2NyZWVuQ2hhbmdlZCgnZ2FtZW92ZXInLCB3aW5uZXIpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVUdXJuUHJvbXB0KCk6IHZvaWQge1xuICAgIGNvbnN0IHAgPSB0aGlzLnBsYXllcnNbdGhpcy5jdXJyZW50UGxheWVySWR4XTtcbiAgICBpZiAoIXApIHJldHVybjtcbiAgICBpZiAocC5pc0FJKSB7XG4gICAgICB0aGlzLnVpLm9uVHVyblN0YXR1cyhgJHtwLm5hbWV9IHRoaW5raW5nLi4uYCwgZmFsc2UsICdCT1QgVFVSTicpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnVpLm9uVHVyblN0YXR1cyhgJHtwLm5hbWV9J3MgVHVybmAsIHRydWUsICdST0xMIERJQ0UnKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNob3dUb2FzdCh0ZXh0OiBzdHJpbmcsIGR1cmF0aW9uID0gMS42KTogdm9pZCB7XG4gICAgdGhpcy50b2FzdFRpbWVyID0gZHVyYXRpb247XG4gICAgdGhpcy51aS5vblRvYXN0KHRleHQpO1xuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyU2hha2UoaW50ZW5zaXR5OiBudW1iZXIsIGR1cmF0aW9uOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnNoYWtlSW50ZW5zaXR5ID0gaW50ZW5zaXR5O1xuICAgIHRoaXMuc2hha2VUaW1lciA9IGR1cmF0aW9uO1xuICB9XG5cbiAgcHJpdmF0ZSByZXNldENhbWVyYUltbWVkaWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmNhbWVyYVpvb20gPSAxO1xuICAgIHRoaXMudGFyZ2V0Wm9vbSA9IDE7XG4gICAgdGhpcy5jYW1lcmFGb2N1c1ggPSB0aGlzLmxheW91dC5jYW52YXNXIC8gMjtcbiAgICB0aGlzLmNhbWVyYUZvY3VzWSA9IHRoaXMubGF5b3V0LmNhbnZhc0ggLyAyO1xuICAgIHRoaXMudGFyZ2V0Rm9jdXNYID0gdGhpcy5jYW1lcmFGb2N1c1g7XG4gICAgdGhpcy50YXJnZXRGb2N1c1kgPSB0aGlzLmNhbWVyYUZvY3VzWTtcbiAgfVxuXG4gIHByaXZhdGUgcmVzZXRDYW1lcmFUYXJnZXQoKTogdm9pZCB7XG4gICAgdGhpcy50YXJnZXRab29tID0gMTtcbiAgICB0aGlzLnRhcmdldEZvY3VzWCA9IHRoaXMubGF5b3V0LmNhbnZhc1cgLyAyO1xuICAgIHRoaXMudGFyZ2V0Rm9jdXNZID0gdGhpcy5sYXlvdXQuY2FudmFzSCAvIDI7XG4gIH1cblxuICBwcml2YXRlIHN5bmNBbGxQbGF5ZXJQb3NpdGlvbnMoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGxheWVycykge1xuICAgICAgY29uc3QgcHQgPSBzcXVhcmVUb0NlbnRlcihwLnBvc2l0aW9uLCB0aGlzLmxheW91dCk7XG4gICAgICBwLnZpc3VhbFggPSBwdC54O1xuICAgICAgcC52aXN1YWxZID0gcHQueTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduU3BhcmtsZXMoeDogbnVtYmVyLCB5OiBudW1iZXIsIGNvdW50OiBudW1iZXIsIGNvbG9yOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZ2xlID0gTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyO1xuICAgICAgY29uc3Qgc3BlZWQgPSAzNSArIE1hdGgucmFuZG9tKCkgKiAxMTU7XG4gICAgICBjb25zdCBsaWZlID0gMC40NSArIE1hdGgucmFuZG9tKCkgKiAwLjQ1O1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHgsXG4gICAgICAgIHksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmdsZSkgKiBzcGVlZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZ2xlKSAqIHNwZWVkIC0gMjAsXG4gICAgICAgIHNpemU6IDQgKyBNYXRoLnJhbmRvbSgpICogNSxcbiAgICAgICAgY29sb3I6IGkgJSAzID09PSAwID8gJyNGRkZGRkYnIDogY29sb3IsXG4gICAgICAgIGFscGhhOiAxLFxuICAgICAgICBsaWZlLFxuICAgICAgICBtYXhMaWZlOiBsaWZlLFxuICAgICAgICBzaGFwZTogJ3NwYXJrbGUnLFxuICAgICAgICByb3RhdGlvbjogTWF0aC5yYW5kb20oKSAqIE1hdGguUEksXG4gICAgICAgIHZSb3Q6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDgsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduQ29uZmV0dGlCdXJzdChjb3VudDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY29sb3JzID0gWycjRjVEMDYxJywgJyNGRkU4OUEnLCAnIzM4RThGRicsICcjRkY0RDdEJywgJyNCMzZCRkYnLCAnIzUyRDE3QSddO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgbGlmZSA9IDIuMiArIE1hdGgucmFuZG9tKCkgKiAxLjg7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeDogTWF0aC5yYW5kb20oKSAqIHRoaXMubGF5b3V0LmNhbnZhc1csXG4gICAgICAgIHk6IC0xMiAtIE1hdGgucmFuZG9tKCkgKiA0MCxcbiAgICAgICAgdng6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDkwLFxuICAgICAgICB2eTogODUgKyBNYXRoLnJhbmRvbSgpICogMTQwLFxuICAgICAgICBzaXplOiA2ICsgTWF0aC5yYW5kb20oKSAqIDYsXG4gICAgICAgIGNvbG9yOiBjb2xvcnNbaSAlIGNvbG9ycy5sZW5ndGhdLFxuICAgICAgICBhbHBoYTogMSxcbiAgICAgICAgbGlmZSxcbiAgICAgICAgbWF4TGlmZTogbGlmZSxcbiAgICAgICAgc2hhcGU6ICdjb25mZXR0aScsXG4gICAgICAgIHJvdGF0aW9uOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICAgIHZSb3Q6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDEwLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVQYXJ0aWNsZXMoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnBhcnRpY2xlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMucGFydGljbGVzW2ldO1xuICAgICAgcC5saWZlIC09IGR0O1xuICAgICAgaWYgKHAubGlmZSA8PSAwKSB7XG4gICAgICAgIHRoaXMucGFydGljbGVzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICBwLnggKz0gcC52eCAqIGR0O1xuICAgICAgcC55ICs9IHAudnkgKiBkdDtcbiAgICAgIHAucm90YXRpb24gKz0gcC52Um90ICogZHQ7XG4gICAgICBpZiAocC5zaGFwZSA9PT0gJ2NvbmZldHRpJykge1xuICAgICAgICBwLnZ4ICs9IE1hdGguc2luKHRoaXMudGltZSAqIDUgKyBpKSAqIDEyICogZHQ7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBwLnZ5ICs9IDEyMCAqIGR0O1xuICAgICAgfVxuICAgICAgcC5hbHBoYSA9IE1hdGgubWluKDEsIHAubGlmZSAvIChwLm1heExpZmUgKiAwLjQpKTtcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQge1xuICBCT0FSRF9DT0xTLFxuICBCT0FSRF9ST1dTLFxuICBMQURERVJTLFxuICBTTkFLRVMsXG4gIHNhbXBsZVNuYWtlU3BpbmUsXG4gIHNxdWFyZVRvQ2VudGVyLFxuICBzcXVhcmVUb0dyaWQsXG59IGZyb20gJy4vY29uZmlnJztcbmltcG9ydCB0eXBlIHtcbiAgQm9hcmRMYXlvdXQsXG4gIExhZGRlckxpZnRTdGF0ZSxcbiAgUGFydGljbGUsXG4gIFBsYXllcixcbiAgUG9pbnQsXG4gIFNuYWtlRGVmLFxuICBTbmFrZUVhdFN0YXRlLFxufSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBSZW5kZXJDb250ZXh0U3RhdGUge1xuICBsYXlvdXQ6IEJvYXJkTGF5b3V0O1xuICBwbGF5ZXJzOiBQbGF5ZXJbXTtcbiAgY3VycmVudFBsYXllcklkeDogbnVtYmVyO1xuICB0aW1lOiBudW1iZXI7XG4gIGNhbWVyYVpvb206IG51bWJlcjtcbiAgY2FtZXJhRm9jdXNYOiBudW1iZXI7XG4gIGNhbWVyYUZvY3VzWTogbnVtYmVyO1xuICBzaGFrZVg6IG51bWJlcjtcbiAgc2hha2VZOiBudW1iZXI7XG4gIHNuYWtlRWF0OiBTbmFrZUVhdFN0YXRlIHwgbnVsbDtcbiAgbGFkZGVyTGlmdDogTGFkZGVyTGlmdFN0YXRlIHwgbnVsbDtcbiAgcGFydGljbGVzOiBQYXJ0aWNsZVtdO1xuICBoaWdobGlnaHRTcXVhcmU6IG51bWJlciB8IG51bGw7XG59XG5cbmV4cG9ydCBjbGFzcyBCb2FyZFJlbmRlcmVyIHtcbiAgcHJpdmF0ZSBzbmFrZUltYWdlcyA9IG5ldyBNYXA8c3RyaW5nLCBIVE1MSW1hZ2VFbGVtZW50PigpO1xuXG4gIGFzeW5jIGxvYWRJbWFnZXMoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBTTkFLRVMubWFwKFxuICAgICAgICAocykgPT5cbiAgICAgICAgICBuZXcgUHJvbWlzZTx2b2lkPigocmVzb2x2ZSkgPT4ge1xuICAgICAgICAgICAgY29uc3QgaW1nID0gbmV3IEltYWdlKCk7XG4gICAgICAgICAgICBpbWcub25sb2FkID0gKCkgPT4ge1xuICAgICAgICAgICAgICB0aGlzLnNuYWtlSW1hZ2VzLnNldChzLmlkLCBpbWcpO1xuICAgICAgICAgICAgICByZXNvbHZlKCk7XG4gICAgICAgICAgICB9O1xuICAgICAgICAgICAgaW1nLm9uZXJyb3IgPSAoKSA9PiByZXNvbHZlKCk7XG4gICAgICAgICAgICBpbWcuc3JjID0gcy5pbWFnZVBhdGg7XG4gICAgICAgICAgfSlcbiAgICAgIClcbiAgICApO1xuICB9XG5cbiAgcmVuZGVyKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzdGF0ZTogUmVuZGVyQ29udGV4dFN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgeyBsYXlvdXQsIHRpbWUsIGNhbWVyYVpvb20sIGNhbWVyYUZvY3VzWCwgY2FtZXJhRm9jdXNZLCBzaGFrZVgsIHNoYWtlWSB9ID0gc3RhdGU7XG4gICAgY29uc3QgeyBjYW52YXNXLCBjYW52YXNIIH0gPSBsYXlvdXQ7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5jbGVhclJlY3QoMCwgMCwgY2FudmFzVywgY2FudmFzSCk7XG5cbiAgICAvLyBBcHBseSBjYW1lcmEgem9vbSAmIGZvY3VzICsgc2NyZWVuIHNoYWtlXG4gICAgY29uc3QgY3ggPSBjYW52YXNXIC8gMjtcbiAgICBjb25zdCBjeSA9IGNhbnZhc0ggLyAyO1xuICAgIGN0eC50cmFuc2xhdGUoY3ggKyBzaGFrZVgsIGN5ICsgc2hha2VZKTtcbiAgICBjdHguc2NhbGUoY2FtZXJhWm9vbSwgY2FtZXJhWm9vbSk7XG4gICAgY3R4LnRyYW5zbGF0ZSgtY2FtZXJhRm9jdXNYLCAtY2FtZXJhRm9jdXNZKTtcblxuICAgIHRoaXMuZHJhd0JvYXJkQmFzZShjdHgsIGxheW91dCwgdGltZSwgc3RhdGUuaGlnaGxpZ2h0U3F1YXJlKTtcbiAgICB0aGlzLmRyYXdMYWRkZXJzKGN0eCwgbGF5b3V0LCB0aW1lKTtcblxuICAgIC8vIERyYXcgbm9uLWFjdGl2ZSBzbmFrZXMgKGJvZGllcyArIGhlYWRzKSBmaXJzdCBzbyBzcG90bGlnaHQgZGltcyB0aGVtIGNsZWFubHlcbiAgICBjb25zdCBhY3RpdmVTbmFrZUlkID0gc3RhdGUuc25ha2VFYXQ/LnNuYWtlLmlkID8/IG51bGw7XG4gICAgZm9yIChjb25zdCBzbmFrZSBvZiBTTkFLRVMpIHtcbiAgICAgIGlmIChzbmFrZS5pZCAhPT0gYWN0aXZlU25ha2VJZCkge1xuICAgICAgICB0aGlzLmRyYXdTbmFrZUJvZHkoY3R4LCBzbmFrZSwgbGF5b3V0LCB0aW1lLCBudWxsLCBudWxsKTtcbiAgICAgIH1cbiAgICB9XG4gICAgZm9yIChjb25zdCBzbmFrZSBvZiBTTkFLRVMpIHtcbiAgICAgIGlmIChzbmFrZS5pZCAhPT0gYWN0aXZlU25ha2VJZCkge1xuICAgICAgICB0aGlzLmRyYXdTbmFrZUhlYWQoY3R4LCBzbmFrZSwgbGF5b3V0LCB0aW1lLCBudWxsKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBTcG90bGlnaHQgZGltIHdoZW4gYSBzbmFrZSBpcyBhY3RpdmVseSBlYXRpbmcgYSBwbGF5ZXJcbiAgICBpZiAoc3RhdGUuc25ha2VFYXQpIHtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoNiwgNiwgMTAsIDAuNTYpJztcbiAgICAgIGN0eC5maWxsUmVjdCgtY2FudmFzVywgLWNhbnZhc0gsIGNhbnZhc1cgKiAzLCBjYW52YXNIICogMyk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgICBjb25zdCB2aWN0aW0gPSBzdGF0ZS5wbGF5ZXJzW3N0YXRlLnNuYWtlRWF0LnBsYXllcklkeF07XG4gICAgICB0aGlzLmRyYXdTbmFrZUJvZHkoY3R4LCBzdGF0ZS5zbmFrZUVhdC5zbmFrZSwgbGF5b3V0LCB0aW1lLCBzdGF0ZS5zbmFrZUVhdCwgdmljdGltKTtcbiAgICB9XG5cbiAgICAvLyBEcmF3IHNoaW1tZXJpbmcgZ29sZCBNYWdpYyBDYXJwZXQgbGlmdCBiZW5lYXRoIGNsaW1iaW5nIHBsYXllclxuICAgIGlmIChzdGF0ZS5sYWRkZXJMaWZ0KSB7XG4gICAgICB0aGlzLmRyYXdNYWdpY0NhcnBldChjdHgsIHN0YXRlLmxhZGRlckxpZnQsIGxheW91dCwgdGltZSk7XG4gICAgfVxuXG4gICAgLy8gRHJhdyBwbGF5ZXIgdG9rZW5zXG4gICAgdGhpcy5kcmF3UGxheWVycyhjdHgsIHN0YXRlKTtcblxuICAgIC8vIERyYXcgYWN0aXZlIGVhdGluZyBzbmFrZSBoZWFkIE9OIFRPUCBvZiBzaHJpbmtpbmcgcGxheWVyIGR1cmluZyBjaG9tcCBzbyBwbGF5ZXIgZ29lcyBJTlRPIG1vdXRoXG4gICAgaWYgKHN0YXRlLnNuYWtlRWF0KSB7XG4gICAgICB0aGlzLmRyYXdTbmFrZUhlYWQoY3R4LCBzdGF0ZS5zbmFrZUVhdC5zbmFrZSwgbGF5b3V0LCB0aW1lLCBzdGF0ZS5zbmFrZUVhdCk7XG4gICAgfVxuXG4gICAgLy8gRHJhdyB3b3JsZC1zcGFjZSBwYXJ0aWNsZXNcbiAgICB0aGlzLmRyYXdQYXJ0aWNsZXMoY3R4LCBzdGF0ZS5wYXJ0aWNsZXMsIGZhbHNlKTtcblxuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBEcmF3IHNjcmVlbi1zcGFjZSBjb25mZXR0aSBwYXJ0aWNsZXMgKHVuYWZmZWN0ZWQgYnkgY2FtZXJhIHpvb20pXG4gICAgdGhpcy5kcmF3UGFydGljbGVzKGN0eCwgc3RhdGUucGFydGljbGVzLCB0cnVlKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0JvYXJkQmFzZShcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBsYXlvdXQ6IEJvYXJkTGF5b3V0LFxuICAgIHRpbWU6IG51bWJlcixcbiAgICBoaWdobGlnaHRTcXVhcmU6IG51bWJlciB8IG51bGxcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgeyBib2FyZFgsIGJvYXJkWSwgYm9hcmRXLCBib2FyZEgsIGNlbGxXLCBjZWxsSCB9ID0gbGF5b3V0O1xuICAgIGNvbnN0IGZvbnRGYW1pbHkgPSAnXCJNb250c2VycmF0XCIsIFwiQ2VudHVyeSBHb3RoaWNcIiwgXCJBdmVuaXIgTmV4dFwiLCBzeXN0ZW0tdWksIHNhbnMtc2VyaWYnO1xuXG4gICAgLy8gT3V0ZXIgc2hpbnkgbWV0YWxsaWMgZ29sZGVuIGZyYW1lIHdpdGggbXVsdGktc3RvcCBsdXN0cmUsIGJldmVscywgYW5kIHdhcm0gc3BlY3VsYXIgZ2xvd1xuICAgIGNvbnN0IGZyYW1lUGFkID0gTWF0aC5tYXgoOSwgTWF0aC5taW4oY2VsbFcsIGNlbGxIKSAqIDAuMTkpO1xuICAgIGNvbnN0IGZ4ID0gYm9hcmRYIC0gZnJhbWVQYWQ7XG4gICAgY29uc3QgZnkgPSBib2FyZFkgLSBmcmFtZVBhZDtcbiAgICBjb25zdCBmdyA9IGJvYXJkVyArIGZyYW1lUGFkICogMjtcbiAgICBjb25zdCBmaCA9IGJvYXJkSCArIGZyYW1lUGFkICogMjtcbiAgICBjb25zdCBvdXRlclJhZGl1cyA9IDE0O1xuXG4gICAgLy8gMS4gU29mdCB3YXJtIGdvbGRlbiBzcGVjdWxhciBhbWJpZW50IGdsb3dcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zaGFkb3dDb2xvciA9ICdyZ2JhKDI0NSwgMjA4LCA5NywgMC40MiknO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gMjg7XG4gICAgY3R4LnNoYWRvd09mZnNldFkgPSAwO1xuICAgIHRoaXMucm91bmRSZWN0KGN0eCwgZngsIGZ5LCBmdywgZmgsIG91dGVyUmFkaXVzKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNDOTlCMkUnO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIDIuIEdyb3VuZGVkIGRyb3Agc2hhZG93ICsgcmljaCA3LXN0b3AgbWV0YWxsaWMgZ29sZCBncmFkaWVudCBib2R5XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc2hhZG93Q29sb3IgPSAncmdiYSgwLCAwLCAwLCAwLjgyKSc7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSAyNDtcbiAgICBjdHguc2hhZG93T2Zmc2V0WSA9IDEwO1xuXG4gICAgY29uc3QgZnJhbWVHcmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KGZ4LCBmeSwgZnggKyBmdywgZnkgKyBmaCk7XG4gICAgZnJhbWVHcmFkLmFkZENvbG9yU3RvcCgwLjAsICcjRkZGNUM0Jyk7XG4gICAgZnJhbWVHcmFkLmFkZENvbG9yU3RvcCgwLjE0LCAnI0U4QzA0RicpO1xuICAgIGZyYW1lR3JhZC5hZGRDb2xvclN0b3AoMC4zMiwgJyM5RTczMTgnKTtcbiAgICBmcmFtZUdyYWQuYWRkQ29sb3JTdG9wKDAuNSwgJyNGRkY4RDYnKTtcbiAgICBmcmFtZUdyYWQuYWRkQ29sb3JTdG9wKDAuNjgsICcjQzk5NzI4Jyk7XG4gICAgZnJhbWVHcmFkLmFkZENvbG9yU3RvcCgwLjg2LCAnIzdFNUEwRicpO1xuICAgIGZyYW1lR3JhZC5hZGRDb2xvclN0b3AoMS4wLCAnI0Y2RDc3OCcpO1xuICAgIHRoaXMucm91bmRSZWN0KGN0eCwgZngsIGZ5LCBmdywgZmgsIG91dGVyUmFkaXVzKTtcbiAgICBjdHguZmlsbFN0eWxlID0gZnJhbWVHcmFkO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIDMuIFN1YnRsZSBtb3Zpbmcgc3BlY3VsYXIgc2hlZW4gYWNyb3NzIHRoZSBtZXRhbGxpYyBib3JkZXJcbiAgICBjdHguc2F2ZSgpO1xuICAgIHRoaXMucm91bmRSZWN0KGN0eCwgZngsIGZ5LCBmdywgZmgsIG91dGVyUmFkaXVzKTtcbiAgICBjdHguY2xpcCgpO1xuICAgIGNvbnN0IHNoZWVuUG9zID0gKChNYXRoLnNpbih0aW1lICogMC41NSkgKyAxKSAqIDAuNSkgKiAoZncgKyBmaCkgLSBmaCAqIDAuNTtcbiAgICBjb25zdCBzaGVlbkdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoXG4gICAgICBmeCArIHNoZWVuUG9zIC0gODAsXG4gICAgICBmeSxcbiAgICAgIGZ4ICsgc2hlZW5Qb3MgKyA4MCxcbiAgICAgIGZ5ICsgZmggKiAwLjY1XG4gICAgKTtcbiAgICBzaGVlbkdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDI1NSwgMjUwLCAyMjAsIDApJyk7XG4gICAgc2hlZW5HcmFkLmFkZENvbG9yU3RvcCgwLjUsICdyZ2JhKDI1NSwgMjUyLCAyMzIsIDAuMzYpJyk7XG4gICAgc2hlZW5HcmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgyNTUsIDI1MCwgMjIwLCAwKScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBzaGVlbkdyYWQ7XG4gICAgY3R4LmZpbGxSZWN0KGZ4LCBmeSwgZncsIGZoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gNC4gQ3Jpc3Agb3V0ZXIgYnJpZ2h0IHNwZWN1bGFyIGJldmVsICYgaW5uZXIgbWV0YWxsaWMgZ3Jvb3ZlXG4gICAgY3R4LnNhdmUoKTtcbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIGZ4ICsgMSwgZnkgKyAxLCBmdyAtIDIsIGZoIC0gMiwgb3V0ZXJSYWRpdXMgLSAxKTtcbiAgICBjb25zdCBiZXZlbEdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoZngsIGZ5LCBmeCArIGZ3LCBmeSArIGZoKTtcbiAgICBiZXZlbEdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDI1NSwgMjUyLCAyMzAsIDAuOTIpJyk7XG4gICAgYmV2ZWxHcmFkLmFkZENvbG9yU3RvcCgwLjQ1LCAncmdiYSgyNDUsIDIwOCwgOTcsIDAuNDUpJyk7XG4gICAgYmV2ZWxHcmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSg5MiwgNjIsIDEwLCAwLjg1KScpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGJldmVsR3JhZDtcbiAgICBjdHgubGluZVdpZHRoID0gMS44O1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFJlY2Vzc2VkIG9ic2lkaWFuIGlubGF5IGNoYW5uZWxcbiAgICBjb25zdCBpbmxheVBhZCA9IE1hdGgubWF4KDMsIGZyYW1lUGFkICogMC4zNik7XG4gICAgdGhpcy5yb3VuZFJlY3QoXG4gICAgICBjdHgsXG4gICAgICBib2FyZFggLSBpbmxheVBhZCxcbiAgICAgIGJvYXJkWSAtIGlubGF5UGFkLFxuICAgICAgYm9hcmRXICsgaW5sYXlQYWQgKiAyLFxuICAgICAgYm9hcmRIICsgaW5sYXlQYWQgKiAyLFxuICAgICAgOVxuICAgICk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMDkwOTBEJztcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gSW5uZXIgYnJpZ2h0IGdvbGQgaGFpcmxpbmUgZmlsbGV0IGZyYW1pbmcgdGhlIHRpbGVzXG4gICAgdGhpcy5yb3VuZFJlY3QoY3R4LCBib2FyZFggLSAxLjUsIGJvYXJkWSAtIDEuNSwgYm9hcmRXICsgMywgYm9hcmRIICsgMywgNyk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjU1LCAyMzIsIDE0OCwgMC43MiknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjI7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICBjb25zdCBzbmFrZUhlYWRTZXQgPSBuZXcgU2V0KFNOQUtFUy5tYXAoKHMpID0+IHMuaGVhZCkpO1xuICAgIGNvbnN0IGxhZGRlclN0YXJ0U2V0ID0gbmV3IFNldChMQURERVJTLm1hcCgobCkgPT4gbC5mcm9tKSk7XG5cbiAgICAvLyBEcmF3IGFsbCA1MCBzcXVhcmVzIGluIGFsdGVybmF0aW5nIEdvbGQgKG9kZDogMSwgMywgNS4uLikgYW5kIEJsYWNrIChldmVuOiAyLCA0LCA2Li4uKVxuICAgIGZvciAobGV0IHNxID0gMTsgc3EgPD0gNTA7IHNxKyspIHtcbiAgICAgIGNvbnN0IHsgcm93LCBjb2wgfSA9IHNxdWFyZVRvR3JpZChzcSk7XG4gICAgICBjb25zdCB2aXN1YWxSb3cgPSBCT0FSRF9ST1dTIC0gMSAtIHJvdztcbiAgICAgIGNvbnN0IHggPSBib2FyZFggKyBjb2wgKiBjZWxsVztcbiAgICAgIGNvbnN0IHkgPSBib2FyZFkgKyB2aXN1YWxSb3cgKiBjZWxsSDtcbiAgICAgIGNvbnN0IGlzR29sZFRpbGUgPSBzcSAlIDIgPT09IDE7XG5cbiAgICAgIC8vIFRpbGUgZmlsbFxuICAgICAgaWYgKHNxID09PSA1MCkge1xuICAgICAgICAvLyBTcXVhcmUgNTAgKGV2ZW4gLT4gbHV4dXJ5IGJsYWNrIHdpdGggc3VidGxlIHJveWFsIGdvbGRlbiByYWRpYWwgZ2xvdylcbiAgICAgICAgY29uc3QgZyA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChcbiAgICAgICAgICB4ICsgY2VsbFcgKiAwLjUsXG4gICAgICAgICAgeSArIGNlbGxIICogMC41LFxuICAgICAgICAgIDIsXG4gICAgICAgICAgeCArIGNlbGxXICogMC41LFxuICAgICAgICAgIHkgKyBjZWxsSCAqIDAuNSxcbiAgICAgICAgICBNYXRoLm1heChjZWxsVywgY2VsbEgpICogMC43OFxuICAgICAgICApO1xuICAgICAgICBnLmFkZENvbG9yU3RvcCgwLCAnIzNEMkYwRScpO1xuICAgICAgICBnLmFkZENvbG9yU3RvcCgwLjY1LCAnIzE5MTQwQScpO1xuICAgICAgICBnLmFkZENvbG9yU3RvcCgxLCAnIzBFMEUxMicpO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gZztcbiAgICAgIH0gZWxzZSBpZiAoaXNHb2xkVGlsZSkge1xuICAgICAgICAvLyBCcnVzaGVkIHdhcm0gbWV0YWxsaWMgZ29sZCB0aWxlXG4gICAgICAgIGNvbnN0IGcgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoeCwgeSwgeCArIGNlbGxXLCB5ICsgY2VsbEgpO1xuICAgICAgICBnLmFkZENvbG9yU3RvcCgwLCAnI0U2QzQ2MCcpO1xuICAgICAgICBnLmFkZENvbG9yU3RvcCgwLjUsICcjQ0NBMDM0Jyk7XG4gICAgICAgIGcuYWRkQ29sb3JTdG9wKDEsICcjQjM4NTIwJyk7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBnO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gU2xlZWsgbWF0dGUgb2JzaWRpYW4gYmxhY2sgdGlsZVxuICAgICAgICBjb25zdCBnID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KHgsIHksIHggKyBjZWxsVywgeSArIGNlbGxIKTtcbiAgICAgICAgZy5hZGRDb2xvclN0b3AoMCwgJyMxODE4MUYnKTtcbiAgICAgICAgZy5hZGRDb2xvclN0b3AoMSwgJyMwRDBEMTInKTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IGc7XG4gICAgICB9XG4gICAgICBjdHguZmlsbFJlY3QoeCArIDAuNiwgeSArIDAuNiwgY2VsbFcgLSAxLjIsIGNlbGxIIC0gMS4yKTtcblxuICAgICAgLy8gU3VidGxlIHNhdGluIHRvcC1sZWZ0IHNoZWVuIG9uIGdvbGQgdGlsZXNcbiAgICAgIGlmIChpc0dvbGRUaWxlKSB7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyNTUsIDI0OCwgMjEyLCAwLjE0KSc7XG4gICAgICAgIGN0eC5maWxsUmVjdCh4ICsgMSwgeSArIDEsIGNlbGxXIC0gMiwgTWF0aC5tYXgoMiwgY2VsbEggKiAwLjE0KSk7XG4gICAgICB9XG5cbiAgICAgIC8vIENyaXNwIGlubmVyIHRpbGUgYm9yZGVyXG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPVxuICAgICAgICBzcSA9PT0gNTBcbiAgICAgICAgICA/ICcjRjZENzc4J1xuICAgICAgICAgIDogaGlnaGxpZ2h0U3F1YXJlID09PSBzcVxuICAgICAgICAgICAgPyAnI0ZGRjVDNCdcbiAgICAgICAgICAgIDogaXNHb2xkVGlsZVxuICAgICAgICAgICAgICA/ICdyZ2JhKDcyLCA1MCwgOCwgMC4zMiknXG4gICAgICAgICAgICAgIDogJ3JnYmEoMjEyLCAxNzUsIDU1LCAwLjI0KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gc3EgPT09IDUwIHx8IGhpZ2hsaWdodFNxdWFyZSA9PT0gc3EgPyAyIDogMC44NTtcbiAgICAgIGN0eC5zdHJva2VSZWN0KHggKyAxLCB5ICsgMSwgY2VsbFcgLSAyLCBjZWxsSCAtIDIpO1xuXG4gICAgICAvLyBTcGVjaWFsIHRpbGUgYXVyYSAoc3VidGxlICYgYWVzdGhldGljKVxuICAgICAgaWYgKGxhZGRlclN0YXJ0U2V0LmhhcyhzcSkpIHtcbiAgICAgICAgY29uc3QgcHVsc2UgPSAwLjEyICsgMC4wNyAqIE1hdGguc2luKHRpbWUgKiAzLjAgKyBzcSk7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBpc0dvbGRUaWxlXG4gICAgICAgICAgPyBgcmdiYSgyNTUsIDI1MCwgMjE1LCAkeyhwdWxzZSAqIDEuNCkudG9GaXhlZCgzKX0pYFxuICAgICAgICAgIDogYHJnYmEoMjQ1LCAyMDgsIDk3LCAke3B1bHNlLnRvRml4ZWQoMyl9KWA7XG4gICAgICAgIGN0eC5maWxsUmVjdCh4ICsgMiwgeSArIDIsIGNlbGxXIC0gNCwgY2VsbEggLSA0KTtcbiAgICAgIH0gZWxzZSBpZiAoc25ha2VIZWFkU2V0LmhhcyhzcSkpIHtcbiAgICAgICAgY29uc3QgcHVsc2UgPSAwLjEgKyAwLjA2ICogTWF0aC5zaW4odGltZSAqIDMuOCArIHNxKTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDIyMCwgNTgsIDU4LCAke3B1bHNlLnRvRml4ZWQoMyl9KWA7XG4gICAgICAgIGN0eC5maWxsUmVjdCh4ICsgMiwgeSArIDIsIGNlbGxXIC0gNCwgY2VsbEggLSA0KTtcbiAgICAgIH1cblxuICAgICAgLy8gU3F1YXJlIG51bWJlciBpbiBjcmlzcCB0b3AtbGVmdCBjb3JuZXIgd2l0aCBoaWdoIGNvbnRyYXN0IG9uIGJvdGggZ29sZCAmIGJsYWNrIHRpbGVzXG4gICAgICBjb25zdCBmb250U2l6ZSA9IE1hdGgubWF4KDkuNSwgTWF0aC5taW4oY2VsbFcsIGNlbGxIKSAqIDAuMjMpO1xuICAgICAgY3R4LmZvbnQgPSBgNzAwICR7Zm9udFNpemV9cHggJHtmb250RmFtaWx5fWA7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICd0b3AnO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9XG4gICAgICAgIHNxID09PSA1MFxuICAgICAgICAgID8gJyNGRkU4OUEnXG4gICAgICAgICAgOiBpc0dvbGRUaWxlXG4gICAgICAgICAgICA/ICcjMTUxMjBBJ1xuICAgICAgICAgICAgOiAnI0YyQ0U2OCc7XG4gICAgICBjdHguZmlsbFRleHQoU3RyaW5nKHNxKSwgeCArIE1hdGgubWF4KDQsIGNlbGxXICogMC4wODUpLCB5ICsgTWF0aC5tYXgoMywgY2VsbEggKiAwLjA4KSk7XG5cbiAgICAgIC8vIFNUQVJUICYgRklOSVNIIGJhZGdlc1xuICAgICAgaWYgKHNxID09PSAxKSB7XG4gICAgICAgIGN0eC5mb250ID0gYDcwMCAke01hdGgubWF4KDgsIGZvbnRTaXplICogMC43Mil9cHggJHtmb250RmFtaWx5fWA7XG4gICAgICAgIGN0eC50ZXh0QWxpZ24gPSAncmlnaHQnO1xuICAgICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ2JvdHRvbSc7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyMCwgMTcsIDEwLCAwLjgyKSc7XG4gICAgICAgIGN0eC5maWxsVGV4dCgnU1RBUlQnLCB4ICsgY2VsbFcgLSA0LCB5ICsgY2VsbEggLSAzKTtcbiAgICAgIH0gZWxzZSBpZiAoc3EgPT09IDUwKSB7XG4gICAgICAgIGNvbnN0IGNyb3duUHVsc2UgPSAwLjg1ICsgMC4xNSAqIE1hdGguc2luKHRpbWUgKiAzLjYpO1xuICAgICAgICBjdHguZm9udCA9IGA3MDAgJHtNYXRoLm1heCg5LjUsIGZvbnRTaXplICogMS4wNSl9cHggJHtmb250RmFtaWx5fWA7XG4gICAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gYHJnYmEoMjU1LCAyMjgsIDEyOCwgJHtjcm93blB1bHNlLnRvRml4ZWQoMil9KWA7XG4gICAgICAgIGN0eC5maWxsVGV4dCgnXHUyNjA1IFdJTicsIHggKyBjZWxsVyAqIDAuNTIsIHkgKyBjZWxsSCAqIDAuNjIpO1xuICAgICAgfVxuXG4gICAgICAvLyBTdWJ0bGUgemlnLXphZyByb3cgZGlyZWN0aW9uIGFycm93c1xuICAgICAgaWYgKHNxID09PSAxMCB8fCBzcSA9PT0gMjAgfHwgc3EgPT09IDMwIHx8IHNxID09PSA0MCkge1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gaXNHb2xkVGlsZSA/ICdyZ2JhKDIwLCAxNywgMTAsIDAuNDIpJyA6ICdyZ2JhKDI0MiwgMjA2LCAxMDQsIDAuMzYpJztcbiAgICAgICAgY3R4LmZvbnQgPSBgNzAwICR7TWF0aC5tYXgoOSwgZm9udFNpemUgKiAwLjg4KX1weCAke2ZvbnRGYW1pbHl9YDtcbiAgICAgICAgY3R4LnRleHRBbGlnbiA9ICdyaWdodCc7XG4gICAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAndG9wJztcbiAgICAgICAgY3R4LmZpbGxUZXh0KCdcdTIxOTEnLCB4ICsgY2VsbFcgLSA0LCB5ICsgMyk7XG4gICAgICB9IGVsc2UgaWYgKHNxICUgMTAgPT09IDUpIHtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IGlzR29sZFRpbGUgPyAncmdiYSgyMCwgMTcsIDEwLCAwLjM2KScgOiAncmdiYSgyNDIsIDIwNiwgMTA0LCAwLjI0KSc7XG4gICAgICAgIGN0eC5mb250ID0gYDcwMCAke01hdGgubWF4KDgsIGZvbnRTaXplICogMC44Mil9cHggJHtmb250RmFtaWx5fWA7XG4gICAgICAgIGN0eC50ZXh0QWxpZ24gPSAncmlnaHQnO1xuICAgICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ2JvdHRvbSc7XG4gICAgICAgIGN0eC5maWxsVGV4dChyb3cgJSAyID09PSAwID8gJ1x1MjE5MicgOiAnXHUyMTkwJywgeCArIGNlbGxXIC0gNCwgeSArIGNlbGxIIC0gMyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3TGFkZGVycyhjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgbGF5b3V0OiBCb2FyZExheW91dCwgdGltZTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgcmFpbEhhbGYgPSBNYXRoLm1heCg2LCBNYXRoLm1pbihsYXlvdXQuY2VsbFcsIGxheW91dC5jZWxsSCkgKiAwLjE2KTtcblxuICAgIGZvciAoY29uc3QgbGFkZGVyIG9mIExBRERFUlMpIHtcbiAgICAgIGNvbnN0IHAwID0gc3F1YXJlVG9DZW50ZXIobGFkZGVyLmZyb20sIGxheW91dCk7XG4gICAgICBjb25zdCBwMSA9IHNxdWFyZVRvQ2VudGVyKGxhZGRlci50bywgbGF5b3V0KTtcbiAgICAgIGNvbnN0IGR4ID0gcDEueCAtIHAwLng7XG4gICAgICBjb25zdCBkeSA9IHAxLnkgLSBwMC55O1xuICAgICAgY29uc3QgbGVuID0gTWF0aC5oeXBvdChkeCwgZHkpIHx8IDE7XG4gICAgICBjb25zdCBueCA9ICgtZHkgLyBsZW4pICogcmFpbEhhbGY7XG4gICAgICBjb25zdCBueSA9IChkeCAvIGxlbikgKiByYWlsSGFsZjtcblxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5saW5lQ2FwID0gJ3JvdW5kJztcblxuICAgICAgLy8gU29mdCBkcm9wIHNoYWRvd1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMCwgMCwgMCwgMC42MiknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IE1hdGgubWF4KDUuNSwgcmFpbEhhbGYgKiAwLjY4KTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8ocDAueCArIG54ICsgMiwgcDAueSArIG55ICsgNCk7XG4gICAgICBjdHgubGluZVRvKHAxLnggKyBueCArIDIsIHAxLnkgKyBueSArIDQpO1xuICAgICAgY3R4Lm1vdmVUbyhwMC54IC0gbnggKyAyLCBwMC55IC0gbnkgKyA0KTtcbiAgICAgIGN0eC5saW5lVG8ocDEueCAtIG54ICsgMiwgcDEueSAtIG55ICsgNCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIEdvbGRlbiBtZXRhbGxpYyBncmFkaWVudCBhbG9uZyBsYWRkZXJcbiAgICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQocDAueCwgcDAueSwgcDEueCwgcDEueSk7XG4gICAgICBjb25zdCBzaGltbWVyID0gMC41ICsgMC41ICogTWF0aC5zaW4odGltZSAqIDIuNSArIGxhZGRlci5mcm9tKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICcjQzg5OTI2Jyk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgwLjMyICsgc2hpbW1lciAqIDAuMjIsICcjRkZGN0M4Jyk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgwLjcsICcjRThCRTQ4Jyk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAnI0ZGRjZDMicpO1xuXG4gICAgICAvLyBSdW5ncyB3aXRoIGRhcmsgb2JzaWRpYW4gb3V0bGluZSBmb3IgY2xlYW4gY29udHJhc3Qgb3ZlciBib3RoIGdvbGQgJiBibGFjayB0aWxlc1xuICAgICAgY29uc3QgcnVuZ0NvdW50ID0gTWF0aC5tYXgoNCwgTWF0aC5mbG9vcihsZW4gLyAoTWF0aC5taW4obGF5b3V0LmNlbGxXLCBsYXlvdXQuY2VsbEgpICogMC4zNCkpKTtcbiAgICAgIGZvciAobGV0IGkgPSAxOyBpIDwgcnVuZ0NvdW50OyBpKyspIHtcbiAgICAgICAgY29uc3QgdCA9IGkgLyBydW5nQ291bnQ7XG4gICAgICAgIGNvbnN0IHJ4ID0gcDAueCArIGR4ICogdDtcbiAgICAgICAgY29uc3QgcnkgPSBwMC55ICsgZHkgKiB0O1xuXG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDEyLCAxMCwgNiwgMC44NSknO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gTWF0aC5tYXgoNC4yLCByYWlsSGFsZiAqIDAuNDgpO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5tb3ZlVG8ocnggKyBueCAqIDAuOTIsIHJ5ICsgbnkgKiAwLjkyKTtcbiAgICAgICAgY3R4LmxpbmVUbyhyeCAtIG54ICogMC45MiwgcnkgLSBueSAqIDAuOTIpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gZ3JhZDtcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IE1hdGgubWF4KDIuNCwgcmFpbEhhbGYgKiAwLjMpO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5tb3ZlVG8ocnggKyBueCAqIDAuOTIsIHJ5ICsgbnkgKiAwLjkyKTtcbiAgICAgICAgY3R4LmxpbmVUbyhyeCAtIG54ICogMC45MiwgcnkgLSBueSAqIDAuOTIpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIFR3aW4gb3V0ZXIgcmFpbHMgd2l0aCBjcmlzcCBkYXJrIGNhc2luZ1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IE1hdGgubWF4KDUuMiwgcmFpbEhhbGYgKiAwLjU4KTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMTIwRTA2JztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8ocDAueCArIG54LCBwMC55ICsgbnkpO1xuICAgICAgY3R4LmxpbmVUbyhwMS54ICsgbngsIHAxLnkgKyBueSk7XG4gICAgICBjdHgubW92ZVRvKHAwLnggLSBueCwgcDAueSAtIG55KTtcbiAgICAgIGN0eC5saW5lVG8ocDEueCAtIG54LCBwMS55IC0gbnkpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBjdHgubGluZVdpZHRoID0gTWF0aC5tYXgoMi42LCByYWlsSGFsZiAqIDAuMzMpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gZ3JhZDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8ocDAueCArIG54LCBwMC55ICsgbnkpO1xuICAgICAgY3R4LmxpbmVUbyhwMS54ICsgbngsIHAxLnkgKyBueSk7XG4gICAgICBjdHgubW92ZVRvKHAwLnggLSBueCwgcDAueSAtIG55KTtcbiAgICAgIGN0eC5saW5lVG8ocDEueCAtIG54LCBwMS55IC0gbnkpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd01hZ2ljQ2FycGV0KFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIGxpZnQ6IExhZGRlckxpZnRTdGF0ZSxcbiAgICBsYXlvdXQ6IEJvYXJkTGF5b3V0LFxuICAgIHRpbWU6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBjb25zdCBlYXNlID0gMSAtIE1hdGgucG93KDEgLSBsaWZ0LnQsIDMpO1xuICAgIGNvbnN0IHggPSBsaWZ0LnN0YXJ0UG9zLnggKyAobGlmdC5lbmRQb3MueCAtIGxpZnQuc3RhcnRQb3MueCkgKiBlYXNlO1xuICAgIGNvbnN0IHkgPSBsaWZ0LnN0YXJ0UG9zLnkgKyAobGlmdC5lbmRQb3MueSAtIGxpZnQuc3RhcnRQb3MueSkgKiBlYXNlICsgODtcbiAgICBjb25zdCB3ID0gTWF0aC5taW4obGF5b3V0LmNlbGxXLCBsYXlvdXQuY2VsbEgpICogMC42MjtcbiAgICBjb25zdCBoID0gdyAqIDAuMzY7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC50cmFuc2xhdGUoeCwgeSArIE1hdGguc2luKHRpbWUgKiAxNikgKiAyLjUpO1xuICAgIGN0eC5zaGFkb3dDb2xvciA9ICdyZ2JhKDI0NSwgMjA4LCA5NywgMC45KSc7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSAxNjtcblxuICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoLXcgLyAyLCAwLCB3IC8gMiwgMCk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJyM5RTczMTYnKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgwLjUsICcjRkZGMkFFJyk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJyM5RTczMTYnKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguZWxsaXBzZSgwLCAwLCB3ICogMC41NSwgaCAqIDAuNiwgMCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI0ZGRjlENic7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1NuYWtlQm9keShcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBzbmFrZTogU25ha2VEZWYsXG4gICAgbGF5b3V0OiBCb2FyZExheW91dCxcbiAgICB0aW1lOiBudW1iZXIsXG4gICAgZWF0U3RhdGU6IFNuYWtlRWF0U3RhdGUgfCBudWxsLFxuICAgIHZpY3RpbTogUGxheWVyIHwgbnVsbFxuICApOiB2b2lkIHtcbiAgICBjb25zdCBiYXNlUmFkaXVzID0gTWF0aC5tYXgoNS41LCBNYXRoLm1pbihsYXlvdXQuY2VsbFcsIGxheW91dC5jZWxsSCkgKiAwLjE0NSk7XG5cbiAgICAvLyBNZWFzdXJlIGFwcHJveGltYXRlIHNwaW5lIGxlbmd0aCBzbyBhbGwgc25ha2VzIChsb25nIGFuZCBzaG9ydCkgc2hhcmUgaWRlbnRpY2FsIHNjYWxlIHNwYWNpbmdcbiAgICBjb25zdCBjb2Fyc2VTYW1wbGVzID0gMzI7XG4gICAgbGV0IHRvdGFsTGVuID0gMDtcbiAgICBsZXQgcHJldlB0ID0gc2FtcGxlU25ha2VTcGluZShzbmFrZSwgbGF5b3V0LCAwKTtcbiAgICBmb3IgKGxldCBpID0gMTsgaSA8PSBjb2Fyc2VTYW1wbGVzOyBpKyspIHtcbiAgICAgIGNvbnN0IHB0ID0gc2FtcGxlU25ha2VTcGluZShzbmFrZSwgbGF5b3V0LCBpIC8gY29hcnNlU2FtcGxlcyk7XG4gICAgICB0b3RhbExlbiArPSBNYXRoLmh5cG90KHB0LnggLSBwcmV2UHQueCwgcHQueSAtIHByZXZQdC55KTtcbiAgICAgIHByZXZQdCA9IHB0O1xuICAgIH1cblxuICAgIGNvbnN0IHN0ZXBTcGFjaW5nID0gTWF0aC5tYXgoMy40LCBiYXNlUmFkaXVzICogMC4zNik7XG4gICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgyNCwgTWF0aC5yb3VuZCh0b3RhbExlbiAvIHN0ZXBTcGFjaW5nKSk7XG4gICAgY29uc3QgcHRzOiBQb2ludFtdID0gW107XG4gICAgY29uc3QgY3VtTGVuOiBudW1iZXJbXSA9IFswXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8PSBzdGVwczsgaSsrKSB7XG4gICAgICBjb25zdCBwdCA9IHNhbXBsZVNuYWtlU3BpbmUoc25ha2UsIGxheW91dCwgaSAvIHN0ZXBzKTtcbiAgICAgIHB0cy5wdXNoKHB0KTtcbiAgICAgIGlmIChpID4gMCkge1xuICAgICAgICBjdW1MZW4ucHVzaChjdW1MZW5baSAtIDFdICsgTWF0aC5oeXBvdChwdC54IC0gcHRzW2kgLSAxXS54LCBwdC55IC0gcHRzW2kgLSAxXS55KSk7XG4gICAgICB9XG4gICAgfVxuICAgIGNvbnN0IGJhbmRQZXJpb2QgPSBiYXNlUmFkaXVzICogMi4wNTtcblxuICAgIGN0eC5zYXZlKCk7XG5cbiAgICAvLyBTdWJ0bGUgc2hhZG93IHVuZGVybmVhdGggc3BpbmVcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgcHRzLmZvckVhY2goKHAsIGlkeCkgPT4gKGlkeCA9PT0gMCA/IGN0eC5tb3ZlVG8ocC54ICsgMiwgcC55ICsgNCkgOiBjdHgubGluZVRvKHAueCArIDIsIHAueSArIDQpKSk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMCwgMCwgMCwgMC41KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IGJhc2VSYWRpdXMgKiAyLjE7XG4gICAgY3R4LmxpbmVDYXAgPSAncm91bmQnO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIERyYXcgc2VnbWVudGVkIG9yZ2FuaWMgc25ha2UgYm9keSBmcm9tIHRhaWwgdG8gaGVhZCBzbyBuZWNrIG92ZXJsYXBzIGNsZWFubHlcbiAgICBmb3IgKGxldCBpID0gc3RlcHM7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCB0ID0gaSAvIHN0ZXBzO1xuICAgICAgY29uc3QgcCA9IHB0c1tpXTtcblxuICAgICAgLy8gVGFwZXIgdG93YXJkIHRhaWwgKHQgLT4gMSksIHNsaWdodGx5IHNsZW5kZXIgbmVhciBuZWNrICh0IC0+IDApXG4gICAgICBsZXQgciA9IGJhc2VSYWRpdXMgKiAoMC45NSAtIHQgKiAwLjYyKTtcbiAgICAgIGlmICh0ID4gMC44OCkge1xuICAgICAgICByICo9IE1hdGgubWF4KDAuMjIsICgxIC0gdCkgLyAwLjEyKTtcbiAgICAgIH1cblxuICAgICAgLy8gVHJhdmVsaW5nIGJ1bGdlIGRpc3RvcnRpb24gZHVyaW5nIHNuYWtlX2J1bGdlIHBoYXNlIVxuICAgICAgbGV0IGJ1bGdlSW50ZW5zaXR5ID0gMDtcbiAgICAgIGlmIChlYXRTdGF0ZSAmJiBlYXRTdGF0ZS5idWxnZVQgPj0gMCAmJiBlYXRTdGF0ZS5idWxnZVQgPD0gMS4wNSkge1xuICAgICAgICBjb25zdCBkaXN0ID0gTWF0aC5hYnModCAtIGVhdFN0YXRlLmJ1bGdlVCk7XG4gICAgICAgIGlmIChkaXN0IDwgMC4xMykge1xuICAgICAgICAgIGJ1bGdlSW50ZW5zaXR5ID0gTWF0aC5jb3MoKGRpc3QgLyAwLjEzKSAqIChNYXRoLlBJIC8gMikpO1xuICAgICAgICAgIGJ1bGdlSW50ZW5zaXR5ID0gYnVsZ2VJbnRlbnNpdHkgKiBidWxnZUludGVuc2l0eTtcbiAgICAgICAgICByICs9IGJhc2VSYWRpdXMgKiAwLjkyICogYnVsZ2VJbnRlbnNpdHk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gU3VidGxlIGxpdmluZyBzbGl0aGVyIHB1bHNlXG4gICAgICBjb25zdCBzbGl0aGVyID0gTWF0aC5zaW4odGltZSAqIDQgLSB0ICogMTApICogMC41O1xuXG4gICAgICAvLyBEYXJrIG91dGxpbmUgY2lyY2xlXG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHAueCwgcC55ICsgc2xpdGhlciwgciArIDEuNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjMEQyMjEyJztcbiAgICAgIGN0eC5maWxsKCk7XG5cbiAgICAgIC8vIE1haW4gc2NhbHkgYm9keSBjaXJjbGUgd2l0aCBjb25zaXN0ZW50IGFyYy1sZW5ndGgtc3BhY2VkIGdvbGQgYmFuZHMgYWNyb3NzIGFsbCBzbmFrZXNcbiAgICAgIGNvbnN0IGlzR29sZEJhbmQgPSAoY3VtTGVuW2ldICUgYmFuZFBlcmlvZCkgPCBiYW5kUGVyaW9kICogMC4zMjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocC54LCBwLnkgKyBzbGl0aGVyLCByLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbFN0eWxlID0gaXNHb2xkQmFuZCA/IHNuYWtlLmJvZHlTZWNvbmRhcnkgOiBzbmFrZS5ib2R5UHJpbWFyeTtcbiAgICAgIGN0eC5maWxsKCk7XG5cbiAgICAgIC8vIFdhcm0gYmVsbHkgLyBoaWdobGlnaHQgc3RyaXBlXG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHAueCAtIHIgKiAwLjIyLCBwLnkgKyBzbGl0aGVyIC0gciAqIDAuMjIsIHIgKiAwLjQ0LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbFN0eWxlID0gc25ha2UuYmVsbHlDb2xvcjtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuNTU7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMTtcblxuICAgICAgLy8gR2xvd2luZyBidWxnZSBhdXJhIHdoZW4gc3dhbGxvd2VkIHBsYXllciBzbGlkZXMgdGhyb3VnaFxuICAgICAgaWYgKGJ1bGdlSW50ZW5zaXR5ID4gMC4yNSAmJiB2aWN0aW0pIHtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKHAueCwgcC55ICsgc2xpdGhlciwgciAqIDAuNzIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IHZpY3RpbS5jb2xvcjtcbiAgICAgICAgY3R4Lmdsb2JhbEFscGhhID0gYnVsZ2VJbnRlbnNpdHkgKiAwLjU1O1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgICBjdHguZ2xvYmFsQWxwaGEgPSAxO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFRhaWwgbWFya2VyIHJpbmcgb24gdGFpbCBzcXVhcmVcbiAgICBjb25zdCB0YWlsUHQgPSBwdHNbc3RlcHNdO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKHRhaWxQdC54LCB0YWlsUHQueSwgTWF0aC5tYXgoNCwgYmFzZVJhZGl1cyAqIDAuNTUpLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjQ1LCAyMDgsIDk3LCAwLjU1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U25ha2VIZWFkKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHNuYWtlOiBTbmFrZURlZixcbiAgICBsYXlvdXQ6IEJvYXJkTGF5b3V0LFxuICAgIHRpbWU6IG51bWJlcixcbiAgICBlYXRTdGF0ZTogU25ha2VFYXRTdGF0ZSB8IG51bGxcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgaGVhZFB0ID0gc3F1YXJlVG9DZW50ZXIoc25ha2UuaGVhZCwgbGF5b3V0KTtcbiAgICBjb25zdCBpbWcgPSB0aGlzLnNuYWtlSW1hZ2VzLmdldChzbmFrZS5pZCk7XG4gICAgY29uc3QgdW5pdCA9IE1hdGgubWluKGxheW91dC5jZWxsVywgbGF5b3V0LmNlbGxIKTtcbiAgICBjb25zdCBpc0FjdGl2ZSA9IEJvb2xlYW4oZWF0U3RhdGUpO1xuXG4gICAgY29uc3QgaWRsZUJvYiA9IE1hdGguc2luKHRpbWUgKiAyLjYgKyBzbmFrZS5oZWFkKSAqIDIuMjtcbiAgICBjb25zdCBzY2FsZSA9IGlzQWN0aXZlID8gZWF0U3RhdGUhLmhlYWRTY2FsZSA6IDEuMDtcbiAgICBjb25zdCBveCA9IGlzQWN0aXZlID8gZWF0U3RhdGUhLmhlYWRPZmZzZXRYIDogMDtcbiAgICBjb25zdCBveSA9IGlzQWN0aXZlID8gZWF0U3RhdGUhLmhlYWRPZmZzZXRZIDogMDtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnRyYW5zbGF0ZShoZWFkUHQueCArIG94LCBoZWFkUHQueSArIG95ICsgaWRsZUJvYik7XG4gICAgY3R4LnNjYWxlKHNjYWxlLCBzY2FsZSk7XG5cbiAgICAvLyBTcG90bGlnaHQgZ29sZGVuIHJpbmcgaWYgYWN0aXZlIG9yIHN1YnRsZSBiYWRnZSByaW5nIHdoZW4gaWRsZVxuICAgIGlmIChpc0FjdGl2ZSkge1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYygwLCAtdW5pdCAqIDAuMDgsIHVuaXQgKiAwLjU4LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjb25zdCBnbG93ID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KDAsIC11bml0ICogMC4wOCwgdW5pdCAqIDAuMSwgMCwgLXVuaXQgKiAwLjA4LCB1bml0ICogMC42Mik7XG4gICAgICBnbG93LmFkZENvbG9yU3RvcCgwLCAncmdiYSgyNDUsIDIwOCwgOTcsIDAuNjUpJyk7XG4gICAgICBnbG93LmFkZENvbG9yU3RvcCgxLCAncmdiYSgyNDUsIDIwOCwgOTcsIDApJyk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gZ2xvdztcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuXG4gICAgaWYgKGltZyAmJiBpbWcuY29tcGxldGUgJiYgaW1nLm5hdHVyYWxXaWR0aCA+IDApIHtcbiAgICAgIC8vIERyYXcgdGhlIGNyb3BwZWQgaGVhZC1vbmx5IGNoYXJhY3RlciBQTkcgY2xlYW5seSBzZWF0ZWQgb24gdG9wIG9mIHRoZSBzbmFrZSdzIG5lY2tcbiAgICAgIGNvbnN0IG1heFcgPSB1bml0ICogMC44ODtcbiAgICAgIGNvbnN0IG1heEggPSBzbmFrZS5pZCA9PT0gJ0FpZCcgPyB1bml0ICogMS4wNiA6IHVuaXQgKiAwLjk2O1xuICAgICAgY29uc3QgZml0U2NhbGUgPSBNYXRoLm1pbihtYXhXIC8gaW1nLm5hdHVyYWxXaWR0aCwgbWF4SCAvIGltZy5uYXR1cmFsSGVpZ2h0KTtcbiAgICAgIGNvbnN0IGRyYXdXID0gaW1nLm5hdHVyYWxXaWR0aCAqIGZpdFNjYWxlO1xuICAgICAgY29uc3QgZHJhd0ggPSBpbWcubmF0dXJhbEhlaWdodCAqIGZpdFNjYWxlO1xuICAgICAgLy8gQW5jaG9yIGNoaW4gb250byB0aGUgc25ha2UgbmVjayBjZW50ZXIgKEFpZCBoYXMgbG9uZyBoYWlyIGV4dGVuZGluZyBiZWxvdyBjaGluKVxuICAgICAgY29uc3QgYW5jaG9yWSA9IHNuYWtlLmlkID09PSAnQWlkJyA/IC1kcmF3SCAqIDAuNTYgOiAtZHJhd0ggKiAwLjc0O1xuXG4gICAgICBjdHguc2hhZG93Q29sb3IgPSBpc0FjdGl2ZSA/ICdyZ2JhKDI0NSwgMjA4LCA5NywgMC44NSknIDogJ3JnYmEoMCwgMCwgMCwgMC43NSknO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSBpc0FjdGl2ZSA/IDE4IDogMTA7XG4gICAgICBjdHguc2hhZG93T2Zmc2V0WSA9IDM7XG5cbiAgICAgIGN0eC5kcmF3SW1hZ2UoaW1nLCAtZHJhd1cgLyAyLCBhbmNob3JZLCBkcmF3VywgZHJhd0gpO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAwO1xuICAgIH1cblxuICAgIC8vIENyaXNwIGdvbGQtYm9yZGVyZWQgbmFtZXBsYXRlIHBpbGwgc2hvd2luZyBzbmFrZSBuYW1lICYgZHJvcFxuICAgIGNvbnN0IHBpbGxGb250ID0gTWF0aC5tYXgoNy41LCBNYXRoLm1pbih1bml0ICogMC4xNDIsIDExKSk7XG4gICAgY3R4LmZvbnQgPSBgNzAwICR7cGlsbEZvbnR9cHggXCJNb250c2VycmF0XCIsIFwiQ2VudHVyeSBHb3RoaWNcIiwgXCJBdmVuaXIgTmV4dFwiLCBzeXN0ZW0tdWksIHNhbnMtc2VyaWZgO1xuICAgIGNvbnN0IGxhYmVsID0gYCR7c25ha2UubmFtZX0gXHUyMTkzJHtzbmFrZS50YWlsfWA7XG4gICAgY29uc3QgdGV4dFcgPSBjdHgubWVhc3VyZVRleHQobGFiZWwpLndpZHRoO1xuICAgIGNvbnN0IHBpbGxXID0gdGV4dFcgKyAxMDtcbiAgICBjb25zdCBwaWxsSCA9IHBpbGxGb250ICsgNTtcbiAgICBjb25zdCBwaWxsWSA9IHVuaXQgKiAwLjI4O1xuXG4gICAgdGhpcy5yb3VuZFJlY3QoY3R4LCAtcGlsbFcgLyAyLCBwaWxsWSwgcGlsbFcsIHBpbGxILCBwaWxsSCAvIDIpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBpc0FjdGl2ZSA/ICcjM0ExNDE0JyA6ICdyZ2JhKDEwLCAxMCwgMTQsIDAuOTQpJztcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGlzQWN0aXZlID8gJyNGRkU2OEEnIDogJ3JnYmEoMjI5LCAxOTMsIDg4LCAwLjg1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IGlzQWN0aXZlID8gMS44IDogMS4xO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSAnI0ZGRUJBNic7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBjdHguZmlsbFRleHQobGFiZWwsIDAsIHBpbGxZICsgcGlsbEggLyAyICsgMC41KTtcblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdQbGF5ZXJzKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzdGF0ZTogUmVuZGVyQ29udGV4dFN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgeyBwbGF5ZXJzLCBjdXJyZW50UGxheWVySWR4LCBsYXlvdXQsIHRpbWUgfSA9IHN0YXRlO1xuICAgIGNvbnN0IHRva2VuUiA9IE1hdGgubWF4KDksIE1hdGgubWluKGxheW91dC5jZWxsVywgbGF5b3V0LmNlbGxIKSAqIDAuMjUpO1xuXG4gICAgLy8gR3JvdXAgaWRsZSBwbGF5ZXJzIG9uIHNhbWUgc3F1YXJlIGZvciBjbGVhbiBzaWRlLWJ5LXNpZGUgb2Zmc2V0XG4gICAgY29uc3QgY291bnRzQnlTcSA9IG5ldyBNYXA8bnVtYmVyLCBudW1iZXJbXT4oKTtcbiAgICBwbGF5ZXJzLmZvckVhY2goKHAsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgbGlzdCA9IGNvdW50c0J5U3EuZ2V0KHAucG9zaXRpb24pID8/IFtdO1xuICAgICAgbGlzdC5wdXNoKGlkeCk7XG4gICAgICBjb3VudHNCeVNxLnNldChwLnBvc2l0aW9uLCBsaXN0KTtcbiAgICB9KTtcblxuICAgIHBsYXllcnMuZm9yRWFjaCgocCwgaWR4KSA9PiB7XG4gICAgICBpZiAocC5hbHBoYSA8PSAwLjAyIHx8IHAuc2NhbGUgPD0gMC4wMikgcmV0dXJuO1xuXG4gICAgICBjb25zdCBpc0N1cnJlbnQgPSBpZHggPT09IGN1cnJlbnRQbGF5ZXJJZHg7XG4gICAgICBjb25zdCBwZWVycyA9IGNvdW50c0J5U3EuZ2V0KHAucG9zaXRpb24pID8/IFtpZHhdO1xuICAgICAgbGV0IG9mZnNldFggPSAwO1xuICAgICAgbGV0IG9mZnNldFkgPSAwO1xuICAgICAgaWYgKHBlZXJzLmxlbmd0aCA+IDEgJiYgcC5ob3BIZWlnaHQgPT09IDAgJiYgcC5zY2FsZSA+IDAuOSkge1xuICAgICAgICBjb25zdCBzbG90ID0gcGVlcnMuaW5kZXhPZihpZHgpO1xuICAgICAgICBjb25zdCBhbmdsZSA9IChzbG90IC8gcGVlcnMubGVuZ3RoKSAqIE1hdGguUEkgKiAyIC0gTWF0aC5QSSAvIDQ7XG4gICAgICAgIGNvbnN0IHNwcmVhZCA9IHRva2VuUiAqIDAuNzg7XG4gICAgICAgIG9mZnNldFggPSBNYXRoLmNvcyhhbmdsZSkgKiBzcHJlYWQ7XG4gICAgICAgIG9mZnNldFkgPSBNYXRoLnNpbihhbmdsZSkgKiBzcHJlYWQgKiAwLjcyO1xuICAgICAgfVxuXG4gICAgICBjb25zdCB4ID0gcC52aXN1YWxYICsgb2Zmc2V0WDtcbiAgICAgIGNvbnN0IHkgPSBwLnZpc3VhbFkgKyBvZmZzZXRZO1xuICAgICAgY29uc3QgciA9IHRva2VuUiAqIHAuc2NhbGU7XG5cbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBwLmFscGhhO1xuXG4gICAgICAvLyBHcm91bmQgY29udGFjdCBzaGFkb3dcbiAgICAgIGNvbnN0IHNoYWRvd1NjYWxlID0gTWF0aC5tYXgoMC40NSwgMSAtIHAuaG9wSGVpZ2h0IC8gNDUpO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmVsbGlwc2UoeCwgeSArIHIgKiAwLjU2LCByICogMC44OCAqIHNoYWRvd1NjYWxlLCByICogMC4zOCAqIHNoYWRvd1NjYWxlLCAwLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMCwgMCwgMCwgMC42NSknO1xuICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgY29uc3QgZHJhd1kgPSB5IC0gcC5ob3BIZWlnaHQ7XG5cbiAgICAgIC8vIEFjdGl2ZSBwbGF5ZXIgcHVsc2luZyBhdXJhXG4gICAgICBpZiAoaXNDdXJyZW50KSB7XG4gICAgICAgIGNvbnN0IHB1bHNlID0gMS4zICsgMC4xNCAqIE1hdGguc2luKHRpbWUgKiA1LjUpO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMoeCwgZHJhd1ksIHIgKiBwdWxzZSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSBwLmdsb3c7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAyLjI7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH1cblxuICAgICAgLy8gQ3Jpc3AgZGFyayBvYnNpZGlhbiBjYXNpbmcgc28gdG9rZW5zIHBvcCBjbGVhcmx5IG9uIGJvdGggZ29sZCBhbmQgYmxhY2sgdGlsZXNcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoeCwgZHJhd1ksIHIgKyAxLjgsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzBCMEEwRCc7XG4gICAgICBjdHguZmlsbCgpO1xuXG4gICAgICAvLyBPdXRlciBtZXRhbGxpYyBnb2xkIHJpbVxuICAgICAgY3R4LnNoYWRvd0NvbG9yID0gcC5nbG93O1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSBpc0N1cnJlbnQgPyAxNCA6IDY7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHgsIGRyYXdZLCByLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNGRkYwQTgnO1xuICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgLy8gSmV3ZWwtbGlrZSBjb2xvdXJlZCBjb3JlXG4gICAgICBjb25zdCBjb3JlR3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChcbiAgICAgICAgeCAtIHIgKiAwLjI4LFxuICAgICAgICBkcmF3WSAtIHIgKiAwLjMsXG4gICAgICAgIHIgKiAwLjEsXG4gICAgICAgIHgsXG4gICAgICAgIGRyYXdZLFxuICAgICAgICByICogMC44NlxuICAgICAgKTtcbiAgICAgIGNvcmVHcmFkLmFkZENvbG9yU3RvcCgwLCAnI0ZGRkZGRicpO1xuICAgICAgY29yZUdyYWQuYWRkQ29sb3JTdG9wKDAuMjgsIHAuY29sb3IpO1xuICAgICAgY29yZUdyYWQuYWRkQ29sb3JTdG9wKDEsICcjMTIxMjE4Jyk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHgsIGRyYXdZLCByICogMC44MiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGNvcmVHcmFkO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zaGFkb3dCbHVyID0gMDtcblxuICAgICAgLy8gU2hvcnQgbGFiZWwgKGN1c3RvbSBpbml0aWFscywgUDEsIEFJLCBldGMuKVxuICAgICAgY3R4LmZvbnQgPSBgNzAwICR7TWF0aC5tYXgoOCwgciAqIDAuNzQpfXB4IFwiTW9udHNlcnJhdFwiLCBcIkNlbnR1cnkgR290aGljXCIsIFwiQXZlbmlyIE5leHRcIiwgc3lzdGVtLXVpLCBzYW5zLXNlcmlmYDtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzBEMEQxMic7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICBjdHguZmlsbFRleHQocC5zaG9ydExhYmVsLCB4LCBkcmF3WSArIDAuNSk7XG5cbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdQYXJ0aWNsZXMoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgcGFydGljbGVzOiBQYXJ0aWNsZVtdLFxuICAgIHNjcmVlblNwYWNlT25seTogYm9vbGVhblxuICApOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IHB0IG9mIHBhcnRpY2xlcykge1xuICAgICAgY29uc3QgaXNDb25mZXR0aSA9IHB0LnNoYXBlID09PSAnY29uZmV0dGknO1xuICAgICAgaWYgKGlzQ29uZmV0dGkgIT09IHNjcmVlblNwYWNlT25seSkgY29udGludWU7XG5cbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBNYXRoLm1heCgwLCBwdC5hbHBoYSk7XG4gICAgICBjdHgudHJhbnNsYXRlKHB0LngsIHB0LnkpO1xuICAgICAgY3R4LnJvdGF0ZShwdC5yb3RhdGlvbik7XG4gICAgICBjdHguZmlsbFN0eWxlID0gcHQuY29sb3I7XG5cbiAgICAgIGlmIChwdC5zaGFwZSA9PT0gJ2NvbmZldHRpJykge1xuICAgICAgICBjdHguZmlsbFJlY3QoLXB0LnNpemUgKiAwLjYsIC1wdC5zaXplICogMC4zNSwgcHQuc2l6ZSAqIDEuMiwgcHQuc2l6ZSAqIDAuNyk7XG4gICAgICB9IGVsc2UgaWYgKHB0LnNoYXBlID09PSAnc3BhcmtsZScgfHwgcHQuc2hhcGUgPT09ICdzdGFyJykge1xuICAgICAgICBjb25zdCBzID0gcHQuc2l6ZTtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IDQ7IGkrKykge1xuICAgICAgICAgIGNvbnN0IGEgPSAoaSAqIE1hdGguUEkpIC8gMjtcbiAgICAgICAgICBjdHgubGluZVRvKE1hdGguY29zKGEpICogcywgTWF0aC5zaW4oYSkgKiBzKTtcbiAgICAgICAgICBjdHgubGluZVRvKE1hdGguY29zKGEgKyBNYXRoLlBJIC8gNCkgKiAocyAqIDAuMzUpLCBNYXRoLnNpbihhICsgTWF0aC5QSSAvIDQpICogKHMgKiAwLjM1KSk7XG4gICAgICAgIH1cbiAgICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKDAsIDAsIHB0LnNpemUgKiAwLjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIH1cblxuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJvdW5kUmVjdChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIHc6IG51bWJlcixcbiAgICBoOiBudW1iZXIsXG4gICAgcjogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHJyID0gTWF0aC5taW4ociwgdyAvIDIsIGggLyAyKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh4ICsgcnIsIHkpO1xuICAgIGN0eC5hcmNUbyh4ICsgdywgeSwgeCArIHcsIHkgKyBoLCBycik7XG4gICAgY3R4LmFyY1RvKHggKyB3LCB5ICsgaCwgeCwgeSArIGgsIHJyKTtcbiAgICBjdHguYXJjVG8oeCwgeSArIGgsIHgsIHksIHJyKTtcbiAgICBjdHguYXJjVG8oeCwgeSwgeCArIHcsIHksIHJyKTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCB0eXBlIFNmeEtleSA9XG4gIHwgJ3VpX2NsaWNrJ1xuICB8ICdkaWNlX3JvbGwnXG4gIHwgJ2hvcCdcbiAgfCAnbGFkZGVyX2NoaW1lJ1xuICB8ICdsdWNreV9zaXgnXG4gIHwgJ3NuYWtlX2Nob21wJ1xuICB8ICdzbmFrZV9idWxnZSdcbiAgfCAnc25ha2VfYm9pbmcnXG4gIHwgJ3ZpY3RvcnknO1xuXG5leHBvcnQgY2xhc3MgU291bmRDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsYXN0SG9wVmFyaWFudCA9IC0xO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzYsXG4gICAgICBzZnhWb2x1bWU6IDAuNzgsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ21hY19hZGhvbG9rYW1fbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0MCxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIGF3YWl0IHRoaXMuYXVkaW8ubG9hZCh7XG4gICAgICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX2ZvcmVzdC5tcDMnLFxuICAgICAgdWlfY2xpY2s6ICdhc3NldHMvYXVkaW8vdWlfY2xpY2sud2F2JyxcbiAgICAgIGRpY2Vfcm9sbDogJ2Fzc2V0cy9hdWRpby9kaWNlX3JvbGwud2F2JyxcbiAgICAgIGhvcDogJ2Fzc2V0cy9hdWRpby9ob3Aud2F2JyxcbiAgICAgIGhvcF8yOiAnYXNzZXRzL2F1ZGlvL2hvcF8yLndhdicsXG4gICAgICBob3BfMzogJ2Fzc2V0cy9hdWRpby9ob3BfMy53YXYnLFxuICAgICAgbGFkZGVyX2NoaW1lOiAnYXNzZXRzL2F1ZGlvL2xhZGRlcl9jaGltZS53YXYnLFxuICAgICAgbHVja3lfc2l4OiAnYXNzZXRzL2F1ZGlvL2x1Y2t5X3NpeC53YXYnLFxuICAgICAgc25ha2VfY2hvbXA6ICdhc3NldHMvYXVkaW8vc25ha2VfY2hvbXAud2F2JyxcbiAgICAgIHNuYWtlX2J1bGdlOiAnYXNzZXRzL2F1ZGlvL3NuYWtlX2J1bGdlLndhdicsXG4gICAgICBzbmFrZV9ib2luZzogJ2Fzc2V0cy9hdWRpby9zbmFrZV9ib2luZy53YXYnLFxuICAgICAgdmljdG9yeTogJ2Fzc2V0cy9hdWRpby92aWN0b3J5LndhdicsXG4gICAgfSk7XG4gIH1cblxuICB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNiwgZmFkZU1zOiA4MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcGxheShrZXk6IFNmeEtleSwgcmF0ZSA9IDEuMCk6IHZvaWQge1xuICAgIGlmIChrZXkgPT09ICdob3AnKSB7XG4gICAgICBjb25zdCB2YXJpYW50cyA9IFsnaG9wJywgJ2hvcF8yJywgJ2hvcF8zJ107XG4gICAgICBsZXQgaWR4ID0gTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogdmFyaWFudHMubGVuZ3RoKTtcbiAgICAgIGlmIChpZHggPT09IHRoaXMubGFzdEhvcFZhcmlhbnQpIHtcbiAgICAgICAgaWR4ID0gKGlkeCArIDEpICUgdmFyaWFudHMubGVuZ3RoO1xuICAgICAgfVxuICAgICAgdGhpcy5sYXN0SG9wVmFyaWFudCA9IGlkeDtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCh2YXJpYW50c1tpZHhdLCB7IHJhdGUsIGppdHRlcjogMC4wNSB9KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgaml0dGVyID0ga2V5ID09PSAnZGljZV9yb2xsJyA/IDAuMDUgOiAwLjAyO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeChrZXksIHsgcmF0ZSwgaml0dGVyIH0pO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIGlmICghbXV0ZWQgJiYgdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIH1cbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IFBMQVlFUl9USEVNRVMgfSBmcm9tICcuL2NvbmZpZyc7XG5pbXBvcnQgeyBTbmFrZXNBbmRMYWRkZXJzR2FtZSB9IGZyb20gJy4vZ2FtZSc7XG5pbXBvcnQgeyBCb2FyZFJlbmRlcmVyIH0gZnJvbSAnLi9yZW5kZXJlcic7XG5pbXBvcnQgeyBTb3VuZENvbnRyb2xsZXIgfSBmcm9tICcuL3NvdW5kJztcbmltcG9ydCB0eXBlIHsgR2FtZU1vZGUsIEdhbWVTY3JlZW4sIFBsYXllciwgU25ha2VEZWYgfSBmcm9tICcuL3R5cGVzJztcblxuLy8gRXhhY3QgQ1NTIDNEIHJvdGF0aW9ucyB0byBzaG93IGVhY2ggZGllIGZhY2UgKDEuLjYpIGZhY2luZyBmb3J3YXJkXG5jb25zdCBESUNFX1JPVEFUSU9OUzogUmVjb3JkPG51bWJlciwgeyB4OiBudW1iZXI7IHk6IG51bWJlciB9PiA9IHtcbiAgMTogeyB4OiAwLCB5OiAwIH0sXG4gIDI6IHsgeDogMCwgeTogLTkwIH0sXG4gIDM6IHsgeDogLTkwLCB5OiAwIH0sXG4gIDQ6IHsgeDogOTAsIHk6IDAgfSxcbiAgNTogeyB4OiAwLCB5OiA5MCB9LFxuICA2OiB7IHg6IDAsIHk6IDE4MCB9LFxufTtcblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3QgY2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JvYXJkLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuICBjb25zdCBib2FyZFdyYXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYm9hcmQtd3JhcCcpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgaWYgKCFjdHgpIHJldHVybjtcblxuICBjb25zdCBwbGF5ZXJMaXN0RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGxheWVyLWxpc3QnKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgY29uc3QgdHVyblN0YXR1c0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1cm4tc3RhdHVzJykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIGNvbnN0IHJvbGxCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncm9sbC1idG4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgY29uc3Qgcm9sbEJ0bkxhYmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JvbGwtYnRuLWxhYmVsJykgYXMgSFRNTFNwYW5FbGVtZW50O1xuICBjb25zdCBkaWNlQ3ViZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkaWNlLWN1YmUnKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgY29uc3QgdG9hc3RFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b2FzdC1iYW5uZXInKSBhcyBIVE1MRGl2RWxlbWVudDtcblxuICBjb25zdCBzbmFrZVBvcHVwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NuYWtlLXBvcHVwJykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIGNvbnN0IHNuYWtlUG9wdXBJbWcgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc25ha2UtcG9wdXAtaW1nJykgYXMgSFRNTEltYWdlRWxlbWVudDtcbiAgY29uc3Qgc25ha2VQb3B1cFRhZyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzbmFrZS1wb3B1cC10YWcnKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgY29uc3Qgc25ha2VQb3B1cENhcHRpb24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc25ha2UtcG9wdXAtY2FwdGlvbicpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBjb25zdCBzbmFrZVBvcHVwRHJvcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzbmFrZS1wb3B1cC1kcm9wJykgYXMgSFRNTERpdkVsZW1lbnQ7XG5cbiAgY29uc3QgdGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgY29uc3QgdmljdG9yeU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmljdG9yeS1vdmVybGF5JykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIGNvbnN0IHZpY3RvcnlUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2aWN0b3J5LXRpdGxlJykgYXMgSFRNTEhlYWRpbmdFbGVtZW50O1xuICBjb25zdCB2aWN0b3J5U3ViID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZpY3Rvcnktc3ViJykgYXMgSFRNTFBhcmFncmFwaEVsZW1lbnQ7XG4gIGNvbnN0IHN0YXRSb2xscyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0LXJvbGxzJykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIGNvbnN0IHN0YXRMYWRkZXJzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtbGFkZGVycycpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBjb25zdCBzdGF0U25ha2VzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtc25ha2VzJykgYXMgSFRNTERpdkVsZW1lbnQ7XG5cbiAgY29uc3QgYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIGNvbnN0IGJ0blBsYXlBZ2FpbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcGxheS1hZ2FpbicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBjb25zdCBidG5DaGFuZ2VQbGF5ZXJzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jaGFuZ2UtcGxheWVycycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBjb25zdCBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIGNvbnN0IGljb25Tb3VuZE9uID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ljb24tc291bmQtb24nKSBhcyB1bmtub3duIGFzIFNWR0VsZW1lbnQ7XG4gIGNvbnN0IGljb25Tb3VuZE9mZiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdpY29uLXNvdW5kLW9mZicpIGFzIHVua25vd24gYXMgU1ZHRWxlbWVudDtcbiAgY29uc3QgYnRuRnVsbHNjcmVlbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZnVsbHNjcmVlbicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBjb25zdCBidG5SZXN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIGNvbnN0IG1vZGVHcmlkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGUtZ3JpZCcpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBjb25zdCBuYW1lSW5wdXRzQ29udGFpbmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BsYXllci1uYW1lLWlucHV0cycpIGFzIEhUTUxEaXZFbGVtZW50O1xuXG4gIGNvbnN0IHJlbmRlcmVyID0gbmV3IEJvYXJkUmVuZGVyZXIoKTtcbiAgY29uc3Qgc291bmQgPSBuZXcgU291bmRDb250cm9sbGVyKCk7XG5cbiAgLy8gTG9hZCBmb250cywgc25ha2UgY2hhcmFjdGVyIFBOR3MsIGFuZCBhdWRpbyBpbiBwYXJhbGxlbFxuICBhd2FpdCBQcm9taXNlLmFsbChbXG4gICAgZG9jdW1lbnQuZm9udHM/LnJlYWR5LmNhdGNoKCgpID0+IHVuZGVmaW5lZCksXG4gICAgcmVuZGVyZXIubG9hZEltYWdlcygpLFxuICAgIHNvdW5kLnByZWxvYWQoKS5jYXRjaCgoKSA9PiB1bmRlZmluZWQpLFxuICBdKTtcblxuICBsZXQgc2VsZWN0ZWRNb2RlOiBHYW1lTW9kZSA9ICdhaSc7XG4gIGxldCBzZWxlY3RlZENvdW50ID0gMjtcbiAgY29uc3QgZW50ZXJlZE5hbWVzOiBzdHJpbmdbXSA9IFsnJywgJycsICcnLCAnJ107XG4gIGxldCBkaWNlU3BpblggPSAtMTY7XG4gIGxldCBkaWNlU3BpblkgPSAyMDtcbiAgbGV0IGRpY2VSb2xsaW5nID0gZmFsc2U7XG5cbiAgY29uc3Qgc3luY011dGVJY29uID0gKCkgPT4ge1xuICAgIGNvbnN0IG11dGVkID0gc291bmQuaXNNdXRlZCgpO1xuICAgIGljb25Tb3VuZE9uLnN0eWxlLmRpc3BsYXkgPSBtdXRlZCA/ICdub25lJyA6ICdibG9jayc7XG4gICAgaWNvblNvdW5kT2ZmLnN0eWxlLmRpc3BsYXkgPSBtdXRlZCA/ICdibG9jaycgOiAnbm9uZSc7XG4gIH07XG4gIHN5bmNNdXRlSWNvbigpO1xuXG4gIGNvbnN0IGdldEN1c3RvbU5hbWVzID0gKCk6IHN0cmluZ1tdID0+XG4gICAgZW50ZXJlZE5hbWVzLm1hcCgobiwgaWR4KSA9PiBuLnRyaW0oKSB8fCBQTEFZRVJfVEhFTUVTW2lkeF0ubmFtZSk7XG5cbiAgY29uc3QgcmVuZGVyUGxheWVyTGlzdCA9IChwbGF5ZXJzOiBQbGF5ZXJbXSwgYWN0aXZlSWR4OiBudW1iZXIpID0+IHtcbiAgICBwbGF5ZXJMaXN0RWwuaW5uZXJIVE1MID0gJyc7XG4gICAgcGxheWVycy5mb3JFYWNoKChwLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IGNoaXAgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGNoaXAuY2xhc3NOYW1lID0gYHBsYXllci1jaGlwJHtpZHggPT09IGFjdGl2ZUlkeCA/ICcgYWN0aXZlJyA6ICcnfWA7XG4gICAgICBjaGlwLnRpdGxlID0gYCR7cC5uYW1lfSAoJHtwLnNob3J0TGFiZWx9KSBcdTIwMTQgU3F1YXJlICR7cC5wb3NpdGlvbn1gO1xuXG4gICAgICBjb25zdCBkb3QgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICBkb3QuY2xhc3NOYW1lID0gJ3BsYXllci1kb3QnO1xuICAgICAgZG90LnN0eWxlLmJhY2tncm91bmQgPSBwLmNvbG9yO1xuICAgICAgZG90LnN0eWxlLmJveFNoYWRvdyA9IGAwIDAgMTBweCAke3AuZ2xvd31gO1xuXG4gICAgICBjb25zdCBtZXRhID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBtZXRhLmNsYXNzTmFtZSA9ICdwbGF5ZXItbWV0YSc7XG5cbiAgICAgIGNvbnN0IG5hbWVFbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgIG5hbWVFbC5jbGFzc05hbWUgPSAncGxheWVyLW5hbWUnO1xuICAgICAgbmFtZUVsLnRleHRDb250ZW50ID0gcC5uYW1lO1xuXG4gICAgICBjb25zdCBzdWJFbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgIHN1YkVsLmNsYXNzTmFtZSA9ICdwbGF5ZXItc3ViJztcbiAgICAgIHN1YkVsLnRleHRDb250ZW50ID0gaWR4ID09PSBhY3RpdmVJZHggPyAnQWN0aXZlIFR1cm4nIDogcC5pc0FJID8gJ0NvbXB1dGVyJyA6ICdXYWl0aW5nJztcblxuICAgICAgbWV0YS5hcHBlbmRDaGlsZChuYW1lRWwpO1xuICAgICAgbWV0YS5hcHBlbmRDaGlsZChzdWJFbCk7XG5cbiAgICAgIGNvbnN0IHNxRWwgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICBzcUVsLmNsYXNzTmFtZSA9ICdwbGF5ZXItc3EnO1xuICAgICAgc3FFbC50ZXh0Q29udGVudCA9IFN0cmluZyhwLnBvc2l0aW9uKTtcblxuICAgICAgY2hpcC5hcHBlbmRDaGlsZChkb3QpO1xuICAgICAgY2hpcC5hcHBlbmRDaGlsZChtZXRhKTtcbiAgICAgIGNoaXAuYXBwZW5kQ2hpbGQoc3FFbCk7XG4gICAgICBwbGF5ZXJMaXN0RWwuYXBwZW5kQ2hpbGQoY2hpcCk7XG4gICAgfSk7XG4gIH07XG5cbiAgY29uc3QgYXBwbHlEaWNlRmFjZSA9ICh2YWx1ZTogbnVtYmVyLCByb2xsaW5nOiBib29sZWFuKSA9PiB7XG4gICAgZGljZVJvbGxpbmcgPSByb2xsaW5nO1xuICAgIGlmIChyb2xsaW5nKSB7XG4gICAgICBkaWNlQ3ViZS5jbGFzc0xpc3QuYWRkKCdyb2xsaW5nJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGRpY2VDdWJlLmNsYXNzTGlzdC5yZW1vdmUoJ3JvbGxpbmcnKTtcbiAgICBjb25zdCB0YXJnZXQgPSBESUNFX1JPVEFUSU9OU1t2YWx1ZV0gPz8gRElDRV9ST1RBVElPTlNbMV07XG4gICAgLy8gQWRkIGZ1bGwgMzYwXHUwMEIwIG11bHRpcGxlcyBzbyBpdCBsYW5kcyB3aXRoIHNhdGlzZnlpbmcgbW9tZW50dW1cbiAgICBkaWNlU3BpblggPSBNYXRoLnJvdW5kKGRpY2VTcGluWCAvIDM2MCkgKiAzNjAgKyAzNjAgKyB0YXJnZXQueDtcbiAgICBkaWNlU3BpblkgPSBNYXRoLnJvdW5kKGRpY2VTcGluWSAvIDM2MCkgKiAzNjAgKyAzNjAgKyB0YXJnZXQueTtcbiAgICBkaWNlQ3ViZS5zdHlsZS50cmFuc2Zvcm0gPSBgcm90YXRlWCgke2RpY2VTcGluWH1kZWcpIHJvdGF0ZVkoJHtkaWNlU3Bpbll9ZGVnKWA7XG4gIH07XG5cbiAgY29uc3QgZ2V0Q2FudmFzU2l6ZSA9ICgpID0+IHtcbiAgICBjb25zdCByZWN0ID0gYm9hcmRXcmFwLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIHJldHVybiB7XG4gICAgICB3OiBNYXRoLm1heCgyNDAsIE1hdGguZmxvb3IocmVjdC53aWR0aCkpLFxuICAgICAgaDogTWF0aC5tYXgoMTgwLCBNYXRoLmZsb29yKHJlY3QuaGVpZ2h0KSksXG4gICAgfTtcbiAgfTtcblxuICBjb25zdCBpbml0aWFsID0gZ2V0Q2FudmFzU2l6ZSgpO1xuICBjb25zdCBnYW1lID0gbmV3IFNuYWtlc0FuZExhZGRlcnNHYW1lKFxuICAgIHJlbmRlcmVyLFxuICAgIHNvdW5kLFxuICAgIHtcbiAgICAgIG9uUGxheWVyc0NoYW5nZWQ6IHJlbmRlclBsYXllckxpc3QsXG4gICAgICBvblR1cm5TdGF0dXM6ICh0ZXh0LCBlbmFibGVkLCBidG5MYWJlbCkgPT4ge1xuICAgICAgICB0dXJuU3RhdHVzRWwudGV4dENvbnRlbnQgPSB0ZXh0O1xuICAgICAgICByb2xsQnRuLmRpc2FibGVkID0gIWVuYWJsZWQ7XG4gICAgICAgIHJvbGxCdG5MYWJlbC50ZXh0Q29udGVudCA9IGJ0bkxhYmVsO1xuICAgICAgfSxcbiAgICAgIG9uRGljZVZpc3VhbDogYXBwbHlEaWNlRmFjZSxcbiAgICAgIG9uVG9hc3Q6ICh0ZXh0KSA9PiB7XG4gICAgICAgIGlmICh0ZXh0KSB7XG4gICAgICAgICAgdG9hc3RFbC50ZXh0Q29udGVudCA9IHRleHQ7XG4gICAgICAgICAgdG9hc3RFbC5jbGFzc0xpc3QuYWRkKCd2aXNpYmxlJyk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdG9hc3RFbC5jbGFzc0xpc3QucmVtb3ZlKCd2aXNpYmxlJyk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgICBvblNuYWtlUG9wdXA6IChzbmFrZTogU25ha2VEZWYgfCBudWxsLCBjYXB0aW9uPzogc3RyaW5nLCB2aWN0aW0/OiBQbGF5ZXIgfCBudWxsKSA9PiB7XG4gICAgICAgIGlmICghc25ha2UpIHtcbiAgICAgICAgICBzbmFrZVBvcHVwLmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgc25ha2VQb3B1cEltZy5zcmMgPSBzbmFrZS5pbWFnZVBhdGg7XG4gICAgICAgIHNuYWtlUG9wdXBJbWcuYWx0ID0gc25ha2UubmFtZTtcbiAgICAgICAgc25ha2VQb3B1cFRhZy50ZXh0Q29udGVudCA9IGAke3NuYWtlLm5hbWUudG9VcHBlckNhc2UoKX0gQU1CVVNIIWA7XG4gICAgICAgIHNuYWtlUG9wdXBDYXB0aW9uLnRleHRDb250ZW50ID0gY2FwdGlvbiA/PyBgJHtzbmFrZS5uYW1lfSBnb3QgeW91IWA7XG4gICAgICAgIGNvbnN0IHZpY3RpbUxhYmVsID0gdmljdGltPy5uYW1lID8gYCR7dmljdGltLm5hbWV9IGNhdWdodGAgOiAnU3dhbGxvd2VkJztcbiAgICAgICAgc25ha2VQb3B1cERyb3AudGV4dENvbnRlbnQgPSBgJHt2aWN0aW1MYWJlbH0gYXQgJHtzbmFrZS5oZWFkfSBcdTIxOTIgZHJvcHMgdG8gJHtzbmFrZS50YWlsfWA7XG4gICAgICAgIHNuYWtlUG9wdXAuY2xhc3NMaXN0LmFkZCgndmlzaWJsZScpO1xuICAgICAgfSxcbiAgICAgIG9uU2NyZWVuQ2hhbmdlZDogKHNjcmVlbjogR2FtZVNjcmVlbiwgd2lubmVyPzogUGxheWVyIHwgbnVsbCkgPT4ge1xuICAgICAgICB0aXRsZU92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgc2NyZWVuICE9PSAndGl0bGUnKTtcbiAgICAgICAgdmljdG9yeU92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgc2NyZWVuICE9PSAnZ2FtZW92ZXInKTtcbiAgICAgICAgaWYgKHNjcmVlbiA9PT0gJ2dhbWVvdmVyJyAmJiB3aW5uZXIpIHtcbiAgICAgICAgICB2aWN0b3J5VGl0bGUudGV4dENvbnRlbnQgPSBgJHt3aW5uZXIubmFtZS50b1VwcGVyQ2FzZSgpfSBXSU5TIWA7XG4gICAgICAgICAgdmljdG9yeVN1Yi50ZXh0Q29udGVudCA9IHdpbm5lci5pc0FJXG4gICAgICAgICAgICA/ICdBSSBjb25xdWVyZWQgU3F1YXJlIDUwISBGYW5jeSBhIHJlbWF0Y2g/J1xuICAgICAgICAgICAgOiBgJHt3aW5uZXIubmFtZX0gaXMgdGhlIENoYW1waW9uIG9mIE1BQyBBZGhvbG9rYW0hYDtcbiAgICAgICAgICBzdGF0Um9sbHMudGV4dENvbnRlbnQgPSBTdHJpbmcod2lubmVyLnJvbGxzKTtcbiAgICAgICAgICBzdGF0TGFkZGVycy50ZXh0Q29udGVudCA9IFN0cmluZyh3aW5uZXIubGFkZGVyc0NsaW1iZWQpO1xuICAgICAgICAgIHN0YXRTbmFrZXMudGV4dENvbnRlbnQgPSBTdHJpbmcod2lubmVyLnNuYWtlQml0ZXMpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgIH0sXG4gICAgaW5pdGlhbC53LFxuICAgIGluaXRpYWwuaFxuICApO1xuXG4gIC8vIFJlbmRlciBtaW5pbWFsIHBsYXllciBuYW1lIGlucHV0IGZpZWxkcyBmb3IgdGhlIHNlbGVjdGVkIG1vZGUvcGxheWVyIGNvdW50XG4gIGNvbnN0IHJlbmRlck5hbWVJbnB1dHMgPSAoKSA9PiB7XG4gICAgY29uc3QgaHVtYW5Db3VudCA9IHNlbGVjdGVkTW9kZSA9PT0gJ2FpJyA/IDEgOiBzZWxlY3RlZENvdW50O1xuICAgIG5hbWVJbnB1dHNDb250YWluZXIuaW5uZXJIVE1MID0gJyc7XG4gICAgbmFtZUlucHV0c0NvbnRhaW5lci5jbGFzc0xpc3QudG9nZ2xlKCdzaW5nbGUtY29sJywgaHVtYW5Db3VudCA9PT0gMSk7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGh1bWFuQ291bnQ7IGkrKykge1xuICAgICAgY29uc3QgdGhlbWUgPSBQTEFZRVJfVEhFTUVTW2ldO1xuICAgICAgY29uc3QgZmllbGQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdsYWJlbCcpO1xuICAgICAgZmllbGQuY2xhc3NOYW1lID0gJ25hbWUtZmllbGQnO1xuXG4gICAgICBjb25zdCBkb3QgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICBkb3QuY2xhc3NOYW1lID0gJ25hbWUtZG90JztcbiAgICAgIGRvdC5zdHlsZS5iYWNrZ3JvdW5kID0gdGhlbWUuY29sb3I7XG4gICAgICBkb3Quc3R5bGUuYm94U2hhZG93ID0gYDAgMCA4cHggJHt0aGVtZS5nbG93fWA7XG5cbiAgICAgIGNvbnN0IGlucHV0ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnaW5wdXQnKTtcbiAgICAgIGlucHV0LnR5cGUgPSAndGV4dCc7XG4gICAgICBpbnB1dC5jbGFzc05hbWUgPSAnbmFtZS1pbnB1dCc7XG4gICAgICBpbnB1dC5tYXhMZW5ndGggPSAxNDtcbiAgICAgIGlucHV0LmF1dG9jb21wbGV0ZSA9ICdvZmYnO1xuICAgICAgaW5wdXQuc3BlbGxjaGVjayA9IGZhbHNlO1xuICAgICAgaW5wdXQucGxhY2Vob2xkZXIgPSB0aGVtZS5uYW1lO1xuICAgICAgaW5wdXQudmFsdWUgPSBlbnRlcmVkTmFtZXNbaV07XG4gICAgICBpbnB1dC5zZXRBdHRyaWJ1dGUoJ2FyaWEtbGFiZWwnLCBgJHt0aGVtZS5uYW1lfSBuYW1lYCk7XG5cbiAgICAgIGlucHV0LmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgICBlbnRlcmVkTmFtZXNbaV0gPSBpbnB1dC52YWx1ZTtcbiAgICAgICAgZ2FtZS5zZXR1cFBsYXllcnMoc2VsZWN0ZWRNb2RlLCBzZWxlY3RlZENvdW50LCBnZXRDdXN0b21OYW1lcygpKTtcbiAgICAgIH0pO1xuXG4gICAgICBmaWVsZC5hcHBlbmRDaGlsZChkb3QpO1xuICAgICAgZmllbGQuYXBwZW5kQ2hpbGQoaW5wdXQpO1xuXG4gICAgICBpZiAoc2VsZWN0ZWRNb2RlID09PSAnYWknICYmIGkgPT09IDApIHtcbiAgICAgICAgY29uc3QgYWlUYWcgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICAgIGFpVGFnLmNsYXNzTmFtZSA9ICdhaS1vcHBvbmVudC10YWcnO1xuICAgICAgICBhaVRhZy50ZXh0Q29udGVudCA9ICd2cyBBSSc7XG4gICAgICAgIGZpZWxkLmFwcGVuZENoaWxkKGFpVGFnKTtcbiAgICAgIH1cblxuICAgICAgbmFtZUlucHV0c0NvbnRhaW5lci5hcHBlbmRDaGlsZChmaWVsZCk7XG4gICAgfVxuICB9O1xuICByZW5kZXJOYW1lSW5wdXRzKCk7XG5cbiAgLy8gUmVzcG9uc2l2ZSBIaURQSSBjYW52YXMgcmVzaXplXG4gIGNvbnN0IGhhbmRsZVJlc2l6ZSA9ICgpID0+IHtcbiAgICBjb25zdCB7IHcsIGggfSA9IGdldENhbnZhc1NpemUoKTtcbiAgICBjb25zdCBkcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICBjYW52YXMud2lkdGggPSBNYXRoLnJvdW5kKHcgKiBkcHIpO1xuICAgIGNhbnZhcy5oZWlnaHQgPSBNYXRoLnJvdW5kKGggKiBkcHIpO1xuICAgIGN0eC5zZXRUcmFuc2Zvcm0oZHByLCAwLCAwLCBkcHIsIDAsIDApO1xuICAgIGdhbWUucmVzaXplKHcsIGgpO1xuICB9O1xuXG4gIGhhbmRsZVJlc2l6ZSgpO1xuICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgaGFuZGxlUmVzaXplKTtcbiAgaWYgKHR5cGVvZiBSZXNpemVPYnNlcnZlciAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgICBjb25zdCBybyA9IG5ldyBSZXNpemVPYnNlcnZlcigoKSA9PiBoYW5kbGVSZXNpemUoKSk7XG4gICAgcm8ub2JzZXJ2ZShib2FyZFdyYXApO1xuICB9XG5cbiAgLy8gTW9kZSBzZWxlY3Rpb24gcGlsbHNcbiAgbW9kZUdyaWQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgIGNvbnN0IHRhcmdldCA9IChlLnRhcmdldCBhcyBIVE1MRWxlbWVudCkuY2xvc2VzdDxIVE1MQnV0dG9uRWxlbWVudD4oJy5tb2RlLXBpbGwnKTtcbiAgICBpZiAoIXRhcmdldCkgcmV0dXJuO1xuICAgIHNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgc291bmQucGxheSgndWlfY2xpY2snKTtcbiAgICBtb2RlR3JpZC5xdWVyeVNlbGVjdG9yQWxsKCcubW9kZS1waWxsJykuZm9yRWFjaCgoZWwpID0+IGVsLmNsYXNzTGlzdC5yZW1vdmUoJ3NlbGVjdGVkJykpO1xuICAgIHRhcmdldC5jbGFzc0xpc3QuYWRkKCdzZWxlY3RlZCcpO1xuICAgIHNlbGVjdGVkTW9kZSA9ICh0YXJnZXQuZGF0YXNldC5tb2RlIGFzIEdhbWVNb2RlKSA/PyAnYWknO1xuICAgIHNlbGVjdGVkQ291bnQgPSBOdW1iZXIodGFyZ2V0LmRhdGFzZXQuY291bnQpIHx8IDI7XG4gICAgcmVuZGVyTmFtZUlucHV0cygpO1xuICAgIGdhbWUuc2V0dXBQbGF5ZXJzKHNlbGVjdGVkTW9kZSwgc2VsZWN0ZWRDb3VudCwgZ2V0Q3VzdG9tTmFtZXMoKSk7XG4gIH0pO1xuXG4gIC8vIFN0YXJ0LCBQbGF5IEFnYWluICYgQ2hhbmdlIFBsYXllcnMgYnV0dG9uc1xuICBidG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICBnYW1lLnN0YXJ0TWF0Y2goc2VsZWN0ZWRNb2RlLCBzZWxlY3RlZENvdW50LCBnZXRDdXN0b21OYW1lcygpKTtcbiAgfSk7XG5cbiAgYnRuUGxheUFnYWluLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgIGdhbWUucmVzdGFydE1hdGNoKCk7XG4gIH0pO1xuXG4gIGJ0bkNoYW5nZVBsYXllcnMuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgcmVuZGVyTmFtZUlucHV0cygpO1xuICAgIGdhbWUub3BlblNldHVwKCk7XG4gIH0pO1xuXG4gIC8vIFJvbGwgYnV0dG9uXG4gIHJvbGxCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgZ2FtZS5yZXF1ZXN0Um9sbCgpO1xuICB9KTtcblxuICAvLyBUb3AgYmFyIGFjdGlvbnNcbiAgYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICBzb3VuZC50b2dnbGVNdXRlKCk7XG4gICAgc3luY011dGVJY29uKCk7XG4gIH0pO1xuXG4gIGJ0blJlc3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgaWYgKGdhbWUuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICBnYW1lLnN0YXJ0TWF0Y2goc2VsZWN0ZWRNb2RlLCBzZWxlY3RlZENvdW50LCBnZXRDdXN0b21OYW1lcygpKTtcbiAgICB9IGVsc2Uge1xuICAgICAgZ2FtZS5yZXN0YXJ0TWF0Y2goKTtcbiAgICB9XG4gIH0pO1xuXG4gIGJ0bkZ1bGxzY3JlZW4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgc291bmQucGxheSgndWlfY2xpY2snKTtcbiAgICBpZiAoIWRvY3VtZW50LmZ1bGxzY3JlZW5FbGVtZW50KSB7XG4gICAgICBkb2N1bWVudC5kb2N1bWVudEVsZW1lbnQucmVxdWVzdEZ1bGxzY3JlZW4/LigpLmNhdGNoKCgpID0+IHVuZGVmaW5lZCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGRvY3VtZW50LmV4aXRGdWxsc2NyZWVuPy4oKS5jYXRjaCgoKSA9PiB1bmRlZmluZWQpO1xuICAgIH1cbiAgfSk7XG5cbiAgLy8gS2V5Ym9hcmQgc2hvcnRjdXRzIChzYWZlIHdoZW4gdHlwaW5nIGludG8gcGxheWVyIG5hbWUgaW5wdXRzKVxuICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgY29uc3QgYWN0aXZlVGFnID0gZG9jdW1lbnQuYWN0aXZlRWxlbWVudD8udGFnTmFtZTtcbiAgICBjb25zdCBpc1R5cGluZyA9IGFjdGl2ZVRhZyA9PT0gJ0lOUFVUJyB8fCBhY3RpdmVUYWcgPT09ICdURVhUQVJFQSc7XG5cbiAgICBpZiAoaXNUeXBpbmcpIHtcbiAgICAgIGlmIChlLmNvZGUgPT09ICdFbnRlcicgJiYgZ2FtZS5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAoZG9jdW1lbnQuYWN0aXZlRWxlbWVudCBhcyBIVE1MRWxlbWVudCkuYmx1cigpO1xuICAgICAgICBnYW1lLnN0YXJ0TWF0Y2goc2VsZWN0ZWRNb2RlLCBzZWxlY3RlZENvdW50LCBnZXRDdXN0b21OYW1lcygpKTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAoZS5jb2RlID09PSAnU3BhY2UnIHx8IGUuY29kZSA9PT0gJ0VudGVyJykge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgaWYgKGdhbWUuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICAgIGdhbWUuc3RhcnRNYXRjaChzZWxlY3RlZE1vZGUsIHNlbGVjdGVkQ291bnQsIGdldEN1c3RvbU5hbWVzKCkpO1xuICAgICAgfSBlbHNlIGlmIChnYW1lLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgICBnYW1lLnJlc3RhcnRNYXRjaCgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2FtZS5yZXF1ZXN0Um9sbCgpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnS2V5TScpIHtcbiAgICAgIHNvdW5kLnRvZ2dsZU11dGUoKTtcbiAgICAgIHN5bmNNdXRlSWNvbigpO1xuICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnS2V5UicgJiYgZ2FtZS5zY3JlZW4gIT09ICd0aXRsZScpIHtcbiAgICAgIGdhbWUucmVzdGFydE1hdGNoKCk7XG4gICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdLZXlGJykge1xuICAgICAgYnRuRnVsbHNjcmVlbi5jbGljaygpO1xuICAgIH1cbiAgfSk7XG5cbiAgLy8gSGFyZHdhcmUgR2FtZXBhZCBwb2xsaW5nIChBIGJ1dHRvbiB0byBzdGFydC9yb2xsL3Jlc3RhcnQpXG4gIGxldCBwcmV2R2FtZXBhZEEgPSBmYWxzZTtcbiAgY29uc3QgcG9sbEdhbWVwYWQgPSAoKSA9PiB7XG4gICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcz8uKCk7XG4gICAgaWYgKCFwYWRzKSByZXR1cm47XG4gICAgZm9yIChjb25zdCBwYWQgb2YgcGFkcykge1xuICAgICAgaWYgKCFwYWQpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgYVByZXNzZWQgPSBCb29sZWFuKHBhZC5idXR0b25zWzBdPy5wcmVzc2VkKTtcbiAgICAgIGlmIChhUHJlc3NlZCAmJiAhcHJldkdhbWVwYWRBKSB7XG4gICAgICAgIGlmIChnYW1lLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgICAgIGdhbWUuc3RhcnRNYXRjaChzZWxlY3RlZE1vZGUsIHNlbGVjdGVkQ291bnQsIGdldEN1c3RvbU5hbWVzKCkpO1xuICAgICAgICB9IGVsc2UgaWYgKGdhbWUuc2NyZWVuID09PSAnZ2FtZW92ZXInKSB7XG4gICAgICAgICAgZ2FtZS5yZXN0YXJ0TWF0Y2goKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBnYW1lLnJlcXVlc3RSb2xsKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIHByZXZHYW1lcGFkQSA9IGFQcmVzc2VkO1xuICAgICAgYnJlYWs7XG4gICAgfVxuICB9O1xuXG4gIC8vIEV4cG9zZSBkZXRlcm1pbmlzdGljIHdpbmRvdy5nYW1lIGhhbmRsZSBmb3IgcGxheXRlc3RpbmdcbiAgd2luZG93LmdhbWUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgY29uc3QgYWN0aXZlID0gZ2FtZS5wbGF5ZXJzW2dhbWUuY3VycmVudFBsYXllcklkeF0gPz8gZ2FtZS5wbGF5ZXJzWzBdO1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgc2NyZWVuOiBnYW1lLnNjcmVlbixcbiAgICAgICAgc2NvcmU6IGFjdGl2ZSA/IGFjdGl2ZS5wb3NpdGlvbiA6IDEsXG4gICAgICAgIGxpdmVzOiAxLFxuICAgICAgICBwbGF5ZXI6IHtcbiAgICAgICAgICB4OiBhY3RpdmUgPyBNYXRoLnJvdW5kKGFjdGl2ZS52aXN1YWxYKSA6IDAsXG4gICAgICAgICAgeTogYWN0aXZlID8gTWF0aC5yb3VuZChhY3RpdmUudmlzdWFsWSkgOiAwLFxuICAgICAgICAgIHBvc2l0aW9uOiBhY3RpdmUgPyBhY3RpdmUucG9zaXRpb24gOiAxLFxuICAgICAgICAgIHR1cm46IGdhbWUuY3VycmVudFBsYXllcklkeCxcbiAgICAgICAgfSxcbiAgICAgICAgcGxheWVyczogZ2FtZS5wbGF5ZXJzLm1hcCgocCkgPT4gKHtcbiAgICAgICAgICBuYW1lOiBwLm5hbWUsXG4gICAgICAgICAgcG9zaXRpb246IHAucG9zaXRpb24sXG4gICAgICAgICAgaXNBSTogcC5pc0FJLFxuICAgICAgICB9KSksXG4gICAgICAgIHBoYXNlOiBnYW1lLnBoYXNlLFxuICAgICAgICBsYXN0Um9sbDogZ2FtZS5sYXN0Um9sbCxcbiAgICAgICAgd2lubmVyOiBnYW1lLndpbm5lcj8ubmFtZSA/PyBudWxsLFxuICAgICAgICBtdXRlZDogc291bmQuaXNNdXRlZCgpLFxuICAgICAgfTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgIGNvbnN0IHN0ZXBEdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICBnYW1lLnVwZGF0ZShzdGVwRHQpO1xuICAgICAgfVxuICAgICAgZ2FtZS5yZW5kZXIoY3R4KTtcbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgZ2FtZS5wYXVzZWQgPSB0cnVlO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgZ2FtZS5wYXVzZWQgPSBmYWxzZTtcbiAgICB9LFxuICAgIGZvcmNlUm9sbCh2YWx1ZTogbnVtYmVyKSB7XG4gICAgICBnYW1lLmZvcmNlUm9sbCh2YWx1ZSk7XG4gICAgfSxcbiAgICB0cmlnZ2VyU25ha2VEZW1vKHNuYWtlSWQ/OiAnU2ltJyB8ICdTaWonIHwgJ1NoZXInIHwgJ0FpZCcpIHtcbiAgICAgIGdhbWUudHJpZ2dlclNuYWtlRGVtbyhzbmFrZUlkKTtcbiAgICB9LFxuICB9O1xuXG4gIC8vIE1haW4gYW5pbWF0aW9uIGxvb3BcbiAgbGV0IGxhc3RUcyA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICBjb25zdCBsb29wID0gKG5vdzogbnVtYmVyKSA9PiB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjA1LCBNYXRoLm1heCgwLCAobm93IC0gbGFzdFRzKSAvIDEwMDApKTtcbiAgICBsYXN0VHMgPSBub3c7XG5cbiAgICBwb2xsR2FtZXBhZCgpO1xuXG4gICAgaWYgKGRpY2VSb2xsaW5nKSB7XG4gICAgICBkaWNlU3BpblggKz0gZHQgKiA3ODA7XG4gICAgICBkaWNlU3BpblkgKz0gZHQgKiA5NjA7XG4gICAgICBkaWNlQ3ViZS5zdHlsZS50cmFuc2Zvcm0gPSBgcm90YXRlWCgke2RpY2VTcGluWH1kZWcpIHJvdGF0ZVkoJHtkaWNlU3Bpbll9ZGVnKWA7XG4gICAgfVxuXG4gICAgZ2FtZS51cGRhdGUoZHQpO1xuICAgIGdhbWUucmVuZGVyKGN0eCk7XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKGxvb3ApO1xuICB9O1xuXG4gIHJlcXVlc3RBbmltYXRpb25GcmFtZShsb29wKTtcbn1cblxuYm9vdCgpO1xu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
