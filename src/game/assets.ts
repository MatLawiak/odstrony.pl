/**
 * Ładowanie sprite'ów i danych utworu.
 *
 * Kontur pixel-art z klipu (4× drop-shadow #150029) jest w canvasie za wolny,
 * więc wypalamy go raz przy ładowaniu: sylwetka sprite'a w kolorze konturu
 * rysowana z przesunięciem w 8 kierunkach, na to oryginał. Tak samo powstaje
 * biała sylwetka do błysku trafienia.
 */

const BASE = "./assets/sprites/";

export const SPRITE_FILES = {
  dezzi: "dezzi.webp",
  dread: "dread.webp",
  monkey: "space-monkey.webp",
  bossBaboon: "boss-baboon.webp",
  bossFury: "boss-fury.webp",
  banana: "banana.webp",
  fireball: "fireball.webp",
  mic: "mic.webp",
  guitar: "guitar.webp",
  bass: "bass.webp",
  cigarette: "cigarette.webp",
  palm: "palm.webp",
  palmBurning: "palm-burning.webp",
  explosionBurst: "explosion-burst.webp",
  explosion: "explosion.webp",
  sonic: "sonic-combo.webp",
} as const;

export type SpriteName = keyof typeof SPRITE_FILES;

export type Sprite = {
  /** Obraz z konturem (lub sam obraz, gdy pad = 0). */
  img: CanvasImageSource;
  /** Biała sylwetka (błysk trafienia); tylko dla postaci i wrogów. */
  flash?: CanvasImageSource;
  /** Wymiary samego sprite'a bez marginesu konturu. */
  w: number;
  h: number;
  pad: number;
};

/** Kontur w pikselach źródła: postacie grubiej, efekty bez konturu. */
const OUTLINE: Partial<Record<SpriteName, number>> = {
  dezzi: 4,
  dread: 4,
  monkey: 3,
  bossBaboon: 4,
  bossFury: 4,
  banana: 3,
  fireball: 2,
  mic: 2,
  guitar: 3,
  bass: 3,
  palm: 3,
  palmBurning: 3,
};
const WITH_FLASH: SpriteName[] = ["dezzi", "dread", "monkey", "bossBaboon", "bossFury"];

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Nie wczytano ${src}`));
    img.src = src;
  });

const silhouette = (img: HTMLImageElement, color: string) => {
  const c = document.createElement("canvas");
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const g = c.getContext("2d")!;
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = "source-in";
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  return c;
};

const bake = (img: HTMLImageElement, pad: number, withFlash: boolean): Sprite => {
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  if (!pad) return { img, w, h, pad: 0 };
  const c = document.createElement("canvas");
  c.width = w + pad * 2;
  c.height = h + pad * 2;
  const g = c.getContext("2d")!;
  const sil = silhouette(img, "#150029");
  for (let dx = -1; dx <= 1; dx++)
    for (let dy = -1; dy <= 1; dy++) if (dx || dy) g.drawImage(sil, pad + dx * pad, pad + dy * pad);
  g.drawImage(img, pad, pad);
  let flash: HTMLCanvasElement | undefined;
  if (withFlash) {
    flash = document.createElement("canvas");
    flash.width = c.width;
    flash.height = c.height;
    const f = flash.getContext("2d")!;
    f.drawImage(c, 0, 0);
    f.globalCompositeOperation = "source-in";
    f.fillStyle = "#ffffff";
    f.fillRect(0, 0, c.width, c.height);
  }
  return { img: c, flash, w, h, pad };
};

export type SongData = {
  fps: number;
  frames: number;
  beats: number[];
  bass: number[];
  mid: number[];
  high: number[];
  shots: { fireball: number[]; mic: number[] };
};

export type GameAssets = {
  sprites: Record<SpriteName, Sprite>;
  song: SongData;
  video: HTMLVideoElement;
  poster: HTMLImageElement;
};

let cache: Promise<GameAssets> | null = null;

export const loadGameAssets = (onProgress?: (p: number) => void) => {
  if (cache) return cache;
  cache = (async () => {
    const names = Object.keys(SPRITE_FILES) as SpriteName[];
    let done = 0;
    const total = names.length + 3;
    const tick = () => onProgress?.(++done / total);

    const imgs = await Promise.all(
      names.map((n) => loadImage(BASE + SPRITE_FILES[n]).then((i) => (tick(), i))),
    );
    const sprites = {} as Record<SpriteName, Sprite>;
    names.forEach((n, i) => {
      sprites[n] = bake(imgs[i], OUTLINE[n] ?? 0, WITH_FLASH.includes(n));
    });

    const song = (await fetch("./assets/data/song.json").then((r) => r.json())) as SongData;
    tick();
    const poster = await loadImage("./assets/bg/lake-poster.webp");
    tick();

    const video = document.createElement("video");
    video.src = "./assets/bg/lake-loop.mp4";
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.setAttribute("playsinline", "");
    video.preload = "auto";
    void video.play().catch(() => undefined);
    tick();

    // Czcionka canvasu musi być gotowa przed pierwszą klatką HUD-u.
    try {
      await document.fonts.load('20px "Press Start 2P"', "SCORE ŹĆŻ");
    } catch {
      /* fallback: monospace */
    }
    return { sprites, song, video, poster };
  })();
  cache.catch(() => {
    cache = null;
  });
  return cache;
};
