import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
// Fonty lokalnie (bez Google CDN): unicode-range sprawia, że przeglądarka
// pobiera tylko latin + latin-ext, czyli dokładnie to, czego wymagają ą ę ł ó ś ź ż.
import "@fontsource/press-start-2p/latin-400.css";
import "@fontsource/press-start-2p/latin-ext-400.css";
import "@fontsource/vt323/latin-400.css";
import "@fontsource/vt323/latin-ext-400.css";
import "./styles.css";
import App from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
