# PoojaSetu — Bengaluru pooja-samagri supply business

A launch package for a Bengaluru/Karnataka pooja-samagri supply business: a written blueprint, a live financial model, and a working price-comparison app.

**Try the prototype: [nexorasoftwares.store](https://nexorasoftwares.store)** — the same single-file app, served over HTTPS. The business plan and financial model are downloadable there under *Launch package* in the footer.

**All prices are illustrative sample data, not live mandi rates or supplier quotes.** The plan is pre-launch: no supplier, customer or temple contract is signed. Every material claim in the blueprint is tagged `[QUOTED]`, `[BENCHMARK]`, `[ESTIMATE]` or is a formula output from the workbook.

## What is in this folder

| File | What it is | How to open |
|---|---|---|
| `docs/business-blueprint.docx` | 33-page business plan: 18 sections plus appendices. Covers the customer problem, market sizing, competition, the 13 ritual families and 22 kits, pricing policy, sourcing, operations, technology, go-to-market, team, compliance, the full financial plan, risks, a 90-day roadmap, validation plan, BOM snapshots, a sample price sheet, branding options and sources. | Word (2016 or later recommended). The table of contents updates when Word opens the file; press `Ctrl+A`, `F9` if page numbers look stale. |
| `finance/pooja-financial-model.xlsx` | 11-tab model with live formulas: README, Assumptions, Startup Costs, Kit Costing, Volume & Mix, Monthly P&L, Cash Flow, Break-Even, Scenarios, Tracker, Price Sheet. Blue cells are inputs, black cells are formulas, green cells are outputs. | Excel or LibreOffice. Edit the blue inputs on **Assumptions**; press `F9` to recalculate. |
| `app/index.html` | Single-file offline prototype: daily item rate board, 72 items, 22 kits, 13 ritual families, itemised kit pages, retail-benchmark comparison, compare tray (max 4), cart, pincode delivery zones, print view and WhatsApp order handoff. No CDN, no server. | Double-click it, or open `file:///.../app/index.html`. Works in Chrome, Edge and Firefox. |
| `app/data/items.json` | Editable catalogue: id, English and Kannada names, category, unit, mandi price, our price, market benchmark, wastage. | Any text editor or JSON viewer. |
| `app/data/kits.json` | 22 kit definitions with bill-of-materials lines, price, cost, benchmark and savings. | Any text editor. |
| `app/data/price-history.json` | Deterministic 7-day sample price series used by the sparklines. | Any text editor. |
| `app/src/template.html` | App template with a `/*__DATA__*/` token. The build script replaces the token with the JSON payload. | Code editor. |
| `tools/build-data.cjs` | Regenerates the deterministic sample catalogue and price history. Overwrites `app/data/*.json`. | `node tools/build-data.cjs` |
| `tools/build-app.cjs` | Inlines `app/data/*.json` into `app/src/template.html` and writes `app/index.html`; validates that the generated script parses and that there are no external asset references. | `node tools/build-app.cjs` |

Requires Node.js 18+ (tested on 24). There are no npm dependencies.

## Base-case numbers to know

These are the model's Base-case outputs, the same figures used in the blueprint.

| Metric | Base case |
|---|---|
| Year-1 orders | 3,165 |
| Year-1 product revenue | ₹77,54,250 |
| Total revenue (incl. retained delivery fees) | ₹78,33,375 |
| Gross margin | 26% |
| Fixed opex | ₹1,32,000/month (₹1,62,000 in Months 1–3 with launch marketing) |
| Year-1 EBITDA | −₹1,01,351 |
| Year-1 PAT | −₹1,61,351 |
| Lowest closing cash | ₹1,26,970 at end of Month 6 (buffer ₹1,00,000) |
| Break-even orders | 266/month at steady state (₹6,51,700 revenue; 8.9/day) |
| Funding | ₹15,00,000 (₹10,00,000 equity + ₹5,00,000 founder loan) |

The Base case deliberately loses about ₹1 lakh at EBITDA level in Year 1. Cash stays above the ₹1 lakh buffer, with only ₹26,970 of headroom at the low point. The earlier plan's 380–450 break-even estimate is reconciled in Section 14 of the blueprint: 266 is the model floor, 350 is the stress floor at a ₹2,000 AOV.

## How to change prices and rebuild the app

1. Edit `app/data/items.json`, `app/data/kits.json` or `app/data/price-history.json`.
2. Run `node tools/build-app.cjs`.
3. Reopen `app/index.html`. The JSON is embedded, so the page works with no network connection.

If you run `node tools/build-data.cjs`, it regenerates all four data files from the hardcoded sample arrays and overwrites your edits. Use it only when you want to reset the sample data.

Cart, compare and delivery-zone state persist in `localStorage` under `pooja.cart.v1`, `pooja.compare.v1` and `pooja.profile.v1`.

## Verification performed

- **Workbook:** `check_workbook` returned no issues (no #REF, #DIV/0, #VALUE or broken references). The volume multiplier on `Assumptions!B28` was moved to 0.8 and 1.2, the dependent outputs were read back, and the input was restored to 1.0 and saved.

| Multiplier | Year-1 orders | EBITDA | PAT | Lowest cash | Months below buffer | Break-even as % of Month-12 orders |
|---|---|---|---|---|---|---|
| 0.8 | 2,532 | −₹4,15,881 | −₹4,75,881 | ₹12,083 | 6 | 58.3% |
| 1.0 | 3,165 | −₹1,01,351 | −₹1,61,351 | ₹1,26,970 | 0 | 46.7% |
| 1.2 | 3,798 | +₹2,13,179 | +₹1,14,884 | ₹2,10,164 | 0 | 38.9% |

  The break-even order count (266) stays fixed because it depends on contribution per order, not volume; the month-12 coverage and cash outcomes move as expected. At 0.8x the buffer is breached in six months, which is the point of the stress test.
- **App:** opened via `file://` in Chrome and Edge; zero console errors and zero external asset requests; no horizontal overflow at 360px; add-kit → reload → cart persists; compare tray capped at four; unknown pincode falls back to the outer zone; print preview hides navigation and shows the price list; the WhatsApp handoff is a user-clicked `wa.me` link, not an automatic network call.
- **Blueprint:** `check_document` found no structural errors, only the expected field notices for the Word-computed table of contents; all 13 ritual families are present; six financial figures were spot-matched to the workbook; the document was rendered to PDF with Word and key pages were inspected, with table widths and pagination corrected.

## Honest caveats

- Retail benchmarks are published online kit prices retrieved on 24 November 2026, not like-for-like bills of materials. Savings percentages compare our price with a comparable published kit and are labelled that way in the app and blueprint.
- Wholesale prices are indicative market listings, not negotiated supplier quotes. Temple B2B volumes, fresh-flower wastage, muhurtham delivery reliability and repeat rates are all unvalidated.
- The workbook is a planning model, not accounting software. Tax, GST treatment and licensing must be confirmed with a practising CA before launch.
- The app is a sales and research prototype: it does not take payment, manage stock, authenticate users or update prices without a rebuild.

## Where the evidence comes from

The blueprint's sources appendix lists each source with its URL, retrieval date and evidence tag. The main external anchors are ePoojaStore and PujaNPujari published kit prices, IndiaMART wholesale homam packs, TheMunim margin and startup-cost ranges, Karnataka temple counts, Tracxn's online-puja startup landscape, and wedding-volume/spend compilations. Secondary compilations are marked as such in the blueprint.

## Publishing

The live site is a static release: `app/index.html` plus `app/data` and the two downloads, served by a dependency-free Node server under pm2 (`pooja`) on a private bridge port, with Caddy terminating HTTPS. `deploy/publish.sh` rebuilds the app, ships a new release and health-checks it; `deploy/publish.sh --status` reports state without changing anything.
