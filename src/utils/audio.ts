class SoundFX {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainVal = 0.07,
    delay = 0,
    endFreq?: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  click() {
    this.playTone(720, 0.032, 'square', 0.025, 0, 520);
  }

  tick() {
    this.playTone(540, 0.048, 'triangle', 0.045, 0, 680);
  }

  select() {
    this.playTone(580, 0.06, 'triangle', 0.06, 0, 820);
    this.playTone(880, 0.045, 'sine', 0.035, 0.02);
  }

  deselect() {
    this.playTone(360, 0.055, 'triangle', 0.045, 0, 240);
  }

  bad() {
    this.playTone(230, 0.09, 'sawtooth', 0.04, 0, 145);
    this.playTone(170, 0.13, 'square', 0.03, 0.06, 110);
  }

  zap() {
    // 中国电网十万伏特专属音效
    this.playTone(980, 0.05, 'sawtooth', 0.07, 0, 220);
    this.playTone(1320, 0.045, 'square', 0.06, 0.04, 180);
    this.playTone(760, 0.09, 'sawtooth', 0.075, 0.09, 95);
    this.playTone(120, 0.22, 'sawtooth', 0.05, 0.16, 55);
  }

  redTalent() {
    this.playTone(523, 0.12, 'triangle', 0.07, 0);
    this.playTone(659, 0.12, 'triangle', 0.07, 0.06);
    this.playTone(784, 0.14, 'triangle', 0.075, 0.12);
    this.playTone(1046, 0.28, 'sine', 0.09, 0.19, 1175);
  }

  reroll() {
    this.playTone(400, 0.05, 'triangle', 0.055, 0);
    this.playTone(530, 0.05, 'triangle', 0.055, 0.04);
    this.playTone(680, 0.075, 'triangle', 0.06, 0.08);
  }

  choiceOpen() {
    this.playTone(460, 0.08, 'triangle', 0.065, 0);
    this.playTone(690, 0.11, 'triangle', 0.065, 0.055);
  }

  shield() {
    this.playTone(320, 0.09, 'square', 0.04, 0, 520);
    this.playTone(660, 0.12, 'triangle', 0.055, 0.045);
  }

  jackpot() {
    this.playTone(523, 0.09, 'triangle', 0.065, 0);
    this.playTone(659, 0.09, 'triangle', 0.065, 0.065);
    this.playTone(784, 0.11, 'triangle', 0.07, 0.13);
    this.playTone(1046, 0.26, 'sine', 0.085, 0.2);
  }

  revive() {
    this.playTone(220, 0.12, 'sawtooth', 0.045, 0, 440);
    this.playTone(440, 0.15, 'triangle', 0.07, 0.09, 880);
  }

  breakthrough() {
    this.playTone(440, 0.09, 'triangle', 0.065, 0);
    this.playTone(554, 0.11, 'triangle', 0.065, 0.065);
    this.playTone(659, 0.18, 'triangle', 0.075, 0.13);
  }

  roastEnding(isHidden: boolean) {
    if (isHidden) {
      this.jackpot();
      return;
    }
    this.playTone(392, 0.14, 'triangle', 0.06, 0);
    this.playTone(330, 0.16, 'triangle', 0.055, 0.11);
    this.playTone(261, 0.26, 'sine', 0.06, 0.22);
  }
}

export const soundFX = new SoundFX();
