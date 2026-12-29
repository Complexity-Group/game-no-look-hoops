/* Small sounds made in the browser, so the game needs no audio files. */
(function (root) {
  class Sound {
    constructor() {
      this.on = true;
      this.ctx = null;
    }

    /* Browsers allow sound only after a click or key press. */
    wake() {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!this.ctx) this.ctx = new Ctx();
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
    }

    tone(from, to, time, gain, type) {
      if (!this.on || !this.ctx) return;
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type || "sine";
      o.frequency.setValueAtTime(from, t);
      o.frequency.exponentialRampToValueAtTime(to, t + time);
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + time);
      o.connect(g).connect(this.ctx.destination);
      o.start(t);
      o.stop(t + time);
    }

    noise(time, gain, freq) {
      if (!this.on || !this.ctx) return;
      const { ctx } = this;
      const t = ctx.currentTime;
      const buffer = ctx.createBuffer(1, ctx.sampleRate * time, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const f = ctx.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gain, t + time * 0.2);
      g.gain.exponentialRampToValueAtTime(0.0001, t + time);
      src.connect(f).connect(g).connect(ctx.destination);
      src.start(t);
    }

    bounce() { this.tone(130, 55, 0.11, 0.1); }
    key() { this.tone(620, 760, 0.05, 0.035, "triangle"); }
    miss() { this.tone(190, 120, 0.16, 0.07, "triangle"); }
    whoosh() { this.noise(0.25, 0.12, 900); }
    swish() { this.noise(0.35, 0.25, 3200); }
    slam() { this.tone(110, 40, 0.3, 0.3); }
    cheer() { this.noise(1.6, 0.16, 1100); }
    whistle() { this.tone(2100, 2250, 0.28, 0.05, "square"); }
  }
  root.Sound = Sound;
})(window);
