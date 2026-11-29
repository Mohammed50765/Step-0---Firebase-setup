# DATA INTEGRITY & DOMAIN INVARIANTS REPORT — MAYDAN 6V6

**Target:** `Mohammed50765/Step-0---Firebase-setup` (`main`)

---

## 1. Player Rating Engine (`src/ratingEngine.ts`, `src/playerDnaScout.ts`, `index.html`)

| Invariant | Implementation & Server Guard | Verification Status |
|---|---|---|
| **Production `stats6` Bounds & Budget** | `STAT6_MIN = 40`, `STAT6_MAX = 85`, `CREATION_BUDGET = 360` enforced in `src/ratingEngine.ts`, `src/backend.ts` (`sanitizeStats6`), and `firestore.rules:301-320` (`isValidStat6Val`, `isValidStats6Map`). | **PASS** (Unit tested + Rules verified statically) |
| **3-Layer OVR Separation & Single-Match Swing Cap** | Self-Layer OVR (`stats6` weighted by position role) remains invariant across matches; Performance Layer blends verified matches (diminishing window + optional Captain rating); single-match OVR swing capped (`<= +1`). Training XP never inflates OVR (`TRAINING_ISOLATION_NOTE`). | **PASS** (`src/ratingEngine.test.ts` passed) |
| **Rating History Snapshot Accuracy (`AUD-02` Fixed)** | Manual card edits in `index.html:15109-15116` previously omitted `selfOvr`, `performanceOvr`, and `matchesCount` (falling back to `selfOvr: 60`). Fixed to pass `afterR.selfLayerOvr`, `afterR.performanceLayerOvr`, `afterR.windowMatchesUsed`. | **PASS** (Fixed + new unit test in `src/ratingEngine.test.ts`) |
| **Player DNA Scout Draft (`9` Tactical Questions)** | `src/playerDnaScout.ts` deterministically maps 8 6v6 positions, 23 tactical roles, 9 scenario answers, and 6-axis playstyle weights into valid `stats6` summing strictly to `360` with each stat in `40..85`. Draft progress in `localStorage` is now cleanly purged on sign-out. | **PASS** (`src/playerDnaScout.test.ts` passed) |

---

## 2. Demo Legends Isolation (`src/demoShowcase.ts`)

- **Team Showcase**: `"ميدان ليجندز (استعراضي)"` / `"MAYDAN Legends (Demo)"` featuring 8 legends (Neuer #1, Ramos #4, Kroos #8, Messi #10, Yamal #19, Ronaldo #7, Mbappé #9, Maldini #3) with authentic FIFA-style `87`–`93` OVR ratings.
- **Isolation Guarantee**: `resolveDemoShowcaseRating(player, { isFirebaseMode, isGoogleStandardMode })` strictly returns `null` whenever `isFirebaseMode || isGoogleStandardMode || !player?.isDemoShowcase`.
- **Clean Cloud Workspace Guarantee**: Authenticated Google/Firebase users initialize via `buildCleanWorkspaceBaseDB()`, never `seedDB()`. Zero Demo showcase ratings can ever be written to Firestore.

---

## 3. Tactical Studio & Formations (`src/tacticsData.ts`, `src/tacticsIdentities*.ts`, `src/tacticsStudio.ts`)

| Game Format | Supported Formation IDs (Verified Parity with `firestore.rules:962-967`) | Coach Identities |
|---|---|---|
| **5v5** | `1-2-1`, `2-1-1`, `1-1-2` | Verified across `tacticsIdentitiesSmallSided.ts` |
| **6v6** | `2-2-1`, `1-2-2`, `3-1-1`, `2-1-2`, `1-3-1`, `2-2-1-diamond` | 10 Coach Philosophies across `6v6`, `7v7`, `11v11` |
| **7v7** | `2-3-1`, `3-2-1`, `2-2-2` | Verified cleanly |
| **11v11** | `4-3-3`, `4-4-2`, `4-2-3-1` | Verified cleanly |

- All 15 formation IDs in `src/tacticsData.ts` match the `validFormations()` allowlist in `firestore.rules:962-967`.

---

## 4. Team Multiplayer, Voting, Attendance, Pitch Split & Injuries

- **Attendance Consolidation (`src/multiTeamEngine.ts`)**: Legacy per-row attendance documents group deterministically into 1 document per `matchKey` (`responses.{uid}` map), reducing Firestore reads and preserving backward compatibility via `flattenConsolidatedAttendanceDocs()`.
- **Lineup Voting & Post-Match Reports (`src/votingEngine.ts`, `src/preMatchHub.ts`)**:
  - Secret 20s voting blocks self-votes, enforces 50% quorum, and uses Trimmed Mean (`votingEngine.test.ts`).
  - Match reports enforce 45-minute cooldown, realistic caps (`goals <= 15`, `assists <= 15`), and block self-confirmation (`preMatchHub.test.ts`).
- **Flexible Pitch Split (`src/preMatchHub.ts`)**: Zero hardcoded pitch cost defaults; exact share division checked in `preMatchHub.test.ts`.
- **Injury & Readiness Privacy (`src/injuryLibrary.ts`, `src/multiTeamEngine.ts`)**:
  - Public member docs allow zero health/injury/readiness/PIN keys (`findForbiddenPublicHealthFields`).
  - `normalizeAppAvailableStatus()` cleanly round-trips `'غير متاح' <-> 'unavailable'` and `'متاح' <-> 'available'` so injured players show unavailable status and recovery controls accurately.
  - All 9 injury guides include non-diagnostic disclaimers, red-flag warnings, and zero medication dosages (`injuryLibrary.test.ts`).
