# PALE DREAD x DEZZI · web-bio

Link-in-bio + EPK w stylu strony z 1996 roku, z grywalną grą Atari „Do trumny gwóźdź”.
React 18 + TypeScript + Vite, gra na Canvas 2D, dźwięki syntezowane w Web Audio API.

## Uruchomienie

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # paczka produkcyjna w dist/
npm run preview    # podgląd zbudowanej paczki
```

`dist/` wrzucasz na dowolny hosting statyczny (Vercel, Netlify, FTP). Ścieżki są względne,
więc działa też w podfolderze. Uwaga: otwarcie `dist/index.html` z dysku (file://) nie zadziała,
bo gra pobiera `song.json` przez fetch; potrzebny jest serwer (`npm run preview`).

## Treści

Wszystkie teksty, linki, klipy, koncerty, booking, social media, regulamin i polityka prywatności
są w **`src/config/siteData.ts`**. Miejsca do uzupełnienia oznaczone `TODO` i `[NAWIASAMI]`.

## Assety

`public/assets/` generuje `npm run assets` (`scripts/optimize-assets.mjs`, wymaga ffmpeg w PATH).
Skrypt tylko czyta z katalogu nadrzędnego (`assets/`, `extracted-data/`, `reference/`,
`do uwzględnienia grafiki/`) i niczego tam nie zmienia.

## Test bossa (tylko `npm run dev`)

`http://localhost:5173/?t=79.5` startuje grę tuż przed solówką (SUPER POWER + SPACE BABOON),
`?t=142` tuż przed fazą FURY. W buildzie produkcyjnym parametr jest ignorowany.
