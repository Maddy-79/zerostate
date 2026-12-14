class SoundEngine {
  constructor() {
    this.ac = null;
    this.master = null;
    this.echo = null;
    this.muted = true;
    this.pingTimer = null;
  }

  toggle() {
    if (!this.ac) {
      this.muted = false;
      this.init();
      return true;
    }
    this.muted = !this.muted;
    this.master.gain.setTargetAtTime(this.muted ? 0 : 0.45, this.ac.currentTime, 0.25);
    return !this.muted;
  }

  init() {
    if (this.ac) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ac = new AudioCtx();
    this.master = this.ac.createGain();
    this.master.gain.value = 0;
    this.master.connect(this.ac.destination);
    this.master.gain.linearRampToValueAtTime(0.45, this.ac.currentTime + 2.5);

    const lp = this.ac.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 260;
    lp.Q.value = 6;
    lp.connect(this.master);

    [55, 55.3, 82.4].forEach((f, i) => {
      const o = this.ac.createOscillator();
      o.type = i < 2 ? "sawtooth" : "sine";
      o.frequency.value = f;
      const g = this.ac.createGain();
      g.gain.value = i < 2 ? 0.1 : 0.07;
      o.connect(g).connect(lp);
      o.start();
    });

    this.echo = this.ac.createDelay(1);
    this.echo.delayTime.value = 0.45;
    const fb = this.ac.createGain();
    fb.gain.value = 0.45;
    this.echo.connect(fb).connect(this.echo);
    this.echo.connect(this.master);

    const ping = () => {
      const mult = [1, 1.5, 1.2, 2][Math.floor(Math.random() * 4)];
      this.tone(880 * mult, 0.035, 2.2, "sine", true);
      this.pingTimer = setTimeout(ping, 6000 + Math.random() * 8000);
    };
    this.pingTimer = setTimeout(ping, 3000);
  }

  tone(f, v, dur, type = "sine", wet = false, f2 = null) {
    if (!this.ac || this.muted) return;
    const t = this.ac.currentTime;
    const o = this.ac.createOscillator();
    const g = this.ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master);
    if (wet && this.echo) g.connect(this.echo);
    o.start(t);
    o.stop(t + dur);
  }

  sfx(kind) {
    if (kind === "tick") this.tone(1800, 0.08, 0.04, "square");
    if (kind === "peel") this.tone(320, 0.08, 0.18, "triangle", false, 180);
    if (kind === "boot") {
      this.tone(110, 0.2, 1.2, "sawtooth", false, 880);
      this.tone(220, 0.1, 1.2, "sine", true, 1760);
    }
    if (kind === "super") {
      this.tone(440, 0.12, 1.2, "sine", true, 470);
      this.tone(440, 0.12, 1.2, "sine", true, 415);
      setTimeout(() => this.tone(990, 0.15, 0.25, "triangle", true), 1200);
    }
    if (kind === "secret") {
      this.tone(55, 0.35, 1.8, "sine", false, 40);
      this.tone(1320, 0.06, 2.2, "sine", true, 1980);
    }
  }
}

export const soundEngine = new SoundEngine();