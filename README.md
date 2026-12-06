# Monthly Budget (iPhone web app)

Private budget analyzer that runs fully on your phone.

- **Reading screenshots:** Tesseract.js (open source), self-hosted in `public/tess/`. Nothing is uploaded.
- **Engine:** DuckDB-WASM. Every total, category, calendar and month-to-month figure is a SQL query over the `tx` table (`src/lib/duck.ts`).
- **Storage:** IndexedDB on the phone. Settings has CSV export and JSON backup/restore.
- **UI:** React 18, Tailwind v4, Motion (`motion/react`).
- **Offline:** service worker (vite-plugin-pwa). Engines are cached after first use.

## Run
    npm install
    npm run dev       # local
    npm run build     # output in dist/

## Install on iPhone
Host `dist/` on any HTTPS static host (GitHub Pages works). Open it in Safari, tap Share, then Add to Home Screen.
