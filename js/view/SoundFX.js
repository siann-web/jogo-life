class SoundFX {
  static playTone(freq, type = 'square', duration = 0.12) {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (e) {
      // Ignora caso o navegador bloqueie áudio antes de interação
    }
  }

  static click() { this.playTone(520, 'square', 0.07); }
  static jump() { this.playTone(300, 'square', 0.15); setTimeout(() => this.playTone(600, 'square', 0.15), 80); }
  static error() { this.playTone(150, 'sawtooth', 0.25); }
  static win() {
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.playTone(f, 'square', 0.18), i * 110));
  }
}