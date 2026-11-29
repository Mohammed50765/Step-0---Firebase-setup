/**
 * Workstream B — Tactical Studio Navigation, Labeling & Ergonomics Spec.
 * Keeps Display Mode ("نمط العرض") strictly distinct from Camera Angle ("زاوية الملعب"),
 * distinguishes Side-Panel Launchers from the 6 Primary Section Tabs,
 * and groups the bottom toolbar semantically with a mobile "المزيد" overflow menu.
 */

export type StudioDisplayMode = 'cinematic' | 'studio' | 'fifa' | 'poster';
export type StudioCameraAngle = 'cinematic' | 'top' | 'wide';

export type ProSectionId =
  | 'formations'
  | 'plans'
  | 'moves'
  | 'learn'
  | 'captain'
  | 'lab';

export interface DisplayModeOption {
  id: StudioDisplayMode;
  labelAr: string;
  shortDescAr: string;
  supportsCameraAngle: boolean;
}

export interface CameraAngleOption {
  id: StudioCameraAngle;
  labelAr: string;
  shortDescAr: string;
}

export interface PrimarySectionTabSpec {
  id: ProSectionId;
  labelAr: string;
  shortDescAr: string;
}

export interface SidePanelLauncherSpec {
  buttonId: string;
  panelSide: 'left' | 'right';
  labelAr: string;
  ariaLabelAr: string;
}

export type BottomToolbarGroupId = 'editing' | 'view' | 'analysis' | 'plans';

export interface BottomToolbarActionSpec {
  id: string;
  group: BottomToolbarGroupId;
  labelAr: string;
  showInlineOnMobile: boolean;
}

export interface BottomToolbarGroupSpec {
  id: BottomToolbarGroupId;
  labelAr: string;
  actions: BottomToolbarActionSpec[];
}

/**
 * Display Mode ("نمط العرض"): HOW the studio renders the visual board/cards.
 * Explicitly distinct from Camera Angle ("زاوية الملعب").
 */
export const DISPLAY_MODE_OPTIONS: DisplayModeOption[] = [
  { id: 'cinematic', labelAr: 'سينمائي', shortDescAr: 'ملعب حي متحرك بالمجسمات وزوايا الملعب', supportsCameraAngle: true },
  { id: 'studio', labelAr: 'مبسّط', shortDescAr: 'ملعب واضح وسريع بدون مؤثرات ثقيلة', supportsCameraAngle: false },
  { id: 'fifa', labelAr: 'بطاقات ميدان', shortDescAr: 'بطاقات كل مركز وخطوط التناغم', supportsCameraAngle: false },
  { id: 'poster', labelAr: 'بوستر', shortDescAr: 'تصميم جاهز للحفظ والمشاركة PNG', supportsCameraAngle: false },
];

/**
 * Camera Angle ("زاوية الملعب"): FROM WHICH ANGLE you view the live pitch.
 * Preserves underlying `data-tac-cam` values ('cinematic' | 'top' | 'wide') so
 * Royal Cinematic figurine mode & camera logic remain 100% untouched.
 * Notice: NO button label duplicates "سينمائي" — uses "منظور 2.5D" instead!
 */
export const CAMERA_ANGLE_OPTIONS: CameraAngleOption[] = [
  { id: 'cinematic', labelAr: 'منظور 2.5D', shortDescAr: 'زاوية بث مائلة مع المجسمات الملكية' },
  { id: 'top', labelAr: 'من الأعلى', shortDescAr: 'زاوية عمودية كلاسيكية للتحليل المكاني' },
  { id: 'wide', labelAr: 'واسع', shortDescAr: 'لقطة بانورامية عريضة للملعب بالكامل' },
];

/**
 * The 6 primary sections in the Tactical Studio (Pro Fullscreen topbar & navigation).
 */
export const PRO_SECTION_TABS: PrimarySectionTabSpec[] = [
  { id: 'formations', labelAr: 'التشكيلات', shortDescAr: 'اختيار التشكيلة، دليلها العميق، والأدوار' },
  { id: 'plans', labelAr: 'خطط اللعب', shortDescAr: 'المراحل الـ 7، رد الخصم، ومستشار المباراة' },
  { id: 'moves', labelAr: 'الحركات التكتيكية', shortDescAr: 'المبادئ، الأساليب، وتسجيل التحركات' },
  { id: 'learn', labelAr: 'التعلّم والتدريب', shortDescAr: 'السيناريوهات المتعددة والدروس المتدرجة' },
  { id: 'captain', labelAr: 'أدوات الكابتن', shortDescAr: 'الرموز التوضيحية والأدوات الميدانية' },
  { id: 'lab', labelAr: 'المختبر التكتيكي', shortDescAr: 'المقارنة، التسلل، والتحليل المتقدم' },
];

/**
 * Side-panel drawer launchers (mobile/tablet).
 * Distinct names & styling from PRO_SECTION_TABS — never duplicates "التشكيلات"!
 */
export const SIDE_PANEL_LAUNCHERS: SidePanelLauncherSpec[] = [
  {
    buttonId: 'btnTacProMobLeft',
    panelSide: 'left',
    labelAr: 'لوحة التشكيلة',
    ariaLabelAr: 'فتح لوحة التشكيلة والمحتوى التكتيكي',
  },
  {
    buttonId: 'btnTacProMobRight',
    panelSide: 'right',
    labelAr: 'أدوات الملعب',
    ariaLabelAr: 'فتح لوحة أدوات الرسم والملعب',
  },
];

/**
 * Semantically grouped bottom toolbar actions (4 clear groups).
 * Actions with showInlineOnMobile=false remain cleanly accessible inside the mobile "المزيد" popover.
 */
export const BOTTOM_TOOLBAR_GROUPS: BottomToolbarGroupSpec[] = [
  {
    id: 'editing',
    labelAr: 'التحرير',
    actions: [
      { id: 'btnTacProUndo', group: 'editing', labelAr: 'تراجع', showInlineOnMobile: true },
      { id: 'btnTacProRedo', group: 'editing', labelAr: 'إعادة', showInlineOnMobile: true },
    ],
  },
  {
    id: 'view',
    labelAr: 'العرض',
    actions: [
      { id: 'btnTacProZoomOut', group: 'view', labelAr: 'تصغير', showInlineOnMobile: false },
      { id: 'tacProZoomLabel', group: 'view', labelAr: 'ملاءمة 100%', showInlineOnMobile: false },
      { id: 'btnTacProZoomIn', group: 'view', labelAr: 'تكبير', showInlineOnMobile: false },
    ],
  },
  {
    id: 'analysis',
    labelAr: 'التعلّم والتحليل',
    actions: [
      { id: 'btnTacProScenarios', group: 'analysis', labelAr: 'السيناريوهات', showInlineOnMobile: true },
      { id: 'btnTacProCompare', group: 'analysis', labelAr: 'المقارنة', showInlineOnMobile: false },
      { id: 'btnTacProVoice', group: 'analysis', labelAr: 'الشرح الصوتي', showInlineOnMobile: true },
      { id: 'btnTacProBottomXray', group: 'analysis', labelAr: 'أشعة X', showInlineOnMobile: false },
    ],
  },
  {
    id: 'plans',
    labelAr: 'إدارة الخطة',
    actions: [
      { id: 'btnTacProLibrary', group: 'plans', labelAr: 'المكتبة', showInlineOnMobile: false },
      { id: 'btnTacProBottomSave', group: 'plans', labelAr: 'حفظ', showInlineOnMobile: false },
      { id: 'btnTacProShare', group: 'plans', labelAr: 'مشاركة', showInlineOnMobile: false },
      { id: 'btnTacProBottomExport', group: 'plans', labelAr: 'تصدير PNG', showInlineOnMobile: false },
    ],
  },
];

export function getMobileMoreMenuActions(): BottomToolbarActionSpec[] {
  return BOTTOM_TOOLBAR_GROUPS.flatMap((g) => g.actions.filter((a) => !a.showInlineOnMobile));
}

export interface DisplayCameraResolution {
  cameraBarVisible: boolean;
  effectiveCameraAngle: StudioCameraAngle;
  helperNoteAr: string;
}

/**
 * Determines whether Camera Angle controls apply for the active Display Mode,
 * ensuring Display Mode and Camera Angle never conflict or confuse users.
 */
export function resolveDisplayCameraCompatibility(
  viewMode: StudioDisplayMode,
  cameraAngle: StudioCameraAngle,
  reducedMotion = false
): DisplayCameraResolution {
  const modeOpt = DISPLAY_MODE_OPTIONS.find((m) => m.id === viewMode);
  if (!modeOpt || !modeOpt.supportsCameraAngle) {
    return {
      cameraBarVisible: false,
      effectiveCameraAngle: cameraAngle,
      helperNoteAr: 'زاوية الملعب تعمل عند اختيار نمط العرض «سينمائي».',
    };
  }
  if (reducedMotion && cameraAngle === 'cinematic') {
    return {
      cameraBarVisible: true,
      effectiveCameraAngle: 'top',
      helperNoteAr: 'تم اعتماد الزاوية العلوية لتقليل الحركة.',
    };
  }
  return {
    cameraBarVisible: true,
    effectiveCameraAngle: cameraAngle,
    helperNoteAr: '',
  };
}
