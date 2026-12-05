/**
 * Stałe świata gry. Liczby w pikselach kadru 1920×1080 i klatkach @30 fps,
 * przeniesione 1:1 z CrankFunkAtariRunner (extracted-data/source-code/CrankFunkAtari/config.ts).
 * Prędkości „px/kl.” z klipu mnożymy ×30, żeby dostać px/s.
 */

export const W = 1920;
export const H = 1080;
export const GROUND_Y = 900;
export const FPS = 30;

export type Range = readonly [number, number];

export const TITLE_END = 240;
export const BASS_RANGES: readonly Range[] = [[0, 293], [1600, 1732]];
export const VOCAL_RANGES: readonly Range[] = [[293, 1595], [1735, 2315], [3605, 4470]];
export const CHORUS_RANGES: readonly Range[] = [[293, 590], [880, 1440], [1800, 2315], [3605, 4470]];
export const SUPER_START = 2400;
export const BOSS_PHASE2_FRAME = 4301;
/** Klatka, od której muzyka wraca do początku solówki, jeśli boss jeszcze żyje. */
export const LOOP_AT_SEC = 157.6;
export const LOOP_TO_SEC = SUPER_START / FPS + 0.5;

export const CIGARETTE_END = 293;
export const CIGARETTE_FADE = 26;

export type CharId = "dezzi" | "dread";

export const CHARS = {
  dezzi: {
    id: "dezzi" as const,
    name: "DEZZI",
    label: "DEZZI",
    color: "#4DE8FF",
    w: 106,
    h: 342,
    proj: "fireball" as const,
    muzzle: 0.75,
    cooldown: 0.24,
    role: "GITARA / BAS",
    weapon: "FIREBALL: szybki, w SUPER POWER ×2",
  },
  dread: {
    id: "dread" as const,
    name: "PALE DREAD",
    label: "DREAD",
    color: "#FF5A3C",
    w: 94,
    h: 312,
    proj: "mic" as const,
    muzzle: 0.8,
    cooldown: 0.3,
    role: "WOKAL",
    weapon: "MIKROFON: przebija małpę, w SUPER POWER fala dźwięku",
  },
};

export const PROJ = {
  fireball: { w: 152, h: 76, speed: 27 * FPS, dmg: 2 },
  mic: { w: 134, h: 60, speed: 23 * FPS, dmg: 3 },
};

export const MONKEY = { w: 205, h: 164, speed: 14 * FPS, spawnEvery: 90, firstSpawn: 180, fightEvery: 150, x0: 2070 };
export const MONKEY_LANES = [560, 448, 656];
export const MONKEY_SAFE_X = 1700;
export const BANANA = { w: 112, h: 82 };

export const BOSS = { x: 1236, w: 566, h: 634, phase2Scale: 1.1, enterFrames: 46, morphFrames: 26 };
export const BOSS_HIT_X = BOSS.x + BOSS.w * 0.2;
export const BOSS_MAX_HP = 640;
export const BOSS_PHASE2_HP = 0.34;

export const EXPLOSION = { frames: 5, size: 280, superSize: 620 };
export const EXPLOSION_SCALE = [0.55, 0.92, 1.08, 1.16, 1.2];

export const PALMS_FRONT = { count: 4, gap: 700, speed: 5.2, h: 336, y: GROUND_Y + 14 };
export const PALMS_BACK = { count: 4, gap: 610, speed: 2.4, h: 172, y: 862 };

export const GUITAR = { w: 146, h: 190, dx: 0, dy: 68, chorusDy: 100 };
export const BASS_GUITAR = { w: 142, h: 200, dx: 3, dy: 49 };
export const CIGARETTE = { w: 30, h: 27, dx: 78, dy: 44 };

export const POINTS = { monkey: 150, superMonkey: 300, bossHit: 20, bossKill: 5000, banana: 10, heart: 100, hpBonus: 1000, onBeat: 25 };
export const PLAYER_MAX_HP = 5;

export const COLOR = {
  score: "#FFE14A",
  scoreShadow: "#7A00C2",
  neon: "#B14BFF",
  ground: "#1B0A2E",
  groundBottom: "#08000F",
  groundStripe: "#5B1F8F",
  hpFull: "#37F06A",
  hpLow: "#FFB03A",
  hpFury: "#FF2B3C",
  outline: "#150029",
  dark: "#12002B",
  bass: "#FF4D6D",
  mid: "#FFE14A",
  high: "#4DE8FF",
};

export const FONT = '"Press Start 2P", "Courier New", monospace';

const smoothstep = (t: number) => t * t * (3 - 2 * t);

export const inRanges = (ranges: readonly Range[], f: number) => ranges.some(([a, b]) => f >= a && f < b);

/** Obwiednia 0..1 z rampą na wejściu/wyjściu zakresu (rangeEnvelope z klipu). */
export const rangeEnvelope = (ranges: readonly Range[], f: number, ramp = 18) => {
  let best = 0;
  for (const [a, b] of ranges) {
    const v = Math.min((f - a) / ramp, (b - f) / ramp);
    if (v > 0) best = Math.max(best, smoothstep(Math.min(1, v)));
  }
  return best;
};

/** Deterministyczny szum 0..1 z klipu. */
export const noise = (seed: number) => {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

export const easeOutCubic = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
