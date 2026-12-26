export class EngineSound {
  start() {
    if (this.context) return;
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    this.context = new Audio();
    this.oscillator = this.context.createOscillator();
    this.gain = this.context.createGain();
    const filter = this.context.createBiquadFilter();
    filter.frequency.value = 420;
    this.oscillator.type = "sawtooth";
    this.gain.gain.value = 0;
    this.oscillator.connect(filter).connect(this.gain).connect(this.context.destination);
    this.oscillator.start();
    this.muted = false;
  }

  update(speedKmh, throttle, silent) {
    if (!this.context) return;
    const now = this.context.currentTime;
    const gear = (Math.abs(speedKmh) % 32) / 32;
    this.oscillator.frequency.setTargetAtTime(48 + gear * 70 + Math.abs(speedKmh) * 0.5, now, 0.08);
    this.gain.gain.setTargetAtTime(silent || this.muted ? 0 : 0.035 + throttle * 0.045, now, 0.08);
  }
}
