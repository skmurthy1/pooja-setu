# PoojaSetu — Bengaluru pooja-samagri supply business

A launch package for a Bengaluru/Karnataka pooja-samagri supply business: a written blueprint, a live financial model, and a working price-comparison store backed by SQLite with an admin console.

**Try it: [nexorasoftwares.store](https://nexorasoftwares.store)** — the same app, served over HTTPS. The business plan and financial model are downloadable there under *Launch package* in the footer. The store console is at **[/admin](https://nexorasoftwares.store/admin)**.

**All prices are illustrative sample data, not live mandi rates or supplier quotes.** The plan is pre-launch: no supplier, customer or temple contract is signed. Every material claim in the blueprint is tagged `[QUOTED]`, `[BENCHMARK]`, `[ESTIMATE]` or is a formula output from the workbook.

## What is in this folder

| File | What it is | How to open |
|---|---|---|
| `docs/business-blueprint.docx` | 33-page business plan: 18 sections plus appendices. Covers the customer problem, market sizing, competition, the 13 ritual families and 22 kits, pricing policy, sourcing, operations, technology, go-to-market, team, compliance, the full financial plan, risks, a 90-day roadmap, validation plan, BOM snapshots, a sample price sheet, branding options and sources. | Word (2016 or later recommended). The table of contents updates when Word opens the file; press `Ctrl+A`, `F9` if page numbers look stale. |
| `finance/pooja-financial-model.xlsx` | 11-tab model with live formulas: README, Assumptions, Startup Costs, Kit Costing, Volume & Mix, Monthly P&L, Cash Flow, Break-Even, Scenarios, Tracker, Price Sheet. Blue cells are inputs, black cells are formulas, green cells are outputs. | Excel or LibreOffice. Edit the blue inputs on **Assumptions**; press `F9` to recalculate. |
| `app/index.html` | Single-file storefront: daily item rate board, 72 items, 22 kits, 13 ritual families, itemised kit pages, retail-benchmark comparison, compare tray (max 4), cart, pincode delivery zones, stock counts, print view, order placement and WhatsApp handoff. No CDN. | Double-click for the offline demo (embedded sample data), or serve it to use the live catalogue. |
| `app/admin.html` | Store console: email/password sign-in, orders with status changes, item prices/mandi/retail/stock, kit prices and visibility. | Served at `/admin` by `deploy/server.cjs`. |
| `app/data/items.json` | Seed catalogue: id, English and Kannada names, category, unit, mandi price, our price, market benchmark, wastage. | Any text editor or JSON viewer. Seeds a **fresh** database only. |
| `app/data/kits.json` | Seed for 22 kit definitions with bill-of-materials lines, price, cost, benchmark and savings. | Any text editor. |
| `app/data/price-history.json` | Deterministic 7-day sample price series used by the sparklines and the offline demo. | Any text editor. |
| `app/src/template.html` | App template with a `/*__DATA__*/ null` token. The build script replaces the token with the JSON payload; when the app is served by `server.cjs`, `/api/catalogue` overrides that payload at boot. | Code editor. |
| `deploy/server.cjs` | Dependency-free Node server: static files, `GET /api/catalogue`, `GET /api/rev`, `POST /api/orders`, the `/api/admin/*` API, scrypt password hashing, signed session cookie, and SQLite via built-in `node:sqlite` (WAL, foreign keys). | `node deploy/server.cjs` with `SITE_ROOT`, `DATA_DIR`, `PORT`. |
| `deploy/publish.sh` | Builds the app, ships a release to the VPS, reloads pm2, health-checks the site **and the database**, installs the hourly backup, and repoints Caddy. `--status` reports state without changing anything. | `./deploy/publish.sh` (Git Bash). |
| `deploy/backup.sh` | Installed as `/usr/local/bin/pooja-backup.sh`: hourly `VACUUM INTO` snapshot, `PRAGMA integrity_check`, gzip, 7-day retention, newest-copy pointer. | Automatic via cron; run by hand with `APP_ROOT=/root/pooja /usr/local/bin/pooja-backup.sh`. |
| `deploy/offbox-pull.ps1` | Runs on the owner's Windows PC: pulls the newest server snapshot into `D:\Backups\PoojaSetu`, checks the gzip header, keeps 30 days, logs to `pull.log`. | Automatic via Task Scheduler; run by hand with `powershell -File deploy/offbox-pull.ps1`. |
| `deploy/install-offbox-task.ps1` | Registers or repairs the Windows task **PoojaSetu off-box backup** for the current user: daily at 10:10 and 22:10, with catch-up if the PC was off. | `powershell -ExecutionPolicy Bypass -File deploy/install-offbox-task.ps1` |
| `tools/build-data.cjs` | Regenerates the deterministic sample catalogue and price history. Overwrites `app/data/*.json`. | `node tools/build-data.cjs` |
| `tools/build-app.cjs` | Inlines `app/data/*.json` into `app/src/template.html` and writes `app/index.html`; validates that the generated script parses and that there are no external asset references. | `node tools/build-app.cjs` |

Requires Node.js 22.5+ for the server (`node:sqlite`); built and tested on Node 24. The app build has no npm dependencies.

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

## Running the store locally

```bash
SITE_ROOT="$(pwd)/app" DATA_DIR="$(pwd)/.data" HOST=127.0.0.1 PORT=3200 node deploy/server.cjs
```

Open http://127.0.0.1:3200. On first start the server creates `DATA_DIR/pooja.db`, seeds it from `app/data/*.json` (72 items, 22 kits, price history) and creates one admin account. `DATA_DIR/secrets.env` (mode 0600) is generated with `SESSION_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` and `WHATSAPP`; read that file to sign in at `/admin`. The file is never served, logged or committed.

## Changing prices, stock and orders

Everything the store sells is edited at **`/admin`**, not by rebuilding:

- **Orders** — every checkout is stored with its lines, customer, pincode/zone, fee and totals. Status moves through new → confirmed → packed → delivered (or cancelled).
- **Items & prices** — mandi rate, our price, retail benchmark, stock and visibility. Leave stock blank for untracked; a number makes it tracked and decremented on each order.
- **Kits** — kit price and visibility. Kit availability is `min(floor(stock ÷ qty))` across the tracked items inside it, so a kit goes out of stock when any tracked ingredient runs out.

The JSON files only seed a **fresh** database. If the database already exists they are ignored. To reset to the sample catalogue, stop the server and delete `DATA_DIR/pooja.db` (and its `-wal`/`-shm` files) before starting again — this deletes orders too.

The storefront reads its catalogue from `GET /api/catalogue` on every load and then polls `GET /api/rev` every 25 seconds (and whenever the tab becomes visible). When another device changes a price or moves stock, the open page fetches the new catalogue, re-renders and clamps any cart quantity to the stock left; a field being typed in postpones the refresh until it is left. The admin order list polls `GET /api/rev` every 20 seconds and shows new orders and status changes without a reload. `POST /api/orders` re-checks prices and stock server-side inside the write transaction and rejects a short line with HTTP 409 and the list of short items, so two phones cannot buy the same last unit. If the page is opened from `file://` (no server), it falls back to the embedded sample data and the WhatsApp handoff.

State in the browser persists in `localStorage` under `pooja.cart.v1`, `pooja.compare.v1` and `pooja.profile.v1`.

## Data model

SQLite tables: `items` (price, stock, active), `kits`, `kit_lines` (bill of materials), `price_history`, `orders`, `order_lines`, `admins`, `settings`. Delivery zones are A–D by 560xxx pincode (₹49 / ₹69 / ₹89 / ₹119), identical in the browser and on the server.

## Verification performed

- **Database and API** (local SQLite): first boot seeded 72 items and 22 kits and created the admin; `GET /healthz` reported `{db:true, items:72}`; `POST /api/orders` with a kit plus a loose item returned `PS-YYYYMMDD-0001` and incremented the order count; an admin price/stock patch appeared in `GET /api/catalogue`; ordering 4 of an item with stock 3 returned HTTP 409 and named the shortage; order status PATCH and kit price PATCH returned 200.
- **Live database (production, 30 Nov 2026)**: deployment created `/root/pooja/data/pooja.db` with 72 items and 22 kits, mode 600 in a 700 directory; `/healthz` reported `{ok:true, db:true, orders:0}`; a test order posted through the running server returned 201 (`PS-20261130-0001`, ₹84), appeared in the admin order list as `new` with its line and accepted a status change, then the test row was deleted and `/healthz` returned to `orders:0`; admin login against the generated `secrets.env` returned 200 and a working session; `secrets.env` and `pooja.db` both return 404 over HTTPS; the public page loaded `LIVE=true` and `/admin` returned the sign-in form with no console errors.
- **Live sync** (local server, 30 Nov 2026): `/api/rev` returned catalogue and order revisions; an admin price/stock edit changed the catalogue revision and an open page adopted it without reload; a cart of 2 was clamped to 1 when another device lowered stock to 1; a refresh was postponed while the search field had focus and applied on blur; a new order and a status change moved the order revision and appeared in a signed-in admin page without reload; a short order returned 409 and left stock unchanged.
- **Browser, end to end** (headless Chrome against the local server): home rendered from the live API (`LIVE=true`, 72 items / 22 kits); admin sign-in, stock = 2 and price = ₹50 on Kumkum saved and appeared on the item page with “Only 2 left”; the kit page showed the same availability from its tracked line; three add clicks left a cart of 2 with “Only 2 available right now”; checkout saved `PS-20261130-0001` for ₹149 (2 × ₹50 + ₹49 zone A), cleared the cart, and stock fell to 0 for both item and kit; the order appeared in the admin list and a status change to confirmed persisted; the offline `file://` page still rendered from embedded data.
- **Off-box backup (30 Nov 2026)**: pulled `pooja-20261130-123501.db.gz` into `D:\Backups\PoojaSetu`; gzip test passed, the byte count matched the server (27,221), and the decompressed copy opened with `integrity_check = ok`, 72 items and 22 kits; the scheduled task **PoojaSetu off-box backup** ran on demand with result 0 and reported its next run.
- **Workbook:** `check_workbook` returned no issues (no #REF, #DIV/0, #VALUE or broken references). The volume multiplier on `Assumptions!B28` was moved to 0.8 and 1.2, the dependent outputs were read back, and the input was restored to 1.0 and saved.

| Multiplier | Year-1 orders | EBITDA | PAT | Lowest cash | Months below buffer | Break-even as % of Month-12 orders |
|---|---|---|---|---|---|---|
| 0.8 | 2,532 | −₹4,15,881 | −₹4,75,881 | ₹12,083 | 6 | 58.3% |
| 1.0 | 3,165 | −₹1,01,351 | −₹1,61,351 | ₹1,26,970 | 0 | 46.7% |
| 1.2 | 3,798 | +₹2,13,179 | +₹1,14,884 | ₹2,10,164 | 0 | 38.9% |

  The break-even order count (266) stays fixed because it depends on contribution per order, not volume; the month-12 coverage and cash outcomes move as expected. At 0.8x the buffer is breached in six months, which is the point of the stress test.
- **App:** zero console errors and zero external asset requests; no horizontal overflow at 360px; compare tray capped at four; unknown pincode falls back to the outer zone; print preview hides navigation and shows the price list; the WhatsApp handoff is a user-clicked `wa.me` link, not an automatic network call.
- **Blueprint:** `check_document` found no structural errors, only the expected field notices for the Word-computed table of contents; all 13 ritual families are present; six financial figures were spot-matched to the workbook; the document was rendered to PDF with Word and key pages were inspected, with table widths and pagination corrected.

## Honest caveats

- Retail benchmarks are published online kit prices retrieved on 24 November 2026, not like-for-like bills of materials. Savings percentages compare our price with a comparable published kit and are labelled that way in the app and blueprint.
- Wholesale prices are indicative market listings, not negotiated supplier quotes. Temple B2B volumes, fresh-flower wastage, muhurtham delivery reliability and repeat rates are all unvalidated.
- The workbook is a planning model, not accounting software. Tax, GST treatment and licensing must be confirmed with a practising CA before launch.
- The store does not take online payment, send automated notifications, or manage delivery routes. The admin console is a single shared login, not per-staff accounts. Backups run hourly on the server and are copied to the owner's PC twice a day (see Backups), so a lost server no longer means lost data; the PC must be switched on for the copy to happen.
- Orders placed by the public are real rows in the store database with status `new`; there is no spam or abuse protection beyond basic field validation.

## Where the evidence comes from

The blueprint's sources appendix lists each source with its URL, retrieval date and evidence tag. The main external anchors are ePoojaStore and PujaNPujari published kit prices, IndiaMART wholesale homam packs, TheMunim margin and startup-cost ranges, Karnataka temple counts, Tracxn's online-puja startup landscape, and wedding-volume/spend compilations. Secondary compilations are marked as such in the blueprint.

## Publishing

The live site is a Node release under pm2 (`pooja`) on a private bridge port, with Caddy terminating HTTPS. `deploy/publish.sh` rebuilds the app, ships `deploy/server.cjs` plus a new release, reloads pm2, checks `/` **and** `/healthz` (database reachable), and rolls back if either fails. Persistent state lives in `/root/pooja/data` (`pooja.db`, `secrets.env`) outside the release folders, so deploys do not touch prices, stock or orders. `deploy/publish.sh --status` reports state without changing anything.

## Backups

`deploy/backup.sh` is installed to `/usr/local/bin/pooja-backup.sh` and runs hourly at minute 35, alongside the other apps on the box. It uses SQLite's `VACUUM INTO`, so the copy is consistent while the shop is serving and includes committed WAL data; it then runs `PRAGMA integrity_check`, gzips the copy into `/root/pooja/backups/pooja-<UTC stamp>.db.gz` with mode 600, deletes copies older than 7 days, and writes the newest good path to `backups/latest.txt`. The database includes items, kits, prices, stock, orders and admin accounts; `data/secrets.env` stays in the data directory and survives a restore.

Check it without changing anything:

```bash
./deploy/publish.sh --status
ssh root@189.72.183.121 'tail -3 /root/pooja/logs/backup.log; cat /root/pooja/backups/latest.txt'
```

A restore is deliberately manual because it replaces live orders:

```bash
ssh root@189.72.183.121
pm2 stop pooja
gunzip -c "$(cat /root/pooja/backups/latest.txt)" > /tmp/pooja-restore.db
sqlite3 /tmp/pooja-restore.db 'PRAGMA integrity_check;'        # must print ok
mv /root/pooja/data/pooja.db /root/pooja/data/pooja.db.before-restore
rm -f /root/pooja/data/pooja.db-wal /root/pooja/data/pooja.db-shm
install -m 600 /tmp/pooja-restore.db /root/pooja/data/pooja.db
pm2 start pooja
curl -s http://172.17.0.1:3200/healthz                       # {"ok":true,"db":true,...}
```

### Off-box copy (owner's PC)

`deploy/offbox-pull.ps1` pulls the newest server snapshot into `D:\Backups\PoojaSetu` on the owner's Windows PC, keeps 30 days there, and appends to `pull.log`. A Windows Task Scheduler job named **PoojaSetu off-box backup** runs it at 10:10 and 22:10, and starts late if the PC was switched off at the scheduled time. The folder grants access only to the owner's Windows account, SYSTEM and Administrators. The SSH key `~/.ssh/nexora_kvm1_ed25519` must exist on that PC; `deploy/install-offbox-task.ps1` recreates the task on a new machine.

Check the local copies:

```powershell
Get-ChildItem D:\Backups\PoojaSetu
Get-Content D:\Backups\PoojaSetu\pull.log -Tail 5
Get-ScheduledTaskInfo -TaskName 'PoojaSetu off-box backup'
```

If the server is lost, upload the newest local `pooja-*.db.gz` to the replacement server and follow the restore steps above using that file (gunzip it first). The off-box copy is still only as fresh as the last run — at most about 12 hours old — and it lives on one PC, so once a month copy the newest file from `D:\Backups\PoojaSetu` to an external drive or cloud folder. That last hop is the owner's call.
