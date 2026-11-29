# RELEASE BLOCKERS & LAUNCH GATE — MAYDAN 6V6

**Current Verdict:** **`C. READY FOR CLOSED BETA`** (Not yet cleared for Public Launch until external environment verifications `BLK-01` and `BLK-02` below pass).

---

## 1. Release Blockers (Must Complete Before Public Launch)

| ID | Severity | Title | Status | Root Cause / Why It Blocks Public Launch | Exact Action Required Before Public Launch |
|---|---|---|---|---|---|
| **BLK-01** | **HIGH (Env Blocker)** | Firestore Security Rules Emulator Suite Not Executed (`npm run test:rules`) | **BLOCKED** | Container lacks a Java runtime (`java: not found`), causing `@firebase/rules-unit-testing` to fail (`TypeError: fetch failed`). While `firestore.rules` passed static review and ESLint, 42 operational emulator tests (including cross-tenant IDOR and the 1,000-CEL-expression budget test on 25-key `members`) remain unexecuted at runtime. | Run in GitHub Actions or local machine with Java 17+ & Firebase CLI:<br>`firebase emulators:exec --only firestore "npm run test:rules"`<br>Confirm **42 / 42** pass before deploying `firestore.rules` to production. |
| **BLK-02** | **HIGH (Manual E2E)** | Live Google OAuth + Multi-Account Real Firestore Smoke Test | **NOT TESTED** | Interactive Google Sign-In popup/redirect (`signInWithPopup` / `signInWithRedirect`) and live read/write verification against Firestore DB `ai-studio-maydan6v6-1ffadd67-9231-48e6-8c5b-bf975f936810` cannot be executed inside the headless container. | Before opening public registration, test with 2 real Google accounts on staging/preview URL:<br>1) Verified sign-in & team creation<br>2) Invite code / QR join + approval<br>3) Founder vs Member `/private/*` isolation<br>4) Logout + Account deletion flow. |

---

## 2. Resolved Defects During This Audit (No Longer Blocking)

- **`AUD-01` (Fixed)**: Added `maydan_scout_draft_progress_v1_`, `maydan_read_notifs_`, `maydan_football_library_`, and `maydan_tunnel_entrance_played_` to logout storage scrubbing (`src/localCachePrivacy.ts` & `index.html`).
- **`AUD-02` (Fixed)**: Passed `selfOvr`, `performanceOvr`, and `matchesCount` cleanly to `appendPlayerRatingHistory` on manual 360-pt card save (`index.html`).
- **`AUD-03` (Fixed)**: Enforced explicit `.limit(500)` / `.limit(200)` bounds on all `getDocs()` queries in `exportLegacyTeamBackupJson`, `runLegacyToMultiMigration`, `verifyLegacyToMultiMigration`, and `wipeTeamCollections` (`src/backend.ts`).

---

## 3. Post-Beta / Non-Blocking Hardening Backlog (`LOW` / `ADVISORY`)

1. **CSP `script-src` Hardening**: Migrate the remaining inline `<script>` inside `index.html` into a bundled TypeScript module so `'unsafe-inline'` can be removed from `script-src` in `public/_headers`.
2. **Firebase App Check Enforcement**: Configure `VITE_RECAPTCHA_SITE_KEY` in Cloudflare Pages environment variables when scaling beyond Closed Beta so App Check activates (`appCheckStatus.state === 'active'`).
3. **Trusted-Device Persistent Cache Guidance for 10+ Teams**: Encourage regular single-owner players on personal phones to enable persistent local cache if team activity exceeds 5 opens/day across 150+ users on Spark free tier.
