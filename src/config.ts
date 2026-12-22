import type { BoardLayout, LadderDef, Point, SnakeDef } from './types';

export const BOARD_ROWS = 5;
export const BOARD_COLS = 10;
export const TOTAL_SQUARES = 50;

export const PLAYER_THEMES = [
  { name: 'Player 1', shortLabel: 'P1', color: '#F5D061', glow: 'rgba(245, 208, 97, 0.85)' },
  { name: 'Player 2', shortLabel: 'P2', color: '#38E8FF', glow: 'rgba(56, 232, 255, 0.85)' },
  { name: 'Player 3', shortLabel: 'P3', color: '#FF4D7D', glow: 'rgba(255, 77, 125, 0.85)' },
  { name: 'Player 4', shortLabel: 'P4', color: '#B36BFF', glow: 'rgba(179, 107, 255, 0.85)' },
];

export const LADDERS: LadderDef[] = [
  { id: 'L1', from: 3, to: 16 },
  { id: 'L2', from: 11, to: 28 },
  { id: 'L3', from: 20, to: 37 },
  { id: 'L4', from: 32, to: 46 },
];

export const SNAKES: SnakeDef[] = [
  {
    id: 'Sim',
    name: 'Simon sir',
    head: 47,
    tail: 19,
    imagePath: 'assets/snakes/Sim.png',
    bodyPrimary: '#2F9E44',
    bodySecondary: '#F5D061',
    bellyColor: '#E9C46A',
    captions: [
      'Simon sir got you! Poli sanam!',
      'Simon sir says: Ente ponno, down you go!',
    ],
    curveSign: 1,
  },
  {
    id: 'Sij',
    name: 'Siju sir',
    head: 38,
    tail: 14,
    imagePath: 'assets/snakes/Sij.png',
    bodyPrimary: '#2F9E44',
    bodySecondary: '#F5D061',
    bellyColor: '#E9C46A',
    captions: [
      'Siju sir says: Back you go, mone!',
      'Siju sir caught you! Adipoli slide!',
    ],
    curveSign: -1,
  },
  {
    id: 'Sher',
    name: 'Sherin Miss',
    head: 29,
    tail: 9,
    imagePath: 'assets/snakes/Sher.png',
    bodyPrimary: '#2F9E44',
    bodySecondary: '#F5D061',
    bellyColor: '#E9C46A',
    captions: [
      'Sherin Miss strikes! Scene contra!',
      'Sherin Miss says: Poyi poyi, back to 9!',
    ],
    curveSign: 1,
  },
  {
    id: 'Aid',
    name: 'Aida Miss',
    head: 22,
    tail: 4,
    imagePath: 'assets/snakes/Aid.png',
    bodyPrimary: '#2F9E44',
    bodySecondary: '#F5D061',
    bellyColor: '#E9C46A',
    captions: [
      'Aida Miss caught you slipping! Ayyo!',
      'Aida Miss says: Nice try, machane!',
    ],
    curveSign: -1,
  },
];

/**
 * Converts a 1-based square number (1..50) into 0-based grid coordinates.
 * Row 0 is the bottom row (squares 1..10 left-to-right).
 * Odd rows go right-to-left, even rows go left-to-right (continuous zig-zag).
 */
export function squareToGrid(sq: number): { row: number; col: number } {
  const clamped = Math.max(1, Math.min(TOTAL_SQUARES, sq));
  const zeroBased = clamped - 1;
  const row = Math.floor(zeroBased / BOARD_COLS);
  const offset = zeroBased % BOARD_COLS;
  const col = row % 2 === 0 ? offset : BOARD_COLS - 1 - offset;
  return { row, col };
}

export function squareToCenter(sq: number, layout: BoardLayout): Point {
  const { row, col } = squareToGrid(sq);
  const visualRow = BOARD_ROWS - 1 - row; // row 4 is at top (y = 0)
  return {
    x: layout.boardX + (col + 0.5) * layout.cellW,
    y: layout.boardY + (visualRow + 0.5) * layout.cellH,
  };
}

/**
 * Evaluates a smooth cubic S-curve spine for a snake from head (t=0) to tail (t=1).
 */
export function sampleSnakeSpine(snake: SnakeDef, layout: BoardLayout, t: number): Point {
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
    y: p0.y + dy * 0.33 + ny * amp,
  };
  const p2 = {
    x: p0.x + dx * 0.68 - nx * amp * 0.9,
    y: p0.y + dy * 0.68 - ny * amp * 0.9,
  };

  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;

  return {
    x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
    y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y,
  };
}

export function computeBoardLayout(canvasW: number, canvasH: number): BoardLayout {
  const padX = Math.max(14, canvasW * 0.032);
  const padTop = Math.max(22, canvasH * 0.065); // extra headroom for top-row snake head (Sim on 47)
  const padBottom = Math.max(14, canvasH * 0.038);

  const availW = Math.max(100, canvasW - padX * 2);
  const availH = Math.max(100, canvasH - padTop - padBottom);

  // Target aspect ratio of 10 cols x 5 rows = 2 : 1 (slightly taller cells on portrait for readability)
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
    cellH: boardH / BOARD_ROWS,
  };
}
