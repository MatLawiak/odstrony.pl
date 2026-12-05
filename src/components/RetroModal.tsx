import { useEffect, useRef } from "react";
import type { LegalDoc } from "../config/siteData";

/** Okienko systemowe z 1996: granatowy pasek tytułu, szary korpus, przyciski outset. */
export function RetroModal({ doc, onClose }: { doc: LegalDoc; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
      // Prosta pułapka fokusu w oknie.
      if (e.key === "Tab" && ref.current) {
        const els = ref.current.querySelectorAll<HTMLElement>("button, a[href]");
        const first = els[0];
        const last = els[els.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      prev?.focus?.();
    };
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="win" role="dialog" aria-modal="true" aria-labelledby="win-title" ref={ref}>
        <div className="win-bar">
          <span id="win-title">{doc.title}.txt</span>
          <button type="button" className="win-x" onClick={onClose} aria-label="Zamknij">
            ×
          </button>
        </div>
        <div className="win-body">
          <h2>{doc.title}</h2>
          {doc.sections.map((s) => (
            <section key={s.heading}>
              <h3>{s.heading}</h3>
              {s.body.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </section>
          ))}
        </div>
        <div className="win-foot">
          <button type="button" className="btn-retro" onClick={onClose} ref={closeRef}>
            OK
          </button>
        </div>
      </div>
    </div>
  );
}
