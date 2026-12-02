/**
 * MAYDAN 6V6 — UNIFIED LINEAR SVG ICON SYSTEM (PHASE A)
 * Crisp monochrome stroke icons on a 24×24 grid (stroke-width="1.75", round caps/joins).
 * Standard sizes: 16px (`sm` for buttons) & 18px (`md` for section headings).
 * Tinted with muted gold (#E5C158) or light slate (#A8B2C1) via CSS classes.
 */

export type LineIconName =
  | 'brain'
  | 'bolt'
  | 'glove'
  | 'target'
  | 'ball'
  | 'crown'
  | 'thumbUp'
  | 'muscle'
  | 'alert'
  | 'stop'
  | 'xCircle'
  | 'clipboard'
  | 'flame'
  | 'chart'
  | 'sliders'
  | 'volume'
  | 'bell'
  | 'menu'
  | 'scan'
  | 'eye'
  | 'ghost'
  | 'swords'
  | 'timer'
  | 'cap'
  | 'compass'
  | 'book'
  | 'dna'
  | 'layers'
  | 'trending'
  | 'radar'
  | 'globe'
  | 'star'
  | 'scale'
  | 'camera'
  | 'mic'
  | 'shield'
  | 'swap'
  | 'undo'
  | 'save'
  | 'share'
  | 'megaphone'
  | 'video'
  | 'trash'
  | 'check'
  | 'clock'
  | 'refresh'
  | 'radio'
  | 'news'
  | 'info'
  | 'medkit'
  | 'trophy'
  | 'scroll'
  | 'play'
  | 'pass'
  | 'question'
  | 'calendar'
  | 'wallet';

export type LineIconSize = 'sm' | 'md';
export type LineIconTone = 'gold' | 'slate' | 'ok' | 'danger' | 'inherit';

export interface LineIconRenderOptions {
  size?: LineIconSize;
  tone?: LineIconTone;
  className?: string;
  label?: string;
}

const LINE_ICON_PATHS: Record<LineIconName, string> = {
  brain:
    '<path d="M9.5 4.5a3 3 0 0 0-5.2 2A3 3 0 0 0 3 9.2a3.2 3.2 0 0 0 1 5.8 3 3 0 0 0 5.5 2.5V4.5Z"/>' +
    '<path d="M14.5 4.5a3 3 0 0 1 5.2 2 3 3 0 0 1 1.3 2.7 3.2 3.2 0 0 1-1 5.8 3 3 0 0 1-5.5 2.5V4.5Z"/>' +
    '<path d="M9.5 9h5M9.5 14h5"/>',
  bolt: '<polygon points="13 2 4 14 11 14 10 22 20 10 13 10 13 2"/>',
  glove:
    '<path d="M7 12V6a1.5 1.5 0 0 1 3 0v4"/>' +
    '<path d="M10 10V5a1.5 1.5 0 0 1 3 0v5"/>' +
    '<path d="M13 10V6.5a1.5 1.5 0 0 1 3 0V12"/>' +
    '<path d="M16 11a1.5 1.5 0 0 1 3 0v3.5A6.5 6.5 0 0 1 12.5 21H11a5 5 0 0 1-4.8-3.6L4.8 13a1.5 1.5 0 0 1 2.2-1.7"/>',
  target:
    '<circle cx="12" cy="12" r="9"/>' +
    '<circle cx="12" cy="12" r="5"/>' +
    '<circle cx="12" cy="12" r="1.5"/>',
  ball:
    '<circle cx="12" cy="12" r="9"/>' +
    '<polygon points="12 8 15.2 10.3 14 14 10 14 8.8 10.3"/>' +
    '<path d="M12 3v5M20.5 9.2 15.2 10.3M17.3 19.3 14 14M6.7 19.3 10 14M3.5 9.2 8.8 10.3"/>',
  crown:
    '<path d="M3 17 5 7l4.5 4L12 5l2.5 6L19 7l2 10H3Z"/>' +
    '<path d="M4 20h16"/>',
  thumbUp:
    '<path d="M7 10v11H4a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1h3Z"/>' +
    '<path d="M7 10.5 11.4 4.2a1.7 1.7 0 0 1 3 1.1L13.5 9h5.3a2 2 0 0 1 1.9 2.5l-1.5 6.5A2.5 2.5 0 0 1 16.8 20H7"/>',
  muscle:
    '<path d="M3 12h3.5l2-5 3.5 10 2.5-6 1.5 3H21"/>',
  alert:
    '<path d="M10.3 3.9 2.2 18a2 2 0 0 0 1.7 3h16.2a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/>' +
    '<path d="M12 9v4M12 17h.01"/>',
  stop:
    '<polygon points="7.9 3 16.1 3 21 7.9 21 16.1 16.1 21 7.9 21 3 16.1 3 7.9 7.9 3"/>' +
    '<path d="M9 9h6v6H9Z"/>',
  xCircle:
    '<circle cx="12" cy="12" r="9"/>' +
    '<path d="m15 9-6 6M9 9l6 6"/>',
  clipboard:
    '<rect x="5" y="4" width="14" height="17" rx="2"/>' +
    '<path d="M9 4V3h6v1"/>' +
    '<path d="M9 10h6M9 14h6"/>',
  flame:
    '<path d="M12 2.5c2.2 3 5.5 5.4 5.5 10a5.5 5.5 0 1 1-11 0c0-2.4 1-4.5 2.4-6.2.4 1.6 1.4 2.4 2.3 2.7-.2-2.2.2-4.6.8-6.5Z"/>',
  chart:
    '<path d="M4 19h16"/>' +
    '<path d="M7 19v-6M12 19V7M17 19v-9"/>',
  sliders:
    '<path d="M4 7h16M4 17h16"/>' +
    '<circle cx="9" cy="7" r="2"/>' +
    '<circle cx="15" cy="17" r="2"/>',
  volume:
    '<polygon points="11 5 6 9 3 9 3 15 6 15 11 19 11 5"/>' +
    '<path d="M15.5 8.5a5 5 0 0 1 0 7"/>' +
    '<path d="M18.5 5.5a9 9 0 0 1 0 13"/>',
  bell:
    '<path d="M18 8a6 6 0 1 0-12 0c0 7-3 8.5-3 8.5h18s-3-1.5-3-8.5"/>' +
    '<path d="M10.3 20a2 2 0 0 0 3.4 0"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  scan:
    '<circle cx="12" cy="12" r="8"/>' +
    '<circle cx="12" cy="12" r="3"/>' +
    '<path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
  eye:
    '<path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12Z"/>' +
    '<circle cx="12" cy="12" r="2.8"/>',
  ghost:
    '<path d="M6 20V10a6 6 0 1 1 12 0v10l-2.5-2-2 2-1.5-2-1.5 2-2-2L6 20Z"/>' +
    '<circle cx="10" cy="10.5" r="0.8"/>' +
    '<circle cx="14" cy="10.5" r="0.8"/>',
  swords:
    '<path d="M14.5 17.5 4 7V4h3l10.5 10.5"/>' +
    '<path d="m13 19 6-6M16 16l4 4"/>' +
    '<path d="M9.5 17.5 20 7V4h-3L6.5 14.5"/>' +
    '<path d="m11 19-6-6M8 16l-4 4"/>',
  timer:
    '<circle cx="12" cy="13" r="8"/>' +
    '<path d="M12 9v4l2.5 2"/>' +
    '<path d="M9 2h6"/>',
  cap:
    '<path d="M2 9.5 12 5l10 4.5L12 14 2 9.5Z"/>' +
    '<path d="M6 11.5v5c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5v-5"/>' +
    '<path d="M22 10v5"/>',
  compass:
    '<circle cx="12" cy="12" r="9"/>' +
    '<polygon points="15.8 8.2 13.7 13.7 8.2 15.8 10.3 10.3 15.8 8.2"/>',
  book:
    '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21V5.5Z"/>' +
    '<path d="M8 7h8M8 11h6"/>',
  dna:
    '<path d="M7 3c0 5 10 4 10 9s-10 4-10 9"/>' +
    '<path d="M17 3c0 5-10 4-10 9s10 4 10 9"/>' +
    '<path d="M8.5 7h7M8.5 17h7"/>',
  layers:
    '<polygon points="12 3 3 8 12 13 21 8 12 3"/>' +
    '<path d="m3 12.5 9 5 9-5"/>' +
    '<path d="m3 17 9 5 9-5"/>',
  trending:
    '<polyline points="3 17 9 11 13 15 21 7"/>' +
    '<polyline points="15 7 21 7 21 13"/>',
  radar:
    '<polygon points="12 3 20 8.5 17 18.5 7 18.5 4 8.5"/>' +
    '<polygon points="12 7.5 16 10.5 14.5 15.5 9.5 15.5 8 10.5"/>',
  globe:
    '<circle cx="12" cy="12" r="9"/>' +
    '<path d="M3 12h18"/>' +
    '<path d="M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18"/>',
  star:
    '<polygon points="12 3.2 14.8 8.8 21 9.7 16.5 14.1 17.6 20.3 12 17.3 6.4 20.3 7.5 14.1 3 9.7 9.2 8.8 12 3.2"/>',
  scale:
    '<path d="M12 3v18M6 21h12M4 7h16"/>' +
    '<path d="m6 7-3 6a3 3 0 0 0 6 0L6 7Z"/>' +
    '<path d="m18 7-3 6a3 3 0 0 0 6 0l-3-6Z"/>',
  camera:
    '<path d="M4 8h3l1.6-2.4A1.5 1.5 0 0 1 9.8 5h4.4a1.5 1.5 0 0 1 1.2.6L17 8h3a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 20 20H4a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 4 8Z"/>' +
    '<circle cx="12" cy="13.5" r="3.2"/>',
  mic:
    '<rect x="9" y="3" width="6" height="11" rx="3"/>' +
    '<path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M9 21h6"/>',
  shield:
    '<path d="M12 3 4.5 6.2V12c0 4.6 3.2 7.8 7.5 9 4.3-1.2 7.5-4.4 7.5-9V6.2L12 3Z"/>',
  swap:
    '<path d="M4 8h15l-3.5-3.5"/>' +
    '<path d="M20 16H5l3.5 3.5"/>',
  undo:
    '<path d="M9 14 4 9l5-5"/>' +
    '<path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
  save:
    '<path d="M5 4h11l3 3v13H5V4Z"/>' +
    '<path d="M8 4v5h7V4"/>' +
    '<rect x="8" y="13" width="8" height="7"/>',
  share:
    '<circle cx="18" cy="5.5" r="2.5"/>' +
    '<circle cx="6" cy="12" r="2.5"/>' +
    '<circle cx="18" cy="18.5" r="2.5"/>' +
    '<path d="m8.2 10.8 7.5-4.2M8.2 13.2l7.5 4.2"/>',
  megaphone:
    '<path d="m3 11 14-6v14L3 13v-2Z"/>' +
    '<path d="M17 9a3 3 0 0 1 0 6"/>' +
    '<path d="M7 14v5h3v-4"/>',
  video:
    '<rect x="3" y="6" width="13" height="12" rx="2"/>' +
    '<polygon points="16 10 21 7 21 17 16 14 16 10"/>',
  trash:
    '<path d="M4 7h16M9 7V4h6v3"/>' +
    '<path d="M6 7l1 13a1.5 1.5 0 0 0 1.5 1.5h7A1.5 1.5 0 0 0 17 20l1-13"/>',
  check:
    '<circle cx="12" cy="12" r="9"/>' +
    '<path d="m8.5 12.5 2.4 2.4 4.8-5.4"/>',
  clock:
    '<circle cx="12" cy="12" r="9"/>' +
    '<path d="M12 7v5l3.5 2"/>',
  refresh:
    '<path d="M20 11a8 8 0 0 0-14.3-4.7L3 9"/>' +
    '<path d="M3 4v5h5"/>' +
    '<path d="M4 13a8 8 0 0 0 14.3 4.7L21 15"/>' +
    '<path d="M21 20v-5h-5"/>',
  radio:
    '<circle cx="12" cy="12" r="2.4"/>' +
    '<path d="M8.1 15.9a5.5 5.5 0 0 1 0-7.8M15.9 8.1a5.5 5.5 0 0 1 0 7.8"/>' +
    '<path d="M5.3 18.7a9.5 9.5 0 0 1 0-13.4M18.7 5.3a9.5 9.5 0 0 1 0 13.4"/>',
  news:
    '<rect x="4" y="4" width="16" height="16" rx="2"/>' +
    '<path d="M8 9h8M8 13h8M8 17h5"/>',
  info:
    '<circle cx="12" cy="12" r="9"/>' +
    '<path d="M12 10.5v5.5M12 7.5h.01"/>',
  medkit:
    '<rect x="3" y="7" width="18" height="13" rx="2"/>' +
    '<path d="M9 7V5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5v2"/>' +
    '<path d="M12 10.5v6M9 13.5h6"/>',
  trophy:
    '<path d="M7 4h10v5a5 5 0 0 1-10 0V4Z"/>' +
    '<path d="M7 6H4v2.5A2.5 2.5 0 0 0 6.5 11H7"/>' +
    '<path d="M17 6h3v2.5A2.5 2.5 0 0 1 17.5 11H17"/>' +
    '<path d="M12 14v5M8.5 19h7"/>',
  scroll:
    '<path d="M6 4h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z"/>' +
    '<path d="M8 9h8M8 13h8M8 17h4"/>',
  play: '<polygon points="7 4 19 12 7 20 7 4"/>',
  pass:
    '<path d="M4 17c4-6 10-9 16-10"/>' +
    '<polyline points="15 4 20 7 17 12"/>',
  question:
    '<circle cx="12" cy="12" r="9"/>' +
    '<path d="M9.5 9.2a2.5 2.5 0 0 1 4.8.8c0 1.8-2.3 2.2-2.3 3.8"/>' +
    '<path d="M12 17.2h.01"/>',
  calendar:
    '<rect x="4" y="5" width="16" height="15" rx="2"/>' +
    '<path d="M8 3v4M16 3v4M4 10h16"/>',
  wallet:
    '<rect x="3" y="6" width="18" height="13" rx="2"/>' +
    '<path d="M15 12.5h6"/>' +
    '<circle cx="16.5" cy="12.5" r="0.8"/>',
};

export const LINE_ICON_NAMES = Object.keys(LINE_ICON_PATHS) as LineIconName[];

export function renderLineIconSvg(name: LineIconName, opts: LineIconRenderOptions = {}): string {
  const paths = LINE_ICON_PATHS[name] || LINE_ICON_PATHS.info;
  const size: LineIconSize = opts.size === 'md' ? 'md' : 'sm';
  const px = size === 'md' ? 18 : 16;
  const tone: LineIconTone = opts.tone || 'inherit';
  const toneCls = tone !== 'inherit' ? ` line-icon--${tone}` : '';
  const extraCls = opts.className ? ` ${opts.className}` : '';
  const ariaAttr = opts.label
    ? `role="img" aria-label="${opts.label.replace(/"/g, '&quot;')}"`
    : 'aria-hidden="true"';

  return (
    `<svg class="line-icon line-icon--${size}${toneCls}${extraCls}" ` +
    `width="${px}" height="${px}" viewBox="0 0 24 24" fill="none" ` +
    `stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" ${ariaAttr}>` +
    paths +
    `</svg>`
  );
}

/**
 * Hydrates all `[data-line-icon="<name>"]` placeholders inside the given DOM root.
 * Safe to run repeatedly; preserves sibling elements and event listeners.
 */
export function hydrateLineIcons(root: ParentNode = document): void {
  root.querySelectorAll<HTMLElement>('[data-line-icon]').forEach((el) => {
    const name = el.dataset.lineIcon as LineIconName | undefined;
    if (!name || !(name in LINE_ICON_PATHS)) return;
    const size = (el.dataset.lineSize as LineIconSize | undefined) || 'sm';
    const tone = (el.dataset.lineTone as LineIconTone | undefined) || 'inherit';
    el.classList.add('line-icon-slot');
    el.innerHTML = renderLineIconSvg(name, { size, tone });
  });
}
