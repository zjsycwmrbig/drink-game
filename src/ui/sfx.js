/**
 * Zero-dependency Web Audio synthesizer for Drink Game party SFX.
 */

export class SoundFX {
  constructor() {
    this.enabled = true;
    this.ctx = null;
  }

  _ensure() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _tone(freq, startOffset, duration, type = "sine", vol = 0.08, endFreq = null) {
    const ctx = this._ensure();
    if (!ctx) return;
    const t = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t + duration);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + duration + 0.01);
  }

  cardFlip() {
    this._tone(320, 0, 0.07, "triangle", 0.07, 540);
    this._tone(620, 0.05, 0.06, "sine", 0.05);
  }

  penalty() {
    this._tone(392, 0, 0.14, "sawtooth", 0.06, 293.66);
    this._tone(261.63, 0.12, 0.22, "triangle", 0.09);
  }

  dodge() {
    this._tone(523.25, 0, 0.1, "sine", 0.08);
    this._tone(659.25, 0.08, 0.12, "sine", 0.08);
    this._tone(783.99, 0.16, 0.2, "sine", 0.09);
  }

  alarm() {
    for (let i = 0; i < 3; i++) {
      this._tone(780, i * 0.16, 0.11, "square", 0.06, 980);
    }
  }

  psycho() {
    this._tone(420, 0, 0.1, "triangle", 0.07, 680);
    this._tone(660, 0.09, 0.12, "triangle", 0.07, 360);
    this._tone(520, 0.2, 0.15, "sine", 0.08, 840);
  }

  interact(kind) {
    if (kind === "hammer") {
      this._tone(220, 0, 0.12, "square", 0.08, 95);
    } else if (kind === "cheers") {
      this._tone(1046.5, 0, 0.12, "sine", 0.07);
      this._tone(1318.5, 0.06, 0.18, "sine", 0.07);
    } else if (kind === "clap") {
      this._tone(480, 0, 0.05, "triangle", 0.06, 200);
      this._tone(520, 0.08, 0.05, "triangle", 0.06, 220);
    } else {
      // egg / tomato splat
      this._tone(340, 0, 0.08, "sawtooth", 0.06, 120);
      this._tone(180, 0.06, 0.1, "triangle", 0.07, 70);
    }
  }
}
