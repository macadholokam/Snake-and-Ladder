import {
  LADDERS,
  PLAYER_THEMES,
  SNAKES,
  TOTAL_SQUARES,
  computeBoardLayout,
  sampleSnakeSpine,
  squareToCenter,
} from './config';
import { BoardRenderer } from './renderer';
import { SoundController } from './sound';
import type {
  BoardLayout,
  GameMode,
  GameScreen,
  LadderLiftState,
  Particle,
  Player,
  SnakeDef,
  SnakeEatState,
  TurnPhase,
} from './types';

export interface UIHooks {
  onPlayersChanged(players: Player[], activeIdx: number): void;
  onTurnStatus(text: string, rollEnabled: boolean, btnLabel: string): void;
  onDiceVisual(value: number, rolling: boolean): void;
  onToast(text: string | null): void;
  onSnakePopup(snake: SnakeDef | null, caption?: string, victim?: Player | null): void;
  onScreenChanged(screen: GameScreen, winner?: Player | null): void;
}

function makeTokenLabel(name: string, index: number, isAI: boolean): string {
  if (isAI) return 'AI';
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

export class SnakesAndLaddersGame {
  public screen: GameScreen = 'title';
  public mode: GameMode = 'ai';
  public playerCount = 2;
  public customNames: string[] = [];
  public players: Player[] = [];
  public currentPlayerIdx = 0;
  public phase: TurnPhase = 'idle';
  public lastRoll = 6;
  public winner: Player | null = null;
  public paused = false;

  private layout: BoardLayout;
  private time = 0;
  private particles: Particle[] = [];

  // Camera state
  private cameraZoom = 1;
  private targetZoom = 1;
  private cameraFocusX = 0;
  private cameraFocusY = 0;
  private targetFocusX = 0;
  private targetFocusY = 0;
  private shakeTimer = 0;
  private shakeIntensity = 0;

  // Turn animation state
  private rollTimer = 0;
  private pendingRollValue = 1;
  private queuedRollOverride: number | null = null;
  private aiThinkTimer = 0;
  private luckySixEarned = false;

  // Hop queue
  private hopQueue: number[] = [];
  private hopFrom = 1;
  private hopTo = 1;
  private hopProgress = 0;
  private readonly hopDuration = 0.22;

  // Ladder lift & Snake eat states
  private ladderLift: LadderLiftState | null = null;
  private snakeEat: SnakeEatState | null = null;
  private highlightSquare: number | null = null;
  private toastTimer = 0;

  constructor(
    private renderer: BoardRenderer,
    private sound: SoundController,
    private ui: UIHooks,
    initialW: number,
    initialH: number
  ) {
    this.layout = computeBoardLayout(initialW, initialH);
    this.resetCameraImmediate();
    this.setupPlayers('ai', 2);
  }

  resize(w: number, h: number): void {
    this.layout = computeBoardLayout(w, h);
    if (this.phase === 'idle' || this.screen !== 'playing') {
      this.resetCameraImmediate();
    }
    this.syncAllPlayerPositions();
  }

  setupPlayers(mode: GameMode, count: number, customNames?: string[]): void {
    this.mode = mode;
    this.playerCount = Math.max(1, Math.min(4, count));
    if (customNames) {
      this.customNames = customNames.slice();
    }
    this.players = [];

    const total = mode === 'ai' ? 2 : this.playerCount;
    for (let i = 0; i < total; i++) {
      const theme = PLAYER_THEMES[i];
      const isAI = mode === 'ai' && i === 1;
      const rawName = (this.customNames[i] ?? '').trim();
      const displayName = isAI ? 'AI' : rawName || theme.name;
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
        snakeBites: 0,
      });
    }

    this.currentPlayerIdx = 0;
    this.phase = 'idle';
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

  startMatch(mode: GameMode, count: number, customNames?: string[]): void {
    this.sound.unlockAndStartBgm();
    this.sound.play('ui_click');
    this.setupPlayers(mode, count, customNames);
    this.screen = 'playing';
    this.ui.onScreenChanged('playing', null);
    this.ui.onDiceVisual(this.lastRoll, false);
  }

  restartMatch(): void {
    this.sound.unlockAndStartBgm();
    this.sound.play('ui_click');
    this.setupPlayers(this.mode, this.playerCount, this.customNames);
    this.screen = 'playing';
    this.ui.onScreenChanged('playing', null);
    this.ui.onDiceVisual(this.lastRoll, false);
  }

  openSetup(): void {
    this.sound.play('ui_click');
    this.setupPlayers(this.mode, this.playerCount, this.customNames);
    this.screen = 'title';
    this.ui.onScreenChanged('title', null);
  }

  forceRoll(value: number): void {
    this.queuedRollOverride = Math.max(1, Math.min(6, Math.round(value)));
  }

  triggerSnakeDemo(snakeId: 'Sim' | 'Sij' | 'Sher' | 'Aid' = 'Sim'): void {
    if (this.screen !== 'playing') {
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

  requestRoll(): void {
    if (this.screen !== 'playing' || this.phase !== 'idle') return;
    const current = this.players[this.currentPlayerIdx];
    if (!current || current.isAI) return;
    this.sound.unlockAndStartBgm();
    this.beginDiceRoll();
  }

  private beginDiceRoll(): void {
    this.phase = 'rolling';
    this.rollTimer = 0.56;
    const roll = this.queuedRollOverride ?? Math.floor(Math.random() * 6) + 1;
    this.queuedRollOverride = null;
    this.pendingRollValue = roll;
    this.players[this.currentPlayerIdx].rolls += 1;

    this.sound.play('dice_roll');
    this.ui.onDiceVisual(roll, true);
    this.ui.onTurnStatus(`${this.players[this.currentPlayerIdx].name} rolling...`, false, 'ROLLING...');
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(14);
    }
  }

  update(dt: number): void {
    if (this.paused) return;
    const clampedDt = Math.min(dt, 0.05);
    this.time += clampedDt;

    // Smooth camera interpolation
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

    if (this.screen === 'gameover') {
      // Keep celebratory confetti falling gently
      if (Math.random() < clampedDt * 24) {
        this.spawnConfettiBurst(3);
      }
      return;
    }

    if (this.screen !== 'playing') return;

    // AI auto-roll when idle
    if (this.phase === 'idle') {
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

    if (this.phase === 'rolling') {
      this.rollTimer -= clampedDt;
      if (this.rollTimer <= 0) {
        this.lastRoll = this.pendingRollValue;
        this.ui.onDiceVisual(this.lastRoll, false);
        this.startHopSequence(this.lastRoll);
      }
      return;
    }

    if (this.phase === 'hopping') {
      this.updateHopping(clampedDt);
      return;
    }

    if (this.phase === 'ladder_lift') {
      this.updateLadderLift(clampedDt);
      return;
    }

    if (
      this.phase === 'snake_zoom' ||
      this.phase === 'snake_chomp' ||
      this.phase === 'snake_bulge' ||
      this.phase === 'snake_spit' ||
      this.phase === 'snake_settle'
    ) {
      this.updateSnakeEat(clampedDt);
    }
  }

  render(ctx: CanvasRenderingContext2D): void {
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
      highlightSquare: this.highlightSquare,
    });
  }

  private startHopSequence(roll: number): void {
    const player = this.players[this.currentPlayerIdx];
    this.luckySixEarned = roll === 6;

    if (this.luckySixEarned) {
      this.sound.play('lucky_six');
      this.showToast('LUCKY 6 BOOST! BONUS TURN!', 1.8);
      this.spawnSparkles(player.visualX, player.visualY, 16, '#FFE68A');
    }

    // Build tile-by-tile path; bounce back cleanly if overshooting 50
    const path: number[] = [];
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
      this.showToast('BOUNCE BACK FROM 50!', 1.5);
    }

    this.hopQueue = path;
    this.phase = 'hopping';
    this.advanceNextHop();
  }

  private advanceNextHop(): void {
    const player = this.players[this.currentPlayerIdx];
    const nextSq = this.hopQueue.shift();
    if (nextSq === undefined) {
      player.hopHeight = 0;
      this.highlightSquare = null;
      this.resolveLandingSquare();
      return;
    }

    this.hopFrom = player.position;
    this.hopTo = nextSq;
    this.hopProgress = 0;
    this.highlightSquare = nextSq;
    this.sound.play('hop', 0.93 + Math.random() * 0.14);
  }

  private updateHopping(dt: number): void {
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

  private resolveLandingSquare(): void {
    const player = this.players[this.currentPlayerIdx];

    // Check Victory first!
    if (player.position === TOTAL_SQUARES) {
      this.triggerVictory(player);
      return;
    }

    // Check Golden Ladders
    const ladder = LADDERS.find((l) => l.from === player.position);
    if (ladder) {
      player.laddersClimbed += 1;
      this.sound.play('ladder_chime');
      this.showToast(`GOLDEN LADDER! ${ladder.from} → ${ladder.to}`, 1.7);
      this.ladderLift = {
        ladder,
        playerIdx: this.currentPlayerIdx,
        t: 0,
        startPos: squareToCenter(ladder.from, this.layout),
        endPos: squareToCenter(ladder.to, this.layout),
      };
      this.phase = 'ladder_lift';
      return;
    }

    // Check Friend Snakes!
    const snake = SNAKES.find((s) => s.head === player.position);
    if (snake) {
      player.snakeBites += 1;
      this.beginSnakeEat(snake);
      return;
    }

    this.finishTurn();
  }

  private updateLadderLift(dt: number): void {
    if (!this.ladderLift) return;
    const lift = this.ladderLift;
    const player = this.players[lift.playerIdx];

    lift.t = Math.min(1, lift.t + dt / 0.92);
    const ease = 1 - Math.pow(1 - lift.t, 3);
    player.visualX = lift.startPos.x + (lift.endPos.x - lift.startPos.x) * ease;
    player.visualY = lift.startPos.y + (lift.endPos.y - lift.startPos.y) * ease;
    player.hopHeight = Math.sin(lift.t * Math.PI) * 10;

    if (Math.random() < dt * 36) {
      this.spawnSparkles(player.visualX, player.visualY + 8, 2, '#FFE68A');
    }

    if (lift.t >= 1) {
      player.position = lift.ladder.to;
      player.visualX = lift.endPos.x;
      player.visualY = lift.endPos.y;
      player.hopHeight = 0;
      this.spawnSparkles(lift.endPos.x, lift.endPos.y, 18, '#F5D061');
      this.ladderLift = null;
      this.ui.onPlayersChanged(this.players, this.currentPlayerIdx);

      if (player.position === TOTAL_SQUARES) {
        this.triggerVictory(player);
      } else {
        this.finishTurn();
      }
    }
  }

  private beginSnakeEat(snake: SnakeDef): void {
    const caption = snake.captions[Math.floor(Math.random() * snake.captions.length)];
    this.snakeEat = {
      snake,
      playerIdx: this.currentPlayerIdx,
      phaseTimer: 0,
      bulgeT: -1,
      headScale: 1,
      headOffsetX: 0,
      headOffsetY: 0,
      caption,
    };

    const headPt = squareToCenter(snake.head, this.layout);
    const tailPt = squareToCenter(snake.tail, this.layout);
    // Focus slightly toward the head first
    this.targetZoom = 1.38;
    this.targetFocusX = headPt.x * 0.72 + tailPt.x * 0.28;
    this.targetFocusY = headPt.y * 0.72 + tailPt.y * 0.28;

    this.phase = 'snake_zoom';
    this.ui.onTurnStatus(`${snake.name} strikes!`, false, 'CHOMP!');
  }

  private updateSnakeEat(dt: number): void {
    if (!this.snakeEat) return;
    const eat = this.snakeEat;
    const player = this.players[eat.playerIdx];
    const headPt = squareToCenter(eat.snake.head, this.layout);
    const tailPt = squareToCenter(eat.snake.tail, this.layout);

    eat.phaseTimer += dt;

    if (this.phase === 'snake_zoom') {
      const t = Math.min(1, eat.phaseTimer / 0.38);
      eat.headScale = 1 + t * 0.14;
      if (eat.phaseTimer >= 0.38) {
        this.phase = 'snake_chomp';
        eat.phaseTimer = 0;
        this.sound.play('snake_chomp');
        this.ui.onSnakePopup(eat.snake, eat.caption, player);
        this.triggerShake(6, 0.22);
      }
      return;
    }

    if (this.phase === 'snake_chomp') {
      const dur = 0.82;
      const t = Math.min(1, eat.phaseTimer / dur);

      // Snake lunges & grows slightly to chomp the token
      const lunge = Math.sin(t * Math.PI);
      eat.headScale = 1.14 + lunge * 0.3;
      eat.headOffsetY = -lunge * 10;

      // Player token slides right into the snake's mouth and shrinks
      const mouthX = headPt.x;
      const mouthY = headPt.y - Math.min(this.layout.cellW, this.layout.cellH) * 0.22;
      player.visualX = headPt.x + (mouthX - headPt.x) * t;
      player.visualY = headPt.y + (mouthY - headPt.y) * t;
      player.scale = Math.max(0.05, 1 - t * 0.95);
      player.alpha = Math.max(0, 1 - Math.max(0, (t - 0.55) / 0.45));

      if (t > 0.35 && t < 0.45 && Math.random() < 0.5) {
        this.spawnSparkles(mouthX, mouthY, 4, '#FF8C69');
      }

      if (eat.phaseTimer >= dur) {
        eat.headScale = 1.06;
        eat.headOffsetY = 0;
        player.alpha = 0;
        eat.bulgeT = 0;
        eat.phaseTimer = 0;
        this.phase = 'snake_bulge';
        this.sound.play('snake_bulge');
        // Pan camera smoothly down toward the tail
        this.targetFocusX = headPt.x * 0.35 + tailPt.x * 0.65;
        this.targetFocusY = headPt.y * 0.35 + tailPt.y * 0.65;
      }
      return;
    }

    if (this.phase === 'snake_bulge') {
      const dur = 0.98;
      const t = Math.min(1, eat.phaseTimer / dur);
      // Smooth ease-in-out bulge traveling from head (0) to tail (1)
      eat.bulgeT = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

      const pt = sampleSnakeSpine(eat.snake, this.layout, eat.bulgeT);
      player.visualX = pt.x;
      player.visualY = pt.y;

      if (eat.phaseTimer >= dur) {
        eat.bulgeT = -1;
        eat.phaseTimer = 0;
        this.phase = 'snake_spit';
        player.position = eat.snake.tail;
        player.visualX = tailPt.x;
        player.visualY = tailPt.y;
        player.alpha = 1;
        player.scale = 0.2;
        this.sound.play('snake_boing');
        this.triggerShake(10, 0.32);
        this.spawnSparkles(tailPt.x, tailPt.y, 20, player.color);
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate([25, 40, 25]);
        }
        this.ui.onPlayersChanged(this.players, this.currentPlayerIdx);
      }
      return;
    }

    if (this.phase === 'snake_spit') {
      const dur = 0.52;
      const t = Math.min(1, eat.phaseTimer / dur);
      // Cartoon spring boing pop-out
      const overshoot = 1 + Math.sin(t * Math.PI * 1.5) * (1 - t) * 0.45;
      player.scale = Math.min(1.25, 0.2 + t * 0.8) * overshoot;
      player.hopHeight = Math.abs(Math.sin(t * Math.PI * 2)) * (1 - t * 0.6) * 28;
      eat.headScale = 1.06 - t * 0.06;

      if (eat.phaseTimer >= dur) {
        player.scale = 1;
        player.hopHeight = 0;
        eat.headScale = 1;
        eat.phaseTimer = 0;
        this.phase = 'snake_settle';
        this.resetCameraTarget();
      }
      return;
    }

    if (this.phase === 'snake_settle') {
      if (eat.phaseTimer >= 0.42) {
        this.snakeEat = null;
        this.ui.onSnakePopup(null);
        this.finishTurn();
      }
    }
  }

  private finishTurn(): void {
    this.phase = 'idle';
    this.aiThinkTimer = 0;

    if (!this.luckySixEarned) {
      this.currentPlayerIdx = (this.currentPlayerIdx + 1) % this.players.length;
    } else {
      this.luckySixEarned = false;
    }

    this.ui.onPlayersChanged(this.players, this.currentPlayerIdx);
    this.updateTurnPrompt();
  }

  private triggerVictory(winner: Player): void {
    this.winner = winner;
    this.screen = 'gameover';
    this.phase = 'idle';
    this.resetCameraTarget();
    this.sound.play('victory');
    this.spawnConfettiBurst(85);
    this.ui.onScreenChanged('gameover', winner);
  }

  private updateTurnPrompt(): void {
    const p = this.players[this.currentPlayerIdx];
    if (!p) return;
    if (p.isAI) {
      this.ui.onTurnStatus(`${p.name} thinking...`, false, 'BOT TURN');
    } else {
      this.ui.onTurnStatus(`${p.name}'s Turn`, true, 'ROLL DICE');
    }
  }

  private showToast(text: string, duration = 1.6): void {
    this.toastTimer = duration;
    this.ui.onToast(text);
  }

  private triggerShake(intensity: number, duration: number): void {
    this.shakeIntensity = intensity;
    this.shakeTimer = duration;
  }

  private resetCameraImmediate(): void {
    this.cameraZoom = 1;
    this.targetZoom = 1;
    this.cameraFocusX = this.layout.canvasW / 2;
    this.cameraFocusY = this.layout.canvasH / 2;
    this.targetFocusX = this.cameraFocusX;
    this.targetFocusY = this.cameraFocusY;
  }

  private resetCameraTarget(): void {
    this.targetZoom = 1;
    this.targetFocusX = this.layout.canvasW / 2;
    this.targetFocusY = this.layout.canvasH / 2;
  }

  private syncAllPlayerPositions(): void {
    for (const p of this.players) {
      const pt = squareToCenter(p.position, this.layout);
      p.visualX = pt.x;
      p.visualY = pt.y;
    }
  }

  private spawnSparkles(x: number, y: number, count: number, color: string): void {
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
        color: i % 3 === 0 ? '#FFFFFF' : color,
        alpha: 1,
        life,
        maxLife: life,
        shape: 'sparkle',
        rotation: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 8,
      });
    }
  }

  private spawnConfettiBurst(count: number): void {
    const colors = ['#F5D061', '#FFE89A', '#38E8FF', '#FF4D7D', '#B36BFF', '#52D17A'];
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
        shape: 'confetti',
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 10,
      });
    }
  }

  private updateParticles(dt: number): void {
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
      if (p.shape === 'confetti') {
        p.vx += Math.sin(this.time * 5 + i) * 12 * dt;
      } else {
        p.vy += 120 * dt;
      }
      p.alpha = Math.min(1, p.life / (p.maxLife * 0.4));
    }
  }
}
