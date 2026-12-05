import { useCallback, useEffect, useRef, useState } from "react";
import { BioSection, ConcertsSection, SocialSection } from "./components/Sections";
import { MENU, TitleMenu } from "./components/TitleMenu";
import { RetroModal } from "./components/RetroModal";
import { privacyPolicy, site, terms, type LegalDoc } from "./config/siteData";
import { audio } from "./game/audio";
import { GameScreen } from "./game/GameScreen";

const pref = (key: string, def: boolean) => {
  const v = localStorage.getItem(key);
  return v === null ? def : v === "1";
};

export default function App() {
  const [crt, setCrt] = useState(() => pref("pdxd:crt", true));
  const [audioOn, setAudioOn] = useState(() => pref("pdxd:audio", true));
  const [playing, setPlaying] = useState(false);
  const [menuIdx, setMenuIdx] = useState(0);
  const [section, setSection] = useState<string>("");
  const [modal, setModal] = useState<LegalDoc | null>(null);
  const monitorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    localStorage.setItem("pdxd:crt", crt ? "1" : "0");
  }, [crt]);
  useEffect(() => {
    localStorage.setItem("pdxd:audio", audioOn ? "1" : "0");
    audio.setEnabled(audioOn);
  }, [audioOn]);

  const select = useCallback((i: number) => {
    audio.unlock();
    audio.play("menuSelect");
    const id = MENU[i].id;
    setMenuIdx(i);
    if (id === "start") {
      setSection("");
      setPlaying(true);
      window.setTimeout(() => monitorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 30);
      return;
    }
    setSection(id);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const hover = useCallback((i: number) => {
    setMenuIdx((cur) => {
      if (cur !== i) audio.play("menuMove");
      return i;
    });
  }, []);

  // Menu Atari: strzałki + Enter/Spacja, gdy monitor jest na ekranie.
  useEffect(() => {
    if (playing || modal) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t?.closest?.("input,textarea,iframe")) return;
      const r = monitorRef.current?.getBoundingClientRect();
      if (!r || r.bottom < 80 || r.top > window.innerHeight - 80) return;
      if (e.code === "ArrowDown" || e.code === "KeyS") {
        e.preventDefault();
        audio.unlock();
        audio.play("menuMove");
        setMenuIdx((i) => (i + 1) % MENU.length);
      } else if (e.code === "ArrowUp" || e.code === "KeyW") {
        e.preventDefault();
        audio.unlock();
        audio.play("menuMove");
        setMenuIdx((i) => (i - 1 + MENU.length) % MENU.length);
      } else if ((e.code === "Enter" || e.code === "Space" || e.code === "NumpadEnter") && !t?.closest?.("a,button")) {
        e.preventDefault();
        select(menuIdx);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [playing, modal, menuIdx, select]);

  const exitGame = useCallback(() => {
    setPlaying(false);
    setMenuIdx(0);
  }, []);

  return (
    <div className={`page ${playing ? "playing" : ""}`}>
      <div className="topbar">
        <div className="marquee" aria-hidden>
          <div className="marquee-track">
            {[...site.marquee, ...site.marquee].map((m, i) => (
              <span key={i}>★ {m} </span>
            ))}
          </div>
        </div>
        <div className="toggles">
          <button type="button" className={`btn-retro tog ${crt ? "on" : ""}`} aria-pressed={crt} onClick={() => setCrt((v) => !v)}>
            CRT: {crt ? "ON" : "OFF"}
          </button>
          <button
            type="button"
            className={`btn-retro tog ${audioOn ? "on" : ""}`}
            aria-pressed={audioOn}
            onClick={() => {
              audio.unlock();
              setAudioOn((v) => !v);
            }}
          >
            AUDIO: {audioOn ? "ON" : "OFF"}
          </button>
        </div>
      </div>

      <main className="container">
        <div className={`monitor ${playing ? "playing" : ""}`} ref={monitorRef}>
          <div className="bezel">
            <div className={`screen ${crt ? "crt" : ""}`}>
              {playing ? (
                <GameScreen onExit={exitGame} audioOn={audioOn} />
              ) : (
                <TitleMenu active={menuIdx} onHover={hover} onSelect={select} />
              )}
            </div>
            <div className="bezel-foot" aria-hidden>
              <span className="brand">ATARI-96</span>
              <span className={`led ${playing ? "on" : ""}`} />
            </div>
          </div>
        </div>

        {!playing && (
          <>
            <BioSection active={section === "bio"} />
            <ConcertsSection active={section === "koncerty"} />
            <SocialSection active={section === "social"} />
            <p className="back-top">
              <a
                href="#top"
                onClick={(e) => {
                  e.preventDefault();
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              >
                ▲ Do góry (MENU)
              </a>
            </p>
          </>
        )}
      </main>

      <footer className="footer">
        <button type="button" className="foot-link" onClick={() => setModal(privacyPolicy)}>
          Polityka Prywatności
        </button>
        <span aria-hidden> | </span>
        <button type="button" className="foot-link" onClick={() => setModal(terms)}>
          Regulamin
        </button>
      </footer>

      {modal && <RetroModal doc={modal} onClose={() => setModal(null)} />}
    </div>
  );
}
