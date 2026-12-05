import { useCallback, useEffect, useRef, useState } from "react";
import { audio } from "./audio";
import { loadGameAssets, type GameAssets } from "./assets";
import { CHARS, type CharId } from "./constants";
import { Game, type GameResult, type Input } from "./engine";

type Phase = "loading" | "select" | "playing" | "paused" | "over";

const BEST_KEY = "pdxd:best";
const readBest = () => Number(localStorage.getItem(BEST_KEY) || 0) || 0;

type Props = {
  onExit: () => void;
  audioOn: boolean;
};

/** Czekamy na muzykę max kilka sekund, żeby zegar gry od razu szedł z utworem. */
const waitForMusic = (ms: number) =>
  new Promise<void>((resolve) => {
    const m = audio.getMusic();
    if (m.readyState >= 3) return resolve();
    const done = () => {
      m.removeEventListener("canplaythrough", done);
      resolve();
    };
    m.addEventListener("canplaythrough", done);
    m.load();
    window.setTimeout(done, ms);
  });

export function GameScreen({ onExit, audioOn }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game | null>(null);
  const input = useRef<Input>({ left: false, right: false, up: false, down: false, fire: false });
  const [assets, setAssets] = useState<GameAssets | null>(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [phase, setPhase] = useState<Phase>("loading");
  const [charIdx, setCharIdx] = useState(0);
  const [result, setResult] = useState<GameResult | null>(null);
  const [best, setBest] = useState(readBest);
  const [overIdx, setOverIdx] = useState(0);
  const [pauseIdx, setPauseIdx] = useState(0);
  const chars: CharId[] = ["dezzi", "dread"];

  useEffect(() => {
    let alive = true;
    loadGameAssets((p) => alive && setProgress(p))
      .then((a) => {
        if (!alive) return;
        setAssets(a);
        setPhase("select");
      })
      .catch((e: Error) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, []);

  const startGame = useCallback(
    async (id: CharId) => {
      if (!assets || !canvasRef.current) return;
      audio.unlock();
      audio.play("menuSelect");
      gameRef.current?.stop();
      setResult(null);
      setPhase("playing");
      if (audio.enabled) await waitForMusic(3500);
      const g = new Game(
        canvasRef.current,
        assets,
        id,
        input.current,
        (r) => {
          setResult(r);
          setOverIdx(0);
          setPhase("over");
          if (r.score > readBest()) {
            localStorage.setItem(BEST_KEY, String(r.score));
            setBest(r.score);
          }
        },
        readBest(),
      );
      gameRef.current = g;
      // Tylko w trybie dev: ?t=80 startuje od podanej sekundy utworu (test bossa).
      const devAt = import.meta.env.DEV ? Number(new URLSearchParams(location.search).get("t")) || 0 : 0;
      g.start(devAt);
    },
    [assets],
  );

  useEffect(() => () => gameRef.current?.stop(), []);

  // Przełącznik AUDIO w trakcie gry.
  useEffect(() => {
    gameRef.current?.syncAudio();
  }, [audioOn]);

  const togglePause = useCallback(() => {
    const g = gameRef.current;
    if (!g) return;
    setPhase((ph) => {
      if (ph === "playing") {
        g.setPaused(true);
        setPauseIdx(0);
        return "paused";
      }
      if (ph === "paused") {
        g.setPaused(false);
        return "playing";
      }
      return ph;
    });
  }, []);

  const exit = useCallback(() => {
    gameRef.current?.stop();
    gameRef.current = null;
    audio.play("menuSelect");
    onExit();
  }, [onExit]);

  // Pauza po zminimalizowaniu karty.
  useEffect(() => {
    const onVis = () => {
      if (document.hidden && phase === "playing") togglePause();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [phase, togglePause]);

  // Klawiatura: strzałki / WASD / spacja + nawigacja po ekranach gry.
  useEffect(() => {
    const map: Record<string, keyof Input> = {
      ArrowLeft: "left",
      KeyA: "left",
      ArrowRight: "right",
      KeyD: "right",
      ArrowUp: "up",
      KeyW: "up",
      ArrowDown: "down",
      KeyS: "down",
      Space: "fire",
      KeyJ: "fire",
      KeyK: "up",
    };
    const down = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest?.("input,textarea,[role=dialog]")) return;
      audio.unlock();
      const k = map[e.code];
      if (phase === "playing") {
        if (k) {
          input.current[k] = true;
          e.preventDefault();
        }
        if (e.code === "Escape" || e.code === "KeyP") {
          e.preventDefault();
          togglePause();
        }
        return;
      }
      const isEnter = e.code === "Enter" || e.code === "Space" || e.code === "NumpadEnter";
      if (phase === "select") {
        if (k === "left" || k === "up" || k === "right" || k === "down") {
          e.preventDefault();
          setCharIdx((i) => (i + 1) % 2);
          audio.play("menuMove");
        } else if (isEnter) {
          e.preventDefault();
          void startGame(chars[charIdx]);
        } else if (e.code === "Escape") {
          e.preventDefault();
          exit();
        }
      } else if (phase === "paused") {
        if (k === "up" || k === "down") {
          e.preventDefault();
          setPauseIdx((i) => (i + 1) % 2);
          audio.play("menuMove");
        } else if (isEnter) {
          e.preventDefault();
          if (pauseIdx === 0) togglePause();
          else exit();
        } else if (e.code === "Escape" || e.code === "KeyP") {
          e.preventDefault();
          togglePause();
        }
      } else if (phase === "over") {
        if (k === "up" || k === "down" || k === "left" || k === "right") {
          e.preventDefault();
          setOverIdx((i) => (i + 1) % 2);
          audio.play("menuMove");
        } else if (isEnter) {
          e.preventDefault();
          if (overIdx === 0 && gameRef.current) void startGame(gameRef.current.charId);
          else exit();
        }
      }
    };
    const up = (e: KeyboardEvent) => {
      const k = map[e.code];
      if (k) input.current[k] = false;
    };
    const blur = () => {
      Object.keys(input.current).forEach((k) => (input.current[k as keyof Input] = false));
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, [phase, charIdx, pauseIdx, overIdx, startGame, togglePause, exit]);

  /** Przycisk dotykowy: wciśnięcie/puszczenie, także gdy palec zjedzie z przycisku. */
  const pad = (key: keyof Input, label: string, cls: string, aria: string) => (
    <button
      type="button"
      className={`pad ${cls}`}
      aria-label={aria}
      onPointerDown={(e) => {
        e.preventDefault();
        audio.unlock();
        (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
        input.current[key] = true;
      }}
      onPointerUp={() => (input.current[key] = false)}
      onPointerCancel={() => (input.current[key] = false)}
      onLostPointerCapture={() => (input.current[key] = false)}
      onContextMenu={(e) => e.preventDefault()}
    >
      {label}
    </button>
  );

  const won = result?.type === "victory";

  return (
    <div className={`game ${phase === "playing" || phase === "paused" ? "is-live" : ""}`}>
      <div className="game-stage">
        <canvas ref={canvasRef} className="game-canvas" width={960} height={540} aria-label="Gra Do trumny gwóźdź" />
        <div className="crt-overlay" aria-hidden />

        {phase === "loading" && (
          <div className="overlay">
            <p className="blink">ŁADOWANIE…</p>
            <div className="loadbar" aria-hidden>
              <span style={{ width: `${Math.round(progress * 100)}%` }} />
            </div>
            {error && (
              <p className="err">
                Błąd: {error}
                <br />
                <button className="btn-retro" onClick={onExit}>
                  WRÓĆ
                </button>
              </p>
            )}
          </div>
        )}

        {phase === "select" && (
          <div className="overlay select">
            <h2 className="ov-title">WYBIERZ POSTAĆ</h2>
            <div className="char-cards">
              {chars.map((id, i) => {
                const c = CHARS[id];
                return (
                  <button
                    key={id}
                    type="button"
                    className={`char-card ${i === charIdx ? "on" : ""}`}
                    style={{ ["--c" as string]: c.color }}
                    onMouseEnter={() => setCharIdx(i)}
                    onClick={() => void startGame(id)}
                  >
                    <span className="cursor">{i === charIdx ? "►" : " "}</span>
                    <img src={`./assets/sprites/${id}.webp`} alt="" width={60} height={200} />
                    <span className="char-name">{c.name}</span>
                    <span className="char-role">{c.role}</span>
                    <span className="char-weapon">{c.weapon}</span>
                  </button>
                );
              })}
            </div>
            <p className="hint hide-touch">◄ ► WYBÓR · ENTER START · ESC MENU</p>
            <p className="hint">
              RUCH: ◄ ► / A D · SKOK: ▲ / W (2× W POWIETRZU) · STRZAŁ: SPACJA · PAUZA: P
            </p>
          </div>
        )}

        {phase === "paused" && (
          <div className="overlay">
            <h2 className="ov-title">PAUZA</h2>
            <ul className="menu-list small">
              {["WZNÓW", "MENU GŁÓWNE"].map((t, i) => (
                <li key={t}>
                  <button
                    type="button"
                    className={i === pauseIdx ? "on" : ""}
                    onMouseEnter={() => setPauseIdx(i)}
                    onClick={() => (i === 0 ? togglePause() : exit())}
                  >
                    <span className="cursor">{i === pauseIdx ? "►" : ""}</span>
                    {t}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {phase === "over" && result && (
          <div className={`overlay over ${won ? "won" : ""}`}>
            <h2 className={`ov-title big ${won ? "" : "red"}`}>{won ? "BOSS POKONANY!" : "GAME OVER"}</h2>
            <table className="score-table">
              <tbody>
                <tr>
                  <th>WYNIK</th>
                  <td>{String(result.score).padStart(6, "0")}</td>
                </tr>
                {won && (
                  <tr>
                    <th>BONUS HP</th>
                    <td>+{result.hpBonus}</td>
                  </tr>
                )}
                <tr>
                  <th>MAŁPY</th>
                  <td>{result.kills}</td>
                </tr>
                <tr>
                  <th>MAX COMBO</th>
                  <td>x{result.bestCombo}</td>
                </tr>
                <tr>
                  <th>REKORD</th>
                  <td className={result.score >= best ? "new" : ""}>
                    {String(best).padStart(6, "0")}
                    {result.score >= best && result.score > 0 ? " NOWY!" : ""}
                  </td>
                </tr>
              </tbody>
            </table>
            <ul className="menu-list small">
              {["ZAGRAJ PONOWNIE", "MENU GŁÓWNE"].map((t, i) => (
                <li key={t}>
                  <button
                    type="button"
                    className={i === overIdx ? "on" : ""}
                    onMouseEnter={() => setOverIdx(i)}
                    onClick={() => (i === 0 ? void startGame(gameRef.current?.charId ?? "dezzi") : exit())}
                  >
                    <span className="cursor">{i === overIdx ? "►" : ""}</span>
                    {t}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {(phase === "playing" || phase === "paused") && (
          <button type="button" className="pause-btn" onClick={togglePause} aria-label="Pauza">
            {phase === "paused" ? "▶" : "II"}
          </button>
        )}
      </div>

      {(phase === "playing" || phase === "paused") && (
        <div className="touch-pads" aria-label="Sterowanie dotykowe">
          <div className="pad-group">
            {pad("left", "◄", "dir", "W lewo")}
            {pad("right", "►", "dir", "W prawo")}
          </div>
          <div className="pad-group">
            {pad("up", "SKOK", "act b", "Skok")}
            {pad("fire", "OGIEŃ", "act a", "Strzał")}
          </div>
        </div>
      )}
      <p className="rotate-hint">Obróć telefon poziomo: większy ekran gry.</p>
    </div>
  );
}
