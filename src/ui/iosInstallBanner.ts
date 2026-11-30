/**
 * MAYDAN 6V6 — Smart iOS Install Banner (Safari Add to Home Screen)
 *
 * Visibility rules:
 * - Shows ONLY on iOS (iPhone / iPad / iPod, including iPadOS desktop-class UA)
 *   when NOT already running in standalone mode and NOT previously dismissed.
 * - Also shows on ANY device when URL query includes `?test_ios=1`
 *   (ignoring stored localStorage dismissal so QA/testing works reliably).
 * - Never appears on Android or Desktop in normal mode.
 *
 * Bilingual support:
 * - Automatically matches current app language (Arabic RTL / English LTR)
 *   and updates live whenever the user switches languages.
 */

import { LANG_CHANGED_EVENT, getLang, type AppLang } from '../i18n';

export const IOS_INSTALL_DISMISSED_KEY = 'maydan_ios_install_dismissed_v1';
export const IOS_INSTALL_BANNER_ID = 'maydanIosInstallBanner';

export interface IosDeviceEnv {
  userAgent: string;
  platform?: string;
  maxTouchPoints?: number;
}

export interface StandaloneEnv {
  standalone?: boolean;
  matchMediaStandalone?: boolean;
}

export interface IosInstallVisibilityEnv extends IosDeviceEnv, StandaloneEnv {
  search: string;
  dismissed: boolean;
}

export interface IosInstallBannerCopy {
  lang: AppLang;
  dir: 'rtl' | 'ltr';
  title: string;
  subtitle: string;
  step1BeforeIcon: string;
  step1AfterIcon: string;
  step2BeforeIcon: string;
  step2Highlight: string;
  closeLabel: string;
  dialogLabel: string;
  shareIconLabel: string;
  addIconLabel: string;
}

/**
 * Pure detector for iPhone, iPad, iPod, and iPadOS 13+ (which reports Macintosh/MacIntel with touch points).
 * Strictly returns false on Android, Windows, Linux, and non-touch macOS Desktop.
 */
export function isIosDevice(env: IosDeviceEnv): boolean {
  const ua = String(env.userAgent || '');
  const platform = String(env.platform || '');
  const maxTouchPoints = Number(env.maxTouchPoints ?? 0);

  if (/android/i.test(ua)) {
    return false;
  }
  if (/iphone|ipad|ipod/i.test(ua)) {
    return true;
  }
  const isMacPlatform =
    /macintel/i.test(platform) || (/macintosh/i.test(ua) && !/windows/i.test(ua));
  if (isMacPlatform && Number.isFinite(maxTouchPoints) && maxTouchPoints > 1) {
    return true;
  }
  return false;
}

/**
 * Pure detector for installed PWA / Home Screen standalone mode on iOS and standard browsers.
 */
export function isStandalonePwa(env: StandaloneEnv): boolean {
  return env.standalone === true || env.matchMediaStandalone === true;
}

/**
 * Pure parser for the `?test_ios=1` query flag.
 */
export function hasTestIosFlag(search: string): boolean {
  if (!search) return false;
  try {
    const params = new URLSearchParams(search.startsWith('?') ? search : `?${search}`);
    return params.get('test_ios') === '1';
  } catch {
    return false;
  }
}

/**
 * Pure visibility rule for the Smart iOS Install Banner.
 * - `?test_ios=1` always returns `true` (bypasses device check, standalone check, and localStorage dismissal).
 * - Otherwise requires iOS device, NOT installed standalone, and NOT dismissed.
 */
export function shouldShowIosInstallBanner(env: IosInstallVisibilityEnv): boolean {
  if (hasTestIosFlag(env.search)) {
    return true;
  }
  if (env.dismissed) {
    return false;
  }
  if (isStandalonePwa(env)) {
    return false;
  }
  return isIosDevice(env);
}

/**
 * Bilingual copy & direction dictionary for the iOS Install Banner.
 */
export function getIosInstallBannerCopy(lang: AppLang): IosInstallBannerCopy {
  if (lang === 'en') {
    return {
      lang: 'en',
      dir: 'ltr',
      title: 'Install Maydan on your iPhone',
      subtitle: 'Quick full-screen app experience',
      step1BeforeIcon: 'Tap the Share button',
      step1AfterIcon: 'at the bottom of Safari',
      step2BeforeIcon: 'Select',
      step2Highlight: '"Add to Home Screen"',
      closeLabel: 'Close install banner',
      dialogLabel: 'Install Maydan on iOS',
      shareIconLabel: 'Safari Share icon',
      addIconLabel: 'Add to Home Screen icon',
    };
  }
  return {
    lang: 'ar',
    dir: 'rtl',
    title: 'ثبّت تطبيق ميدان على جهازك',
    subtitle: 'تجربة سريعة بملء الشاشة كتطبيق أصلي',
    step1BeforeIcon: 'اضغط على زر المشاركة',
    step1AfterIcon: 'أسفل متصفح Safari',
    step2BeforeIcon: 'اختر',
    step2Highlight: '"إضافة إلى الشاشة الرئيسية"',
    closeLabel: 'إغلاق إشعار التثبيت',
    dialogLabel: 'تثبيت تطبيق ميدان على أجهزة iOS',
    shareIconLabel: 'أيقونة المشاركة في Safari',
    addIconLabel: 'أيقونة إضافة إلى الشاشة الرئيسية',
  };
}

function readDismissedFlag(): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(IOS_INSTALL_DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

function writeDismissedFlag(): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(IOS_INSTALL_DISMISSED_KEY, '1');
    }
  } catch {
    // Ignore storage write errors in restricted browsing contexts
  }
}

function detectCurrentLang(): AppLang {
  try {
    const docLang = document.documentElement.getAttribute('lang');
    if (docLang === 'en' || docLang === 'ar') return docLang;
    const docDir = document.documentElement.getAttribute('dir');
    if (docDir === 'ltr') return 'en';
    if (docDir === 'rtl') return 'ar';
  } catch {
    // Fall back to i18n helper
  }
  return getLang();
}

function createSvgElement(
  kind: 'share' | 'add' | 'close',
  ariaLabel?: string
): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  if (ariaLabel) {
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', ariaLabel);
  } else {
    svg.setAttribute('aria-hidden', 'true');
  }

  const addPath = (d: string) => {
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', d);
    svg.appendChild(path);
  };

  if (kind === 'share') {
    // Classic iOS Safari Share icon: upward arrow emerging from rounded box
    addPath('M12 3v12');
    addPath('M8 7l4-4 4 4');
    addPath('M5 12v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6');
  } else if (kind === 'add') {
    // Classic iOS Add to Home Screen icon: plus inside rounded square
    const rect = document.createElementNS(ns, 'rect');
    rect.setAttribute('x', '3.5');
    rect.setAttribute('y', '3.5');
    rect.setAttribute('width', '17');
    rect.setAttribute('height', '17');
    rect.setAttribute('rx', '4');
    svg.appendChild(rect);
    addPath('M12 8v8');
    addPath('M8 12h8');
  } else {
    svg.setAttribute('width', '16');
    svg.setAttribute('height', '16');
    addPath('M18 6L6 18');
    addPath('M6 6l12 12');
  }

  return svg;
}

export class IosInstallBannerController {
  private bannerEl: HTMLElement | null = null;
  private langObserver: MutationObserver | null = null;
  private shellObserver: MutationObserver | null = null;
  private onLangEvent: ((ev: Event) => void) | null = null;
  private onKeyDown: ((ev: KeyboardEvent) => void) | null = null;
  private mounted = false;

  public mount(): boolean {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return false;
    }
    if (this.mounted && this.bannerEl && document.body.contains(this.bannerEl)) {
      return true;
    }

    const nav = window.navigator as Navigator & { standalone?: boolean };
    const matchMediaStandalone =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(display-mode: standalone)').matches
        : false;

    const visible = shouldShowIosInstallBanner({
      userAgent: nav.userAgent || '',
      platform: nav.platform || '',
      maxTouchPoints: nav.maxTouchPoints ?? 0,
      standalone: nav.standalone,
      matchMediaStandalone,
      search: window.location.search || '',
      dismissed: readDismissedFlag(),
    });

    if (!visible) {
      return false;
    }

    const existing = document.getElementById(IOS_INSTALL_BANNER_ID);
    if (existing) {
      existing.remove();
    }

    const banner = document.createElement('aside');
    banner.id = IOS_INSTALL_BANNER_ID;
    banner.className = 'maydan-ios-banner';
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-modal', 'false');
    banner.setAttribute('data-testid', 'ios-install-banner');

    this.bannerEl = banner;
    this.renderContent(detectCurrentLang());
    this.syncNavOffset();
    document.body.appendChild(banner);
    this.mounted = true;

    window.requestAnimationFrame(() => {
      if (this.bannerEl) {
        this.bannerEl.classList.add('is-visible');
      }
    });

    this.bindObservers();
    return true;
  }

  public dismiss(): void {
    writeDismissedFlag();
    this.cleanupObservers();

    const el = this.bannerEl;
    this.bannerEl = null;
    this.mounted = false;
    if (!el) return;

    el.classList.remove('is-visible');
    el.classList.add('is-closing');
    window.setTimeout(() => {
      el.remove();
    }, 220);
  }

  public updateLanguage(lang?: AppLang): void {
    if (!this.bannerEl) return;
    this.renderContent(lang ?? detectCurrentLang());
  }

  private renderContent(lang: AppLang): void {
    const banner = this.bannerEl;
    if (!banner) return;

    const copy = getIosInstallBannerCopy(lang);
    banner.setAttribute('dir', copy.dir);
    banner.setAttribute('lang', copy.lang);
    banner.setAttribute('aria-label', copy.dialogLabel);

    banner.textContent = '';

    // Header row: App Icon + Title/Subtitle + Close button
    const header = document.createElement('div');
    header.className = 'maydan-ios-banner__header';

    const iconWrap = document.createElement('div');
    iconWrap.className = 'maydan-ios-banner__icon-wrap';
    const iconImg = document.createElement('img');
    iconImg.className = 'maydan-ios-banner__icon';
    iconImg.src = '/assets/maydan-logo.png?v=2';
    iconImg.alt = 'MAYDAN 6v6';
    iconImg.width = 42;
    iconImg.height = 42;
    iconImg.decoding = 'async';
    iconWrap.appendChild(iconImg);

    const heading = document.createElement('div');
    heading.className = 'maydan-ios-banner__heading';

    const title = document.createElement('h2');
    title.className = 'maydan-ios-banner__title';
    title.textContent = copy.title;

    const subtitle = document.createElement('p');
    subtitle.className = 'maydan-ios-banner__subtitle';
    subtitle.textContent = copy.subtitle;

    heading.appendChild(title);
    heading.appendChild(subtitle);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.id = 'btnCloseIosInstallBanner';
    closeBtn.className = 'maydan-ios-banner__close';
    closeBtn.setAttribute('aria-label', copy.closeLabel);
    closeBtn.setAttribute('title', copy.closeLabel);
    closeBtn.appendChild(createSvgElement('close'));
    closeBtn.addEventListener('click', () => this.dismiss());

    header.appendChild(iconWrap);
    header.appendChild(heading);
    header.appendChild(closeBtn);

    const divider = document.createElement('div');
    divider.className = 'maydan-ios-banner__divider';
    divider.setAttribute('aria-hidden', 'true');

    // Steps list
    const steps = document.createElement('ol');
    steps.className = 'maydan-ios-banner__steps';

    // Step 1: Share button
    const step1 = document.createElement('li');
    step1.className = 'maydan-ios-banner__step';

    const num1 = document.createElement('span');
    num1.className = 'maydan-ios-banner__num';
    num1.textContent = '1';
    num1.setAttribute('aria-hidden', 'true');

    const text1 = document.createElement('span');
    text1.className = 'maydan-ios-banner__step-text';

    const s1Before = document.createElement('span');
    s1Before.textContent = copy.step1BeforeIcon;

    const shareChip = document.createElement('span');
    shareChip.className = 'maydan-ios-banner__svg-chip';
    shareChip.appendChild(createSvgElement('share', copy.shareIconLabel));

    const s1After = document.createElement('span');
    s1After.textContent = copy.step1AfterIcon;

    text1.appendChild(s1Before);
    text1.appendChild(shareChip);
    text1.appendChild(s1After);

    step1.appendChild(num1);
    step1.appendChild(text1);

    // Step 2: Add to Home Screen
    const step2 = document.createElement('li');
    step2.className = 'maydan-ios-banner__step';

    const num2 = document.createElement('span');
    num2.className = 'maydan-ios-banner__num';
    num2.textContent = '2';
    num2.setAttribute('aria-hidden', 'true');

    const text2 = document.createElement('span');
    text2.className = 'maydan-ios-banner__step-text';

    const s2Before = document.createElement('span');
    s2Before.textContent = copy.step2BeforeIcon;

    const addChip = document.createElement('span');
    addChip.className = 'maydan-ios-banner__svg-chip';
    addChip.appendChild(createSvgElement('add', copy.addIconLabel));

    const s2Highlight = document.createElement('strong');
    s2Highlight.className = 'maydan-ios-banner__step-highlight';
    s2Highlight.textContent = copy.step2Highlight;

    text2.appendChild(s2Before);
    text2.appendChild(addChip);
    text2.appendChild(s2Highlight);

    step2.appendChild(num2);
    step2.appendChild(text2);

    steps.appendChild(step1);
    steps.appendChild(step2);

    banner.appendChild(header);
    banner.appendChild(divider);
    banner.appendChild(steps);
  }

  private syncNavOffset(): void {
    if (!this.bannerEl) return;
    const appShell = document.getElementById('appShell');
    const bottomNav = document.querySelector('.bottom-nav') as HTMLElement | null;
    const navVisible = Boolean(
      appShell &&
        !appShell.classList.contains('hidden') &&
        bottomNav &&
        !bottomNav.classList.contains('hidden')
    );
    this.bannerEl.classList.toggle('maydan-ios-banner--above-nav', navVisible);
  }

  private bindObservers(): void {
    this.cleanupObservers();

    this.onLangEvent = (ev: Event) => {
      const detail = (ev as CustomEvent<{ lang?: AppLang }>).detail;
      this.updateLanguage(detail?.lang ?? detectCurrentLang());
    };
    window.addEventListener(LANG_CHANGED_EVENT, this.onLangEvent);

    this.onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape' && this.bannerEl) {
        this.dismiss();
      }
    };
    window.addEventListener('keydown', this.onKeyDown);

    if (typeof MutationObserver !== 'undefined') {
      this.langObserver = new MutationObserver(() => {
        this.updateLanguage(detectCurrentLang());
      });
      this.langObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['lang', 'dir'],
      });

      const appShell = document.getElementById('appShell');
      if (appShell) {
        this.shellObserver = new MutationObserver(() => {
          this.syncNavOffset();
        });
        this.shellObserver.observe(appShell, {
          attributes: true,
          attributeFilter: ['class'],
        });
      }
    }
  }

  private cleanupObservers(): void {
    if (this.onLangEvent) {
      window.removeEventListener(LANG_CHANGED_EVENT, this.onLangEvent);
      this.onLangEvent = null;
    }
    if (this.onKeyDown) {
      window.removeEventListener('keydown', this.onKeyDown);
      this.onKeyDown = null;
    }
    if (this.langObserver) {
      this.langObserver.disconnect();
      this.langObserver = null;
    }
    if (this.shellObserver) {
      this.shellObserver.disconnect();
      this.shellObserver = null;
    }
  }
}

let singletonController: IosInstallBannerController | null = null;

export function initIosInstallBanner(): IosInstallBannerController {
  if (!singletonController) {
    singletonController = new IosInstallBannerController();
  }
  singletonController.mount();
  return singletonController;
}
