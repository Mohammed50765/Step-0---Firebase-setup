/**
 * MAYDAN 6v6 — Local-to-Cloud Safe Migration Helper
 *
 * Detects meaningful user-created data inside `local_guest` (customized player card,
 * uploaded photo, or custom tactics studio plans) on first Google Sign-In, so the app
 * NEVER discards local work and lets the user choose:
 *   1. «نقل بطاقتي وخططي المحلية إلى حسابي» (Move my local card & plans to my account)
 *   2. «الاحتفاظ ببياناتي السحابية» (Keep my cloud data)
 *
 * Marks migration completed ONLY after confirmed remote write success.
 */

import {
  LOCAL_GUEST_NAMESPACE,
  buildNamespace,
  type MaydanLocalDb,
} from './localDb';

export interface MigratableLocalSummary {
  hasMeaningfulData: boolean;
  hasCustomProfile: boolean;
  hasPhoto: boolean;
  customTacticsCount: number;
  playerName: string;
  playerProfile: Record<string, unknown> | null;
  tacticsStudioData: Record<string, unknown> | null;
}

const DEFAULT_DEMO_PLAYER_NAMES = new Set<string>([
  'كريم الحربي',
  'طارق الدوسري',
  'سلمان العتيبي',
  'يوسف الشمري',
  'فهد القحطاني',
  'ماجد الغامدي',
  'نواف الشهري',
  'راكان المطيري',
  'بندر العنزي',
  'عبدالله الزهراني',
  'لاعب ميدان',
  'Maydan Player',
  '',
]);

export async function detectMigratableLocalData(
  localDb: MaydanLocalDb,
  uid: string
): Promise<MigratableLocalSummary> {
  const cleanUid = String(uid || '').trim();
  if (!cleanUid) {
    return {
      hasMeaningfulData: false,
      hasCustomProfile: false,
      hasPhoto: false,
      customTacticsCount: 0,
      playerName: '',
      playerProfile: null,
      tacticsStudioData: null,
    };
  }

  // Do not prompt again if this UID already completed or explicitly dismissed migration
  const marker = await localDb.loadSyncMeta(`migration::${cleanUid}`);
  if (marker && marker.migratedGuestToUid === cleanUid) {
    return {
      hasMeaningfulData: false,
      hasCustomProfile: false,
      hasPhoto: false,
      customTacticsCount: 0,
      playerName: '',
      playerProfile: null,
      tacticsStudioData: null,
    };
  }

  const guestWs = await localDb.loadWorkspace(LOCAL_GUEST_NAMESPACE);
  const guestTac = await localDb.loadTacticsStudio(LOCAL_GUEST_NAMESPACE);

  let playerProfile: Record<string, unknown> | null = null;
  let hasCustomProfile = false;
  let hasPhoto = false;
  let playerName = '';

  if (guestWs && guestWs.data && Array.isArray(guestWs.data.players) && guestWs.data.players.length > 0) {
    const first = guestWs.data.players[0] as Record<string, unknown>;
    if (first && typeof first === 'object') {
      playerProfile = first;
      playerName = String(first.name || '').trim();
      hasPhoto = Boolean(typeof first.photo === 'string' && first.photo.startsWith('data:image/'));
      const isCustomizedName = Boolean(playerName && !DEFAULT_DEMO_PLAYER_NAMES.has(playerName));
      const isFlaggedEdited = Boolean(first._localEdited || guestWs.data._localUserModified);
      hasCustomProfile = isCustomizedName || hasPhoto || isFlaggedEdited;
    }
  }

  let customTacticsCount = 0;
  let tacticsStudioData: Record<string, unknown> | null = null;
  if (guestTac && guestTac.data && typeof guestTac.data === 'object') {
    const customPlans = Array.isArray(guestTac.data.customPlans) ? guestTac.data.customPlans : [];
    customTacticsCount = customPlans.length;
    if (customTacticsCount > 0) {
      tacticsStudioData = guestTac.data;
    }
  }

  return {
    hasMeaningfulData: hasCustomProfile || hasPhoto || customTacticsCount > 0,
    hasCustomProfile,
    hasPhoto,
    customTacticsCount,
    playerName,
    playerProfile,
    tacticsStudioData,
  };
}

export async function markMigrationDecisionDone(
  localDb: MaydanLocalDb,
  uid: string,
  decision: 'migrated' | 'kept_cloud'
): Promise<void> {
  const cleanUid = String(uid || '').trim();
  if (!cleanUid) return;
  await localDb.saveSyncMeta({
    key: `migration::${cleanUid}`,
    namespace: buildNamespace(cleanUid, 'personal'),
    lastSyncedAtMs: Date.now(),
    remoteTeamId: '',
    ownerUid: cleanUid,
    migratedGuestToUid: cleanUid,
    extra: { decision },
  });
}

export async function executeLocalGuestToCloudMigration(input: {
  localDb: MaydanLocalDb;
  uid: string;
  teamId?: string;
  summary: MigratableLocalSummary;
  savePersonalCard: (uid: string, card: Record<string, unknown>) => Promise<unknown>;
  mirrorTeamProfile?: (card: Record<string, unknown>) => Promise<void>;
}): Promise<{ ok: boolean; migratedProfile: boolean; migratedTactics: boolean; error?: string }> {
  const { localDb, uid, teamId, summary, savePersonalCard, mirrorTeamProfile } = input;
  let migratedProfile = false;
  let migratedTactics = false;

  try {
    if (summary.hasCustomProfile && summary.playerProfile) {
      // Save safely to `/users/{uid}/personalCard/profile` (uses backend whitelisted serializer)
      await savePersonalCard(uid, summary.playerProfile);
      migratedProfile = true;
      if (mirrorTeamProfile) {
        try {
          await mirrorTeamProfile(summary.playerProfile);
        } catch {
          // Non-fatal if user is not yet in a team
        }
      }
    }

    if (summary.customTacticsCount > 0 && summary.tacticsStudioData) {
      const targetNs = buildNamespace(uid, teamId || 'personal');
      const existingCloudTac = await localDb.loadTacticsStudio(targetNs);
      const prevPlans = Array.isArray(existingCloudTac?.data?.customPlans)
        ? (existingCloudTac!.data.customPlans as Array<Record<string, unknown>>)
        : [];
      const incomingPlans = Array.isArray(summary.tacticsStudioData.customPlans)
        ? (summary.tacticsStudioData.customPlans as Array<Record<string, unknown>>)
        : [];
      const seenIds = new Set(prevPlans.map((p) => String(p.id || '')));
      const mergedPlans = [...prevPlans];
      for (const plan of incomingPlans) {
        const pid = String(plan.id || '');
        if (!pid || !seenIds.has(pid)) {
          mergedPlans.push(plan);
        }
      }
      await localDb.saveTacticsStudio(targetNs, {
        ...(existingCloudTac?.data || {}),
        ...summary.tacticsStudioData,
        customPlans: mergedPlans,
      });
      migratedTactics = true;
    }

    // Mark done ONLY after confirmed success
    await markMigrationDecisionDone(localDb, uid, 'migrated');
    return { ok: true, migratedProfile, migratedTactics };
  } catch (err) {
    return {
      ok: false,
      migratedProfile,
      migratedTactics,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
