# DukaanDost Delivery Outcomes

## 1. Local-first workspace and persistence

- The application starts without mandatory AI API keys.
- Records are persisted in browser storage and survive refresh.
- Demo data is separate from actual user records, clearly labeled, removable, and resettable.
- When Supabase credentials are unavailable, the app remains functional in local-first mode and clearly explains that data may not synchronize across devices.

## 2. Multilingual and accessible shell

- English and seven Indian-language options remain available, each shown in native script.
- Users can switch language easily; selected language persists across sessions.
- Navigation, labels, buttons, instructions, empty states, and confirmations are translated for the primary flows.
- Manual text entry is available for every voice operation.
- Controls have labels, visible focus states, high contrast, large touch targets, and responsive mobile layout.

## 3. Overview dashboard

- Dashboard values come from stored records and support Today, Yesterday, Last 7 days, Last 30 days, and Custom date range filters.
- It displays sales, expenses, gross profit when cost data is available, inventory value when purchase costs are available, transaction count, low-stock count, recent transactions, quick actions, and a sales-versus-expenses chart.
- If COGS is unavailable, it displays “Profit unavailable — add product purchase costs” rather than inventing a profit estimate.

## 4. Sales management

- Users can record one or more itemized sale lines with quantity, selling price, optional discount, and cash/UPI/card/other payment method.
- Quick sales support amount-only entries and are labeled unitemized; they do not reduce stock.
- Line totals, sale totals, discounts, Indian rupee formatting, search, and date filtering are accurate.
- Itemized completed sales decrement inventory consistently and prevent negative stock by default.
- Duplicate submits are guarded; voiding and editing preserve an audit record.

## 5. Inventory management

- Users can add, edit, archive, search, filter, and inspect products with name, category, SKU, purchase cost, selling price, stock quantity, and minimum-stock threshold.
- Users can add stock purchases and transparent stock adjustments.
- Stock movement history and low-stock products are visible.
- Negative stock is rejected unless an explicit exceptional adjustment is recorded.

## 6. Expense management and unified history

- Users can record amount, category, description, date, and optional receipt reference.
- Suggested categories and custom categories are supported.
- Expenses can be searched, filtered, voided, and audited.
- Unified history shows date/time, type, description, amount, payment method, source, and status.

## 7. Voice/text assistant

- Microphone interaction shows start/stop/listening status, recognized text, editing, intent, extracted entities, missing information, preview, confirmation, cancellation, and a result in the selected language.
- Supported intents include add sale, add expense, add inventory, check sales, check expenses, check stock, search product, and daily summary.
- Browser speech recognition is used where supported; permission errors and unsupported browsers get clear manual-entry fallback.
- The parser keeps sales, expenses, stock additions, stock deductions, quantities, and amounts distinct and never silently invents missing details.

## 8. Privacy and safety

- A clear privacy notice explains collected data and why it is needed.
- Voice is processed transiently by the browser when used; raw recordings are not stored by default.
- Users can withdraw optional voice preference, reset demo data, reset local workspace, and review local storage status.
- Payment methods are bookkeeping-only; the product does not collect UPI PINs, bank passwords, CVVs, or claim payments were completed.

## 9. Verification and delivery

- Production build completes successfully.
- TypeScript diagnostics and direct HTTP checks pass.
- Desktop and mobile layouts are visually inspected.
- No broken top-level routes or dead primary actions remain.
- A setup guide, environment example, source code, demo data, testing report, deployment configuration, implemented-feature list, and remaining-configuration list are delivered.
