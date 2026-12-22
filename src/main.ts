import { PLAYER_THEMES } from './config';
import { SnakesAndLaddersGame } from './game';
import { BoardRenderer } from './renderer';
import { SoundController } from './sound';
import type { GameMode, GameScreen, Player, SnakeDef } from './types';

// Exact CSS 3D rotations to show each die face (1..6) facing forward
const DICE_ROTATIONS: Record<number, { x: number; y: number }> = {
  1: { x: 0, y: 0 },
  2: { x: 0, y: -90 },
  3: { x: -90, y: 0 },
  4: { x: 90, y: 0 },
  5: { x: 0, y: 90 },
  6: { x: 0, y: 180 },
};

async function boot(): Promise<void> {
  const canvas = document.getElementById('board-canvas') as HTMLCanvasElement;
  const boardWrap = document.getElementById('board-wrap') as HTMLDivElement;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const playerListEl = document.getElementById('player-list') as HTMLDivElement;
  const turnStatusEl = document.getElementById('turn-status') as HTMLDivElement;
  const rollBtn = document.getElementById('roll-btn') as HTMLButtonElement;
  const rollBtnLabel = document.getElementById('roll-btn-label') as HTMLSpanElement;
  const diceCube = document.getElementById('dice-cube') as HTMLDivElement;
  const toastEl = document.getElementById('toast-banner') as HTMLDivElement;

  const snakePopup = document.getElementById('snake-popup') as HTMLDivElement;
  const snakePopupImg = document.getElementById('snake-popup-img') as HTMLImageElement;
  const snakePopupTag = document.getElementById('snake-popup-tag') as HTMLDivElement;
  const snakePopupCaption = document.getElementById('snake-popup-caption') as HTMLDivElement;
  const snakePopupDrop = document.getElementById('snake-popup-drop') as HTMLDivElement;

  const titleOverlay = document.getElementById('title-overlay') as HTMLDivElement;
  const victoryOverlay = document.getElementById('victory-overlay') as HTMLDivElement;
  const victoryTitle = document.getElementById('victory-title') as HTMLHeadingElement;
  const victorySub = document.getElementById('victory-sub') as HTMLParagraphElement;
  const statRolls = document.getElementById('stat-rolls') as HTMLDivElement;
  const statLadders = document.getElementById('stat-ladders') as HTMLDivElement;
  const statSnakes = document.getElementById('stat-snakes') as HTMLDivElement;

  const btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  const btnPlayAgain = document.getElementById('btn-play-again') as HTMLButtonElement;
  const btnChangePlayers = document.getElementById('btn-change-players') as HTMLButtonElement;
  const btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  const iconSoundOn = document.getElementById('icon-sound-on') as unknown as SVGElement;
  const iconSoundOff = document.getElementById('icon-sound-off') as unknown as SVGElement;
  const btnFullscreen = document.getElementById('btn-fullscreen') as HTMLButtonElement;
  const btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;
  const modeGrid = document.getElementById('mode-grid') as HTMLDivElement;
  const nameInputsContainer = document.getElementById('player-name-inputs') as HTMLDivElement;

  const renderer = new BoardRenderer();
  const sound = new SoundController();

  // Load fonts, snake character PNGs, and audio in parallel
  await Promise.all([
    document.fonts?.ready.catch(() => undefined),
    renderer.loadImages(),
    sound.preload().catch(() => undefined),
  ]);

  let selectedMode: GameMode = 'ai';
  let selectedCount = 2;
  const enteredNames: string[] = ['', '', '', ''];
  let diceSpinX = -16;
  let diceSpinY = 20;
  let diceRolling = false;

  const syncMuteIcon = () => {
    const muted = sound.isMuted();
    iconSoundOn.style.display = muted ? 'none' : 'block';
    iconSoundOff.style.display = muted ? 'block' : 'none';
  };
  syncMuteIcon();

  const getCustomNames = (): string[] =>
    enteredNames.map((n, idx) => n.trim() || PLAYER_THEMES[idx].name);

  const renderPlayerList = (players: Player[], activeIdx: number) => {
    playerListEl.innerHTML = '';
    players.forEach((p, idx) => {
      const chip = document.createElement('div');
      chip.className = `player-chip${idx === activeIdx ? ' active' : ''}`;
      chip.title = `${p.name} (${p.shortLabel}) — Square ${p.position}`;

      const dot = document.createElement('span');
      dot.className = 'player-dot';
      dot.style.background = p.color;
      dot.style.boxShadow = `0 0 10px ${p.glow}`;

      const meta = document.createElement('div');
      meta.className = 'player-meta';

      const nameEl = document.createElement('span');
      nameEl.className = 'player-name';
      nameEl.textContent = p.name;

      const subEl = document.createElement('span');
      subEl.className = 'player-sub';
      subEl.textContent = idx === activeIdx ? 'Active Turn' : p.isAI ? 'Computer' : 'Waiting';

      meta.appendChild(nameEl);
      meta.appendChild(subEl);

      const sqEl = document.createElement('span');
      sqEl.className = 'player-sq';
      sqEl.textContent = String(p.position);

      chip.appendChild(dot);
      chip.appendChild(meta);
      chip.appendChild(sqEl);
      playerListEl.appendChild(chip);
    });
  };

  const applyDiceFace = (value: number, rolling: boolean) => {
    diceRolling = rolling;
    if (rolling) {
      diceCube.classList.add('rolling');
      return;
    }
    diceCube.classList.remove('rolling');
    const target = DICE_ROTATIONS[value] ?? DICE_ROTATIONS[1];
    // Add full 360° multiples so it lands with satisfying momentum
    diceSpinX = Math.round(diceSpinX / 360) * 360 + 360 + target.x;
    diceSpinY = Math.round(diceSpinY / 360) * 360 + 360 + target.y;
    diceCube.style.transform = `rotateX(${diceSpinX}deg) rotateY(${diceSpinY}deg)`;
  };

  const getCanvasSize = () => {
    const rect = boardWrap.getBoundingClientRect();
    return {
      w: Math.max(240, Math.floor(rect.width)),
      h: Math.max(180, Math.floor(rect.height)),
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
          toastEl.classList.add('visible');
        } else {
          toastEl.classList.remove('visible');
        }
      },
      onSnakePopup: (snake: SnakeDef | null, caption?: string, victim?: Player | null) => {
        if (!snake) {
          snakePopup.classList.remove('visible');
          return;
        }
        snakePopupImg.src = snake.imagePath;
        snakePopupImg.alt = snake.name;
        snakePopupTag.textContent = `${snake.name.toUpperCase()} AMBUSH!`;
        snakePopupCaption.textContent = caption ?? `${snake.name} got you!`;
        const victimLabel = victim?.name ? `${victim.name} caught` : 'Swallowed';
        snakePopupDrop.textContent = `${victimLabel} at ${snake.head} → drops to ${snake.tail}`;
        snakePopup.classList.add('visible');
      },
      onScreenChanged: (screen: GameScreen, winner?: Player | null) => {
        titleOverlay.classList.toggle('hidden', screen !== 'title');
        victoryOverlay.classList.toggle('hidden', screen !== 'gameover');
        if (screen === 'gameover' && winner) {
          victoryTitle.textContent = `${winner.name.toUpperCase()} WINS!`;
          victorySub.textContent = winner.isAI
            ? 'AI conquered Square 50! Fancy a rematch?'
            : `${winner.name} is the Champion of MAC Adholokam!`;
          statRolls.textContent = String(winner.rolls);
          statLadders.textContent = String(winner.laddersClimbed);
          statSnakes.textContent = String(winner.snakeBites);
        }
      },
    },
    initial.w,
    initial.h
  );

  // Render minimal player name input fields for the selected mode/player count
  const renderNameInputs = () => {
    const humanCount = selectedMode === 'ai' ? 1 : selectedCount;
    nameInputsContainer.innerHTML = '';
    nameInputsContainer.classList.toggle('single-col', humanCount === 1);

    for (let i = 0; i < humanCount; i++) {
      const theme = PLAYER_THEMES[i];
      const field = document.createElement('label');
      field.className = 'name-field';

      const dot = document.createElement('span');
      dot.className = 'name-dot';
      dot.style.background = theme.color;
      dot.style.boxShadow = `0 0 8px ${theme.glow}`;

      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'name-input';
      input.maxLength = 14;
      input.autocomplete = 'off';
      input.spellcheck = false;
      input.placeholder = theme.name;
      input.value = enteredNames[i];
      input.setAttribute('aria-label', `${theme.name} name`);

      input.addEventListener('input', () => {
        enteredNames[i] = input.value;
        game.setupPlayers(selectedMode, selectedCount, getCustomNames());
      });

      field.appendChild(dot);
      field.appendChild(input);

      if (selectedMode === 'ai' && i === 0) {
        const aiTag = document.createElement('span');
        aiTag.className = 'ai-opponent-tag';
        aiTag.textContent = 'vs AI';
        field.appendChild(aiTag);
      }

      nameInputsContainer.appendChild(field);
    }
  };
  renderNameInputs();

  // Responsive HiDPI canvas resize
  const handleResize = () => {
    const { w, h } = getCanvasSize();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    game.resize(w, h);
  };

  handleResize();
  window.addEventListener('resize', handleResize);
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => handleResize());
    ro.observe(boardWrap);
  }

  // Mode selection pills
  modeGrid.addEventListener('click', (e) => {
    const target = (e.target as HTMLElement).closest<HTMLButtonElement>('.mode-pill');
    if (!target) return;
    sound.unlockAndStartBgm();
    sound.play('ui_click');
    modeGrid.querySelectorAll('.mode-pill').forEach((el) => el.classList.remove('selected'));
    target.classList.add('selected');
    selectedMode = (target.dataset.mode as GameMode) ?? 'ai';
    selectedCount = Number(target.dataset.count) || 2;
    renderNameInputs();
    game.setupPlayers(selectedMode, selectedCount, getCustomNames());
  });

  // Start, Play Again & Change Players buttons
  btnStart.addEventListener('click', () => {
    game.startMatch(selectedMode, selectedCount, getCustomNames());
  });

  btnPlayAgain.addEventListener('click', () => {
    game.restartMatch();
  });

  btnChangePlayers.addEventListener('click', () => {
    renderNameInputs();
    game.openSetup();
  });

  // Roll button
  rollBtn.addEventListener('click', () => {
    game.requestRoll();
  });

  // Top bar actions
  btnMute.addEventListener('click', () => {
    sound.toggleMute();
    syncMuteIcon();
  });

  btnRestart.addEventListener('click', () => {
    if (game.screen === 'title') {
      game.startMatch(selectedMode, selectedCount, getCustomNames());
    } else {
      game.restartMatch();
    }
  });

  btnFullscreen.addEventListener('click', () => {
    sound.play('ui_click');
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => undefined);
    } else {
      document.exitFullscreen?.().catch(() => undefined);
    }
  });

  // Keyboard shortcuts (safe when typing into player name inputs)
  window.addEventListener('keydown', (e) => {
    const activeTag = document.activeElement?.tagName;
    const isTyping = activeTag === 'INPUT' || activeTag === 'TEXTAREA';

    if (isTyping) {
      if (e.code === 'Enter' && game.screen === 'title') {
        e.preventDefault();
        (document.activeElement as HTMLElement).blur();
        game.startMatch(selectedMode, selectedCount, getCustomNames());
      }
      return;
    }

    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      if (game.screen === 'title') {
        game.startMatch(selectedMode, selectedCount, getCustomNames());
      } else if (game.screen === 'gameover') {
        game.restartMatch();
      } else {
        game.requestRoll();
      }
    } else if (e.code === 'KeyM') {
      sound.toggleMute();
      syncMuteIcon();
    } else if (e.code === 'KeyR' && game.screen !== 'title') {
      game.restartMatch();
    } else if (e.code === 'KeyF') {
      btnFullscreen.click();
    }
  });

  // Hardware Gamepad polling (A button to start/roll/restart)
  let prevGamepadA = false;
  const pollGamepad = () => {
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    for (const pad of pads) {
      if (!pad) continue;
      const aPressed = Boolean(pad.buttons[0]?.pressed);
      if (aPressed && !prevGamepadA) {
        if (game.screen === 'title') {
          game.startMatch(selectedMode, selectedCount, getCustomNames());
        } else if (game.screen === 'gameover') {
          game.restartMatch();
        } else {
          game.requestRoll();
        }
      }
      prevGamepadA = aPressed;
      break;
    }
  };

  // Expose deterministic window.game handle for playtesting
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
          turn: game.currentPlayerIdx,
        },
        players: game.players.map((p) => ({
          name: p.name,
          position: p.position,
          isAI: p.isAI,
        })),
        phase: game.phase,
        lastRoll: game.lastRoll,
        winner: game.winner?.name ?? null,
        muted: sound.isMuted(),
      };
    },
    sim(seconds: number) {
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
    forceRoll(value: number) {
      game.forceRoll(value);
    },
    triggerSnakeDemo(snakeId?: 'Sim' | 'Sij' | 'Sher' | 'Aid') {
      game.triggerSnakeDemo(snakeId);
    },
  };

  // Main animation loop
  let lastTs = performance.now();
  const loop = (now: number) => {
    const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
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
