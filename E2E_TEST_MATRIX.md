# E2E TEST MATRIX — MAYDAN 6V6

**Browser Under Test:** Headless Chromium (`/ms-playwright/chrome-headless-shell`) against `http://localhost:3000` (post-fix build).  
**Viewports Tested:** `360x780`, `390x844`, `412x915`, `1440x900`.

---

## 1. Automated & Live Browser Test Matrix

| Flow / Surface | Verification Method | Expected Result | Observed Result | Status |
|---|---|---|---|---|
| **Login Screen & Language Toggle (AR/EN)** | Chromium E2E | Renders crest (`/assets/midan-crest.webp`), switches title to `"MIDAN 6v6 Squad"` and back to Arabic | Title switched cleanly; 0 console errors; 0 failed asset loads | **PASS** |
| **Privacy Policy, Terms & Support Modal** | Chromium E2E | Opens modal, shows `/private/*` disclosure and `mailto:ammarfara210@gmail.com` | Verified `privacyEmail === "ammarfara210@gmail.com"` | **PASS** |
| **Demo Showcase Entry (`MAYDAN Legends`)** | Chromium E2E | Loads `"ميدان ليجندز (استعراضي)"` with all 8 legends (Neuer, Ramos, Kroos, Messi, Yamal, Ronaldo, Mbappé, Maldini) | Team title matched; all 8 Arabic names confirmed in `#tab-fifa` | **PASS** |
| **Royal Crystal Shield Card & Scout Launch** | Chromium E2E + Screenshot | Shield SVG (`5` SVGs in tab), `#btnExportCardPng`, `#btnOpenScoutDraft` visible | Rendered cleanly (`e2e-card.png`); zero visual clipping | **PASS** |
| **Tactics Studio & Fullscreen Landscape** | Chromium E2E + Screenshot | Pitch SVG + coach identities + 5 Tactical Lab modules (`36` SVGs); enter & exit fullscreen (`#btnTacProBack`) | `fullscreenOk === true`; mobile + desktop pitch crisp (`e2e-tactics.png`, `e2e-mobile.png`) | **PASS** |
| **Live Match & Stats Tabs** | Chromium E2E | Tabs switch cleanly without uncaught errors | `liveTabVisible === 1`, `statsTabVisible === 1` | **PASS** |
| **More Sheet -> Injuries (`tab-injuries`)** | Chromium E2E | Opens Injuries tab and shows privacy disclosure | `injVisible === 1`, `injPrivacyNotice === true` | **PASS** |
| **More Sheet -> Readiness (`tab-ready`)** | Chromium E2E | Opens Readiness & Pre-Match Hub tab | `readyVisible === 1` | **PASS** |
| **More Sheet -> Football Library (`tab-library`)** | Chromium E2E | Opens Football Library tab | `libraryVisible === 1` | **PASS** |
| **Data Saver Mode (`#btnDataSaver`)** | Chromium E2E | Toggles `body.data-saver` on and off cleanly | `dataSaverOn === true` | **PASS** |
| **Responsive Layout (4 Viewports)** | Chromium E2E | `document.documentElement.scrollWidth <= window.innerWidth` on `360x780`, `390x844`, `412x915`, `1440x900` | `0px` horizontal overflow across all 4 viewports | **PASS** |
| **Logout & Shared-Device Storage Scrub (`AUD-01`)** | Chromium E2E + Unit Test | Purges `maydan_scout_draft_progress_v1_*`, `maydan_read_notifs_v1`, `maydan_football_library_overrides_v1`, `maydan_tunnel_entrance_played_v2`, `six_aside_demo_local_v3`, `maydan_rating_meta_v1`; keeps `maydan_lang` | All sensitive keys `=== null` post-logout; `maydan_lang === "ar"`; only login tunnel animation guard `maydan_tunnel_entrance_played_v2` in `sessionStorage` on re-rendered login page | **PASS** |
| **Console / Page Errors & HTTP >= 400** | Chromium E2E | `0` console errors, `0` uncaught `pageerror`, `0` HTTP `>= 400` asset failures | `consoleErrors: []`, `failedRequests: []` | **PASS** |
| **Unit & Integration Test Suite (`npm test`)** | `node --test` / `tsx` | All domain, rating, security, privacy, voting, tactics, demo, query-bound suites pass | **243 / 243 passed** (`0` failures) | **PASS** |
| **Firestore Emulator Security Rules (`npm run test:rules`)** | `@firebase/rules-unit-testing` | Execute all 42 rule & IDOR tests in `firestore.rules.test.ts` | Fails at `loadFirestoreRules` (`TypeError: fetch failed` — `java: not found` in container) | **BLOCKED** |
| **Google OAuth Popup/Redirect & Live Multi-Account Cloud Sync** | Real Browser Session | Sign in with 2 Google accounts against `ai-studio-maydan6v6-...`, create/join team, verify live Firestore sync & cross-user `/private/*` block | Not runnable in headless offline audit container | **NOT TESTED** |
| **Live Legacy -> Multi Migration Execution** | Real Firestore Project | Execute `exportLegacyTeamBackupJson` -> `runLegacyToMultiMigration` -> `verifyLegacyToMultiMigration` on live data | Verified statically + via pure helper unit tests only | **NOT TESTED** |
