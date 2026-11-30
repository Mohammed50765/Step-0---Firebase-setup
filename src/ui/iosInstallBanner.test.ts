import test from 'node:test';
import assert from 'node:assert/strict';
import {
  IOS_INSTALL_DISMISSED_KEY,
  isIosDevice,
  isStandalonePwa,
  hasTestIosFlag,
  shouldShowIosInstallBanner,
  getIosInstallBannerCopy,
} from './iosInstallBanner';

const IPHONE_SAFARI_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1';
const IPAD_SAFARI_UA =
  'Mozilla/5.0 (iPad; CPU OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1';
const IPADOS_DESKTOP_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15';
const ANDROID_CHROME_UA =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36';
const DESKTOP_CHROME_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

test('isIosDevice accurately identifies iPhone, iPad, and iPadOS while excluding Android and Desktop', () => {
  assert.equal(isIosDevice({ userAgent: IPHONE_SAFARI_UA, platform: 'iPhone', maxTouchPoints: 5 }), true);
  assert.equal(isIosDevice({ userAgent: IPAD_SAFARI_UA, platform: 'iPad', maxTouchPoints: 5 }), true);
  assert.equal(isIosDevice({ userAgent: IPADOS_DESKTOP_UA, platform: 'MacIntel', maxTouchPoints: 5 }), true);

  assert.equal(isIosDevice({ userAgent: ANDROID_CHROME_UA, platform: 'Linux armv8l', maxTouchPoints: 5 }), false);
  assert.equal(isIosDevice({ userAgent: DESKTOP_CHROME_UA, platform: 'Win32', maxTouchPoints: 0 }), false);
  assert.equal(isIosDevice({ userAgent: IPADOS_DESKTOP_UA, platform: 'MacIntel', maxTouchPoints: 0 }), false);
});

test('isStandalonePwa detects navigator.standalone and display-mode standalone', () => {
  assert.equal(isStandalonePwa({ standalone: true, matchMediaStandalone: false }), true);
  assert.equal(isStandalonePwa({ standalone: false, matchMediaStandalone: true }), true);
  assert.equal(isStandalonePwa({ standalone: false, matchMediaStandalone: false }), false);
  assert.equal(isStandalonePwa({}), false);
});

test('hasTestIosFlag parses ?test_ios=1 accurately', () => {
  assert.equal(hasTestIosFlag('?test_ios=1'), true);
  assert.equal(hasTestIosFlag('?team=abc&test_ios=1&lang=en'), true);
  assert.equal(hasTestIosFlag('?test_ios=0'), false);
  assert.equal(hasTestIosFlag('?test_ios=true'), false);
  assert.equal(hasTestIosFlag(''), false);
});

test('shouldShowIosInstallBanner shows on iOS non-standalone when not dismissed', () => {
  assert.equal(
    shouldShowIosInstallBanner({
      userAgent: IPHONE_SAFARI_UA,
      platform: 'iPhone',
      maxTouchPoints: 5,
      standalone: false,
      matchMediaStandalone: false,
      search: '',
      dismissed: false,
    }),
    true
  );

  assert.equal(
    shouldShowIosInstallBanner({
      userAgent: IPADOS_DESKTOP_UA,
      platform: 'MacIntel',
      maxTouchPoints: 5,
      standalone: false,
      matchMediaStandalone: false,
      search: '',
      dismissed: false,
    }),
    true
  );
});

test('shouldShowIosInstallBanner hides on installed iOS PWA, dismissed iOS, Android, and Desktop', () => {
  // Already installed on iOS
  assert.equal(
    shouldShowIosInstallBanner({
      userAgent: IPHONE_SAFARI_UA,
      platform: 'iPhone',
      maxTouchPoints: 5,
      standalone: true,
      matchMediaStandalone: false,
      search: '',
      dismissed: false,
    }),
    false
  );

  // Dismissed in localStorage on iOS
  assert.equal(
    shouldShowIosInstallBanner({
      userAgent: IPHONE_SAFARI_UA,
      platform: 'iPhone',
      maxTouchPoints: 5,
      standalone: false,
      matchMediaStandalone: false,
      search: '',
      dismissed: true,
    }),
    false
  );

  // Android normal mode
  assert.equal(
    shouldShowIosInstallBanner({
      userAgent: ANDROID_CHROME_UA,
      platform: 'Linux armv8l',
      maxTouchPoints: 5,
      standalone: false,
      matchMediaStandalone: false,
      search: '',
      dismissed: false,
    }),
    false
  );

  // Desktop normal mode
  assert.equal(
    shouldShowIosInstallBanner({
      userAgent: DESKTOP_CHROME_UA,
      platform: 'Win32',
      maxTouchPoints: 0,
      standalone: false,
      matchMediaStandalone: false,
      search: '',
      dismissed: false,
    }),
    false
  );
});

test('shouldShowIosInstallBanner forces display with ?test_ios=1 on any device even if dismissed', () => {
  assert.equal(
    shouldShowIosInstallBanner({
      userAgent: DESKTOP_CHROME_UA,
      platform: 'Win32',
      maxTouchPoints: 0,
      standalone: false,
      matchMediaStandalone: false,
      search: '?test_ios=1',
      dismissed: true,
    }),
    true
  );

  assert.equal(
    shouldShowIosInstallBanner({
      userAgent: ANDROID_CHROME_UA,
      platform: 'Linux armv8l',
      maxTouchPoints: 5,
      standalone: true,
      matchMediaStandalone: true,
      search: '?foo=bar&test_ios=1',
      dismissed: true,
    }),
    true
  );
});

test('getIosInstallBannerCopy provides complete Arabic RTL and English LTR copy', () => {
  const ar = getIosInstallBannerCopy('ar');
  assert.equal(ar.dir, 'rtl');
  assert.equal(ar.title, 'ثبّت تطبيق ميدان على جهازك');
  assert.ok(ar.step1BeforeIcon.includes('المشاركة'));
  assert.ok(ar.step2Highlight.includes('إضافة إلى الشاشة الرئيسية'));
  assert.ok(ar.closeLabel.length > 0);

  const en = getIosInstallBannerCopy('en');
  assert.equal(en.dir, 'ltr');
  assert.equal(en.title, 'Install Maydan on your iPhone');
  assert.ok(en.step1BeforeIcon.includes('Share'));
  assert.ok(en.step2Highlight.includes('Add to Home Screen'));
  assert.ok(en.closeLabel.length > 0);

  assert.equal(IOS_INSTALL_DISMISSED_KEY, 'maydan_ios_install_dismissed_v1');
});
