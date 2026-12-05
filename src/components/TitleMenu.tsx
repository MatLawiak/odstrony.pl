import { site } from "../config/siteData";

export type MenuItem = { id: "start" | "bio" | "koncerty" | "social"; label: string };

export const MENU: MenuItem[] = [
  { id: "start", label: "START" },
  { id: "bio", label: "BIO" },
  { id: "koncerty", label: "KONCERTY" },
  { id: "social", label: "SOCIAL" },
];

type Props = {
  active: number;
  onHover: (i: number) => void;
  onSelect: (i: number) => void;
};

/** Ekran startowy automatu: tytuł, postacie, menu z migającym kursorem ►. */
export function TitleMenu({ active, onHover, onSelect }: Props) {
  return (
    <div className="title-screen">
      <video
        className="title-bg"
        src="./assets/bg/lake-loop.mp4"
        poster="./assets/bg/lake-poster.webp"
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        aria-hidden
      />
      <div className="title-dim" aria-hidden />
      <div className="title-ground" aria-hidden />
      <img className="title-palm p1" src="./assets/sprites/palm.webp" alt="" aria-hidden />
      <img className="title-palm p2" src="./assets/sprites/palm.webp" alt="" aria-hidden />

      <header className="title-head">
        <h1 className="logo">
          <span className="l1">PALE DREAD</span>
          <span className="lx">x</span>
          <span className="l2">DEZZI</span>
        </h1>
        <p className="sub">{site.tagline}</p>
      </header>

      <figure className="hero hero-dread">
        <span className="hero-label red">DREAD</span>
        <img src="./assets/sprites/dread.webp" alt="Pale Dread: pikselowa postać z gry" width={94} height={312} />
      </figure>
      <figure className="hero hero-dezzi">
        <span className="hero-label cyan">DEZZI</span>
        <span className="hero-body">
          <img src="./assets/sprites/dezzi.webp" alt="Dezzi: pikselowa postać z gry" width={106} height={342} />
          {/* Proporcje jak w grze (constants.ts → GUITAR): 146×190 na postaci 106×342, 68 px od czubka głowy */}
          <img className="hero-guitar" src="./assets/sprites/guitar.webp" alt="" aria-hidden />
        </span>
      </figure>

      <nav className="title-menu" aria-label="Menu główne">
        <ul className="menu-list" role="menu">
          {MENU.map((m, i) => (
            <li key={m.id} role="none">
              <button
                type="button"
                role="menuitem"
                className={i === active ? "on" : ""}
                onMouseEnter={() => onHover(i)}
                onFocus={() => onHover(i)}
                onClick={() => onSelect(i)}
              >
                <span className="cursor" aria-hidden>
                  {i === active ? "►" : ""}
                </span>
                {m.label}
              </button>
            </li>
          ))}
        </ul>
        <p className="press blink hide-touch">▲ ▼ + ENTER</p>
        <p className="press blink show-touch">DOTKNIJ, ABY WYBRAĆ</p>
      </nav>
      <div className="crt-overlay" aria-hidden />
      <p className="title-copy">© {site.year} {site.artist}</p>
    </div>
  );
}
