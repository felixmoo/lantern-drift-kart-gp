// Synthesised sound: engine hum, countdown beeps, pickups, boosts and spins.
// Web Audio only, created on the first user gesture; M toggles mute.

export class KartAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engineOsc = null;
    this.engineGain = null;
  }

  ensure() {
    if (this.ctx || typeof AudioContext === 'undefined') return;
    try {
      this.ctx = new AudioContext();
      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 720;
      this.engineOsc.connect(filter).connect(this.engineGain).connect(this.ctx.destination);
      this.engineOsc.start();
    } catch {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.engineGain) this.engineGain.gain.value = 0;
    return this.muted;
  }

  /** Engine pitch follows speed; call once per frame while racing. */
  engine(speedFrac, boosting) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    this.engineOsc.frequency.setTargetAtTime(62 + speedFrac * 190 + (boosting ? 46 : 0), t, 0.06);
    this.engineGain.gain.setTargetAtTime(0.028 + speedFrac * 0.05, t, 0.09);
  }

  engineOff() {
    if (!this.ctx) return;
    this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
  }

  tone(freq, dur, type = 'square', vol = 0.12, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  beep(final) { this.tone(final ? 880 : 440, final ? 0.5 : 0.22, 'square', 0.14); }
  pickup() { this.tone(660, 0.12, 'triangle', 0.16); this.tone(990, 0.18, 'triangle', 0.16, null, 0.09); }
  boost() { this.tone(220, 0.55, 'sawtooth', 0.10, 880); }
  shield() { this.tone(520, 0.4, 'sine', 0.16, 1040); }
  drop() { this.tone(500, 0.22, 'sine', 0.12, 180); }
  spin() { this.tone(720, 0.6, 'square', 0.11, 140); }
  bump() { this.tone(120, 0.16, 'triangle', 0.18, 70); }
  lap(final) {
    this.tone(784, 0.16, 'triangle', 0.16);
    this.tone(1046, 0.24, 'triangle', 0.16, null, 0.14);
    if (final) this.tone(1318, 0.34, 'triangle', 0.16, null, 0.3);
  }
  fanfare() {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.34, 'triangle', 0.17, null, i * 0.16));
  }
}
