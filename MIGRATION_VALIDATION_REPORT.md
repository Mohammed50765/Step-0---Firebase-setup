# MIGRATION VALIDATION REPORT — MAYDAN 6V6

**Scope:** Legacy Single-Team Schema (`players`, `readiness`, `injuries`, `attendance`, `matches`, `reports`, `tactics`, `suggestions`, `adminRatings`, `pitchSessions`, `pitchPayments`) -> Cloud Multi-Team Schema (`/teams/{teamId}/...` + `/teams/{teamId}/members/{uid}/private/*`).  
**Files Audited:** `src/multiTeamEngine.ts`, `src/multiTeamEngine.test.ts`, `src/backend.ts` (`exportLegacyTeamBackupJson`, `runLegacyToMultiMigration`, `verifyLegacyToMultiMigration`, `confirmSwitchToMigratedTeam`, `transferTeamFounder`), `src/localCachePrivacy.ts`.

---

## 1. Migration Pipeline Architecture & Safeguards

1. **Mandatory Pre-Migration JSON Backup (`exportLegacyTeamBackupJson`)**
   - Requires `isPlatformOwner` and verifies `backupConfirmedAtMs > 0` before `runLegacyToMultiMigration` proceeds.
   - **Audit Fix (`AUD-03`)**: Enforced `limit(500)` on all 9 legacy collection reads in `exportLegacyTeamBackupJson`, `runLegacyToMultiMigration`, and `verifyLegacyToMultiMigration` (and `limit(200)` on target members + `/private/*` subcollections), eliminating unbounded `getDocs()` scans.

2. **Public / Private Data Split (`splitPlayerPublicAndPrivate`)**
   - Strips all health/readiness/injury/PIN fields (`sleep`, `fatigue`, `mood`, `injury`, `severity`, `expectedReturn`, `pin`, etc.) from public `teams/{tid}/members/{uid}` docs (`findForbiddenPublicHealthFields` verified `[]`).
   - Moves readiness & injury history into isolated `/teams/{tid}/members/{uid}/private/{docId}` documents accessible only to the member and founder.

3. **Consolidated Attendance Grouping (`groupLegacyAttendanceByMatchKey`)**
   - Collapses legacy per-player attendance rows into 1 document per `matchKey` (`responses.{uid}`), normalized to Arabic status tokens (`جاي`, `محتمل`, `معتذر`) and losslessly reversible via `flattenConsolidatedAttendanceDocs()`.

4. **Checkpointed Idempotent Batch Execution (`chunkItemsForBatch`)**
   - Uses `MIGRATION_BATCH_WRITE_LIMIT <= 400` chunks (verified with an 850-item `[400, 400, 50]` unit test) below Firestore's 500-op hard batch limit.
   - Persists section checkpoints (`team` -> `members` -> `tactics_attendance` -> `history`) in `localStorage` so interrupted runs resume cleanly onto the same `targetTeamId` without overwriting completed sections.
   - Sanitizes team logos against the 50 KB (`MAX_TEAM_LOGO_CHARS`) limit before writing to `/teams/{tid}`.

5. **Post-Migration Count Parity Verification (`verifyLegacyToMultiMigration`)**
   - Compares exact source vs target counts across 7 dimensions (`members`, `privateRecords`, `matches`, `reports`, `attendanceDocs`, `tactics`, `suggestions`). Any mismatch flags `report.ok = false` and lists the exact mismatched collections before allowing `confirmSwitchToMigratedTeam()`.

6. **Founder Leadership Transfer & Registry Sync (`transferTeamFounder`, `backend.ts:735-756`)**
   - On login/session reconciliation (`resolveMultiTeamSession`), `ownedTeamIds` on `users/{uid}` is reconciled against `teams/{tid}.founderUid` so users receiving founder transfer never get locked out of quota/ownership actions.

---

## 2. Spark Plan Capacity & Daily/Monthly Quota Projection

- **Spark Free Tier Baseline**: `50,000` reads/day (`1,500,000`/month), `20,000` writes/day (`600,000`/month).
- **Per-Session Budget (`src/quotaMonitor.ts`)**: `~28` initial open reads + `~12` tab-switch reads + `~6` live updates = `~46 reads/open` (shared-device `memoryLocalCache()` worst case).

| Scale Scenario (15 Players / Team) | Opens / Player / Day | Est. Daily Reads | % of Spark 50k/day | Est. Monthly Reads | Est. Daily Writes | Verdict |
|---|---|---|---|---|---|---|
| **5 Teams (75 players)** | 3 opens/day | **10,350** | **20.7%** | ~310,500 | ~225 (1.1%) | **SAFE** |
| **5 Teams (75 players)** | 5 opens/day | **17,250** | **34.5%** | ~517,500 | ~375 (1.9%) | **SAFE** |
| **10 Teams (150 players)** | 3 opens/day | **20,700** | **41.4%** | ~621,000 | ~450 (2.3%) | **SAFE** |
| **10 Teams (150 players)** | 5 opens/day | **34,500** | **69.0%** | ~1,035,000 | ~750 (3.8%) | **WARN (Near 70% alert)** |
| **10 Teams (Match-Night Burst)** | 8 opens/day (`memoryLocalCache`) | **55,200** | **110.4%** | — | ~1,200 (6.0%) | **RISK — Mitigated when trusted devices enable persistent cache (~24k reads/day) & quotaMonitor 70%/100% fallback** |

*Note*: Static code/unit validation of migration helpers passed (`243/243` tests); live end-to-end Firestore migration execution against an actual seeded legacy Firebase project was **NOT TESTED** in this read-only audit container.
