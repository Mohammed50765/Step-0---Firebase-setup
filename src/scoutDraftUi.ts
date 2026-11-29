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
  let modal = document.getElementById(MODAL_ID);
  if (modal) return modal;
  modal = document.createElement('div');
  modal.id = MODAL_ID;
  modal.className = 'modal-bg hidden';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', 'WELCOME TO MAYDAN — CREATE YOUR PLAYER CARD');
  modal.innerHTML = `<div class="modal-box scout-draft-modal" id="maydanScoutDraftBox"></div>`;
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
  roleNameAr: string;
  stats6: Stats6;
  geometrySignature: ScoutEvaluationResult['tacticalRole']['geometrySignature'];
  signatureTraits: string[];
}): string {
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

  const statsList = [
    { lbl: 'سرعة PAC', val: params.stats6.PAC },
    { lbl: 'مراوغة DRI', val: params.stats6.DRI },
    { lbl: 'تسديد SHO', val: params.stats6.SHO },
    { lbl: 'دفاع DEF', val: params.stats6.DEF },
    { lbl: 'تمرير PAS', val: params.stats6.PAS },
    { lbl: 'لياقة PHY', val: params.stats6.PHY },
  ];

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
                <div class="form-arrow-pill form-flat">▬ مستقر</div>
                <div class="shield-pos-tag">${esc(params.pos6v6)}</div>
                <div class="shield-jersey-pill">#${esc(params.jersey || '10')}</div>
                <div class="shield-tier-label">${esc(mat.materialNameAr)}</div>
              </div>
              <div class="shield-portrait-halo" aria-hidden="true"></div>
              <div class="shield-portrait-wrap ${params.photo ? 'has-photo' : ''}">${portraitHtml}</div>
            </div>

            <div class="shield-diamond-divider" aria-hidden="true"><span class="shield-diamond-gem"></span></div>

            <div class="shield-nameplate">
              <div class="shield-name-row">
                <div class="shield-player-name">${esc(params.playerName || 'لاعب ميدان')}</div>
              </div>
              <div class="royal-archetype-line"><bdi dir="ltr">${esc(params.archetypeEn)}</bdi> • <bdi dir="rtl">${esc(params.archetypeAr)}</bdi></div>
              <div class="royal-role-line">${esc(params.roleNameAr)} • بطاقة الكشّاف الملكية</div>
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
              <div><span class="muted">المركز</span><div class="shield-footer-num">${esc(params.pos6v6)}</div></div>
              <div><span class="muted">الميزانية</span><div class="shield-footer-num">360</div></div>
              <div><span class="muted">الاتساق</span><div class="shield-footer-num accent">100%</div></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

export function openScoutDraftModal(opts: ScoutDraftLaunchOptions): void {
  const modal = ensureModalContainer();
  const box = document.getElementById('maydanScoutDraftBox');
  if (!box) return;

  const mode: ScoutDraftMode = opts.mode || 'discover_dna';
  modal.classList.toggle('scout-fullscreen-onboarding', mode === 'first_entry');

  const saved = loadSavedProgress(opts.playerId);
  const initPos: Position6v6 = (saved?.pos6v6 as Position6v6) || opts.initialPosition6v6 || 'CM';
  const defaultRole =
    getTacticalRoleById(saved?.tacticalRoleId || opts.initialTacticalRoleId)?.id ||
    getRolesForPosition(initPos)[0]?.id ||
    'cm_box_to_box';

  const state: WizardState = {
    step: saved?.step && saved.step !== 'reveal' ? saved.step : 'position',
    playerName: String(saved?.playerName ?? opts.playerName ?? 'لاعب ميدان'),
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
  }

  function getProgressPct(): number {
    if (state.step === 'position') return 15;
    if (state.step === 'role') return 30;
    if (state.step === 'questions') {
      const qs = buildScoutQuestionsForProfile(state.pos6v6, state.tacticalRoleId);
      return Math.round(32 + ((state.qIndex + 1) / qs.length) * 58);
    }
    return 100;
  }

  function render() {
    if (!box) return;
    saveProgressToStorage(opts.playerId, state);
    const pct = getProgressPct();

    const isFirstEntry = mode === 'first_entry';
    const kickerText = isFirstEntry
      ? 'WELCOME TO MAYDAN — CREATE YOUR PLAYER CARD'
      : 'MAYDAN PLAYER DNA • SCOUTING DRAFT';
    const titleText = isFirstEntry
      ? '👑 أهلاً بك في ميدان — اصنع بطاقتك الكريستالية الملكية'
      : '🧬 اكتشف حمضك الكروي وهويتك التكتيكية';
    const subTitleText = isFirstEntry
      ? 'Your Position. Your Tactical DNA. Your Signature Card.'
      : 'مركزك • دورك التكتيكي • اختبار الكشّاف (9 مواقف) • مسودة 360 نقطة ذكية';

    const stepsBarHtml = `
      <div class="scout-journey-pills" aria-label="مراحل صناعة البطاقة">
        <span class="scout-journey-pill ${state.step === 'position' ? 'active' : 'done'}">1. الهوية والمركز</span>
        <span class="scout-journey-pill ${state.step === 'role' ? 'active' : state.step === 'questions' || state.step === 'reveal' ? 'done' : ''}">2. الدور التكتيكي</span>
        <span class="scout-journey-pill ${state.step === 'questions' ? 'active' : state.step === 'reveal' ? 'done' : ''}">3. اختبار الكشّاف</span>
        <span class="scout-journey-pill ${state.step === 'reveal' ? 'active' : ''}">4. كشف البطاقة الملكية</span>
      </div>
    `;

    const headerHtml = `
      <div class="scout-top-bar">
        <div>
          <div class="scout-kicker" dir="ltr">${esc(kickerText)}</div>
          <h2 class="scout-title">${esc(titleText)}</h2>
          <div class="scout-subtitle" dir="ltr">${esc(subTitleText)}</div>
        </div>
        <div class="row" style="gap:6px;">
          ${
            isFirstEntry
              ? `<button type="button" id="btnSkipFirstEntryOnboarding" class="icon-btn" style="font-size:0.75rem;padding:6px 10px;">تخطي الآن ⏭️</button>`
              : `<button type="button" id="btnCloseScoutDraft" class="icon-btn" aria-label="إغلاق">✕</button>`
          }
        </div>
      </div>
      ${stepsBarHtml}
      <div class="scout-progress-track" aria-label="تقدم الاختبار">
        <div class="scout-progress-fill" style="width:${pct}%;"></div>
      </div>
    `;

    let bodyHtml = '';

    if (state.step === 'position') {
      bodyHtml = `
        <div class="scout-step-head">
          <span class="scout-step-pill">المرحلة 1 & 2 • الهوية الشخصية ومركزك في 6v6</span>
          <p class="muted" style="margin:6px 0 0;font-size:0.8rem;">أدخل اسم البطاقة ورقم قميصك، ثم اختر مركزك الأساسي في ملعب السداسي 6v6 — بدون أي شرائط تمرير معقدة.</p>
        </div>

        <div class="grid-3 scout-identity-row" style="margin-bottom:12px;">
          <div>
            <label class="muted" for="scoutPlayerName">اسم اللاعب على البطاقة</label>
            <input id="scoutPlayerName" type="text" maxlength="32" value="${esc(state.playerName)}" placeholder="مثال: كابتن طارق" />
          </div>
          <div>
            <label class="muted" for="scoutJersey">رقم القميص (1–99)</label>
            <input id="scoutJersey" type="number" min="1" max="99" value="${esc(state.jersey)}" />
          </div>
          <div>
            <label class="muted" for="scoutFoot">القدم المفضلة</label>
            <select id="scoutFoot">
              <option value="يمين" ${state.foot === 'يمين' ? 'selected' : ''}>يمين</option>
              <option value="يسار" ${state.foot === 'يسار' ? 'selected' : ''}>يسار</option>
              <option value="كلتاهما" ${state.foot === 'كلتاهما' ? 'selected' : ''}>كلتاهما</option>
            </select>
          </div>
        </div>

        <div class="scout-step-lbl" style="font-weight:800;font-size:0.82rem;color:#EDD07A;margin-bottom:6px;">اختر مركزك الأساسي في 6v6 (Primary Position):</div>
        <div class="scout-pos-grid" role="radiogroup" aria-label="المركز الأساسي">
          ${POSITIONS_6V6.map((p) => {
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
            <label class="muted" for="scoutSecPos">المركز الثانوي (اختياري)</label>
            <select id="scoutSecPos">
              <option value="">لا يوجد</option>
              ${POSITIONS_6V6.filter((p) => p.code !== state.pos6v6)
                .map(
                  (p) =>
                    `<option value="${esc(p.code)}" ${state.secPos6v6 === p.code ? 'selected' : ''}>${esc(p.code)} — ${esc(p.labelAr)}</option>`
                )
                .join('')}
            </select>
          </div>
          <div>
            <label class="muted" for="scoutAge">العمر (اختياري)</label>
            <input id="scoutAge" type="number" min="10" max="70" value="${esc(state.age)}" placeholder="24" />
          </div>
          <div>
            <label class="muted" for="scoutHeight">الطول cm (اختياري)</label>
            <input id="scoutHeight" type="number" min="130" max="220" value="${esc(state.height)}" placeholder="178" />
          </div>
          <div>
            <label class="muted" for="scoutWeight">الوزن kg (اختياري)</label>
            <input id="scoutWeight" type="number" min="40" max="150" value="${esc(state.weight)}" placeholder="74" />
          </div>
        </div>
        <p class="muted" style="font-size:0.72rem;margin:6px 0 0;">ملاحظة عادلة: رقم القميص يمنح بطاقتك حضوراً رمزياً فقط ولا يرفع OVR أو يغيّر أسلوب لعبك تلقائياً.</p>

        <div class="scout-nav-row">
          ${
            isFirstEntry
              ? `<button type="button" id="btnScoutCancel" class="icon-btn">تخطي وإكمال البطاقة لاحقاً</button>`
              : `<button type="button" id="btnScoutCancel" class="icon-btn">إلغاء</button>`
          }
          <button type="button" id="btnScoutToRole" class="btn-primary">التالي: اختيار الدور التكتيكي ←</button>
        </div>
      `;
    } else if (state.step === 'role') {
      const roles = getRolesForPosition(state.pos6v6);
      if (!roles.some((r) => r.id === state.tacticalRoleId) && roles[0]) {
        state.tacticalRoleId = roles[0].id;
      }
      const activeRole = roles.find((r) => r.id === state.tacticalRoleId) || roles[0];
      const posInfo = getPosition6v6Info(state.pos6v6);

      bodyHtml = `
        <div class="scout-step-head">
          <span class="scout-step-pill">المرحلة 3 • الدور التكتيكي (${esc(posInfo.code)} — ${esc(posInfo.labelAr)})</span>
          <p class="muted" style="margin:6px 0 0;font-size:0.8rem;">نفس المركز يمكن لعبه بعقليات مختلفة تماماً — اختر الدور الأقرب لأسلوبك الحقيقي داخل الملعب.</p>
        </div>

        <div class="scout-role-pills">
          ${roles
            .map(
              (r) => `
              <button type="button" data-pick-role="${esc(r.id)}" class="scout-role-chip ${r.id === activeRole.id ? 'active' : ''}">
                <strong>${esc(r.nameAr)}</strong>
                <span class="scout-role-en">${esc(r.nameEn)}</span>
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
                <div style="font-size:0.74rem;color:#CBD5E1;letter-spacing:0.05em;">${esc(activeRole.nameEn.toUpperCase())}</div>
              </div>
              <span class="badge">⚖️ ${esc(activeRole.weightSummaryAr)}</span>
            </div>
            <p style="margin:0 0 10px;font-size:0.82rem;color:#F3F4F6;">${esc(activeRole.shortAr)}</p>
            <div class="scout-duty-grid">
              <div class="scout-duty-box">
                <div class="scout-duty-lbl">⚽ بالكرة (On-Ball)</div>
                <div>${esc(activeRole.onBallAr)}</div>
              </div>
              <div class="scout-duty-box">
                <div class="scout-duty-lbl">🏃 بدون كرة (Off-Ball)</div>
                <div>${esc(activeRole.offBallAr)}</div>
              </div>
              <div class="scout-duty-box">
                <div class="scout-duty-lbl">🛡️ الواجب الدفاعي</div>
                <div>${esc(activeRole.defensiveDutiesAr)}</div>
              </div>
              <div class="scout-duty-box">
                <div class="scout-duty-lbl">🎯 اللاعب المثالي للدور</div>
                <div>${esc(activeRole.idealPlayerAr)}</div>
              </div>
            </div>
            <div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap;">
              ${activeRole.coreTraitsAr.map((t) => `<span class="badge">✦ ${esc(t)}</span>`).join('')}
            </div>
          </div>
        `
            : ''
        }

        <div class="scout-nav-row">
          <button type="button" id="btnScoutBackPos" class="icon-btn">→ السابق</button>
          <button type="button" id="btnScoutStartQuestions" class="btn-primary">ابدأ اختبار الكشّاف (9 مواقف) ←</button>
        </div>
      `;
    } else if (state.step === 'questions') {
      const qs = buildScoutQuestionsForProfile(state.pos6v6, state.tacticalRoleId);
      if (state.qIndex >= qs.length) state.qIndex = 0;
      const q = qs[state.qIndex] || qs[0];
      const selectedOptId = state.answers[q.id] || '';
      const isLast = state.qIndex === qs.length - 1;

      bodyHtml = `
        <div class="scout-step-head">
          <div class="row between" style="gap:8px;">
            <span class="scout-step-pill">${esc(q.typeBadgeAr)} • ${esc(q.typeBadgeEn)}</span>
            <span class="muted" style="font-size:0.76rem;font-weight:800;">موقف ${state.qIndex + 1} من ${qs.length}</span>
          </div>
          <h3 class="scout-q-prompt">${esc(q.promptAr)}</h3>
          <p class="muted" style="margin:4px 0 0;font-size:0.76rem;">${esc(q.contextAr)}</p>
        </div>

        <div class="scout-options-list" role="radiogroup" aria-label="خيارات الموقف التكتيكي">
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
          <button type="button" id="btnScoutPrevQ" class="icon-btn">→ السابق</button>
          <button type="button" id="btnScoutNextQ" class="btn-primary" ${selectedOptId ? '' : 'disabled'}>
            ${isLast ? '👑 كشف الحمض الكروي وبطاقتك الكريستالية' : 'الموقف التالي ←'}
          </button>
        </div>
      `;
    } else if (state.step === 'reveal' && state.result) {
      const r = state.result;
      const arch = r.primaryArchetype;
      const s6 = r.draftedStats6;
      const statsArr: Array<{ k: keyof Stats6; lbl: string; val: number; oldVal?: number }> = [
        { k: 'PAC', lbl: 'السرعة PAC', val: s6.PAC, oldVal: opts.existingStats6?.PAC },
        { k: 'DRI', lbl: 'المراوغة DRI', val: s6.DRI, oldVal: opts.existingStats6?.DRI },
        { k: 'SHO', lbl: 'التسديد SHO', val: s6.SHO, oldVal: opts.existingStats6?.SHO },
        { k: 'DEF', lbl: 'الدفاع DEF', val: s6.DEF, oldVal: opts.existingStats6?.DEF },
        { k: 'PAS', lbl: 'التمرير PAS', val: s6.PAS, oldVal: opts.existingStats6?.PAS },
        { k: 'PHY', lbl: 'اللياقة PHY', val: s6.PHY, oldVal: opts.existingStats6?.PHY },
      ];

      const signatureTraits = (arch.signatureTraitsAr && arch.signatureTraitsAr.length)
        ? arch.signatureTraitsAr
        : r.tacticalRole.coreTraitsAr;

      const liveCardHtml = buildLiveCrystalCardRevealHtml({
        playerName: state.playerName || opts.playerName || 'لاعب ميدان',
        photo: opts.playerPhoto,
        ovr: r.roleWeightedOvr,
        pos6v6: r.position6v6,
        jersey: state.jersey || '10',
        archetypeEn: arch.titleEn,
        archetypeAr: arch.titleAr,
        roleNameAr: r.tacticalRole.nameAr,
        stats6: s6,
        geometrySignature: r.tacticalRole.geometrySignature,
        signatureTraits,
      });

      const showOldPlayerComparison = Boolean(opts.hasExistingCustomStats && opts.existingStats6);

      bodyHtml = `
        <div class="scout-reveal-master-grid">
          <!-- Step 7: Live Royal Crystal Card Reveal -->
          <div class="scout-reveal-card-col">
            <div class="scout-step-pill" style="margin-bottom:8px;display:inline-block;">👑 ROYAL CRYSTAL CARD REVEAL • بطاقتك الملكية</div>
            ${liveCardHtml}
          </div>

          <!-- Steps 5 & 6: Player DNA Reveal + 360 Attribute Draft -->
          <div class="scout-reveal-info-col">
            <div class="scout-reveal-banner">
              <div class="scout-reveal-emoji">${esc(arch.emoji)}</div>
              <div class="scout-reveal-en" dir="ltr">${esc(arch.titleEn)}</div>
              <h3 class="scout-reveal-ar">${esc(arch.titleAr)}</h3>
              <div class="scout-reveal-meta">
                <span class="badge">${esc(r.position6v6)} • ${esc(r.tacticalRole.nameAr)}</span>
                <span class="badge">OVR ابتدائي: <strong>${r.roleWeightedOvr}</strong></span>
                <span class="badge">اتساق القرار: ${r.consistencyScore}%</span>
              </div>
              <p style="margin:8px 0 0;font-size:0.82rem;color:#E5E7EB;">${esc(arch.tacticalDefAr)}</p>
            </div>

            <div class="scout-reveal-grid">
              <div class="scout-duty-box">
                <div class="scout-duty-lbl">💪 نقطة القوة الرئيسية (Main Strength)</div>
                <div>${esc(r.tacticalSignatureAr)}</div>
              </div>
              <div class="scout-duty-box" style="border-color:rgba(244,63,94,0.34);">
                <div class="scout-duty-lbl" style="color:#fda4af;">⚠️ نقطة الضعف للتطوير (Main Weakness)</div>
                <div>${esc(r.weaknessAr)}</div>
              </div>
              <div class="scout-duty-box">
                <div class="scout-duty-lbl">⚡ أبرز 3 PlayStyles وسمات مفتوحة</div>
                <div class="row" style="gap:5px;flex-wrap:wrap;margin-top:4px;">
                  ${signatureTraits.slice(0, 3).map((tr, i) => `<span class="badge">${i === 0 ? '⚡ ' : '✦ '}${esc(tr)}</span>`).join('')}
                </div>
              </div>
              <div class="scout-duty-box">
                <div class="scout-duty-lbl">🏟️ أفضل بيئة تكتيكية لك</div>
                <div>${esc(arch.bestEnvironmentAr)}</div>
              </div>
            </div>

            ${
              r.gkTraitsAr.length
                ? `<div class="scout-duty-box" style="margin-top:8px;">
                     <div class="scout-duty-lbl">🧤 سمات الحراسة التخصصية</div>
                     <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:4px;">${r.gkTraitsAr.map((t) => `<span class="badge">${esc(t)}</span>`).join('')}</div>
                   </div>`
                : ''
            }

            <div class="scout-drafted-box">
              <div class="row between" style="margin-bottom:6px;flex-wrap:wrap;gap:4px;">
                <strong style="color:#EDD07A;font-size:0.82rem;">📊 مسودة الإحصائيات التلقائية (360 نقطة مضبوطة)</strong>
                <span class="muted" style="font-size:0.72rem;">مجموع = 360 • مشتقة من مركزك ودورك وإجاباتك</span>
              </div>
              ${
                showOldPlayerComparison
                  ? `<div class="muted" style="font-size:0.73rem;margin-bottom:6px;color:#FDE68A;">🛡️ حماية بطاقتك الحالية: لديك توزيع سابق محفوظ (OVR ${opts.existingOvr || '—'}). يمكنك اعتماد المسودة الجديدة أو حفظ هويتك التكتيكية فقط مع الإبقاء على أرقامك الحالية دون تغيير.</div>`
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
                          ? `<span class="muted" style="font-size:0.68rem;font-weight:600;"> (الحالي: ${st.oldVal})</span>`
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
          <button type="button" id="btnScoutRedoQ" class="icon-btn">→ مراجعة الإجابات</button>
          <div class="row" style="gap:8px;flex-wrap:wrap;">
            ${
              showOldPlayerComparison
                ? `<button type="button" id="btnScoutKeepOldStats" class="icon-btn" style="border-color:rgba(216,178,86,0.45);color:#FEF3C7;">🧬 حفظ الهوية والاحتفاظ بأرقامي الحالية</button>`
                : `<button type="button" id="btnScoutApplyManual" class="icon-btn">⚙️ فتح محرر البطاقة المتقدم</button>`
            }
            <button type="button" id="btnScoutApplyCard" class="btn-primary">
              ${isFirstEntry ? '👑 حفظ البطاقة والدخول إلى ميدان (Save & Enter MAYDAN)' : '👑 اعتماد المسودة وتحديث بطاقتي الملكية'}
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
      await opts.onSkipFirstEntry?.();
    });
    document.getElementById('btnScoutCancel')?.addEventListener('click', async () => {
      if (isFirstEntry && opts.onSkipFirstEntry) {
        modal.classList.add('hidden');
        modal.classList.remove('scout-fullscreen-onboarding');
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
      const qs = buildScoutQuestionsForProfile(state.pos6v6, state.tacticalRoleId);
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
          });
          state.step = 'reveal';
          render();
        }
      });
    } else if (state.step === 'reveal' && state.result) {
      const finalRes = state.result;
      document.getElementById('btnScoutRedoQ')?.addEventListener('click', () => {
        const qs = buildScoutQuestionsForProfile(state.pos6v6, state.tacticalRoleId);
        state.qIndex = qs.length - 1;
        state.step = 'questions';
        render();
      });
      const applyHandler = async (replaceStats6: boolean, openManualEdit: boolean) => {
        clearSavedScoutProgress(opts.playerId);
        modal.classList.add('hidden');
        modal.classList.remove('scout-fullscreen-onboarding');
        await opts.onApply({
          result: finalRes,
          playerName: (state.playerName || opts.playerName || 'لاعب ميدان').trim(),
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

export function renderSocialDnaHub(container: HTMLElement | null, input: SocialHubInput): void {
  if (!container) return;
  const p = input.player;
  const role =
    getTacticalRoleById(p.tacticalRoleId) ||
    getRolesForPosition(p.position6v6)[0];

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
    tacticalRole: role,
    archetype: syntheticArchetype,
    stats6: p.stats6,
    ovr: p.finalOvr,
  });

  const selfVsTeam = computeSelfVsTeamDiff({
    selfOvr: p.selfOvr,
    peerAvg10: p.peerAvg10,
    captainScore10: p.captainScore10,
    verifiedMatches: p.verifiedMatches,
  });

  const others = input.teammates.filter((t) => t.id !== p.id);
  const selectedMateId = container.dataset.selectedMateId || (others[0] ? others[0].id : '');
  const mate = others.find((t) => t.id === selectedMateId) || others[0] || null;
  const duo = mate
    ? computeDuoChemistry(
        { name: p.name, position6v6: p.position6v6, tacticalRoleId: p.tacticalRoleId, stats6: p.stats6, skills: p.skills },
        { name: mate.name, position6v6: mate.position6v6, tacticalRoleId: mate.tacticalRoleId, stats6: mate.stats6, skills: mate.skills }
      )
    : null;

  container.innerHTML = `
    <div class="social-dna-grid">
      <!-- 1. Guess My DNA -->
      <div class="item-box social-dna-panel">
        <div class="row between" style="margin-bottom:6px;">
          <strong style="color:#EDD07A;">🧬 تحدّي خمّن حمضي الكروي</strong>
          <span class="badge">Guess My DNA</span>
        </div>
        <p class="muted" style="font-size:0.74rem;margin:0 0 8px;">شارك تلميحات أسلوبك مع فريقك دون كشف لقبك أو دورك التكتيكي، ودعهم يخمّنون!</p>
        <div class="scout-clue-list">
          ${guess.cluesAr.map((c) => `<div class="scout-clue-item">• ${esc(c)}</div>`).join('')}
        </div>
        <div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap;">
          <button type="button" id="btnCopyGuessDna" class="btn-primary" style="flex:1;min-height:38px;font-size:0.76rem;padding:6px 10px;">📋 نسخ التحدّي للمشاركة</button>
          <button type="button" id="btnRevealGuessAns" class="icon-btn" style="min-height:38px;font-size:0.74rem;">👁️ إظهار الإجابة</button>
        </div>
        <div id="guessDnaAnsBox" class="hidden" style="margin-top:6px;padding:7px 9px;border-radius:10px;background:rgba(216,178,86,0.12);border:1px solid rgba(216,178,86,0.34);font-size:0.75rem;color:#FEF3C7;">
          🔑 الإجابة الصحيحة: <strong>${esc(guess.answerHintAr)}</strong>
        </div>
      </div>

      <!-- 2. Self vs Team -->
      <div class="item-box social-dna-panel">
        <div class="row between" style="margin-bottom:6px;">
          <strong style="color:#EDD07A;">⚖️ نظرتي مقابل نظرة الفريق</strong>
          <span class="badge">Self vs Team</span>
        </div>
        <div style="font-weight:800;font-size:0.84rem;color:#FFFDF5;margin-bottom:4px;">${esc(selfVsTeam.headlineAr)}</div>
        <p class="muted" style="font-size:0.75rem;margin:0 0 8px;">${esc(selfVsTeam.summaryAr)}</p>
        <div class="grid-2" style="gap:6px;margin-bottom:8px;">
          <div class="scout-stat-chip">
            <span class="muted" style="font-size:0.7rem;">تقييمك الذاتي</span>
            <strong style="color:#EDD07A;font-size:0.98rem;">${selfVsTeam.selfOvr}</strong>
          </div>
          <div class="scout-stat-chip">
            <span class="muted" style="font-size:0.7rem;">انطباع الفريق</span>
            <strong style="color:#93C5FD;font-size:0.98rem;">${selfVsTeam.teamPerceptionScore !== null ? selfVsTeam.teamPerceptionScore : '—'}</strong>
          </div>
        </div>
        <div style="font-size:0.74rem;color:#D1FAE5;">💡 ${esc(selfVsTeam.respectfulTipAr)}</div>
      </div>

      <!-- 3. Duo Chemistry -->
      <div class="item-box social-dna-panel" style="grid-column:1 / -1;">
        <div class="row between" style="gap:8px;margin-bottom:8px;">
          <div>
            <strong style="color:#EDD07A;">🤝 كيمياء الثنائي داخل الملعب (Duo Chemistry)</strong>
            <div class="muted" style="font-size:0.73rem;">اكتشف أكثر زميل يكمل أسلوبك التكتيكي في 6v6</div>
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
                  <div style="font-weight:900;color:#EDD07A;font-size:0.92rem;">${esc(duo.duoTitleAr)} <span style="font-size:0.72rem;opacity:0.85;">(${esc(duo.duoTitleEn)})</span></div>
                  <div class="muted" style="font-size:0.74rem;">${esc(p.name)} (${esc(p.position6v6)}) + ${esc(mate.name)} (${esc(mate.position6v6)})</div>
                </div>
              </div>
              <div class="duo-score-badge">${duo.score}%</div>
            </div>
            <div style="margin-top:8px;font-size:0.78rem;color:#F3F4F6;">${esc(duo.whyItWorksAr)}</div>
            <div style="margin-top:5px;font-size:0.75rem;color:#FDE68A;">⚡ ${esc(duo.comboPlay6v6Ar)}</div>
          </div>
        `
            : `<div class="muted" style="font-size:0.76rem;">انضم لفريق فيه لاعبون آخرون لاكتشاف كيمياء الثنائيات.</div>`
        }
      </div>
    </div>
  `;

  document.getElementById('btnCopyGuessDna')?.addEventListener('click', async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(guess.shareTextAr);
      }
      input.onToast?.('تم نسخ تحدّي «خمّن حمضي الكروي» — شاركه مع فريقك الآن 🧬');
    } catch {
      input.onToast?.('تحدّي الحمض الكروي جاهز للمشاركة 🧬');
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
  const res = computeHeadToHead6v6(playerA, playerB);
  const duo = computeDuoChemistry(playerA, playerB);

  return `
    <div class="item-box" style="margin:8px 0 0;border-color:rgba(216,178,86,0.3);">
      <div class="row between" style="margin-bottom:8px;">
        <strong style="color:#EDD07A;font-size:0.84rem;">⚔️ مقارنة تكتيكية (6 محاور حقيقية في 6v6)</strong>
        <span class="badge">${esc(duo.emoji)} كيمياء الثنائي: ${duo.score}%</span>
      </div>
      <div class="h2h-axes-list">
        ${res.axes
          .map(
            (ax) => `
          <div class="h2h-axis-row">
            <span class="h2h-val ${ax.edge === 'A' ? 'lead' : ''}">${ax.valA}</span>
            <div class="h2h-bar-center">
              <div class="h2h-lbl">${esc(ax.labelAr)} <span class="muted" style="font-size:0.66rem;">${esc(ax.labelEn)}</span></div>
              <div class="h2h-split-track">
                <div class="h2h-fill-a" style="width:${Math.round((ax.valA / (ax.valA + ax.valB)) * 100)}%;"></div>
                <div class="h2h-fill-b" style="width:${Math.round((ax.valB / (ax.valA + ax.valB)) * 100)}%;"></div>
              </div>
            </div>
            <span class="h2h-val ${ax.edge === 'B' ? 'lead-b' : ''}">${ax.valB}</span>
          </div>
        `
          )
          .join('')}
      </div>
      <div class="muted" style="margin-top:8px;font-size:0.74rem;color:#E5E7EB;">🧭 ${esc(res.summaryAr)}</div>
      <div class="muted" style="margin-top:4px;font-size:0.72rem;color:#FDE68A;">🤝 كثنائي معاً: <strong>${esc(duo.duoTitleAr)}</strong> — ${esc(duo.whyItWorksAr)}</div>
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
