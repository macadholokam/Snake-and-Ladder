import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'ui_click'
  | 'dice_roll'
  | 'hop'
  | 'ladder_chime'
  | 'lucky_six'
  | 'snake_chomp'
  | 'snake_bulge'
  | 'snake_boing'
  | 'victory';

export class SoundController {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;
  private lastHopVariant = -1;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.36,
      sfxVolume: 0.78,
      muteStorageKey: 'mac_adholokam_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load({
      bgm: 'assets/audio/bgm_forest.mp3',
      ui_click: 'assets/audio/ui_click.wav',
      dice_roll: 'assets/audio/dice_roll.wav',
      hop: 'assets/audio/hop.wav',
      hop_2: 'assets/audio/hop_2.wav',
      hop_3: 'assets/audio/hop_3.wav',
      ladder_chime: 'assets/audio/ladder_chime.wav',
      lucky_six: 'assets/audio/lucky_six.wav',
      snake_chomp: 'assets/audio/snake_chomp.wav',
      snake_bulge: 'assets/audio/snake_bulge.wav',
      snake_boing: 'assets/audio/snake_boing.wav',
      victory: 'assets/audio/victory.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.36, fadeMs: 800 });
    }
  }

  play(key: SfxKey, rate = 1.0): void {
    if (key === 'hop') {
      const variants = ['hop', 'hop_2', 'hop_3'];
      let idx = Math.floor(Math.random() * variants.length);
      if (idx === this.lastHopVariant) {
        idx = (idx + 1) % variants.length;
      }
      this.lastHopVariant = idx;
      this.audio.playSfx(variants[idx], { rate, jitter: 0.05 });
      return;
    }
    const jitter = key === 'dice_roll' ? 0.05 : 0.02;
    this.audio.playSfx(key, { rate, jitter });
  }

  toggleMute(): boolean {
    const muted = this.audio.toggleMute();
    if (!muted && this.bgmStarted) {
      this.audio.unlock();
    }
    return muted;
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }
}
