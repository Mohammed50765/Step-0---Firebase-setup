/**
 * MAYDAN 6V6 — TACTICAL IDENTITIES CATALOG & QUERY ENGINE
 *
 * Unifies all 28 curated, format-specific Tactical Identities across 6v6 (10),
 * 7v7 (8), and 11v11 (10) — covering 100% of formations in those 3 core formats
 * and reusing all 10 normalized Coach Reference Profiles across formats.
 */

import { COACH_PROFILES, type CoachId } from './tacticsCoachCatalog';
import { SMALL_SIDED_IDENTITIES } from './tacticsIdentitiesSmallSided';
import { FULL_PITCH_IDENTITIES } from './tacticsIdentities11v11';
import {
  type CoreTacticalFormatId,
  type IdentityPlayerSlotInstruction,
  type TacticalIdentity,
} from './tacticsIdentityTypes';
import { type PitchSizeId } from './tacticsData';

export const TACTICAL_IDENTITIES: TacticalIdentity[] = [
  ...SMALL_SIDED_IDENTITIES,
  ...FULL_PITCH_IDENTITIES,
];

export function isCoreTacticalFormat(size: PitchSizeId): size is CoreTacticalFormatId {
  return size === '6v6' || size === '7v7' || size === '11v11';
}

export function getIdentityById(identityId: string | null | undefined): TacticalIdentity | undefined {
  if (!identityId) return undefined;
  return TACTICAL_IDENTITIES.find((item) => item.identityId === identityId);
}

export function getIdentitiesForFormat(formatId: PitchSizeId): TacticalIdentity[] {
  if (!isCoreTacticalFormat(formatId)) return [];
  return TACTICAL_IDENTITIES.filter((item) => item.formatId === formatId);
}

export function getIdentitiesForFormation(
  formatId: PitchSizeId,
  formationId: string
): TacticalIdentity[] {
  if (!isCoreTacticalFormat(formatId)) return [];
  return TACTICAL_IDENTITIES.filter(
    (item) => item.formatId === formatId && item.formationId === formationId
  );
}

export function getIdentitiesForCoach(
  coachId: CoachId,
  formatId?: CoreTacticalFormatId
): TacticalIdentity[] {
  return TACTICAL_IDENTITIES.filter(
    (item) => item.primaryCoachId === coachId && (!formatId || item.formatId === formatId)
  );
}

export function getFormatsForCoach(coachId: CoachId): CoreTacticalFormatId[] {
  const order: CoreTacticalFormatId[] = ['6v6', '7v7', '11v11'];
  return order.filter((fmt) =>
    TACTICAL_IDENTITIES.some((item) => item.primaryCoachId === coachId && item.formatId === fmt)
  );
}

export function getSlotInstructionForIdentity(
  identity: TacticalIdentity | undefined,
  slotId: string | undefined
): IdentityPlayerSlotInstruction | undefined {
  if (!identity || !slotId) return undefined;
  return identity.playerRoleInstructions[slotId];
}

export function getCoachCoverageStats(): Record<CoachId, number> {
  const counts = {} as Record<CoachId, number>;
  for (const c of COACH_PROFILES) {
    counts[c.coachId] = TACTICAL_IDENTITIES.filter((id) => id.primaryCoachId === c.coachId).length;
  }
  return counts;
}
