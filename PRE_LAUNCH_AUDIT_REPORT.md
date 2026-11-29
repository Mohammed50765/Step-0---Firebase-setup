# MAYDAN 6V6 — MASTER PRE-LAUNCH AUDIT REPORT

**Audit Target:** `Mohammed50765/Step-0---Firebase-setup` (`main`) | Firestore DB: `ai-studio-maydan6v6-1ffadd67-9231-48e6-8c5b-bf975f936810` | Support: `ammarfara210@gmail.com`  
**Audit Date:** 2026-11-28  
**Audit Posture:** Independent Red-Team / Security / Data-Integrity / QA / Reliability / Release Engineering Review (Read-only against Production Firebase; zero commits, pushes, or deployments performed).

---

## 1. Executive Summary & Overall Release Gate

**RELEASE GATE VERDICT: `C. READY FOR CLOSED BETA` (Conditional — Blocked for Public Launch until external Java Emulator Rules Run & Live Google OAuth Multi-Account Test Pass)**

The MAYDAN 6v6 codebase demonstrates mature multi-tenant engineering, strict default-deny `firestore.rules`, strong XSS escaping/sanitization, zero npm supply-chain vulnerabilities (`bun audit`: 0 across 288 packages), and clean separation between local Demo Mode (`MAYDAN Legends (Demo)`) and authenticated Cloud Multi-Team workspaces.

During this independent pre-launch audit, **3 concrete defects** were discovered and fixed surgically with regression tests, and **2 external environment blockers** (`npm run test:rules` requiring Java 17+ for the Firestore Emulator; live Google OAuth multi-user E2E in browser) were documented honestly as `BLOCKED` / `NOT TESTED` rather than masked.

| Audit Dimension | Status | Summary |
|---|---|---|
| TypeScript / Lint / Build | **PASS** | `npm run typecheck` (0 err), `npm run lint` (0 err), `npm run build` (5.54s, 0 source maps, `dist/_headers` verified) |
| Unit & Regression Tests | **PASS** | `npm test`: **243 / 243 passed** (including new logout scrub, rating history, and static query-bound tests) |
| Dependency Security (`bun audit`) | **PASS** | **0 vulnerabilities** across 288 audited packages |
| Firestore Rules Emulator Suite (`npm run test:rules`) | **BLOCKED** | Fails at emulator connection (`java: not found` in container; 42 tests exist in `firestore.rules.test.ts` and typecheck cleanly) |
| Static Rules Audit (`firestore.rules`) | **PASS (Static)** | Strict `isVerifiedUser()`, team isolation, `/private/*` boundary, `stats6` (`40..85`, sum `360`), `affectedKeys().hasOnly(...)` verified; 1 structural risk noted (`isValidMultiTeamMember` CEL size near 1,000-expr limit) |
| Live Browser E2E (Demo & Core UI) | **PASS** | Zero console/page errors, zero HTTP >=400, 0px overflow across `360x780`, `390x844`, `412x915`, `1440x900`; all 8 Demo Legends, Royal Crystal Shield, Tactics Studio, Injuries, Readiness, Library, Data Saver, and Logout Scrub verified |
| Live Google OAuth & Cloud Multi-User E2E | **NOT TESTED** | Interactive Google Sign-In popup/redirect & live Firestore rules against `ai-studio-maydan6v6-...` cannot run in headless container |
| Spark Quota Readiness | **PASS (5–10 Teams)** | 5 teams × 15 players = ~10,350 reads/day (20.7% Spark); 10 teams × 15 players = ~20,700 reads/day (41.4% Spark); match-day bursts guarded with `quotaMonitor.ts` + Data Saver + pagination |

---

## 2. Defects Found & Remediated During This Audit

| ID | Severity | Area | Finding & Impact | Fix & Regression Test |
|---|---|---|---|---|
| **AUD-01** | **MEDIUM** | Shared-Device Privacy (`src/localCachePrivacy.ts`, `index.html`) | Prefix mismatches left `maydan_scout_draft_progress_v1_<id>`, `maydan_read_notifs_v1`, `maydan_football_library_overrides_v1`, and `maydan_tunnel_entrance_played_v2` in `localStorage` after sign-out. | Updated `USER_SCOPED_STORAGE_PREFIXES`, `STORAGE_POLICY_CLASSIFICATION`, and `index.html` fallback sweep; verified via new unit test (`src/localCachePrivacy.test.ts`) + live Chromium logout test. |
| **AUD-02** | **LOW-MED** | Rating History Data Integrity (`index.html:15109`) | Manual 360-pt card save passed `baseOvr` (ignored) instead of `selfOvr`, `performanceOvr`, `matchesCount`, causing history rows to record `selfOvr: 60` and `matchesCount: 0`. | Updated `appendPlayerRatingHistory` call to pass `afterR.selfLayerOvr`, `afterR.performanceLayerOvr`, and `afterR.windowMatchesUsed`; added test in `src/ratingEngine.test.ts`. |
| **AUD-03** | **MEDIUM** | Unbounded Firestore Queries (`src/backend.ts`) | `exportLegacyTeamBackupJson`, `runLegacyToMultiMigration`, `verifyLegacyToMultiMigration`, and `wipeTeamCollections` called `getDocs(...)` without `.limit(...)`. | Enforced `.limit(500)` (team collections) and `.limit(200)` (members & `/private/*`); added static assertion in `src/multiTeamEngine.test.ts`. |

---

## 3. Residual Advisories & Accepted Trade-offs

1. **`script-src 'unsafe-inline'` in `public/_headers` CSP**: Required currently because the main application script resides inline in `index.html`. Long-term hardening recommends moving the inline script into a bundled TS entrypoint (`/src/main.ts`) and removing `'unsafe-inline'` from `script-src`.
2. **Legacy-to-Multi Migration Verifier N+1 Loop (`src/backend.ts:5779`)**: Reads `members` (`limit(200)`) and sequentially queries each member's `/private` (`limit(200)`). Acceptable for owner-only one-time migration (`<= 201` reads for a full squad), not called at runtime.
3. **Unscoped Local Studio / Library / GTO Keys (`maydan_tactics_studio_v1`, `maydan_football_library_overrides_v1`, `maydan_gto_duel_history_v1`, `maydan_rating_meta_v1`)**: Strictly scrubbed on logout (`scrubAllAccountLocalCaches`), preventing cross-user leak on shared devices, though `tacticalRoleId` / `scoutProfile` metadata beyond Firestore-synced `stats6`/`roleOverride`/`primaryPos`/`secondaryPos` stays device-local unless persisted cleanly under CEL budget.
4. **Java Runtime Requirement for Rules Testing**: `firestore.rules.test.ts` (42 tests) is complete and typechecks, but requires Java 17+ to launch the local Firebase Firestore Emulator (`firebase emulators:exec --only firestore "npm run test:rules"`).

---

## 4. Index of Supporting Audit Reports

- `SECURITY_PENETRATION_REPORT.md` — Detailed white-box attack surface review (Rules, Auth/IDOR, XSS/CSP, SW, Demo isolation, Secrets, Supply Chain).
- `DATA_INTEGRITY_REPORT.md` — Ratings (360-pt budget / `40..85` cap / 3-layer OVR / history), Demo Legends isolation, Formations (`5v5`/`6v6`/`7v7`/`11v11`), Attendance, Voting, Pitch Split, Injuries.
- `MIGRATION_VALIDATION_REPORT.md` — Legacy-to-Multi migration pipeline, schema validation, count parity, checkpoint resume, rollback/backup bounds, and founder transfer safety.
- `E2E_TEST_MATRIX.md` — Complete E2E verification matrix (automated Chromium desktop + mobile checks, functional journeys, and explicit `NOT TESTED` / `BLOCKED` boundaries).
- `RELEASE_BLOCKERS.md` — Prioritized Go / No-Go blockers (`BLOCKER` vs `MEDIUM` vs `LOW`) with exact remediation commands before Public Launch.
- `PRE_LAUNCH_EXECUTION_LOG.md` — Chronological log of all commands, builds, audits, fixes, and browser checks executed during this audit.
