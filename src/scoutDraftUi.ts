/**
 * MAYDAN 6V6 — FIRST-ENTRY PLAYER CARD CREATION & SCOUTING DRAFT WIZARD
 * Mobile-first, RTL/LTR-ready interactive wizard for:
 *  1. PLAYER IDENTITY & 6v6 POSITION (Name, Jersey, Foot, optional Age/Height/Weight, Primary & Secondary Pos)
 *  2. TACTICAL ROLE (Specialized 6v6 role for the chosen position)
 *  3. MAYDAN SCOUT TEST (9 branching football situations)
 *  4. ATTRIBUTE DRAFT + PLAYER DNA REVEAL + LIVE ROYAL CRYSTAL CARD REVEAL + SAVE & ENTER MAYDAN
 *
 * Also renders optional respectful Social & Viral modules:
 *  - Guess My DNA (teaser challenge without spoiling Archetype/Role)
 *  - Self vs Team perception breakdown
 *  - Duo Chemistry finder
 *  - 6-Axis Head-to-Head tactical comparison
 */

import {
  POSITIONS_6V6,
  getPosition6v6Info,
  getRolesForPosition,
  getTacticalRoleById,
  buildScoutQuestionsForProfile,
  evaluateScoutTest,
  buildGuessMyDnaChallenge,
  computeSelfVsTeamDiff,
  computeHeadToHead6v6,
  computeDuoChemistry,
  legacyPosToPosition6v6,
  localizePositionInfo,
  localizeTacticalRole,
  localizeArchetype,
  type Position6v6,
  type ScoutAnswersMap,
  type ScoutEvaluationResult,
  type PlayerCompareInput,
} from './playerDnaScout';
import type { Stats6 } from './ratingEngine';
import {
  buildRoyalInteriorSvg,
  buildRoyalFrameSvg,
  buildDefaultHeroPortraitSvg,
  resolveShieldTierKey,
  getRoyalShieldMaterial,
} from './royalCrystalShield';
import {
  getLang,
  dirOf,
  translateFoot,
  translateStat6Short,
  translateStat6Label,
  LANG_CHANGED_EVENT,
  type AppLang,
} from './i18n';

function esc(v: unknown): string {
  return String(v ?? '').replace(/[&<>"']/g, (c) => {
    const map: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return map[c] || c;
  });
}

export type ScoutDraftMode = 'first_entry' | 'discover_dna';

export interface ScoutDraftLaunchOptions {
  mode?: ScoutDraftMode;
  playerId?: string;
  playerName?: string;
  playerPhoto?: string;
  initialPosition6v6?: Position6v6;
  initialSecondaryPos6v6?: Position6v6 | '';
  initialTacticalRoleId?: string;
  initialJersey?: string | number;
  initialFoot?: string;
  initialAge?: string | number;
  initialHeight?: string | number;
  initialWeight?: string | number;
  /** If true, player already has custom 360-pt stats6 saved and gets a non-destructive Preview-Before-Save comparison */
  hasExistingCustomStats?: boolean;
  existingStats6?: Stats6 | null;
  existingOvr?: number | null;
  onSkipFirstEntry?: () => void | Promise<void>;
  onApply: (payload: {
    result: ScoutEvaluationResult;
    playerName: string;
    jersey: string;
    foot: string;
    age?: string;
    height?: string;
    weight?: string;
    /** If false, keeps the existing player's current 360-pt stats6 while adopting the new Tactical Role & DNA Archetype */
    replaceStats6: boolean;
    openManualEdit: boolean;
  }) => void | Promise<void>;
}

interface WizardState {
  step: 'position' | 'role' | 'questions' | 'reveal';
  playerName: string;
  pos6v6: Position6v6;
  secPos6v6: Position6v6 | '';
  jersey: string;
  foot: string;
  age: string;
  height: string;
  weight: string;
  tacticalRoleId: string;
  qIndex: number;
  answers: ScoutAnswersMap;
  result: ScoutEvaluationResult | null;
}

const MODAL_ID = 'maydanScoutDraftModal';
const DRAFT_PROGRESS_PREFIX = 'maydan_scout_draft_progress_v1_';

function getProgressKey(playerId?: string): string {
  return `${DRAFT_PROGRESS_PREFIX}${playerId || 'guest'}`;
}

function loadSavedProgress(playerId?: string): Partial<WizardState> | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(getProgressKey(playerId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function saveProgressToStorage(playerId: string | undefined, state: WizardState): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(
      getProgressKey(playerId),
      JSON.stringify({
        step: state.step === 'reveal' ? 'questions' : state.step,
        playerName: state.playerName,
        pos6v6: state.pos6v6,
        secPos6v6: state.secPos6v6,
        jersey: state.jersey,
        foot: state.foot,
        age: state.age,
        height: state.height,
        weight: state.weight,
        tacticalRoleId: state.tacticalRoleId,
        qIndex: state.qIndex,
        answers: state.answers,
      })
    );
  } catch {
    // Ignore quota errors
  }
}

export function clearSavedScoutProgress(playerId?: string): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.removeItem(getProgressKey(playerId));
  } catch {
    // Ignore
  }
}

function ensureModalContainer(): HTMLElement {
  const lang = getLang();
  const dir = dirOf(lang);
  let modal = document.getElementById(MODAL_ID);
  if (modal) {
    modal.setAttribute('dir', dir);
    modal.setAttribute(
      'aria-label',
      lang === 'en'
        ? 'WELCOME TO MAYDAN — CREATE YOUR PLAYER CARD'
        : 'أهلاً بك في ميدان — اصنع بطاقة لاعبك'
    );
    const boxEl = document.getElementById('maydanScoutDraftBox');
    if (boxEl) boxEl.setAttribute('dir', dir);
    return modal;
  }
  modal = document.createElement('div');
  modal.id = MODAL_ID;
  modal.className = 'modal-bg hidden';
  modal.setAttribute('dir', dir);
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute(
    'aria-label',
    lang === 'en'
      ? 'WELCOME TO MAYDAN — CREATE YOUR PLAYER CARD'
      : 'أهلاً بك في ميدان — اصنع بطاقة لاعبك'
  );
  modal.innerHTML = `<div class="modal-box scout-draft-modal" id="maydanScoutDraftBox" dir="${dir}"></div>`;
  document.body.appendChild(modal);
  return modal;
}

/**
 * Build a live full MAYDAN ROYAL CRYSTAL SHIELD HTML preview for Step 7 (Royal Crystal Card Reveal).
 */
function buildLiveCrystalCardRevealHtml(params: {
  playerName: string;
  photo?: string;
  ovr: number;
  pos6v6: Position6v6;
  jersey: string;
  archetypeEn: string;
  archetypeAr: string;
  roleName: string;
  stats6: Stats6;
  geometrySignature: ScoutEvaluationResult['tacticalRole']['geometrySignature'];
  signatureTraits: string[];
  lang: AppLang;
}): string {
  const isEn = params.lang === 'en';
  const tierKey = resolveShieldTierKey(params.ovr);
  const mat = getRoyalShieldMaterial(tierKey);
  const interiorSvg = buildRoyalInteriorSvg(tierKey, params.geometrySignature)
    .replace(/id="royal/g, 'id="revealRoyal')
    .replace(/url\(#royal/g, 'url(#revealRoyal');
  const frameSvg = buildRoyalFrameSvg(tierKey)
    .replace(/id="royal/g, 'id="revealRoyalFrame')
    .replace(/url\(#royal/g, 'url(#revealRoyalFrame');

  const portraitHtml = params.photo
    ? `<img src="${esc(params.photo)}" alt="${esc(params.playerName)}" class="shield-portrait-img" style="object-position:50% 18%;transform:scale(1.05);" />`
    : `<div class="shield-silhouette">${buildDefaultHeroPortraitSvg(tierKey)
        .replace(/id="defPort/g, 'id="revealDefPort')
        .replace(/url\(#defPort/g, 'url(#revealDefPort')}</div>`;

  const statOrder: Array<keyof Stats6> = ['PAC', 'DRI', 'SHO', 'DEF', 'PAS', 'PHY'];
  const statsList = statOrder.map((k) => ({
    lbl: isEn
      ? k
      : `${translateStat6Short(k, 'ar')} ${k}`,
    val: params.stats6[k],
  }));

  const tierCssClass =
    tierKey === 'icon'
      ? 'tier-icon'
      : tierKey === 'totw'
        ? 'tier-totw'
        : tierKey === 'silver'
          ? 'tier-silver'
          : tierKey === 'bronze'
            ? 'tier-bronze'
            : '';

  const fallbackName = isEn ? 'MAYDAN Player' : 'لاعب ميدان';
  const tierLabel = isEn ? mat.materialNameEn : mat.materialNameAr;
  const archetypeDisplay = isEn
    ? `<bdi dir="ltr">${esc(params.archetypeEn)}</bdi>`
    : `<bdi dir="ltr">${esc(params.archetypeEn)}</bdi> • <bdi dir="rtl">${esc(params.archetypeAr)}</bdi>`;

  return `
    <div class="scout-reveal-card-stage">
      <div class="fifa-shield-outer royal-crystal-shield scout-live-shield ${tierCssClass}">
        <div class="fifa-shield">
          <svg class="shield-interior-svg" viewBox="0 0 340 500" preserveAspectRatio="none" aria-hidden="true">${interiorSvg}</svg>
          <div class="crystal-sheen"></div>
          <svg class="shield-frame-svg" viewBox="0 0 340 500" preserveAspectRatio="none" aria-hidden="true">${frameSvg}</svg>

          <div class="shield-inner">
            <div class="shield-hero">
              <div class="shield-meta">
                <div class="ovr">${params.ovr}</div>
                <div class="form-arrow-pill form-flat">${isEn ? '▬ Steady' : '▬ مستقر'}</div>
                <div class="shield-pos-tag">${esc(params.pos6v6)}</div>
                <div class="shield-jersey-pill">#${esc(params.jersey || '10')}</div>
                <div class="shield-tier-label">${esc(tierLabel)}</div>
              </div>
              <div class="shield-portrait-halo" aria-hidden="true"></div>
              <div class="shield-portrait-wrap ${params.photo ? 'has-photo' : ''}">${portraitHtml}</div>
            </div>

            <div class="shield-diamond-divider" aria-hidden="true"><span class="shield-diamond-gem"></span></div>

            <div class="shield-nameplate">
              <div class="shield-name-row">
                <div class="shield-player-name">${esc(params.playerName || fallbackName)}</div>
              </div>
              <div class="royal-archetype-line">${archetypeDisplay}</div>
              <div class="royal-role-line">${esc(params.roleName)} • ${isEn ? 'Royal Scout Card' : 'بطاقة الكشّاف الملكية'}</div>
            </div>

            <div class="shield-diamond-divider" aria-hidden="true"><span class="shield-diamond-gem"></span></div>

            <div class="fifa-6stats">
              ${statsList
                .map(
                  (s) =>
                    `<div class="f6-item"><span class="f6-val">${s.val}</span><span class="f6-lbl">${esc(s.lbl)}</span></div>`
                )
                .join('')}
            </div>

            <div class="shield-diamond-divider" aria-hidden="true"><span class="shield-diamond-gem"></span></div>

            <div style="text-align:center;margin-top:2px;">
              ${(params.signatureTraits || [])
                .slice(0, 3)
                .map((tr, i) => `<span class="ps-pill ${i === 0 ? 'plus' : ''}">⚡ ${esc(tr)}</span>`)
                .join('')}
            </div>

            <div class="shield-diamond-divider" aria-hidden="true"><span class="shield-diamond-gem"></span></div>

            <div class="grid-3 shield-footer-strip">
              <div><span class="muted">${isEn ? 'Position' : 'المركز'}</span><div class="shield-footer-num">${esc(params.pos6v6)}</div></div>
              <div><span class="muted">${isEn ? 'Budget' : 'الميزانية'}</span><div class="shield-footer-num">360</div></div>
              <div><span class="muted">${isEn ? 'Consistency' : 'الاتساق'}</span><div class="shield-footer-num accent">100%</div></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

let activeWizardLangCleanup: (() => void) | null = null;

export function openScoutDraftModal(opts: ScoutDraftLaunchOptions): void {
  const modal = ensureModalContainer();
  const box = document.getElementById('maydanScoutDraftBox');
  if (!box) return;

  if (activeWizardLangCleanup) {
    activeWizardLangCleanup();
    activeWizardLangCleanup = null;
  }

  const mode: ScoutDraftMode = opts.mode || 'discover_dna';
  modal.classList.toggle('scout-fullscreen-onboarding', mode === 'first_entry');

  const saved = loadSavedProgress(opts.playerId);
  const initPos: Position6v6 = (saved?.pos6v6 as Position6v6) || opts.initialPosition6v6 || 'CM';
  const defaultRole =
    getTacticalRoleById(saved?.tacticalRoleId || opts.initialTacticalRoleId)?.id ||
    getRolesForPosition(initPos)[0]?.id ||
    'cm_box_to_box';

  const initialLang = getLang();
  const rawSavedName = saved?.playerName ?? opts.playerName;
  const fallbackInitName = initialLang === 'en' ? 'MAYDAN Player' : 'لاعب ميدان';

  const state: WizardState = {
    step: saved?.step && saved.step !== 'reveal' ? saved.step : 'position',
    playerName: String(rawSavedName || fallbackInitName),
    pos6v6: initPos,
    secPos6v6: (saved?.secPos6v6 as Position6v6 | '') ?? opts.initialSecondaryPos6v6 ?? '',
    jersey: String(saved?.jersey ?? opts.initialJersey ?? '10'),
    foot: String(saved?.foot ?? opts.initialFoot ?? 'يمين'),
    age: String(saved?.age ?? opts.initialAge ?? ''),
    height: String(saved?.height ?? opts.initialHeight ?? ''),
    weight: String(saved?.weight ?? opts.initialWeight ?? ''),
    tacticalRoleId: defaultRole,
    qIndex: typeof saved?.qIndex === 'number' ? saved.qIndex : 0,
    answers: saved?.answers && typeof saved.answers === 'object' ? { ...saved.answers } : {},
    result: null,
  };

  function closeModal() {
    saveProgressToStorage(opts.playerId, state);
    modal.classList.add('hidden');
    modal.classList.remove('scout-fullscreen-onboarding');
    if (activeWizardLangCleanup) {
      activeWizardLangCleanup();
      activeWizardLangCleanup = null;
    }
  }

  function getProgressPct(lang: AppLang): number {
    if (state.step === 'position') return 15;
    if (state.step === 'role') return 30;
    if (state.step === 'questions') {
      const qs = buildScoutQuestionsForProfile(state.pos6v6, state.tacticalRoleId, lang);
      return Math.round(32 + ((state.qIndex + 1) / qs.length) * 58);
    }
    return 100;
  }

  function render() {
    if (!box) return;
    const lang = getLang();
    const isEn = lang === 'en';
    const dir = dirOf(lang);
    modal.setAttribute('dir', dir);
    box.setAttribute('dir', dir);

    if (!saved?.playerName && !opts.playerName) {
      if (isEn && state.playerName === 'لاعب ميدان') state.playerName = 'MAYDAN Player';
      if (!isEn && state.playerName === 'MAYDAN Player') state.playerName = 'لاعب ميدان';
    }

    if (state.step === 'reveal' && state.result) {
      state.result = evaluateScoutTest({
        position6v6: state.pos6v6,
        secondaryPos6v6: state.secPos6v6,
        tacticalRoleId: state.tacticalRoleId,
        answers: state.answers,
        lang,
      });
    }

    saveProgressToStorage(opts.playerId, state);
    const pct = getProgressPct(lang);

    const isFirstEntry = mode === 'first_entry';
    const kickerText = isFirstEntry
      ? 'WELCOME TO MAYDAN — CREATE YOUR PLAYER CARD'
      : 'MAYDAN PLAYER DNA • SCOUTING DRAFT';
    const titleText = isFirstEntry
      ? (isEn
          ? '👑 Welcome to MAYDAN — Craft Your Royal Crystal Card'
          : '👑 أهلاً بك في ميدان — اصنع بطاقتك الكريستالية الملكية')
      : (isEn
          ? '🧬 Discover Your Football DNA & Tactical Identity'
          : '🧬 اكتشف حمضك الكروي وهويتك التكتيكية');
    const subTitleText = isFirstEntry
      ? 'Your Position. Your Tactical DNA. Your Signature Card.'
      : (isEn
          ? 'Your Position • Tactical Role • Scout Test (9 Situations) • Smart 360-pt Draft'
          : 'مركزك • دورك التكتيكي • اختبار الكشّاف (9 مواقف) • مسودة 360 نقطة ذكية');

    const stepsBarHtml = `
      <div class="scout-journey-pills" aria-label="${isEn ? 'Card creation steps' : 'مراحل صناعة البطاقة'}">
        <span class="scout-journey-pill ${state.step === 'position' ? 'active' : 'done'}">${isEn ? '1. Identity & Position' : '1. الهوية والمركز'}</span>
        <span class="scout-journey-pill ${state.step === 'role' ? 'active' : state.step === 'questions' || state.step === 'reveal' ? 'done' : ''}">${isEn ? '2. Tactical Role' : '2. الدور التكتيكي'}</span>
        <span class="scout-journey-pill ${state.step === 'questions' ? 'active' : state.step === 'reveal' ? 'done' : ''}">${isEn ? '3. Scout Test' : '3. اختبار الكشّاف'}</span>
        <span class="scout-journey-pill ${state.step === 'reveal' ? 'active' : ''}">${isEn ? '4. Royal Card Reveal' : '4. كشف البطاقة الملكية'}</span>
      </div>
    `;

    const headerHtml = `
      <div class="scout-top-bar">
        <div>
          <div class="scout-kicker" dir="ltr">${esc(kickerText)}</div>
          <h2 class="scout-title">${esc(titleText)}</h2>
          <div class="scout-subtitle" dir="${isFirstEntry ? 'ltr' : dir}">${esc(subTitleText)}</div>
        </div>
        <div class="row" style="gap:6px;">
          ${
            isFirstEntry
              ? `<button type="button" id="btnSkipFirstEntryOnboarding" class="icon-btn" style="font-size:0.75rem;padding:6px 10px;">${isEn ? 'Skip Now ⏭️' : 'تخطي الآن ⏭️'}</button>`
              : `<button type="button" id="btnCloseScoutDraft" class="icon-btn" aria-label="${isEn ? 'Close' : 'إغلاق'}">✕</button>`
          }
        </div>
      </div>
      ${stepsBarHtml}
      <div class="scout-progress-track" aria-label="${isEn ? 'Test progress' : 'تقدم الاختبار'}">
        <div class="scout-progress-fill" style="width:${pct}%;"></div>
      </div>
    `;

    let bodyHtml = '';

    if (state.step === 'position') {
      const footOpts: Array<'يمين' | 'يسار' | 'كلتاهما'> = ['يمين', 'يسار', 'كلتاهما'];
      bodyHtml = `
        <div class="scout-step-head">
          <span class="scout-step-pill">${isEn ? 'Stage 1 & 2 • Personal Identity & 6v6 Position' : 'المرحلة 1 & 2 • الهوية الشخصية ومركزك في 6v6'}</span>
          <p class="muted" style="margin:6px 0 0;font-size:0.8rem;">${isEn ? 'Enter your card name and kit number, then pick your primary 6v6 position — zero complex sliders.' : 'أدخل اسم البطاقة ورقم قميصك، ثم اختر مركزك الأساسي في ملعب السداسي 6v6 — بدون أي شرائط تمرير معقدة.'}</p>
        </div>

        <div class="grid-3 scout-identity-row" style="margin-bottom:12px;">
          <div>
            <label class="muted" for="scoutPlayerName">${isEn ? 'Player Name on Card' : 'اسم اللاعب على البطاقة'}</label>
            <input id="scoutPlayerName" type="text" maxlength="32" value="${esc(state.playerName)}" placeholder="${isEn ? 'e.g., Captain Tariq' : 'مثال: كابتن طارق'}" />
          </div>
          <div>
            <label class="muted" for="scoutJersey">${isEn ? 'Kit Number (1–99)' : 'رقم القميص (1–99)'}</label>
            <input id="scoutJersey" type="number" min="1" max="99" value="${esc(state.jersey)}" />
          </div>
          <div>
            <label class="muted" for="scoutFoot">${isEn ? 'Preferred Foot' : 'القدم المفضلة'}</label>
            <select id="scoutFoot">
              ${footOpts
                .map(
                  (f) =>
                    `<option value="${f}" ${state.foot === f ? 'selected' : ''}>${esc(translateFoot(f, lang))}</option>`
                )
                .join('')}
            </select>
          </div>
        </div>

        <div class="scout-step-lbl" style="font-weight:800;font-size:0.82rem;color:#EDD07A;margin-bottom:6px;">${isEn ? 'Choose Your Primary 6v6 Position:' : 'اختر مركزك الأساسي في 6v6 (Primary Position):'}</div>
        <div class="scout-pos-grid" role="radiogroup" aria-label="${isEn ? 'Primary position' : 'المركز الأساسي'}">
          ${POSITIONS_6V6.map((rawPos) => {
            const p = localizePositionInfo(rawPos, lang);
            const active = state.pos6v6 === p.code;
            return `
              <button type="button" data-pick-pos="${esc(p.code)}" class="scout-pos-card ${active ? 'active' : ''}" aria-pressed="${active}">
                <div class="scout-pos-code">${esc(p.code)}</div>
                <div class="scout-pos-ar">${esc(p.labelAr)}</div>
                <div class="scout-pos-desc">${esc(p.shortDescAr)}</div>
              </button>
            `;
          }).join('')}
        </div>

        <div class="grid-4 scout-identity-row" style="margin-top:10px;">
          <div>
            <label class="muted" for="scoutSecPos">${isEn ? 'Secondary Position (Optional)' : 'المركز الثانوي (اختياري)'}</label>
            <select id="scoutSecPos">
              <option value="">${isEn ? 'None' : 'لا يوجد'}</option>
              ${POSITIONS_6V6.filter((p) => p.code !== state.pos6v6)
                .map((rawPos) => {
                  const p = localizePositionInfo(rawPos, lang);
                  return `<option value="${esc(p.code)}" ${state.secPos6v6 === p.code ? 'selected' : ''}>${esc(p.code)} — ${esc(p.labelAr)}</option>`;
                })
                .join('')}
            </select>
          </div>
          <div>
            <label class="muted" for="scoutAge">${isEn ? 'Age (Optional)' : 'العمر (اختياري)'}</label>
            <input id="scoutAge" type="number" min="10" max="70" value="${esc(state.age)}" placeholder="24" />
          </div>
          <div>
            <label class="muted" for="scoutHeight">${isEn ? 'Height cm (Optional)' : 'الطول cm (اختياري)'}</label>
            <input id="scoutHeight" type="number" min="130" max="220" value="${esc(state.height)}" placeholder="178" />
          </div>
          <div>
            <label class="muted" for="scoutWeight">${isEn ? 'Weight kg (Optional)' : 'الوزن kg (اختياري)'}</label>
            <input id="scoutWeight" type="number" min="40" max="150" value="${esc(state.weight)}" placeholder="74" />
          </div>
        </div>
        <p class="muted" style="font-size:0.72rem;margin:6px 0 0;">${isEn ? 'Fair-play note: your kit number is purely visual and never inflates OVR or changes your tactical role.' : 'ملاحظة عادلة: رقم القميص يمنح بطاقتك حضوراً رمزياً فقط ولا يرفع OVR أو يغيّر أسلوب لعبك تلقائياً.'}</p>

        <div class="scout-nav-row">
          ${
            isFirstEntry
              ? `<button type="button" id="btnScoutCancel" class="icon-btn">${isEn ? 'Skip & finish card later' : 'تخطي وإكمال البطاقة لاحقاً'}</button>`
              : `<button type="button" id="btnScoutCancel" class="icon-btn">${isEn ? 'Cancel' : 'إلغاء'}</button>`
          }
          <button type="button" id="btnScoutToRole" class="btn-primary">${isEn ? 'Next: Choose Tactical Role →' : 'التالي: اختيار الدور التكتيكي ←'}</button>
        </div>
      `;
    } else if (state.step === 'role') {
      const roles = getRolesForPosition(state.pos6v6).map((r) => localizeTacticalRole(r, lang));
      if (!roles.some((r) => r.id === state.tacticalRoleId) && roles[0]) {
        state.tacticalRoleId = roles[0].id;
      }
      const activeRole = roles.find((r) => r.id === state.tacticalRoleId) || roles[0];
      const posInfo = localizePositionInfo(getPosition6v6Info(state.pos6v6), lang);

      bodyHtml = `
        <div class="scout-step-head">
          <span class="scout-step-pill">${isEn ? `Stage 3 • Tactical Role (${esc(posInfo.code)} — ${esc(posInfo.labelAr)})` : `المرحلة 3 • الدور التكتيكي (${esc(posInfo.code)} — ${esc(posInfo.labelAr)})`}</span>
          <p class="muted" style="margin:6px 0 0;font-size:0.8rem;">${isEn ? 'The same position can be played with completely different mentalities — choose the role closest to your real pitch style.' : 'نفس المركز يمكن لعبه بعقليات مختلفة تماماً — اختر الدور الأقرب لأسلوبك الحقيقي داخل الملعب.'}</p>
        </div>

        <div class="scout-role-pills">
          ${roles
            .map(
              (r) => `
              <button type="button" data-pick-role="${esc(r.id)}" class="scout-role-chip ${r.id === activeRole.id ? 'active' : ''}">
                <strong>${esc(r.nameAr)}</strong>
                ${isEn ? '' : `<span class="scout-role-en">${esc(r.nameEn)}</span>`}
              </button>
            `
            )
            .join('')}
        </div>

        ${
          activeRole
            ? `
          <div class="scout-role-sheet">
            <div class="row between" style="gap:8px;margin-bottom:6px;">
              <div>
                <div style="font-weight:900;color:#EDD07A;font-size:0.98rem;">${esc(activeRole.nameAr)}</div>
                ${isEn ? '' : `<div style="font-size:0.74rem;color:#CBD5E1;letter-spacing:0.05em;">${esc(activeRole.nameEn.toUpperCase())}</div>`}
              </div>
              <span class="badge">⚖️ ${esc(activeRole.weightSummaryAr)}</span>
            </div>
            <p style="margin:0 0 10px;font-size:0.82rem;color:#F3F4F6;">${esc(activeRole.shortAr)}</p>
            <div class="scout-duty-grid">
              <div class="scout-duty-box">
                <div class="scout-duty-lbl">${isEn ? '⚽ On-Ball' : '⚽ بالكرة (On-Ball)'}</div>
                <div>${esc(activeRole.onBallAr)}</div>
              </div>
              <div class="scout-duty-box">
                <div class="scout-duty-lbl">${isEn ? '🏃 Off-Ball' : '🏃 بدون كرة (Off-Ball)'}</div>
                <div>${esc(activeRole.offBallAr)}</div>
              </div>
              <div class="scout-duty-box">
                <div class="scout-duty-lbl">${isEn ? '🛡️ Defensive Duties' : '🛡️ الواجب الدفاعي'}</div>
                <div>${esc(activeRole.defensiveDutiesAr)}</div>
              </div>
              <div class="scout-duty-box">
                <div class="scout-duty-lbl">${isEn ? '🎯 Ideal Role Profile' : '🎯 اللاعب المثالي للدور'}</div>
                <div>${esc(activeRole.idealPlayerAr)}</div>
              </div>
            </div>
            <div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap;">
              ${activeRole.coreTraitsAr.map((tr) => `<span class="badge">✦ ${esc(tr)}</span>`).join('')}
            </div>
          </div>
        `
            : ''
        }

        <div class="scout-nav-row">
          <button type="button" id="btnScoutBackPos" class="icon-btn">${isEn ? '← Back' : '→ السابق'}</button>
          <button type="button" id="btnScoutStartQuestions" class="btn-primary">${isEn ? 'Start Scout Test (9 Situations) →' : 'ابدأ اختبار الكشّاف (9 مواقف) ←'}</button>
        </div>
      `;
    } else if (state.step === 'questions') {
      const qs = buildScoutQuestionsForProfile(state.pos6v6, state.tacticalRoleId, lang);
      if (state.qIndex >= qs.length) state.qIndex = 0;
      const q = qs[state.qIndex] || qs[0];
      const selectedOptId = state.answers[q.id] || '';
      const isLast = state.qIndex === qs.length - 1;
      const badgeLabel = isEn ? q.typeBadgeEn : `${q.typeBadgeAr} • ${q.typeBadgeEn}`;

      bodyHtml = `
        <div class="scout-step-head">
          <div class="row between" style="gap:8px;">
            <span class="scout-step-pill">${esc(badgeLabel)}</span>
            <span class="muted" style="font-size:0.76rem;font-weight:800;">${isEn ? `Situation ${state.qIndex + 1} of ${qs.length}` : `موقف ${state.qIndex + 1} من ${qs.length}`}</span>
          </div>
          <h3 class="scout-q-prompt">${esc(q.promptAr)}</h3>
          <p class="muted" style="margin:4px 0 0;font-size:0.76rem;">${esc(q.contextAr)}</p>
        </div>

        <div class="scout-options-list" role="radiogroup" aria-label="${isEn ? 'Tactical situation options' : 'خيارات الموقف التكتيكي'}">
          ${q.options
            .map((o, idx) => {
              const active = selectedOptId === o.id;
              const letter = ['A', 'B', 'C', 'D'][idx] || '•';
              return `
                <button type="button" data-pick-opt="${esc(o.id)}" class="scout-opt-btn ${active ? 'active' : ''}" aria-pressed="${active}">
                  <span class="scout-opt-letter">${letter}</span>
                  <span class="scout-opt-body">
                    <strong class="scout-opt-title">${esc(o.labelAr)}</strong>
                    <span class="scout-opt-sub">${esc(o.subAr)}</span>
                  </span>
                </button>
              `;
            })
            .join('')}
        </div>

        <div class="scout-nav-row">
          <button type="button" id="btnScoutPrevQ" class="icon-btn">${isEn ? '← Previous' : '→ السابق'}</button>
          <button type="button" id="btnScoutNextQ" class="btn-primary" ${selectedOptId ? '' : 'disabled'}>
            ${
              isLast
                ? (isEn ? '👑 Reveal DNA & Royal Crystal Card' : '👑 كشف الحمض الكروي وبطاقتك الكريستالية')
                : (isEn ? 'Next Situation →' : 'الموقف التالي ←')
            }
          </button>
        </div>
      `;
    } else if (state.step === 'reveal' && state.result) {
      const r = state.result;
      const arch = localizeArchetype(r.primaryArchetype, lang);
      const roleLoc = localizeTacticalRole(r.tacticalRole, lang);
      const s6 = r.draftedStats6;
      const statKeys: Array<keyof Stats6> = ['PAC', 'DRI', 'SHO', 'DEF', 'PAS', 'PHY'];
      const statsArr: Array<{ k: keyof Stats6; lbl: string; val: number; oldVal?: number }> = statKeys.map((k) => ({
        k,
        lbl: `${translateStat6Label(k, lang)} ${k}`,
        val: s6[k],
        oldVal: opts.existingStats6?.[k],
      }));

      const signatureTraits = (arch.signatureTraitsAr && arch.signatureTraitsAr.length)
        ? arch.signatureTraitsAr
        : roleLoc.coreTraitsAr;

      const liveCardHtml = buildLiveCrystalCardRevealHtml({
        playerName: state.playerName || opts.playerName || (isEn ? 'MAYDAN Player' : 'لاعب ميدان'),
        photo: opts.playerPhoto,
        ovr: r.roleWeightedOvr,
        pos6v6: r.position6v6,
        jersey: state.jersey || '10',
        archetypeEn: arch.titleEn,
        archetypeAr: arch.titleAr,
        roleName: isEn ? roleLoc.nameEn : roleLoc.nameAr,
        stats6: s6,
        geometrySignature: r.tacticalRole.geometrySignature,
        signatureTraits,
        lang,
      });

      const showOldPlayerComparison = Boolean(opts.hasExistingCustomStats && opts.existingStats6);

      bodyHtml = `
        <div class="scout-reveal-master-grid">
          <!-- Step 7: Live Royal Crystal Card Reveal -->
          <div class="scout-reveal-card-col">
            <div class="scout-step-pill" style="margin-bottom:8px;display:inline-block;">${isEn ? '👑 ROYAL CRYSTAL CARD REVEAL' : '👑 ROYAL CRYSTAL CARD REVEAL • بطاقتك الملكية'}</div>
            ${liveCardHtml}
          </div>

          <!-- Steps 5 & 6: Player DNA Reveal + 360 Attribute Draft -->
          <div class="scout-reveal-info-col">
            <div class="scout-reveal-banner">
              <div class="scout-reveal-emoji">${esc(arch.emoji)}</div>
              <div class="scout-reveal-en" dir="ltr">${esc(arch.titleEn)}</div>
              ${isEn ? '' : `<h3 class="scout-reveal-ar">${esc(arch.titleAr)}</h3>`}
              <div class="scout-reveal-meta">
                <span class="badge">${esc(r.position6v6)} • ${esc(isEn ? roleLoc.nameEn : roleLoc.nameAr)}</span>
                <span class="badge">${isEn ? 'Starting OVR:' : 'OVR ابتدائي:'} <strong>${r.roleWeightedOvr}</strong></span>
                <span class="badge">${isEn ? `Decision Consistency: ${r.consistencyScore}%` : `اتساق القرار: ${r.consistencyScore}%`}</span>
              </div>
              <p style="margin:8px 0 0;font-size:0.82rem;color:#E5E7EB;">${esc(arch.tacticalDefAr)}</p>
            </div>

            <div class="scout-reveal-grid">
              <div class="scout-duty-box">
                <div class="scout-duty-lbl">${isEn ? '💪 Main Strength' : '💪 نقطة القوة الرئيسية (Main Strength)'}</div>
                <div>${esc(r.tacticalSignatureAr)}</div>
              </div>
              <div class="scout-duty-box" style="border-color:rgba(244,63,94,0.34);">
                <div class="scout-duty-lbl" style="color:#fda4af;">${isEn ? '⚠️ Main Weakness to Grow' : '⚠️ نقطة الضعف للتطوير (Main Weakness)'}</div>
                <div>${esc(r.weaknessAr)}</div>
              </div>
              <div class="scout-duty-box">
                <div class="scout-duty-lbl">${isEn ? '⚡ Top 3 Unlocked PlayStyles' : '⚡ أبرز 3 PlayStyles وسمات مفتوحة'}</div>
                <div class="row" style="gap:5px;flex-wrap:wrap;margin-top:4px;">
                  ${signatureTraits.slice(0, 3).map((tr, i) => `<span class="badge">${i === 0 ? '⚡ ' : '✦ '}${esc(tr)}</span>`).join('')}
                </div>
              </div>
              <div class="scout-duty-box">
                <div class="scout-duty-lbl">${isEn ? '🏟️ Best Tactical Environment' : '🏟️ أفضل بيئة تكتيكية لك'}</div>
                <div>${esc(arch.bestEnvironmentAr)}</div>
              </div>
            </div>

            ${
              r.gkTraitsAr.length
                ? `<div class="scout-duty-box" style="margin-top:8px;">
                     <div class="scout-duty-lbl">${isEn ? '🧤 Specialist Goalkeeping Traits' : '🧤 سمات الحراسة التخصصية'}</div>
                     <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:4px;">${r.gkTraitsAr.map((tr) => `<span class="badge">${esc(tr)}</span>`).join('')}</div>
                   </div>`
                : ''
            }

            <div class="scout-drafted-box">
              <div class="row between" style="margin-bottom:6px;flex-wrap:wrap;gap:4px;">
                <strong style="color:#EDD07A;font-size:0.82rem;">${isEn ? '📊 Automated Attribute Draft (Exact 360 pts)' : '📊 مسودة الإحصائيات التلقائية (360 نقطة مضبوطة)'}</strong>
                <span class="muted" style="font-size:0.72rem;">${isEn ? 'Sum = 360 • Derived from position, role & answers' : 'مجموع = 360 • مشتقة من مركزك ودورك وإجاباتك'}</span>
              </div>
              ${
                showOldPlayerComparison
                  ? `<div class="muted" style="font-size:0.73rem;margin-bottom:6px;color:#FDE68A;">${isEn ? `🛡️ Card Protection: You already have saved stats (OVR ${opts.existingOvr || '—'}). You can apply the new draft or save only your Tactical DNA while keeping your current numbers unchanged.` : `🛡️ حماية بطاقتك الحالية: لديك توزيع سابق محفوظ (OVR ${opts.existingOvr || '—'}). يمكنك اعتماد المسودة الجديدة أو حفظ هويتك التكتيكية فقط مع الإبقاء على أرقامك الحالية دون تغيير.`}</div>`
                  : ''
              }
              <div class="scout-drafted-stats">
                ${statsArr
                  .map(
                    (st) => `
                  <div class="scout-stat-chip">
                    <span class="muted" style="font-size:0.72rem;">${esc(st.lbl)}</span>
                    <strong style="color:#EDD07A;font-size:0.98rem;">
                      ${st.val}
                      ${
                        showOldPlayerComparison && typeof st.oldVal === 'number'
                          ? `<span class="muted" style="font-size:0.68rem;font-weight:600;"> (${isEn ? 'Current' : 'الحالي'}: ${st.oldVal})</span>`
                          : ''
                      }
                    </strong>
                  </div>
                `
                  )
                  .join('')}
              </div>
            </div>
          </div>
        </div>

        <div class="scout-nav-row" style="flex-wrap:wrap;margin-top:14px;">
          <button type="button" id="btnScoutRedoQ" class="icon-btn">${isEn ? '← Review Answers' : '→ مراجعة الإجابات'}</button>
          <div class="row" style="gap:8px;flex-wrap:wrap;">
            ${
              showOldPlayerComparison
                ? `<button type="button" id="btnScoutKeepOldStats" class="icon-btn" style="border-color:rgba(216,178,86,0.45);color:#FEF3C7;">${isEn ? '🧬 Save DNA & Keep Current Stats' : '🧬 حفظ الهوية والاحتفاظ بأرقامي الحالية'}</button>`
                : `<button type="button" id="btnScoutApplyManual" class="icon-btn">${isEn ? '⚙️ Open Advanced Card Editor' : '⚙️ فتح محرر البطاقة المتقدم'}</button>`
            }
            <button type="button" id="btnScoutApplyCard" class="btn-primary">
              ${
                isFirstEntry
                  ? (isEn ? '👑 Save & Enter MAYDAN' : '👑 حفظ البطاقة والدخول إلى ميدان (Save & Enter MAYDAN)')
                  : (isEn ? '👑 Apply Draft & Update Royal Card' : '👑 اعتماد المسودة وتحديث بطاقتي الملكية')
              }
            </button>
          </div>
        </div>
      `;
    }

    box.innerHTML = headerHtml + bodyHtml;

    // Bind events
    document.getElementById('btnCloseScoutDraft')?.addEventListener('click', closeModal);
    document.getElementById('btnSkipFirstEntryOnboarding')?.addEventListener('click', async () => {
      modal.classList.add('hidden');
      modal.classList.remove('scout-fullscreen-onboarding');
      if (activeWizardLangCleanup) {
        activeWizardLangCleanup();
        activeWizardLangCleanup = null;
      }
      await opts.onSkipFirstEntry?.();
    });
    document.getElementById('btnScoutCancel')?.addEventListener('click', async () => {
      if (isFirstEntry && opts.onSkipFirstEntry) {
        modal.classList.add('hidden');
        modal.classList.remove('scout-fullscreen-onboarding');
        if (activeWizardLangCleanup) {
          activeWizardLangCleanup();
          activeWizardLangCleanup = null;
        }
        await opts.onSkipFirstEntry();
      } else {
        closeModal();
      }
    });

    if (state.step === 'position') {
      document.getElementById('scoutPlayerName')?.addEventListener('input', (e) => {
        state.playerName = (e.target as HTMLInputElement).value;
        saveProgressToStorage(opts.playerId, state);
      });
      box.querySelectorAll<HTMLButtonElement>('[data-pick-pos]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const code = btn.dataset.pickPos as Position6v6;
          state.pos6v6 = code;
          if (state.secPos6v6 === code) state.secPos6v6 = '';
          const roles = getRolesForPosition(code);
          if (roles[0]) state.tacticalRoleId = roles[0].id;
          render();
        });
      });
      document.getElementById('scoutSecPos')?.addEventListener('change', (e) => {
        state.secPos6v6 = ((e.target as HTMLSelectElement).value || '') as Position6v6 | '';
        saveProgressToStorage(opts.playerId, state);
      });
      document.getElementById('scoutJersey')?.addEventListener('input', (e) => {
        state.jersey = (e.target as HTMLInputElement).value;
        saveProgressToStorage(opts.playerId, state);
      });
      document.getElementById('scoutFoot')?.addEventListener('change', (e) => {
        state.foot = (e.target as HTMLSelectElement).value;
        saveProgressToStorage(opts.playerId, state);
      });
      document.getElementById('scoutAge')?.addEventListener('input', (e) => {
        state.age = (e.target as HTMLInputElement).value;
        saveProgressToStorage(opts.playerId, state);
      });
      document.getElementById('scoutHeight')?.addEventListener('input', (e) => {
        state.height = (e.target as HTMLInputElement).value;
        saveProgressToStorage(opts.playerId, state);
      });
      document.getElementById('scoutWeight')?.addEventListener('input', (e) => {
        state.weight = (e.target as HTMLInputElement).value;
        saveProgressToStorage(opts.playerId, state);
      });
      document.getElementById('btnScoutToRole')?.addEventListener('click', () => {
        state.step = 'role';
        render();
      });
    } else if (state.step === 'role') {
      box.querySelectorAll<HTMLButtonElement>('[data-pick-role]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.tacticalRoleId = btn.dataset.pickRole || state.tacticalRoleId;
          render();
        });
      });
      document.getElementById('btnScoutBackPos')?.addEventListener('click', () => {
        state.step = 'position';
        render();
      });
      document.getElementById('btnScoutStartQuestions')?.addEventListener('click', () => {
        state.step = 'questions';
        state.qIndex = 0;
        render();
      });
    } else if (state.step === 'questions') {
      const qs = buildScoutQuestionsForProfile(state.pos6v6, state.tacticalRoleId, lang);
      const q = qs[state.qIndex] || qs[0];
      box.querySelectorAll<HTMLButtonElement>('[data-pick-opt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.answers[q.id] = btn.dataset.pickOpt || '';
          render();
        });
      });
      document.getElementById('btnScoutPrevQ')?.addEventListener('click', () => {
        if (state.qIndex > 0) {
          state.qIndex -= 1;
        } else {
          state.step = 'role';
        }
        render();
      });
      document.getElementById('btnScoutNextQ')?.addEventListener('click', () => {
        if (!state.answers[q.id]) return;
        if (state.qIndex < qs.length - 1) {
          state.qIndex += 1;
          render();
        } else {
          state.result = evaluateScoutTest({
            position6v6: state.pos6v6,
            secondaryPos6v6: state.secPos6v6,
            tacticalRoleId: state.tacticalRoleId,
            answers: state.answers,
            lang: getLang(),
          });
          state.step = 'reveal';
          render();
        }
      });
    } else if (state.step === 'reveal' && state.result) {
      const finalRes = state.result;
      document.getElementById('btnScoutRedoQ')?.addEventListener('click', () => {
        const qs = buildScoutQuestionsForProfile(state.pos6v6, state.tacticalRoleId, getLang());
        state.qIndex = qs.length - 1;
        state.step = 'questions';
        render();
      });
      const applyHandler = async (replaceStats6: boolean, openManualEdit: boolean) => {
        clearSavedScoutProgress(opts.playerId);
        modal.classList.add('hidden');
        modal.classList.remove('scout-fullscreen-onboarding');
        if (activeWizardLangCleanup) {
          activeWizardLangCleanup();
          activeWizardLangCleanup = null;
        }
        const curLang = getLang();
        await opts.onApply({
          result: finalRes,
          playerName: (state.playerName || opts.playerName || (curLang === 'en' ? 'MAYDAN Player' : 'لاعب ميدان')).trim(),
          jersey: state.jersey || '10',
          foot: state.foot || 'يمين',
          age: state.age,
          height: state.height,
          weight: state.weight,
          replaceStats6,
          openManualEdit,
        });
      };
      document.getElementById('btnScoutApplyCard')?.addEventListener('click', () => applyHandler(true, false));
      document.getElementById('btnScoutApplyManual')?.addEventListener('click', () => applyHandler(true, true));
      document.getElementById('btnScoutKeepOldStats')?.addEventListener('click', () => applyHandler(false, false));
    }
  }

  if (typeof window !== 'undefined') {
    const onLangChanged = () => {
      if (!modal.classList.contains('hidden')) {
        render();
      }
    };
    window.addEventListener(LANG_CHANGED_EVENT, onLangChanged);
    activeWizardLangCleanup = () => window.removeEventListener(LANG_CHANGED_EVENT, onLangChanged);
  }

  modal.classList.remove('hidden');
  render();
}

// ---------------------------------------------------------------------------
// SOCIAL & VIRAL HUB RENDERER (Guess My DNA, Self vs Team, Duo Chemistry)
// ---------------------------------------------------------------------------
export interface SocialHubInput {
  player: {
    id: string;
    name: string;
    position6v6: Position6v6;
    tacticalRoleId: string;
    archetypeId?: string;
    archetypeEn?: string;
    archetypeAr?: string;
    onBallAr?: string;
    offBallAr?: string;
    stats6: Stats6;
    skills?: Record<string, number>;
    selfOvr: number;
    finalOvr: number;
    peerAvg10: number | null;
    captainScore10: number | null;
    verifiedMatches: number;
  };
  teammates: Array<{
    id: string;
    name: string;
    position6v6: Position6v6;
    tacticalRoleId?: string;
    stats6: Stats6;
    skills?: Record<string, number>;
  }>;
  onToast?: (msg: string) => void;
}

let lastSocialHubMount: { container: HTMLElement; input: SocialHubInput } | null = null;
let socialHubLangListenerBound = false;

export function renderSocialDnaHub(container: HTMLElement | null, input: SocialHubInput): void {
  if (!container) return;
  lastSocialHubMount = { container, input };
  if (!socialHubLangListenerBound && typeof window !== 'undefined') {
    socialHubLangListenerBound = true;
    window.addEventListener(LANG_CHANGED_EVENT, () => {
      if (lastSocialHubMount && lastSocialHubMount.container.isConnected) {
        renderSocialDnaHub(lastSocialHubMount.container, lastSocialHubMount.input);
      }
    });
  }

  const lang = getLang();
  const isEn = lang === 'en';
  container.setAttribute('dir', dirOf(lang));

  const p = input.player;
  const rawRole =
    getTacticalRoleById(p.tacticalRoleId) ||
    getRolesForPosition(p.position6v6)[0];
  const role = localizeTacticalRole(rawRole, lang);

  const syntheticArchetype = {
    id: p.archetypeId || 'tempo_architect',
    titleEn: p.archetypeEn || 'THE TEMPO ARCHITECT',
    titleAr: p.archetypeAr || 'مهندس الإيقاع',
    emoji: '🧬',
    tacticalDefAr: '',
    signatureTraitsAr: [],
    onBallAr: p.onBallAr || role.onBallAr,
    offBallAr: p.offBallAr || role.offBallAr,
    weaknessAr: '',
    bestEnvironmentAr: '',
    tacticalSignatureAr: '',
  };

  const guess = buildGuessMyDnaChallenge({
    playerName: p.name,
    position6v6: p.position6v6,
    tacticalRole: rawRole,
    archetype: syntheticArchetype,
    stats6: p.stats6,
    ovr: p.finalOvr,
    lang,
  });

  const selfVsTeam = computeSelfVsTeamDiff({
    selfOvr: p.selfOvr,
    peerAvg10: p.peerAvg10,
    captainScore10: p.captainScore10,
    verifiedMatches: p.verifiedMatches,
    lang,
  });

  const others = input.teammates.filter((t) => t.id !== p.id);
  const selectedMateId = container.dataset.selectedMateId || (others[0] ? others[0].id : '');
  const mate = others.find((t) => t.id === selectedMateId) || others[0] || null;
  const duo = mate
    ? computeDuoChemistry(
        { name: p.name, position6v6: p.position6v6, tacticalRoleId: p.tacticalRoleId, stats6: p.stats6, skills: p.skills },
        { name: mate.name, position6v6: mate.position6v6, tacticalRoleId: mate.tacticalRoleId, stats6: mate.stats6, skills: mate.skills },
        lang
      )
    : null;

  container.innerHTML = `
    <div class="social-dna-grid">
      <!-- 1. Guess My DNA -->
      <div class="item-box social-dna-panel">
        <div class="row between" style="margin-bottom:6px;">
          <strong style="color:#EDD07A;">${isEn ? 'Guess My Football DNA' : 'تحدّي خمّن حمضي الكروي'}</strong>
          <span class="badge">${isEn ? 'Guess My DNA' : 'تحدّي الهوية'}</span>
        </div>
        <p class="muted" style="font-size:0.74rem;margin:0 0 8px;">${isEn ? 'Share tactical clues with your squad without spoiling your archetype or role — let them guess!' : 'شارك تلميحات أسلوبك مع فريقك دون كشف لقبك أو دورك التكتيكي، ودعهم يخمّنون!'}</p>
        <div class="scout-clue-list">
          ${guess.cluesAr.map((c) => `<div class="scout-clue-item">• ${esc(c)}</div>`).join('')}
        </div>
        <div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap;">
          <button type="button" id="btnCopyGuessDna" class="btn-primary" style="flex:1;min-height:38px;font-size:0.76rem;padding:6px 10px;">${isEn ? 'Copy Challenge to Share' : 'نسخ التحدّي للمشاركة'}</button>
          <button type="button" id="btnRevealGuessAns" class="icon-btn" style="min-height:38px;font-size:0.74rem;">${isEn ? 'Reveal Answer' : 'إظهار الإجابة'}</button>
        </div>
        <div id="guessDnaAnsBox" class="hidden" style="margin-top:6px;padding:7px 9px;border-radius:10px;background:rgba(216,178,86,0.12);border:1px solid rgba(216,178,86,0.34);font-size:0.75rem;color:#FEF3C7;">
          ${isEn ? 'Answer:' : 'الإجابة الصحيحة:'} <strong>${esc(guess.answerHintAr)}</strong>
        </div>
      </div>

      <!-- 2. Self vs Team -->
      <div class="item-box social-dna-panel">
        <div class="row between" style="margin-bottom:6px;">
          <strong style="color:#EDD07A;">${isEn ? 'Self vs Team Perception' : 'نظرتي مقابل نظرة الفريق'}</strong>
          <span class="badge">${isEn ? 'Self vs Team' : 'نظرتي مقابل الفريق'}</span>
        </div>
        <div style="font-weight:800;font-size:0.84rem;color:#FFFDF5;margin-bottom:4px;">${esc(selfVsTeam.headlineAr)}</div>
        <p class="muted" style="font-size:0.75rem;margin:0 0 8px;">${esc(selfVsTeam.summaryAr)}</p>
        <div class="grid-2" style="gap:6px;margin-bottom:8px;">
          <div class="scout-stat-chip">
            <span class="muted" style="font-size:0.7rem;">${isEn ? 'Self Rating' : 'تقييمك الذاتي'}</span>
            <strong style="color:#EDD07A;font-size:0.98rem;font-variant-numeric:tabular-nums;">${selfVsTeam.selfOvr}</strong>
          </div>
          <div class="scout-stat-chip">
            <span class="muted" style="font-size:0.7rem;">${isEn ? 'Team Perception' : 'انطباع الفريق'}</span>
            <strong style="color:#93C5FD;font-size:0.98rem;font-variant-numeric:tabular-nums;">${selfVsTeam.teamPerceptionScore !== null ? selfVsTeam.teamPerceptionScore : '—'}</strong>
          </div>
        </div>
        <div style="font-size:0.74rem;color:#D1FAE5;">${esc(selfVsTeam.respectfulTipAr)}</div>
      </div>

      <!-- 3. Duo Chemistry -->
      <div class="item-box social-dna-panel" style="grid-column:1 / -1;">
        <div class="row between" style="gap:8px;margin-bottom:8px;">
          <div>
            <strong style="color:#EDD07A;">${isEn ? 'On-Pitch Duo Chemistry' : 'كيمياء الثنائي داخل الملعب'}</strong>
            <div class="muted" style="font-size:0.73rem;">${isEn ? 'Find the teammate whose 6v6 tactical style complements yours best' : 'اكتشف أكثر زميل يكمل أسلوبك التكتيكي في 6v6'}</div>
          </div>
          ${
            others.length
              ? `<select id="duoMateSelect" style="max-width:200px;">
                  ${others.map((o) => `<option value="${esc(o.id)}" ${mate && o.id === mate.id ? 'selected' : ''}>${esc(o.name)} (${esc(o.position6v6)})</option>`).join('')}
                </select>`
              : ''
          }
        </div>
        ${
          duo && mate
            ? `
          <div class="duo-chem-card">
            <div class="row between" style="gap:8px;">
              <div class="row" style="gap:9px;">
                <span style="font-size:1.45rem;">${esc(duo.emoji)}</span>
                <div>
                  <div style="font-weight:900;color:#EDD07A;font-size:0.92rem;">${esc(isEn ? duo.duoTitleEn : duo.duoTitleAr)}</div>
                  <div class="muted" style="font-size:0.74rem;">${esc(p.name)} (${esc(p.position6v6)}) + ${esc(mate.name)} (${esc(mate.position6v6)})</div>
                </div>
              </div>
              <div class="duo-score-badge">${duo.score}%</div>
            </div>
            <div style="margin-top:8px;font-size:0.78rem;color:#F3F4F6;">${esc(duo.whyItWorksAr)}</div>
            <div style="margin-top:5px;font-size:0.75rem;color:#FDE68A;">⚡ ${esc(duo.comboPlay6v6Ar)}</div>
          </div>
        `
            : `<div class="muted" style="font-size:0.76rem;">${isEn ? 'Join a squad with teammates to unlock Duo Chemistry.' : 'انضم لفريق فيه لاعبون آخرون لاكتشاف كيمياء الثنائيات.'}</div>`
        }
      </div>
    </div>
  `;

  document.getElementById('btnCopyGuessDna')?.addEventListener('click', async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(guess.shareTextAr);
      }
      input.onToast?.(
        isEn
          ? 'Copied "Guess My DNA" challenge — share it with your squad now 🧬'
          : 'تم نسخ تحدّي «خمّن حمضي الكروي» — شاركه مع فريقك الآن 🧬'
      );
    } catch {
      input.onToast?.(
        isEn
          ? 'Football DNA challenge ready to share 🧬'
          : 'تحدّي الحمض الكروي جاهز للمشاركة 🧬'
      );
    }
  });

  document.getElementById('btnRevealGuessAns')?.addEventListener('click', () => {
    document.getElementById('guessDnaAnsBox')?.classList.toggle('hidden');
  });

  document.getElementById('duoMateSelect')?.addEventListener('change', (e) => {
    container.dataset.selectedMateId = (e.target as HTMLSelectElement).value;
    renderSocialDnaHub(container, input);
  });
}

/**
 * Generates clean HTML for the 6-Axis Head-to-Head tactical comparison block
 * (Ball Control, Vision, 1v1, Transitions, Defensive Contribution, Tactical Role Fit).
 */
export function buildHeadToHead6AxisHtml(
  playerA: PlayerCompareInput,
  playerB: PlayerCompareInput
): string {
  const lang = getLang();
  const isEn = lang === 'en';
  const res = computeHeadToHead6v6(playerA, playerB, lang);
  const duo = computeDuoChemistry(playerA, playerB, lang);

  return `
    <div class="item-box h2h-box-l2" dir="${dirOf(lang)}" style="margin:8px 0 0;background:var(--surface-2);border:none;border-radius:12px;padding:12px 14px;">
      <div class="row between" style="margin-bottom:10px;gap:8px;flex-wrap:wrap;">
        <strong style="color:#EDD07A;font-size:0.84rem;display:inline-flex;align-items:center;gap:6px;"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="color:#E5C158;flex-shrink:0;"><path d="M14.5 17.5 3 6V3h3l11.5 11.5"/><path d="M13 19l6-6"/><path d="M16 16l4 4"/><path d="M19 21l2-2"/><path d="M9.5 17.5 21 6V3h-3L6.5 14.5"/><path d="M11 19l-6-6"/><path d="M8 16l-4 4"/><path d="M5 21l-2-2"/></svg><span>${isEn ? 'Tactical Comparison (6 Core 6v6 Axes)' : 'مقارنة تكتيكية (6 محاور حقيقية في 6v6)'}</span></strong>
        <span class="badge" style="display:inline-flex;align-items:center;gap:5px;"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="color:#E5C158;"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg><span>${isEn ? 'Duo Chemistry:' : 'كيمياء الثنائي:'} <strong dir="ltr" style="direction:ltr;unicode-bidi:isolate;font-variant-numeric:tabular-nums;">${duo.score}%</strong></span></span>
      </div>
      <div class="h2h-axes-list">
        ${res.axes
          .map(
            (ax) => `
          <div class="h2h-axis-row">
            <span class="h2h-val ${ax.edge === 'A' ? 'lead' : ''}" dir="ltr" style="direction:ltr;unicode-bidi:isolate;font-variant-numeric:tabular-nums;">${ax.valA}</span>
            <div class="h2h-bar-center">
              <div class="h2h-lbl">${esc(isEn ? ax.labelEn : ax.labelAr)}</div>
              <div class="h2h-split-track">
                <div class="h2h-fill-a" style="width:${Math.round((ax.valA / (ax.valA + ax.valB)) * 100)}%;"></div>
                <div class="h2h-fill-b" style="width:${Math.round((ax.valB / (ax.valA + ax.valB)) * 100)}%;"></div>
              </div>
            </div>
            <span class="h2h-val ${ax.edge === 'B' ? 'lead-b' : ''}" dir="ltr" style="direction:ltr;unicode-bidi:isolate;font-variant-numeric:tabular-nums;">${ax.valB}</span>
          </div>
        `
          )
          .join('')}
      </div>
      <div class="muted" style="margin-top:10px;font-size:0.75rem;color:#E5E7EB;display:flex;align-items:flex-start;gap:6px;"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="color:#E5C158;flex-shrink:0;margin-top:1px;"><circle cx="12" cy="12" r="9"/><polygon points="15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5 15.5 8.5"/></svg><span>${esc(res.summaryAr)}</span></div>
      <div class="muted" style="margin-top:6px;font-size:0.74rem;color:#FDE68A;display:flex;align-items:flex-start;gap:6px;"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="color:#E5C158;flex-shrink:0;margin-top:1px;"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg><span>${isEn ? 'As a duo:' : 'كثنائي معاً:'} <strong>${esc(isEn ? duo.duoTitleEn : duo.duoTitleAr)}</strong> — ${esc(duo.whyItWorksAr)}</span></div>
    </div>
  `;
}

declare global {
  interface Window {
    MaydanScoutUi?: {
      openScoutDraftModal: typeof openScoutDraftModal;
      clearSavedScoutProgress: typeof clearSavedScoutProgress;
      renderSocialDnaHub: typeof renderSocialDnaHub;
      buildHeadToHead6AxisHtml: typeof buildHeadToHead6AxisHtml;
      legacyPosToPosition6v6: typeof legacyPosToPosition6v6;
    };
  }
}

if (typeof window !== 'undefined') {
  window.MaydanScoutUi = {
    openScoutDraftModal,
    clearSavedScoutProgress,
    renderSocialDnaHub,
    buildHeadToHead6AxisHtml,
    legacyPosToPosition6v6,
  };
}
