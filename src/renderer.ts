import {
  BOARD_COLS,
  BOARD_ROWS,
  LADDERS,
  SNAKES,
  sampleSnakeSpine,
  squareToCenter,
  squareToGrid,
} from './config';
import type {
  BoardLayout,
  LadderLiftState,
  Particle,
  Player,
  Point,
  SnakeDef,
  SnakeEatState,
} from './types';

export interface RenderContextState {
  layout: BoardLayout;
  players: Player[];
  currentPlayerIdx: number;
  time: number;
  cameraZoom: number;
  cameraFocusX: number;
  cameraFocusY: number;
  shakeX: number;
  shakeY: number;
  snakeEat: SnakeEatState | null;
  ladderLift: LadderLiftState | null;
  particles: Particle[];
  highlightSquare: number | null;
}

export class BoardRenderer {
  private snakeImages = new Map<string, HTMLImageElement>();

  async loadImages(): Promise<void> {
    await Promise.all(
      SNAKES.map(
        (s) =>
          new Promise<void>((resolve) => {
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

  render(ctx: CanvasRenderingContext2D, state: RenderContextState): void {
    const { layout, time, cameraZoom, cameraFocusX, cameraFocusY, shakeX, shakeY } = state;
    const { canvasW, canvasH } = layout;

    ctx.save();
    ctx.clearRect(0, 0, canvasW, canvasH);

    // Apply camera zoom & focus + screen shake
    const cx = canvasW / 2;
    const cy = canvasH / 2;
    ctx.translate(cx + shakeX, cy + shakeY);
    ctx.scale(cameraZoom, cameraZoom);
    ctx.translate(-cameraFocusX, -cameraFocusY);

    this.drawBoardBase(ctx, layout, time, state.highlightSquare);
    this.drawLadders(ctx, layout, time);

    // Draw non-active snakes (bodies + heads) first so spotlight dims them cleanly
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

    // Spotlight dim when a snake is actively eating a player
    if (state.snakeEat) {
      ctx.save();
      ctx.fillStyle = 'rgba(6, 6, 10, 0.56)';
      ctx.fillRect(-canvasW, -canvasH, canvasW * 3, canvasH * 3);
      ctx.restore();

      const victim = state.players[state.snakeEat.playerIdx];
      this.drawSnakeBody(ctx, state.snakeEat.snake, layout, time, state.snakeEat, victim);
    }

    // Draw shimmering gold Magic Carpet lift beneath climbing player
    if (state.ladderLift) {
      this.drawMagicCarpet(ctx, state.ladderLift, layout, time);
    }

    // Draw player tokens
    this.drawPlayers(ctx, state);

    // Draw active eating snake head ON TOP of shrinking player during chomp so player goes INTO mouth
    if (state.snakeEat) {
      this.drawSnakeHead(ctx, state.snakeEat.snake, layout, time, state.snakeEat);
    }

    // Draw world-space particles
    this.drawParticles(ctx, state.particles, false);

    ctx.restore();

    // Draw screen-space confetti particles (unaffected by camera zoom)
    this.drawParticles(ctx, state.particles, true);
  }

  private drawBoardBase(
    ctx: CanvasRenderingContext2D,
    layout: BoardLayout,
    time: number,
    highlightSquare: number | null
  ): void {
    const { boardX, boardY, boardW, boardH, cellW, cellH } = layout;
    const fontFamily = '"Montserrat", "Century Gothic", "Avenir Next", system-ui, sans-serif';

    // Outer shiny metallic golden frame with multi-stop lustre, bevels, and warm specular glow
    const framePad = Math.max(9, Math.min(cellW, cellH) * 0.19);
    const fx = boardX - framePad;
    const fy = boardY - framePad;
    const fw = boardW + framePad * 2;
    const fh = boardH + framePad * 2;
    const outerRadius = 14;

    // 1. Soft warm golden specular ambient glow
    ctx.save();
    ctx.shadowColor = 'rgba(245, 208, 97, 0.42)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 0;
    this.roundRect(ctx, fx, fy, fw, fh, outerRadius);
    ctx.fillStyle = '#C99B2E';
    ctx.fill();
    ctx.restore();

    // 2. Grounded drop shadow + rich 7-stop metallic gold gradient body
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.82)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 10;

    const frameGrad = ctx.createLinearGradient(fx, fy, fx + fw, fy + fh);
    frameGrad.addColorStop(0.0, '#FFF5C4');
    frameGrad.addColorStop(0.14, '#E8C04F');
    frameGrad.addColorStop(0.32, '#9E7318');
    frameGrad.addColorStop(0.5, '#FFF8D6');
    frameGrad.addColorStop(0.68, '#C99728');
    frameGrad.addColorStop(0.86, '#7E5A0F');
    frameGrad.addColorStop(1.0, '#F6D778');
    this.roundRect(ctx, fx, fy, fw, fh, outerRadius);
    ctx.fillStyle = frameGrad;
    ctx.fill();
    ctx.restore();

    // 3. Subtle moving specular sheen across the metallic border
    ctx.save();
    this.roundRect(ctx, fx, fy, fw, fh, outerRadius);
    ctx.clip();
    const sheenPos = ((Math.sin(time * 0.55) + 1) * 0.5) * (fw + fh) - fh * 0.5;
    const sheenGrad = ctx.createLinearGradient(
      fx + sheenPos - 80,
      fy,
      fx + sheenPos + 80,
      fy + fh * 0.65
    );
    sheenGrad.addColorStop(0, 'rgba(255, 250, 220, 0)');
    sheenGrad.addColorStop(0.5, 'rgba(255, 252, 232, 0.36)');
    sheenGrad.addColorStop(1, 'rgba(255, 250, 220, 0)');
    ctx.fillStyle = sheenGrad;
    ctx.fillRect(fx, fy, fw, fh);
    ctx.restore();

    // 4. Crisp outer bright specular bevel & inner metallic groove
    ctx.save();
    this.roundRect(ctx, fx + 1, fy + 1, fw - 2, fh - 2, outerRadius - 1);
    const bevelGrad = ctx.createLinearGradient(fx, fy, fx + fw, fy + fh);
    bevelGrad.addColorStop(0, 'rgba(255, 252, 230, 0.92)');
    bevelGrad.addColorStop(0.45, 'rgba(245, 208, 97, 0.45)');
    bevelGrad.addColorStop(1, 'rgba(92, 62, 10, 0.85)');
    ctx.strokeStyle = bevelGrad;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Recessed obsidian inlay channel
    const inlayPad = Math.max(3, framePad * 0.36);
    this.roundRect(
      ctx,
      boardX - inlayPad,
      boardY - inlayPad,
      boardW + inlayPad * 2,
      boardH + inlayPad * 2,
      9
    );
    ctx.fillStyle = '#09090D';
    ctx.fill();

    // Inner bright gold hairline fillet framing the tiles
    this.roundRect(ctx, boardX - 1.5, boardY - 1.5, boardW + 3, boardH + 3, 7);
    ctx.strokeStyle = 'rgba(255, 232, 148, 0.72)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();

    const snakeHeadSet = new Set(SNAKES.map((s) => s.head));
    const ladderStartSet = new Set(LADDERS.map((l) => l.from));

    // Draw all 50 squares in alternating Gold (odd: 1, 3, 5...) and Black (even: 2, 4, 6...)
    for (let sq = 1; sq <= 50; sq++) {
      const { row, col } = squareToGrid(sq);
      const visualRow = BOARD_ROWS - 1 - row;
      const x = boardX + col * cellW;
      const y = boardY + visualRow * cellH;
      const isGoldTile = sq % 2 === 1;

      // Tile fill
      if (sq === 50) {
        // Square 50 (even -> luxury black with subtle royal golden radial glow)
        const g = ctx.createRadialGradient(
          x + cellW * 0.5,
          y + cellH * 0.5,
          2,
          x + cellW * 0.5,
          y + cellH * 0.5,
          Math.max(cellW, cellH) * 0.78
        );
        g.addColorStop(0, '#3D2F0E');
        g.addColorStop(0.65, '#19140A');
        g.addColorStop(1, '#0E0E12');
        ctx.fillStyle = g;
      } else if (isGoldTile) {
        // Brushed warm metallic gold tile
        const g = ctx.createLinearGradient(x, y, x + cellW, y + cellH);
        g.addColorStop(0, '#E6C460');
        g.addColorStop(0.5, '#CCA034');
        g.addColorStop(1, '#B38520');
        ctx.fillStyle = g;
      } else {
        // Sleek matte obsidian black tile
        const g = ctx.createLinearGradient(x, y, x + cellW, y + cellH);
        g.addColorStop(0, '#18181F');
        g.addColorStop(1, '#0D0D12');
        ctx.fillStyle = g;
      }
      ctx.fillRect(x + 0.6, y + 0.6, cellW - 1.2, cellH - 1.2);

      // Subtle satin top-left sheen on gold tiles
      if (isGoldTile) {
        ctx.fillStyle = 'rgba(255, 248, 212, 0.14)';
        ctx.fillRect(x + 1, y + 1, cellW - 2, Math.max(2, cellH * 0.14));
      }

      // Crisp inner tile border
      ctx.strokeStyle =
        sq === 50
          ? '#F6D778'
          : highlightSquare === sq
            ? '#FFF5C4'
            : isGoldTile
              ? 'rgba(72, 50, 8, 0.32)'
              : 'rgba(212, 175, 55, 0.24)';
      ctx.lineWidth = sq === 50 || highlightSquare === sq ? 2 : 0.85;
      ctx.strokeRect(x + 1, y + 1, cellW - 2, cellH - 2);

      // Special tile aura (subtle & aesthetic)
      if (ladderStartSet.has(sq)) {
        const pulse = 0.12 + 0.07 * Math.sin(time * 3.0 + sq);
        ctx.fillStyle = isGoldTile
          ? `rgba(255, 250, 215, ${(pulse * 1.4).toFixed(3)})`
          : `rgba(245, 208, 97, ${pulse.toFixed(3)})`;
        ctx.fillRect(x + 2, y + 2, cellW - 4, cellH - 4);
      } else if (snakeHeadSet.has(sq)) {
        const pulse = 0.1 + 0.06 * Math.sin(time * 3.8 + sq);
        ctx.fillStyle = `rgba(220, 58, 58, ${pulse.toFixed(3)})`;
        ctx.fillRect(x + 2, y + 2, cellW - 4, cellH - 4);
      }

      // Square number in crisp top-left corner with high contrast on both gold & black tiles
      const fontSize = Math.max(9.5, Math.min(cellW, cellH) * 0.23);
      ctx.font = `700 ${fontSize}px ${fontFamily}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle =
        sq === 50
          ? '#FFE89A'
          : isGoldTile
            ? '#15120A'
            : '#F2CE68';
      ctx.fillText(String(sq), x + Math.max(4, cellW * 0.085), y + Math.max(3, cellH * 0.08));

      // START & FINISH badges
      if (sq === 1) {
        ctx.font = `700 ${Math.max(8, fontSize * 0.72)}px ${fontFamily}`;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.fillStyle = 'rgba(20, 17, 10, 0.82)';
        ctx.fillText('START', x + cellW - 4, y + cellH - 3);
      } else if (sq === 50) {
        const crownPulse = 0.85 + 0.15 * Math.sin(time * 3.6);
        ctx.font = `700 ${Math.max(9.5, fontSize * 1.05)}px ${fontFamily}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = `rgba(255, 228, 128, ${crownPulse.toFixed(2)})`;
        ctx.fillText('★ WIN', x + cellW * 0.52, y + cellH * 0.62);
      }

      // Subtle zig-zag row direction arrows
      if (sq === 10 || sq === 20 || sq === 30 || sq === 40) {
        ctx.fillStyle = isGoldTile ? 'rgba(20, 17, 10, 0.42)' : 'rgba(242, 206, 104, 0.36)';
        ctx.font = `700 ${Math.max(9, fontSize * 0.88)}px ${fontFamily}`;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'top';
        ctx.fillText('↑', x + cellW - 4, y + 3);
      } else if (sq % 10 === 5) {
        ctx.fillStyle = isGoldTile ? 'rgba(20, 17, 10, 0.36)' : 'rgba(242, 206, 104, 0.24)';
        ctx.font = `700 ${Math.max(8, fontSize * 0.82)}px ${fontFamily}`;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.fillText(row % 2 === 0 ? '→' : '←', x + cellW - 4, y + cellH - 3);
      }
    }
  }

  private drawLadders(ctx: CanvasRenderingContext2D, layout: BoardLayout, time: number): void {
    const railHalf = Math.max(6, Math.min(layout.cellW, layout.cellH) * 0.16);

    for (const ladder of LADDERS) {
      const p0 = squareToCenter(ladder.from, layout);
      const p1 = squareToCenter(ladder.to, layout);
      const dx = p1.x - p0.x;
      const dy = p1.y - p0.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = (-dy / len) * railHalf;
      const ny = (dx / len) * railHalf;

      ctx.save();
      ctx.lineCap = 'round';

      // Soft drop shadow
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.62)';
      ctx.lineWidth = Math.max(5.5, railHalf * 0.68);
      ctx.beginPath();
      ctx.moveTo(p0.x + nx + 2, p0.y + ny + 4);
      ctx.lineTo(p1.x + nx + 2, p1.y + ny + 4);
      ctx.moveTo(p0.x - nx + 2, p0.y - ny + 4);
      ctx.lineTo(p1.x - nx + 2, p1.y - ny + 4);
      ctx.stroke();

      // Golden metallic gradient along ladder
      const grad = ctx.createLinearGradient(p0.x, p0.y, p1.x, p1.y);
      const shimmer = 0.5 + 0.5 * Math.sin(time * 2.5 + ladder.from);
      grad.addColorStop(0, '#C89926');
      grad.addColorStop(0.32 + shimmer * 0.22, '#FFF7C8');
      grad.addColorStop(0.7, '#E8BE48');
      grad.addColorStop(1, '#FFF6C2');

      // Rungs with dark obsidian outline for clean contrast over both gold & black tiles
      const rungCount = Math.max(4, Math.floor(len / (Math.min(layout.cellW, layout.cellH) * 0.34)));
      for (let i = 1; i < rungCount; i++) {
        const t = i / rungCount;
        const rx = p0.x + dx * t;
        const ry = p0.y + dy * t;

        ctx.strokeStyle = 'rgba(12, 10, 6, 0.85)';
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

      // Twin outer rails with crisp dark casing
      ctx.lineWidth = Math.max(5.2, railHalf * 0.58);
      ctx.strokeStyle = '#120E06';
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

  private drawMagicCarpet(
    ctx: CanvasRenderingContext2D,
    lift: LadderLiftState,
    layout: BoardLayout,
    time: number
  ): void {
    const ease = 1 - Math.pow(1 - lift.t, 3);
    const x = lift.startPos.x + (lift.endPos.x - lift.startPos.x) * ease;
    const y = lift.startPos.y + (lift.endPos.y - lift.startPos.y) * ease + 8;
    const w = Math.min(layout.cellW, layout.cellH) * 0.62;
    const h = w * 0.36;

    ctx.save();
    ctx.translate(x, y + Math.sin(time * 16) * 2.5);
    ctx.shadowColor = 'rgba(245, 208, 97, 0.9)';
    ctx.shadowBlur = 16;

    const grad = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
    grad.addColorStop(0, '#9E7316');
    grad.addColorStop(0.5, '#FFF2AE');
    grad.addColorStop(1, '#9E7316');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, w * 0.55, h * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#FFF9D6';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  private drawSnakeBody(
    ctx: CanvasRenderingContext2D,
    snake: SnakeDef,
    layout: BoardLayout,
    time: number,
    eatState: SnakeEatState | null,
    victim: Player | null
  ): void {
    const baseRadius = Math.max(5.5, Math.min(layout.cellW, layout.cellH) * 0.145);

    // Measure approximate spine length so all snakes (long and short) share identical scale spacing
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
    const pts: Point[] = [];
    const cumLen: number[] = [0];
    for (let i = 0; i <= steps; i++) {
      const pt = sampleSnakeSpine(snake, layout, i / steps);
      pts.push(pt);
      if (i > 0) {
        cumLen.push(cumLen[i - 1] + Math.hypot(pt.x - pts[i - 1].x, pt.y - pts[i - 1].y));
      }
    }
    const bandPeriod = baseRadius * 2.05;

    ctx.save();

    // Subtle shadow underneath spine
    ctx.beginPath();
    pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x + 2, p.y + 4) : ctx.lineTo(p.x + 2, p.y + 4)));
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.lineWidth = baseRadius * 2.1;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Draw segmented organic snake body from tail to head so neck overlaps cleanly
    for (let i = steps; i >= 0; i--) {
      const t = i / steps;
      const p = pts[i];

      // Taper toward tail (t -> 1), slightly slender near neck (t -> 0)
      let r = baseRadius * (0.95 - t * 0.62);
      if (t > 0.88) {
        r *= Math.max(0.22, (1 - t) / 0.12);
      }

      // Traveling bulge distortion during snake_bulge phase!
      let bulgeIntensity = 0;
      if (eatState && eatState.bulgeT >= 0 && eatState.bulgeT <= 1.05) {
        const dist = Math.abs(t - eatState.bulgeT);
        if (dist < 0.13) {
          bulgeIntensity = Math.cos((dist / 0.13) * (Math.PI / 2));
          bulgeIntensity = bulgeIntensity * bulgeIntensity;
          r += baseRadius * 0.92 * bulgeIntensity;
        }
      }

      // Subtle living slither pulse
      const slither = Math.sin(time * 4 - t * 10) * 0.5;

      // Dark outline circle
      ctx.beginPath();
      ctx.arc(p.x, p.y + slither, r + 1.5, 0, Math.PI * 2);
      ctx.fillStyle = '#0D2212';
      ctx.fill();

      // Main scaly body circle with consistent arc-length-spaced gold bands across all snakes
      const isGoldBand = (cumLen[i] % bandPeriod) < bandPeriod * 0.32;
      ctx.beginPath();
      ctx.arc(p.x, p.y + slither, r, 0, Math.PI * 2);
      ctx.fillStyle = isGoldBand ? snake.bodySecondary : snake.bodyPrimary;
      ctx.fill();

      // Warm belly / highlight stripe
      ctx.beginPath();
      ctx.arc(p.x - r * 0.22, p.y + slither - r * 0.22, r * 0.44, 0, Math.PI * 2);
      ctx.fillStyle = snake.bellyColor;
      ctx.globalAlpha = 0.55;
      ctx.fill();
      ctx.globalAlpha = 1;

      // Glowing bulge aura when swallowed player slides through
      if (bulgeIntensity > 0.25 && victim) {
        ctx.beginPath();
        ctx.arc(p.x, p.y + slither, r * 0.72, 0, Math.PI * 2);
        ctx.fillStyle = victim.color;
        ctx.globalAlpha = bulgeIntensity * 0.55;
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }

    // Tail marker ring on tail square
    const tailPt = pts[steps];
    ctx.beginPath();
    ctx.arc(tailPt.x, tailPt.y, Math.max(4, baseRadius * 0.55), 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(245, 208, 97, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.restore();
  }

  private drawSnakeHead(
    ctx: CanvasRenderingContext2D,
    snake: SnakeDef,
    layout: BoardLayout,
    time: number,
    eatState: SnakeEatState | null
  ): void {
    const headPt = squareToCenter(snake.head, layout);
    const img = this.snakeImages.get(snake.id);
    const unit = Math.min(layout.cellW, layout.cellH);
    const isActive = Boolean(eatState);

    const idleBob = Math.sin(time * 2.6 + snake.head) * 2.2;
    const scale = isActive ? eatState!.headScale : 1.0;
    const ox = isActive ? eatState!.headOffsetX : 0;
    const oy = isActive ? eatState!.headOffsetY : 0;

    ctx.save();
    ctx.translate(headPt.x + ox, headPt.y + oy + idleBob);
    ctx.scale(scale, scale);

    // Spotlight golden ring if active or subtle badge ring when idle
    if (isActive) {
      ctx.beginPath();
      ctx.arc(0, -unit * 0.08, unit * 0.58, 0, Math.PI * 2);
      const glow = ctx.createRadialGradient(0, -unit * 0.08, unit * 0.1, 0, -unit * 0.08, unit * 0.62);
      glow.addColorStop(0, 'rgba(245, 208, 97, 0.65)');
      glow.addColorStop(1, 'rgba(245, 208, 97, 0)');
      ctx.fillStyle = glow;
      ctx.fill();
    }

    if (img && img.complete && img.naturalWidth > 0) {
      // Draw the cropped head-only character PNG cleanly seated on top of the snake's neck
      const maxW = unit * 0.88;
      const maxH = snake.id === 'Aid' ? unit * 1.06 : unit * 0.96;
      const fitScale = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight);
      const drawW = img.naturalWidth * fitScale;
      const drawH = img.naturalHeight * fitScale;
      // Anchor chin onto the snake neck center (Aid has long hair extending below chin)
      const anchorY = snake.id === 'Aid' ? -drawH * 0.56 : -drawH * 0.74;

      ctx.shadowColor = isActive ? 'rgba(245, 208, 97, 0.85)' : 'rgba(0, 0, 0, 0.75)';
      ctx.shadowBlur = isActive ? 18 : 10;
      ctx.shadowOffsetY = 3;

      ctx.drawImage(img, -drawW / 2, anchorY, drawW, drawH);
      ctx.shadowBlur = 0;
    }

    // Crisp gold-bordered nameplate pill showing snake name & drop
    const pillFont = Math.max(7.5, Math.min(unit * 0.142, 11));
    ctx.font = `700 ${pillFont}px "Montserrat", "Century Gothic", "Avenir Next", system-ui, sans-serif`;
    const label = `${snake.name} ↓${snake.tail}`;
    const textW = ctx.measureText(label).width;
    const pillW = textW + 10;
    const pillH = pillFont + 5;
    const pillY = unit * 0.28;

    this.roundRect(ctx, -pillW / 2, pillY, pillW, pillH, pillH / 2);
    ctx.fillStyle = isActive ? '#3A1414' : 'rgba(10, 10, 14, 0.94)';
    ctx.fill();
    ctx.strokeStyle = isActive ? '#FFE68A' : 'rgba(229, 193, 88, 0.85)';
    ctx.lineWidth = isActive ? 1.8 : 1.1;
    ctx.stroke();

    ctx.fillStyle = '#FFEBA6';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, pillY + pillH / 2 + 0.5);

    ctx.restore();
  }

  private drawPlayers(ctx: CanvasRenderingContext2D, state: RenderContextState): void {
    const { players, currentPlayerIdx, layout, time } = state;
    const tokenR = Math.max(9, Math.min(layout.cellW, layout.cellH) * 0.25);

    // Group idle players on same square for clean side-by-side offset
    const countsBySq = new Map<number, number[]>();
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
        const angle = (slot / peers.length) * Math.PI * 2 - Math.PI / 4;
        const spread = tokenR * 0.78;
        offsetX = Math.cos(angle) * spread;
        offsetY = Math.sin(angle) * spread * 0.72;
      }

      const x = p.visualX + offsetX;
      const y = p.visualY + offsetY;
      const r = tokenR * p.scale;

      ctx.save();
      ctx.globalAlpha = p.alpha;

      // Ground contact shadow
      const shadowScale = Math.max(0.45, 1 - p.hopHeight / 45);
      ctx.beginPath();
      ctx.ellipse(x, y + r * 0.56, r * 0.88 * shadowScale, r * 0.38 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
      ctx.fill();

      const drawY = y - p.hopHeight;

      // Active player pulsing aura
      if (isCurrent) {
        const pulse = 1.3 + 0.14 * Math.sin(time * 5.5);
        ctx.beginPath();
        ctx.arc(x, drawY, r * pulse, 0, Math.PI * 2);
        ctx.strokeStyle = p.glow;
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }

      // Crisp dark obsidian casing so tokens pop clearly on both gold and black tiles
      ctx.beginPath();
      ctx.arc(x, drawY, r + 1.8, 0, Math.PI * 2);
      ctx.fillStyle = '#0B0A0D';
      ctx.fill();

      // Outer metallic gold rim
      ctx.shadowColor = p.glow;
      ctx.shadowBlur = isCurrent ? 14 : 6;
      ctx.beginPath();
      ctx.arc(x, drawY, r, 0, Math.PI * 2);
      ctx.fillStyle = '#FFF0A8';
      ctx.fill();

      // Jewel-like coloured core
      const coreGrad = ctx.createRadialGradient(
        x - r * 0.28,
        drawY - r * 0.3,
        r * 0.1,
        x,
        drawY,
        r * 0.86
      );
      coreGrad.addColorStop(0, '#FFFFFF');
      coreGrad.addColorStop(0.28, p.color);
      coreGrad.addColorStop(1, '#121218');
      ctx.beginPath();
      ctx.arc(x, drawY, r * 0.82, 0, Math.PI * 2);
      ctx.fillStyle = coreGrad;
      ctx.fill();
      ctx.shadowBlur = 0;

      // Short label (custom initials, P1, AI, etc.)
      ctx.font = `700 ${Math.max(8, r * 0.74)}px "Montserrat", "Century Gothic", "Avenir Next", system-ui, sans-serif`;
      ctx.fillStyle = '#0D0D12';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.shortLabel, x, drawY + 0.5);

      ctx.restore();
    });
  }

  private drawParticles(
    ctx: CanvasRenderingContext2D,
    particles: Particle[],
    screenSpaceOnly: boolean
  ): void {
    for (const pt of particles) {
      const isConfetti = pt.shape === 'confetti';
      if (isConfetti !== screenSpaceOnly) continue;

      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.alpha);
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rotation);
      ctx.fillStyle = pt.color;

      if (pt.shape === 'confetti') {
        ctx.fillRect(-pt.size * 0.6, -pt.size * 0.35, pt.size * 1.2, pt.size * 0.7);
      } else if (pt.shape === 'sparkle' || pt.shape === 'star') {
        const s = pt.size;
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2;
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

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ): void {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }
}
