// MAYDAN 6v6 — Player Evolution UI Module (Royal Black & Gold Theme)
// Modular renderer & interactive controller mounted inside #playerEvolutionMount on tab-fifa.

import { escapeHtml } from './security';
import {
  getLang,
  dirOf,
  translateMatchResult,
  translatePlayerDisplayName,
  formatLocalizedError,
  LANG_CHANGED_EVENT,
} from './i18n';
import {
  STAT6_KEYS,
  STAT6_META,
  OVR_MIN,
  clamp,
  safeNum,
  type Stat6Key,
  type Stats6,
  type PositionRole,
} from './ratingEngine';
import {
  XP_PER_AP,
  EVO_STAT_CAP,
  createZeroGrowthStats,
  normalizeEvolutionProfile,
  stepStatCost,
  computeGrowthApCost,
  computeXpProgressToNextAp,
  validateEvolutionAllocation,
  canRespecEvolution,
  findClaimableVerifiedMatches,
  buildEvolutionMigrationSummary,
  previewEffectiveOvr,
  type EvolutionProfile,
  type ClaimableMatchCandidate,
} from './evolutionEngine';

export interface EvolutionMountContext {
  container: HTMLElement | null;
  player: Record<string, unknown> | null;
  baseStats6: Stats6;
  primaryPos: string;
  roleOverride?: PositionRole | '' | null;
  position6v6?: string | null;
  tacticalRoleId?: string | null;
  evolutionProfile: EvolutionProfile | null;
  claimedLedgerIds: string[];
  reports: Array<Record<string, unknown>>;
  matchSessions: Array<Record<string, unknown>>;
  isDemoMode: boolean;
  isOwnCard: boolean;
  isOffline: boolean;
  hasMoreHistory?: boolean;
  onLoadMoreHistory?: () => Promise<void>;
  onClaimMatch: (candidate: ClaimableMatchCandidate) => Promise<void>;
  onSaveGrowth: (growthStats: Stats6, requiredAp: number) => Promise<void>;
  onRespec: () => Promise<void>;
}

const ROLE_LABEL_AR: Record<string, string> = {
  GK: 'حارس مرمى',
  DEF_CB: 'مدافع',
  CM: 'لاعب وسط',
  CAM: 'صانع ألعاب',
  WINGER: 'جناح',
  ST: 'مهاجم',
};

const ROLE_LABEL_EN: Record<string, string> = {
  GK: 'Goalkeeper',
  DEF_CB: 'Defender',
  CM: 'Midfielder',
  CAM: 'Playmaker',
  WINGER: 'Winger',
  ST: 'Striker',
};

let draftPlayerId = '';
let draftGrowth: Stats6 = createZeroGrowthStats();
let busyAction = '';
let lastStatusBanner: { type: 'ok' | 'err' | 'info'; text: string } | null = null;
let lastCtx: EvolutionMountContext | null = null;

if (typeof window !== 'undefined') {
  window.addEventListener(LANG_CHANGED_EVENT, () => {
    if (lastCtx && lastCtx.container && document.body.contains(lastCtx.container)) {
      renderPlayerEvolutionPanel(lastCtx);
    }
  });
}

function syncDraftWithProfile(playerId: string, profile: EvolutionProfile): void {
  if (draftPlayerId !== playerId) {
    draftPlayerId = playerId;
    draftGrowth = { ...profile.growthStats };
    lastStatusBanner = null;
    return;
  }
  const draftSum = STAT6_KEYS.reduce((a, k) => a + safeNum(draftGrowth[k], 0), 0);
  const profSum = STAT6_KEYS.reduce((a, k) => a + safeNum(profile.growthStats[k], 0), 0);
  if (draftSum === 0 && profSum > 0) {
    draftGrowth = { ...profile.growthStats };
  }
}

export function resetEvolutionDraft(playerId?: string): void {
  if (!playerId || draftPlayerId === playerId) {
    draftPlayerId = '';
    draftGrowth = createZeroGrowthStats();
    lastStatusBanner = null;
  }
}

export function renderPlayerEvolutionPanel(ctx: EvolutionMountContext): void {
  lastCtx = ctx;
  const el = ctx.container;
  if (!el) return;

  if (!ctx.player) {
    el.innerHTML = '';
    return;
  }

  const lang = getLang();
  const isEn = lang === 'en';
  const dir = dirOf(lang);
  const playerId = String(ctx.player.id || '');
  const playerName =
    translatePlayerDisplayName(ctx.player as { name?: string; nameEn?: string }, lang) ||
    (isEn ? 'Player' : 'اللاعب');

  // Strict Demo Showcase Isolation Banner
  if (ctx.isDemoMode) {
    el.innerHTML = `
      <section class="panel" dir="${dir}" data-testid="evolution-panel" style="margin-top:16px;padding:16px;border:1px solid rgba(250,204,21,0.22);background:linear-gradient(180deg,rgba(250,204,21,0.05),rgba(10,10,12,0.85));border-radius:16px">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
          <div>
            <div style="font-size:15px;font-weight:800;color:#FACC15">${isEn ? 'Player Evolution System' : 'نظام تطور اللاعب (Player Evolution)'}</div>
            <p style="margin:6px 0 0;font-size:12.5px;color:#cbd5e1;line-height:1.6">
              ${
                isEn
                  ? `The <strong>MAYDAN Legends Showcase</strong> is completely isolated from live Player Evolution. Sign in with your real squad account to earn Attribute Points (<strong>${XP_PER_AP} XP = 1 AP</strong>) from verified official matches only.`
                  : `تشكيلة <strong>ميدان ليجندز الاستعراضية</strong> معزولة بالكامل عن نظام التطور الحقيقي. سجّل الدخول بحساب فريقك الحقيقي لكسب نقاط التطور (<strong>${XP_PER_AP} XP = 1 AP</strong>) من المباريات الرسمية الموثّقة فقط.`
              }
            </p>
          </div>
          <span style="font-size:11px;font-weight:700;padding:5px 10px;border-radius:999px;background:rgba(250,204,21,0.12);border:1px solid rgba(250,204,21,0.3);color:#FDE047">${isEn ? 'Isolated Demo Mode' : 'وضع استعراضي معزول'}</span>
        </div>
      </section>
    `;
    return;
  }

  const profile = normalizeEvolutionProfile(ctx.evolutionProfile, playerId);
  syncDraftWithProfile(playerId, profile);

  const xpInfo = computeXpProgressToNextAp(profile.xpEarned, profile.xpRevoked);
  const savedCost = computeGrowthApCost(ctx.baseStats6, profile.growthStats);
  const draftCheck = validateEvolutionAllocation(
    ctx.baseStats6,
    draftGrowth,
    profile.xpEarned,
    profile.xpRevoked,
    lang
  );
  const hasDraftChanges = STAT6_KEYS.some(
    (k) => safeNum(draftGrowth[k], 0) !== safeNum(profile.growthStats[k], 0)
  );
  const ovrPreview = previewEffectiveOvr(
    ctx.baseStats6,
    ctx.isOwnCard ? draftGrowth : profile.growthStats,
    ctx.primaryPos,
    ctx.roleOverride,
    ctx.tacticalRoleId
  );

  const claimables = ctx.isOwnCard
    ? findClaimableVerifiedMatches({
        playerId,
        primaryPos: ctx.primaryPos,
        position6v6: ctx.position6v6 || '',
        reports: ctx.reports,
        matchSessions: ctx.matchSessions,
        claimedLedgerIds: ctx.claimedLedgerIds,
        isDemoMode: false,
        lang,
      })
    : [];

  const respecCheck = canRespecEvolution(profile, Date.now(), lang);
  const migration = buildEvolutionMigrationSummary(
    ctx.player as { id?: string; stats6?: Partial<Stats6> | null },
    ctx.evolutionProfile,
    ctx.reports,
    lang
  );

  const remainingApToShow = ctx.isOwnCard
    ? Math.max(0, xpInfo.totalAp - draftCheck.requiredAp)
    : Math.max(0, xpInfo.totalAp - savedCost);

  const bannerHtml = lastStatusBanner
    ? `<div role="status" style="margin-top:10px;padding:10px 12px;border-radius:10px;font-size:12px;font-weight:600;${
        lastStatusBanner.type === 'err'
          ? 'background:rgba(239,68,68,0.14);border:1px solid rgba(239,68,68,0.4);color:#fca5a5'
          : lastStatusBanner.type === 'ok'
            ? 'background:rgba(34,197,94,0.12);border:1px solid rgba(34,197,94,0.38);color:#86efac'
            : 'background:rgba(250,204,21,0.1);border:1px solid rgba(250,204,21,0.3);color:#fde68a'
      }">${escapeHtml(lastStatusBanner.text)}</div>`
    : '';

  const offlineHtml = ctx.isOffline
    ? `<div style="margin-top:10px;padding:9px 12px;border-radius:10px;background:rgba(245,158,11,0.12);border:1px solid rgba(245,158,11,0.35);color:#fcd34d;font-size:12px">
        ${
          isEn
            ? 'You are currently offline — Evolution preview only; saving and XP claiming resume once online.'
            : 'أنت غير متصل بالإنترنت حالياً — يمكن معاينة التطور فقط، وسيُفعّل الحفظ واستلام XP فور عودة الاتصال.'
        }
      </div>`
    : '';

  const roleLabels = isEn ? ROLE_LABEL_EN : ROLE_LABEL_AR;

  const claimablesHtml =
    ctx.isOwnCard && claimables.length > 0
      ? `
        <div style="margin-top:14px;padding:12px;border-radius:12px;background:rgba(250,204,21,0.07);border:1px solid rgba(250,204,21,0.28)">
          <div style="font-size:13px;font-weight:800;color:#FACC15;margin-bottom:8px">
            ${
              isEn
                ? `Verified Official Matches Ready to Claim XP (${claimables.length})`
                : `مباريات رسمية موثّقة جاهزة لاستلام XP (${claimables.length})`
            }
          </div>
          <div style="display:flex;flex-direction:column;gap:8px">
            ${claimables
              .map(
                (c, idx) => `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:9px 10px;border-radius:10px;background:rgba(0,0,0,0.42);border:1px solid rgba(255,255,255,0.08)">
                <div style="min-width:160px">
                  <div style="font-size:12.5px;font-weight:700;color:#f8fafc">
                    ${isEn ? 'vs' : 'ضد'} ${escapeHtml(c.opponent)} ${c.date ? `<span style="color:#94a3b8;font-weight:500">(${escapeHtml(c.date)})</span>` : ''}
                  </div>
                  <div style="font-size:11px;color:#cbd5e1;margin-top:2px">
                    ${escapeHtml(c.pitchMode)} • ${escapeHtml(translateMatchResult(c.matchResult, lang))} • ${isEn ? 'Role' : 'الدور'}: ${escapeHtml(roleLabels[c.roleAtMatch] || c.roleAtMatch)} • ${isEn ? 'Match Score' : 'تقييم المباراة'}: <strong style="color:#FDE047">${c.matchScore}</strong>
                  </div>
                </div>
                <button
                  type="button"
                  data-evo-claim-idx="${idx}"
                  aria-label="${isEn ? `Claim ${c.xpAwarded} XP from match vs ${escapeHtml(c.opponent)}` : `استلام ${c.xpAwarded} نقطة خبرة من مباراة ${escapeHtml(c.opponent)}`}"
                  ${ctx.isOffline || busyAction ? 'disabled' : ''}
                  style="cursor:pointer;padding:7px 12px;border-radius:10px;border:1px solid rgba(250,204,21,0.55);background:linear-gradient(135deg,#FACC15,#CA8A04);color:#09090b;font-weight:800;font-size:12px;opacity:${ctx.isOffline || busyAction ? '0.55' : '1'}"
                >
                  ${
                    busyAction === `claim:${c.ledgerId}`
                      ? isEn
                        ? 'Claiming...'
                        : 'جارٍ التوثيق...'
                      : isEn
                        ? `Claim +${c.xpAwarded} XP`
                        : `استلام +${c.xpAwarded} XP`
                  }
                </button>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      `
      : ctx.isOwnCard
        ? `
        <div style="margin-top:12px;padding:10px 12px;border-radius:10px;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.08);font-size:12px;color:#94a3b8;line-height:1.55">
          ${
            isEn
              ? 'No new verified official matches waiting to be claimed yet. Link your next report to a <strong>verified match session</strong> in the Match tab; once verified by the captain, claim <strong>40–100 XP</strong> right here.'
              : 'لا توجد مباريات رسمية جديدة بانتظار الاستلام حالياً. اربط تقريرك القادم بـ<strong>جلسة مباراة موثّقة</strong> من تبويب تقرير المباراة، وفور توثيقه من الكابتن سيظهر هنا لاستلام <strong>40–100 XP</strong>.'
          }
        </div>
      `
        : '';

  const statsRowsHtml = STAT6_KEYS.map((key) => {
    const baseVal = Math.round(clamp(safeNum(ctx.baseStats6[key], 60), OVR_MIN, EVO_STAT_CAP));
    const savedGrowthVal = Math.max(0, Math.floor(safeNum(profile.growthStats[key], 0)));
    const currentGrowth = ctx.isOwnCard
      ? Math.max(savedGrowthVal, Math.floor(safeNum(draftGrowth[key], 0)))
      : savedGrowthVal;
    const effVal = Math.min(EVO_STAT_CAP, baseVal + currentGrowth);
    const nextCost = stepStatCost(effVal);
    const canInc =
      ctx.isOwnCard &&
      !ctx.isOffline &&
      !busyAction &&
      nextCost !== null &&
      effVal < EVO_STAT_CAP &&
      remainingApToShow >= nextCost;
    const canDec = ctx.isOwnCard && !ctx.isOffline && !busyAction && currentGrowth > savedGrowthVal;
    const meta = STAT6_META[key];
    const statName = isEn ? meta.labelEn : meta.labelAr;

    return `
      <div style="display:grid;grid-template-columns:minmax(95px,1.2fr) minmax(90px,1fr) auto;align-items:center;gap:8px;padding:9px 10px;border-radius:11px;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07)">
        <div>
          <div style="font-size:12.5px;font-weight:800;color:#f8fafc">${escapeHtml(statName)} <span style="color:#FACC15;font-size:11px">(${key})</span></div>
          <div style="font-size:11px;color:#94a3b8;margin-top:2px">
            ${isEn ? 'Base' : 'أساسي'} ${baseVal}${currentGrowth > 0 ? ` <span style="color:#4ade80;font-weight:700">+${currentGrowth}</span>` : ''}
          </div>
        </div>
        <div style="text-align:center">
          <div style="font-size:18px;font-weight:900;color:${currentGrowth > 0 ? '#FDE047' : '#f8fafc'}">${effVal}</div>
          <div style="font-size:10.5px;color:#94a3b8">
            ${
              nextCost === null
                ? isEn
                  ? 'Max Cap 99'
                  : 'الحد الأقصى 99'
                : isEn
                  ? `Next: ${nextCost} AP`
                  : `التالي: ${nextCost} AP`
            }
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:6px">
          ${
            ctx.isOwnCard
              ? `
            <button
              type="button"
              data-evo-dec="${key}"
              aria-label="${isEn ? `Decrease ${escapeHtml(statName)} upgrade` : `إنقاص تطوير ${escapeHtml(statName)}`}"
              ${canDec ? '' : 'disabled'}
              style="width:32px;height:32px;border-radius:8px;border:1px solid rgba(255,255,255,0.16);background:rgba(255,255,255,0.06);color:#f8fafc;font-size:16px;font-weight:800;cursor:${canDec ? 'pointer' : 'not-allowed'};opacity:${canDec ? '1' : '0.35'}"
            >−</button>
            <button
              type="button"
              data-evo-inc="${key}"
              aria-label="${isEn ? `Increase ${escapeHtml(statName)} for ${nextCost ?? 0} AP` : `زيادة تطوير ${escapeHtml(statName)} بتكلفة ${nextCost ?? 0} AP`}"
              ${canInc ? '' : 'disabled'}
              style="width:32px;height:32px;border-radius:8px;border:1px solid rgba(250,204,21,0.45);background:rgba(250,204,21,0.16);color:#FDE047;font-size:16px;font-weight:800;cursor:${canInc ? 'pointer' : 'not-allowed'};opacity:${canInc ? '1' : '0.35'}"
            >+</button>
          `
              : `<span style="font-size:11px;color:#94a3b8">${currentGrowth > 0 ? (isEn ? `+${currentGrowth} Evo` : `+${currentGrowth} تطور`) : isEn ? 'Base' : 'أساسي'}</span>`
          }
        </div>
      </div>
    `;
  }).join('');

  const actionsHtml = ctx.isOwnCard
    ? `
      <div style="margin-top:12px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button
            type="button"
            data-evo-save="1"
            aria-label="${isEn ? 'Save evolution AP allocation' : 'حفظ توزيع نقاط التطور'}"
            ${!hasDraftChanges || !draftCheck.valid || ctx.isOffline || busyAction ? 'disabled' : ''}
            style="padding:9px 15px;border-radius:10px;border:1px solid rgba(250,204,21,0.6);background:linear-gradient(135deg,#FACC15,#CA8A04);color:#09090b;font-weight:800;font-size:12.5px;cursor:${!hasDraftChanges || !draftCheck.valid || ctx.isOffline || busyAction ? 'not-allowed' : 'pointer'};opacity:${!hasDraftChanges || !draftCheck.valid || ctx.isOffline || busyAction ? '0.45' : '1'}"
          >
            ${
              busyAction === 'save'
                ? isEn
                  ? 'Saving...'
                  : 'جارٍ الحفظ...'
                : isEn
                  ? `Save Evolution (${draftCheck.requiredAp} AP)`
                  : `حفظ التطوير (${draftCheck.requiredAp} AP)`
            }
          </button>
          ${
            hasDraftChanges
              ? `<button
                  type="button"
                  data-evo-discard="1"
                  aria-label="${isEn ? 'Discard unsaved evolution changes' : 'تراجع عن التعديلات غير المحفوظة'}"
                  style="padding:9px 12px;border-radius:10px;border:1px solid rgba(255,255,255,0.18);background:rgba(255,255,255,0.06);color:#e2e8f0;font-weight:700;font-size:12px;cursor:pointer"
                >${isEn ? 'Discard' : 'تراجع'}</button>`
              : ''
          }
        </div>
        <button
          type="button"
          data-evo-respec="1"
          aria-label="${isEn ? 'Respec evolution AP' : 'إعادة توزيع نقاط التطور'}"
          ${!respecCheck.allowed || ctx.isOffline || busyAction ? 'disabled' : ''}
          title="${escapeHtml(respecCheck.reasonAr)}"
          style="padding:8px 12px;border-radius:10px;border:1px solid rgba(248,113,113,0.35);background:rgba(239,68,68,0.08);color:#fca5a5;font-weight:700;font-size:12px;cursor:${!respecCheck.allowed || ctx.isOffline || busyAction ? 'not-allowed' : 'pointer'};opacity:${!respecCheck.allowed || ctx.isOffline || busyAction ? '0.45' : '1'}"
        >
          ${
            busyAction === 'respec'
              ? isEn
                ? 'Resetting...'
                : 'جارٍ الإعادة...'
              : respecCheck.isFreeFirst
                ? isEn
                  ? 'Free Respec (1st)'
                  : 'إعادة توزيع مجانية (الأولى)'
                : isEn
                  ? 'Respec AP'
                  : 'إعادة توزيع النقاط (Respec)'
          }
        </button>
      </div>
      <div style="margin-top:6px;font-size:11px;color:#94a3b8;line-height:1.5">
        ${escapeHtml(respecCheck.reasonAr)} • ${
          isEn
            ? 'Editing your 360-pt Base Card automatically refunds spent AP without losing earned XP.'
            : 'تعديل البطاقة الأساسية (360 نقطة) يعيد نقاط التطور المصروفة لرصيدك تلقائياً دون خسارة XP.'
        }
      </div>
    `
    : '';

  el.innerHTML = `
    <section class="panel" dir="${dir}" data-testid="evolution-panel" style="margin-top:16px;padding:16px;border:1px solid rgba(250,204,21,0.28);background:linear-gradient(180deg,rgba(250,204,21,0.06),rgba(10,10,12,0.92));border-radius:16px">
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap">
        <div>
          <div style="font-size:15.5px;font-weight:900;color:#FACC15">${isEn ? `Match Evolution — ${escapeHtml(playerName)}` : `تطور اللاعب عبر المباريات — ${escapeHtml(playerName)}`}</div>
          <div style="font-size:11.5px;color:#94a3b8;margin-top:3px">
            ${isEn ? 'Base OVR' : 'المستوى الأساسي'} <strong>${ovrPreview.baseOvr}</strong> → ${isEn ? 'Evolved OVR' : 'المستوى المتطوّر'} <strong style="color:#FDE047">${ovrPreview.effectiveOvr}</strong>${ovrPreview.delta > 0 ? ` <span style="color:#4ade80;font-weight:800">(+${ovrPreview.delta})</span>` : ''} • <strong>${XP_PER_AP} XP = 1 AP</strong> • ${isEn ? 'Cap 99' : 'السقف 99'}
          </div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <div style="padding:6px 10px;border-radius:10px;background:rgba(250,204,21,0.12);border:1px solid rgba(250,204,21,0.32);text-align:center;min-width:74px">
            <div style="font-size:10px;color:#fde68a">${isEn ? 'Available AP' : 'AP المتاحة'}</div>
            <div style="font-size:16px;font-weight:900;color:#FACC15">${remainingApToShow}</div>
          </div>
          <div style="padding:6px 10px;border-radius:10px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);text-align:center;min-width:74px">
            <div style="font-size:10px;color:#94a3b8">${isEn ? 'Verified XP' : 'XP الموثّق'}</div>
            <div style="font-size:16px;font-weight:900;color:#f8fafc">${xpInfo.netXp}</div>
          </div>
          <div style="padding:6px 10px;border-radius:10px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);text-align:center;min-width:74px">
            <div style="font-size:10px;color:#94a3b8">${isEn ? 'Evo Matches' : 'مباريات التطور'}</div>
            <div style="font-size:16px;font-weight:900;color:#f8fafc">${profile.verifiedMatchesCount}</div>
          </div>
        </div>
      </div>

      <div style="margin-top:12px">
        <div style="display:flex;justify-content:space-between;font-size:11px;color:#cbd5e1;margin-bottom:4px">
          <span>${isEn ? 'Progress to Next Attribute Point (AP)' : 'التقدّم نحو نقطة التطور التالية (AP)'}</span>
          <span>${xpInfo.xpInCurrentBucket} / ${XP_PER_AP} XP (${isEn ? `${xpInfo.xpRemainingForNextAp} XP left` : `المتبقي ${xpInfo.xpRemainingForNextAp} XP`})</span>
        </div>
        <div style="height:8px;border-radius:999px;background:rgba(255,255,255,0.08);overflow:hidden">
          <div style="height:100%;width:${xpInfo.progressPct}%;background:linear-gradient(90deg,#CA8A04,#FACC15);transition:width 0.25s ease"></div>
        </div>
      </div>

      ${offlineHtml}
      ${bannerHtml}
      ${claimablesHtml}

      <div style="margin-top:14px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap">
          <div style="font-size:13px;font-weight:800;color:#f8fafc">${isEn ? 'Attribute Point Allocation (Cost: 1 / 2 / 3 / 4 / 5 AP by Tier)' : 'توزيع نقاط التطور (التكلفة: 1 / 2 / 3 / 4 / 5 AP حسب المستوى)'}</div>
          <div style="font-size:11px;color:#94a3b8">${isEn ? 'Spent' : 'المصروف'}: ${ctx.isOwnCard ? draftCheck.requiredAp : savedCost} / ${xpInfo.totalAp} AP</div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:8px">
          ${statsRowsHtml}
        </div>
      </div>

      ${actionsHtml}

      ${
        ctx.hasMoreHistory
          ? `<div data-testid="evolution-partial-history" style="margin-top:10px;padding:9px 11px;border-radius:10px;background:rgba(250,204,21,0.08);border:1px solid rgba(250,204,21,0.28);display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
              <span style="font-size:11.5px;color:#fde68a;line-height:1.5">
                ${
                  isEn
                    ? 'Showing the latest page of evolution & match history only (partial log). Older claimable matches may exist.'
                    : 'يتم عرض أحدث صفحة من سجل التطور والمباريات فقط (سجل جزئي). قد توجد مباريات أقدم قابلة للاستلام.'
                }
              </span>
              ${
                ctx.onLoadMoreHistory
                  ? `<button
                      type="button"
                      data-evo-load-more="1"
                      aria-label="${isEn ? 'Load more evolution & match history' : 'تحميل المزيد من سجل التطور والمباريات'}"
                      ${ctx.isOffline || busyAction ? 'disabled' : ''}
                      style="padding:6px 11px;border-radius:8px;border:1px solid rgba(250,204,21,0.45);background:rgba(250,204,21,0.16);color:#FDE047;font-size:11.5px;font-weight:700;cursor:${ctx.isOffline || busyAction ? 'not-allowed' : 'pointer'};opacity:${ctx.isOffline || busyAction ? '0.5' : '1'}"
                    >${busyAction === 'loadMore' ? (isEn ? 'Loading...' : 'جارٍ التحميل...') : isEn ? 'Load More History' : 'تحميل المزيد من السجل'}</button>`
                  : ''
              }
            </div>`
          : ''
      }

      ${
        migration.unlinkedLegacyReportsCount > 0
          ? `<div style="margin-top:10px;padding:8px 10px;border-radius:9px;background:rgba(148,163,184,0.08);border:1px solid rgba(148,163,184,0.2);font-size:11px;color:#cbd5e1;line-height:1.5">
              ${escapeHtml(migration.noteAr)}
            </div>`
          : ''
      }
    </section>
  `;

  el.querySelectorAll<HTMLButtonElement>('[data-evo-claim-idx]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const idx = Number(btn.getAttribute('data-evo-claim-idx'));
      const candidate = claimables[idx];
      if (!candidate || !lastCtx || busyAction) return;
      const curLang = getLang();
      const curEn = curLang === 'en';
      busyAction = `claim:${candidate.ledgerId}`;
      lastStatusBanner = null;
      renderPlayerEvolutionPanel(lastCtx);
      try {
        await lastCtx.onClaimMatch(candidate);
        lastStatusBanner = {
          type: 'ok',
          text: curEn
            ? `Claimed +${candidate.xpAwarded} XP from match vs ${candidate.opponent}!`
            : `تم استلام +${candidate.xpAwarded} XP بنجاح من مباراة ${candidate.opponent}!`,
        };
      } catch (err) {
        lastStatusBanner = {
          type: 'err',
          text:
            formatLocalizedError(err, curLang) ||
            (curEn ? 'Unable to claim XP for this match right now.' : 'تعذر استلام XP لهذه المباراة حالياً.'),
        };
      } finally {
        busyAction = '';
        if (lastCtx) renderPlayerEvolutionPanel(lastCtx);
      }
    });
  });

  el.querySelectorAll<HTMLButtonElement>('[data-evo-inc]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-evo-inc') as Stat6Key | null;
      if (!key || !lastCtx) return;
      const baseVal = Math.round(clamp(safeNum(lastCtx.baseStats6[key], 60), OVR_MIN, EVO_STAT_CAP));
      const cur = Math.max(0, Math.floor(safeNum(draftGrowth[key], 0)));
      if (baseVal + cur >= EVO_STAT_CAP) return;
      const candidateGrowth: Stats6 = { ...draftGrowth, [key]: cur + 1 };
      const check = validateEvolutionAllocation(
        lastCtx.baseStats6,
        candidateGrowth,
        profile.xpEarned,
        profile.xpRevoked,
        getLang()
      );
      if (check.valid) {
        draftGrowth = candidateGrowth;
        lastStatusBanner = null;
        renderPlayerEvolutionPanel(lastCtx);
      }
    });
  });

  el.querySelectorAll<HTMLButtonElement>('[data-evo-dec]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-evo-dec') as Stat6Key | null;
      if (!key || !lastCtx) return;
      const savedVal = Math.max(0, Math.floor(safeNum(profile.growthStats[key], 0)));
      const cur = Math.max(savedVal, Math.floor(safeNum(draftGrowth[key], 0)));
      if (cur <= savedVal) return;
      draftGrowth = { ...draftGrowth, [key]: cur - 1 };
      lastStatusBanner = null;
      renderPlayerEvolutionPanel(lastCtx);
    });
  });

  const discardBtn = el.querySelector<HTMLButtonElement>('[data-evo-discard]');
  if (discardBtn) {
    discardBtn.addEventListener('click', () => {
      if (!lastCtx) return;
      const curEn = getLang() === 'en';
      draftGrowth = { ...profile.growthStats };
      lastStatusBanner = {
        type: 'info',
        text: curEn ? 'Unsaved evolution changes discarded.' : 'تم التراجع عن التعديلات غير المحفوظة.',
      };
      renderPlayerEvolutionPanel(lastCtx);
    });
  }

  const saveBtn = el.querySelector<HTMLButtonElement>('[data-evo-save]');
  if (saveBtn) {
    saveBtn.addEventListener('click', async () => {
      if (!lastCtx || busyAction) return;
      const curLang = getLang();
      const curEn = curLang === 'en';
      const check = validateEvolutionAllocation(
        lastCtx.baseStats6,
        draftGrowth,
        profile.xpEarned,
        profile.xpRevoked,
        curLang
      );
      if (!check.valid) {
        lastStatusBanner = {
          type: 'err',
          text: check.errors[0] || (curEn ? 'Invalid AP allocation.' : 'التوزيع غير صالح.'),
        };
        renderPlayerEvolutionPanel(lastCtx);
        return;
      }
      busyAction = 'save';
      lastStatusBanner = null;
      renderPlayerEvolutionPanel(lastCtx);
      try {
        await lastCtx.onSaveGrowth(check.sanitizedGrowth, check.requiredAp);
        lastStatusBanner = {
          type: 'ok',
          text: curEn
            ? 'Card evolution saved and synced with your squad!'
            : 'تم حفظ تطوير بطاقتك ومزامنته مع الفريق بنجاح.',
        };
      } catch (err) {
        lastStatusBanner = {
          type: 'err',
          text:
            formatLocalizedError(err, curLang) ||
            (curEn ? 'Unable to save evolution right now.' : 'تعذر حفظ التطوير حالياً.'),
        };
      } finally {
        busyAction = '';
        if (lastCtx) renderPlayerEvolutionPanel(lastCtx);
      }
    });
  }

  const respecBtn = el.querySelector<HTMLButtonElement>('[data-evo-respec]');
  if (respecBtn) {
    respecBtn.addEventListener('click', async () => {
      if (!lastCtx || busyAction) return;
      const curLang = getLang();
      const curEn = curLang === 'en';
      busyAction = 'respec';
      lastStatusBanner = null;
      renderPlayerEvolutionPanel(lastCtx);
      try {
        await lastCtx.onRespec();
        draftGrowth = createZeroGrowthStats();
        lastStatusBanner = {
          type: 'ok',
          text: curEn
            ? 'All earned AP safely refunded — reallocate them as you wish!'
            : 'تمت إعادة توزيع جميع نقاطك المتاحة بأمان — يمكنك توزيعها الآن كما تشاء.',
        };
      } catch (err) {
        lastStatusBanner = {
          type: 'err',
          text:
            formatLocalizedError(err, curLang) ||
            (curEn ? 'Unable to respec AP right now.' : 'تعذر تنفيذ إعادة التوزيع حالياً.'),
        };
      } finally {
        busyAction = '';
        if (lastCtx) renderPlayerEvolutionPanel(lastCtx);
      }
    });
  }

  const loadMoreBtn = el.querySelector<HTMLButtonElement>('[data-evo-load-more]');
  if (loadMoreBtn && ctx.onLoadMoreHistory) {
    loadMoreBtn.addEventListener('click', async () => {
      if (!lastCtx || !lastCtx.onLoadMoreHistory || busyAction) return;
      const curLang = getLang();
      const curEn = curLang === 'en';
      busyAction = 'loadMore';
      renderPlayerEvolutionPanel(lastCtx);
      try {
        await lastCtx.onLoadMoreHistory();
      } catch (err) {
        lastStatusBanner = {
          type: 'err',
          text:
            formatLocalizedError(err, curLang) ||
            (curEn ? 'Unable to load older evolution history right now.' : 'تعذر تحميل بقية سجل التطور حالياً.'),
        };
      } finally {
        busyAction = '';
        if (lastCtx) renderPlayerEvolutionPanel(lastCtx);
      }
    });
  }
}

const MaydanEvolutionUiApi = {
  renderPlayerEvolutionPanel,
  resetEvolutionDraft,
};

declare global {
  interface Window {
    MaydanEvolutionUi?: typeof MaydanEvolutionUiApi;
  }
}

if (typeof window !== 'undefined') {
  window.MaydanEvolutionUi = MaydanEvolutionUiApi;
}

export default MaydanEvolutionUiApi;

