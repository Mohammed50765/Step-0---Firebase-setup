/**
 * MAYDAN 6V6 — PLAYER CAREER & TEAM LEADERBOARD UI RENDERER
 * Clean, responsive, bilingual (AR RTL / EN LTR) UI layer over `careerEngine.ts`.
 * Strictly obsidian & champagne gold MAYDAN visual language, tabular numerals,
 * >= 44px mobile touch targets, zero fabricated ratings or seasons.
 */

import { escapeHtml } from './security';
import { translatePos } from './i18n';
import {
  paginateCareerHistory,
  type PlayerCareerSummary,
  type TeamCareerLeaderboard,
  type TeamCareerLeaderboardRow,
} from './careerEngine';

export type CareerLang = 'ar' | 'en';
export type LeaderboardMetricTab = 'scorers' | 'assists' | 'contributions';

export interface CareerModalContext {
  playerId: string;
  lang: CareerLang;
  getSummary: (playerId: string, seasonId: string) => PlayerCareerSummary | null;
  onLoadMoreHistory?: () => Promise<void>;
}

const HISTORY_PAGE_SIZE = 8;

function fmtRate(v: number): string {
  return Number.isFinite(v) ? v.toFixed(2) : '0.00';
}

function getResultColor(result: string): string {
  const r = String(result || '').trim();
  if (r === 'فوز' || r.toLowerCase() === 'win' || r === 'W') return '#86efac';
  if (r === 'تعادل' || r.toLowerCase() === 'draw' || r === 'D') return '#fde68a';
  if (r === 'خسارة' || r.toLowerCase() === 'loss' || r === 'L') return '#fda4af';
  return '#cbd5e1';
}

function formatResultLabel(result: string, lang: CareerLang): string {
  const r = String(result || '').trim();
  if (!r) return '—';
  if (lang === 'en') {
    if (r === 'فوز') return 'W';
    if (r === 'تعادل') return 'D';
    if (r === 'خسارة') return 'L';
  }
  return r;
}

/**
 * Renders the compact clickable PLAYER CAREER summary card inside `#tab-fifa`.
 */
export function renderPlayerCareerSummaryCard(
  container: HTMLElement | null,
  summary: PlayerCareerSummary | null,
  lang: CareerLang,
  onOpenModal: (playerId: string) => void
): void {
  if (!container) return;
  if (!summary) {
    container.innerHTML = '';
    container.classList.add('hidden');
    return;
  }
  container.classList.remove('hidden');
  const isEn = lang === 'en';
  const dir = isEn ? 'ltr' : 'rtl';

  const partialBadge = summary.isPartialHistory
    ? `<div class="career-partial-note">${
        isEn
          ? 'Showing loaded verified matches — open career to load older history.'
          : 'يعرض المباريات الموثّقة المحمّلة — افتح السجل لتحميل المباريات الأقدم.'
      }</div>`
    : '';

  container.innerHTML = `
    <div class="career-summary-inner" dir="${dir}">
      <div class="career-summary-head">
        <div>
          <div class="career-kicker">PLAYER CAREER</div>
          <h3 class="career-title">${isEn ? 'Verified Career Totals' : 'إحصائيات المسيرة الموثّقة'}</h3>
        </div>
        <button type="button" class="career-open-btn" data-career-open-modal="${escapeHtml(summary.playerId)}">
          ${isEn ? 'Full Career' : 'سجل المسيرة'} ${isEn ? '→' : '←'}
        </button>
      </div>

      <button type="button" class="career-metrics-grid" data-career-open-modal="${escapeHtml(summary.playerId)}" aria-label="${escapeHtml(isEn ? 'Open detailed player career history' : 'فتح تفاصيل سجل مسيرة اللاعب')}">
        <div class="career-metric-cell">
          <span class="career-metric-val" dir="ltr">${summary.appearances}</span>
          <span class="career-metric-lbl">${isEn ? 'Matches' : 'المباريات'}</span>
        </div>
        <div class="career-metric-cell">
          <span class="career-metric-val career-metric-gold" dir="ltr">${summary.goals}</span>
          <span class="career-metric-lbl">${isEn ? 'Goals' : 'الأهداف'}</span>
        </div>
        <div class="career-metric-cell">
          <span class="career-metric-val" dir="ltr">${summary.assists}</span>
          <span class="career-metric-lbl">${isEn ? 'Assists' : 'الصناعات'}</span>
        </div>
        <div class="career-metric-cell">
          <span class="career-metric-val career-metric-gold" dir="ltr">${summary.contributions}</span>
          <span class="career-metric-lbl">${isEn ? 'G+A' : 'المساهمات'}</span>
        </div>
      </button>

      ${
        summary.appearances === 0
          ? `<div class="career-empty-hint">${
              isEn
                ? 'Totals update automatically from approved match records.'
                : 'تتحدث الإحصائيات تلقائياً من تقارير وجلسات المباريات المعتمدة فقط.'
            }</div>`
          : `<div class="career-rates-strip" dir="${dir}">
              <span>${isEn ? 'G/Match' : 'هدف/مباراة'}: <strong dir="ltr">${fmtRate(summary.goalsPerMatch)}</strong></span>
              <span>•</span>
              <span>${isEn ? 'A/Match' : 'صناعة/مباراة'}: <strong dir="ltr">${fmtRate(summary.assistsPerMatch)}</strong></span>
              <span>•</span>
              <span>${isEn ? 'G+A/Match' : 'مساهمة/مباراة'}: <strong dir="ltr">${fmtRate(summary.contributionsPerMatch)}</strong></span>
            </div>`
      }
      ${partialBadge}
    </div>
  `;

  const openCard = container.querySelector<HTMLElement>('.career-summary-inner');
  if (openCard) {
    openCard.style.cursor = 'pointer';
    openCard.addEventListener('click', () => {
      onOpenModal(summary.playerId);
    });
  }
}

/**
 * Renders the compact Team Career Leaderboard inside `#tab-team`.
 */
export function renderTeamCareerLeaderboardCard(
  container: HTMLElement | null,
  board: TeamCareerLeaderboard | null,
  activeTab: LeaderboardMetricTab,
  lang: CareerLang,
  handlers: {
    onTabChange: (tab: LeaderboardMetricTab) => void;
    onSelectPlayer: (playerId: string) => void;
    onLoadMore?: () => Promise<void>;
  }
): void {
  if (!container) return;
  if (!board) {
    container.innerHTML = '';
    return;
  }

  const isEn = lang === 'en';
  const dir = isEn ? 'ltr' : 'rtl';
  const rows: TeamCareerLeaderboardRow[] =
    activeTab === 'scorers'
      ? board.topScorers
      : activeTab === 'assists'
        ? board.topAssists
        : board.topContributions;

  const hasAnyStats = rows.some((r) => r.appearances > 0 || r.goals > 0 || r.assists > 0);
  const topRows = rows.slice(0, 8);

  const metricLabel =
    activeTab === 'scorers'
      ? isEn
        ? 'Goals'
        : 'أهداف'
      : activeTab === 'assists'
        ? isEn
          ? 'Assists'
          : 'صناعات'
        : isEn
          ? 'G+A'
          : 'مساهمات';

  const rowsHtml = hasAnyStats
    ? topRows
        .map((row) => {
          const val =
            activeTab === 'scorers'
              ? row.goals
              : activeTab === 'assists'
                ? row.assists
                : row.contributions;
          const displayName = isEn && row.playerNameEn ? row.playerNameEn : row.playerName;
          const rankClass = row.rank === 1 ? 'rank-1' : row.rank === 2 ? 'rank-2' : row.rank === 3 ? 'rank-3' : '';
          return `<button type="button" class="career-lb-row" data-lb-player-id="${escapeHtml(row.playerId)}">
            <span class="career-lb-rank ${rankClass}" dir="ltr" style="direction:ltr;unicode-bidi:isolate;font-variant-numeric:tabular-nums;">${row.rank}</span>
            <span class="career-lb-player">
              <span class="career-lb-name">${escapeHtml(displayName)}</span>
              <span class="career-lb-meta">${row.jersey ? `<bdi dir="ltr" style="direction:ltr;unicode-bidi:isolate;font-variant-numeric:tabular-nums;">#${escapeHtml(row.jersey)}</bdi> • ` : ''}${row.primaryPos ? `<bdi dir="${dir}">${escapeHtml(translatePos(row.primaryPos, lang))}</bdi> • ` : ''}<bdi dir="ltr" style="direction:ltr;unicode-bidi:isolate;font-variant-numeric:tabular-nums;">${row.appearances}</bdi> ${isEn ? 'M' : 'م'}</span>
            </span>
            <span class="career-lb-stat" dir="ltr" style="direction:ltr;unicode-bidi:isolate;font-variant-numeric:tabular-nums;">
              <strong class="career-lb-val">${val}</strong>
              <span class="career-lb-sub">${escapeHtml(metricLabel)}</span>
            </span>
          </button>`;
        })
        .join('')
    : `<div class="career-lb-empty">
        ${
          isEn
            ? 'No verified match statistics recorded for this team yet. Totals appear automatically after approved matches.'
            : 'لا توجد إحصائيات مباريات موثّقة لهذا الفريق بعد — تتحدّث القائمة تلقائياً فور اعتماد تقارير المباريات.'
        }
      </div>`;

  const partialHtml = board.isPartialHistory
    ? `<div class="career-partial-bar">
        <span>${
          isEn
            ? 'Showing currently loaded verified match history.'
            : 'تُعرض إحصائيات المباريات الموثّقة المحمّلة حالياً.'
        }</span>
        ${
          handlers.onLoadMore
            ? `<button type="button" id="btnTeamLbLoadMore" class="career-loadmore-btn">${isEn ? 'Load older matches' : 'تحميل مباريات أقدم'}</button>`
            : ''
        }
      </div>`
    : '';

  container.innerHTML = `
    <div dir="${dir}">
      <div class="row between" style="gap:8px;margin-bottom:10px;flex-wrap:wrap;">
        <div>
          <div class="career-kicker">TEAM LEADERBOARD</div>
          <h3 class="heading-with-icon" style="margin:2px 0 0;font-size:0.95rem;display:inline-flex;align-items:center;gap:6px;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="color:var(--icon-gold);flex-shrink:0;"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>
            <span>${isEn ? 'Career Leaders' : 'صدارة مسيرة الفريق'}</span>
          </h3>
        </div>
        <span class="muted" style="font-size:0.74rem;color:#94A3B8;">${
          isEn ? 'Verified matches only' : 'مباريات موثّقة فقط'
        }</span>
      </div>

      <div class="career-lb-tabs" role="tablist" aria-label="${escapeHtml(isEn ? 'Leaderboard categories' : 'تصنيفات لوحة الصدارة')}">
        <button type="button" role="tab" aria-selected="${activeTab === 'scorers'}" data-lb-tab="scorers" class="career-lb-tab ${activeTab === 'scorers' ? 'active' : ''}">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0;"><circle cx="12" cy="12" r="9"/><polygon points="12 7.5 15 9.7 13.8 13.3 10.2 13.3 9 9.7"/></svg>
          <span>${isEn ? 'Top Scorers' : 'الهدّافون'}</span>
        </button>
        <button type="button" role="tab" aria-selected="${activeTab === 'assists'}" data-lb-tab="assists" class="career-lb-tab ${activeTab === 'assists' ? 'active' : ''}">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0;"><path d="M5 12h13"/><path d="m13 6 6 6-6 6"/><circle cx="5" cy="12" r="2"/></svg>
          <span>${isEn ? 'Top Assists' : 'صنّاع اللعب'}</span>
        </button>
        <button type="button" role="tab" aria-selected="${activeTab === 'contributions'}" data-lb-tab="contributions" class="career-lb-tab ${activeTab === 'contributions' ? 'active' : ''}">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0;"><polygon points="12 2.5 14.9 8.4 21.5 9.3 16.7 14 17.8 20.5 12 17.4 6.2 20.5 7.3 14 2.5 9.3 9.1 8.4"/></svg>
          <span>${isEn ? 'Contributions' : 'المساهمات'}</span>
        </button>
      </div>

      <div class="career-lb-list" data-testid="team-career-leaderboard-list">${rowsHtml}</div>
      ${partialHtml}
    </div>
  `;

  container.querySelectorAll<HTMLButtonElement>('[data-lb-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.lbTab as LeaderboardMetricTab | undefined;
      if (next) handlers.onTabChange(next);
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-lb-player-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pid = btn.dataset.lbPlayerId;
      if (pid) handlers.onSelectPlayer(pid);
    });
  });

  const loadMoreBtn = container.querySelector<HTMLButtonElement>('#btnTeamLbLoadMore');
  if (loadMoreBtn && handlers.onLoadMore) {
    loadMoreBtn.addEventListener('click', async () => {
      loadMoreBtn.disabled = true;
      try {
        await handlers.onLoadMore!();
      } finally {
        loadMoreBtn.disabled = false;
      }
    });
  }
}

// ==================== DETAILED PLAYER CAREER MODAL CONTROLLER ====================

let activeModalCtx: CareerModalContext | null = null;
let activeModalPage = 1;
let activeModalSeason = 'all';

function renderModalBody(): void {
  const modal = document.getElementById('playerCareerModal');
  const body = document.getElementById('playerCareerModalBody');
  if (!modal || !body || !activeModalCtx) return;

  const summary = activeModalCtx.getSummary(activeModalCtx.playerId, activeModalSeason);
  if (!summary) {
    closePlayerCareerModal();
    return;
  }

  const isEn = activeModalCtx.lang === 'en';
  const dir = isEn ? 'ltr' : 'rtl';
  const displayName = isEn && summary.playerNameEn ? summary.playerNameEn : summary.playerName;
  const paged = paginateCareerHistory(summary.history, activeModalPage, HISTORY_PAGE_SIZE);
  activeModalPage = paged.page;

  const seasonControlsHtml =
    summary.availableSeasons.length > 0
      ? `<div class="career-season-row">
          <label for="careerModalSeasonSel" class="muted" style="font-size:0.74rem;">${isEn ? 'Scope:' : 'النطاق:'}</label>
          <select id="careerModalSeasonSel" class="career-season-select">
            <option value="all" ${activeModalSeason === 'all' ? 'selected' : ''}>${isEn ? 'All-Time Career' : 'كل المسيرة (الكل)'}</option>
            ${summary.availableSeasons
              .map(
                (s) =>
                  `<option value="${escapeHtml(s)}" ${activeModalSeason === s ? 'selected' : ''}>${escapeHtml(s)}</option>`
              )
              .join('')}
          </select>
        </div>`
      : `<div class="career-scope-note">${
          isEn
            ? 'All-Time Verified Career (no season split in match records)'
            : 'إحصائيات المسيرة الشاملة الموثّقة (كل المباريات المعتمدة)'
        }</div>`;

  const recentHtml = summary.recentMatches.length
    ? `<div class="career-section-block">
        <div class="career-section-title">${isEn ? 'Recent 5 Matches' : 'آخر 5 مباريات'}</div>
        <div class="career-recent-strip">
          ${summary.recentMatches
            .map((m) => {
              const resCol = getResultColor(m.result);
              return `<div class="career-recent-chip">
                <div class="career-recent-opp">${escapeHtml(m.opponent)}</div>
                <div class="career-recent-meta" dir="ltr">
                  <span style="color:${resCol};font-weight:800;">${escapeHtml(formatResultLabel(m.result, activeModalCtx!.lang))}</span>
                  <span>•</span>
                  <span>${m.goals}G / ${m.assists}A</span>
                </div>
              </div>`;
            })
            .join('')}
        </div>
      </div>`
    : '';

  const historyRowsHtml = paged.items.length
    ? paged.items
        .map((m) => {
          const resCol = getResultColor(m.result);
          const ratingHtml =
            m.rating !== null
              ? `<span class="career-hist-rating" dir="ltr">★ ${m.rating.toFixed(1)}</span>`
              : '';
          return `<div class="career-hist-row">
            <div class="career-hist-main">
              <div class="career-hist-opp">${escapeHtml(m.opponent)}</div>
              <div class="career-hist-sub" dir="ltr">
                <span>${escapeHtml(m.date || '—')}</span>
                ${m.scoreLabel ? `<span>• ${escapeHtml(m.scoreLabel)}</span>` : ''}
                ${m.result ? `<span style="color:${resCol};font-weight:800;">• ${escapeHtml(formatResultLabel(m.result, activeModalCtx!.lang))}</span>` : ''}
              </div>
            </div>
            <div class="career-hist-stats" dir="ltr">
              <span class="career-hist-ga"><strong>${m.goals}</strong>G • <strong>${m.assists}</strong>A</span>
              ${ratingHtml}
            </div>
          </div>`;
        })
        .join('')
    : `<div class="career-lb-empty">${
        isEn
          ? 'No approved match history recorded for this player yet.'
          : 'لا توجد مباريات معتمدة مسجّلة لهذا اللاعب بعد.'
      }</div>`;

  const paginationHtml =
    paged.totalPages > 1
      ? `<div class="career-pagination" dir="ltr">
          <button type="button" id="btnCareerHistPrev" class="career-page-btn" ${!paged.hasPrev ? 'disabled' : ''}>${isEn ? '← Prev' : 'السابق'}</button>
          <span class="muted" style="font-size:0.75rem;font-variant-numeric:tabular-nums;">${paged.page} / ${paged.totalPages}</span>
          <button type="button" id="btnCareerHistNext" class="career-page-btn" ${!paged.hasNext ? 'disabled' : ''}>${isEn ? 'Next →' : 'التالي'}</button>
        </div>`
      : '';

  const partialHtml = summary.isPartialHistory
    ? `<div class="career-partial-bar" style="margin-top:10px;">
        <span>${
          isEn
            ? 'Partial history loaded — load older verified match records for complete totals.'
            : 'تم تحميل جزء من السجل فقط — اضغط لتحميل المباريات الأقدم لإتمام الإحصائيات.'
        }</span>
        ${
          activeModalCtx.onLoadMoreHistory
            ? `<button type="button" id="btnCareerModalLoadMore" class="career-loadmore-btn">${isEn ? 'Load More' : 'تحميل المزيد'}</button>`
            : ''
        }
      </div>`
    : '';

  body.innerHTML = `
    <div dir="${dir}" class="career-modal-content">
      <div class="career-modal-header">
        <div>
          <div class="career-kicker">MAYDAN PLAYER CAREER</div>
          <h2 class="career-modal-name">${escapeHtml(displayName)} ${summary.jersey ? `<span class="career-modal-jersey" dir="ltr">#${escapeHtml(summary.jersey)}</span>` : ''}</h2>
          <div class="muted" style="font-size:0.76rem;">${summary.primaryPos ? escapeHtml(translatePos(summary.primaryPos, activeModalCtx.lang)) : ''}</div>
        </div>
        <button type="button" id="btnClosePlayerCareerModal" class="icon-btn" aria-label="${escapeHtml(isEn ? 'Close career modal' : 'إغلاق سجل المسيرة')}" style="min-height:42px;min-width:42px;">✕</button>
      </div>

      ${seasonControlsHtml}

      <div class="career-modal-kpis">
        <div class="career-kpi-box">
          <div class="career-kpi-num" dir="ltr">${summary.appearances}</div>
          <div class="career-kpi-lbl">${isEn ? 'Appearances' : 'المشاركات'}</div>
        </div>
        <div class="career-kpi-box">
          <div class="career-kpi-num career-metric-gold" dir="ltr">${summary.goals}</div>
          <div class="career-kpi-lbl">${isEn ? 'Goals' : 'الأهداف'}</div>
        </div>
        <div class="career-kpi-box">
          <div class="career-kpi-num" dir="ltr">${summary.assists}</div>
          <div class="career-kpi-lbl">${isEn ? 'Assists' : 'الصناعات'}</div>
        </div>
        <div class="career-kpi-box">
          <div class="career-kpi-num career-metric-gold" dir="ltr">${summary.contributions}</div>
          <div class="career-kpi-lbl">${isEn ? 'G+A' : 'المساهمات'}</div>
        </div>
      </div>

      <div class="career-rates-grid">
        <div class="career-rate-card">
          <span class="muted">${isEn ? 'Goals / Match' : 'هدف / مباراة'}</span>
          <strong dir="ltr">${fmtRate(summary.goalsPerMatch)}</strong>
        </div>
        <div class="career-rate-card">
          <span class="muted">${isEn ? 'Assists / Match' : 'صناعة / مباراة'}</span>
          <strong dir="ltr">${fmtRate(summary.assistsPerMatch)}</strong>
        </div>
        <div class="career-rate-card">
          <span class="muted">${isEn ? 'G+A / Match' : 'مساهمة / مباراة'}</span>
          <strong dir="ltr">${fmtRate(summary.contributionsPerMatch)}</strong>
        </div>
        ${
          summary.avgRating !== null
            ? `<div class="career-rate-card">
                <span class="muted">${isEn ? 'Avg Rating' : 'متوسط التقييم'}</span>
                <strong dir="ltr" style="color:var(--primary);">★ ${summary.avgRating.toFixed(1)}</strong>
              </div>`
            : ''
        }
      </div>

      ${recentHtml}

      <div class="career-section-block">
        <div class="row between" style="margin-bottom:6px;">
          <div class="career-section-title" style="margin:0;">${isEn ? 'Verified Match History' : 'سجل المباريات المعتمدة'}</div>
          <span class="muted" style="font-size:0.72rem;" dir="ltr">${summary.history.length} ${isEn ? 'matches' : 'مباراة'}</span>
        </div>
        <div class="career-hist-list" data-testid="career-modal-history-list">${historyRowsHtml}</div>
        ${paginationHtml}
        ${partialHtml}
      </div>
    </div>
  `;

  body.querySelector('#btnClosePlayerCareerModal')?.addEventListener('click', closePlayerCareerModal);
  body.querySelector<HTMLSelectElement>('#careerModalSeasonSel')?.addEventListener('change', (e) => {
    activeModalSeason = (e.target as HTMLSelectElement).value || 'all';
    activeModalPage = 1;
    renderModalBody();
  });
  body.querySelector('#btnCareerHistPrev')?.addEventListener('click', () => {
    activeModalPage = Math.max(1, activeModalPage - 1);
    renderModalBody();
  });
  body.querySelector('#btnCareerHistNext')?.addEventListener('click', () => {
    activeModalPage = activeModalPage + 1;
    renderModalBody();
  });
  const moreBtn = body.querySelector<HTMLButtonElement>('#btnCareerModalLoadMore');
  if (moreBtn && activeModalCtx.onLoadMoreHistory) {
    moreBtn.addEventListener('click', async () => {
      moreBtn.disabled = true;
      try {
        await activeModalCtx!.onLoadMoreHistory!();
        renderModalBody();
      } finally {
        moreBtn.disabled = false;
      }
    });
  }
}

export function openPlayerCareerModal(ctx: CareerModalContext): void {
  const modal = document.getElementById('playerCareerModal');
  if (!modal) return;
  activeModalCtx = ctx;
  activeModalPage = 1;
  activeModalSeason = 'all';
  renderModalBody();
  modal.classList.remove('hidden');
}

export function refreshPlayerCareerModal(lang?: CareerLang): void {
  const modal = document.getElementById('playerCareerModal');
  if (!modal || modal.classList.contains('hidden') || !activeModalCtx) return;
  if (lang) activeModalCtx = { ...activeModalCtx, lang };
  renderModalBody();
}

export function closePlayerCareerModal(): void {
  const modal = document.getElementById('playerCareerModal');
  if (modal) modal.classList.add('hidden');
  activeModalCtx = null;
}

declare global {
  interface Window {
    MaydanCareerUi?: {
      renderPlayerCareerSummaryCard: typeof renderPlayerCareerSummaryCard;
      renderTeamCareerLeaderboardCard: typeof renderTeamCareerLeaderboardCard;
      openPlayerCareerModal: typeof openPlayerCareerModal;
      refreshPlayerCareerModal: typeof refreshPlayerCareerModal;
      closePlayerCareerModal: typeof closePlayerCareerModal;
    };
  }
}

if (typeof window !== 'undefined') {
  window.MaydanCareerUi = {
    renderPlayerCareerSummaryCard,
    renderTeamCareerLeaderboardCard,
    openPlayerCareerModal,
    refreshPlayerCareerModal,
    closePlayerCareerModal,
  };
}
