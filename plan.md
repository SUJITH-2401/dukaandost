# DukaanDost Round 2 Implementation Plan

## Product scope

DukaanDost is a local-first, voice-first business companion for small Indian shops. Round 2 prioritizes correctness and usability over speculative integrations: dashboard, sales, expenses, inventory, transaction history, eight-language UI, structured voice/text commands, responsive mobile layout, privacy controls, and a clearly separated demo workspace.

## Implementation approach

- **Frontend:** React + TypeScript + Vite, with a single-page application shell and view-level navigation for Overview, Sales, Inventory, Expenses, Voice Assistant, and Settings.
- **Persistence:** a typed browser-storage adapter. `myData` and `demoData` are stored under separate keys; the active workspace is explicit and visible. The app never describes browser storage as cloud-synchronized.
- **Domain model:** products, sales, sale items, expenses, inventory movements, and audit records. Dashboard figures are derived from valid stored records, never hardcoded.
- **Calculations:** itemized line totals, discounts, COGS from product purchase cost, gross profit only when cost data is complete, net operating profit, low-stock rules, and Indian rupee formatting.
- **Voice/text layer:** browser SpeechRecognition when available, with a manual text fallback. Commands pass through a structured parser that classifies intent, extracts amount/product/quantity/category, reports missing fields, and creates a confirmation preview before writes.
- **Responsive UX:** desktop sidebar + mobile bottom navigation, large touch targets, keyboard-visible focus, semantic forms, plain-language labels, and a prominent microphone action.
- **No mandatory provider keys:** no raw recordings are stored and no external AI call is required for the demo. Provider abstraction is represented by the parser boundary so a server provider can be added later without changing the UI.

## Design direction

### Style options

1. **Banyan Ledger** (0.06): calm, tactile, editorial utility with green ink, paper surfaces, and ledger-like data strips.
2. **Market Morning** (0.05): warm, sunlit, energetic retail operations with saffron accents and compact cards.
3. **Quiet Counter** (0.04): restrained modern utility with deep green, off-white canvas, and softly rounded controls.

### Selected style: Banyan Ledger

- **Design Movement:** contemporary Indian editorial utility inspired by shop ledgers, storefront paint, and hand-stamped receipts.
- **Core Principles:** calm clarity; spoken-first confidence; visible state; useful density without clutter.
- **Color Philosophy:** deep green carries trust and business continuity; warm paper backgrounds feel familiar and low-glare; saffron is reserved for active moments and attention states.
- **Layout Paradigm:** an anchored left rail for orientation, a broad workbench for the current task, and a slim context column for daily signals rather than centered dashboard grids.
- **Signature Elements:** a rounded “voice dock” with an animated listening ring; ledger rows with colored status rails; small paper-label chips for data source and workspace.
- **Interaction Philosophy:** every write shows what will happen before it happens; important actions use plain language and clear confirmation rather than hidden automation.
- **Animation:** 160–240ms transitions; microphone ring pulses only while listening; cards rise gently on entry; no decorative motion during forms or confirmation.
- **Typography System:** Inter for UI readability, with a bold condensed display treatment for headings using the same family; large numerals are tabular and high contrast.
- **Brand Essence:** a trusted spoken ledger for everyday Indian shop work. Personality: grounded, helpful, reassuring.
- **Brand Voice:** headlines are direct and warm; CTAs are verbs. Example lines: “Say what happened at the counter.” and “Your numbers, without the headache.”
- **Wordmark & Logo:** a compact storefront awning mark paired with the DukaanDost wordmark; the mark doubles as the app’s voice/listening badge.
- **Signature Brand Color:** `#176b4d` Banyan Green.

## Project structure

- `src/App.tsx` — application shell, view state, domain actions, and view composition.
- `src/lib/types.ts` — typed records and domain contracts.
- `src/lib/storage.ts` — local-first adapter, demo seed data, and CRUD operations.
- `src/lib/i18n.ts` — eight-language labels and language metadata.
- `src/lib/voice.ts` — structured text intent parser and browser speech helper.
- `src/styles.css` — responsive visual system and accessible interaction states.
- `public/manus-routes.json` — route manifest for the SPA entry point.

## Delivery workflow

1. Implement and typecheck the core app.
2. Register TypeScript diagnostics before the first meaningful implementation pass.
3. Install dependencies with a pinned pnpm toolchain and explicit lifecycle policy.
4. Run production build and direct HTTP checks for `/` and `/manus-routes.json`.
5. Run a read-only requirement trace, then fix any confirmed gaps.
6. Declare the Vite dev process through Webdev runtime, verify Preview readiness, and capture desktop/mobile screenshots for visual inspection.
7. Commit and push the finished checkpoint to the canonical `main` branch.

## Deliberate Round 2 boundaries

- Local-first browser storage is the working persistence mode; Supabase/authentication are not enabled because no credentials or multi-user server flow were supplied.
- Payment methods are bookkeeping fields only; no payment collection is implemented.
- Exportable reports and advanced AI summaries remain optional follow-ups.
