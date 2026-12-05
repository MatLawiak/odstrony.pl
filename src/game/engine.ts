import { audio } from "./audio";
import type { GameAssets, Sprite, SpriteName } from "./assets";
import {
  BANANA,
  BASS_GUITAR,
  BASS_RANGES,
  BOSS,
  BOSS_HIT_X,
  BOSS_MAX_HP,
  BOSS_PHASE2_FRAME,
  BOSS_PHASE2_HP,
  CHARS,
  CHORUS_RANGES,
  CIGARETTE,
  CIGARETTE_END,
  CIGARETTE_FADE,
  COLOR,
  EXPLOSION,
  EXPLOSION_SCALE,
  FONT,
  FPS,
  GROUND_Y,
  GUITAR,
  H,
  LOOP_AT_SEC,
  LOOP_TO_SEC,
  MONKEY,
  MONKEY_LANES,
  MONKEY_SAFE_X,
  PALMS_BACK,
  PALMS_FRONT,
  PLAYER_MAX_HP,
  POINTS,
  PROJ,
  SUPER_START,
  TITLE_END,
  VOCAL_RANGES,
  W,
  easeOutCubic,
  inRanges,
  noise,
  rangeEnvelope,
  type CharId,
} from "./constants";

/* ── Typy ──────────────────────────────────────────────────────────────── */

export type Input = {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  fire: boolean;
};

export type GameResult = {
  type: "gameover" | "victory";
  score: number;
  kills: number;
  bestCombo: number;
  hpBonus: number;
  timeSec: number;
};

type Projectile = {
  kind: "fireball" | "mic";
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  dmg: number;
  pierce: number;
  big: boolean;
  onBeat: boolean;
  partner: boolean;
  id: number;
  dead: boolean;
};

type Monkey = { x: number; lane: number; phase: number; born: number; nextThrow: number; dead: boolean; id: number };
type Banana = { x: number; y: number; vx: number; vy: number; g: number; born: number; dead: boolean; boss: boolean };
type Wave = { x: number; speed: number; dead: boolean; born: number };
type Explosion = { t: number; x: number; y: number; size: number; rot: number };
type Popup = { t: number; x: number; y: number; text: string; color: string; size: number; life: number };
type Pickup = { x: number; y: number; vy: number; born: number; dead: boolean };
type Sonic = { t: number; x: number; y: number; hitDone: Set<number> };

type BossState = "off" | "enter" | "fight" | "morph" | "dead";

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const overlaps = (ax: number, ay: number, aw: number, ah: number, bx: number, by: number, bw: number, bh: number) =>
  ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;

/** Pierwszy indeks w posortowanej tablicy z wartością ≥ v. */
const lowerBound = (arr: number[], v: number) => {
  let lo = 0;
  let hi = arr.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (arr[mid] < v) lo = mid + 1;
    else hi = mid;
  }
  return lo;
};

/* ── Silnik ────────────────────────────────────────────────────────────── */

export class Game {
  private ctx: CanvasRenderingContext2D;
  private raf = 0;
  private last = 0;
  private running = false;
  paused = false;

  /** Czas utworu w sekundach (zegar gry = muzyka, gdy gra). */
  private t = 0;
  /** Czas rzeczywisty od startu (animacje UI niezależne od pętli utworu). */
  private rt = 0;
  private frame = 0;

  private player = {
    x: 300,
    y: 0,
    vx: 0,
    vy: 0,
    knock: 0,
    onGround: true,
    airJumps: 1,
    hp: PLAYER_MAX_HP,
    invuln: 0,
    shootCd: 0,
    recoil: 0,
    squash: 0,
    lean: 0,
    runPhase: 0,
    flash: 0,
    muzzle: 0,
    dead: false,
    deadAt: 0,
  };
  private upHeld = false;
  private partnerShotIdx = 0;
  private nextMonkeyFrame = MONKEY.firstSpawn;

  private projectiles: Projectile[] = [];
  private monkeys: Monkey[] = [];
  private bananas: Banana[] = [];
  private waves: Wave[] = [];
  private explosions: Explosion[] = [];
  private popups: Popup[] = [];
  private pickups: Pickup[] = [];
  private sonics: Sonic[] = [];

  private boss = {
    state: "off" as BossState,
    hp: BOSS_MAX_HP,
    phase: 1,
    enterT: 0,
    morphT: 0,
    deadT: 0,
    flash: 0,
    nextVolley: 0,
    nextWave: 0,
    nextSummon: 0,
    slam: 0,
  };

  private score = 0;
  private kills = 0;
  private combo = 0;
  private comboT = -9;
  private bestCombo = 0;
  private superT = 0;
  private superStartT = -99;
  private shakeExtra = 0;
  private hurtFlash = 0;
  private ids = 0;
  private ended = false;
  private musicWanted = false;
  private lastBeatIdx = -1;
  private beatPulse = 0;
  private reducedMotion = false;

  constructor(
    private canvas: HTMLCanvasElement,
    private assets: GameAssets,
    readonly charId: CharId,
    private input: Input,
    private onEnd: (r: GameResult) => void,
    private best: number,
  ) {
    this.ctx = canvas.getContext("2d", { alpha: false })!;
    this.reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    this.player.x = charId === "dezzi" ? 330 : 320;
  }

  private get partnerId(): CharId {
    return this.charId === "dezzi" ? "dread" : "dezzi";
  }

  /* ── Cykl życia ─────────────────────────────────────────────────────── */

  start(at = 0) {
    this.running = true;
    this.last = performance.now();
    this.musicWanted = true;
    if (at > 0) {
      this.t = at;
      this.frame = at * FPS;
      this.nextMonkeyFrame = Math.max(MONKEY.firstSpawn, Math.ceil(this.frame));
      this.partnerShotIdx = lowerBound(this.assets.song.shots[CHARS[this.partnerId].proj], this.frame);
    }
    audio.playMusic(at);
    const loop = (now: number) => {
      if (!this.running) return;
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      if (!this.paused) this.update(dt);
      this.render();
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    audio.pauseMusic();
  }

  setPaused(p: boolean) {
    this.paused = p;
    if (p) audio.pauseMusic();
    else if (!this.ended && audio.enabled) audio.playMusic(this.t);
    this.last = performance.now();
  }

  /** Wywoływane po przełączeniu AUDIO: ON/OFF. */
  syncAudio() {
    if (audio.enabled && !this.paused && !this.player.dead && this.t < 159) audio.playMusic(this.t);
    else audio.pauseMusic();
  }

  /* ── Pomocnicze odczyty utworu ──────────────────────────────────────── */

  private band(name: "bass" | "mid" | "high", f = this.frame) {
    const arr = this.assets.song[name];
    return (arr[clamp(Math.floor(f), 0, arr.length - 1)] ?? 0) / 99;
  }

  private get isSuper() {
    return this.frame >= SUPER_START && this.boss.state !== "dead";
  }

  private bossAlive() {
    return this.boss.state === "enter" || this.boss.state === "fight" || this.boss.state === "morph";
  }

  /** Odległość (w klatkach) do najbliższego uderzenia basu. */
  private beatDistance(f: number) {
    const beats = this.assets.song.beats;
    const i = lowerBound(beats, f);
    let d = Infinity;
    if (i < beats.length) d = Math.min(d, beats[i] - f);
    if (i > 0) d = Math.min(d, f - beats[i - 1]);
    return d;
  }

  /** Tor skoku partnera: łuki na uderzenia basu, wzór z klipu (jumpTrack). */
  private partnerJump(f: number) {
    const beats = this.assets.song.beats;
    const delay = this.partnerId === "dread" ? 5 : 0;
    let h = 0;
    for (let i = lowerBound(beats, f - delay - 22); i < beats.length && beats[i] <= f - delay; i++) {
      const start = beats[i] + delay;
      const sup = start >= SUPER_START;
      const dur = sup ? 21 : 17;
      const k = f - start;
      if (k < 0 || k >= dur) continue;
      const peak = (sup ? 285 : 150) * (0.62 + 0.38 * this.band("bass", beats[i]));
      h = Math.max(h, Math.pow(Math.sin((k / dur) * Math.PI), 0.72) * peak);
    }
    return h;
  }

  /* ── Aktualizacja ───────────────────────────────────────────────────── */

  private update(dt: number) {
    this.rt += dt;
    this.advanceClock(dt);
    const f = this.frame;

    // SUPER POWER: płynne wejście/wyjście kolorów (superT 0..1).
    const superTarget = this.isSuper ? 1 : 0;
    this.superT += clamp(superTarget - this.superT, -dt * 2.2, dt * 2.2);
    if (this.isSuper && this.superStartT < 0) {
      this.superStartT = this.rt;
      audio.play("super");
    }

    // Metronom: krótki puls przy każdym uderzeniu basu (UI rytmu).
    const beats = this.assets.song.beats;
    const bi = lowerBound(beats, f + 0.001) - 1;
    if (bi !== this.lastBeatIdx && bi >= 0) {
      this.lastBeatIdx = bi;
      this.beatPulse = 1;
    }
    this.beatPulse = Math.max(0, this.beatPulse - dt * 4);

    this.updatePlayer(dt);
    this.updatePartner();
    this.spawnMonkeys();
    this.updateBoss(dt);
    this.updateEntities(dt);
    this.collide();

    this.hurtFlash = Math.max(0, this.hurtFlash - dt * 3);
    this.shakeExtra = Math.max(0, this.shakeExtra - dt * 3.2);
    this.explosions = this.explosions.filter((e) => (this.rt - e.t) * FPS < EXPLOSION.frames + 1 || e.t > this.rt);
    this.popups = this.popups.filter((p) => this.rt - p.t < p.life);

    // Koniec gry: wydarzenie dla Reacta z małym opóźnieniem (żeby wybuch się dograł).
    if (!this.ended && this.player.dead && this.rt - this.player.deadAt > 1.5) this.finish("gameover");
    if (!this.ended && this.boss.state === "dead" && this.rt - this.boss.deadT > 2.8) this.finish("victory");
  }

  private advanceClock(dt: number) {
    const prev = this.t;
    this.t += dt;
    if (audio.enabled && this.musicWanted) {
      const m = audio.getMusic();
      if (!m.paused && m.readyState >= 3 && !m.seeking) {
        const drift = m.currentTime - this.t;
        // Zegar = audio: duży rozjazd przeskakujemy, mały wygładzamy.
        // Muzyka spóźniona (np. doładowywała się) → przewijamy ją, a nie cofamy grę.
        if (drift > 0.25) this.t = m.currentTime;
        else if (drift < -0.25) m.currentTime = this.t;
        else this.t += drift * 0.12;
      }
    }
    // Boss żyje, a utwór się kończy: wracamy na początek solówki.
    if (this.t >= LOOP_AT_SEC && this.bossAlive()) {
      this.t = LOOP_TO_SEC;
      this.partnerShotIdx = lowerBound(this.assets.song.shots[CHARS[this.partnerId].proj], this.t * FPS);
      this.nextMonkeyFrame = Math.ceil(this.t * FPS);
      if (audio.enabled) {
        const m = audio.getMusic();
        m.currentTime = LOOP_TO_SEC;
        void m.play().catch(() => undefined);
      }
    }
    if (prev < 159 && this.t >= 159) audio.pauseMusic();
    this.frame = this.t * FPS;
  }

  private updatePlayer(dt: number) {
    const p = this.player;
    const c = CHARS[this.charId];
    p.invuln = Math.max(0, p.invuln - dt);
    p.flash = Math.max(0, p.flash - dt);
    p.recoil = Math.max(0, p.recoil - dt * 6);
    p.squash = Math.max(0, p.squash - dt * 5);
    p.muzzle = Math.max(0, p.muzzle - dt);
    p.shootCd -= dt;
    if (p.dead) return;

    const dir = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
    const speed = 600;
    p.knock *= Math.pow(0.02, dt);
    p.vx = dir * speed + p.knock;
    p.x += p.vx * dt;
    const maxX = this.bossAlive() || (this.boss.state === "off" && this.frame > SUPER_START - 60) ? 1040 : 1500;
    p.x = clamp(p.x, 140, maxX);
    p.lean += (dir * 7 - p.lean) * Math.min(1, dt * 12);
    if (dir && p.onGround) p.runPhase += dt * 14;

    // Skok (z krawędzi wciśnięcia) + podwójny skok w powietrzu.
    const upNow = this.input.up;
    if (upNow && !this.upHeld) {
      if (p.onGround) {
        p.vy = this.isSuper ? 1560 : 1320;
        p.onGround = false;
        p.squash = 0;
        audio.play("jump");
      } else if (p.airJumps > 0) {
        p.airJumps--;
        p.vy = 1180;
        audio.play("jump");
      }
    }
    // Krótkie puszczenie = niższy skok.
    if (!upNow && this.upHeld && p.vy > 300) p.vy *= 0.55;
    this.upHeld = upNow;

    if (!p.onGround) {
      p.vy -= (this.input.down ? 7600 : 4300) * dt;
      p.y += p.vy * dt;
      if (p.y <= 0) {
        p.y = 0;
        p.vy = 0;
        p.onGround = true;
        p.airJumps = 1;
        p.squash = 1;
      }
    }

    // Strzał (przytrzymanie = ogień ciągły z cooldownem).
    if (this.input.fire && p.shootCd <= 0) {
      p.shootCd = c.cooldown;
      this.firePlayer();
    }
  }

  private firePlayer() {
    const p = this.player;
    const c = CHARS[this.charId];
    const spec = PROJ[c.proj];
    const big = c.proj === "fireball" && this.isSuper;
    const scale = big ? 2 : 1;
    const onBeat = this.beatDistance(this.frame) <= 3;
    const w = spec.w * scale;
    const h = spec.h * scale;
    const muzzleY = GROUND_Y - c.h * 0.62 - p.y;
    this.projectiles.push({
      kind: c.proj,
      x: p.x + c.w * c.muzzle - (big ? 60 : 20),
      y: muzzleY - h / 2,
      w,
      h,
      vx: spec.speed * (big ? 1.08 : 1),
      dmg: spec.dmg * (big ? 1.5 : 1) * (onBeat ? 2 : 1),
      pierce: c.proj === "mic" ? 1 : 0,
      big,
      onBeat,
      partner: false,
      id: this.ids++,
      dead: false,
    });
    p.recoil = 1;
    p.muzzle = 0.07;
    audio.play(c.proj);
    if (onBeat) {
      this.addScore(POINTS.onBeat);
      this.popup("RYTM!", p.x + c.w / 2, GROUND_Y - c.h - p.y - 70, "#FFE14A", 26, 0.5);
    }
    // Pale Dread w SUPER POWER: każdy strzał odpala stożek dźwięku (sonic combo z klipu).
    if (this.charId === "dread" && this.isSuper) {
      this.sonics.push({ t: this.rt, x: p.x + c.w * 0.8, y: muzzleY, hitDone: new Set() });
    }
  }

  private updatePartner() {
    // CPU-partner strzela w tych klatkach, w których strzelał w klipie (co drugi strzał).
    const id = this.partnerId;
    const c = CHARS[id];
    const shots = this.assets.song.shots[c.proj];
    while (this.partnerShotIdx < shots.length && shots[this.partnerShotIdx] <= this.frame) {
      const idx = this.partnerShotIdx++;
      if (idx % 2 !== 0 || this.player.dead || this.ended) continue;
      const spec = PROJ[c.proj];
      const pos = this.partnerPos();
      const y = GROUND_Y - c.h * pos.scale * 0.62 - this.partnerJump(this.frame);
      this.projectiles.push({
        kind: c.proj,
        x: pos.x + c.w * c.muzzle,
        y: y - spec.h / 2,
        w: spec.w,
        h: spec.h,
        vx: spec.speed,
        dmg: 1,
        pierce: 0,
        big: false,
        onBeat: false,
        partner: true,
        id: this.ids++,
        dead: false,
      });
    }
  }

  /** Pozycja partnera: z tyłu, w zwrotce Dread wysuwa się (inscenizacja z klipu). */
  private partnerPos() {
    const v = rangeEnvelope(VOCAL_RANGES, this.frame) * (this.isSuper ? 0.45 : 1);
    if (this.partnerId === "dread") return { x: 40 + 70 * v, scale: 1 + 0.1 * v, v };
    return { x: 60 - 10 * v, scale: 1 - 0.08 * v, v };
  }

  private spawnMonkeys() {
    if (this.player.dead || this.boss.state === "dead") return;
    while (this.frame >= this.nextMonkeyFrame) {
      const f = this.nextMonkeyFrame;
      const id = this.ids++;
      this.monkeys.push({
        x: MONKEY.x0,
        lane: MONKEY_LANES[Math.floor(noise(id * 3.1) * MONKEY_LANES.length)],
        phase: noise(id * 7.7) * Math.PI * 2,
        born: this.rt - (this.frame - f) / FPS,
        nextThrow: this.rt + 0.6 + noise(id * 1.3) * 0.8,
        dead: false,
        id,
      });
      this.nextMonkeyFrame += f >= SUPER_START ? MONKEY.fightEvery : MONKEY.spawnEvery;
    }
  }

  private monkeyY(m: Monkey) {
    const age = (this.rt - m.born) * FPS;
    return m.lane - Math.abs(Math.sin(age * 0.085 + m.phase)) * 84;
  }

  private bossBox() {
    const ph2 = this.boss.phase === 2;
    const s = ph2 ? BOSS.phase2Scale : 1;
    const w = BOSS.w * s;
    const h = BOSS.h * s;
    let x = BOSS.x - (w - BOSS.w) / 2;
    if (this.boss.state === "enter") {
      const k = easeOutCubic((this.rt - this.boss.enterT) * FPS / BOSS.enterFrames);
      x = 2000 + (x - 2000) * k;
    }
    return { x, y: GROUND_Y - h, w, h };
  }

  private updateBoss(dt: number) {
    const b = this.boss;
    b.flash = Math.max(0, b.flash - dt * 7.5);
    b.slam = Math.max(0, b.slam - dt * 3);
    if (b.state === "off" && this.frame >= SUPER_START && !this.player.dead) {
      b.state = "enter";
      b.enterT = this.rt;
      b.nextVolley = this.rt + 3;
      b.nextWave = this.rt + 6;
      b.nextSummon = this.rt + 999;
    }
    if (b.state === "enter" && (this.rt - b.enterT) * FPS >= BOSS.enterFrames) b.state = "fight";
    if (b.state === "morph" && (this.rt - b.morphT) * FPS >= BOSS.morphFrames) b.state = "fight";

    // FURY: przy 34% HP albo w klatce 4301 (jak w klipie), co nastąpi pierwsze.
    if (b.phase === 1 && (b.state === "fight" || b.state === "enter") &&
      (b.hp <= BOSS_MAX_HP * BOSS_PHASE2_HP || this.frame >= BOSS_PHASE2_FRAME)) {
      b.phase = 2;
      b.state = "morph";
      b.morphT = this.rt;
      b.hp = Math.min(b.hp, BOSS_MAX_HP * BOSS_PHASE2_HP);
      b.nextSummon = this.rt + 4;
      this.shakeExtra = 1;
      audio.play("fury");
      this.popup("FURY!!", 1500, 300, COLOR.hpFury, 60, 1.4);
      // Na otarcie łez: z nieba spada serce +1 HP.
      this.pickups.push({ x: 620, y: -60, vy: 0, born: this.rt, dead: false });
    }
    if (b.state !== "fight" || this.player.dead) return;

    const box = this.bossBox();
    const ph2 = b.phase === 2;
    // Atak 1: salwa bananów w stronę gracza.
    if (this.rt >= b.nextVolley) {
      b.nextVolley = this.rt + (ph2 ? 1.7 : 2.5);
      const n = ph2 ? 3 : 2;
      for (let i = 0; i < n; i++) {
        this.throwBanana(box.x + box.w * 0.22, box.y + box.h * 0.18, true, i, n);
      }
    }
    // Atak 2: uderzenie w ziemię → fala uderzeniowa (trzeba przeskoczyć).
    if (this.rt >= b.nextWave) {
      b.nextWave = this.rt + (ph2 ? 3.1 : 5.5);
      b.slam = 1;
      this.waves.push({ x: box.x + 40, speed: ph2 ? 880 : 720, dead: false, born: this.rt });
      if (ph2 && noise(this.rt) > 0.45) this.waves.push({ x: box.x + 40 + 330, speed: 880, dead: false, born: this.rt });
      this.shakeExtra = Math.max(this.shakeExtra, 0.5);
      audio.play("shockwave");
    }
    // Atak 3 (tylko FURY): przywołanie dwóch małp.
    if (ph2 && this.rt >= b.nextSummon) {
      b.nextSummon = this.rt + 6.5;
      for (let i = 0; i < 2; i++) {
        const id = this.ids++;
        this.monkeys.push({
          x: box.x + 80,
          lane: MONKEY_LANES[i === 0 ? 1 : 2],
          phase: i * 1.6,
          born: this.rt,
          nextThrow: this.rt + 0.9 + i * 0.4,
          dead: false,
          id,
        });
      }
    }
  }

  /** Banan lecący parabolą w stronę gracza (w klipie był dekoracją, tu rani). */
  private throwBanana(x: number, y: number, boss: boolean, i = 0, n = 1) {
    const c = CHARS[this.charId];
    const g = 560;
    const vy0 = -260 - i * 90;
    const targetX = this.player.x + c.w / 2 + (i - (n - 1) / 2) * 120 + (boss ? 0 : -40);
    const targetY = GROUND_Y - c.h * 0.45;
    const dy = targetY - y;
    const tFlight = (-vy0 + Math.sqrt(Math.max(0, vy0 * vy0 + 2 * g * dy))) / g;
    const vx = -clamp((x - targetX) / Math.max(0.6, tFlight), 260, 1100);
    this.bananas.push({ x, y, vx, vy: vy0, g, born: this.rt, dead: false, boss });
  }

  private updateEntities(dt: number) {
    for (const p of this.projectiles) {
      p.x += p.vx * dt;
      if (p.x > W + 220) p.dead = true;
    }
    for (const m of this.monkeys) {
      m.x -= MONKEY.speed * dt;
      if (m.x < -MONKEY.w) m.dead = true;
      // Rzut bananem: tylko gdy małpa jest w kadrze i przed graczem.
      if (!this.player.dead && this.rt >= m.nextThrow && m.x > 430 && m.x < 1720 && m.x > this.player.x + 220 && this.frame > 420) {
        m.nextThrow = this.rt + (this.isSuper ? 1.9 : 1.55) + noise(m.id + this.rt) * 0.6;
        this.throwBanana(m.x, this.monkeyY(m) + MONKEY.h * 0.45, false);
      }
    }
    for (const b of this.bananas) {
      b.vy += b.g * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.x < -BANANA.w || b.y > GROUND_Y) b.dead = true;
    }
    for (const w of this.waves) {
      w.x -= w.speed * dt;
      if (w.x < -200) w.dead = true;
    }
    for (const k of this.pickups) {
      if (k.y < GROUND_Y - 40) {
        k.vy += 1600 * dt;
        k.y = Math.min(GROUND_Y - 40, k.y + k.vy * dt);
      }
      if (this.rt - k.born > 7) k.dead = true;
    }
    this.sonics = this.sonics.filter((s) => (this.rt - s.t) * FPS < 7);
    this.projectiles = this.projectiles.filter((p) => !p.dead);
    this.monkeys = this.monkeys.filter((m) => !m.dead);
    this.bananas = this.bananas.filter((b) => !b.dead);
    this.waves = this.waves.filter((w) => !w.dead);
    this.pickups = this.pickups.filter((k) => !k.dead);
  }

  private playerBox() {
    const p = this.player;
    const c = CHARS[this.charId];
    const top = GROUND_Y - p.y - c.h;
    return { x: p.x + c.w * 0.22, y: top + c.h * 0.1, w: c.w * 0.56, h: c.h * 0.86 };
  }

  private collide() {
    const sup = this.isSuper;
    const pb = this.playerBox();

    // Pociski vs małpy i banany.
    for (const p of this.projectiles) {
      if (p.dead) continue;
      const hx = p.x + p.w * 0.25;
      const hy = p.y + p.h * 0.25;
      const hw = p.w * 0.5;
      const hh = p.h * 0.5;
      for (const m of this.monkeys) {
        if (m.dead || m.x >= MONKEY_SAFE_X) continue;
        const my = this.monkeyY(m);
        if (overlaps(hx, hy, hw, hh, m.x + MONKEY.w * 0.14, my + MONKEY.h * 0.12, MONKEY.w * 0.72, MONKEY.h * 0.76)) {
          this.killMonkey(m, p.partner);
          if (p.pierce > 0) p.pierce--;
          else {
            p.dead = true;
            break;
          }
        }
      }
      if (p.dead) continue;
      for (const b of this.bananas) {
        if (b.dead) continue;
        if (overlaps(hx, hy, hw, hh, b.x + 20, b.y + 16, BANANA.w - 40, BANANA.h - 32)) {
          b.dead = true;
          this.addExplosion(b.x + BANANA.w / 2, b.y + BANANA.h / 2, 150);
          if (!p.partner) this.addScore(POINTS.banana);
          audio.play("hit");
          if (p.kind === "fireball") {
            p.dead = true;
            break;
          }
        }
      }
      // Trafienie w bossa: pocisk dolatuje do linii BOSS_HIT_X (jak w klipie), w pionie w korpusie.
      if (!p.dead && (this.boss.state === "fight" || this.boss.state === "morph")) {
        const box = this.bossBox();
        const hitX = box.x + box.w * 0.2;
        if (p.x + p.w >= Math.max(hitX, BOSS_HIT_X - 20) && p.y + p.h > box.y + box.h * 0.08) {
          p.dead = true;
          this.hitBoss(p.dmg, p.partner);
        }
      }
    }

    // Stożki dźwięku (Pale Dread w SUPER POWER).
    for (const s of this.sonics) {
      const k = (this.rt - s.t) * FPS / 7;
      const scale = 0.66 + 0.7 * k;
      const len = 740 * scale * 0.9;
      const half = 356 * scale * 0.35;
      for (const m of this.monkeys) {
        if (m.dead || s.hitDone.has(m.id) || m.x >= MONKEY_SAFE_X) continue;
        const my = this.monkeyY(m) + MONKEY.h / 2;
        if (m.x < s.x + len && m.x + MONKEY.w > s.x && Math.abs(my - s.y) < half) {
          s.hitDone.add(m.id);
          this.killMonkey(m, false);
        }
      }
      for (const b of this.bananas) {
        if (!b.dead && b.x < s.x + len && b.x > s.x - 40 && Math.abs(b.y - s.y) < half) b.dead = true;
      }
      if (!s.hitDone.has(-1) && (this.boss.state === "fight") && s.x + len >= this.bossBox().x + 100) {
        s.hitDone.add(-1);
        this.hitBoss(2, false);
      }
    }

    if (this.player.dead) return;

    // Gracz vs małpy, banany, fale, apteczki.
    for (const m of this.monkeys) {
      if (m.dead) continue;
      const my = this.monkeyY(m);
      if (overlaps(pb.x, pb.y, pb.w, pb.h, m.x + MONKEY.w * 0.2, my + MONKEY.h * 0.2, MONKEY.w * 0.6, MONKEY.h * 0.6)) {
        if (this.hurt(m.x)) {
          m.dead = true;
          this.addExplosion(m.x + MONKEY.w / 2, my + MONKEY.h / 2, sup ? EXPLOSION.superSize * 0.6 : EXPLOSION.size);
        }
      }
    }
    for (const b of this.bananas) {
      if (b.dead) continue;
      if (overlaps(pb.x, pb.y, pb.w, pb.h, b.x + 22, b.y + 18, BANANA.w - 44, BANANA.h - 36)) {
        if (this.hurt(b.x)) b.dead = true;
      }
    }
    for (const w of this.waves) {
      if (overlaps(pb.x, pb.y, pb.w, pb.h, w.x, GROUND_Y - 70, 110, 70)) this.hurt(w.x + 200);
    }
    for (const k of this.pickups) {
      if (overlaps(pb.x - 20, pb.y, pb.w + 40, pb.h, k.x - 30, k.y - 30, 60, 60)) {
        k.dead = true;
        if (this.player.hp < PLAYER_MAX_HP) {
          this.player.hp++;
          this.popup("+1 HP", k.x, k.y - 60, COLOR.hpFull, 30, 0.9);
        } else {
          this.addScore(500);
          this.popup("+500", k.x, k.y - 60, COLOR.hpFull, 30, 0.9);
        }
        this.addScore(POINTS.heart);
        audio.play("pickup");
      }
    }
  }

  private killMonkey(m: Monkey, byPartner: boolean) {
    const sup = this.isSuper;
    m.dead = true;
    const my = this.monkeyY(m);
    this.addExplosion(m.x + MONKEY.w / 2, my + MONKEY.h / 2, sup ? EXPLOSION.superSize : EXPLOSION.size);
    audio.play("explosion");
    if (byPartner) return;
    const pts = sup ? POINTS.superMonkey : POINTS.monkey;
    this.addScore(pts);
    this.kills++;
    this.bumpCombo(m.x + MONKEY.w / 2, my);
    this.popup(`+${pts}`, m.x + MONKEY.w / 2, my, "#FFFFFF", 24, 0.7);
    // Co 8. małpa zostawia serduszko +1 HP.
    if (this.kills % 8 === 0) this.pickups.push({ x: m.x + MONKEY.w / 2, y: my + 60, vy: -300, born: this.rt, dead: false });
  }

  private hitBoss(dmg: number, byPartner: boolean) {
    const b = this.boss;
    if (b.state === "dead" || b.state === "off") return;
    b.hp = Math.max(0, b.hp - dmg);
    b.flash = 1;
    const box = this.bossBox();
    const n = this.ids++;
    this.addExplosion(
      box.x + box.w * 0.25 + noise(n * 4.7) * box.w * 0.42,
      GROUND_Y - box.h * (0.24 + noise(n * 8.3) * 0.52),
      EXPLOSION.size * (0.72 + noise(n * 2.9) * 0.5),
    );
    audio.play("hit");
    if (!byPartner) {
      this.addScore(POINTS.bossHit * Math.round(dmg));
      this.bumpCombo(box.x + 100, box.y + 200);
    }
    if (b.hp <= 0) this.killBoss();
  }

  private killBoss() {
    const b = this.boss;
    const box = this.bossBox();
    b.state = "dead";
    b.deadT = this.rt;
    // 16 wybuchów rozsianych po sylwetce w ciągu ~17 klatek (jak w klipie).
    for (let i = 0; i < 16; i++) {
      this.explosions.push({
        t: this.rt + (i / 16) * 17 / FPS,
        x: box.x + noise(i * 5.1) * box.w,
        y: GROUND_Y - box.h * (0.1 + noise(i * 13.7) * 0.85),
        size: EXPLOSION.superSize * (0.52 + noise(i * 3.3) * 0.7),
        rot: noise(i * 1.7) * 90 - 45,
      });
    }
    this.explosions.sort((a, c) => a.t - c.t);
    this.monkeys.forEach((m) => this.killMonkey(m, true));
    this.bananas = [];
    this.waves = [];
    this.shakeExtra = 1;
    this.addScore(POINTS.bossKill);
    this.popup("+5000", box.x + box.w / 2, box.y + 120, COLOR.score, 56, 2.4);
    audio.play("bigExplosion");
    window.setTimeout(() => audio.play("victory"), 700);
  }

  /** Obrażenia gracza. Zwraca true, jeśli trafienie zostało przyjęte. */
  private hurt(fromX: number) {
    const p = this.player;
    if (p.invuln > 0 || p.dead || this.boss.state === "dead") return false;
    p.hp--;
    p.invuln = 1.4;
    p.flash = 0.16;
    // Odrzut: od źródła trafienia + mały podskok.
    p.knock = fromX > p.x ? -900 : 900;
    if (p.onGround) {
      p.vy = 620;
      p.onGround = false;
    }
    this.hurtFlash = 1;
    this.shakeExtra = Math.max(this.shakeExtra, 0.55);
    this.combo = 0;
    audio.play("hurt");
    if (p.hp <= 0) {
      p.dead = true;
      p.deadAt = this.rt;
      const c = CHARS[this.charId];
      for (let i = 0; i < 5; i++) {
        this.explosions.push({
          t: this.rt + i * 0.08,
          x: p.x + c.w * (0.2 + noise(i * 2.3) * 0.6),
          y: GROUND_Y - p.y - c.h * (0.15 + noise(i * 5.9) * 0.75),
          size: 320,
          rot: noise(i) * 90 - 45,
        });
      }
      audio.play("bigExplosion");
      audio.tapeStop();
      window.setTimeout(() => audio.play("gameOver"), 500);
    }
    return true;
  }

  private bumpCombo(x: number, y: number) {
    this.combo = this.rt - this.comboT < 1.6 ? this.combo + 1 : 1;
    this.comboT = this.rt;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    if (this.combo % 5 === 0) {
      this.addScore(20 * this.combo);
      this.popup(`COMBO x${this.combo}!`, clamp(x, 400, 1500), clamp(y, 300, 700), COLOR.score, 46, 0.9);
      audio.play("combo");
    }
  }

  private addScore(n: number) {
    this.score += n;
  }

  private addExplosion(x: number, y: number, size: number) {
    this.explosions.push({ t: this.rt, x, y, size, rot: noise(this.ids++ * 1.7) * 90 - 45 });
  }

  private popup(text: string, x: number, y: number, color: string, size: number, life: number) {
    this.popups.push({ t: this.rt, x, y, text, color, size, life });
  }

  private finish(type: GameResult["type"]) {
    this.ended = true;
    const hpBonus = type === "victory" ? this.player.hp * POINTS.hpBonus : 0;
    this.score += hpBonus;
    this.onEnd({ type, score: this.score, kills: this.kills, bestCombo: this.bestCombo, hpBonus, timeSec: Math.round(this.rt) });
  }

  /* ── Render ─────────────────────────────────────────────────────────── */

  private draw(name: SpriteName, x: number, y: number, w: number, h: number, flip = false, flash = 0) {
    const s: Sprite = this.assets.sprites[name];
    const g = this.ctx;
    const kx = w / s.w;
    const ky = h / s.h;
    const dx = x - s.pad * kx;
    const dy = y - s.pad * ky;
    const dw = (s.w + s.pad * 2) * kx;
    const dh = (s.h + s.pad * 2) * ky;
    if (flip) {
      g.save();
      g.translate(x + w / 2, 0);
      g.scale(-1, 1);
      g.translate(-(x + w / 2), 0);
    }
    g.drawImage(s.img, dx, dy, dw, dh);
    if (flash > 0 && s.flash) {
      g.save();
      g.globalAlpha *= Math.min(1, flash);
      g.drawImage(s.flash, dx, dy, dw, dh);
      g.restore();
    }
    if (flip) g.restore();
  }

  /** Siła wstrząsu (wzór shakeAt z klipu + wstrząsy z gry). */
  private shake() {
    let s = 0;
    let big = false;
    for (const e of this.explosions) {
      const age = (this.rt - e.t) * FPS;
      if (age < 0 || age >= EXPLOSION.frames) continue;
      const v = (1 - age / EXPLOSION.frames) * (e.size > EXPLOSION.size ? 1 : 0.55);
      if (v > s) {
        s = v;
        big = e.size > EXPLOSION.size;
      }
    }
    const extra = this.shakeExtra;
    const amp = extra > 0.6 ? 42 : this.isSuper && big ? 24 : 9;
    s = Math.max(s, extra);
    const k = this.reducedMotion ? 0.25 : 1;
    return {
      x: Math.sin(this.rt * 30 * 23.1) * amp * s * k,
      y: Math.cos(this.rt * 30 * 17.7) * amp * s * k,
    };
  }

  private resize() {
    const c = this.canvas;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = c.clientWidth || 960;
    const pw = Math.min(1920, Math.round(cssW * dpr));
    const ph = Math.round((pw * H) / W);
    if (c.width !== pw || c.height !== ph) {
      c.width = pw;
      c.height = ph;
    }
    return pw / W;
  }

  private render() {
    const g = this.ctx;
    const k = this.resize();
    g.setTransform(k, 0, 0, k, 0, 0);
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = "medium";

    const f = this.frame;
    const bass = this.band("bass");
    const high = this.band("high");
    const sh = this.shake();

    g.fillStyle = "#050014";
    g.fillRect(0, 0, W, H);
    g.save();
    const breathe = 1 + bass * 0.009;
    g.translate(W / 2 + sh.x, H / 2 + sh.y);
    g.scale(breathe, breathe);
    g.translate(-W / 2, -H / 2);

    this.renderBackground(bass);
    this.renderGround();
    this.renderPalms();
    this.renderWaves();
    this.renderBoss(bass);
    this.renderMonkeys();
    this.renderBananas();
    this.renderPickups();
    this.renderProjectiles();
    this.renderSonics();
    this.renderCharacters(bass, high);
    this.renderExplosions();
    this.renderSuperFx(bass, high);
    this.renderPopups();
    this.renderHud(bass, high);
    if (f < TITLE_END + 20) this.renderTitle(bass);
    g.restore();

    // Czerwony błysk obrażeń (nie trzęsie się).
    if (this.hurtFlash > 0) {
      const grd = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H);
      grd.addColorStop(0, "rgba(255,0,40,0)");
      grd.addColorStop(1, `rgba(255,0,40,${0.55 * this.hurtFlash})`);
      g.fillStyle = grd;
      g.fillRect(0, 0, W, H);
    }
  }

  private renderBackground(bass: number) {
    const g = this.ctx;
    const v = this.assets.video;
    const src: CanvasImageSource = v.readyState >= 2 ? v : this.assets.poster;
    try {
      g.drawImage(src, 0, 0, W, H);
    } catch {
      g.drawImage(this.assets.poster, 0, 0, W, H);
    }
    if (v.paused && v.readyState >= 2) void v.play().catch(() => undefined);

    // Puls basu (jaśniej na uderzeniu).
    g.globalCompositeOperation = "soft-light";
    g.fillStyle = `rgba(255,220,200,${0.08 + bass * 0.22})`;
    g.fillRect(0, 0, W, H);

    // SUPER POWER: zachód słońca przechodzi w fiolet (hue-rotate z klipu → tryb „color”).
    const st = this.superT;
    if (st > 0.01) {
      g.globalCompositeOperation = "color";
      g.fillStyle = `rgba(190,60,255,${0.62 * st})`;
      g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = "screen";
      const grd = g.createRadialGradient(W * 0.5, H * 0.62, 0, W * 0.5, H * 0.62, W * 0.55);
      grd.addColorStop(0, `rgba(177,75,255,${st * (0.18 + bass * 0.22)})`);
      grd.addColorStop(1, "rgba(177,75,255,0)");
      g.fillStyle = grd;
      g.fillRect(0, 0, W, H);
    }
    g.globalCompositeOperation = "source-over";
    // Mgła nad wodą.
    const mist = g.createLinearGradient(0, H, 0, H * 0.55);
    mist.addColorStop(0, `rgba(20,0,45,${0.35 + st * 0.35})`);
    mist.addColorStop(1, "rgba(20,0,45,0)");
    g.fillStyle = mist;
    g.fillRect(0, 0, W, H);
  }

  private renderGround() {
    const g = this.ctx;
    const sup = this.superT > 0.5;
    const grd = g.createLinearGradient(0, GROUND_Y, 0, H);
    grd.addColorStop(0, sup ? "#2A0A4A" : COLOR.ground);
    grd.addColorStop(1, COLOR.groundBottom);
    g.fillStyle = grd;
    g.fillRect(0, GROUND_Y, W, H - GROUND_Y);
    g.fillStyle = sup ? COLOR.neon : COLOR.groundStripe;
    g.fillRect(0, GROUND_Y, W, 6);
    if (sup) {
      g.fillStyle = "rgba(177,75,255,0.35)";
      g.fillRect(0, GROUND_Y - 6, W, 6);
    }
    const f = this.frame;
    const row = (y: number, h: number, w: number, gap: number, speed: number, color: string) => {
      g.fillStyle = color;
      const off = (f * speed) % gap;
      for (let x = -off; x < W + gap; x += gap) g.fillRect(x, y, w, h);
    };
    row(GROUND_Y + 40, 6, 70, 150, 2.6, sup ? "rgba(177,75,255,0.55)" : "rgba(91,31,143,0.7)");
    row(GROUND_Y + 110, 10, 130, 240, 5.2, sup ? "rgba(77,232,255,0.6)" : "rgba(122,0,194,0.65)");
  }

  private renderPalms() {
    const g = this.ctx;
    const burning = this.superT > 0.5;
    const name: SpriteName = burning ? "palmBurning" : "palm";
    const layer = (L: typeof PALMS_BACK, alpha: number) => {
      const span = L.count * L.gap;
      g.globalAlpha = alpha;
      for (let i = 0; i < L.count; i++) {
        const raw = W + i * L.gap - this.frame * L.speed;
        const x = (((raw % span) + span) % span) - L.gap;
        const w = L.h * 0.92;
        this.draw(name, x, L.y - L.h, w, L.h);
      }
      g.globalAlpha = 1;
    };
    layer(PALMS_BACK, 0.55);
    layer(PALMS_FRONT, 1);
  }

  private renderWaves() {
    const g = this.ctx;
    const fury = this.boss.phase === 2;
    for (const w of this.waves) {
      const age = this.rt - w.born;
      // Pikselowa fala: trzy schodki + poświata.
      g.fillStyle = fury ? "rgba(255,43,60,0.35)" : "rgba(177,75,255,0.35)";
      g.fillRect(w.x - 20, GROUND_Y - 90, 150, 90);
      g.fillStyle = fury ? "#FF2B3C" : "#B14BFF";
      const wob = Math.sin(age * 40) * 6;
      g.fillRect(w.x, GROUND_Y - 30, 110, 30);
      g.fillRect(w.x + 14, GROUND_Y - 52 + wob, 82, 22);
      g.fillRect(w.x + 32, GROUND_Y - 70 + wob, 46, 18);
      g.fillStyle = "#FFFFFF";
      g.fillRect(w.x + 40, GROUND_Y - 66 + wob, 30, 6);
    }
  }

  private renderBoss(bass: number) {
    const b = this.boss;
    if (b.state === "off" || b.state === "dead") return;
    const g = this.ctx;
    const box = this.bossBox();
    const ph2 = b.phase === 2;
    const hpN = b.hp / BOSS_MAX_HP;
    const f = this.frame;
    const rage = ph2 ? 1 : 0.35;
    const bob = Math.sin(f * 0.09) * 12 + bass * 14 + b.slam * 40 * Math.sin(b.slam * Math.PI);
    const jitter = Math.sin(f * (0.9 + rage)) * (2 + (1 - hpN) * 7) * rage + b.flash * 14;
    const morphK = b.state === "morph" ? (this.rt - b.morphT) * FPS / BOSS.morphFrames : 1;
    const morph = b.state === "morph" ? Math.max(0, 1 - Math.abs(morphK * 13 - 2) / 11) : 0;
    const scale = 1 + morph * 0.16 + bass * 0.02;

    // Poświata i cień (radial zamiast drogiego shadowBlur).
    const cx = box.x + box.w / 2;
    const glow = g.createRadialGradient(cx, box.y + box.h * 0.55, 40, cx, box.y + box.h * 0.55, box.w * 0.75);
    glow.addColorStop(0, ph2 ? `rgba(255,43,60,${0.35 + bass * 0.3})` : `rgba(120,0,200,${0.3 + bass * 0.25})`);
    glow.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = glow;
    g.fillRect(box.x - box.w * 0.4, box.y - 100, box.w * 1.8, box.h + 140);
    g.fillStyle = ph2 ? "rgba(255,43,60,0.35)" : "rgba(40,0,70,0.55)";
    g.beginPath();
    g.ellipse(cx, GROUND_Y + 8, box.w * 0.42, 26, 0, 0, Math.PI * 2);
    g.fill();

    g.save();
    g.translate(cx + jitter, GROUND_Y - bob);
    g.scale(scale, scale);
    const flash = Math.max(b.flash * 0.65, b.state === "morph" ? Math.max(0, 1 - morphK * 2.4) : 0);
    this.draw(ph2 ? "bossFury" : "bossBaboon", -box.w / 2, -box.h, box.w, box.h, false, flash);
    g.restore();
  }

  private renderMonkeys() {
    const g = this.ctx;
    for (const m of this.monkeys) {
      const age = (this.rt - m.born) * FPS;
      const y = this.monkeyY(m);
      g.save();
      g.translate(m.x + MONKEY.w / 2, y + MONKEY.h / 2);
      g.rotate((Math.sin(age * 0.22 + m.phase) * 7 * Math.PI) / 180);
      // Sprite odbity scaleX(-1): małpa leci w lewo.
      this.draw("monkey", -MONKEY.w / 2, -MONKEY.h / 2, MONKEY.w, MONKEY.h, true);
      g.restore();
    }
  }

  private renderBananas() {
    const g = this.ctx;
    for (const b of this.bananas) {
      const t = (this.rt - b.born) * FPS;
      const s = b.boss ? 1.15 : 1;
      g.save();
      g.translate(b.x + BANANA.w / 2, b.y + BANANA.h / 2);
      g.rotate((t * -13 * Math.PI) / 180);
      g.scale(s, s);
      this.draw("banana", -BANANA.w / 2, -BANANA.h / 2, BANANA.w, BANANA.h, true);
      g.restore();
    }
  }

  private renderPickups() {
    const g = this.ctx;
    for (const k of this.pickups) {
      const age = this.rt - k.born;
      if (age > 5 && Math.floor(age * 10) % 2 === 0) continue;
      const bob = Math.sin(age * 6) * 6;
      g.fillStyle = "rgba(255,90,60,0.3)";
      g.beginPath();
      g.arc(k.x, k.y + bob, 46, 0, Math.PI * 2);
      g.fill();
      this.heart(k.x - 28, k.y - 24 + bob, 8, "#FF2B3C");
    }
  }

  /** Pikselowe serce 7×6 komórek. */
  private heart(x: number, y: number, cell: number, color: string, outline = true) {
    const g = this.ctx;
    const map = ["0110110", "1111111", "1111111", "0111110", "0011100", "0001000"];
    if (outline) {
      g.fillStyle = COLOR.outline;
      g.fillRect(x - cell * 0.5, y - cell * 0.5, cell * 8, cell * 7);
    }
    g.fillStyle = color;
    map.forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx++) if (row[rx] === "1") g.fillRect(x + rx * cell, y + ry * cell, cell, cell);
    });
    if (color !== "#3a1450") {
      g.fillStyle = "rgba(255,255,255,0.7)";
      g.fillRect(x + cell, y + cell, cell, cell);
    }
  }

  private renderProjectiles() {
    const g = this.ctx;
    for (const p of this.projectiles) {
      const wob = Math.sin((this.frame + p.id * 5) * 0.9) * (p.kind === "fireball" ? 4 : 2);
      if (p.onBeat || p.big) {
        g.globalCompositeOperation = "lighter";
        g.fillStyle = p.kind === "fireball" ? "rgba(255,120,0,0.35)" : "rgba(90,200,255,0.4)";
        g.beginPath();
        g.ellipse(p.x + p.w * 0.6, p.y + p.h / 2 + wob, p.w * 0.55, p.h * 0.7, 0, 0, Math.PI * 2);
        g.fill();
        g.globalCompositeOperation = "source-over";
      }
      g.globalAlpha = p.partner ? 0.85 : 1;
      this.draw(p.kind, p.x, p.y + wob, p.w, p.h, p.kind === "mic");
      g.globalAlpha = 1;
    }
  }

  private renderSonics() {
    const g = this.ctx;
    for (const s of this.sonics) {
      const k = ((this.rt - s.t) * FPS) / 7;
      const sc = 0.66 + 0.7 * k;
      const w = 740 * sc;
      const h = 356 * sc;
      g.globalAlpha = Math.max(0, 1 - k * k);
      g.globalCompositeOperation = "screen";
      this.draw("sonic", s.x - 40, s.y - h / 2, w, h);
      g.globalCompositeOperation = "source-over";
      g.globalAlpha = 1;
    }
  }

  private renderCharacters(bass: number, high: number) {
    const f = this.frame;
    const pos = this.partnerPos();
    const partnerJump = this.partnerJump(f);
    const p = this.player;
    // Partner rysowany pod graczem (dalszy plan).
    this.drawChar(this.partnerId, pos.x, partnerJump, {
      scale: pos.scale,
      lean: 0,
      squash: 0,
      alpha: 0.92,
      flash: 0,
      recoil: 0,
      isPlayer: false,
      bass,
      high,
    });
    if (p.dead && this.rt - p.deadAt > 0.3) return;
    const blink = p.invuln > 0 && Math.floor(this.rt * 16) % 2 === 0;
    const runBob = p.onGround && Math.abs(p.vx) > 10 ? Math.abs(Math.sin(p.runPhase)) * 12 : 0;
    const idle = p.onGround && Math.abs(p.vx) <= 10 ? this.beatPulse * 6 : 0;
    this.drawChar(this.charId, p.x, p.y + runBob, {
      scale: 1,
      lean: p.lean + (p.onGround ? Math.sin(p.runPhase) * (Math.abs(p.vx) > 10 ? 3 : 0) : -p.vy / 140),
      squash: p.squash - idle * 0.02 + (p.onGround ? 0 : -clamp(p.vy / 1400, -0.4, 0.6) * 0.35),
      alpha: blink ? 0.25 : 1,
      flash: p.flash > 0 ? 1 : 0,
      recoil: p.recoil,
      isPlayer: true,
      bass,
      high,
    });
    // Błysk wylotu.
    if (p.muzzle > 0) {
      const c = CHARS[this.charId];
      const g = this.ctx;
      g.globalCompositeOperation = "lighter";
      g.fillStyle = c.id === "dezzi" ? "rgba(255,170,40,0.9)" : "rgba(120,220,255,0.9)";
      g.beginPath();
      g.arc(p.x + c.w * c.muzzle + 10, GROUND_Y - c.h * 0.62 - p.y, 30 + Math.random() * 10, 0, Math.PI * 2);
      g.fill();
      g.globalCompositeOperation = "source-over";
    }
  }

  private drawChar(
    id: CharId,
    x: number,
    jumpY: number,
    o: { scale: number; lean: number; squash: number; alpha: number; flash: number; recoil: number; isPlayer: boolean; bass: number; high: number },
  ) {
    const g = this.ctx;
    const c = CHARS[id];
    const f = this.frame;
    const sup = this.isSuper;
    const w = c.w;
    const h = c.h;
    const footX = x + w / 2 - o.recoil * 10;
    const footY = GROUND_Y - jumpY;

    // Aura SUPER POWER pod Dezzim (cyan).
    if (id === "dezzi" && this.superT > 0.05) {
      const grd = g.createRadialGradient(footX, footY - h * 0.5, 10, footX, footY - h * 0.5, 190);
      grd.addColorStop(0, `rgba(77,232,255,${(0.16 + o.bass * 0.24) * this.superT})`);
      grd.addColorStop(1, "rgba(77,232,255,0)");
      g.globalCompositeOperation = "screen";
      g.fillStyle = grd;
      g.fillRect(footX - 200, footY - h * 0.5 - 200, 400, 400);
      g.globalCompositeOperation = "source-over";
    }
    // Cień na ziemi (maleje w skoku).
    const shadowK = clamp(1 - jumpY / 400, 0.3, 1);
    g.fillStyle = `rgba(0,0,0,${0.35 * shadowK})`;
    g.beginPath();
    g.ellipse(x + w / 2, GROUND_Y + 4, w * 0.55 * shadowK, 10, 0, 0, Math.PI * 2);
    g.fill();

    g.save();
    g.globalAlpha = o.alpha;
    g.translate(footX, footY);
    let lean = o.lean;
    if (id === "dezzi" && sup) lean += -15 * (jumpY / 285);
    g.rotate((lean * Math.PI) / 180);
    const sx = o.scale * (1 + o.squash * 0.12);
    const sy = o.scale * (1 - o.squash * 0.12);
    g.scale(sx, sy);
    // Współrzędne lokalne: (0,0) = środek stóp, sprite od (-w/2, -h).
    const left = -w / 2;
    const top = -h;

    this.draw(id, left, top, w, h, false, o.flash);
    // Rekwizyty Dezziego zależne od fazy utworu (kolejność jak w klipie).
    if (id === "dezzi") {
      if (sup) {
        const k = (f - SUPER_START) / 30;
        const drop = k < 1 ? easeOutCubic(k) : 1;
        const dy = -900 * (1 - drop);
        const rot = k < 1 ? -540 * (1 - drop) : Math.sin(f * 0.42) * 7 + o.high * 10;
        g.save();
        g.translate(left + GUITAR.dx + GUITAR.w / 2, top + GUITAR.dy + dy + GUITAR.h / 2);
        g.rotate((rot * Math.PI) / 180);
        g.globalCompositeOperation = "source-over";
        this.draw("guitar", -GUITAR.w / 2, -GUITAR.h / 2, GUITAR.w, GUITAR.h);
        g.restore();
      } else if (inRanges(BASS_RANGES, f)) {
        const rot = Math.sin(f * 0.34) * 3.5 + o.bass * 5;
        g.save();
        g.translate(left + BASS_GUITAR.dx + BASS_GUITAR.w / 2, top + BASS_GUITAR.dy + BASS_GUITAR.h / 2);
        g.rotate((rot * Math.PI) / 180);
        this.draw("bass", -BASS_GUITAR.w / 2, -BASS_GUITAR.h / 2, BASS_GUITAR.w, BASS_GUITAR.h, true);
        g.restore();
      } else if (inRanges(CHORUS_RANGES, f)) {
        const rot = Math.sin(f * 0.4) * 4 + o.high * 6;
        g.save();
        g.translate(left + GUITAR.dx + GUITAR.w / 2, top + GUITAR.chorusDy + GUITAR.h / 2);
        g.rotate((rot * Math.PI) / 180);
        g.globalAlpha = o.alpha * 0.92;
        this.draw("guitar", -GUITAR.w / 2, -GUITAR.h / 2, GUITAR.w, GUITAR.h);
        g.restore();
      }
    }
    // Papieros Dreada: tylko w intrze, gaśnie przed pierwszą zwrotką.
    if (id === "dread" && f < CIGARETTE_END) {
      const a = f < CIGARETTE_END - CIGARETTE_FADE ? 1 : (CIGARETTE_END - f) / CIGARETTE_FADE;
      g.save();
      g.globalAlpha = o.alpha * a;
      g.translate(left + CIGARETTE.dx, top + CIGARETTE.dy + Math.sin(f / 10 + 1.2) * 2);
      g.rotate((Math.sin(f / 10) * 7 * Math.PI) / 180);
      this.draw("cigarette", 0, 0, CIGARETTE.w * 1.6, CIGARETTE.h * 1.6);
      g.restore();
    }
    g.restore();

    // Etykieta nad głową.
    const labelY = footY - h * o.scale - 22;
    g.font = `18px ${FONT}`;
    g.textAlign = "center";
    g.textBaseline = "alphabetic";
    g.lineWidth = 6;
    g.strokeStyle = COLOR.outline;
    const label = o.isPlayer ? `P1 ${c.label}` : c.label;
    g.strokeText(label, x + w / 2, labelY);
    g.fillStyle = id === "dezzi" && sup ? "#FFFFFF" : c.color;
    g.fillText(label, x + w / 2, labelY);
    if (o.isPlayer) {
      // Strzałka nad graczem.
      const ay = labelY - 34 + Math.sin(this.rt * 6) * 4;
      g.fillStyle = COLOR.score;
      g.beginPath();
      g.moveTo(x + w / 2 - 12, ay);
      g.lineTo(x + w / 2 + 12, ay);
      g.lineTo(x + w / 2, ay + 14);
      g.fill();
    }
  }

  private renderExplosions() {
    const g = this.ctx;
    for (const e of this.explosions) {
      const age = Math.floor((this.rt - e.t) * FPS);
      if (age < 0 || age >= EXPLOSION.frames) continue;
      const sc = EXPLOSION_SCALE[age];
      const size = e.size * sc;
      g.save();
      g.globalAlpha = age >= 4 ? 0.6 : 1;
      g.translate(e.x, e.y);
      g.rotate((e.rot * Math.PI) / 180);
      // Kwadrat jak w klipie (explosion.png wciśnięty w 1:1).
      this.draw(age < 2 ? "explosionBurst" : "explosion", -size / 2, -size / 2, size, size);
      g.globalCompositeOperation = "lighter";
      g.globalAlpha *= 0.25;
      this.draw(age < 2 ? "explosionBurst" : "explosion", -size / 2, -size / 2, size, size);
      g.restore();
    }
  }

  private renderSuperFx(bass: number, high: number) {
    const g = this.ctx;
    const st = this.superT;
    if (st < 0.02) return;
    const f = this.frame;
    // Błyskawice: 7 pasów, zapalają się na 3 kl. w cyklu 26+i*5, tylko przy mocnej górze.
    if (high > 0.35 && this.boss.state !== "dead") {
      for (let i = 0; i < 7; i++) {
        const cyc = 26 + i * 5;
        if (Math.floor(f) % cyc >= 3) continue;
        const seed = Math.floor(f / 26) * 7 + i;
        const x = noise(seed * 3.3) * W;
        const w = 4 + noise(seed * 1.9) * 6;
        const hh = H * (0.45 + noise(seed * 7.1) * 0.4);
        const grd = g.createLinearGradient(0, 0, 0, hh);
        grd.addColorStop(0, "rgba(255,255,255,0.9)");
        grd.addColorStop(0.5, "rgba(77,232,255,0.6)");
        grd.addColorStop(1, "rgba(77,232,255,0)");
        g.fillStyle = grd;
        g.fillRect(x, 0, w, hh);
      }
    }
    // Neonowa ramka kabinetu.
    g.strokeStyle = `rgba(177,75,255,${(0.25 + bass * 0.4) * st})`;
    g.lineWidth = 14 + bass * 30;
    g.strokeRect(0, 0, W, H);

    // Rozbłysk startowy + napis SUPER POWER! (wjazd z lewej, miganie, wyjazd w prawo).
    const k = (this.rt - this.superStartT) * FPS;
    if (this.superStartT >= 0 && k < 96) {
      if (k < 19) {
        const a = k < 3 ? (k / 3) * 0.85 : 0.85 * (1 - (k - 3) / 16);
        g.fillStyle = `rgba(234,246,255,${Math.max(0, a)})`;
        g.fillRect(0, 0, W, H);
      }
      let x = W / 2;
      if (k < 14) x = -900 + (W / 2 + 900) * easeOutCubic(k / 14);
      else if (k > 78) x = W / 2 + ((k - 78) / 18) * (W + 900);
      const blink = k > 30 && Math.floor(k / 4) % 2 === 1 ? 0.35 : 1;
      this.bigText("SUPER POWER!", x, 300, 76, "#FFFFFF", blink, ["#B14BFF", "#4DE8FF"]);
    }
  }

  private bigText(text: string, x: number, y: number, size: number, color: string, alpha = 1, shadows: [string, string] = ["#B14BFF", "#FF5A3C"]) {
    const g = this.ctx;
    g.save();
    g.globalAlpha = alpha;
    g.font = `${size}px ${FONT}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    const d = Math.max(4, size / 10);
    g.fillStyle = shadows[0];
    g.fillText(text, x + d, y + d);
    g.fillStyle = shadows[1];
    g.fillText(text, x - d / 2, y - d / 2);
    g.lineWidth = Math.max(4, size / 12);
    g.strokeStyle = COLOR.dark;
    g.strokeText(text, x, y);
    g.fillStyle = color;
    g.fillText(text, x, y);
    g.restore();
  }

  private renderPopups() {
    const g = this.ctx;
    for (const p of this.popups) {
      const age = this.rt - p.t;
      const k = age / p.life;
      const pop = age < 0.13 ? 0.4 + (age / 0.13) * 0.75 : 1.15 - Math.min(0.2, (age - 0.13) * 2);
      g.save();
      g.globalAlpha = k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1;
      g.translate(p.x, p.y - age * 126);
      g.scale(pop, pop);
      g.font = `${p.size}px ${FONT}`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.lineWidth = 6;
      g.strokeStyle = COLOR.dark;
      g.fillStyle = "#FF5A3C";
      g.fillText(p.text, p.size * 0.15, p.size * 0.15);
      g.strokeText(p.text, 0, 0);
      g.fillStyle = p.color;
      g.fillText(p.text, 0, 0);
      g.restore();
    }
  }

  private hudText(text: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = "left", shadow: string = COLOR.scoreShadow) {
    const g = this.ctx;
    g.font = `${size}px ${FONT}`;
    g.textAlign = align;
    g.textBaseline = "top";
    const d = Math.max(2, Math.round(size / 10));
    // Ciemny obrys: HUD czytelny na jasnym zachodzie słońca i pod CRT.
    g.lineWidth = Math.max(4, size / 4);
    g.lineJoin = "round";
    g.strokeStyle = COLOR.outline;
    g.strokeText(text, x, y);
    g.fillStyle = shadow;
    g.fillText(text, x + d, y + d);
    g.fillStyle = color;
    g.fillText(text, x, y);
  }

  private renderHud(bass: number, high: number) {
    const g = this.ctx;
    const sup = this.isSuper;
    const p = this.player;
    // SCORE
    this.hudText(`SCORE: ${String(this.score).padStart(6, "0")}`, 56, 46, 38, sup ? COLOR.neon : COLOR.score, "left", sup ? "#2a0050" : COLOR.scoreShadow);
    if (sup && Math.floor(this.rt * 3) % 2 === 0) this.hudText("x2 SUPER POWER", 58, 96, 16, "#FFFFFF", "left", COLOR.neon);
    // HI
    this.hudText(`HI ${String(Math.max(this.best, this.score)).padStart(6, "0")}`, W - 56, 46, 22, "#FFFFFF", "right", COLOR.outline);

    // HP: 5 serc
    this.hudText("HP", 56, 128, 18, "#FFFFFF", "left", COLOR.outline);
    for (let i = 0; i < PLAYER_MAX_HP; i++) {
      const on = i < p.hp;
      const pulse = on && p.hp === 1 && Math.floor(this.rt * 6) % 2 === 0;
      this.heart(110 + i * 50, 124, 5, on ? (pulse ? "#FFFFFF" : "#FF2B3C") : "#3a1450");
    }

    // Mierniki BAS / MID / HI (10 klocków), żywy wizualizer utworu.
    const meters: Array<[string, number, string]> = [
      ["BAS", bass, COLOR.bass],
      ["MID", this.band("mid"), COLOR.mid],
      ["HI", high, COLOR.high],
    ];
    meters.forEach(([label, v, color], i) => {
      const y = 172 + i * 22;
      this.hudText(label, 56, y, 12, "#FFFFFF", "left", COLOR.outline);
      const lit = Math.round(v * 10);
      for (let b = 0; b < 10; b++) {
        g.fillStyle = b < lit ? color : "rgba(255,255,255,0.12)";
        g.fillRect(110 + b * 16, y, 12, 12);
      }
    });

    // Combo licznik
    if (this.combo >= 2 && this.rt - this.comboT < 1.6) {
      this.hudText(`COMBO ${this.combo}`, 56, 248, 18, COLOR.score, "left", "#FF5A3C");
    }

    // Pasek rytmu: nadchodzące beaty suną do środka; strzał w środku = RYTM! (x2 obrażeń).
    const cx = W / 2;
    const y = H - 54;
    g.fillStyle = "rgba(11,0,22,0.55)";
    g.fillRect(cx - 260, y - 14, 520, 28);
    const beats = this.assets.song.beats;
    const f = this.frame;
    for (let i = lowerBound(beats, f - 10); i < beats.length && beats[i] < f + 40; i++) {
      const d = beats[i] - f;
      const xx = cx + d * 6.2;
      const xl = cx - d * 6.2;
      g.fillStyle = Math.abs(d) <= 3 ? COLOR.score : "rgba(255,255,255,0.65)";
      g.fillRect(xx - 3, y - 10, 6, 20);
      g.fillRect(xl - 3, y - 10, 6, 20);
    }
    g.fillStyle = `rgba(255,225,74,${0.5 + this.beatPulse * 0.5})`;
    g.fillRect(cx - 10 - this.beatPulse * 6, y - 14 - this.beatPulse * 4, 20 + this.beatPulse * 12, 28 + this.beatPulse * 8);

    // Pasek bossa: 45 segmentów, zjeżdża z góry przy wejściu.
    const b = this.boss;
    if (b.state !== "off" && !(b.state === "dead" && this.rt - b.deadT > 0.8)) {
      const enterK = b.state === "enter" ? clamp(((this.rt - b.enterT) * FPS) / 20, 0, 1) : 1;
      const bx = W - 56 - 900;
      const by = 150 - 160 * (1 - enterK) + 24;
      const hp = b.state === "dead" ? 0 : b.hp / BOSS_MAX_HP;
      const ph2 = b.phase === 2;
      const color = ph2 ? COLOR.hpFury : hp < 0.6 ? COLOR.hpLow : COLOR.hpFull;
      const blink = ph2 && Math.floor(this.frame / 3) % 2 === 1 ? 0.55 : 1;
      this.hudText("BOSS HP", bx, by - 30, 18, "#FFFFFF", "left", COLOR.outline);
      this.hudText(ph2 ? "FURY!!" : "SPACE BABOON", bx + 900, by - 30, 18, ph2 ? COLOR.hpFury : COLOR.hpFull, "right", COLOR.outline);
      g.fillStyle = COLOR.outline;
      g.fillRect(bx - 4, by - 4, 908, 36);
      g.fillStyle = "#FFFFFF";
      g.fillRect(bx - 2, by - 2, 904, 2);
      const lit = Math.ceil(hp * 45);
      g.globalAlpha = blink;
      for (let i = 0; i < 45; i++) {
        g.fillStyle = i < lit ? color : "rgba(255,255,255,0.08)";
        g.fillRect(bx + i * 20, by, 17, 28);
      }
      g.globalAlpha = 1;
    }
  }

  private renderTitle(bass: number) {
    const g = this.ctx;
    const f = this.frame;
    const a = f < 16 ? f / 16 : f > 206 ? Math.max(0, 1 - (f - 206) / 34) : 1;
    if (a <= 0) return;
    g.save();
    g.globalAlpha = a;
    const grd = g.createRadialGradient(W / 2, H * 0.42, 50, W / 2, H * 0.42, W * 0.6);
    grd.addColorStop(0, "rgba(8,0,24,0.72)");
    grd.addColorStop(0.55, "rgba(8,0,24,0.38)");
    grd.addColorStop(1, "rgba(8,0,24,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, W, H);
    g.save();
    g.translate(W / 2, 232);
    g.scale(1 + bass * 0.07, 1 + bass * 0.07);
    g.font = `44px ${FONT}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "#4DE8FF";
    g.fillText("Pale Dread X Dezzi", 0, 0);
    g.restore();
    g.save();
    g.translate(W / 2, 352);
    const s = 1 + bass * 0.045;
    g.scale(s, s);
    this.bigText("DO TRUMNY", 0, 0, 96, "#FFFFFF");
    this.bigText("GWÓŹDŹ", 0, 124, 96, "#FFFFFF");
    g.restore();
    g.font = `20px ${FONT}`;
    g.textAlign = "center";
    g.fillStyle = Math.floor(this.rt * 2) % 2 ? "#FFE14A" : "#FFFFFF";
    g.fillText("ZESTRZEL MAŁPY · UNIKAJ BANANÓW · STRZELAJ W RYTM", W / 2, 640);
    g.restore();
  }
}
