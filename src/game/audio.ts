/**
 * Dźwięk gry.
 *
 * SFX: syntezowane od zera w Web Audio API (oscylatory square/saw/triangle
 * + bufor białego szumu, obwiednie gain i przestrajanie częstotliwości).
 * Zero plików z efektami, zero bibliotek: brzmi jak układ dźwiękowy Atari.
 *
 * Muzyka: <audio> z utworem „Do trumny gwóźdź” (128 kbps), ładowana dopiero
 * przy pierwszym starcie gry. Zegar gry czyta jej currentTime.
 */

export type Sfx =
  | "jump"
  | "fireball"
  | "mic"
  | "hit"
  | "hurt"
  | "explosion"
  | "bigExplosion"
  | "combo"
  | "super"
  | "fury"
  | "menuMove"
  | "menuSelect"
  | "pickup"
  | "gameOver"
  | "victory"
  | "beat"
  | "shockwave";

const MUSIC_SRC = "./assets/audio/do-trumny-gwozdz.mp3";

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private music: HTMLAudioElement | null = null;
  enabled = true;

  /** Wywołuj w handlerze kliknięcia / klawisza (wymóg przeglądarek mobilnych). */
  unlock() {
    if (!this.ctx) {
      const Ctx: typeof AudioContext | undefined =
        window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.32;
      // Lekki kompresor: wybuchy nie przesterują się na głośnikach telefonu.
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.ratio.value = 6;
      this.master.connect(comp).connect(this.ctx.destination);
      const len = this.ctx.sampleRate;
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }

  setEnabled(on: boolean) {
    this.enabled = on;
    if (!on) this.music?.pause();
  }

  /* ── Muzyka ──────────────────────────────────────────────────────────── */

  getMusic() {
    if (!this.music) {
      this.music = new Audio(MUSIC_SRC);
      this.music.preload = "auto";
      this.music.volume = 0.75;
    }
    return this.music;
  }

  playMusic(at: number) {
    if (!this.enabled) return;
    const m = this.getMusic();
    m.playbackRate = 1;
    if (Math.abs(m.currentTime - at) > 0.15) m.currentTime = at;
    void m.play().catch(() => undefined);
  }

  pauseMusic() {
    this.music?.pause();
  }

  /** „Taśma staje”: zwolnienie odtwarzania przy GAME OVER. */
  tapeStop() {
    const m = this.music;
    if (!m || m.paused) return;
    let rate = 1;
    const id = window.setInterval(() => {
      rate -= 0.07;
      if (rate <= 0.45) {
        window.clearInterval(id);
        m.pause();
        m.playbackRate = 1;
        return;
      }
      try {
        // preservesPitch=false daje efekt zwalniającej kasety.
        (m as HTMLAudioElement & { preservesPitch?: boolean }).preservesPitch = false;
        m.playbackRate = rate;
      } catch {
        m.pause();
      }
    }, 45);
  }

  /* ── Klocki syntezy ──────────────────────────────────────────────────── */

  private tone(
    type: OscillatorType,
    f0: number,
    f1: number,
    dur: number,
    vol = 0.5,
    delay = 0,
    curve: "exp" | "lin" = "exp",
  ) {
    const ctx = this.ctx!;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t);
    if (curve === "exp") osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    else osc.frequency.linearRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.master!);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private hiss(dur: number, vol: number, fFrom: number, fTo: number, delay = 0, type: BiquadFilterType = "lowpass") {
    const ctx = this.ctx!;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(fFrom, t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(30, fTo), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(g).connect(this.master!);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  private arp(notes: number[], step: number, type: OscillatorType = "square", vol = 0.3) {
    notes.forEach((f, i) => this.tone(type, f, f, step * 1.15, vol, i * step, "lin"));
  }

  /* ── Efekty ──────────────────────────────────────────────────────────── */

  play(name: Sfx) {
    if (!this.enabled || !this.ctx || !this.master || this.ctx.state !== "running") return;
    switch (name) {
      case "jump":
        this.tone("square", 210, 720, 0.14, 0.22);
        break;
      case "fireball":
        this.hiss(0.16, 0.35, 3200, 400, 0, "bandpass");
        this.tone("sawtooth", 880, 160, 0.16, 0.16);
        break;
      case "mic":
        this.tone("square", 1320, 520, 0.1, 0.18);
        this.tone("triangle", 660, 990, 0.12, 0.18, 0.03);
        break;
      case "hit":
        this.hiss(0.08, 0.3, 5000, 800, 0, "highpass");
        this.tone("square", 240, 90, 0.09, 0.22);
        break;
      case "hurt":
        this.tone("sawtooth", 420, 70, 0.34, 0.34);
        this.tone("square", 210, 50, 0.34, 0.2, 0.04);
        this.hiss(0.2, 0.25, 1800, 200);
        break;
      case "explosion":
        this.hiss(0.42, 0.55, 2400, 70);
        this.tone("triangle", 140, 35, 0.35, 0.35);
        break;
      case "bigExplosion":
        this.hiss(0.9, 0.7, 3000, 40);
        this.tone("sawtooth", 110, 28, 0.8, 0.4);
        this.tone("square", 70, 30, 0.9, 0.25, 0.05);
        break;
      case "combo":
        this.arp([523, 659, 784, 1047], 0.055, "square", 0.22);
        break;
      case "super":
        this.arp([262, 330, 392, 523, 659, 784, 1047, 1319], 0.06, "square", 0.22);
        this.tone("sawtooth", 110, 880, 0.7, 0.16, 0.05);
        break;
      case "fury": {
        // Ryk bossa: niski piłokształtny z drżeniem amplitudy + szum.
        const ctx = this.ctx;
        const t = ctx.currentTime;
        const osc = ctx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(95, t);
        osc.frequency.exponentialRampToValueAtTime(38, t + 1.1);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.45, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
        const lfo = ctx.createOscillator();
        lfo.frequency.value = 22;
        const lfoGain = ctx.createGain();
        lfoGain.gain.value = 0.3;
        lfo.connect(lfoGain).connect(g.gain);
        osc.connect(g).connect(this.master);
        osc.start(t);
        lfo.start(t);
        osc.stop(t + 1.25);
        lfo.stop(t + 1.25);
        this.hiss(1, 0.4, 1200, 90);
        break;
      }
      case "menuMove":
        this.tone("square", 660, 660, 0.045, 0.16, 0, "lin");
        break;
      case "menuSelect":
        this.tone("square", 880, 880, 0.06, 0.2, 0, "lin");
        this.tone("square", 1320, 1320, 0.09, 0.2, 0.06, "lin");
        break;
      case "pickup":
        this.arp([784, 988, 1175, 1568], 0.05, "triangle", 0.3);
        break;
      case "gameOver":
        this.arp([523, 494, 466, 440, 415, 392, 370, 330], 0.12, "square", 0.22);
        this.tone("triangle", 196, 49, 1.2, 0.3, 0.9);
        break;
      case "victory":
        this.arp([523, 523, 523, 659, 784, 659, 784, 1047], 0.11, "square", 0.24);
        this.arp([262, 262, 262, 330, 392, 330, 392, 523], 0.11, "triangle", 0.2);
        break;
      case "beat":
        this.tone("triangle", 1760, 1760, 0.03, 0.08, 0, "lin");
        break;
      case "shockwave":
        this.tone("sawtooth", 60, 30, 0.45, 0.45);
        this.hiss(0.5, 0.4, 600, 60);
        break;
    }
  }
}

export const audio = new AudioEngine();
