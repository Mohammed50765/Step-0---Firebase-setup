/**
 * MAYDAN 6V6 — COACH IDENTITY & TACTICAL PHILOSOPHY UI RENDERER
 *
 * Modular, accessible HTML renderers for:
 * - Embedded Tactical Studio Coach Philosophy & Tactical Identity Hub (Route A & Route B)
 * - Active Identity Board Status Banner (above live pitch)
 * - Pro Fullscreen Left Panel Integration (Route A & Route B)
 * - Role Spotlight Behavior Profile Extension (per stable slot.id)
 *
 * 100% bilingual (Arabic RTL & English LTR), strictly Obsidian & Champagne Gold aesthetic,
 * original geometric SVG marks only, explicit educational disclaimers.
 */

import { FORMATIONS_CATALOG, getFormationDef, type PitchSizeId } from './tacticsData';
import {
  COACH_PROFILES,
  getCoachProfile,
  pickLoc,
  tCoach,
  type CoachId,
  type TacticsLang,
} from './tacticsCoachCatalog';
import {
  getFormatsForCoach,
  getIdentitiesForCoach,
  getIdentitiesForFormation,
  getIdentityById,
  getSlotInstructionForIdentity,
  isCoreTacticalFormat,
} from './tacticsIdentities';
import {
  type CoreTacticalFormatId,
  type IdentityPlaybackPhase,
  type TacticalIdentity,
} from './tacticsIdentityTypes';

export type CoachHubRoute = 'formation' | 'coach';
export type IdentityDetailTab =
  | 'overview'
  | 'in'
  | 'out'
  | 'transitions'
  | 'roles'
  | 'strengths'
  | 'coaching';

export interface CoachHubRenderState {
  lang: TacticsLang;
  route: CoachHubRoute;
  currentSize: PitchSizeId;
  currentFormationId: string;
  selectedCoachId: CoachId;
  selectedCoachFormat: CoreTacticalFormatId;
  inspectedIdentityId: string | null;
  activeIdentityId: string | null;
  activePhase: IdentityPlaybackPhase;
  detailTab: IdentityDetailTab;
  selectedRoleSlotId: string | null;
}

function esc(val: string | number | undefined | null): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderLangToggle(lang: TacticsLang, compact = false): string {
  return `
    <div class="tac-id-lang-toggle${compact ? ' is-compact' : ''}" role="group" aria-label="${lang === 'en' ? 'Language Switcher' : 'تبديل اللغة'}">
      <button type="button" data-coach-lang="ar" class="tac-id-lang-btn${lang === 'ar' ? ' active' : ''}" aria-pressed="${lang === 'ar'}">العربية</button>
      <button type="button" data-coach-lang="en" class="tac-id-lang-btn${lang === 'en' ? ' active' : ''}" aria-pressed="${lang === 'en'}">EN</button>
    </div>
  `;
}

function renderIdentityCard(
  identity: TacticalIdentity,
  activeIdentityId: string | null,
  inspectedIdentityId: string | null,
  lang: TacticsLang,
  showFormatPill = false
): string {
  const coach = getCoachProfile(identity.primaryCoachId);
  const isApplied = activeIdentityId === identity.identityId;
  const isInspected = inspectedIdentityId === identity.identityId;
  const secondary = identity.optionalSecondaryInfluence
    ? getCoachProfile(identity.optionalSecondaryInfluence)
    : null;

  return `
    <article class="tac-id-card${isApplied ? ' is-applied' : ''}${isInspected ? ' is-selected' : ''}" data-identity-card="${esc(identity.identityId)}">
      <div class="tac-id-card-top">
        <div class="tac-id-mark-wrap">${coach.originalVisualMark.svg}</div>
        <div class="tac-id-card-head">
          <div class="tac-id-card-badges">
            <span class="tac-id-coach-tag">${esc(pickLoc(coach.displayName, lang))}</span>
            ${showFormatPill ? `<span class="tac-id-fmt-pill" dir="ltr">${esc(identity.formatId)} • ${esc(identity.formationId)}</span>` : `<span class="tac-id-fmt-pill" dir="ltr">${esc(identity.formationId)}</span>`}
            ${isApplied ? `<span class="tac-id-applied-pill">${esc(tCoach('badgeApplied', lang))}</span>` : ''}
          </div>
          <h4 class="tac-id-card-title">${esc(pickLoc(identity.variationName, lang))}</h4>
          <p class="tac-id-card-sub">${esc(pickLoc(identity.tacticalOverview.philosophyLabel, lang))}</p>
        </div>
      </div>
      <div class="tac-id-disclaimer">${esc(pickLoc(coach.referenceDisclaimer, lang))}${secondary ? ` • ${esc(tCoach('badgeSecondaryInfluence', lang))}: ${esc(pickLoc(secondary.displayName, lang))}` : ''}</div>
      <div class="tac-id-card-actions">
        <button type="button" class="tac-id-btn-primary" data-apply-identity="${esc(identity.identityId)}">${esc(isApplied ? tCoach('btnPreviewPlan', lang) : tCoach('btnApplyToBoard', lang))}</button>
        <button type="button" class="tac-id-btn-ghost" data-inspect-identity="${esc(identity.identityId)}" aria-pressed="${isInspected}">${lang === 'en' ? 'Details & Roles' : 'التفاصيل والأدوار'}</button>
      </div>
    </article>
  `;
}

function renderIdentityDetails(
  identity: TacticalIdentity,
  detailTab: IdentityDetailTab,
  activePhase: IdentityPlaybackPhase,
  selectedRoleSlotId: string | null,
  lang: TacticsLang
): string {
  const coach = getCoachProfile(identity.primaryCoachId);
  const form = getFormationDef(identity.formatId, identity.formationId);
  const tabs: Array<{ id: IdentityDetailTab; label: string }> = [
    { id: 'overview', label: tCoach('secOverview', lang) },
    { id: 'in', label: tCoach('secInPossession', lang) },
    { id: 'out', label: tCoach('secOutPossession', lang) },
    { id: 'transitions', label: tCoach('secTransitions', lang) },
    { id: 'roles', label: tCoach('secPlayerRoles', lang) },
    { id: 'strengths', label: tCoach('secStrengths', lang) },
    { id: 'coaching', label: tCoach('secCoaching', lang) },
  ];

  const kvRow = (labelKey: string, value: string): string => `
    <div class="tac-intel-row">
      <strong>${esc(tCoach(labelKey, lang))}</strong>
      <span>${esc(value)}</span>
    </div>
  `;

  let bodyHtml = '';
  if (detailTab === 'overview') {
    bodyHtml = `
      <div class="tac-intel-kv">
        ${kvRow('labelVariation', pickLoc(identity.tacticalOverview.variationName, lang))}
        ${kvRow('labelPhilosophy', pickLoc(identity.tacticalOverview.philosophyLabel, lang))}
        ${kvRow('lblIntendedContext', pickLoc(identity.tacticalOverview.intendedContext, lang))}
        ${kvRow('lblMainObjective', pickLoc(identity.tacticalOverview.mainObjective, lang))}
        ${kvRow('lblSuitablePlayers', pickLoc(identity.tacticalOverview.suitablePlayerTraits, lang))}
      </div>
    `;
  } else if (detailTab === 'in') {
    const a = identity.attackingPhase;
    bodyHtml = `
      <div class="tac-intel-kv">
        ${kvRow('lblStartingPos', pickLoc(a.startingPositions, lang))}
        ${kvRow('lblBuildUp', pickLoc(a.buildUpOptions, lang))}
        ${kvRow('lblPassingCombos', pickLoc(a.passingCombinations, lang))}
        ${kvRow('lblWidthDepth', pickLoc(a.widthAndDepth, lang))}
        ${kvRow('lblSupportAngles', pickLoc(a.supportAngles, lang))}
        ${kvRow('lblRotations', pickLoc(a.rotationalMovements, lang))}
        ${kvRow('lblProgression', pickLoc(a.progressionPatterns, lang))}
        ${kvRow('lblFinishing', pickLoc(a.finishingPatterns, lang))}
      </div>
    `;
  } else if (detailTab === 'out') {
    const d = identity.defensivePhase;
    bodyHtml = `
      <div class="tac-intel-kv">
        ${kvRow('lblDefPos', pickLoc(d.defensivePositions, lang))}
        ${kvRow('lblCompactness', pickLoc(d.teamCompactness, lang))}
        ${kvRow('lblPressOrg', pickLoc(d.pressingOrganization, lang))}
        ${kvRow('lblCoverResp', pickLoc(d.coveringResponsibilities, lang))}
        ${kvRow('lblMarkingSpace', pickLoc(d.markingAndSpaceProtection, lang))}
        ${kvRow('lblPressTriggers', pickLoc(d.pressingTriggers, lang))}
        ${kvRow('lblDefRecovery', pickLoc(d.defensiveRecovery, lang))}
      </div>
    `;
  } else if (detailTab === 'transitions') {
    const tr = identity.transitionPhases;
    bodyHtml = `
      <div class="tac-intel-kv">
        ${kvRow('lblOnLoss', pickLoc(tr.onBallLoss, lang))}
        ${kvRow('lblCounterpress', pickLoc(tr.counterpressingBehavior, lang))}
        ${kvRow('lblOnWin', pickLoc(tr.onBallWin, lang))}
        ${kvRow('lblForwardRuns', pickLoc(tr.forwardRuns, lang))}
        ${kvRow('lblTransSupport', pickLoc(tr.supportAndCover, lang))}
        ${kvRow('lblTransDecision', pickLoc(tr.decisionMaking, lang))}
      </div>
    `;
  } else if (detailTab === 'roles') {
    const activeSlot =
      form.slots.find((s) => s.id === selectedRoleSlotId) || form.slots[Math.min(1, form.slots.length - 1)] || form.slots[0];
    const inst = getSlotInstructionForIdentity(identity, activeSlot?.id);
    const chips = form.slots
      .map((slot) => {
        const isSel = slot.id === activeSlot?.id;
        return `<button type="button" class="tac-intel-chip${isSel ? ' active' : ''}" data-identity-role-slot="${esc(slot.id)}" aria-pressed="${isSel}" dir="ltr">${esc(slot.short)} · ${esc(slot.id)}</button>`;
      })
      .join('');
    bodyHtml = `
      <div class="tac-intel-chip-bar" role="group" aria-label="${esc(tCoach('secPlayerRoles', lang))}">${chips}</div>
      ${
        inst
          ? `
        <div class="tac-id-role-spotlight">
          <div class="tac-id-role-head">
            <div>
              <div class="tac-id-role-base">${esc(tCoach('lblBasePosition', lang))}: <strong>${esc(pickLoc(inst.basePositionLabel, lang))}</strong> <span class="tac-id-slot-code" dir="ltr">${esc(inst.slotId)} · ${esc(inst.roleId)}</span></div>
              <div class="tac-id-role-behavior">${esc(tCoach('lblBehaviorProfile', lang))}: <strong>${esc(pickLoc(inst.behaviorProfile, lang))}</strong></div>
            </div>
            <button type="button" class="tac-id-btn-ghost" data-spotlight-identity-slot="${esc(inst.slotId)}">${esc(tCoach('btnViewSlotRole', lang))}</button>
          </div>
          <div class="tac-intel-kv">
            ${kvRow('lblStartingZone', pickLoc(inst.startingZone, lang))}
            ${kvRow('lblWithBall', pickLoc(inst.movementWithBall, lang))}
            ${kvRow('lblWithoutBall', pickLoc(inst.movementWithoutBall, lang))}
            ${kvRow('lblAttackDuties', pickLoc(inst.attackingResponsibilities, lang))}
            ${kvRow('lblDefenseDuties', pickLoc(inst.defensiveResponsibilities, lang))}
            ${kvRow('lblSupportRel', pickLoc(inst.supportRelationships, lang))}
            ${kvRow('lblDecisionCues', pickLoc(inst.decisionCues, lang))}
            ${kvRow('lblCommonMistakes', pickLoc(inst.commonMistakes, lang))}
            ${kvRow('lblCorrection', pickLoc(inst.coachingCorrection, lang))}
          </div>
        </div>`
          : ''
      }
    `;
  } else if (detailTab === 'strengths') {
    const sw = identity.counters;
    bodyHtml = `
      <div class="tac-intel-kv">
        <div class="tac-intel-row">
          <strong>${esc(tCoach('lblAdvantages', lang))}</strong>
          <ul class="tac-id-list">${sw.advantages.map((x) => `<li>✓ ${esc(pickLoc(x, lang))}</li>`).join('')}</ul>
        </div>
        <div class="tac-intel-row">
          <strong>${esc(tCoach('lblVulnerabilities', lang))}</strong>
          <ul class="tac-id-list">${sw.vulnerabilities.map((x) => `<li>⚠️ ${esc(pickLoc(x, lang))}</li>`).join('')}</ul>
        </div>
        ${kvRow('lblOpponentExploits', pickLoc(sw.opponentExploits, lang))}
        ${kvRow('lblSolutions', pickLoc(sw.practicalSolutions, lang))}
        ${kvRow('lblWhenLeading', pickLoc(sw.whenLeading, lang))}
        ${kvRow('lblWhenTrailing', pickLoc(sw.whenTrailing, lang))}
        ${kvRow('lblVsStronger', pickLoc(sw.againstStrongerOpponents, lang))}
      </div>
    `;
  } else {
    const cg = identity.coachingCues;
    bodyHtml = `
      <div class="tac-intel-kv">
        <div class="tac-intel-row">
          <strong>${esc(tCoach('lblCoachingPoints', lang))}</strong>
          <ul class="tac-id-list">${cg.keyCoachingPoints.map((x) => `<li>• ${esc(pickLoc(x, lang))}</li>`).join('')}</ul>
        </div>
        ${kvRow('lblMustUnderstand', pickLoc(cg.playersMustUnderstand, lang))}
        ${kvRow('lblCaptainComms', pickLoc(cg.captainCommunication, lang))}
        <div class="tac-intel-row">
          <strong>${esc(tCoach('lblCommonErrors', lang))}</strong>
          <ul class="tac-id-list">${cg.commonErrors.map((x) => `<li>✕ ${esc(pickLoc(x, lang))}</li>`).join('')}</ul>
        </div>
        ${kvRow('lblCorrectiveInst', pickLoc(cg.correctiveInstructions, lang))}
        <div class="tac-intel-row">
          <strong>${esc(tCoach('lblExercises', lang))}</strong>
          <ul class="tac-id-list">${cg.practicalExercises.map((x) => `<li>⚽ ${esc(pickLoc(x, lang))}</li>`).join('')}</ul>
        </div>
      </div>
    `;
  }

  return `
    <div class="tac-id-inspector" data-inspected-identity="${esc(identity.identityId)}">
      <div class="tac-id-inspector-head">
        <div class="tac-id-mark-wrap">${coach.originalVisualMark.svg}</div>
        <div style="flex:1;min-width:0;">
          <div class="tac-id-card-badges">
            <span class="tac-id-coach-tag">${esc(pickLoc(coach.displayName, lang))}</span>
            <span class="tac-id-fmt-pill" dir="ltr">${esc(identity.formatId)} • ${esc(identity.formationId)}</span>
          </div>
          <strong class="tac-id-inspector-title">${esc(pickLoc(identity.variationName, lang))}</strong>
        </div>
      </div>
      <div class="tac-id-phase-bar" role="group" aria-label="${lang === 'en' ? 'Play Identity Phase Animation' : 'تشغيل مراحل الهوية على الملعب'}">
        <button type="button" class="tac-id-phase-btn${activePhase === 'attack' ? ' active' : ''}" data-play-identity-id="${esc(identity.identityId)}" data-play-identity-phase="attack">⚡ ${esc(tCoach('phaseAttack', lang))}</button>
        <button type="button" class="tac-id-phase-btn${activePhase === 'defend' ? ' active' : ''}" data-play-identity-id="${esc(identity.identityId)}" data-play-identity-phase="defend">🛡️ ${esc(tCoach('phaseDefend', lang))}</button>
        <button type="button" class="tac-id-phase-btn${activePhase === 'transition' ? ' active' : ''}" data-play-identity-id="${esc(identity.identityId)}" data-play-identity-phase="transition">🔥 ${esc(tCoach('phaseTransition', lang))}</button>
      </div>
      <div class="tac-id-detail-tabs" role="tablist" aria-label="${lang === 'en' ? 'Tactical Identity Sections' : 'أقسام الهوية التكتيكية'}">
        ${tabs
          .map(
            (t) =>
              `<button type="button" class="tac-id-detail-tab${detailTab === t.id ? ' active' : ''}" data-identity-detail-tab="${t.id}" role="tab" aria-selected="${detailTab === t.id}">${esc(t.label)}</button>`
          )
          .join('')}
      </div>
      <div class="tac-id-detail-body">${bodyHtml}</div>
    </div>
  `;
}

/**
 * Main Embedded Tactical Studio Renderer for Coach Philosophy & Tactical Identity Hub.
 */
export function renderCoachIdentityHubHtml(state: CoachHubRenderState): string {
  const { lang, route, currentSize, currentFormationId, selectedCoachId, selectedCoachFormat, activeIdentityId, activePhase, detailTab, selectedRoleSlotId } = state;
  const dir = lang === 'en' ? 'ltr' : 'rtl';
  const effectiveFormat: CoreTacticalFormatId = isCoreTacticalFormat(currentSize) ? currentSize : '6v6';
  const formationsForFormat = FORMATIONS_CATALOG[effectiveFormat] || FORMATIONS_CATALOG['6v6'];
  const activeFormationId = formationsForFormat.some((f) => f.id === currentFormationId)
    ? currentFormationId
    : formationsForFormat[0].id;

  let routeContentHtml = '';
  let resolvedInspected: TacticalIdentity | undefined = getIdentityById(state.inspectedIdentityId);

  if (route === 'formation') {
    const identities = getIdentitiesForFormation(effectiveFormat, activeFormationId);
    if (!resolvedInspected || resolvedInspected.formatId !== effectiveFormat || resolvedInspected.formationId !== activeFormationId) {
      resolvedInspected =
        identities.find((x) => x.identityId === activeIdentityId) || identities[0];
    }

    const fmtButtons = (['6v6', '7v7', '11v11'] as CoreTacticalFormatId[])
      .map(
        (fmt) =>
          `<button type="button" class="tac-intel-chip${effectiveFormat === fmt ? ' active' : ''}" data-coach-hub-format="${fmt}" dir="ltr" aria-pressed="${effectiveFormat === fmt}">${fmt}</button>`
      )
      .join('');

    const formButtons = formationsForFormat
      .map((f) => {
        const count = getIdentitiesForFormation(effectiveFormat, f.id).length;
        const isSel = f.id === activeFormationId;
        return `<button type="button" class="tac-intel-chip${isSel ? ' active' : ''}" data-coach-hub-formation="${esc(f.id)}" aria-pressed="${isSel}"><bdi dir="ltr">${esc(f.id)}</bdi> <span class="tac-id-mini-count" dir="ltr">(${count})</span></button>`;
      })
      .join('');

    routeContentHtml = `
      <div class="tac-id-step-block">
        <div class="tac-id-step-label">1. ${esc(tCoach('lblChooseFormat', lang))}</div>
        <div class="tac-intel-chip-bar">${fmtButtons}</div>
        <div class="tac-id-step-label">2. ${esc(tCoach('lblChooseFormation', lang))}</div>
        <div class="tac-intel-chip-bar">${formButtons}</div>
      </div>
      <div class="tac-id-step-label">3. ${esc(tCoach('lblCompatibleIdentities', lang))} (<bdi dir="ltr">${esc(effectiveFormat)} · ${esc(activeFormationId)}</bdi>)</div>
      ${
        identities.length > 0
          ? `<div class="tac-id-card-list">${identities
              .map((id) => renderIdentityCard(id, activeIdentityId, resolvedInspected?.identityId || null, lang, false))
              .join('')}</div>`
          : `<div class="tac-intel-card">${esc(tCoach('emptyNoIdentities', lang))}</div>`
      }
    `;
  } else {
    // Route B: Coach First
    const coach = getCoachProfile(selectedCoachId);
    const coachFormats = getFormatsForCoach(selectedCoachId);
    const activeCoachFmt: CoreTacticalFormatId = coachFormats.includes(selectedCoachFormat)
      ? selectedCoachFormat
      : coachFormats[0] || '6v6';
    const coachIdentities = getIdentitiesForCoach(selectedCoachId, activeCoachFmt);

    if (
      !resolvedInspected ||
      resolvedInspected.primaryCoachId !== selectedCoachId ||
      resolvedInspected.formatId !== activeCoachFmt
    ) {
      resolvedInspected =
        coachIdentities.find((x) => x.identityId === activeIdentityId) || coachIdentities[0];
    }

    const coachCardsHtml = COACH_PROFILES.map((c) => {
      const isSel = c.coachId === selectedCoachId;
      const fmts = getFormatsForCoach(c.coachId).join(' · ');
      return `
        <button type="button" class="tac-coach-card${isSel ? ' active' : ''}" data-select-coach="${esc(c.coachId)}" aria-pressed="${isSel}">
          <span class="tac-coach-card-mark">${c.originalVisualMark.svg}</span>
          <span class="tac-coach-card-meta">
            <strong>${esc(pickLoc(c.displayName, lang))}</strong>
            <span class="tac-coach-card-phil">${esc(pickLoc(c.philosophyName, lang))}</span>
            <span class="tac-coach-card-fmts" dir="ltr">${esc(fmts)}</span>
          </span>
        </button>
      `;
    }).join('');

    const fmtTabsHtml = coachFormats
      .map(
        (fmt) =>
          `<button type="button" class="tac-intel-chip${activeCoachFmt === fmt ? ' active' : ''}" data-coach-route-format="${fmt}" dir="ltr" aria-pressed="${activeCoachFmt === fmt}">${fmt}</button>`
      )
      .join('');

    routeContentHtml = `
      <div class="tac-id-step-label">1. ${esc(tCoach('lblChooseCoach', lang))} (10)</div>
      <div class="tac-coach-grid" role="list">${coachCardsHtml}</div>
      <div class="tac-intel-card tac-intel-card-gold tac-coach-profile-box">
        <div class="tac-id-inspector-head">
          <div class="tac-id-mark-wrap">${coach.originalVisualMark.svg}</div>
          <div style="flex:1;min-width:0;">
            <div class="tac-id-card-badges">
              <span class="tac-id-coach-tag">${esc(tCoach('badgeEducational', lang))}</span>
            </div>
            <strong class="tac-id-inspector-title">${esc(pickLoc(coach.displayName, lang))} — ${esc(pickLoc(coach.philosophyName, lang))}</strong>
          </div>
        </div>
        <p style="margin:6px 0 8px;font-size:0.75rem;line-height:1.58;color:#E4E4E7;">${esc(pickLoc(coach.philosophySummary, lang))}</p>
        <div class="tac-id-step-label" style="margin-bottom:4px;">${esc(tCoach('lblCorePrinciples', lang))}</div>
        <ul class="tac-id-list" style="margin-bottom:8px;">
          ${coach.corePrinciples.map((p) => `<li>◆ ${esc(pickLoc(p, lang))}</li>`).join('')}
        </ul>
        <div class="tac-id-disclaimer">${esc(pickLoc(coach.referenceDisclaimer, lang))}</div>
      </div>
      <div class="tac-id-step-label">2. ${esc(tCoach('lblAdaptedFormats', lang))}</div>
      <div class="tac-intel-chip-bar">${fmtTabsHtml}</div>
      <div class="tac-id-card-list">
        ${coachIdentities
          .map((id) => renderIdentityCard(id, activeIdentityId, resolvedInspected?.identityId || null, lang, true))
          .join('')}
      </div>
    `;
  }

  return `
    <div class="tac-coach-hub" dir="${dir}" data-coach-lang-active="${lang}">
      <div class="tac-coach-hub-top">
        <div class="tac-coach-hub-sub">${esc(tCoach('hubSubtitle', lang))}</div>
        ${renderLangToggle(lang)}
      </div>
      <div class="tac-coach-route-switch" role="tablist" aria-label="${esc(tCoach('hubTitle', lang))}">
        <button type="button" class="tac-coach-route-btn${route === 'formation' ? ' active' : ''}" data-coach-route="formation" role="tab" aria-selected="${route === 'formation'}">🧩 ${esc(tCoach('routeFormationFirst', lang))}</button>
        <button type="button" class="tac-coach-route-btn${route === 'coach' ? ' active' : ''}" data-coach-route="coach" role="tab" aria-selected="${route === 'coach'}">🎓 ${esc(tCoach('routeCoachFirst', lang))} (10)</button>
      </div>
      ${routeContentHtml}
      ${
        resolvedInspected
          ? renderIdentityDetails(resolvedInspected, detailTab, activePhase, selectedRoleSlotId, lang)
          : ''
      }
    </div>
  `;
}

/**
 * Active Tactical Identity status bar displayed right above the live pitch stage.
 */
export function renderActiveIdentityBannerHtml(
  identity: TacticalIdentity | undefined,
  lang: TacticsLang,
  activePhase: IdentityPlaybackPhase
): string {
  if (!identity) return '';
  const coach = getCoachProfile(identity.primaryCoachId);
  const dir = lang === 'en' ? 'ltr' : 'rtl';
  return `
    <div class="tac-id-banner-inner" dir="${dir}" data-active-identity-id="${esc(identity.identityId)}">
      <div class="tac-id-banner-main">
        <div class="tac-id-mark-wrap is-sm">${coach.originalVisualMark.svg}</div>
        <div class="tac-id-banner-text">
          <div class="tac-id-banner-kicker">
            <span class="tac-id-coach-tag">${esc(pickLoc(coach.displayName, lang))}</span>
            <span class="tac-id-fmt-pill" dir="ltr">${esc(identity.formatId)} • ${esc(identity.formationId)}</span>
          </div>
          <strong class="tac-id-banner-title">${esc(pickLoc(identity.variationName, lang))}</strong>
          <div class="tac-id-banner-disc">${esc(pickLoc(coach.referenceDisclaimer, lang))}</div>
        </div>
      </div>
      <div class="tac-id-banner-controls">
        <div class="tac-id-banner-phases" role="group">
          <button type="button" class="tac-id-mini-phase${activePhase === 'attack' ? ' active' : ''}" data-play-identity-id="${esc(identity.identityId)}" data-play-identity-phase="attack">⚡ ${esc(tCoach('phaseAttack', lang))}</button>
          <button type="button" class="tac-id-mini-phase${activePhase === 'defend' ? ' active' : ''}" data-play-identity-id="${esc(identity.identityId)}" data-play-identity-phase="defend">🛡️ ${esc(tCoach('phaseDefend', lang))}</button>
          <button type="button" class="tac-id-mini-phase${activePhase === 'transition' ? ' active' : ''}" data-play-identity-id="${esc(identity.identityId)}" data-play-identity-phase="transition">🔥 ${esc(tCoach('phaseTransition', lang))}</button>
        </div>
        <div class="tac-id-banner-right">
          ${renderLangToggle(lang, true)}
          <button type="button" class="tac-id-clear-btn" data-clear-identity="1">${esc(tCoach('btnClearIdentity', lang))}</button>
        </div>
      </div>
    </div>
  `;
}

/**
 * Compact Pro Fullscreen Left Panel section for Route A (Formation Identities) & Route B (10 Coaches).
 */
export function renderProCoachIdentityPanelHtml(state: CoachHubRenderState): string {
  const { lang, route, currentSize, currentFormationId, selectedCoachId, selectedCoachFormat, activeIdentityId, activePhase } = state;
  const dir = lang === 'en' ? 'ltr' : 'rtl';
  const effectiveFormat: CoreTacticalFormatId = isCoreTacticalFormat(currentSize) ? currentSize : '6v6';
  const activeIdentity = getIdentityById(activeIdentityId);

  let body = '';
  if (route === 'formation') {
    const ids = getIdentitiesForFormation(effectiveFormat, currentFormationId);
    body = ids.length
      ? ids
          .map((id) => {
            const coach = getCoachProfile(id.primaryCoachId);
            const isApplied = activeIdentityId === id.identityId;
            return `
              <button type="button" class="tac-pro-id-item${isApplied ? ' active' : ''}" data-apply-identity="${esc(id.identityId)}">
                <span class="tac-coach-card-mark">${coach.originalVisualMark.svg}</span>
                <span class="tac-pro-id-text">
                  <strong>${esc(pickLoc(id.variationName, lang))}</strong>
                  <span>${esc(pickLoc(coach.displayName, lang))} • ${esc(pickLoc(coach.philosophyName, lang))}</span>
                </span>
              </button>
            `;
          })
          .join('')
      : `<div class="muted" style="font-size:0.73rem;">${esc(tCoach('emptyNoIdentities', lang))}</div>`;
  } else {
    const coach = getCoachProfile(selectedCoachId);
    const fmts = getFormatsForCoach(selectedCoachId);
    const fmt = fmts.includes(selectedCoachFormat) ? selectedCoachFormat : fmts[0] || '6v6';
    const ids = getIdentitiesForCoach(selectedCoachId, fmt);

    body = `
      <div class="tac-pro-coach-pills">
        ${COACH_PROFILES.map(
          (c) =>
            `<button type="button" class="tac-intel-chip${c.coachId === selectedCoachId ? ' active' : ''}" data-select-coach="${esc(c.coachId)}">${esc(pickLoc(c.displayName, lang))}</button>`
        ).join('')}
      </div>
      <div class="tac-id-disclaimer" style="margin:4px 0 6px;">${esc(pickLoc(coach.referenceDisclaimer, lang))}</div>
      <div class="tac-intel-chip-bar" style="margin-bottom:6px;">
        ${fmts
          .map(
            (f) =>
              `<button type="button" class="tac-intel-chip${fmt === f ? ' active' : ''}" data-coach-route-format="${f}" dir="ltr">${f}</button>`
          )
          .join('')}
      </div>
      ${ids
        .map((id) => {
          const isApplied = activeIdentityId === id.identityId;
          return `
            <button type="button" class="tac-pro-id-item${isApplied ? ' active' : ''}" data-apply-identity="${esc(id.identityId)}">
              <span class="tac-coach-card-mark">${coach.originalVisualMark.svg}</span>
              <span class="tac-pro-id-text">
                <strong>${esc(pickLoc(id.variationName, lang))}</strong>
                <span dir="ltr">${esc(id.formatId)} • ${esc(id.formationId)}</span>
              </span>
            </button>
          `;
        })
        .join('')}
    `;
  }

  return `
    <div class="tac-pro-coach-wrap" dir="${dir}">
      <div class="tac-coach-hub-top" style="margin-bottom:6px;">
        <span class="tac-id-step-label" style="margin:0;">🎓 ${esc(tCoach('hubTitle', lang))}</span>
        ${renderLangToggle(lang, true)}
      </div>
      <div class="tac-coach-route-switch" style="margin-bottom:8px;">
        <button type="button" class="tac-coach-route-btn${route === 'formation' ? ' active' : ''}" data-coach-route="formation">${esc(tCoach('routeFormationFirst', lang))}</button>
        <button type="button" class="tac-coach-route-btn${route === 'coach' ? ' active' : ''}" data-coach-route="coach">${esc(tCoach('routeCoachFirst', lang))} (10)</button>
      </div>
      ${
        activeIdentity
          ? `
        <div class="tac-pro-active-id-box">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:5px;">
            <strong style="font-size:0.74rem;color:#F5D98E;">✓ ${esc(pickLoc(activeIdentity.variationName, lang))}</strong>
            <button type="button" class="tac-id-clear-btn" data-clear-identity="1">${lang === 'en' ? 'Reset' : 'إلغاء'}</button>
          </div>
          <div class="tac-id-banner-phases">
            <button type="button" class="tac-id-mini-phase${activePhase === 'attack' ? ' active' : ''}" data-play-identity-id="${esc(activeIdentity.identityId)}" data-play-identity-phase="attack">⚡ ${esc(tCoach('phaseAttack', lang))}</button>
            <button type="button" class="tac-id-mini-phase${activePhase === 'defend' ? ' active' : ''}" data-play-identity-id="${esc(activeIdentity.identityId)}" data-play-identity-phase="defend">🛡️ ${esc(tCoach('phaseDefend', lang))}</button>
            <button type="button" class="tac-id-mini-phase${activePhase === 'transition' ? ' active' : ''}" data-play-identity-id="${esc(activeIdentity.identityId)}" data-play-identity-phase="transition">🔥 ${esc(tCoach('phaseTransition', lang))}</button>
          </div>
        </div>`
          : ''
      }
      <div class="tac-pro-id-list">${body}</div>
    </div>
  `;
}

/**
 * Identity Behavior Profile Extension injected into Role Spotlight Card when a player slot is tapped.
 */
export function renderIdentitySpotlightExtensionHtml(
  identity: TacticalIdentity | undefined,
  slotId: string,
  lang: TacticsLang
): string {
  if (!identity) return '';
  const inst = getSlotInstructionForIdentity(identity, slotId);
  if (!inst) return '';
  const coach = getCoachProfile(identity.primaryCoachId);
  const dir = lang === 'en' ? 'ltr' : 'rtl';
  return `
    <div class="tac-id-spotlight-ext" dir="${dir}">
      <div class="tac-id-spotlight-ext-head">
        <span>🎓 ${esc(pickLoc(coach.displayName, lang))} • ${esc(pickLoc(identity.variationName, lang))}</span>
        <span class="tac-id-slot-code" dir="ltr">${esc(inst.slotId)} · ${esc(inst.roleId)}</span>
      </div>
      <div class="tac-id-spotlight-profile">${esc(tCoach('lblBehaviorProfile', lang))}: <strong>${esc(pickLoc(inst.behaviorProfile, lang))}</strong></div>
      <div class="tac-id-spotlight-grid">
        <div><strong>${esc(tCoach('lblWithBall', lang))}:</strong> ${esc(pickLoc(inst.movementWithBall, lang))}</div>
        <div><strong>${esc(tCoach('lblWithoutBall', lang))}:</strong> ${esc(pickLoc(inst.movementWithoutBall, lang))}</div>
        <div><strong>${esc(tCoach('lblDecisionCues', lang))}:</strong> ${esc(pickLoc(inst.decisionCues, lang))}</div>
        <div><strong>${esc(tCoach('lblCorrection', lang))}:</strong> ${esc(pickLoc(inst.coachingCorrection, lang))}</div>
      </div>
    </div>
  `;
}
