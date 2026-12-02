/**
 * MAYDAN 6v6 — Conflict Resolver for Local-First Tactics & Profile Edits
 *
 * Compares `baseUpdatedAtMs` (timestamp when local edit started) against `remoteUpdatedAtMs`
 * fetched from Firestore (`tactics/current.publishedAtMs` or `members/{uid}.updatedAtMs` /
 * `personalCard/profile.updatedAtMs`).
 * When a newer remote edit from another device is detected, preserves the local copy as an
 * Alternate Draft ("مسودة بديلة") in IndexedDB instead of silently overwriting remote work.
 */

import { type MaydanLocalDb } from './localDb';

export type ConflictKind = 'tactics' | 'profile';

export interface ConflictCheckInput {
  kind: ConflictKind;
  baseUpdatedAtMs: number;
  remoteUpdatedAtMs: number;
  localPayload: Record<string, unknown>;
  remotePayload?: Record<string, unknown>;
  toleranceMs?: number;
}

export interface AlternateDraftRecord {
  draftId: string;
  kind: ConflictKind;
  labelAr: string;
  labelEn: string;
  baseUpdatedAtMs: number;
  remoteUpdatedAtMs: number;
  localPayload: Record<string, unknown>;
  remoteSnapshot?: Record<string, unknown>;
  createdAtMs: number;
}

export interface ConflictCheckResult {
  hasConflict: boolean;
  reason?: 'remote_newer';
  alternateDraft?: AlternateDraftRecord;
}

/**
 * Pure conflict check: detects when another device wrote a newer version after our local base.
 * Allows a small clock-skew tolerance (default 1500ms) so same-device echoes don't false-trigger.
 */
export function detectConflict(input: ConflictCheckInput): ConflictCheckResult {
  const baseMs = Number(input.baseUpdatedAtMs || 0);
  const remoteMs = Number(input.remoteUpdatedAtMs || 0);
  const tolerance = Number(input.toleranceMs ?? 1500);

  if (baseMs <= 0 || remoteMs <= 0) {
    return { hasConflict: false };
  }

  if (remoteMs > baseMs + tolerance) {
    const nowMs = Date.now();
    const draftId = `alt_${input.kind}_${nowMs.toString(36)}`;
    const kindLabelAr = input.kind === 'tactics' ? 'تشكيلة' : 'بطاقة اللاعب';
    const kindLabelEn = input.kind === 'tactics' ? 'Lineup' : 'Player Profile';
    return {
      hasConflict: true,
      reason: 'remote_newer',
      alternateDraft: {
        draftId,
        kind: input.kind,
        labelAr: `مسودة بديلة (${kindLabelAr}) — حُفظت محلياً لتعارض تعديل أحدث من جهاز آخر`,
        labelEn: `Alternate Draft (${kindLabelEn}) — preserved locally due to a newer edit from another device`,
        baseUpdatedAtMs: baseMs,
        remoteUpdatedAtMs: remoteMs,
        localPayload: { ...input.localPayload },
        ...(input.remotePayload ? { remoteSnapshot: { ...input.remotePayload } } : {}),
        createdAtMs: nowMs,
      },
    };
  }

  return { hasConflict: false };
}

export async function saveAlternateDraft(
  localDb: MaydanLocalDb,
  namespace: string,
  draft: AlternateDraftRecord
): Promise<void> {
  await localDb.saveEntity(
    namespace,
    'alternate_draft',
    draft.draftId,
    draft as unknown as Record<string, unknown>
  );
}

export async function listAlternateDrafts(
  localDb: MaydanLocalDb,
  namespace: string
): Promise<AlternateDraftRecord[]> {
  const entities = await localDb.listEntities(namespace, 'alternate_draft');
  return entities
    .map((e) => e.data as unknown as AlternateDraftRecord)
    .sort((a, b) => Number(b.createdAtMs || 0) - Number(a.createdAtMs || 0));
}

export async function deleteAlternateDraft(
  localDb: MaydanLocalDb,
  namespace: string,
  draftId: string
): Promise<void> {
  await localDb.delete('entities', `${namespace}::alternate_draft:${draftId}`);
}
