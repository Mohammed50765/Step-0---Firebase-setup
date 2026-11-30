import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AR,
  EN,
  dirOf,
  formatLocalizedError,
  getLang,
  isEn,
  normalizeLang,
  setLang,
  t,
  translateAttendStatus,
  translateCurrency,
  translateFoot,
  translateFormLabel,
  translateInviteStatus,
  translateMatchResult,
  translatePlayerDisplayName,
  translatePos,
  translatePosShort,
  translateRoleLabel,
  translateSeverity,
  translateSkillLabel,
  translateStat6Label,
  translateStat6Short,
  translateTeamName,
  translateTierLabel,
  type I18nKey,
} from './i18n';

function extractPlaceholders(s: string): string[] {
  return Array.from(s.matchAll(/\{([a-zA-Z0-9_]+)\}/g), (m) => m[1]).sort();
}

test('AR and EN dictionaries have exact 1:1 key parity and non-empty values', () => {
  const arKeys = Object.keys(AR).sort();
  const enKeys = Object.keys(EN).sort();
  assert.deepEqual(enKeys, arKeys);

  for (const key of arKeys as I18nKey[]) {
    assert.ok(AR[key].trim().length > 0, `AR key "${key}" must not be empty`);
    assert.ok(EN[key].trim().length > 0, `EN key "${key}" must not be empty`);
    assert.deepEqual(
      extractPlaceholders(EN[key]),
      extractPlaceholders(AR[key]),
      `Placeholder mismatch for key "${key}"`
    );
  }
});

test('defaults to Arabic (ar / rtl) when storage has no saved preference', () => {
  const emptyStore = { getItem: () => null };
  assert.equal(getLang(emptyStore), 'ar');
  assert.equal(normalizeLang('invalid'), 'ar');
  assert.equal(normalizeLang('en'), 'en');
  assert.equal(dirOf('ar'), 'rtl');
  assert.equal(dirOf('en'), 'ltr');
  assert.equal(isEn('ar'), false);
  assert.equal(isEn('en'), true);
});

test('t() interpolates variables accurately in both Arabic and English', () => {
  assert.equal(t('common.playersCount', { n: 8 }, 'ar'), '8 لاعب');
  assert.equal(t('common.playersCount', { n: 8 }, 'en'), '8 Players');
  assert.equal(t('tour.stepBadge', { n: 2 }, 'ar'), 'خطوة 2 من 3');
  assert.equal(t('tour.stepBadge', { n: 2 }, 'en'), 'Step 2 of 3');
});

test('setLang updates in-memory language and toggles direction cleanly', () => {
  setLang('en', { persist: false, applyDom: false, emitEvent: false });
  assert.equal(getLang(), 'en');
  assert.equal(dirOf(), 'ltr');

  setLang('ar', { persist: false, applyDom: false, emitEvent: false });
  assert.equal(getLang(), 'ar');
  assert.equal(dirOf(), 'rtl');
});

test('domain enum translators preserve canonical Arabic in ar and translate in en', () => {
  assert.equal(translatePos('حارس مرمى', 'ar'), 'حارس مرمى');
  assert.equal(translatePos('حارس مرمى', 'en'), 'Goalkeeper');
  assert.equal(translatePosShort('مهاجم', 'en'), 'ST');
  assert.equal(translateFoot('كلتاهما', 'en'), 'Both');
  assert.equal(translateAttendStatus('جاي', 'en'), 'Going');
  assert.equal(translateMatchResult('فوز', 'en'), 'Win');
  assert.equal(translateSeverity('متوسطة', 'en'), 'Moderate');
  assert.equal(translateRoleLabel({ isFounder: true }, 'en'), 'Founder');
  assert.equal(translateRoleLabel({ role: 'admin' }, 'en'), 'Captain');
  assert.equal(translateRoleLabel({ isOrganizer: true }, 'en'), 'Organizer');
  assert.equal(translateStat6Label('PAC', 'en'), 'Pace');
  assert.equal(translateStat6Short('SHO', 'en'), 'SHO');
  assert.equal(translateSkillLabel('vision', 'en'), 'Vision');
  assert.equal(translateTierLabel('ذهبي كريستالي', 'en'), 'Crystal Gold');
  assert.equal(translateFormLabel('متصاعد', 'en'), 'Rising');
  assert.equal(translateInviteStatus('exhausted', 'en'), 'Completed');
  assert.equal(translateCurrency('ريال', 'en'), 'SAR');
  assert.equal(translateCurrency('USD', 'en'), 'USD');
});

test('user-entered names remain untouched while demo showcase legends use bilingual fields', () => {
  assert.equal(translatePlayerDisplayName({ name: 'أحمد العتيبي' }, 'en'), 'أحمد العتيبي');
  assert.equal(
    translatePlayerDisplayName({ name: 'طارق الدوسري', nameEn: 'Tariq Al-Dosari' }, 'en'),
    'Tariq Al-Dosari'
  );
  assert.equal(
    translateTeamName({ teamName: 'فريق الصقور' }, false, 'en'),
    'فريق الصقور'
  );
  assert.equal(
    translateTeamName({ teamName: 'فريق السداسي' }, false, 'en'),
    'Six-Aside FC'
  );
  assert.equal(
    translateTeamName({ teamName: 'ميدان ليجندز', teamNameEn: 'MAYDAN Legends (Demo)' }, true, 'en'),
    'MAYDAN Legends (Demo)'
  );
});

test('formatLocalizedError translates common system errors cleanly in English', () => {
  assert.equal(
    formatLocalizedError({ message: 'permission-denied' }, 'en'),
    'Missing or insufficient permissions for this action.'
  );
  assert.equal(
    formatLocalizedError('فشل الاتصال بالخادم (offline)', 'en'),
    'Network unavailable — please check your internet connection.'
  );
});
