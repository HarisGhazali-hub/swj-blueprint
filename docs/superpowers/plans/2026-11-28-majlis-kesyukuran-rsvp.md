# Majlis Kesyukuran RSVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A beautiful single-page Malay RSVP site for the Majlis Kesyukuran whose submissions land as rows in a Google Sheet in the host's Drive.

**Architecture:** Static `kenduri/index.html` (inline CSS) plus `kenduri/rsvp.js` (pure helpers + submit wiring, testable in Node). Submissions POST to a Google Apps Script web app (`kenduri/apps-script/Code.gs`) that appends a row to a Sheet. Hosted on Netlify.

**Tech Stack:** HTML/CSS/vanilla JS, Node `node:test` for helper tests, Google Apps Script, Google Sheets, Playwright (pre-installed) for screenshots.

**Spec:** `docs/superpowers/specs/2026-11-28-majlis-kesyukuran-rsvp-design.md`

## Global Constraints

- Language: Bahasa Melayu; mobile-first.
- Title: "Majlis Kesyukuran". Date: Sabtu, 5 Disember 2026, 11:00 pagi – 5:00 petang (MYT, UTC+8).
- Address: 19, Jalan Elektron U16/96A, Denai Alam, 40160 Shah Alam, Selangor.
- The word "akikah" (any case) and any mention of kambing/menu must not appear in any file under `kenduri/`.
- No build step, no external JS dependencies; Google Fonts allowed. Do not touch the existing root `index.html`.
- Map via Google Maps embed without API key (`https://www.google.com/maps?q=<encoded address>&output=embed`).
- `HOST_NAME` constant in `rsvp.js`; when empty, no host line is rendered.
- A "rumah baharu" notice (copy in spec) must appear in hero, lokasi section, beside the map, and in `#thanks`; the old house address must never be written.
- Form fields: nama, telefon, status (hadir / tidak hadir), dewasa, kanak-kanak, ucapan.

## Review Focus

- Guest chooses "tidak hadir": adult/child counts must be ignored and stored as 0.
- Phone typed with spaces, dashes or `+60` prefix: must be accepted and normalised.
- Double-tap on submit: only one row sent (button disabled, second call ignored).
- Network/script failure: guest sees a clear error and can retry; form data is kept.
- Ucapan beginning with `=`, `+`, `-` or `@`: must not become a spreadsheet formula (prefix with `'`).
- Very long name/ucapan or non-ASCII (Jawi, emoji): truncated safely / stored intact.
- Guest skims only the hero on a phone: the new-house notice must be visible without scrolling past the countdown.
- Page opened after 5 Dis 2026 11:00: countdown shows a "Terima kasih" state, not negative numbers.

## File Structure

- `kenduri/rsvp.js`: pure helpers `normalizePhone`, `validateRsvp`, `countdownParts`, `buildPayload`, plus browser wiring.
- `kenduri/rsvp.test.js`: Node tests for the helpers.
- `kenduri/index.html`: markup, CSS, loads `rsvp.js`.
- `kenduri/apps-script/Code.gs`: `doPost`, `sanitizeCell`, `buildRow`, summary.
- `kenduri/apps-script/Code.test.js`: Node test loading `Code.gs` helpers.
- `kenduri/README.md`: deploy steps (Sheet, Apps Script, Netlify).

---

### Task 1: Rsvp helpers

**Files:**
- Create: `kenduri/rsvp.js`, `kenduri/rsvp.test.js`

**Interfaces:**
- Produces (also `module.exports` when `module` is defined):
  - `normalizePhone(raw: string): string | null` → digits in Malaysian national form `01xxxxxxxx` (strip spaces, dashes, `+60`/`60` prefix → leading `0`); `null` if not 9–11 digits after normalising.
  - `validateRsvp(input: {nama, telefon, status, dewasa, kanak, ucapan}): {ok: boolean, errors: Record<string,string>}`
  - `buildPayload(input): {nama, telefon, status, dewasa, kanak, ucapan}` — trims, truncates nama to 80 and ucapan to 500 chars, zeroes counts when status is `tidak`.
  - `countdownParts(now: Date, target?: Date): {done: boolean, days, hours, minutes, seconds}`; default target `2026-12-05T11:00:00+08:00`.

- [ ] **Step 1: Write failing tests** in `rsvp.test.js` (`node:test`): `normalizePhone('+60 12-345 6789') === '0123456789'`, `normalizePhone('abc') === null`; `validateRsvp` rejects empty nama and bad phone, requires dewasa ≥ 1 when `hadir`, accepts `tidak` with no counts; `buildPayload({status:'tidak', dewasa:3, kanak:2,...})` returns `dewasa:0, kanak:0`; `countdownParts(new Date('2026-12-05T04:00:00Z'))` has `done:true` and `days:0`; `countdownParts(new Date('2026-12-04T03:00:00Z'))` is 1 day 0 hours.
- [ ] **Step 2: Run** `node --test kenduri/` — expected FAIL (module missing).
- [ ] **Step 3: Implement** the four functions in `kenduri/rsvp.js` (pure, no DOM access at top level).
- [ ] **Step 4: Run** `node --test kenduri/` — expected all PASS.
- [ ] **Step 5: Commit** `feat: rsvp helper functions`.

### Task 2: Apps Script receiver

**Files:**
- Create: `kenduri/apps-script/Code.gs`, `kenduri/apps-script/Code.test.js`

**Interfaces:**
- Produces in `Code.gs`:
  - `sanitizeCell(v: any): string` — string; if it starts with `=`, `+`, `-` or `@`, prefix `'`.
  - `buildRow(p: payload, now: Date): any[]` → `[now, nama, telefon, status, dewasa, kanak, dewasa+kanak, ucapan]`, all text through `sanitizeCell`.
  - `doPost(e)` — parses `e.postData.contents` as JSON, ignores payloads with non-empty `website` (honeypot), appends `buildRow` to the active sheet under a `LockService` lock, returns JSON `{ok:true}` or `{ok:false,error}`.
  - `setupSheet()` — writes the header row (`Masa, Nama, Telefon, Status, Dewasa, Kanak-kanak, Jumlah, Ucapan`) and a summary cell block with `SUMIF` formulas for total hadir.

- [ ] **Step 1: Write failing test** in `Code.test.js`: load `Code.gs` with `vm.runInNewContext`; assert `sanitizeCell('=1+1') === "'=1+1"`, `sanitizeCell('Salam')==='Salam'`, `buildRow({nama:'Ali',telefon:'0123456789',status:'hadir',dewasa:2,kanak:1,ucapan:'@x'}, d)[6] === 3` and `[7] === "'@x"`.
- [ ] **Step 2: Run** `node --test kenduri/apps-script/` — expect FAIL.
- [ ] **Step 3: Implement** the functions in `Code.gs`; Apps Script globals (`SpreadsheetApp`, `ContentService`, `LockService`) are only touched inside `doPost`/`setupSheet`, so helpers load in Node.
- [ ] **Step 4: Run** the test — expect PASS.
- [ ] **Step 5: Commit** `feat: apps script rsvp receiver`.

### Task 3: Page design (markup + CSS)

**Files:**
- Create: `kenduri/index.html`

**Interfaces:**
- Consumes: Task 1 helpers via `<script src="rsvp.js">`.
- Produces DOM ids used by Task 4: `#countdown` (children `[data-unit=days|hours|minutes|seconds]`), `#host-line`, `#rsvp-form`, inputs named `nama`, `telefon`, `status` (radios `hadir`/`tidak`), `dewasa`, `kanak`, `ucapan`, hidden honeypot `website`, `#counts` (wrapper hidden when `tidak`), `#submit-btn`, `#form-error`, `#thanks` (hidden until success), `#add-calendar`, `.new-house-banner` (repeated in hero, lokasi, map and `#thanks`), `#waze-btn`, `#gmaps-btn` (hrefs set from `MAP_URL`/`WAZE_URL` constants).

- [ ] **Step 1: Build sections** per spec: hero (title, tarikh, countdown, `.new-house-banner` notice), butiran (masa, lokasi), peta (iframe + "Buka di Google Maps" + "Waze" buttons), borang RSVP, `#thanks` panel. Palette: cream background, sage/olive green, gold accents; serif display font + clean sans body; subtle geometric pattern; soft entrance animations honoring `prefers-reduced-motion`.
- [ ] **Step 2: "Tambah ke Kalendar"** — Google Calendar template link with title, `20261205T110000/20261205T170000` in `ctz=Asia/Kuala_Lumpur`, and location.
- [ ] **Step 3: Verify** with Playwright: screenshots at 390×844 and 1280×800 (`deviceScaleFactor: 2`) saved to the scratchpad; confirm no horizontal scroll at 390px and that `grep -ril akikah kenduri/` returns nothing, and that `grep -c 'rumah baharu' kenduri/index.html` ≥ 4.
- [ ] **Step 4: Commit** `feat: majlis kesyukuran page design`.

### Task 4: Form wiring

**Files:**
- Modify: `kenduri/rsvp.js` (browser wiring section), `kenduri/index.html` (set script URL constant)

**Interfaces:**
- Consumes: Task 1 helpers, Task 3 DOM ids.
- Produces: `SCRIPT_URL` constant (placeholder until Task 5); `HOST_NAME` constant.

- [ ] **Step 1: Wire** countdown (1 s tick, `done` → "Terima kasih kerana meraikan bersama kami" state), show/hide `#counts` on status change, validation errors inline in BM, submit via `fetch(SCRIPT_URL, {method:'POST', mode:'no-cors', headers:{'Content-Type':'text/plain'}, body: JSON.stringify(payload)})`, button disabled while pending, show `#thanks` on success, `#form-error` with retry on failure (form values retained).
- [ ] **Step 2: Verify with Playwright** using a stubbed route for `SCRIPT_URL`: valid hadir submission sends exactly one request with `dewasa/kanak` numbers; double-click sends one request; "tidak hadir" sends zeros; aborted route shows `#form-error` and keeps typed values.
- [ ] **Step 3: Commit** `feat: wire rsvp form`.

### Task 5: Sheet, deploy guide, hosting

**Files:**
- Create: `kenduri/README.md`

- [ ] **Step 1: Create the Google Sheet** "RSVP Majlis Kesyukuran" in the user's Drive via the Google Sheets/Drive connector with the header row and summary formulas matching `setupSheet()`; report its link.
- [ ] **Step 2: Write `README.md`** (BM): open Sheet → Extensions → Apps Script → paste `Code.gs` → Deploy → Web app (Execute as: Me, Access: Anyone) → copy URL → paste into `SCRIPT_URL`.
- [ ] **Step 3: After the user supplies the URL**, set `SCRIPT_URL`, do one real test submission, confirm the row in the Sheet, then delete the test row.
- [ ] **Step 4: Deploy `kenduri/`** to Netlify (connector) and hand the public link to the user; commit and push to `claude/charming-galileo-mu7x9r`.
