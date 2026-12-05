/**
 * Optymalizacja assetów pod WWW.
 *
 * Czyta WYŁĄCZNIE z katalogu nadrzędnego (assets/, extracted-data/, reference/,
 * „do uwzględnienia grafiki/”) i zapisuje lekkie kopie do public/assets/.
 * Oryginały nie są ruszane.
 *
 * Wymaga: sharp (devDependency) + ffmpeg w PATH.
 * Uruchomienie: npm run assets
 */
import sharp from "sharp";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync, statSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const SRC = resolve(here, "../..");
const OUT = resolve(here, "../public/assets");

const src = (p) => join(SRC, p);
const out = (p) => {
  const full = join(OUT, p);
  mkdirSync(dirname(full), { recursive: true });
  return full;
};

const report = [];
const log = (from, to) => {
  const a = statSync(src(from)).size;
  const b = statSync(join(OUT, to)).size;
  report.push([from, to, a, b]);
};

/** Sprite z przezroczystością → WebP (alfa zachowana). */
const sprite = async (from, to, resize, q = 82) => {
  await sharp(src(from))
    .resize({ ...resize, kernel: "lanczos3" })
    .webp({ quality: q, alphaQuality: 90, effort: 6 })
    .toFile(out(to));
  log(from, to);
};

/* ── Postacie (≈1,2× rozmiaru w kadrze 1920×1080) ─────────────────────── */
await sprite("assets/characters/dezzi.png", "sprites/dezzi.webp", { height: 410 });
await sprite("assets/characters/dread.png", "sprites/dread.webp", { height: 374 });
await sprite("assets/characters/space-monkey.png", "sprites/space-monkey.webp", { width: 246 });
await sprite("assets/characters/boss-phase1-space-baboon.png", "sprites/boss-baboon.webp", { height: 720 });
await sprite("assets/characters/boss-phase2-fury.png", "sprites/boss-fury.webp", { height: 780 });

/* ── Rekwizyty ─────────────────────────────────────────────────────────── */
await sprite("assets/props/banana.png", "sprites/banana.webp", { width: 160 });
await sprite("assets/props/fireball.png", "sprites/fireball.webp", { width: 340 });
await sprite("assets/props/mic.png", "sprites/mic.webp", { width: 180 });
await sprite("assets/props/guitar-electric.png", "sprites/guitar.webp", { height: 240 });
await sprite("assets/props/bass-guitar.png", "sprites/bass.webp", { height: 240 });
await sprite("assets/props/cigarette.png", "sprites/cigarette.webp", { width: 72 });

/* ── Tła ───────────────────────────────────────────────────────────────── */
await sprite("assets/backgrounds/palm.png", "sprites/palm.webp", { height: 400 });
await sprite("assets/backgrounds/palm-burning.png", "sprites/palm-burning.webp", { height: 400 });

/*
 * Wybuchy: w CrankFunkAtariRunner oba sprite'y są wciskane w KWADRAT
 * (explosion.png ma ~2,2:1, w klipie wychodzi spłaszczony i wyciągnięty
 * w pionie). Zachowujemy dokładnie ten wygląd: fit "fill" do 360×360.
 */
await sprite("assets/vfx-ui/explosion-burst.png", "sprites/explosion-burst.webp", { width: 360, height: 360, fit: "fill" });
await sprite("assets/vfx-ui/explosion.png", "sprites/explosion.webp", { width: 360, height: 360, fit: "fill" });
await sprite("assets/vfx-ui/sonic-combo.png", "sprites/sonic-combo.webp", { width: 760 });

/* ── Zdjęcia i okładki (bez alfy) ──────────────────────────────────────── */
const photo = async (from, to, width, q = 74) => {
  await sharp(src(from)).rotate().resize({ width }).webp({ quality: q, effort: 6 }).toFile(out(to));
  log(from, to);
};
await photo("assets/backgrounds/lake_sunset_poster.jpg", "bg/lake-poster.webp", 960, 70);
await photo("do uwzględnienia grafiki/GlOW.JPG", "photo/duo-1200.webp", 1200, 76);
await photo("do uwzględnienia grafiki/GlOW.JPG", "photo/duo-640.webp", 640, 74);
await photo("assets/vfx-ui/youtube-cover-do-trumny-gwozdz.png", "covers/do-trumny-gwozdz.webp", 640, 76);
await photo("reference/od-dvpy-strony-kadry/135.14s_roz-duet-kwiaty.jpg", "covers/od-dvpy-strony.webp", 640, 76);
await sprite("assets/vfx-ui/filter-logo/Filter White.png", "logos/filter-white.webp", { width: 180 });

/* Obrazek do udostępnień (og:image): JPG, bo nie każdy crawler czyta WebP. */
await sharp(src("assets/vfx-ui/youtube-cover-do-trumny-gwozdz.png"))
  .resize({ width: 1200, height: 630, fit: "cover" })
  .jpeg({ quality: 80, mozjpeg: true })
  .toFile(out("og-image.jpg"));
log("assets/vfx-ui/youtube-cover-do-trumny-gwozdz.png", "og-image.jpg");

/* Favicon: głowa Dezziego (górny kwadrat sprite'a). */
await sharp(src("assets/characters/dezzi.png"))
  .extract({ left: 0, top: 0, width: 318, height: 318 })
  .resize(64, 64, { kernel: "nearest" })
  .png({ compressionLevel: 9 })
  .toFile(out("favicon.png"));

/* ── Wideo: lekka pętla tła ────────────────────────────────────────────── */
/*
 * Z 720p (52 MB, 160 s) wycinamy 7 s od 0:20, skalujemy do 640×360
 * (i tak leży pod CRT i grą) i sklejamy przód + wstecz („ping-pong”),
 * dzięki czemu pętla nie ma szwu. Bez dźwięku, faststart dla mobile.
 */
const ff = (args) => execFileSync("ffmpeg", ["-loglevel", "error", "-y", ...args], { stdio: "inherit" });
ff([
  "-ss", "20", "-t", "7", "-i", src("assets/backgrounds/lake_sunset_web_720p.mp4"),
  "-filter_complex",
  "[0:v]scale=640:360:flags=lanczos,fps=24,format=yuv420p,split[a][b];[b]reverse[r];[a][r]concat=n=2:v=1:a=0[v]",
  "-map", "[v]", "-an",
  "-c:v", "libx264", "-profile:v", "main", "-preset", "slow", "-crf", "31",
  "-movflags", "+faststart",
  out("bg/lake-loop.mp4"),
]);
log("assets/backgrounds/lake_sunset_web_720p.mp4", "bg/lake-loop.mp4");

/* ── Audio: 320 kbps → 128 kbps (159 s) ───────────────────────────────── */
ff([
  "-i", src("assets/audio/do-trumny-gwozdz-track.mp3"),
  "-map_metadata", "-1", "-c:a", "libmp3lame", "-b:a", "128k", "-ar", "44100",
  out("audio/do-trumny-gwozdz.mp3"),
]);
log("assets/audio/do-trumny-gwozdz-track.mp3", "audio/do-trumny-gwozdz.mp3");

/* ── Dane utworu dla gry ───────────────────────────────────────────────── */
/*
 * Z audio-analysis.json (138 kB) i world-timeline.json (150 kB) zostawiamy
 * tylko to, czego gra używa na żywo: beaty basu, obwiednie pasm (0..99)
 * i klatki strzałów z klipu (dla partnera sterowanego przez CPU).
 */
const analysis = JSON.parse(readFileSync(src("extracted-data/audio-analysis.json"), "utf8"));
const world = JSON.parse(readFileSync(src("extracted-data/world-timeline.json"), "utf8"));
const q = (arr) => arr.map((v) => Math.max(0, Math.min(99, Math.round(v * 99))));
const song = {
  fps: 30,
  frames: analysis.durationInFrames ?? world.frames,
  beats: world.beats,
  bass: q(analysis.bass),
  mid: q(analysis.mid),
  high: q(analysis.high),
  shots: {
    fireball: world.projectiles.filter((p) => p.kind === "fireball").map((p) => p.spawnFrame),
    mic: world.projectiles.filter((p) => p.kind === "mic").map((p) => p.spawnFrame),
  },
};
writeFileSync(out("data/song.json"), JSON.stringify(song));
report.push(["extracted-data/audio-analysis.json + world-timeline.json", "data/song.json",
  statSync(src("extracted-data/audio-analysis.json")).size + statSync(src("extracted-data/world-timeline.json")).size,
  statSync(join(OUT, "data/song.json")).size]);

/* ── Raport ────────────────────────────────────────────────────────────── */
const kb = (n) => `${(n / 1024).toFixed(0)} kB`.padStart(9);
let before = 0;
let after = 0;
for (const [from, to, a, b] of report) {
  before += a;
  after += b;
  console.log(`${kb(a)} → ${kb(b)}  ${to}  (z ${from})`);
}
console.log(`\nRazem: ${kb(before)} → ${kb(after)}`);

const total = (dir) =>
  readdirSync(dir, { withFileTypes: true }).reduce(
    (s, e) => s + (e.isDirectory() ? total(join(dir, e.name)) : statSync(join(dir, e.name)).size),
    0,
  );
console.log(`public/assets łącznie: ${kb(total(OUT))}`);
