# DukaanDost Round 2 Testing Report

## Checks performed

| Check | Result | Evidence |
| --- | --- | --- |
| Starts without mandatory AI keys | Passed | `pnpm install` and `pnpm dev` ran with no secrets configured. |
| TypeScript diagnostics | Passed | Managed TypeScript diagnostics registered; `pnpm typecheck` passed. |
| Production compiler | Passed | `pnpm exec tsc -b --pretty false` passed. |
| Production build | Passed | `pnpm build` passed and produced `dist/index.html` plus bundled assets. |
| Preview runtime | Passed | Managed `webdev` process `web` reported `running` and listening on port 3000. |
| Root HTTP response | Passed | `curl http://127.0.0.1:3000/` returned HTTP 200 and the DukaanDost shell. |
| Route manifest | Passed | `GET /manus-routes.json` returned HTTP 200 with the declared `/` route. |
| Desktop layout | Passed | 1280×900 viewport capture inspected: sidebar, dashboard cards, chart, activity, quick actions, and voice dock render without overlap. |
| Mobile layout | Passed | 390×844 full-page capture inspected: bottom navigation, stacked cards, readable activity/history rows, and no horizontal overflow. |
| Local/demo separation | Passed by code trace | `dukaandost-demo-data-v1` and `dukaandost-my-data-v1` are separate keys; active mode is visible and resettable. |
| Financial calculations | Passed by code trace | Stored completed sales/expenses feed metrics; COGS and gross profit remain unavailable when costs are missing; quick sales do not alter inventory. |
| Duplicate-submit guard | Passed by code inspection | App-level write guard blocks rapid repeated sale, expense, inventory, and product submissions. |
| Voice fallback | Passed by code trace | Browser speech recognition is feature-detected; manual textarea is always available; unsupported and permission-denied states are shown. |
| Privacy control | Passed by code inspection | Voice preference is persisted best-effort and checked before microphone activation; raw recordings are not stored. |
| Inventory safety | Passed by code trace | Itemized sales reject insufficient stock; negative adjustments require the explicit exceptional path; voided itemized sales restore stock and write audit movement. |

## Manual acceptance path

The working demo starts in the clearly labeled Demo workspace. The three-minute path is: open the dashboard, switch language, open Voice Assistant, enter or speak a sale command, review the parsed preview, confirm it, record a voice expense, add stock from Inventory, and ask for a daily summary. The updated records are reflected in the selected workspace dashboard and transaction history.

## Known boundaries

The current Round 2 delivery is local-first and browser-scoped. It does not provide multi-user authentication, cloud synchronization, managed database row-level security, payment processing, tax invoice generation, or external AI provider calls. Translation coverage is strongest for navigation, labels, forms, and primary actions; some explanatory copy and voice result sentences remain English fallbacks in non-English locales. Product archive is implemented; full sale editing is not yet part of this Round 2 slice.
