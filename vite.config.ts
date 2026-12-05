import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base "./" = paczka działa z dowolnego katalogu (Vercel, Netlify, FTP, podfolder).
export default defineConfig({
  base: "./",
  plugins: [react()],
  build: {
    target: "es2019",
    assetsInlineLimit: 0,
  },
});
