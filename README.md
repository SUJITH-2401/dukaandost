# DukaanDost

A multilingual, voice-first business assistant for Indian small shop owners.

## Run with Docker (one command)

```bash
docker compose up --build
```

Then open [http://localhost:3000](http://localhost:3000).

## Run locally

```bash
pnpm install
pnpm dev
```

The app runs in local-first mode and persists data in browser storage. No AI provider key is required. Use **Demo workspace** to explore realistic sample records, or switch to **My workspace** for your own records.

## Production build

```bash
pnpm build
pnpm preview
```

## Storage and privacy

- My workspace and Demo workspace use separate browser-storage keys.
- The app does not store raw voice recordings.
- Browser speech recognition is used only when supported and permission is granted; otherwise manual text entry is always available.
- Payment methods are bookkeeping labels only. DukaanDost does not process payments.

## Deployment

The managed project is configured for a static Vite build. Build output is generated in `dist/`; the Webdev static publication contract should use `pnpm install --frozen-lockfile && pnpm build` and `dist` as the output directory.

## Remaining configuration

A future multi-user cloud deployment would need server-backed authentication, row-level authorization, and a managed database. Those are intentionally outside the Round 2 local-first delivery.
