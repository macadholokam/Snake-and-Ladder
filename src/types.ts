export type GameScreen = 'title' | 'playing' | 'gameover';
export type GameMode = 'ai' | 'local';

export interface Player {
  id: number;
  name: string;
  shortLabel: string;
  isAI: boolean;
  color: string;
  glow: string;
  position: number; // 1..50 (starts at 1)
  visualX: number;
  visualY: number;
  hopHeight: number;
  scale: number;
  alpha: number;
  rolls: number;
  laddersClimbed: number;
  snakeBites: number;
}

export interface LadderDef {
  id: string;
  from: number;
  to: number;
}

export interface SnakeDef {
  id: 'Sim' | 'Sij' | 'Sher' | 'Aid';
  name: string;
  head: number;
  tail: number;
  imagePath: string;
  bodyPrimary: string;
  bodySecondary: string;
  bellyColor: string;
  captions: string[];
  curveSign: number; // -1 or 1 to shape S-curve
}

export interface BoardLayout {
  canvasW: number;
  canvasH: number;
  boardX: number;
  boardY: number;
  boardW: number;
  boardH: number;
  cellW: number;
  cellH: number;
}

export interface Point {
  x: number;
  y: number;
}

export type TurnPhase =
  | 'idle'
  | 'rolling'
  | 'hopping'
  | 'ladder_lift'
  | 'snake_zoom'
  | 'snake_chomp'
  | 'snake_bulge'
  | 'snake_spit'
  | 'snake_settle';

export interface SnakeEatState {
  snake: SnakeDef;
  playerIdx: number;
  phaseTimer: number;
  bulgeT: number; // 0..1 along snake spine
  headScale: number;
  headOffsetX: number;
  headOffsetY: number;
  caption: string;
}

export interface LadderLiftState {
  ladder: LadderDef;
  playerIdx: number;
  t: number; // 0..1
  startPos: Point;
  endPos: Point;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  shape: 'sparkle' | 'circle' | 'confetti' | 'star';
  rotation: number;
  vRot: number;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number;
    lives: number;
    player: { x: number; y: number; position: number; turn: number };
    players: Array<{ name: string; position: number; isAI: boolean }>;
    phase: TurnPhase;
    lastRoll: number;
    winner: string | null;
    muted: boolean;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  forceRoll?(value: number): void;
  triggerSnakeDemo?(snakeId?: 'Sim' | 'Sij' | 'Sher' | 'Aid'): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
