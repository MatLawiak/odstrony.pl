import { useState } from "react";
import { bio, booking, gigs, socialGroups, videos, type Social, type Video } from "../config/siteData";

/* ── Ramka w stylu 1996: pasek tytułu + twarda obwódka outset ──────────── */

function Frame({ id, title, active, children }: { id: string; title: string; active: boolean; children: React.ReactNode }) {
  return (
    <section id={id} className={`frame ${active ? "active" : ""}`} aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`} className="frame-title">
        <span>{title}</span>
        {active && <span className="here blink">◄ JESTEŚ TUTAJ</span>}
      </h2>
      <div className="frame-body">{children}</div>
    </section>
  );
}

/* ── BIO + teledyski ───────────────────────────────────────────────────── */

function VideoCard({ v }: { v: Video }) {
  const [play, setPlay] = useState(false);
  const has = Boolean(v.youtubeId);
  return (
    <article className="video-card">
      <div className="video-box">
        {play && has ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${v.youtubeId}?autoplay=1&rel=0`}
            title={v.title}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            loading="lazy"
          />
        ) : (
          <button
            type="button"
            className="video-thumb"
            onClick={() => has && setPlay(true)}
            disabled={!has}
            aria-label={has ? `Odtwórz klip ${v.title}` : `${v.title}: klip wkrótce`}
          >
            <img src={v.thumb} alt="" loading="lazy" width={640} height={360} />
            <span className="play">{has ? "▶ PLAY" : "WKRÓTCE"}</span>
          </button>
        )}
        {v.badge && <span className="badge blink">{v.badge}</span>}
      </div>
      <h3>
        „{v.title}” <small>({v.year})</small>
      </h3>
      <p>{v.note}</p>
      {has && (
        <a href={`https://youtu.be/${v.youtubeId}`} target="_blank" rel="noopener noreferrer">
          Otwórz na YouTube »
        </a>
      )}
    </article>
  );
}

export function BioSection({ active }: { active: boolean }) {
  return (
    <Frame id="bio" title="BIO" active={active}>
      <div className="bio-grid">
        <picture className="bio-photo">
          <source media="(max-width: 640px)" srcSet={bio.photo.srcSmall} />
          <img src={bio.photo.src} alt={bio.photo.alt} loading="lazy" width={1200} height={800} />
        </picture>
        <div>
          <h3 className="h-pixel">{bio.heading}</h3>
          {/* ════ TEKST ZGŁOSZENIOWY MY NAME IS POZNAŃ: treść w src/config/siteData.ts → bio.festivalPitch ════ */}
          {bio.festivalPitch.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
          <table className="facts" border={2} cellPadding={4}>
            <tbody>
              {bio.facts.map(([k, v]) => (
                <tr key={k}>
                  <th>{k}</th>
                  <td>{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <hr />
      <h3 className="h-pixel">TELEDYSKI DO SPRAWDZENIA</h3>
      <div className="videos">
        {videos.map((v) => (
          <VideoCard key={v.title} v={v} />
        ))}
      </div>
    </Frame>
  );
}

/* ── Koncerty + booking ────────────────────────────────────────────────── */

const copyText = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
};

export function ConcertsSection({ active }: { active: boolean }) {
  const [copied, setCopied] = useState(false);
  return (
    <Frame id="koncerty" title="KONCERTY" active={active}>
      <div className="table-wrap">
        <table className="gigs" border={3} cellPadding={6} cellSpacing={2}>
          <thead>
            <tr>
              <th>DATA</th>
              <th>MIASTO</th>
              <th>MIEJSCE</th>
              <th>STATUS</th>
            </tr>
          </thead>
          <tbody>
            {gigs.map((g, i) => (
              <tr key={i}>
                <td className="mono">{g.date}</td>
                <td>{g.city}</td>
                <td>
                  {g.venue.includes("Filter") && (
                    <img className="venue-logo" src="./assets/logos/filter-white.webp" alt="" width={60} height={20} />
                  )}
                  {g.venue}
                </td>
                <td>
                  {g.url ? (
                    <a className={`status s-${g.status}`} href={g.url} target="_blank" rel="noopener noreferrer">
                      {g.status}
                    </a>
                  ) : (
                    <span className={`status s-${g.status}`}>{g.status}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="booking">
        <h3 className="h-pixel">{booking.heading}</h3>
        <p>{booking.text}</p>
        <div className="mail-row">
          <a className="mail" href={`mailto:${booking.email}`}>
            {booking.email}
          </a>
          <button
            type="button"
            className="btn-retro"
            onClick={async () => {
              setCopied(await copyText(booking.email));
              window.setTimeout(() => setCopied(false), 2200);
            }}
          >
            {copied ? "SKOPIOWANO!" : "KOPIUJ E-MAIL"}
          </button>
        </div>
        {booking.phone && (
          <p>
            Tel.: <a href={`tel:${booking.phone.replace(/\s/g, "")}`}>{booking.phone}</a>
          </p>
        )}
        {booking.presskitUrl && (
          <p>
            <a href={booking.presskitUrl} target="_blank" rel="noopener noreferrer">
              » Pobierz press kit (zdjęcia, logo, rider)
            </a>
          </p>
        )}
      </div>
    </Frame>
  );
}

/* ── Social ────────────────────────────────────────────────────────────── */

function Icon({ name }: { name: Social["icon"] }) {
  // Proste ikony 16×16 rysowane „pikselami” (rect), bez zewnętrznych bibliotek.
  const px: Record<Social["icon"], string[]> = {
    youtube: ["0011111111111100", "0111111111111110", "1111111011111111", "1111111001111111", "1111111000111111", "1111111001111111", "1111111011111111", "0111111111111110", "0011111111111100"],
    spotify: ["0001111111111000", "0111111111111110", "1100000000000011", "1111111111111111", "1110000000000111", "1111111111111111", "1111000000001111", "0111111111111110", "0001111111111000"],
    instagram: ["0111111111111110", "1100000000000011", "1100000000011011", "1100011111000011", "1100110001100011", "1100110001100011", "1100011111000011", "1100000000000011", "0111111111111110"],
    tiktok: ["0000000011000000", "0000000011110000", "0000000011011100", "0000000011000000", "0011110011000000", "0110011011000000", "0110011011000000", "0011110011000000", "0000000000000000"],
  };
  const rows = px[name];
  return (
    <svg className="s-icon" viewBox={`0 0 16 ${rows.length}`} aria-hidden shapeRendering="crispEdges">
      {rows.flatMap((r, y) =>
        r.split("").map((c, x) => (c === "1" ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} /> : null)),
      )}
    </svg>
  );
}

export function SocialSection({ active }: { active: boolean }) {
  return (
    <Frame id="social" title="SOCIAL" active={active}>
      {socialGroups.map((grp) => (
        <div className="social-group" key={grp.title}>
          <h3 className="h-pixel">{grp.title}</h3>
          {grp.logo && <img className="group-logo" src={grp.logo} alt={`Logo ${grp.title}`} width={150} height={150} loading="lazy" />}
          {grp.note && <p>{grp.note}</p>}
          <ul className="socials">
            {grp.links.map((s) => (
              <li key={s.url}>
                <a
                  className="social-btn"
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ ["--sc" as string]: s.color }}
                >
                  <Icon name={s.icon} />
                  <span className="s-name">{s.name}</span>
                  <span className="s-handle">{s.handle}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </Frame>
  );
}
