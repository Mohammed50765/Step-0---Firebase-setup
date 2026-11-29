# SECURITY & PENETRATION TEST REPORT — MAYDAN 6V6

**Target:** `Mohammed50765/Step-0---Firebase-setup` (`main`) | Firestore DB: `ai-studio-maydan6v6-1ffadd67-9231-48e6-8c5b-bf975f936810`  
**Methodology:** White-box source & rules penetration review, static sink/header/dependency analysis, and live browser session verification. Production Firestore was **never** probed or mutated.

---

## 1. Attack Surface Matrix

| Surface | Verdict | Key Controls & Findings |
|---|---|---|
| **1. Firestore Security Rules (`firestore.rules`)** | **PASS (Static) / Emulator `BLOCKED`** | Catch-all `match /{document=**} { allow read, write: if false; }` (`firestore.rules:2525-2528`); `isVerifiedUser()` (`request.auth != null && request.auth.token.email_verified == true`); strict per-team isolation (`isMultiMember`, `isMultiFounder`, `isMultiOrganizer`); `/private/*` isolated to self + founder (`allow create` enforces `isMultiTeamActive`); `stats6` server-enforced (`40..85`, sum `360`); atomic `memberCount` invariants (`-1` on leave/kick, `+1` on join) and active-team deletion protections on `users/{uid}`. |
| **2. Authentication, OAuth, Session & Privacy** | **PASS (with AUD-01 fixed)** | Default Auth persistence = `browserSessionPersistence`; default Firestore cache = `memoryLocalCache()`; snapshots default to `sessionStorage`; App Check (`ReCaptchaV3Provider`) safely optional until `VITE_RECAPTCHA_SITE_KEY` is configured. **Fixed (`AUD-01`)**: `maydan_scout_draft_progress_v1_`, `maydan_read_notifs_`, `maydan_football_library_`, `maydan_tunnel_entrance_played_` now scrub cleanly on `signOut()`. |
| **3. XSS, DOM Injection & URL Spoofing** | **PASS** | Zero `eval`, `new Function`, `document.write`, or `dangerouslySetInnerHTML`. All `innerHTML` templates escape untrusted text via `esc()` / `escapeHtml()`. Images validated strictly via `sanitizeImageDataUrl` (`image/jpeg|png|webp` base64 only — SVG data URIs rejected in user avatars/logos). URLs (`readLiveLocationJoinCode`, `invitations.ts`) strictly validate `[A-Z0-9-]` join codes (`6..24` chars) and `https://` source links. |
| **4. HTTP Security Headers & CSP (`public/_headers`)** | **PASS (with 1 advisory)** | `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Strict-Transport-Security: max-age=31536000; includeSubDomains`, `Permissions-Policy: camera=(self), microphone=(), geolocation=()`, `frame-ancestors 'none'`, `object-src 'none'`, `img-src 'self' data: blob: https://*.googleusercontent.com`, `font-src 'self' data:`. Emitted to `dist/_headers` byte-identical. *Advisory*: `script-src` currently retains `'unsafe-inline'` due to inline app script in `index.html`. |
| **5. Service Worker & Cache Poisoning (`public/sw.js`)** | **PASS** | Bypass rules strictly skip Firebase Auth/Firestore/AppCheck, Google OAuth, `POST`/non-GET, audio/Range requests, and `?join=`/`?code=` URLs. Navigation uses network-first with `cache: 'no-store'` and offline HTML fallback. Logout dispatches `CLEAR_ALL_CACHES` deleting versioned runtime caches. All `STATIC_ASSETS` (including `/assets/midan-crest.webp` and `/icon.svg`) confirmed present in `public/`. |
| **6. Demo Isolation & Secrets Hygiene** | **PASS** | `MAYDAN Legends (Demo)` (`87`–`93` OVR) is blocked from activating whenever `isFirebaseMode || isGoogleStandardMode` (`src/demoShowcase.ts:681-720`). Zero secret keys or service-account credentials in repo; `.env.example` contains only empty `VITE_RECAPTCHA_SITE_KEY=`. `dist/` contains `0` `.map` source map files. |
| **7. Supply Chain (`package.json`, `bun.lock`)** | **PASS** | `bun audit`: **0 vulnerabilities** across 288 packages (`@grpc/grpc-js` pinned via overrides to `>=1.14.5`). |

---

## 2. Detailed Red-Team Exploit Scenarios Tested (Code & Rules Review)

### Scenario A — Cross-Team Read / IDOR on Roster & Private Medical Logs
- **Attempt**: Authenticated verified user `Attacker (uid_a, member of team_1)` attempts `get` or `list` on `/teams/team_2/members/*` or `/teams/team_2/members/uid_victim/private/*`.
- **Control (`firestore.rules:1849-1927`, `1935-1944`)**: `isMultiMember('team_2')` requires `exists(/databases/$(database)/documents/teams/team_2/members/$(request.auth.uid))` and matching `teamIds`. `/private/*` additionally restricts reads/writes strictly to `memberId == request.auth.uid || isMultiFounder('team_2')`, excluding even `organizer` teammates.
- **Outcome**: **MITIGATED IN RULES** (Static review; runtime emulator confirmation `BLOCKED` by missing Java).

### Scenario B — Privilege Escalation & Role Self-Promotion
- **Attempt**: Normal member (`role: 'member'`) tries `updateDoc` on `/teams/{tid}/members/{myUid}` setting `role: 'founder'` or `role: 'organizer'`, or tries mutating `/teams/{tid}` `organizerUids`/`founderUid`.
- **Control (`firestore.rules:1887-1906`, `1785-1840`)**: `canUpdateMultiMember` freezes `role` (`incoming().role == existing().role`), freezes `uid`, `teamId`, `joinedAt`, and rejects any change to restricted fields unless `isMultiFounder(teamId)` via explicit founder transfer rules.
- **Outcome**: **MITIGATED IN RULES**.

### Scenario C — Fake Elite Stats Injection (Demo 87–93 Leakage into Production)
- **Attempt**: Client tries submitting `{ stats6: { PAC: 95, SHO: 95, DRI: 95, PAS: 95, DEF: 95, PHY: 95 } }` (OVR ~95, sum 570) to Firestore `/teams/{tid}/members/{uid}` or `/players/{uid}`.
- **Control (`firestore.rules:301-320`, `537`, `1558`; `src/demoShowcase.ts:681`)**: Client showcase override explicitly returns `null` when `isFirebaseMode || isGoogleStandardMode`. Server-side rules independently enforce `isValidStat6Val` (`40 <= val <= 85`) and exact sum `== 360` across all 6 attributes on both create and update.
- **Outcome**: **MITIGATED BOTH CLIENT & SERVER**.

### Scenario D — Shared-Device Post-Logout Data Residue (Confirmed & Fixed)
- **Attempt**: User signs out of Demo or Google session on a shared device after opening Scout Draft wizard, reading notifications, saving custom library items, or viewing tunnel animation.
- **Pre-Fix Result**: `maydan_scout_draft_progress_v1_*`, `maydan_read_notifs_v1`, `maydan_football_library_overrides_v1`, and `maydan_tunnel_entrance_played_v2` remained readable in `localStorage`.
- **Post-Fix Result**: Updated `src/localCachePrivacy.ts` + `index.html:10798-10812`; verified via unit test and live headless Chromium logout E2E that all 4 keys return `null` post-logout.
- **Outcome**: **FIXED & VERIFIED**.

### Scenario E — Soft-Deleted Team Lockout & Orphan Account Deletion
- **Attempt**: User deletes account while belonging to both active teams and previously soft-deleted teams (`deletedAt != null`).
- **Control (`firestore.rules:1908-1921`, `src/localCachePrivacy.ts:583-640`, `src/backend.ts:5140-5390`)**: Active team leave atomically decrements `memberCount`; soft-deleted team cleanup deletes `members/{uid}` + `/private/*` directly without mutating locked `teams/{tid}`; any Firestore failure halts Firebase Auth deletion (`shouldAllowAuthAccountDeletion`).
- **Outcome**: **VERIFIED IN UNIT TESTS & CODE**.

---

## 3. Specific Rules Complexity Watch-Item

- `isValidMultiTeamMember` (`firestore.rules:509-580`) intentionally limits keys (`25` max) and warns of Firestore's **1,000 CEL expression evaluation limit** per rule evaluation. Do **not** add unvetted nested map validations to `members` without first running `npm run test:rules` in a Java-enabled Firebase Emulator environment (specifically the 25-key max-payload test in `firestore.rules.test.ts`).
