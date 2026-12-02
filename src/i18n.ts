/**
 * MAYDAN 6v6 — Unified Bilingual i18n Dictionary & Direction Controller ('ar' default / 'en')
 *
 * Design rules:
 * - Default language is always Arabic ('ar', dir='rtl').
 * - Persistence uses TACTICS_LANG_STORAGE_KEY ('maydan_lang_v1') so the entire app
 *   and Tactics Studio / Coach Hub stay 100% synchronized.
 * - Canonical Firestore/DB enum strings (positions, foot, attendance status, match result,
 *   injury severity, library categories) remain untouched in storage and <option value="...">;
 *   only visible UI labels are translated via domain helpers and DOM data-i18n attributes.
 * - User-entered names/notes/custom texts remain untouched (except demo showcase legends
 *   which explicitly carry bilingual metadata like `nameEn` and `teamNameEn`).
 */

export const LANG_STORAGE_KEY = 'maydan_lang_v1';
export const LANG_CHANGED_EVENT = 'maydan:langChanged';

export type AppLang = 'ar' | 'en';

export const AR = {
  // Meta & Common
  'meta.title': 'ميدان 6v6 — النسخة الملكية',
  'meta.appTitle': 'ميدان 6v6',
  'meta.description': 'تطبيق إدارة فريق كرة قدم سداسي (6 ضد 6) مع درع ميدان الملكي، وضع المباراة المباشر، لوحة التكتيك، الجاهزية والحضور، الإصابات والتوعية، ولوحة الكابتن.',
  'common.appName': 'ميدان 6v6',
  'common.defaultTeamName': 'فريق السداسي',
  'common.close': 'إغلاق',
  'common.closeX': 'إغلاق ✕',
  'common.cancel': 'إلغاء',
  'common.back': 'رجوع',
  'common.save': 'حفظ',
  'common.copy': 'نسخ',
  'common.copied': 'تم النسخ',
  'common.share': 'مشاركة',
  'common.undo': 'تراجع',
  'common.retry': '🔄 إعادة المحاولة',
  'common.hide': 'إخفاء',
  'common.skip': 'تخطي',
  'common.next': 'التالي',
  'common.prev': 'السابق',
  'common.delete': 'حذف',
  'common.edit': 'تعديل',
  'common.confirm': 'تأكيد',
  'common.loading': 'جاري التحميل...',
  'common.free': 'مجاني',
  'common.notSet': 'غير محدّد',
  'common.local': 'محلي',
  'common.none': 'لا يوجد',
  'common.player': 'لاعب',
  'common.playersCount': '{n} لاعب',
  'common.matchesCount': '{n} مباراة',
  'common.invitesCount': '{n} دعوات',
  'common.points': '{n} نقطة',
  'common.pts': 'نقطة',
  'common.minutesShort': 'د',
  'common.optional': 'اختياري',
  'common.langLabel': 'اللغة',
  'common.langAr': 'العربية',
  'common.langEn': 'English',
  'common.switchToEn': 'EN',
  'common.switchToAr': 'AR',

  // Boot & Banners
  'boot.restoring': 'جاري استعادة جلستك وفريقك...',
  'boot.cloudSync': 'ميدان 6v6 • مزامنة سحابية آمنة',
  'boot.slowTitle': '⏳ استغرقت استعادة الجلسة وقتاً أطول من المعتاد',
  'boot.slowDesc': 'تحقّق من اتصال الإنترنت ثم أعد المحاولة أو انتقل لشاشة الدخول.',
  'boot.proceedLogin': 'شاشة الدخول',
  'banner.offline': '📡 لا يوجد اتصال بالإنترنت — تعمل الآن بدون اتصال سحابي',
  'banner.quota': '⚠️ وصل المشروع إلى الحد اليومي المجاني لقراءات قاعدة البيانات.',
  'banner.demoNotice': '<strong>وضع محلي تجريبي</strong> — اربط Google للدعوات والفرق الجماعية.',
  'banner.demoSwitchGoogle': 'ربط Google',
  'banner.googleTeamText': '✨ تعمل بمساحة تدريب محلية — أنشئ فريقك السحابي أو انضم لفريق أصدقائك عبر كود الدعوة أو QR.',
  'banner.googlePendingWait': '⏳ طلبك قيد انتظار موافقة مؤسس الفريق ({team}) — يمكنك تنبيهه عبر واتساب أو تحديث الحالة.',
  'banner.nudgeWhatsapp': 'نبّه المؤسس عبر واتساب',
  'banner.refreshStatus': 'تحديث الحالة',

  // Header & Top Bars
  'hdr.switchTeamTitle': 'تبديل الفريق أو إنشاء فريق جديد',
  'hdr.switchTeamAria': 'تبديل الفريق',
  'hdr.myTeamsBtn': '▾ فرقي',
  'hdr.inviteBtn': 'دعوة',
  'hdr.inviteTitle': 'دعوة أصدقاء والانضمام',
  'hdr.notifBtn': 'التنبيهات',
  'hdr.notifTitle': 'مركز التنبيهات',
  'hdr.moreBtn': 'المزيد',
  'hdr.moreTitle': 'الأقسام والإعدادات الإضافية',
  'hdr.logoutBtn': 'خروج',
  'hdr.logoutTitle': 'تسجيل الخروج',
  'hdr.newTeamBtn': '+ فريق جديد',
  'hdr.joinCodeBtn': '🤝 انضمام بكود',
  'hdr.joinWithCode': '🤝 الانضمام بكود دعوة',
  'hdr.createNewTeam': '✨ إنشاء فريق جديد',

  // Bottom Navigation
  'nav.ariaLabel': 'التنقل الرئيسي',
  'nav.team': 'الفريق',
  'nav.lineup': 'التشكيلة',
  'nav.match': 'المباراة',
  'nav.stats': 'الإحصائيات',
  'nav.card': 'بطاقتي',

  // More Sheet
  'sheet.title': 'المزيد والأدوات',
  'sheet.groupMatch': 'المباراة والجاهزية',
  'sheet.readyItem': 'الجاهزية والحضور وحاسبة القطّة',
  'sheet.injuriesItem': 'الإصابات والإسعافات والتوعية',
  'sheet.groupDev': 'التطوير والترفيه',
  'sheet.libraryItem': 'المكتبة الكروية العالمية',
  'sheet.socialItem': 'المرح والمشاهير والاقتراحات',
  'sheet.groupTeam': 'الفريق والخصوصية',
  'sheet.teamSettingsItem': 'إعدادات الفريق وإدارة الأعضاء',
  'sheet.adminItem': 'لوحة الكابتن المتقدمة',
  'sheet.legalItem': 'الخصوصية والشروط والدعم الفني',
  'sheet.fontToggle': 'أ+ تكبير الخط',
  'sheet.fontToggleTitle': 'تكبير أو تصغير حجم الخط',
  'sheet.dataSaver': 'توفير البيانات',
  'sheet.dataSaverTitle': 'تخفيف المؤثرات البصرية',
  'sheet.tour': 'جولة سريعة',
  'sheet.tourTitle': 'جولة سريعة في التطبيق',

  // Tab 0: Team Command Center
  'team.modeFriends': 'جو أصدقاء',
  'team.modeOrganizers': 'منظّمون',
  'team.subtitle': 'قائمة الفريق المباشرة • تحديث فوري للجميع',
  'team.inviteCta': 'دعوة أصدقاء + QR',
  'team.settingsBtn': 'إعدادات الفريق',
  'team.nextMatchTitle': 'المباراة القادمة',
  'team.nextMatchLoading': 'جاري تحميل موعد المباراة القادمة...',
  'team.manageScheduleBtn': 'إدارة الموعد والقطّة',
  'team.hexKicker': 'مؤشر الحضور السداسي للمباراة',
  'team.hexWaiting': 'بانتظار تأكيدات اللاعبين',
  'team.hexConfirmedPrefix': 'مؤكّدون:',
  'team.hexSegmentsHint': '{lit}/6 أضلاع مضاءة',
  'team.kpiShare': 'قطّة الفرد',
  'team.kpiMatchTime': 'موعد المباراة',
  'team.quickAttendLabel': 'حضورك للمباراة القادمة:',
  'team.attendGoing': 'جاي',
  'team.attendMaybe': 'محتمل',
  'team.attendOut': 'معتذر',
  'team.pitchDetailsBtn': 'تفاصيل القطّة',
  'team.actionKicker': 'شو المطلوب منك الآن؟',
  'team.actionTagDefault': 'خطوة واحدة سريعة',
  'team.actionTitleDefault': 'أكّد حضورك للمباراة القادمة',
  'team.actionDescDefault': 'حدد موقفك بلمسة واحدة حتى تكتمل تشكيلة السداسي.',
  'team.actionCtaDefault': 'سجّل حضورك',
  'team.quickAria': 'اختصارات مركز التحكم',
  'team.quickTactics': 'التشكيلة والتكتيك',
  'team.quickReady': 'الجاهزية والقطّة',
  'team.quickMatch': 'تسجيل مباراة',
  'team.quickStats': 'الإحصائيات',
  'team.pendingCardTitle': 'طلبك وصل للمؤسس',
  'team.pendingCardDesc': 'طلب انضمامك قيد المراجعة الآن — فور موافقة المؤسس ستنضم تلقائياً لقائمة الفريق السحابية.',
  'team.pendingReqTitle': 'طلبات الانضمام المعلّقة',
  'team.pendingReqNote': 'موافقة فورية للمؤسس',
  'team.membersTitle': 'أعضاء الفريق المباشرون',
  'team.membersHint': 'الصورة • المركز • حضور المباراة القادمة',
  'team.noMembers': 'لا يوجد أعضاء في القائمة بعد.',
  'team.approveBtn': 'قبول',
  'team.rejectBtn': 'رفض',
  'team.youBadge': 'أنت',
  'team.roleFounder': 'المؤسس',
  'team.roleOrganizer': 'منظّم',
  'team.roleCaptain': 'كابتن',
  'team.roleMember': 'عضو',
  'team.matchScheduleMeta': '{date} • {time} • {venue}',

  // Tab 1: FIFA Card & Profile
  'fifa.onbReminderKicker': 'WELCOME TO MAYDAN • CREATE YOUR PLAYER CARD',
  'fifa.onbReminderTitle': 'لم تكمل إعداد بطاقتك الكريستالية الملكية وحمضك الكروي بعد',
  'fifa.onbReminderDesc': 'اختر مركزك في 6v6 ودورك التكتيكي وأجب عن 9 مواقف كروية لتوليد بطاقتك وهويتك بدقة (360 نقطة).',
  'fifa.onbReminderBtn': 'أكمل إنشاء بطاقتك الآن',
  'fifa.demoSwitcherTitle': 'معاينة بطاقات تشكيلة ميدان ليجندز (الوضع التجريبي)',
  'fifa.demoSwitcherDesc': 'اختر أي أسطورة لاستعراض بطاقته الكريستالية وتقييمه ومهاراته الست فوراً',
  'fifa.demoSquadBadge': '6 أساسي + 2 احتياط',
  'fifa.formTooltip': 'مؤشر الفورمة لآخر مباراتين (منفصل عن OVR الأساسي)',
  'fifa.editDisplayNameAria': 'تعديل الاسم الظاهر في الملعب',
  'fifa.footerGoals': 'أهداف',
  'fifa.footerAssists': 'تمريرات',
  'fifa.footerCommitment': 'الالتزام',
  'fifa.uploadPhotoBtn': 'رفع صورتي (مدمجة بالدرع)',
  'fifa.removePhotoBtn': 'إزالة',
  'fifa.photoZoom': 'تكبير الصورة',
  'fifa.photoHeight': 'ارتفاع الوجه',
  'fifa.photoHint': 'تُدمج صورتك بتدرّج ناعم داخل الدرع الكريستالي بدون إطار مربع، وتُضغط تلقائياً.',
  'fifa.exportPngBtn': 'تصدير البطاقة PNG',
  'fifa.celebrateBtn': 'احتفالية البطاقة',
  'fifa.dnaKicker': 'MAYDAN PLAYER DNA • SCOUTING DRAFT',
  'fifa.dnaCtaTitle': 'اكتشف أو حدّث حمضك الكروي ودورك التكتيكي',
  'fifa.dnaCtaDesc': 'اختر مركزك في 6v6 ودورك التكتيكي، وأجب عن 9 مواقف كروية لمعاينة هويتك قبل اعتمادها (360 نقطة).',
  'fifa.dnaCtaBtn': 'اكتشف حمضي الكروي',
  'fifa.createCardCta': 'أنشئ بطاقتك الآن',
  'fifa.subtab.overview': 'نظرة عامة',
  'fifa.subtab.analysis': 'التحليل والهوية',
  'fifa.subtab.challenges': 'التحديات والكيمياء',
  'fifa.dnaHeading': 'الهوية الكروية والدور التكتيكي',
  'fifa.dnaBadge': 'بطاقتك التكتيكية',
  'fifa.layersTitle': 'مستوى الإثبات والثقة وشفافية التقييم (3 ركائز منفصلة)',
  'fifa.layersDesc': 'فصل واضح بين القدرة الأساسية، الأداء الميداني الموثّق، وتقييم البطاقة الفعلية',
  'fifa.layer1Title': '1. القدرة الأساسية',
  'fifa.layer1Sub': 'ميزانية البداية (360)',
  'fifa.layer2Title': '2. الأداء الميداني',
  'fifa.layer2Sub': 'مباريات موثّقة + زملاء + كابتن',
  'fifa.layer3Title': '3. البطاقة الفعلية',
  'fifa.layer3Sub': 'محمي من التضخم والقفزات',
  'fifa.historySummary': 'تطور البطاقة وتاريخ التقييم',
  'fifa.radarTitle': 'الرسم العنكبوتي للمهارات',
  'fifa.twinTitle': 'توأمك العالمي (30 نجماً)',
  'fifa.allStarsBtn': 'كل الـ 30 نجماً',
  'fifa.roleModelTitle': 'قدوتي العالمية وخريطة الفجوة',
  'fifa.roleModelDesc': 'اختر نجمك المفضل من قاعدة الـ 30 نجماً لتعرف أقرب 3 مهارات توصلك لأسلوبه في 6v6',
  'fifa.socialDnaTitle': 'المشاركة والتحديات الاجتماعية وكيمياء الفريق',
  'fifa.socialDnaDesc': 'خمّن حمضي الكروي • نظرتي مقابل الفريق • كيمياء الثنائيات في 6v6',
  'fifa.socialDnaBadge': 'اختياري • احترام وتنافس شريف',
  'fifa.advEditorTitle': 'محرر البطاقة المتقدم (360 نقطة)',
  'fifa.advEditorDesc': 'تخصيص يدوي للإحصائيات الست (360 نقطة)، قوالب المراكز، الموازنة التلقائية، وتفاصيل الـ10 مهارات',
  'fifa.advEditorOpenBadge': 'اضغط للفتح ▾',
  'fifa.advEditorHeading': 'تحديث بطاقة اللاعب (تعديل يدوي متقدم)',
  'fifa.skillsLockedTag': 'المهارات مقفولة من الكابتن — يمكنك تعديل بياناتك الأساسية وحفظها',
  'fifa.budgetTitle': 'ميزانية إنشاء البطاقة (360 نقطة)',
  'fifa.budgetComplete': '✓ التوزيع مكتمل',
  'fifa.budgetPresetBtn': 'توزيع المركز',
  'fifa.budgetAutoFixBtn': 'موازنة 360',
  'fifa.budgetHint': 'وزّع بالضبط 360 نقطة على 6 إحصائيات (الحد الأدنى 40 والأقصى 85 لكل إحصائية). <strong>التقييم الذاتي نقطة بداية فقط</strong>، ويتطوّر تقييمك الرسمي تدريجياً من مبارياتك الموثّقة وتقييم الزملاء والكابتن.',
  'fifa.lblName': 'الاسم الظاهر في الملعب',
  'fifa.phName': 'لقبك في الملعب',
  'fifa.lblJersey': 'الرقم',
  'fifa.lblAge': 'العمر',
  'fifa.lblHeight': 'الطول (سم)',
  'fifa.lblWeight': 'الوزن (كغ)',
  'fifa.lblFoot': 'القدم',
  'fifa.lblPos1': 'المركز الأساسي',
  'fifa.lblPos2': 'المركز البديل',
  'fifa.lblMidRole': 'دور الوسط (وزن OVR)',
  'fifa.midRoleCM': 'وسط متوازن (CM)',
  'fifa.midRoleCAM': 'صانع ألعاب (CAM)',
  'fifa.stats6Title': 'الإحصائيات الأساسية الست (40–85)',
  'fifa.skills10Summary': '▾ تفاصيل الـ 10 مهارات (متزامنة مع الرادار والتوأم العالمي)',
  'fifa.phStrengths': 'أقوى 3 مميزات',
  'fifa.phWeaknesses': 'أضعف 3 نقاط',
  'fifa.phSeasonGoal': 'هدفك الشخصي بالموسم',
  'fifa.phAvailability': 'أوقات التوفر',
  'fifa.saveProfileBtn': 'حفظ وتحديث البطاقة',
  'fifa.levelLine': '{pos} • المستوى {lvl} • {xp} XP',
  'fifa.remainingStats': 'متبقي {n}',
  'fifa.overBudget': 'تجاوز بـ {n}',
  'fifa.budgetLabel': '{sum} / 360 ({state})',

  // Tab 2: Live Match & Report
  'live.title': 'وضع المباراة المباشر',
  'live.subtitle': 'مؤقّت + نتيجة + سجل أحداث مع حماية ضد اللمس المكرّر',
  'live.resetBtn': 'تصفير',
  'live.half1': 'الشوط 1',
  'live.half2': 'شوط 2',
  'live.halfLabel': 'الشوط {n}',
  'live.startBtn': 'ابدأ',
  'live.pauseBtn': 'إيقاف مؤقت',
  'live.ourTeam': 'فريقنا',
  'live.opponentTeam': 'الخصم',
  'live.goalBtn': 'هدف',
  'live.assistBtn': 'تمريرة حاسمة',
  'live.shotBtn': 'تسديدة',
  'live.saveBtn': 'إنقاذ',
  'live.turnoverBtn': 'خسارة كرة',
  'live.transferBtn': 'نقل الأرقام والدقائق والنتيجة إلى تقرير المباراة',
  'live.reportTitle': 'تقرير ما بعد المباراة (دقيقتين فقط)',
  'live.sessionLabel': 'ربط بجلسة مباراة رسمية موثّقة (مطلوب لاستلام XP التطور)',
  'live.sessionFriendly': 'تقرير ودي (غير مرتبط بجلسة مباراة رسمية)',
  'live.phOpponent': 'اسم الفريق الخصم',
  'live.pitchModeLabel': 'نمط الملعب',
  'live.matchResultLabel': 'نتيجة المباراة',
  'live.concededLabel': 'أهداف استقبلناها',
  'live.myGoalsLabel': 'أهدافي (حد أقصى 12)',
  'live.myAssistsLabel': 'تمريرات حاسمة (حد أقصى 12)',
  'live.minutesLabel': 'دقائق اللعب',
  'live.interceptionsLabel': 'استخلاصات / تصدّيات',
  'live.turnoversLabel': 'خسارة كرات',
  'live.motmLabel': 'أفضل لاعب',
  'live.myRatingLabel': 'تقييم أدائي',
  'live.rpeLabel': 'تعب المباراة',
  'live.phBestMoment': 'أفضل لحظة بالمباراة',
  'live.phWorstMoment': 'أسوأ لحظة نتعلم منها',
  'live.integrityNote': 'حماية النزاهة: لا تُحتسب التقارير غير الموثّقة في التقييم أو التطور. اربط التقرير بجلسة مباراة موثّقة وفور توثيقه من زميلك يمكنك استلام 40–100 XP للتطور من تبويب «بطاقتي».',
  'live.submitReportBtn': 'إرسال التقرير (بانتظار توثيق الفريق)',
  'live.feedTitle': 'آخر تقارير الفريق (توثيق الزملاء)',
  'live.feedBadge': 'تحديث مباشر',
  'live.loadMoreReports': 'عرض المزيد من التقارير',
  'live.noEvents': 'لم تُسجّل أحداث بعد — ابدأ المؤقت واضغط على أزرار المباراة.',
  'live.noReports': 'لا توجد تقارير مباريات بعد.',
  'live.verifiedBadge': '✓ موثّق ({n})',
  'live.pendingVerifyBadge': 'بانتظار التوثيق',
  'live.confirmReportBtn': 'توثيق التقرير',
  'live.confirmedByYou': '✓ تم توثيقك',
  'live.evGoal': 'هدف',
  'live.evAssist': 'تمريرة حاسمة',
  'live.evShot': 'تسديدة',
  'live.evSave': 'إنقاذ',
  'live.evTurnover': 'خسارة كرة',
  'live.evOurGoal': 'هدف لفريقنا',
  'live.evOppGoal': 'هدف للخصم',

  // Tab 3: Tactics Studio
  'tac.phasesAria': 'مراحل اللعب التكتيكية',
  'tac.phase.attack': 'الهجوم',
  'tac.phase.defend': 'الدفاع',
  'tac.phase.gegenpress': 'الضغط العكسي',
  'tac.phase.counter': 'التحول السريع',
  'tac.phase.highpress': 'الضغط العالي',
  'tac.phase.possession': 'الاستحواذ',
  'tac.phase.setpieces': 'الكرات الثابتة',
  'tac.optionsBtn': 'خيارات الخطة',
  'tac.fullscreenBtn': 'تكبير الاستوديو',
  'tac.fullscreenTitle': 'فتح استوديو التكتيك بملء الشاشة',
  'tac.mobilePitchFs': 'ملء الشاشة',
  'tac.mobilePitchFsTitle': 'عرض الملعب بملء الشاشة على الجوال',
  'tac.mobilePitchFsExit': 'خروج',
  'tac.mobilePitchFsPlay': 'تشغيل',
  'tac.mobilePitchFsPause': 'إيقاف',
  'tac.xrayBtn': 'أشعة X',
  'tac.xrayTitle': 'تحليل السيطرة وظلال التغطية وخطوط التمرير',
  'tac.formationAria': 'اختيار الخطة',
  'tac.viewModeLabel': 'نمط العرض',
  'tac.view.cinematic': 'سينمائي',
  'tac.view.studio': 'مبسّط',
  'tac.view.fifa': 'بطاقات ميدان',
  'tac.view.poster': 'بوستر',
  'tac.labDockTitle': 'مختبر الذكاء التكتيكي',
  'tac.labDockPill': '5 منظومات محلية 100%',
  'tac.labXrayShort': 'أشعة X',
  'tac.labXraySub': 'السيطرة والتمرير',
  'tac.labRadarShort': 'رادار العمياء',
  'tac.labRadarSub': 'مسح وقرار سريع',
  'tac.labGhostShort': 'خطط الشبح',
  'tac.labGhostSub': 'مسرح وتحدّي',
  'tac.labDuelShort': 'مواجهة 1v1',
  'tac.labDuelSub': 'مدافع متكيّف',
  'tac.labPitWallShort': 'غرفة الدكة',
  'tac.labPitWallSub': 'تدوير Pit-Wall',
  'tac.toggle25D': '2.5D مائل',
  'tac.toggleTriangles': 'مثلثات التمرير',
  'tac.toggleOpponents': 'الخصم',
  'tac.toggleRecord': 'سجّل خطتك',
  'tac.compareBtn': 'مقارنة: الصحيح ⇄ الخطأ الشائع',
  'tac.cameraLabel': 'زاوية الملعب:',
  'tac.cam.cinematic': 'منظور 2.5D',
  'tac.cam.top': 'من الأعلى',
  'tac.cam.wide': 'واسع',
  'tac.replay': 'إعادة',
  'tac.prevStep': 'السابق',
  'tac.play': 'تشغيل',
  'tac.pause': 'إيقاف',
  'tac.nextStep': 'التالي',
  'tac.speed': 'السرعة',
  'tac.speedMoveLabel': 'سرعة الحركة:',
  'tac.voiceTitle': 'التعليق الصوتي',
  'tac.voiceSettingsBtn': 'إعدادات الصوت',
  'tac.sfxOnBtn': 'مؤثرات: مفعّلة',
  'tac.sfxOffBtn': 'مؤثرات: صامتة',
  'tac.detailsSummaryPrefix': 'تفاصيل ومراحل الخطة',
  'tac.stepLabel': 'المرحلة {n} / {total}',
  'tac.legendBall': 'الكرة والحركة',
  'tac.legendCover': 'تغطية',
  'tac.legendDrag': 'اسحب أو اضغط لاعباً',
  'tac.recTitle': 'سجّل خطتك التكتيكية الخاصة',
  'tac.recCountZero': '0 لقطات مسجّلة',
  'tac.recCount': '{n} لقطات مسجّلة',
  'tac.recHelp': '① اسحب اللاعبين والكرة لوضعية البداية ← ② اضغط «+ التقاط لقطة» ← ③ حرّكهم للخطوة التالية (تُرسم الأسهم تلقائياً) ← ④ عاين واحفظ خطتك.',
  'tac.recNotePh': 'شرح اللقطة (اختياري): مثلاً تمريرة للمهاجم الثابت...',
  'tac.recAddFrame': '+ التقاط لقطة',
  'tac.recPreview': 'معاينة خطتي',
  'tac.recPlanNamePh': 'اسم الخطة للحفظ...',
  'tac.recUndoFrame': 'آخر لقطة',
  'tac.recSave': 'حفظ',
  'tac.ghostLink': 'رابط الشبح',
  'tac.ghostChallenge': 'تحدّي الإيقاف',
  'tac.ghostWebm': 'حفظ فيديو',
  'tac.posterMeta': 'التشكيلة الرسمية',
  'tac.posterHint': 'اضغط أي لاعب لتبديل المركز',
  'tac.exportPosterBtn': 'حفظ بوستر التشكيلة بجودة عالية',
  'tac.kpiChem': 'التناغم الجماعي',
  'tac.kpiAvgOvr': 'متوسط التقييم',
  'tac.kpiFilled': 'المراكز المعبّأة',
  'tac.legendGoldChem': 'تناغم ذهبي متوهّج',
  'tac.legendGreenChem': 'تناغم أخضر ممتاز',
  'tac.legendDashedChem': 'متقطّع (قابل للتطوير)',
  'tac.publishedTitle': 'تشكيلة منشورة للفريق',
  'tac.voteApprove': 'موافق',
  'tac.voteSwap': 'اقترح تبديل',
  'tac.undoPublish': 'تراجع عن النشر',
  'tac.publishAltBtn': 'نشر التشكيلة للفريق',
  'tac.shareWaBtn': 'مشاركة على واتساب',
  'tac.shareLineupBtn': 'مشاركة التشكيلة',
  'tac.autoSplitBtn': 'توزيع الحاضرين لفريقين متكافئين تلقائياً',
  'tac.saveOfficialBtn': 'حفظ التشكيلة الرسمية للفريق',
  'tac.labAccordionTitle': 'مختبر الذكاء التكتيكي',
  'tac.labLocalBadge': 'محلي 100%',
  'tac.labXrayTitle': 'أشعة X للسيطرة',
  'tac.labXrayDesc': 'تغطية المساحات + ظلال التغطية + خطوط التمرير + النتيجة التكتيكية',
  'tac.labRadarTitle': 'رادار الزاوية العمياء',
  'tac.labRadarDesc': 'مسح سريع وقرار تحت الضغط + صوت مكاني',
  'tac.labDuelTitle': 'مواجهة 1 ضد 1 الذكية',
  'tac.labDuelDesc': 'مدافع متكيّف يقيس تكرارك ويطوّر تنويعك',
  'tac.labGhostTitle': 'تحدي الشبح التفاعلي',
  'tac.labGhostDesc': 'تحدّي إيقاف الخطة + رابط الشبح + حفظ فيديو',
  'tac.labPitWallTitle': 'إدارة الدكة والتبديلات',
  'tac.labPitWallDesc': 'تدوير عادل + منحنى إجهاد + مؤقّت أوفلاين',
  'tac.coachAccordionTitle': 'فلسفة المدربين والهوية التكتيكية',
  'tac.intelAccordionTitle': 'الموسوعة ومستشار التكتيك',
  'tac.intelTab.formation': 'دليل التشكيلة',
  'tac.intelTab.counter': 'رد الخصم',
  'tac.intelTab.advisor': 'مستشار المباراة',
  'tac.intelTab.academy': 'المبادئ والتعلّم',
  'tac.scenariosAccordionTitle': 'مكتبة السيناريوهات التكتيكية',
  'tac.scenariosBadge': 'خطوة بخطوة',
  'tac.compareInlinePrefix': 'مقارنة: الصحيح ⇄ الخطأ',
  'tac.compareInlineCta': 'ابدأ ←',
  'tac.captainAccordionTitle': 'أدوات الكابتن والتقسيمة العادلة',
  'tac.capTab.smart': 'مقترح التشكيلة',
  'tac.capTab.split': 'تقسيمة عادلة',
  'tac.capTab.roles': 'الأدوار الثابتة',
  'tac.capTab.gk': 'دليل الحارس',
  'tac.capTab.rotate': 'تبديلات + منبّه',

  // Tactics Studio Pro Overlay
  'tacPro.backTitle': 'العودة للاستوديو العادي',
  'tacPro.brandSub': 'معاً .. نلعب بذكاء',
  'tacPro.plaqueTitle': 'استوديو التكتيك',
  'tacPro.plaqueSub': 'خطط . درّب . حقق الفوز',
  'tacPro.savePlan': 'حفظ',
  'tacPro.playPlan': 'تشغيل الخطة',
  'tacPro.pausePlan': 'إيقاف الخطة',
  'tacPro.settingsTitle': 'إعدادات الاستوديو',
  'tacPro.mobLeftBtn': 'المكتبة والأدوات',
  'tacPro.mobRightBtn': 'أدوات الرسم',
  'tacPro.sec.formations': 'التشكيلات',
  'tacPro.sec.plans': 'خطط اللعب',
  'tacPro.sec.moves': 'الحركات التكتيكية',
  'tacPro.sec.learn': 'التعلّم والتدريب',
  'tacPro.sec.captain': 'أدوات الكابتن',
  'tacPro.sec.lab': 'المختبر التكتيكي',
  'tacPro.drawTitle': 'أدوات الرسم والتحريك',
  'tacPro.tool.pointer': 'مؤشر',
  'tacPro.tool.move': 'تحريك',
  'tacPro.tool.arrow': 'سهم',
  'tacPro.tool.path': 'مسار',
  'tacPro.tool.circle': 'دائرة',
  'tacPro.tool.rect': 'مستطيل',
  'tacPro.tool.triangle': 'مثلث',
  'tacPro.tool.erase': 'حذف',
  'tacPro.advTools': 'أدوات متقدمة',
  'tacPro.tool.zone': 'مناطق',
  'tacPro.tool.cone': 'مخروط',
  'tacPro.tool.flag': 'راية',
  'tacPro.tool.ball': 'كرة',
  'tacPro.displayOpts': 'خيارات العرض',
  'tacPro.showNames': 'إظهار الأسماء',
  'tacPro.showNumbers': 'إظهار الأرقام',
  'tacPro.showLines': 'خطوط التكتيك',
  'tacPro.dockEditing': 'التحرير',
  'tacPro.dockView': 'العرض',
  'tacPro.dockAnalysis': 'التعلّم',
  'tacPro.dockScenarios': 'السيناريوهات',
  'tacPro.dockCompare': 'المقارنة',
  'tacPro.dockVoice': 'الصوت',
  'tacPro.dockPlan': 'الخطة',
  'tacPro.dockLibrary': 'المكتبة',
  'tacPro.dockSave': 'حفظ',
  'tacPro.dockShare': 'مشاركة',
  'tacPro.moreBtn': 'المزيد',
  'tacPro.moreLibrary': 'مكتبة الخطط',
  'tacPro.moreSave': 'حفظ الخطة',
  'tacPro.moreCompare': 'المقارنة',
  'tacPro.moreXray': 'أشعة X',
  'tacPro.moreShare': 'مشاركة الخطة',
  'tacPro.moreExport': 'حفظ صورة البوستر',
  'tacPro.moreZoomIn': 'تكبير الملعب',
  'tacPro.moreZoomOut': 'تصغير الملعب',
  'tacPro.moreZoomFit': 'ملاءمة 100%',

  // Tactical Voice Settings Modal
  'voice.modalTitle': '⚙️ إعدادات الصوت التكتيكي',
  'voice.modalDesc': 'اختر الصوت المفضّل من أصوات متصفحك (بدون أي استهلاك بيانات إضافي)، وجرّبه مباشرة قبل بدء المحاكاة.',
  'voice.rateLabel': 'سرعة النطق',
  'voice.pitchLabel': 'نبرة الصوت (Pitch)',
  'voice.quickTestBtn': '🔊 اختبر الصوت الآن',
  'voice.sampleTestBtn': '▶ جرّب جملة تكتيكية',
  'voice.sfxEnabled': '🔔 المؤثرات الصوتية الخفيفة: مفعّلة',
  'voice.sfxDisabled': '🔇 المؤثرات الصوتية الخفيفة: صامتة',
  'voice.readyStatus': 'جاهز للنطق',
  'voice.qualityNote': 'ملاحظة صريحة: جودة ووضوح الصوت المبرمج تختلف حسب محرّك الصوت المثبّت في جهازك ومتصفحك. يعمل الشرح النصي المتزامن بالكامل في جميع الحالات.',

  // Tab 4: Readiness & Pre-Match
  'ready.title': '🚦 الجاهزية وإشارة مرور الإجهاد',
  'ready.privateBadge': '🔒 خاص بك وبالكابتن',
  'ready.sleep': 'النوم البارحة',
  'ready.soreness': 'الراحة العضلية',
  'ready.mood': 'المزاج والحماس',
  'ready.submitBtn': 'إرسال جاهزيتي',
  'ready.attendTitle': '✅ تأكيد الحضور للمباراة القادمة',
  'ready.waReminderTitle': '💬 تذكير واتساب الذكي (لمن لم يردّ)',
  'ready.waSendBtn': '💬 إرسال عبر واتساب',
  'ready.waCopyBtn': '📋 نسخ التذكير',
  'ready.pitchCalcTitle': '💳 حاسبة قَطّة / إيجار الملعب',
  'ready.addCalendarBtn': '📅 أضف الموعد للتقويم',
  'ready.editMatchTitle': '⚙️ تعديل موعد المباراة والملعب والقطّة',
  'ready.matchTitleLbl': 'عنوان المباراة',
  'ready.matchTitlePh': 'مباراة الخميس',
  'ready.venueLbl': 'اسم الملعب',
  'ready.venuePh': 'اسم الملعب',
  'ready.dateLbl': 'التاريخ',
  'ready.timeLbl': 'الوقت',
  'ready.costLbl': 'التكلفة الكلية (0 للمجاني)',
  'ready.currencyLbl': 'العملة',
  'ready.currencyPh': 'ريال / دينار / جنيه',
  'ready.savePitchBtn': '💾 حفظ الموعد والقَطّة',

  // Tab 5: Stats & Comparison
  'stats.winRate': 'نسبة الفوز',
  'stats.topScorer': 'الهدّاف',
  'stats.topAssister': 'صانع الألعاب',
  'stats.matches': 'المباريات',
  'stats.compareTitle': 'مقارنة لاعبين ببعض',
  'stats.vs': 'ضد',
  'stats.threeWayTitle': 'التقييم الثلاثي (ذاتي + زملاء مجهول + كابتن)',
  'stats.peerRateBtn': 'تقييم مجهول',
  'stats.capRateBadge': 'تقييم الكابتن',
  'stats.capRateBtn': 'حفظ تقييم الكابتن',
  'stats.recentMatchesTitle': 'سجل نتائج المباريات',
  'stats.loadMoreMatches': 'عرض المزيد من المباريات',
  'stats.noMatches': 'لا توجد نتائج مباريات مسجّلة بعد.',
  'stats.emptyTitle': 'لا توجد مباريات مسجّلة للفريق بعد',
  'stats.emptyDesc': 'أضف أول مباراة من تبويب «المباراة» لتظهر نسبة الفوز، الهدّافين، وتطور التقييم الثلاثي تلقائياً.',
  'stats.emptyBtn': 'سجّل أول مباراة',

  // Tab 6: Injuries
  'inj.disclaimer': '<strong>⚠️ تنبيه توعوي إلزامي (ليس تشخيصاً طبياً):</strong> هذا القسم للتوعية العامة والإسعاف الأولي الميداني فقط، ولا يغني عن الطبيب المختص، ولا يحتوي على أي أسماء أدوية أو جرعات. <strong>راجع الطبيب فوراً</strong> عند أي تورّم شديد، عدم القدرة على الدوس، طقطقة بالمفصل، ضربة على الرأس، أو تنميل.',
  'inj.libTitle': '📚 مكتبة إصابات السداسي (9 إصابات × 7 حقول)',
  'inj.offlineBadge': 'توعوي أوفلاين',
  'inj.libDesc': 'اضغط على أي إصابة لعرض الوصف، أسبابها في السداسي، الأعراض التحذيرية، الإسعاف الأولي الآمن، متى تراجع الطبيب فوراً، الوقاية، ومراحل العودة التدريجية.',
  'inj.logTitle': '🔒 سجل الإصابات الخاص',
  'inj.logBadge': 'خاص بك وبالكابتن فقط',
  'inj.locPh': 'مكان الإصابة (مثلاً: الكاحل الأيمن)',
  'inj.submitBtn': '📝 تسجيل الإصابة في سجلي الخاص',
  'inj.noLogs': 'لا توجد إصابات مسجّلة في سجلك الخاص.',

  // Tab 7: Social
  'social.challengesTitle': '🏆 التحديات والقواعد الظريفة',
  'social.funFine': '<strong>غرامة ظريفة:</strong> التأخير +10د = شراء مياه باردة للفريق 💧',
  'social.copyWaCard': '📋 نسخ بطاقة نتيجة لواتساب',
  'social.openStarsBtn': '⭐ موسوعة الـ 30 نجماً عالمياً ومقارنة المهارات',
  'social.suggTitle': '💡 صندوق الاقتراحات المجهولة',
  'social.suggPh': 'اقتراحك للفريق...',
  'social.suggBtn': 'إرسال',
  'social.noSugg': 'لا توجد اقتراحات بعد — شاركنا فكرتك بشكل مجهول!',

  // Tab 8: Admin / Captain
  'admin.platformTitle': '🛡️ تحكم مالك المنصة (الفرق المتعددة)',
  'admin.platformDesc': 'التحكم بإتاحة إنشاء الفرق الجديدة ومتابعة الترقية الآمنة للبيانات دون التأثير على بيانات الفرق الأخرى.',
  'admin.allowNewTeamsTitle': '✨ السماح للمستخدمين بإنشاء فرق جديدة (allowNewTeams)',
  'admin.allowNewTeamsDesc': 'عند الإيقاف يظهر تنبيه بأن إنشاء الفرق موقوف مؤقتاً مع استمرار الفرق القائمة والانضمام.',
  'admin.openMigrationBtn': '🚀 معالج ترقية الفريق إلى نظام الفرق المتعددة (4 خطوات آمنة)',
  'admin.founderTitle': '👑 إدارة الفريق (للمؤسس فقط)',
  'admin.founderDesc': 'تحكم سريع ومباشر بإعدادات الفريق، وضع الأصحاب، الأكواد، والنسخ الاحتياطي.',
  'admin.quickRotate': '🔄 تدوير الكود والدعوات',
  'admin.quickApproval': '🛡️ موافقة الانضمام',
  'admin.quickExport': '💾 تصدير نسخة احتياطية',
  'admin.quickIdentity': '🎨 اسم الفريق والشعار',
  'admin.identityTitle': '🎨 الهوية والشعار والألوان',
  'admin.resetRoyalBtn': 'إعادة الأسود والذهبي',
  'admin.appNameLbl': 'اسم التطبيق',
  'admin.teamNameLbl': 'اسم الفريق',
  'admin.primaryColLbl': 'اللون الأساسي',
  'admin.secondaryColLbl': 'اللون الثانوي',
  'admin.logoFileLbl': 'شعار الفريق (صورة من الموبايل تُضغط تلقائياً)',
  'admin.clearLogoBtn': 'حذف الشعار',
  'admin.lockSkillsTitle': '🔒 قفل تعديل بطاقات اللاعبين (اختياري)',
  'admin.lockSkillsDesc': 'مطفى افتراضياً لراحة اللاعبين؛ فعّله فقط قبل البطولات.',
  'admin.saveIdentityBtn': 'حفظ وتطبيق الهوية',
  'admin.inviteSysTitle': '📲 نظام دعوات اللاعبين الذكي وQR وموافقة الكابتن',
  'admin.inviteSysDesc': 'أنشئ دعوات محمية بتشفير عشوائي (للاعب واحد أو متعددة) مع تحديد الصلاحية وسجل كامل للدعوات',
  'admin.newInviteBtn': '➕ دعوة لاعب',
  'admin.quickRotateBtn': '🔄 تدوير سريع',
  'admin.builderTitle': '⚙️ إعدادات إنشاء دعوة جديدة (الافتراضي: لاعب واحد • 7 أيام)',
  'admin.invUsageLbl': 'نوع الدعوة',
  'admin.invSingleOpt': '👤 دعوة للاعب واحد فقط (استخدام 1)',
  'admin.invMultiOpt': '👥 دعوة متعددة الاستخدام (لعدة لاعبين)',
  'admin.invMaxUsesLbl': 'الحد الأقصى للاستخدام',
  'admin.invDurationLbl': 'مدة صلاحية الدعوة',
  'admin.invDur1': 'يوم واحد (24 ساعة)',
  'admin.invDur3': '3 أيام',
  'admin.invDur7': '7 أيام (افتراضي)',
  'admin.invDur14': '14 يوماً',
  'admin.invDur30': '30 يوماً',
  'admin.invSubmitBtn': '✨ إنشاء دعوة جديدة وتفعيلها',
  'admin.activeCodeLbl': 'كود الدعوة النشط:',
  'admin.copyCodeBtn': '🔑 نسخ الكود',
  'admin.copyLinkBtn': '📋 نسخ الرابط',
  'admin.waInviteBtn': '💬 دعوة واتساب',
  'admin.revokeInviteBtn': '🚫 إلغاء الدعوة',
  'admin.requireApprovalTitle': '🛡️ موافقة الكابتن قبل الانضمام',
  'admin.requireApprovalDesc': 'يمنع دخول أي شخص غريب إلا بموافقتك',
  'admin.pendingJoinTitle': 'طلبات الانضمام المعلّقة',
  'admin.testReqBtn': '🧪 تجربة طلب',
  'admin.invitesLogTitle': '📋 سجل دعوات الفريق',
  'admin.invitesLogDesc': 'جميع أكواد الدعوة وتاريخ الإنشاء والانتهاء وعدد الاستخدامات والحالة (فعالة / منتهية / ملغاة / مكتملة)',
  'admin.playersMgmtTitle': '🔐 اللاعبون وإدارة الصلاحيات',
  'admin.addPlayerPh': 'اسم اللاعب',
  'admin.addPlayerBtn': 'إضافة لاعب للقائمة',
  'admin.capRatingsTitle': '⭐ تقييم الكابتن الرسمي للاعبين (1–10)',
  'admin.capRatingsDesc': 'يظهر في التقييم الثلاثي ويدخل بوزن متوازن ضمن طبقة الأداء الميداني للبطاقة',
  'admin.capRatingsBadge': 'خاص بالكابتن',
  'admin.recordMatchTitle': '⚽ تسجيل نتيجة مباراة',
  'admin.phOppName': 'الفريق الخصم',
  'admin.phOurGoals': 'أهدافنا',
  'admin.phTheirGoals': 'أهدافهم',
  'admin.saveResultBtn': 'حفظ النتيجة',
  'admin.quotaTitle': '📊 تقدير استهلاك قراءات Firestore اليومي',
  'admin.quotaBadge': 'خطة Spark المجانية (ميزانية صفر)',
  'admin.backupTitle': '💾 النسخ الاحتياطي والحماية من الفقدان',
  'admin.exportJsonBtn': '⬇️ تصدير نسخة JSON',
  'admin.importJsonBtn': '⬆️ استعادة نسخة JSON',
  'admin.exportCsvBtn': '📊 تصدير جدول CSV',
  'admin.demoLoadBtn': '🎮 تحميل بيانات تجريبية',
  'admin.dangerTitle': '⚠️ منطقة الخطر',
  'admin.dangerBadge': 'يلزم تحميل نسخة احتياطية أولاً',
  'admin.dangerDesc': 'يمسح هذا الإجراء جميع اللاعبين والنتائج والتقارير ويعيد الفريق للإعدادات الافتراضية. لا يُسمح بالمسح إلا بعد تنزيل نسخة احتياطية JSON في هذه الجلسة وتأكيد مزدوج.',
  'admin.dangerExportBtn': '⬇️ تنزيل نسخة احتياطية أولاً',
  'admin.dangerWipeBtn': '🗑️ مسح جميع البيانات (تأكيد مزدوج)',

  // Team Settings Modal
  'settings.title': '⚙️ إعدادات الفريق',
  'settings.teamNameLbl': 'اسم الفريق',
  'settings.currencyLbl': 'العملة الافتراضية',
  'settings.currencyPh': 'ريال / دينار',
  'settings.defaultCostLbl': 'قيمة الملعب الافتراضية',
  'settings.joinModeLbl': 'سياسة انضمام اللاعبين الجدد',
  'settings.joinApprovalOpt': '🛡️ بموافقة المؤسس قبل الانضمام (افتراضي وآمن)',
  'settings.joinInstantOpt': '⚡ انضمام مباشر بالكود',
  'settings.instantWarn': '⚠️ تنبيه أمني: عند اختيار الانضمام المباشر يدخل أي لاعب يحصل على كود الدعوة فوراً دون مراجعة يدوية.',
  'settings.lineupPermLbl': 'صلاحية نشر التشكيلة الرسمية',
  'settings.lineupAllOpt': 'متاحة للجميع — جو أصدقاء',
  'settings.lineupOrgOpt': 'لمؤسس الفريق ومن يختاره فقط',
  'settings.logoLbl': 'شعار الفريق (صورة اختيارية • حد أقصى 50 KB)',
  'settings.saveBtn': '💾 حفظ إعدادات الفريق',
  'settings.langSectionTitle': '🌐 لغة التطبيق والاتجاه',
  'settings.langSectionDesc': 'اختر لغة واجهة التطبيق والاتجاه (العربية RTL افتراضياً أو الإنجليزية LTR).',
  'settings.inviteSectionTitle': '🔑 كود الدعوة ورمز QR',
  'settings.regenCodeBtn': '🔄 تجديد الكود',
  'settings.copyCodeBtn': '📋 نسخ',
  'settings.waShareBtn': '💬 واتساب',
  'settings.organizersTitle': '👑 إدارة صلاحيات منظّمي التشكيلة',
  'settings.transferTitle': '🎖️ نقل قيادة الفريق (المؤسس)',
  'settings.transferDesc': 'اختر عضواً موثوقاً لنقل صلاحية المؤسس إليه. ستتحول صلاحيتك بعدها إلى عضو عادي.',
  'settings.transferBtn': 'نقل القيادة',
  'settings.transferConfirmText': 'تأكيد نقل القيادة: سينتقل دور المؤسس لهذا العضو فوراً عند التأكيد.',
  'settings.transferConfirmBtn': 'نعم، انقل القيادة الآن',
  'settings.authPrivacyTitle': '🔐 خصوصية الجلسة على هذا الجهاز',
  'settings.authPersistBadgeOff': 'جلسة مؤقتة (آمن)',
  'settings.authPersistBadgeOn': 'تذكّر الدخول مفعّل',
  'settings.authPrivacyDesc': 'افتراضياً ينتهي تسجيل الدخول عند إغلاق المتصفح لحماية حسابك على الأجهزة المشتركة.',
  'settings.authPrivacyEnableBtn': 'تفعيل تذكّر تسجيل الدخول لهذا الجهاز الشخصي',
  'settings.authPrivacyDisableBtn': 'العودة لوضع الجلسة المؤقتة الآمن',
  'settings.cachePrivacyTitle': '💾 التخزين المحلي والخصوصية على هذا الجهاز',
  'settings.cacheBadgeOff': 'ذاكرة مؤقتة فقط',
  'settings.cacheBadgeOn': 'محفوظ على الجهاز (Local-First)',
  'settings.cachePrivacyDesc': 'يعمل ميدان بنمط الحفظ المحلي أولاً (IndexedDB وذاكرة الجهاز) لفتح فوري وعمل كامل بدون إنترنت. إذا كنت تستخدم جهازاً مشتركاً، يمكنك مسح بيانات هذا الجهاز في أي وقت.',
  'settings.cacheEnableBtn': 'تفعيل التخزين الدائم لهذا الجهاز الشخصي',
  'settings.cacheDisableBtn': 'إيقاف تخزين السحابة الدائم (وضع الذاكرة)',
  'settings.clearDeviceDataBtn': '🧹 مسح بيانات هذا الجهاز',
  'settings.clearDeviceDataConfirm': 'سيتم مسح جميع البيانات المحلية المخزنة على هذا الجهاز (البطاقة المحلية، الخطط المحلية، الكاش المؤقت) وإعادة التهيئة. بيانات فرقك المحفوظة في السحابة لن تتأثر. هل تريد المتابعة؟',
  'settings.reloadCacheBtn': '🔄 إعادة التحميل لتطبيق التغيير',
  'sync.localOnly': 'محفوظ على الجهاز',
  'sync.pending': 'بانتظار المزامنة ({n})',
  'sync.synced': 'تمت المزامنة',
  'sync.needsAttention': 'يحتاج مراجعة ({n})',
  'sync.connectAccountBtn': 'ربط حساب Google / الانضمام لفريق',
  'sync.modalTitle': 'حالة الحفظ والمزامنة',
  'sync.retryAllBtn': '🔄 إعادة المحاولة الآن',
  'sync.signOutPendingWarn': 'لديك {n} تعديل لم يُزامَن مع السحابة بعد. إذا سجّلت الخروج الآن فستُحذف التعديلات غير المزامَنة لهذا الحساب من هذا الجهاز. هل تريد المتابعة؟',
  'migration.title': 'نقل بياناتك المحلية إلى حسابك السحابي',
  'migration.desc': 'وجدنا بطاقة لاعب أو خططاً محفوظة محلياً على هذا الجهاز. كيف تفضل المتابعة؟',
  'migration.moveBtn': 'نقل بطاقتي وخططي المحلية إلى حسابي',
  'migration.keepCloudBtn': 'الاحتفاظ ببياناتي السحابية',
  'settings.openLegalBtn': '📜 عرض سياسة الخصوصية والشروط والدعم',
  'settings.deleteMyPrivateBtn': '🧹 احذف بياناتي الخاصة (الجاهزية والإصابات) من هذا الفريق',
  'settings.leaveTeamBtn': '🚪 مغادرة الفريق',
  'settings.leaveConfirmText': 'هل أنت متأكد من مغادرة الفريق؟ سيتم حذف بطاقتك من قائمة الفريق ويمكنك العودة لاحقاً بدعوة جديدة.',
  'settings.leaveConfirmBtn': 'نعم، غادر الفريق الآن',
  'settings.cancelAction': 'تراجع',
  'settings.archiveTeamBtn': '🗑️ أرشفة / حذف الفريق (لمؤسس الفريق فقط)',
  'settings.archiveConfirmText': 'سيتم تعطيل وأرشفة الفريق وإلغاء أكواد دعوته دون كسر باقي فرقك. هل تريد المتابعة؟',
  'settings.archiveConfirmBtn': 'نعم، أرشف الفريق',
  'settings.deleteAccountBtn': '⚠️ حذف حسابي وجميع بياناتي نهائياً',
  'settings.deleteAccountWarn': 'إجراء نهائي لا يمكن التراجع عنه: سيتم التحقق من حذف ملفك الشخصي وبياناتك الخاصة (الجاهزية والإصابات) وطلباتك ومغادرة فرقك قبل إزالة حساب الدخول من ميدان 6v6.',
  'settings.deleteAccountPrompt': 'اكتب كلمة <strong>حذف</strong> للتأكيد:',
  'settings.deleteAccountPh': 'حذف',
  'settings.deleteAccountConfirmBtn': 'تأكيد الحذف النهائي',

  // Modals: Invite Sheet, Join, Create Team, Onboarding, Privacy, Switcher, Migration, Welcome, QR, EditName, Tour, Wipe, Slot, Notif, Stars, Celebrate, PNG
  'inviteSheet.title': 'دعوة والانضمام للفريق',
  'inviteSheet.tabShare': 'دعوة أصدقاء',
  'inviteSheet.tabJoin': 'لدي كود انضمام',
  'inviteSheet.localTitle': 'لم تنضم إلى فريق سحابي مشترك بعد',
  'inviteSheet.localDesc': 'مساحتك الحالية هي مساحة تدريب محلية على جهازك فقط، لذلك لا يوجد كود دعوة مشترك للانضمام إليها. للانضمام إلى فريق أصدقائك السحابي، اطلب كود الدعوة من الكابتن وأدخله هنا:',
  'inviteSheet.localSwitchBtn': '🤝 لدي كود انضمام من الكابتن',
  'inviteSheet.teamCodeLbl': 'كود الفريق',
  'inviteSheet.readyHint': 'جاهز للمشاركة',
  'inviteSheet.captainBarLbl': 'إدارة كود الدعوة (للكابتن الموثّق)',
  'inviteSheet.rotateBtn': '🔄 تدوير كود جديد',
  'inviteSheet.customCodePh': 'كود مخصص (8+ أحرف)',
  'inviteSheet.shareBtn': '💬 مشاركة الدعوة',
  'inviteSheet.showQrBtn': 'عرض رمز QR للمسح في الملعب',
  'inviteSheet.qrHint': 'وجّه كاميرا الجوال لمسح الرمز والانضمام مباشرة في الملعب',
  'inviteSheet.refLbl': 'كود إحالتك:',
  'inviteSheet.joinDesc': 'أدخل كود الدعوة أو امسح رمز QR من جوال صديقك للانضمام المباشر إلى الفريق',
  'inviteSheet.scanQrBtn': '📷 مسح كود QR بالكاميرا',
  'inviteSheet.joinBtn': 'انضمام للفريق',

  'join.title': '🤝 الانضمام إلى الفريق',
  'join.desc': 'أدخل كود الدعوة أو امسح رمز QR للانضمام المباشر بحساب Google:',
  'join.note': 'ℹ️ <strong>ملاحظة هامة:</strong> التقييم الذاتي الأولي نقطة بداية فقط، وسيتطوّر تقييمك تدريجياً حسب أدائك الموثّق في المباريات وتقييم الزملاء.',
  'join.codePh': 'أدخل كود الدعوة (مثل MDN-K7P4-X9Q2)',
  'join.previewBtn': '🔍 معاينة',
  'join.fullNamePh': 'اسمك الكامل',
  'join.jerseyPh': 'رقم القميص',
  'join.budgetTitle': '⚖️ توزيع بطاقتك (360 نقطة)',
  'join.rangeHint': 'الحد 40–85 لكل إحصائية',
  'join.editLaterHint': 'يمكنك التعديل لاحقاً من «بطاقتي»',
  'join.optionalDetails': '✨ تفاصيل اختيارية للبطاقة (القدم، مركز بديل، هدف الموسم)',
  'join.switchTeamConfirm': 'أوافق على الانتقال إلى هذا الفريق عند تأكيد الانضمام',
  'join.submitBtn': 'تأكيد الانضمام إلى الفريق',

  'createTeam.title': '✨ إنشاء فريق جديد',
  'createTeam.desc': 'أنشئ فريقك السحابي الخاص بك وشارك كود الدعوة أو QR مع أصدقائك فوراً (بحد أقصى 3 فرق يملكها حسابك).',
  'createTeam.paused': '⏸️ تم إيقاف إنشاء فرق جديدة مؤقتاً من إدارة المنصة. لا يزال بإمكانك الانضمام إلى فريق قائم عبر كود الدعوة.',
  'createTeam.namePh': 'مثال: صقور الخميس 6v6',
  'createTeam.formationLbl': 'الخطة الافتراضية',
  'createTeam.fmtBalanced': '2-2-1 (متوازنة)',
  'createTeam.fmtAttacking': '1-2-2 (هجومية)',
  'createTeam.fmtDefensive': '3-1-1 (دفاعية)',
  'createTeam.fmtHighPress': '2-1-2 (ضغط عالٍ)',
  'createTeam.colorLbl': 'لون الهوية',
  'createTeam.colGold': 'ذهبي ملكي',
  'createTeam.colGreen': 'أخضر عشبي',
  'createTeam.colSky': 'أزرق سماوي',
  'createTeam.colOrange': 'برتقالي ناري',
  'createTeam.costLbl': 'تكلفة الملعب الافتراضية (اختياري)',
  'createTeam.costPh': '0 (مجاني / مرن)',
  'createTeam.logoLbl': 'شعار الفريق (اختياري • حد أقصى 50 KB)',
  'createTeam.submitBtn': 'إنشاء الفريق وتوليد كود الدعوة ✓',
  'createTeam.switchJoinBtn': '🤝 لدي كود دعوة — الانضمام لفريق قائم',

  'onboard.title': '⚽ أهلاً بك في ميدان 6v6!',
  'onboard.desc': 'ابدأ بإنشاء فريق جديد لأصدقائك أو انضم مباشرة لفريق قائم بكود أو QR:',
  'onboard.createTitle': 'إنشاء فريق جديد',
  'onboard.createDesc': 'أسّس فريقك السحابي الخاص وادعُ أصدقاءك بالواتساب أو رمز QR خلال ثوانٍ',
  'onboard.joinTitle': 'الانضمام لفريق بكود',
  'onboard.joinDesc': 'أدخل كود الدعوة من مؤسس الفريق أو أحد الأعضاء للانضمام المباشر',
  'onboard.scanQr': '📷 مسح كود QR بالكاميرا مباشرة',
  'onboard.exploreFirst': 'استكشاف التطبيق أولاً',

  'privacy.title': '🔒 الخصوصية وشروط الاستخدام — ميدان 6v6',
  'privacy.intro': 'نلتزم بالشفافية الكاملة حول بياناتك وصلاحيات فريقك قبل الاستخدام وفي أي وقت:',
  'privacy.item1': '✅ <strong>بيانات الحساب والهوية:</strong> يُستخدم تسجيل الدخول بحساب Google فقط لتوثيق هويتك وربطك بفرقك. بيانات حسابك في <code dir="ltr">users/{uid}</code> تبقى خاصة بك وحدك ولا تظهر لبقية الأعضاء.',
  'privacy.item2': '✅ <strong>بيانات الجاهزية والإصابات (إفصاح مهم):</strong> سجلات النوم والتعب والإصابات تحفظ في مسار معزول <code dir="ltr">/private/*</code> خارج بطاقة اللاعب العامة، ولا يستطيع الاطلاع عليها سوى <strong>أنت ومؤسس/كابتن الفريق فقط</strong> لتنظيم التشكيلة وسلامة اللعب.',
  'privacy.item3': '✅ <strong>التخزين المؤقت والأجهزة المشتركة:</strong> يعمل التطبيق افتراضياً في وضع الذاكرة المؤقتة دون حفظ بيانات الفرق على قرص المتصفح، ويُمسح كل أثر محلي فور تسجيل الخروج. يمكنك تفعيل التخزين الدائم اختيارياً من الإعدادات لأجهزتك الشخصية فقط.',
  'privacy.item4': '✅ <strong>شروط الاستخدام:</strong> التطبيق مخصّص لتنظيم مباريات الهواة بين الأصدقاء؛ يُمنع إساءة الاستخدام أو مشاركة محتوى غير لائق أو انتحال الهوية، ويحتفظ مؤسس الفريق بصلاحية إدارة عضوية فريقه.',
  'privacy.item5': '✅ <strong>حذف البيانات والحساب:</strong> يمكنك حذف سجلاتك الخاصة أو مغادرة أي فريق أو <strong>حذف حسابك وجميع بياناتك نهائياً</strong> في أي وقت من «إعدادات الفريق».',
  'privacy.support': '📮 <strong>الدعم الفني والإبلاغ عن المشكلات:</strong> للتواصل أو طلب مساعدة: <a href="mailto:ammarfara210@gmail.com" dir="ltr" style="color:#FEF08A;text-decoration:underline;">ammarfara210@gmail.com</a>',
  'privacy.acceptBtn': 'فهمت وأوافق على المتابعة ✓',

  'switcher.title': '🏟️ فرقي ومجموعاتي',
  'switcher.desc': 'بدّل بين الفرق التي أنشأتها أو انضممت إليها (الحد الأقصى 5 فرق لكل حساب، حتى 3 فرق تملكها).',
  'switcher.joinBtn': '🤝 الانضمام بكود / QR',

  'mig.title': '🚀 معالج الترقية للفرق المتعددة (4 خطوات آمنة)',
  'mig.desc': 'تُنسخ بيانات فريقك الحالي إلى بنية <code dir="ltr">teams/{teamId}</code> الجديدة على دفعات مع التحقق الكامل من الأعداد، وتبقى البيانات القديمة سليمة تماماً للتراجع الفوري في أي وقت.',
  'mig.s1Title': '1️⃣ الخطوة 1: تصدير نسخة احتياطية JSON وتأكيدها',
  'mig.s1Badge': 'مطلوب أولاً',
  'mig.s1Btn': '⬇️ تنزيل نسخة JSON الاحتياطية الآن',
  'mig.s2Title': '2️⃣ الخطوة 2: نسخ البيانات إلى الفريق الجديد',
  'mig.s2Badge': 'بانتظار الخطوة 1',
  'mig.s2Ph': 'اسم الفريق الجديد (مثال: فريقنا السداسي)',
  'mig.s2Btn': '⚡ بدء النسخ',
  'mig.s2Note': 'جاهز لبدء النسخ الآمن (400 عملية/دفعة).',
  'mig.s3Title': '3️⃣ الخطوة 3: فحص ومقارنة الأعداد (التحقق)',
  'mig.s3Badge': 'بانتظار الخطوة 2',
  'mig.s3Btn': '🔍 فحص تطابق الأعداد',
  'mig.s4Title': '4️⃣ الخطوة 4: التفعيل والانتقال للفريق الجديد',
  'mig.s4Badge': 'اختياري بعد التطابق',
  'mig.s4Check': 'تحققت من تطابق الأعداد وأؤكد تفعيل التحويل (مع بقاء البيانات القديمة للتراجع الآمن).',
  'mig.s4Btn': '✅ تفعيل والانتقال للفريق الجديد',

  'welcome.title': '🎉 مبروك! فريقك جاهز للانطلاق',
  'welcome.desc': '3 خطوات سريعة لتبدأ أول مباراة مع أصدقائك:',
  'welcome.s1Title': 'ادعُ أصدقاءك بالواتساب أو QR',
  'welcome.s1Desc': 'شارك كود الفريق أو افتح رمز QR ليصوّروه بكاميرا الجوال وينضموا فوراً.',
  'welcome.s2Title': 'حدّد المباراة والقطّة المرنة',
  'welcome.s2Desc': 'اختر الملعب والوقت والتكلفة (أو 0 للمجاني) وسيحسب التطبيق حصة كل حاضر تلقائياً.',
  'welcome.s3Title': 'انشر التشكيلة وتابع التصويت',
  'welcome.s3Desc': 'وزّع الحاضرين لفريقين متكافئين وانشر التشكيلة ليراها ويصوّت عليها الجميع مباشرة.',
  'welcome.shareNow': '💬 ادعُ أصدقاءك الآن',
  'welcome.done': 'فهمت، لنبدأ ✓',

  'qr.title': '📷 مسح كود QR للانضمام',
  'qr.status': 'وجّه الكاميرا الخلفية نحو رمز QR الخاص بفريق صديقك...',
  'qr.manualBtn': 'إدخال الكود يدوياً بدلاً من ذلك',

  'editName.title': '✏️ تعديل الاسم الظاهر في الملعب',
  'editName.desc': 'اختر لقبك أو اسمك الذي سيظهر في البطاقة، قائمة الفريق، سبورة التكتيك، الحضور، والتصويت.',
  'editName.ph': 'مثلاً: أبو فهد، الصقر، المايسترو...',
  'editName.saveBtn': 'حفظ الاسم الجديد ✓',

  'tour.stepBadge': 'خطوة {n} من 3',
  'tour.skipBtn': 'تخطي ✕',
  'tour.shieldMeta': 'درع ميدان الملكي •',
  'tour.s1Title': 'هويتك ومركزك في الميدان',
  'tour.s1Desc': 'خصّص اسمك ورقم قميصك ومركزك الأساسي وشاهد بطاقتك الملكية تتحدث فوراً.',
  'tour.s2Title': 'قالب المهارات الأولي (360 نقطة)',
  'tour.s2Desc': 'اختر الأسلوب الأقرب لطريقة لعبك في السداسي، مع حفظ حقك بالتعديل لاحقاً.',
  'tour.s3Title': 'جاهز للنزول إلى الملعب!',
  'tour.s3Desc': 'خطوة أخيرة وتبدأ بتجربة ميدان 6v6 الكاملة مع فريقك.',
  'tour.inpNameLbl': 'الاسم على البطاقة',
  'tour.inpNamePh': 'اسمك في الملعب',
  'tour.presetDesc': 'اختر القالب الأقرب لأسلوب لعبك (يوزّع 360 نقطة عادلة تلقائياً):',
  'tour.presetBalanced': '⚖️ متوازن وشامل',
  'tour.presetPlaymaker': '🎯 صانع ألعاب ومراوغ',
  'tour.presetFinisher': '⚡ سرعة وحسم هجومي',
  'tour.presetDefender': '🛡️ صخرة دفاع وافتكاك',
  'tour.presetHint': 'يمكنك تعديل كل نقطة بالتفصيل لاحقاً من تبويب «بطاقتي».',
  'tour.s3Summary': '✅ <strong>بطاقتك جاهزة!</strong> كل أسبوع: أكّد حضورك بلمسة واحدة، سجّل أداءك بعد الصافرة، وارتقِ بتقييمك الحقيقي مع فريقك.',
  'tour.nextArrow': 'التالي ←',
  'tour.finishBtn': 'ابدأ اللعب ✓',

  'wipe.title': '⚠️ منطقة الخطر — تأكيد مسح جميع البيانات',
  'wipe.desc': 'سيتم مسح جميع اللاعبين والنتائج والتقارير والعودة للإعدادات الافتراضية بشكل نهائي.',
  'wipe.s1Text': '1️⃣ الخطوة الأولى: يجب تنزيل نسخة احتياطية JSON في هذه الجلسة قبل المسح.',
  'wipe.s1Btn': '⬇️ تنزيل النسخة الآن',
  'wipe.s2Check': '2️⃣ تأكيد مزدوج: أقرّ بأنني حفظت نسخة احتياطية وأفهم أن الحذف نهائي.',
  'wipe.s3Label': '3️⃣ اكتب كلمة <strong style="color:#fff;">حذف</strong> بالأسفل للتأكيد النهائي:',
  'wipe.s3Ph': 'اكتب: حذف',
  'wipe.confirmBtn': 'مسح نهائي',

  'slot.title': 'اختر لاعباً للمركز',
  'notif.title': '🔔 مركز التنبيهات',
  'notif.markAll': '✓ الكل مقروء',
  'notif.empty': 'لا توجد تنبيهات جديدة.',
  'stars.title': '⭐ موسوعة الـ 30 نجماً عالمياً (أوفلاين)',
  'stars.closeBtn': '✕ إغلاق',
  'cel.badge': 'احتفالية البطاقة الملكية',
  'cel.exportPng': '📸 تصدير بطاقتي PNG',
  'cel.copyWa': '📋 نسخ لواتساب',
  'png.title': '📸 بطاقتك الملكية بدقة فائقة (2x PNG)',
  'png.desc': 'جاهزة للحفظ في الاستوديو أو المشاركة مباشرة في مجموعة الفريق على واتساب',
  'png.downloadBtn': '⬇️ حفظ الصورة PNG',
  'png.shareBtn': '📤 مشاركة (واتساب)',
  'png.lineupTitle': '🖼️ التشكيلة الرسمية للمباراة (PNG)',
  'png.lineupDesc': 'صورة التشكيلة الرسمية جاهزة للمشاركة مباشرة أو الحفظ بدقة عالية',
  'png.shareNativeBtn': '📤 مشاركة الصورة',
  'png.shareWaBtn': '💬 واتساب',

  // Domain Toasts & Common Feedback
  'toast.saved': 'تم الحفظ بنجاح ✓',
  'toast.langSwitched': 'تم تغيير اللغة إلى العربية',
  'toast.demoOnlyFeature': 'هذه الميزة السحابية تتطلب تسجيل الدخول بحساب Google',
  'toast.errorPrefix': 'حدث خطأ:',
  'toast.noPermission': 'ليست لديك صلاحية لتنفيذ هذا الإجراء',
  'toast.offlineSaved': 'تم الحفظ محلياً (سيُزامن عند عودة الاتصال)',

  // Login Static Copy & Logout Confirm
  'login.meta1': 'تشكيلة 6 ضد 6',
  'login.meta2': 'مختبر التكتيك',
  'login.meta3': 'مزامنة مباشرة',
  'login.demoNote': 'الدعوات والفرق الجماعية المباشرة تتطلب تسجيل الدخول (بالبريد أو Google)',
  'login.legalBtn': 'سياسة الخصوصية والشروط والدعم',
  'login.rememberTitle': 'تذكر تسجيلي على هذا الجهاز الشخصي الموثوق',
  'login.rememberDesc': 'الوضع الافتراضي ينهي الجلسة عند إغلاق المتصفح لحماية خصوصيتك على الأجهزة المشتركة.',
  'login.authModeAria': 'طريقة الدخول',
  'logout.title': 'تسجيل الخروج',
  'logout.message': 'هل أنت متأكد أنك تريد تسجيل الخروج من حسابك؟',
  'logout.confirmBtn': 'نعم، تسجيل الخروج',
  'logout.cancelBtn': 'إلغاء',

  // Canonical Select Option Labels (values remain canonical Arabic in DB)
  'opt.pos.gk': 'حارس مرمى',
  'opt.pos.def': 'مدافع',
  'opt.pos.mid': 'لاعب وسط',
  'opt.pos.wing': 'جناح',
  'opt.pos.fwd': 'مهاجم',
  'opt.pos.none': 'لا يوجد',
  'opt.foot.right': 'يمين',
  'opt.foot.left': 'يسار',
  'opt.foot.both': 'كلتاهما',
  'opt.res.win': 'فوز',
  'opt.res.draw': 'تعادل',
  'opt.res.loss': 'خسارة',
  'opt.sev.mild': 'خفيفة',
  'opt.sev.moderate': 'متوسطة',
  'opt.sev.severe': 'شديدة',

  // Extra Static Labels & Aria
  'hdr.teamSwitcherBarAria': 'شريط تبديل الفرق',
  'hdr.googleTeamBarAria': 'خيارات الانضمام للفريق',
  'sheet.arrow': '←',
  'team.statusNeeded': 'مطلوب منك',
  'team.whatsappBtn': 'واتساب',
  'team.nextTasksAria': 'المهام التالية',
  'team.careerLeaderboardAria': 'صدارة مسيرة الفريق',
  'tac.fmt.221': '2-2-1 المتوازنة',
  'tac.fmt.122': '1-2-2 الهجومية',
  'tac.fmt.212': '2-1-2 صانع الألعاب #10',
  'tac.fmt.311': '3-1-1 الدفاعية المرتدة',
  'tac.fmt.131': '1-3-1 الاستحواذ',
  'tac.sizeDefaultBadge': 'الوضع الافتراضي • بدون تسلل',
  'tac.coachBadge': '10 مدربين • 6v6 • 7v7 • 11v11',
  'tac.intelTabsAria': 'أقسام الذكاء التكتيكي',
  'tac.publishAltTitle': 'بديل سريع للوحة المفاتيح وقارئات الشاشة لنشر التشكيلة',
  'tacPro.brandTitle': 'ميدان',
  'tacPro.moreMenuAria': 'أدوات إضافية للاستوديو',
  'tacPro.undoTitle': 'تراجع (Undo)',
  'tacPro.redoTitle': 'إعادة (Redo)',
  'tacPro.zoomOutTitle': 'تصغير الملعب',
  'tacPro.zoomInTitle': 'تكبير الملعب',
  'tacPro.zoomFitTitle': 'ملاءمة الملعب 100%',
  'admin.singleTeamBadge': 'نظام الفريق الواحد',
  'admin.friendsModeBadge': '🤝 وضع الأصحاب: مفعّل افتراضياً',
  'admin.approvalEnabledBadge': '🛡️ موافقة الانضمام: مفعّلة',
  'admin.approvalDisabledBadge': '⚡ الانضمام المباشر: مفعّل',
  'settings.quotaDevTitle': '📊 عداد القراءات اليومي (Spark مجاني)',
  'inviteSheet.joinCodeLbl': 'كود الانضمام',
  'inviteSheet.editCodeTitle': 'تخصيص أو تدوير الكود',
  'join.refCodePh': 'كود إحالة صديق اختياري (مثل REF-A1B2C3)',
  'join.goalOptionalPh': 'هدفك الشخصي بالموسم (اختياري)',
  'join.midRoleLbl': 'دور الوسط (وزن OVR الأولي)',
  'join.prefFootLbl': 'القدم المفضّلة',
  'createTeam.instantWarn': '⚠️ تحذير: في وضع الانضمام المباشر سيتمكن أي شخص يملك كود الدعوة من دخول الفريق فوراً دون موافقة يدوية.',
  'createTeam.joinApprovalOpt': '🛡️ بموافقة المؤسس (موصى به)',
  'createTeam.lineupAllOpt': 'متاحة للجميع — جو أصدقاء (الافتراضي)',
  'createTeam.lineupOrgOpt': 'للمؤسس ومنظّمي التشكيلة فقط',
} as const;

export type I18nKey = keyof typeof AR;

export const EN: Record<I18nKey, string> = {
  // Meta & Common
  'meta.title': 'MAYDAN 6v6 — Royal Edition',
  'meta.appTitle': 'MAYDAN 6v6',
  'meta.description': '6-a-side football squad manager with Royal Crystal Player Shield, Live Match HUD, Tactical Studio, Readiness & Attendance, Injury Library, and Captain Panel.',
  'common.appName': 'MAYDAN 6v6',
  'common.defaultTeamName': 'Six-Aside FC',
  'common.close': 'Close',
  'common.closeX': 'Close ✕',
  'common.cancel': 'Cancel',
  'common.back': 'Back',
  'common.save': 'Save',
  'common.copy': 'Copy',
  'common.copied': 'Copied',
  'common.share': 'Share',
  'common.undo': 'Undo',
  'common.retry': '🔄 Retry',
  'common.hide': 'Hide',
  'common.skip': 'Skip',
  'common.next': 'Next',
  'common.prev': 'Prev',
  'common.delete': 'Delete',
  'common.edit': 'Edit',
  'common.confirm': 'Confirm',
  'common.loading': 'Loading...',
  'common.free': 'Free',
  'common.notSet': 'TBD',
  'common.local': 'Local',
  'common.none': 'None',
  'common.player': 'Player',
  'common.playersCount': '{n} Players',
  'common.matchesCount': '{n} Matches',
  'common.invitesCount': '{n} Invites',
  'common.points': '{n} pts',
  'common.pts': 'pts',
  'common.minutesShort': 'm',
  'common.optional': 'Optional',
  'common.langLabel': 'Language',
  'common.langAr': 'العربية',
  'common.langEn': 'English',
  'common.switchToEn': 'EN',
  'common.switchToAr': 'AR',

  // Boot & Banners
  'boot.restoring': 'Restoring your session & squad...',
  'boot.cloudSync': 'MAYDAN 6v6 • Secure Cloud Sync',
  'boot.slowTitle': '⏳ Restoring your session took longer than expected',
  'boot.slowDesc': 'Check your internet connection and retry or continue to the sign-in screen.',
  'boot.proceedLogin': 'Sign-In Screen',
  'banner.offline': '📡 Offline — Working locally without cloud connection',
  'banner.quota': '⚠️ Daily free database read quota reached.',
  'banner.demoNotice': '<strong>Local Demo Mode</strong> — Connect Google for live squads & invites.',
  'banner.demoSwitchGoogle': 'Connect Google',
  'banner.googleTeamText': '✨ Using a local training workspace — create your cloud squad or join friends via Invite Code or QR.',
  'banner.googlePendingWait': '⏳ Your join request is awaiting founder approval ({team}) — nudge on WhatsApp or refresh status.',
  'banner.nudgeWhatsapp': 'Nudge Founder on WhatsApp',
  'banner.refreshStatus': 'Refresh Status',

  // Header & Top Bars
  'hdr.switchTeamTitle': 'Switch team or create a new squad',
  'hdr.switchTeamAria': 'Switch team',
  'hdr.myTeamsBtn': '▾ Teams',
  'hdr.inviteBtn': 'Invite',
  'hdr.inviteTitle': 'Invite friends & join squad',
  'hdr.notifBtn': 'Alerts',
  'hdr.notifTitle': 'Notification Center',
  'hdr.moreBtn': 'More',
  'hdr.moreTitle': 'More sections & settings',
  'hdr.logoutBtn': 'Log out',
  'hdr.logoutTitle': 'Sign out',
  'hdr.newTeamBtn': '+ New Squad',
  'hdr.joinCodeBtn': '🤝 Join Code',
  'hdr.joinWithCode': '🤝 Join with Code',
  'hdr.createNewTeam': '✨ Create New Squad',

  // Bottom Navigation
  'nav.ariaLabel': 'Primary Navigation',
  'nav.team': 'Team',
  'nav.lineup': 'Lineup',
  'nav.match': 'Match',
  'nav.stats': 'Stats',
  'nav.card': 'My Card',

  // More Sheet
  'sheet.title': 'More & Tools',
  'sheet.groupMatch': 'Match & Readiness',
  'sheet.readyItem': 'Readiness, Attendance & Pitch Split',
  'sheet.injuriesItem': 'Injuries, First Aid & Recovery',
  'sheet.groupDev': 'Growth & Social',
  'sheet.libraryItem': 'Global Football Library',
  'sheet.socialItem': 'Challenges, Stars & Suggestions',
  'sheet.groupTeam': 'Squad & Privacy',
  'sheet.teamSettingsItem': 'Team Settings & Members',
  'sheet.adminItem': 'Advanced Captain Panel',
  'sheet.legalItem': 'Privacy, Terms & Support',
  'sheet.fontToggle': 'A+ Text Size',
  'sheet.fontToggleTitle': 'Toggle larger font size',
  'sheet.dataSaver': 'Data Saver',
  'sheet.dataSaverTitle': 'Reduce visual effects',
  'sheet.tour': 'Quick Tour',
  'sheet.tourTitle': 'Quick app walkthrough',

  // Tab 0: Team Command Center
  'team.modeFriends': 'Friends Mode',
  'team.modeOrganizers': 'Organizers',
  'team.subtitle': 'Live Squad Roster • Instant Team Sync',
  'team.inviteCta': 'Invite Friends + QR',
  'team.settingsBtn': 'Team Settings',
  'team.nextMatchTitle': 'Next Match',
  'team.nextMatchLoading': 'Loading upcoming match schedule...',
  'team.manageScheduleBtn': 'Schedule & Pitch Split',
  'team.hexKicker': 'HEX-6 Match Attendance Gauge',
  'team.hexWaiting': 'Waiting for player confirmations',
  'team.hexConfirmedPrefix': 'Confirmed:',
  'team.hexSegmentsHint': '{lit}/6 sides lit',
  'team.kpiShare': 'Per Player',
  'team.kpiMatchTime': 'Kickoff',
  'team.quickAttendLabel': 'Your attendance for next match:',
  'team.attendGoing': 'Going',
  'team.attendMaybe': 'Maybe',
  'team.attendOut': 'Out',
  'team.pitchDetailsBtn': 'Split Details',
  'team.actionKicker': 'What needs your attention?',
  'team.actionTagDefault': '1 Quick Tap',
  'team.actionTitleDefault': 'Confirm attendance for next match',
  'team.actionDescDefault': 'Pick your status in one tap so the 6v6 squad is ready.',
  'team.actionCtaDefault': 'Confirm Now',
  'team.quickAria': 'Command Center Shortcuts',
  'team.quickTactics': 'Lineup & Tactics',
  'team.quickReady': 'Readiness & Split',
  'team.quickMatch': 'Log Match',
  'team.quickStats': 'Statistics',
  'team.pendingCardTitle': 'Request Sent to Founder',
  'team.pendingCardDesc': 'Your join request is under review — once approved you will automatically appear in the cloud roster.',
  'team.pendingReqTitle': 'Pending Join Requests',
  'team.pendingReqNote': 'Instant founder approval',
  'team.membersTitle': 'Live Squad Members',
  'team.membersHint': 'Avatar • Position • Next Match Status',
  'team.noMembers': 'No squad members yet.',
  'team.approveBtn': 'Approve',
  'team.rejectBtn': 'Decline',
  'team.youBadge': 'You',
  'team.roleFounder': 'Founder',
  'team.roleOrganizer': 'Organizer',
  'team.roleCaptain': 'Captain',
  'team.roleMember': 'Member',
  'team.matchScheduleMeta': '{date} • {time} • {venue}',

  // Tab 1: FIFA Card & Profile
  'fifa.onbReminderKicker': 'WELCOME TO MAYDAN • CREATE YOUR PLAYER CARD',
  'fifa.onbReminderTitle': 'Complete your Royal Crystal Card & Player DNA setup',
  'fifa.onbReminderDesc': 'Pick your 6v6 position & tactical role, then answer 9 quick scenarios to build your 360-pt identity.',
  'fifa.onbReminderBtn': 'Finish Creating Card',
  'fifa.demoSwitcherTitle': 'Preview MAYDAN Legends Cards (Demo Mode)',
  'fifa.demoSwitcherDesc': 'Tap any legend to inspect their Royal Crystal Shield, OVR, and 6 core attributes',
  'fifa.demoSquadBadge': '6 Starters + 2 Bench',
  'fifa.formTooltip': 'Recent 2-match form indicator (separate from base OVR)',
  'fifa.editDisplayNameAria': 'Edit pitch display name',
  'fifa.footerGoals': 'GOALS',
  'fifa.footerAssists': 'ASSISTS',
  'fifa.footerCommitment': 'COMMIT',
  'fifa.uploadPhotoBtn': 'Upload Photo (Shield Blend)',
  'fifa.removePhotoBtn': 'Remove',
  'fifa.photoZoom': 'Photo Zoom',
  'fifa.photoHeight': 'Face Height',
  'fifa.photoHint': 'Your photo blends smoothly inside the Royal Crystal Shield with auto-compression.',
  'fifa.exportPngBtn': 'Export Card PNG',
  'fifa.celebrateBtn': 'Card Celebration',
  'fifa.dnaKicker': 'MAYDAN PLAYER DNA • SCOUTING DRAFT',
  'fifa.dnaCtaTitle': 'Discover or Update Your Player DNA & Tactical Role',
  'fifa.dnaCtaDesc': 'Select your 6v6 position and tactical archetype, then answer 9 match scenarios to preview your 360-pt DNA.',
  'fifa.dnaCtaBtn': 'DISCOVER MY PLAYER DNA',
  'fifa.createCardCta': 'Create Your Card Now',
  'fifa.subtab.overview': 'Overview',
  'fifa.subtab.analysis': 'Analysis & DNA',
  'fifa.subtab.challenges': 'Challenges & Chem',
  'fifa.dnaHeading': 'Football Identity & Tactical Role',
  'fifa.dnaBadge': 'Your Tactical Card',
  'fifa.layersTitle': 'Evidence, Confidence & 3-Pillar Rating Transparency',
  'fifa.layersDesc': 'Clear separation between Base Ability, Verified Field Performance, and Official Card OVR',
  'fifa.layer1Title': '1. Base Ability',
  'fifa.layer1Sub': 'Starting Budget (360)',
  'fifa.layer2Title': '2. Field Performance',
  'fifa.layer2Sub': 'Verified Matches + Peers + Captain',
  'fifa.layer3Title': '3. Official Card OVR',
  'fifa.layer3Sub': 'Protected against inflation & spikes',
  'fifa.historySummary': 'Card Evolution & Rating History',
  'fifa.radarTitle': '10-Skill Radar Chart',
  'fifa.twinTitle': 'Your Global Twin (30 Stars)',
  'fifa.allStarsBtn': 'All 30 Stars',
  'fifa.roleModelTitle': 'Global Role Model & Gap Map',
  'fifa.roleModelDesc': 'Pick a star from the 30-player database to see the top 3 skills to bridge into your 6v6 game',
  'fifa.socialDnaTitle': 'Social Challenges & Squad Duo Chemistry',
  'fifa.socialDnaDesc': 'Guess My DNA • Self vs Team • 6v6 Duo Chemistry',
  'fifa.socialDnaBadge': 'Optional • Fair Play & Respect',
  'fifa.advEditorTitle': 'Advanced Card Editor (360-Point Manual Allocation)',
  'fifa.advEditorDesc': 'Manually tune the 6 core stats (360 pts), position presets, auto-balance, and 10-skill sliders',
  'fifa.advEditorOpenBadge': 'Tap to Expand ▾',
  'fifa.advEditorHeading': 'Update Player Card (Advanced Manual Editor)',
  'fifa.skillsLockedTag': 'Skills locked by Captain — you can still update and save basic profile info',
  'fifa.budgetTitle': 'Card Creation Budget (360 Points)',
  'fifa.budgetComplete': '✓ Budget Complete',
  'fifa.budgetPresetBtn': 'Position Preset',
  'fifa.budgetAutoFixBtn': 'Balance to 360',
  'fifa.budgetHint': 'Allocate exactly 360 points across 6 core stats (40–85 per stat). <strong>Self-rating is only a starting point</strong>; your official OVR evolves through verified match reports, peer votes, and captain ratings.',
  'fifa.lblName': 'Pitch Display Name',
  'fifa.phName': 'Your pitch nickname',
  'fifa.lblJersey': 'Kit #',
  'fifa.lblAge': 'Age',
  'fifa.lblHeight': 'Height (cm)',
  'fifa.lblWeight': 'Weight (kg)',
  'fifa.lblFoot': 'Preferred Foot',
  'fifa.lblPos1': 'Primary Position',
  'fifa.lblPos2': 'Secondary Position',
  'fifa.lblMidRole': 'Midfield Role (OVR Weight)',
  'fifa.midRoleCM': 'Box-to-Box Midfielder (CM)',
  'fifa.midRoleCAM': 'Playmaker (CAM)',
  'fifa.stats6Title': 'Six Core Stats (40–85)',
  'fifa.skills10Summary': '▾ 10-Skill Breakdown (Synced with Radar & Global Twin)',
  'fifa.phStrengths': 'Top 3 strengths',
  'fifa.phWeaknesses': 'Top 3 weaknesses',
  'fifa.phSeasonGoal': 'Season goal',
  'fifa.phAvailability': 'Availability',
  'fifa.saveProfileBtn': 'Save & Update Card',
  'fifa.levelLine': '{pos} • Level {lvl} • {xp} XP',
  'fifa.remainingStats': '{n} left',
  'fifa.overBudget': '{n} over',
  'fifa.budgetLabel': '{sum} / 360 ({state})',

  // Tab 2: Live Match & Report
  'live.title': 'Live Match Mode',
  'live.subtitle': 'Timer + Scoreboard + Event Feed with anti-double-tap protection',
  'live.resetBtn': 'Reset',
  'live.half1': '1st Half',
  'live.half2': '2nd Half',
  'live.halfLabel': 'Half {n}',
  'live.startBtn': 'Start',
  'live.pauseBtn': 'Pause',
  'live.ourTeam': 'Our Squad',
  'live.opponentTeam': 'Opponent',
  'live.goalBtn': 'Goal',
  'live.assistBtn': 'Assist',
  'live.shotBtn': 'Shot',
  'live.saveBtn': 'Save',
  'live.turnoverBtn': 'Turnover',
  'live.transferBtn': 'Send Live Stats, Minutes & Score to Match Report',
  'live.reportTitle': 'Post-Match Report (2 Minutes)',
  'live.sessionLabel': 'Link to Verified Match Session (Required for Evolution XP)',
  'live.sessionFriendly': 'Friendly Report (Not linked to an official match session)',
  'live.phOpponent': 'Opponent team name',
  'live.pitchModeLabel': 'Pitch Format',
  'live.matchResultLabel': 'Match Result',
  'live.concededLabel': 'Goals Conceded',
  'live.myGoalsLabel': 'My Goals (Max 12)',
  'live.myAssistsLabel': 'Assists (Max 12)',
  'live.minutesLabel': 'Minutes Played',
  'live.interceptionsLabel': 'Interceptions / Saves',
  'live.turnoversLabel': 'Turnovers',
  'live.motmLabel': 'Man of the Match',
  'live.myRatingLabel': 'Self Performance Rating',
  'live.rpeLabel': 'Match Fatigue (RPE)',
  'live.phBestMoment': 'Best moment of the match',
  'live.phWorstMoment': 'Moment to improve on',
  'live.integrityNote': 'Integrity Guard: Unverified reports do not affect OVR or Evolution. Link your report to an official session; once a teammate verifies it, claim 40–100 XP in My Card.',
  'live.submitReportBtn': 'Submit Report (Awaiting Team Verification)',
  'live.feedTitle': 'Recent Squad Reports (Peer Verification)',
  'live.feedBadge': 'Live Feed',
  'live.loadMoreReports': 'Load More Reports',
  'live.noEvents': 'No events logged yet — start the timer and tap match actions.',
  'live.noReports': 'No match reports submitted yet.',
  'live.verifiedBadge': '✓ Verified ({n})',
  'live.pendingVerifyBadge': 'Pending Verification',
  'live.confirmReportBtn': 'Verify Report',
  'live.confirmedByYou': '✓ Verified by you',
  'live.evGoal': 'Goal',
  'live.evAssist': 'Assist',
  'live.evShot': 'Shot',
  'live.evSave': 'Save',
  'live.evTurnover': 'Turnover',
  'live.evOurGoal': 'Goal for Us',
  'live.evOppGoal': 'Opponent Goal',

  // Tab 3: Tactics Studio
  'tac.phasesAria': 'Tactical Phases',
  'tac.phase.attack': 'Attack',
  'tac.phase.defend': 'Defend',
  'tac.phase.gegenpress': 'Counter-Press',
  'tac.phase.counter': 'Fast Break',
  'tac.phase.highpress': 'High Press',
  'tac.phase.possession': 'Possession',
  'tac.phase.setpieces': 'Set Pieces',
  'tac.optionsBtn': 'Plan Options',
  'tac.fullscreenBtn': 'Expand Studio',
  'tac.fullscreenTitle': 'Open Fullscreen Tactics Studio',
  'tac.mobilePitchFs': 'Fullscreen',
  'tac.mobilePitchFsTitle': 'Expand pitch to mobile fullscreen',
  'tac.mobilePitchFsExit': 'Exit',
  'tac.mobilePitchFsPlay': 'Play',
  'tac.mobilePitchFsPause': 'Pause',
  'tac.xrayBtn': 'X-Ray',
  'tac.xrayTitle': 'Control zones, cover shadows & passing lanes',
  'tac.formationAria': 'Select Formation',
  'tac.viewModeLabel': 'View',
  'tac.view.cinematic': 'Cinematic',
  'tac.view.studio': 'Clean 2D',
  'tac.view.fifa': 'Maydan Cards',
  'tac.view.poster': 'Poster',
  'tac.labDockTitle': 'Tactical Intelligence Lab',
  'tac.labDockPill': '5 Offline Engines • 100% Local',
  'tac.labXrayShort': 'X-Ray',
  'tac.labXraySub': 'Zones & Lanes',
  'tac.labRadarShort': 'Blind-Side',
  'tac.labRadarSub': 'Scan & Decide',
  'tac.labGhostShort': 'Ghost Play',
  'tac.labGhostSub': 'Theater & Link',
  'tac.labDuelShort': '1v1 Duel',
  'tac.labDuelSub': 'Adaptive Defender',
  'tac.labPitWallShort': 'Pit-Wall',
  'tac.labPitWallSub': 'Fair Rotation',
  'tac.toggle25D': '2.5D Tilt',
  'tac.toggleTriangles': 'Pass Triangles',
  'tac.toggleOpponents': 'Opponents',
  'tac.toggleRecord': 'Record Plan',
  'tac.compareBtn': 'Compare: Correct ⇄ Common Mistake',
  'tac.cameraLabel': 'Camera:',
  'tac.cam.cinematic': '2.5D Angle',
  'tac.cam.top': 'Top-Down',
  'tac.cam.wide': 'Wide Pitch',
  'tac.replay': 'Replay',
  'tac.prevStep': 'Prev',
  'tac.play': 'Play',
  'tac.pause': 'Pause',
  'tac.nextStep': 'Next',
  'tac.speed': 'Speed',
  'tac.speedMoveLabel': 'Playback Speed:',
  'tac.voiceTitle': 'Voice Commentary',
  'tac.voiceSettingsBtn': 'Voice Settings',
  'tac.sfxOnBtn': 'SFX: On',
  'tac.sfxOffBtn': 'SFX: Muted',
  'tac.detailsSummaryPrefix': 'Sequence Steps & Details',
  'tac.stepLabel': 'Step {n} / {total}',
  'tac.legendBall': 'Ball & Runs',
  'tac.legendCover': 'Cover',
  'tac.legendDrag': 'Drag or tap player',
  'tac.recTitle': 'Record Your Custom Tactical Plan',
  'tac.recCountZero': '0 frames recorded',
  'tac.recCount': '{n} frames recorded',
  'tac.recHelp': '① Drag players & ball to start → ② Tap "+ Capture Frame" → ③ Move to next step (arrows auto-draw) → ④ Preview & save.',
  'tac.recNotePh': 'Frame note (optional): e.g., slip pass to striker...',
  'tac.recAddFrame': '+ Capture Frame',
  'tac.recPreview': 'Preview My Plan',
  'tac.recPlanNamePh': 'Plan name to save...',
  'tac.recUndoFrame': 'Last Frame',
  'tac.recSave': 'Save',
  'tac.ghostLink': 'Ghost Link',
  'tac.ghostChallenge': 'Stop Challenge',
  'tac.ghostWebm': 'Export WebM',
  'tac.posterMeta': 'Official Lineup',
  'tac.posterHint': 'Tap any player to swap position',
  'tac.exportPosterBtn': 'Export Official Lineup Poster PNG (2x Retina)',
  'tac.kpiChem': 'Team Chemistry',
  'tac.kpiAvgOvr': 'Avg Rating',
  'tac.kpiFilled': 'Assigned Slots',
  'tac.legendGoldChem': 'Glowing Gold Chemistry',
  'tac.legendGreenChem': 'Strong Green Chemistry',
  'tac.legendDashedChem': 'Dashed (Improvable)',
  'tac.publishedTitle': 'Published Squad Lineup',
  'tac.voteApprove': 'Approve',
  'tac.voteSwap': 'Suggest Swap',
  'tac.undoPublish': 'Unpublish',
  'tac.publishAltBtn': 'Publish Lineup to Squad',
  'tac.shareWaBtn': 'Share on WhatsApp',
  'tac.shareLineupBtn': 'Share Lineup',
  'tac.autoSplitBtn': 'Auto-Split Going Players into 2 Balanced Teams',
  'tac.saveOfficialBtn': 'Save Official Squad Lineup',
  'tac.labAccordionTitle': 'Tactical Intelligence Lab',
  'tac.labLocalBadge': '100% Local',
  'tac.labXrayTitle': 'Dominance X-Ray',
  'tac.labXrayDesc': 'Space control + cover shadows + passing lanes + tactical score',
  'tac.labRadarTitle': 'Blind-Side Radar',
  'tac.labRadarDesc': 'Fast scan & decision under pressure + spatial audio',
  'tac.labDuelTitle': 'Smart 1v1 Duel',
  'tac.labDuelDesc': 'Adaptive defender tracking predictability & variety',
  'tac.labGhostTitle': 'Ghost Play & Challenge',
  'tac.labGhostDesc': 'Intercept challenge + shareable ghost link + WebM',
  'tac.labPitWallTitle': 'Pit-Wall Bench',
  'tac.labPitWallDesc': 'Fair rotation + fatigue curve + offline timer',
  'tac.coachAccordionTitle': 'Coaching Philosophies & Tactical Identity',
  'tac.intelAccordionTitle': 'Tactical Encyclopedia & Advisor',
  'tac.intelTab.formation': 'Formation Guide',
  'tac.intelTab.counter': 'Opponent Counter',
  'tac.intelTab.advisor': 'Match Advisor',
  'tac.intelTab.academy': 'Academy & Drills',
  'tac.scenariosAccordionTitle': 'Tactical Scenario Library',
  'tac.scenariosBadge': 'Step-by-Step',
  'tac.compareInlinePrefix': 'Compare: Correct ⇄ Mistake',
  'tac.compareInlineCta': 'Start →',
  'tac.captainAccordionTitle': 'Captain Tools & Fair Split',
  'tac.capTab.smart': 'Lineup Suggester',
  'tac.capTab.split': 'Fair Split',
  'tac.capTab.roles': 'Set-Piece Roles',
  'tac.capTab.gk': 'GK Guide',
  'tac.capTab.rotate': 'Sub Timer',

  // Tactics Studio Pro Overlay
  'tacPro.backTitle': 'Exit Pro Studio (Esc)',
  'tacPro.brandSub': 'Together .. Play Smart',
  'tacPro.plaqueTitle': 'Tactics Studio Pro',
  'tacPro.plaqueSub': 'Plan . Train . Win',
  'tacPro.savePlan': 'Save Plan',
  'tacPro.playPlan': 'Play Plan',
  'tacPro.pausePlan': 'Pause Plan',
  'tacPro.settingsTitle': 'Studio Settings',
  'tacPro.mobLeftBtn': 'Formations',
  'tacPro.mobRightBtn': 'Pitch Tools',
  'tacPro.sec.formations': 'Formations',
  'tacPro.sec.plans': 'Game Plans',
  'tacPro.sec.moves': 'Tactical Moves',
  'tacPro.sec.learn': 'Learn & Drills',
  'tacPro.sec.captain': 'Captain Tools',
  'tacPro.sec.lab': 'Tactical Lab',
  'tacPro.drawTitle': 'Drawing & Motion Tools',
  'tacPro.tool.pointer': 'Pointer',
  'tacPro.tool.move': 'Move',
  'tacPro.tool.arrow': 'Arrow',
  'tacPro.tool.path': 'Run Path',
  'tacPro.tool.circle': 'Circle',
  'tacPro.tool.rect': 'Box',
  'tacPro.tool.triangle': 'Triangle',
  'tacPro.tool.erase': 'Erase',
  'tacPro.advTools': 'Advanced Tools',
  'tacPro.tool.zone': 'Zones',
  'tacPro.tool.cone': 'Cone',
  'tacPro.tool.flag': 'Flag',
  'tacPro.tool.ball': 'Ball',
  'tacPro.displayOpts': 'Display Options',
  'tacPro.showNames': 'Show Names',
  'tacPro.showNumbers': 'Show Numbers',
  'tacPro.showLines': 'Tactical Lines',
  'tacPro.dockEditing': 'Edit',
  'tacPro.dockView': 'Zoom',
  'tacPro.dockAnalysis': 'Learn',
  'tacPro.dockScenarios': 'Scenarios',
  'tacPro.dockCompare': 'Compare',
  'tacPro.dockVoice': 'Voice',
  'tacPro.dockPlan': 'Plan',
  'tacPro.dockLibrary': 'Library',
  'tacPro.dockSave': 'Save',
  'tacPro.dockShare': 'Share',
  'tacPro.moreBtn': 'More ⋯',
  'tacPro.moreLibrary': '📁 Plan Library',
  'tacPro.moreSave': '💾 Save Plan',
  'tacPro.moreCompare': '⚖️ Compare',
  'tacPro.moreXray': '🔬 X-Ray',
  'tacPro.moreShare': '🔗 Share Plan',
  'tacPro.moreExport': '📸 Export PNG',
  'tacPro.moreZoomIn': '🔍 Zoom In',
  'tacPro.moreZoomOut': '🔎 Zoom Out',
  'tacPro.moreZoomFit': '📐 Fit 100%',

  // Tactical Voice Settings Modal
  'voice.modalTitle': '⚙️ Tactical Voice Settings',
  'voice.modalDesc': 'Pick a browser voice (zero extra data usage) and test it directly before running playback.',
  'voice.rateLabel': 'Speech Rate',
  'voice.pitchLabel': 'Pitch',
  'voice.quickTestBtn': '🔊 Test Voice Now',
  'voice.sampleTestBtn': '▶ Test Tactical Phrase',
  'voice.sfxEnabled': '🔔 Subtle Sound Effects: Enabled',
  'voice.sfxDisabled': '🔇 Subtle Sound Effects: Muted',
  'voice.readyStatus': 'Ready to speak',
  'voice.qualityNote': 'Note: Synthesized voice quality varies by device OS and browser TTS engine. Synchronized text captions always remain active.',

  // Tab 4: Readiness & Pre-Match
  'ready.title': '🚦 Readiness & Fatigue Traffic Light',
  'ready.privateBadge': '🔒 Private (You & Captain)',
  'ready.sleep': 'Sleep Quality',
  'ready.soreness': 'Muscle Recovery',
  'ready.mood': 'Mood & Focus',
  'ready.submitBtn': 'Submit Readiness',
  'ready.attendTitle': '✅ Next Match Attendance',
  'ready.waReminderTitle': '💬 Smart WhatsApp Reminder (Pending Replies)',
  'ready.waSendBtn': '💬 Send via WhatsApp',
  'ready.waCopyBtn': '📋 Copy Reminder',
  'ready.pitchCalcTitle': '💳 Pitch Split & Match Fee Calculator',
  'ready.addCalendarBtn': '📅 Add to Calendar (.ics)',
  'ready.editMatchTitle': '⚙️ Edit Match Schedule, Venue & Cost',
  'ready.matchTitleLbl': 'Match Title',
  'ready.matchTitlePh': 'Thursday Night 6v6',
  'ready.venueLbl': 'Pitch / Venue',
  'ready.venuePh': 'Venue name',
  'ready.dateLbl': 'Date',
  'ready.timeLbl': 'Kickoff Time',
  'ready.costLbl': 'Total Cost (0 for Free)',
  'ready.currencyLbl': 'Currency',
  'ready.currencyPh': 'SAR / USD / AED',
  'ready.savePitchBtn': '💾 Save Schedule & Split',

  // Tab 5: Stats & Comparison
  'stats.winRate': 'Win Rate',
  'stats.topScorer': 'Top Scorer',
  'stats.topAssister': 'Playmaker',
  'stats.matches': 'Matches',
  'stats.compareTitle': 'Head-to-Head Player Comparison',
  'stats.vs': 'vs',
  'stats.threeWayTitle': '3-Way Rating (Self + Anonymous Peers + Captain)',
  'stats.peerRateBtn': 'Submit Peer Rating',
  'stats.capRateBadge': 'Captain Rating',
  'stats.capRateBtn': 'Save Captain Rating',
  'stats.recentMatchesTitle': 'Match Results History',
  'stats.loadMoreMatches': 'Load More Matches',
  'stats.noMatches': 'No match results recorded yet.',
  'stats.emptyTitle': 'No squad matches recorded yet',
  'stats.emptyDesc': 'Log your first match in the Match tab to unlock win rate, top scorers, and 3-way ratings.',
  'stats.emptyBtn': 'Log First Match',

  // Tab 6: Injuries
  'inj.disclaimer': '<strong>⚠️ Mandatory Awareness Notice (Not Medical Advice):</strong> This section provides general field first-aid awareness only and does not replace a licensed physician. No medications or dosages are listed. <strong>Seek urgent medical care</strong> for severe swelling, inability to bear weight, joint popping, head impact, or numbness.',
  'inj.libTitle': '📚 6v6 Injury Library (9 Injuries × 7 Fields)',
  'inj.offlineBadge': 'Offline Guide',
  'inj.libDesc': 'Tap any injury to view overview, 6v6 causes, warning signs, safe first aid, when to see a doctor, prevention, and staged return to play.',
  'inj.logTitle': '🔒 Private Injury Log',
  'inj.logBadge': 'Private (You & Captain Only)',
  'inj.locPh': 'Injury location (e.g., Right Ankle)',
  'inj.submitBtn': '📝 Save to My Private Log',
  'inj.noLogs': 'No injuries logged in your private record.',

  // Tab 7: Social
  'social.challengesTitle': '🏆 Challenges & Fun Rules',
  'social.funFine': '<strong>Fun Fine:</strong> +10 min late = brings cold water for the squad 💧',
  'social.copyWaCard': '📋 Copy Match Card for WhatsApp',
  'social.openStarsBtn': '⭐ 30 Global Stars Encyclopedia & Skill Compare',
  'social.suggTitle': '💡 Anonymous Suggestion Box',
  'social.suggPh': 'Your idea for the squad...',
  'social.suggBtn': 'Send',
  'social.noSugg': 'No suggestions yet — share your idea anonymously!',

  // Tab 8: Admin / Captain
  'admin.platformTitle': '🛡️ Platform Owner Controls (Multi-Team)',
  'admin.platformDesc': 'Control new team creation availability and monitor safe data migration without affecting other squads.',
  'admin.allowNewTeamsTitle': '✨ Allow users to create new squads (allowNewTeams)',
  'admin.allowNewTeamsDesc': 'When disabled, new team creation shows a pause notice while existing teams & invites remain active.',
  'admin.openMigrationBtn': '🚀 Multi-Team Safe Migration Wizard (4 Steps)',
  'admin.founderTitle': '👑 Team Management (Founder Only)',
  'admin.founderDesc': 'Quick controls for squad settings, Friends Mode, invite codes, and backups.',
  'admin.quickRotate': '🔄 Rotate Code & Invites',
  'admin.quickApproval': '🛡️ Join Approval',
  'admin.quickExport': '💾 Export Backup',
  'admin.quickIdentity': '🎨 Name & Crest',
  'admin.identityTitle': '🎨 Identity, Crest & Colors',
  'admin.resetRoyalBtn': 'Reset Black & Gold',
  'admin.appNameLbl': 'App Name',
  'admin.teamNameLbl': 'Team Name',
  'admin.primaryColLbl': 'Primary Color',
  'admin.secondaryColLbl': 'Secondary Color',
  'admin.logoFileLbl': 'Team Crest (auto-compressed image)',
  'admin.clearLogoBtn': 'Remove Crest',
  'admin.lockSkillsTitle': '🔒 Lock Player Card Editing (Optional)',
  'admin.lockSkillsDesc': 'Off by default for player flexibility; enable before tournaments.',
  'admin.saveIdentityBtn': 'Save & Apply Identity',
  'admin.inviteSysTitle': '📲 Smart Player Invites, QR & Captain Approval',
  'admin.inviteSysDesc': 'Create cryptographically random invites (single or multi-use) with expiry and full invite history',
  'admin.newInviteBtn': '➕ Invite Player',
  'admin.quickRotateBtn': '🔄 Quick Rotate',
  'admin.builderTitle': '⚙️ New Invite Settings (Default: 1 Player • 7 Days)',
  'admin.invUsageLbl': 'Invite Type',
  'admin.invSingleOpt': '👤 Single-Player Invite (1 use)',
  'admin.invMultiOpt': '👥 Multi-Use Invite (multiple players)',
  'admin.invMaxUsesLbl': 'Max Uses',
  'admin.invDurationLbl': 'Validity Duration',
  'admin.invDur1': '1 Day (24h)',
  'admin.invDur3': '3 Days',
  'admin.invDur7': '7 Days (Default)',
  'admin.invDur14': '14 Days',
  'admin.invDur30': '30 Days',
  'admin.invSubmitBtn': '✨ Generate & Activate Invite',
  'admin.activeCodeLbl': 'Active Invite Code:',
  'admin.copyCodeBtn': '🔑 Copy Code',
  'admin.copyLinkBtn': '📋 Copy Link',
  'admin.waInviteBtn': '💬 WhatsApp Invite',
  'admin.revokeInviteBtn': '🚫 Revoke Invite',
  'admin.requireApprovalTitle': '🛡️ Captain Approval Before Joining',
  'admin.requireApprovalDesc': 'Prevents strangers from joining without your approval',
  'admin.pendingJoinTitle': 'Pending Join Requests',
  'admin.testReqBtn': '🧪 Test Request',
  'admin.invitesLogTitle': '📋 Team Invitations Log',
  'admin.invitesLogDesc': 'All invite codes, timestamps, usage counts, and status (Active / Expired / Revoked / Completed)',
  'admin.playersMgmtTitle': '🔐 Players & Permissions',
  'admin.addPlayerPh': 'Player name',
  'admin.addPlayerBtn': 'Add Player to Roster',
  'admin.capRatingsTitle': '⭐ Official Captain Ratings (1–10)',
  'admin.capRatingsDesc': 'Appears in 3-way ratings and feeds balanced match performance weights',
  'admin.capRatingsBadge': 'Captain Only',
  'admin.recordMatchTitle': '⚽ Record Match Result',
  'admin.phOppName': 'Opponent team',
  'admin.phOurGoals': 'Our Goals',
  'admin.phTheirGoals': 'Opp Goals',
  'admin.saveResultBtn': 'Save Result',
  'admin.quotaTitle': '📊 Daily Firestore Read Quota Estimator',
  'admin.quotaBadge': 'Free Spark Plan (Zero Budget)',
  'admin.backupTitle': '💾 Backup, Restore & Data Protection',
  'admin.exportJsonBtn': '⬇️ Export JSON Backup',
  'admin.importJsonBtn': '⬆️ Restore JSON Backup',
  'admin.exportCsvBtn': '📊 Export CSV Table',
  'admin.demoLoadBtn': '🎮 Load Demo Squad Data',
  'admin.dangerTitle': '⚠️ Danger Zone',
  'admin.dangerBadge': 'JSON Backup Required First',
  'admin.dangerDesc': 'Permanently erases all players, match results, and reports and resets the squad. Requires downloading a JSON backup in this session plus double confirmation.',
  'admin.dangerExportBtn': '⬇️ Download JSON Backup First',
  'admin.dangerWipeBtn': '🗑️ Wipe All Data (Double Confirm)',

  // Team Settings Modal
  'settings.title': '⚙️ Team Settings',
  'settings.teamNameLbl': 'Team Name',
  'settings.currencyLbl': 'Default Currency',
  'settings.currencyPh': 'SAR / USD / AED',
  'settings.defaultCostLbl': 'Default Pitch Cost',
  'settings.joinModeLbl': 'New Member Join Policy',
  'settings.joinApprovalOpt': '🛡️ Founder Approval Required (Safe Default)',
  'settings.joinInstantOpt': '⚡ Instant Join with Code',
  'settings.instantWarn': '⚠️ Security Notice: Instant Join lets anyone holding the invite code enter the squad immediately without manual review.',
  'settings.lineupPermLbl': 'Official Lineup Publish Permission',
  'settings.lineupAllOpt': 'Open to All — Friends Mode',
  'settings.lineupOrgOpt': 'Founder & Selected Organizers Only',
  'settings.logoLbl': 'Team Crest (Optional image • Max 50 KB)',
  'settings.saveBtn': '💾 Save Team Settings',
  'settings.langSectionTitle': '🌐 App Language & Direction',
  'settings.langSectionDesc': 'Switch the interface language and layout direction (Arabic RTL default or English LTR).',
  'settings.inviteSectionTitle': '🔑 Invite Code & QR',
  'settings.regenCodeBtn': '🔄 Rotate Code',
  'settings.copyCodeBtn': '📋 Copy',
  'settings.waShareBtn': '💬 WhatsApp',
  'settings.organizersTitle': '👑 Manage Lineup Organizers',
  'settings.transferTitle': '🎖️ Transfer Team Leadership (Founder)',
  'settings.transferDesc': 'Select a trusted member to transfer Founder ownership to. Your role will become a regular member.',
  'settings.transferBtn': 'Transfer Ownership',
  'settings.transferConfirmText': 'Confirm leadership transfer: this member will immediately become the Team Founder.',
  'settings.transferConfirmBtn': 'Yes, Transfer Now',
  'settings.authPrivacyTitle': '🔐 Session Privacy on This Device',
  'settings.authPersistBadgeOff': 'Session-Only (Safe)',
  'settings.authPersistBadgeOn': 'Remember Sign-In Active',
  'settings.authPrivacyDesc': 'By default, sign-in ends when you close the browser to protect your account on shared devices.',
  'settings.authPrivacyEnableBtn': 'Enable Remember Sign-In on Personal Device',
  'settings.authPrivacyDisableBtn': 'Return to Safe Session-Only Mode',
  'settings.cachePrivacyTitle': '💾 Local Storage & Privacy on This Device',
  'settings.cacheBadgeOff': 'Memory-Only Cache',
  'settings.cacheBadgeOn': 'Saved on Device (Local-First)',
  'settings.cachePrivacyDesc': 'Maydan runs Local-First (IndexedDB & device storage) for instant boot and full offline access. On a shared device, you can wipe this device’s local data anytime.',
  'settings.cacheEnableBtn': 'Enable Persistent Cache on Personal Device',
  'settings.cacheDisableBtn': 'Disable Persistent Cloud Cache (Memory Mode)',
  'settings.clearDeviceDataBtn': '🧹 Clear This Device Data',
  'settings.clearDeviceDataConfirm': 'This will erase all locally stored data on this device (local player card, local tactics plans, and local caches). Your cloud squad data will not be deleted. Continue?',
  'settings.reloadCacheBtn': '🔄 Reload to Apply Cache Change',
  'sync.localOnly': 'Saved on Device',
  'sync.pending': 'Pending Sync ({n})',
  'sync.synced': 'Synced',
  'sync.needsAttention': 'Needs Review ({n})',
  'sync.connectAccountBtn': 'Connect Google / Join Squad',
  'sync.modalTitle': 'Local Save & Cloud Sync Status',
  'sync.retryAllBtn': '🔄 Retry Now',
  'sync.signOutPendingWarn': 'You have {n} unsynced change(s) waiting for the cloud. Signing out now will discard unsynced changes for this account on this device. Continue?',
  'migration.title': 'Move Local Data to Your Cloud Account',
  'migration.desc': 'We found a local player card or tactics plans saved on this device. How would you like to proceed?',
  'migration.moveBtn': 'Move My Local Card & Plans to Account',
  'migration.keepCloudBtn': 'Keep My Cloud Data',
  'settings.openLegalBtn': '📜 View Privacy Policy, Terms & Support',
  'settings.deleteMyPrivateBtn': '🧹 Delete My Private Data (Readiness & Injuries) from This Squad',
  'settings.leaveTeamBtn': '🚪 Leave Squad',
  'settings.leaveConfirmText': 'Are you sure you want to leave this squad? Your card will be removed from the roster, and you can rejoin later with a new invite.',
  'settings.leaveConfirmBtn': 'Yes, Leave Squad Now',
  'settings.cancelAction': 'Cancel',
  'settings.archiveTeamBtn': '🗑️ Archive / Delete Squad (Founder Only)',
  'settings.archiveConfirmText': 'This will archive the squad and revoke its invite codes without affecting your other squads. Continue?',
  'settings.archiveConfirmBtn': 'Yes, Archive Squad',
  'settings.deleteAccountBtn': '⚠️ Permanently Delete My Account & Data',
  'settings.deleteAccountWarn': 'Irreversible action: your profile, private readiness/injury logs, requests, and squad memberships will be cleaned before deleting your MAYDAN 6v6 login.',
  'settings.deleteAccountPrompt': 'Type <strong>DELETE</strong> (or <strong>حذف</strong>) to confirm:',
  'settings.deleteAccountPh': 'DELETE',
  'settings.deleteAccountConfirmBtn': 'Confirm Permanent Deletion',

  // Modals
  'inviteSheet.title': 'Invite & Join Squad',
  'inviteSheet.tabShare': 'Invite Friends',
  'inviteSheet.tabJoin': 'I Have a Code',
  'inviteSheet.localTitle': 'Not in a Shared Cloud Squad Yet',
  'inviteSheet.localDesc': 'Your current workspace is local-only on this device, so there is no shared cloud invite code. Ask your captain for an invite code to join their squad:',
  'inviteSheet.localSwitchBtn': '🤝 Enter Captain Invite Code',
  'inviteSheet.teamCodeLbl': 'Squad Code',
  'inviteSheet.readyHint': 'Ready to share',
  'inviteSheet.captainBarLbl': 'Manage Invite Code (Verified Captain)',
  'inviteSheet.rotateBtn': '🔄 Rotate New Code',
  'inviteSheet.customCodePh': 'Custom code (8+ chars)',
  'inviteSheet.shareBtn': '💬 Share Invite',
  'inviteSheet.showQrBtn': 'Show Pitch QR Code',
  'inviteSheet.qrHint': 'Point a friend’s phone camera here to join right on the pitch',
  'inviteSheet.refLbl': 'Your Referral Code:',
  'inviteSheet.joinDesc': 'Enter the invite code or scan a friend’s QR code to join their squad',
  'inviteSheet.scanQrBtn': '📷 Scan QR with Camera',
  'inviteSheet.joinBtn': 'Join Squad',

  'join.title': '🤝 Join a Squad',
  'join.desc': 'Enter an invite code or scan a QR code to join directly with Google:',
  'join.note': 'ℹ️ <strong>Note:</strong> Your initial self-rating is just a baseline and evolves through verified match reports and peer reviews.',
  'join.codePh': 'Enter invite code (e.g. MDN-K7P4-X9Q2)',
  'join.previewBtn': '🔍 Preview',
  'join.fullNamePh': 'Your full name',
  'join.jerseyPh': 'Kit #',
  'join.budgetTitle': '⚖️ Allocate Your Card (360 pts)',
  'join.rangeHint': '40–85 per stat',
  'join.editLaterHint': 'Editable anytime from My Card',
  'join.optionalDetails': '✨ Optional Card Details (Foot, Alt Position, Season Goal)',
  'join.switchTeamConfirm': 'I agree to switch to this squad upon confirming',
  'join.submitBtn': 'Confirm & Join Squad',

  'createTeam.title': '✨ Create New Squad',
  'createTeam.desc': 'Launch your own cloud squad and share its invite code or QR immediately (up to 3 owned squads per account).',
  'createTeam.paused': '⏸️ New squad creation is temporarily paused by platform administration. You can still join an existing squad with an invite code.',
  'createTeam.namePh': 'e.g., Thursday Legends 6v6',
  'createTeam.formationLbl': 'Default Formation',
  'createTeam.fmtBalanced': '2-2-1 (Balanced)',
  'createTeam.fmtAttacking': '1-2-2 (Attacking)',
  'createTeam.fmtDefensive': '3-1-1 (Defensive)',
  'createTeam.fmtHighPress': '2-1-2 (High Press)',
  'createTeam.colorLbl': 'Identity Color',
  'createTeam.colGold': 'Royal Gold',
  'createTeam.colGreen': 'Turf Green',
  'createTeam.colSky': 'Sky Blue',
  'createTeam.colOrange': 'Flame Orange',
  'createTeam.costLbl': 'Default Pitch Cost (Optional)',
  'createTeam.costPh': '0 (Free / Flexible)',
  'createTeam.logoLbl': 'Team Crest (Optional • Max 50 KB)',
  'createTeam.submitBtn': 'Create Squad & Generate Code ✓',
  'createTeam.switchJoinBtn': '🤝 Have an Invite Code — Join Existing Squad',

  'onboard.title': '⚽ Welcome to MAYDAN 6v6!',
  'onboard.desc': 'Create a new squad for your friends or join an existing one with an invite code or QR:',
  'onboard.createTitle': 'Create New Squad',
  'onboard.createDesc': 'Start your cloud squad and invite friends via WhatsApp or QR in seconds',
  'onboard.joinTitle': 'Join with Invite Code',
  'onboard.joinDesc': 'Enter a code from the squad founder or any teammate to join directly',
  'onboard.scanQr': '📷 Scan QR Code with Camera',
  'onboard.exploreFirst': 'Explore App First',

  'privacy.title': '🔒 Privacy Policy & Terms — MAYDAN 6v6',
  'privacy.intro': 'Full transparency on how your account and squad data are protected:',
  'privacy.item1': '✅ <strong>Account & Identity:</strong> Google Sign-In verifies your identity and links your squads. Your account record in <code dir="ltr">users/{uid}</code> stays private to you.',
  'privacy.item2': '✅ <strong>Readiness & Injuries (Disclosure):</strong> Sleep, fatigue, and injury records live in an isolated <code dir="ltr">/private/*</code> path outside your public player card, visible only to <strong>you and your team founder/captain</strong>.',
  'privacy.item3': '✅ <strong>Shared-Device Safe Cache:</strong> Runs in memory-only mode by default without saving squad data to browser storage and scrubs local caches on logout. Persistent caching is opt-in for personal devices.',
  'privacy.item4': '✅ <strong>Terms of Use:</strong> Built for organizing amateur matches among friends. Abuse, offensive content, or impersonation is prohibited; founders manage team membership.',
  'privacy.item5': '✅ <strong>Data & Account Deletion:</strong> Delete private records, leave any squad, or <strong>permanently delete your account & all data</strong> anytime in Team Settings.',
  'privacy.support': '📮 <strong>Support & Issue Reporting:</strong> Contact <a href="mailto:ammarfara210@gmail.com" dir="ltr" style="color:#FEF08A;text-decoration:underline;">ammarfara210@gmail.com</a>',
  'privacy.acceptBtn': 'Understood & Agree to Continue ✓',

  'switcher.title': '🏟️ My Squads & Groups',
  'switcher.desc': 'Switch between squads you founded or joined (up to 5 squads per account, max 3 owned).',
  'switcher.joinBtn': '🤝 Join by Code / QR',

  'mig.title': '🚀 Multi-Team Safe Migration Wizard (4 Steps)',
  'mig.desc': 'Copies your current squad into the new <code dir="ltr">teams/{teamId}</code> structure in verified batches while keeping legacy data intact for instant rollback.',
  'mig.s1Title': '1️⃣ Step 1: Export & Confirm JSON Backup',
  'mig.s1Badge': 'Required First',
  'mig.s1Btn': '⬇️ Download JSON Backup Now',
  'mig.s2Title': '2️⃣ Step 2: Copy Data to New Squad',
  'mig.s2Badge': 'Waiting for Step 1',
  'mig.s2Ph': 'New squad name (e.g., Maydan Sixers)',
  'mig.s2Btn': '⚡ Start Copy',
  'mig.s2Note': 'Ready for batched copy (400 ops/batch).',
  'mig.s3Title': '3️⃣ Step 3: Verify & Compare Counts',
  'mig.s3Badge': 'Waiting for Step 2',
  'mig.s3Btn': '🔍 Verify Document Counts',
  'mig.s4Title': '4️⃣ Step 4: Activate & Switch to New Squad',
  'mig.s4Badge': 'Optional After Match',
  'mig.s4Check': 'I verified matching counts and confirm activation (legacy data stays preserved for rollback).',
  'mig.s4Btn': '✅ Activate & Switch Squad',

  'welcome.title': '🎉 Congrats! Your Squad is Ready',
  'welcome.desc': '3 quick steps to kick off your first match:',
  'welcome.s1Title': 'Invite Friends via WhatsApp or QR',
  'welcome.s1Desc': 'Share the squad code or display the QR code for instant camera joining.',
  'welcome.s2Title': 'Set Match Schedule & Pitch Split',
  'welcome.s2Desc': 'Pick pitch, kickoff time, and total cost (or 0 for free) to auto-calculate each share.',
  'welcome.s3Title': 'Publish Lineup & Collect Votes',
  'welcome.s3Desc': 'Balance going players into two teams and publish the lineup for instant voting.',
  'welcome.shareNow': '💬 Invite Friends Now',
  'welcome.done': 'Got it, Let’s Go ✓',

  'qr.title': '📷 Scan QR Code to Join',
  'qr.status': 'Point your rear camera at your friend’s squad QR code...',
  'qr.manualBtn': 'Enter Invite Code Manually Instead',

  'editName.title': '✏️ Edit Pitch Display Name',
  'editName.desc': 'Choose the nickname displayed on your card, roster, tactics board, attendance, and voting.',
  'editName.ph': 'e.g., Hawk, Maestro, Captain...',
  'editName.saveBtn': 'Save New Name ✓',

  'tour.stepBadge': 'Step {n} of 3',
  'tour.skipBtn': 'Skip ✕',
  'tour.shieldMeta': 'MAYDAN Royal Shield •',
  'tour.s1Title': 'Your Identity & Pitch Position',
  'tour.s1Desc': 'Customize your name, kit number, and primary position to see your Royal Shield update live.',
  'tour.s2Title': 'Starting Attribute Preset (360 pts)',
  'tour.s2Desc': 'Choose the template closest to your 6v6 style — fully customizable anytime.',
  'tour.s3Title': 'Ready for Kickoff!',
  'tour.s3Desc': 'One final step before jumping into the full MAYDAN 6v6 squad experience.',
  'tour.inpNameLbl': 'Name on Card',
  'tour.inpNamePh': 'Your pitch name',
  'tour.presetDesc': 'Pick a style preset (auto-allocates a fair 360 points):',
  'tour.presetBalanced': '⚖️ Balanced All-Rounder',
  'tour.presetPlaymaker': '🎯 Playmaker & Dribbler',
  'tour.presetFinisher': '⚡ Pace & Clinical Finisher',
  'tour.presetDefender': '🛡️ Defensive Anchor',
  'tour.presetHint': 'You can fine-tune every single point anytime in My Card.',
  'tour.s3Summary': '✅ <strong>Your Card is Ready!</strong> Each week: tap to confirm attendance, log your post-match report, and level up your verified rating.',
  'tour.nextArrow': 'Next →',
  'tour.finishBtn': 'Start Playing ✓',

  'wipe.title': '⚠️ Danger Zone — Confirm Full Data Wipe',
  'wipe.desc': 'This permanently erases all players, match results, and reports and resets the squad to defaults.',
  'wipe.s1Text': '1️⃣ Step 1: You must download a JSON backup in this session before wiping.',
  'wipe.s1Btn': '⬇️ Download Backup Now',
  'wipe.s2Check': '2️⃣ Double Confirm: I saved a JSON backup and understand deletion is irreversible.',
  'wipe.s3Label': '3️⃣ Type <strong style="color:#fff;">DELETE</strong> (or <strong>حذف</strong>) below to confirm:',
  'wipe.s3Ph': 'Type: DELETE',
  'wipe.confirmBtn': 'Wipe Permanently',

  'slot.title': 'Select Player for Position',
  'notif.title': '🔔 Notification Center',
  'notif.markAll': '✓ Mark All Read',
  'notif.empty': 'No new notifications.',
  'stars.title': '⭐ 30 Global Stars Encyclopedia (Offline)',
  'stars.closeBtn': '✕ Close',
  'cel.badge': 'Royal Card Celebration',
  'cel.exportPng': '📸 Export My Card PNG',
  'cel.copyWa': '📋 Copy for WhatsApp',
  'png.title': '📸 Your Royal Card in Ultra-HD (2x PNG)',
  'png.desc': 'Ready to save to your gallery or share straight into your squad WhatsApp group',
  'png.downloadBtn': '⬇️ Save PNG Image',
  'png.shareBtn': '📤 Share (WhatsApp)',
  'png.lineupTitle': '🖼️ Official Matchday Lineup (PNG)',
  'png.lineupDesc': 'Official lineup poster ready to share directly or save in high resolution',
  'png.shareNativeBtn': '📤 Share Image',
  'png.shareWaBtn': '💬 WhatsApp',

  // Domain Toasts & Common Feedback
  'toast.saved': 'Saved successfully ✓',
  'toast.langSwitched': 'Language switched to English',
  'toast.demoOnlyFeature': 'This cloud feature requires signing in with Google',
  'toast.errorPrefix': 'Error:',
  'toast.noPermission': 'You do not have permission for this action',
  'toast.offlineSaved': 'Saved locally (will sync when online)',

  // Login Static Copy & Logout Confirm
  'login.meta1': '6v6 Squad Lineup',
  'login.meta2': 'Tactics Lab',
  'login.meta3': 'Live Sync',
  'login.demoNote': 'Invites and live multiplayer squads require signing in (Email or Google)',
  'login.legalBtn': 'Privacy Policy, Terms & Support',
  'login.rememberTitle': 'Remember me on this trusted personal device',
  'login.rememberDesc': 'By default your session ends when the browser closes to protect shared devices.',
  'login.authModeAria': 'Sign-in method',
  'logout.title': 'Sign Out',
  'logout.message': 'Are you sure you want to sign out of your account?',
  'logout.confirmBtn': 'Yes, Sign Out',
  'logout.cancelBtn': 'Cancel',

  // Canonical Select Option Labels (values remain canonical Arabic in DB)
  'opt.pos.gk': 'Goalkeeper',
  'opt.pos.def': 'Defender',
  'opt.pos.mid': 'Midfielder',
  'opt.pos.wing': 'Winger',
  'opt.pos.fwd': 'Forward',
  'opt.pos.none': 'None',
  'opt.foot.right': 'Right',
  'opt.foot.left': 'Left',
  'opt.foot.both': 'Both',
  'opt.res.win': 'Win',
  'opt.res.draw': 'Draw',
  'opt.res.loss': 'Loss',
  'opt.sev.mild': 'Mild',
  'opt.sev.moderate': 'Moderate',
  'opt.sev.severe': 'Severe',

  // Extra Static Labels & Aria
  'hdr.teamSwitcherBarAria': 'Squad Switcher Bar',
  'hdr.googleTeamBarAria': 'Squad Join Options',
  'sheet.arrow': '→',
  'team.statusNeeded': 'Action Needed',
  'team.whatsappBtn': 'WhatsApp',
  'team.nextTasksAria': 'Upcoming Tasks',
  'team.careerLeaderboardAria': 'Squad Career Leaderboard',
  'tac.fmt.221': '2-2-1 Balanced',
  'tac.fmt.122': '1-2-2 Attacking',
  'tac.fmt.212': '2-1-2 Playmaker #10',
  'tac.fmt.311': '3-1-1 Counter Block',
  'tac.fmt.131': '1-3-1 Possession',
  'tac.sizeDefaultBadge': 'Default Mode • No Offside',
  'tac.coachBadge': '10 Coaches • 6v6 • 7v7 • 11v11',
  'tac.intelTabsAria': 'Tactical Intelligence Sections',
  'tac.publishAltTitle': 'Keyboard & screen-reader shortcut to publish lineup',
  'tacPro.brandTitle': 'MAYDAN',
  'tacPro.moreMenuAria': 'More Studio Tools',
  'tacPro.undoTitle': 'Undo',
  'tacPro.redoTitle': 'Redo',
  'tacPro.zoomOutTitle': 'Zoom Out Pitch',
  'tacPro.zoomInTitle': 'Zoom In Pitch',
  'tacPro.zoomFitTitle': 'Fit Pitch 100%',
  'admin.singleTeamBadge': 'Single-Team Mode',
  'admin.friendsModeBadge': '🤝 Friends Mode: On by Default',
  'admin.approvalEnabledBadge': '🛡️ Join Approval: Enabled',
  'admin.approvalDisabledBadge': '⚡ Instant Join: Enabled',
  'settings.quotaDevTitle': '📊 Daily Read Counter (Spark Free)',
  'inviteSheet.joinCodeLbl': 'Join Code',
  'inviteSheet.editCodeTitle': 'Customize or rotate code',
  'join.refCodePh': 'Optional friend referral code (e.g. REF-A1B2C3)',
  'join.goalOptionalPh': 'Personal season goal (optional)',
  'join.midRoleLbl': 'Midfield Role (Starting OVR Weight)',
  'join.prefFootLbl': 'Preferred Foot',
  'createTeam.instantWarn': '⚠️ Warning: With Instant Join enabled, anyone holding the invite code joins immediately without manual approval.',
  'createTeam.joinApprovalOpt': '🛡️ Founder Approval (Recommended)',
  'createTeam.lineupAllOpt': 'Open to All — Friends Mode (Default)',
  'createTeam.lineupOrgOpt': 'Founder & Designated Organizers Only',
};

let inMemoryLang: AppLang | null = null;

export function normalizeLang(val: unknown): AppLang {
  return val === 'en' ? 'en' : 'ar';
}

export function resetLangCacheForTest(): void {
  inMemoryLang = null;
}

export function getLang(storage?: Pick<Storage, 'getItem'> | null): AppLang {
  if (storage === undefined && inMemoryLang) return inMemoryLang;
  try {
    const store = storage === undefined
      ? (typeof localStorage !== 'undefined' ? localStorage : null)
      : storage;
    const saved = store?.getItem(LANG_STORAGE_KEY);
    if (saved === 'en' || saved === 'ar') {
      if (storage === undefined) inMemoryLang = saved;
      return saved;
    }
    const legacy = store?.getItem('maydan_lang');
    if (legacy === 'en' || legacy === 'ar') {
      if (storage === undefined) inMemoryLang = legacy;
      return legacy;
    }
  } catch {
    // Ignore storage read restrictions
  }
  if (storage === undefined) inMemoryLang = 'ar';
  return 'ar';
}

export function isEn(lang?: AppLang): boolean {
  return (lang ?? getLang()) === 'en';
}

export function dirOf(lang?: AppLang): 'rtl' | 'ltr' {
  return isEn(lang) ? 'ltr' : 'rtl';
}

export function t(key: I18nKey, vars?: Record<string, string | number>, lang?: AppLang): string {
  const l = lang ?? getLang();
  const dict = l === 'en' ? EN : AR;
  let out: string = dict[key] ?? AR[key] ?? String(key);
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      out = out.split(`{${k}}`).join(String(v));
    }
  }
  return out;
}

let isApplyingDom = false;

export function applyDomTranslations(root?: Document | Element | null, lang?: AppLang): void {
  if (typeof document === 'undefined' || isApplyingDom) return;
  isApplyingDom = true;
  try {
    const l = lang ?? getLang();
    const dir = dirOf(l);
    const scope = root || document;

    if (document.documentElement) {
      document.documentElement.lang = l;
      document.documentElement.dir = dir;
    }

    // Update page head metadata cleanly
    if (scope === document) {
      document.title = t('meta.title', undefined, l);
      const appTitleMeta = document.querySelector('meta[name="apple-mobile-web-app-title"]');
      if (appTitleMeta) appTitleMeta.setAttribute('content', t('meta.appTitle', undefined, l));
      const descMeta = document.querySelector('meta[name="description"]');
      if (descMeta) descMeta.setAttribute('content', t('meta.description', undefined, l));
      const ogTitle = document.querySelector('meta[property="og:title"]');
      if (ogTitle) ogTitle.setAttribute('content', t('meta.title', undefined, l));
      const ogDesc = document.querySelector('meta[property="og:description"]');
      if (ogDesc) ogDesc.setAttribute('content', t('meta.description', undefined, l));
    }

    scope.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n') as I18nKey | null;
      if (!key) return;
      if (key in AR) el.textContent = t(key, undefined, l);
    });

    scope.querySelectorAll<HTMLElement>('[data-i18n-html]').forEach((el) => {
      const key = el.getAttribute('data-i18n-html') as I18nKey | null;
      if (!key) return;
      if (key in AR) el.innerHTML = t(key, undefined, l);
    });

    scope.querySelectorAll<HTMLElement>('[data-i18n-placeholder]').forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder') as I18nKey | null;
      if (!key || !(key in AR)) return;
      if ('placeholder' in el) {
        (el as HTMLInputElement).placeholder = t(key, undefined, l);
      } else {
        el.setAttribute('placeholder', t(key, undefined, l));
      }
    });

    scope.querySelectorAll<HTMLElement>('[data-i18n-title]').forEach((el) => {
      const key = el.getAttribute('data-i18n-title') as I18nKey | null;
      if (key && key in AR) el.setAttribute('title', t(key, undefined, l));
    });

    scope.querySelectorAll<HTMLElement>('[data-i18n-aria-label]').forEach((el) => {
      const key = el.getAttribute('data-i18n-aria-label') as I18nKey | null;
      if (key && key in AR) el.setAttribute('aria-label', t(key, undefined, l));
    });

    scope.querySelectorAll<HTMLElement>('[data-i18n-dir]').forEach((el) => {
      const mode = el.getAttribute('data-i18n-dir');
      el.setAttribute('dir', mode === 'auto' ? 'auto' : dir);
    });

    // Pro Fullscreen Overlay keeps outer dir="ltr" grid structure while setting .is-en for inner copy
    const proOverlay = document.getElementById('tacFullscreenOverlay');
    if (proOverlay) {
      proOverlay.classList.toggle('is-en', l === 'en');
    }
    const voiceModal = document.getElementById('tacVoiceSettingsModal');
    if (voiceModal) voiceModal.setAttribute('dir', dir);

    // Sync all language switcher buttons across Login, Header, More Sheet & Settings
    const loginAr = document.getElementById('btnLoginLangAr');
    const loginEn = document.getElementById('btnLoginLangEn');
    if (loginAr && loginEn) {
      loginAr.classList.toggle('active', l === 'ar');
      loginEn.classList.toggle('active', l === 'en');
      loginAr.setAttribute('aria-pressed', String(l === 'ar'));
      loginEn.setAttribute('aria-pressed', String(l === 'en'));
    }

    document.querySelectorAll<HTMLElement>('[data-maydan-lang-btn]').forEach((btn) => {
      const target = btn.getAttribute('data-maydan-lang-btn');
      if (target === 'toggle') {
        btn.textContent = l === 'en' ? 'AR' : 'EN';
        btn.setAttribute('aria-label', l === 'en' ? 'التبديل للعربية' : 'Switch to English');
        btn.setAttribute('title', l === 'en' ? 'التبديل للعربية' : 'Switch to English');
      } else if (target === 'ar' || target === 'en') {
        btn.classList.toggle('active', target === l);
        btn.setAttribute('aria-pressed', String(target === l));
      }
    });
  } finally {
    isApplyingDom = false;
  }
}

export function setLang(
  lang: AppLang,
  opts: { persist?: boolean; applyDom?: boolean; emitEvent?: boolean } = {}
): AppLang {
  const next = normalizeLang(lang);
  inMemoryLang = next;
  const persist = opts.persist !== false;
  const applyDom = opts.applyDom !== false;
  const emitEvent = opts.emitEvent !== false;

  if (persist && typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, next);
      localStorage.setItem('maydan_lang', next);
    } catch {
      // Ignore storage errors
    }
  }

  if (applyDom) {
    applyDomTranslations(undefined, next);
  }

  if (emitEvent && typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    try {
      window.dispatchEvent(new CustomEvent(LANG_CHANGED_EVENT, { detail: { lang: next } }));
    } catch {
      // Ignore event dispatch failure in headless environments
    }
  }
  return next;
}

// ==================== DOMAIN ENUM & DISPLAY TRANSLATION HELPERS ====================

const POS_EN: Record<string, string> = {
  'حارس مرمى': 'Goalkeeper',
  'مدافع': 'Defender',
  'لاعب وسط': 'Midfielder',
  'جناح': 'Winger',
  'مهاجم': 'Forward',
  'لا يوجد': 'None',
};

const POS_SHORT_MAP: Record<string, string> = {
  'حارس مرمى': 'GK',
  'مدافع': 'CB',
  'لاعب وسط': 'CM',
  'جناح': 'RW',
  'مهاجم': 'ST',
  'لا يوجد': '—',
};

const FOOT_EN: Record<string, string> = {
  'يمين': 'Right',
  'يسار': 'Left',
  'كلتاهما': 'Both',
};

const ATTEND_EN: Record<string, string> = {
  'جاي': 'Going',
  'محتمل': 'Maybe',
  'معتذر': 'Out',
  'لم يرد': 'No Reply',
};

const RESULT_EN: Record<string, string> = {
  'فوز': 'Win',
  'تعادل': 'Draw',
  'خسارة': 'Loss',
};

const SEVERITY_EN: Record<string, string> = {
  'خفيفة': 'Mild',
  'متوسطة': 'Moderate',
  'شديدة': 'Severe',
};

const STAT6_LABELS: Record<string, { ar: string; en: string; shortAr: string; shortEn: string }> = {
  PAC: { ar: 'السرعة', en: 'Pace', shortAr: 'سرعة', shortEn: 'PAC' },
  SHO: { ar: 'التسديد', en: 'Shooting', shortAr: 'تسديد', shortEn: 'SHO' },
  PAS: { ar: 'التمرير', en: 'Passing', shortAr: 'تمرير', shortEn: 'PAS' },
  DRI: { ar: 'المراوغة', en: 'Dribbling', shortAr: 'مراوغة', shortEn: 'DRI' },
  DEF: { ar: 'الدفاع', en: 'Defending', shortAr: 'دفاع', shortEn: 'DEF' },
  PHY: { ar: 'البدني', en: 'Physical', shortAr: 'بدني', shortEn: 'PHY' },
};

const SKILL10_EN: Record<string, string> = {
  speed: 'Pace',
  shooting: 'Shooting',
  passing: 'Passing',
  dribbling: 'Dribbling',
  defending: 'Defending',
  stamina: 'Stamina',
  vision: 'Vision',
  teamwork: 'Teamwork',
  control: 'Ball Control',
  positioning: 'Positioning',
};

const SKILL10_AR: Record<string, string> = {
  speed: 'السرعة',
  shooting: 'التسديد',
  passing: 'التمرير',
  dribbling: 'المراوغة',
  defending: 'الدفاع',
  stamina: 'التحمل',
  vision: 'الرؤية',
  teamwork: 'الجماعية',
  control: 'التحكم',
  positioning: 'التمركز',
};

const TIER_EN: Record<string, string> = {
  'أيقونة ملكية': 'Royal Icon',
  'ماسي': 'Diamond',
  'ذهبي كريستالي': 'Crystal Gold',
  'فضي': 'Silver',
  'برونزي': 'Bronze',
  'أسطوري': 'Legendary',
  'نخبوي': 'Elite',
  'متألق': 'Rising Star',
  'موهبة': 'Prospect',
};

const FORM_EN: Record<string, string> = {
  'متصاعد بقوة': 'Surging',
  'متصاعد': 'Rising',
  'مستقر': 'Steady',
  'متراجع': 'Dipping',
  'تراجع حاد': 'Slumping',
};

const INVITE_STATUS_LABELS: Record<string, { ar: string; en: string }> = {
  active: { ar: 'فعالة', en: 'Active' },
  expired: { ar: 'منتهية', en: 'Expired' },
  revoked: { ar: 'ملغاة', en: 'Revoked' },
  exhausted: { ar: 'مكتملة', en: 'Completed' },
};

export function translatePos(pos: string, lang?: AppLang): string {
  const clean = String(pos || '').trim();
  if (!clean) return isEn(lang) ? 'Midfielder' : 'لاعب وسط';
  return isEn(lang) ? (POS_EN[clean] || clean) : clean;
}

export function translatePosShort(pos: string, lang?: AppLang): string {
  const clean = String(pos || '').trim();
  if (POS_SHORT_MAP[clean]) return POS_SHORT_MAP[clean];
  return isEn(lang) ? clean.toUpperCase() : clean;
}

export function translateFoot(foot: string, lang?: AppLang): string {
  const clean = String(foot || '').trim();
  return isEn(lang) ? (FOOT_EN[clean] || clean) : clean;
}

export function translateAttendStatus(status: string, lang?: AppLang): string {
  const clean = String(status || '').trim();
  return isEn(lang) ? (ATTEND_EN[clean] || clean) : clean;
}

export function translateMatchResult(result: string, lang?: AppLang): string {
  const clean = String(result || '').trim();
  return isEn(lang) ? (RESULT_EN[clean] || clean) : clean;
}

export function translateSeverity(severity: string, lang?: AppLang): string {
  const clean = String(severity || '').trim();
  return isEn(lang) ? (SEVERITY_EN[clean] || clean) : clean;
}

export function translateRoleLabel(
  opts: { role?: string; isFounder?: boolean; isOrganizer?: boolean },
  lang?: AppLang
): string {
  const l = lang ?? getLang();
  if (opts.isFounder) return l === 'en' ? 'Founder' : 'المؤسس';
  if (opts.role === 'admin') return l === 'en' ? 'Captain' : 'كابتن';
  if (opts.isOrganizer) return l === 'en' ? 'Organizer' : 'منظّم';
  return l === 'en' ? 'Member' : 'عضو';
}

export function translateStat6Label(key: string, lang?: AppLang): string {
  const entry = STAT6_LABELS[String(key || '').toUpperCase()];
  if (!entry) return String(key || '');
  return isEn(lang) ? entry.en : entry.ar;
}

export function translateStat6Short(key: string, lang?: AppLang): string {
  const entry = STAT6_LABELS[String(key || '').toUpperCase()];
  if (!entry) return String(key || '');
  return isEn(lang) ? entry.shortEn : entry.shortAr;
}

export function translateSkillLabel(key: string, lang?: AppLang): string {
  return isEn(lang) ? (SKILL10_EN[key] || key) : (SKILL10_AR[key] || key);
}

export function translateTierLabel(tier: string, lang?: AppLang): string {
  const clean = String(tier || '').trim();
  return isEn(lang) ? (TIER_EN[clean] || clean) : clean;
}

export function translateFormLabel(formLabel: string, lang?: AppLang): string {
  const clean = String(formLabel || '').trim();
  if (!isEn(lang)) return clean;
  for (const [arKey, enVal] of Object.entries(FORM_EN)) {
    if (clean.includes(arKey)) return enVal;
  }
  return clean;
}

export function translateInviteStatus(status: string, lang?: AppLang): string {
  const entry = INVITE_STATUS_LABELS[String(status || '').toLowerCase()];
  if (!entry) return String(status || '');
  return isEn(lang) ? entry.en : entry.ar;
}

export function translateCurrency(currency: string, lang?: AppLang): string {
  const clean = String(currency || '').trim();
  if (!clean) return isEn(lang) ? 'SAR' : 'ريال';
  if (isEn(lang) && clean === 'ريال') return 'SAR';
  if (isEn(lang) && clean === 'دينار') return 'KWD';
  if (isEn(lang) && clean === 'درهم') return 'AED';
  if (isEn(lang) && clean === 'جنيه') return 'EGP';
  return clean;
}

export function translatePlayerDisplayName(
  player: { name?: string; nameEn?: string } | null | undefined,
  lang?: AppLang
): string {
  if (!player) return '';
  if (isEn(lang) && player.nameEn && String(player.nameEn).trim()) {
    return String(player.nameEn).trim();
  }
  return String(player.name || '').trim();
}

export function translateTeamName(
  settings: { teamName?: string; teamNameEn?: string } | null | undefined,
  isPureDemo = false,
  lang?: AppLang
): string {
  const l = lang ?? getLang();
  const s = settings || {};
  if (l === 'en') {
    if (isPureDemo && s.teamNameEn) return s.teamNameEn;
    if (!s.teamName || s.teamName === 'فريق السداسي') return EN['common.defaultTeamName'];
    if ((s.teamName === 'ميدان ليجندز (استعراضي)' || s.teamName === 'ميدان ليجندز (عرض تجريبي)') && s.teamNameEn) {
      return s.teamNameEn;
    }
  }
  return s.teamName || (l === 'en' ? EN['common.defaultTeamName'] : AR['common.defaultTeamName']);
}

export function formatLocalizedError(err: unknown, lang?: AppLang): string {
  const l = lang ?? getLang();
  const raw =
    err instanceof Error
      ? err.message
      : err && typeof err === 'object' && 'message' in err
        ? String((err as { message?: unknown }).message || '')
        : String(err ?? '');
  if (!raw) return l === 'en' ? 'Unexpected error occurred' : 'حدث خطأ غير متوقع';
  if (l === 'ar') return raw;

  const lower = raw.toLowerCase();
  if (lower.includes('permission-denied') || lower.includes('insufficient permissions') || raw.includes('صلاحية')) {
    return 'Missing or insufficient permissions for this action.';
  }
  if (lower.includes('unavailable') || lower.includes('offline') || raw.includes('اتصال')) {
    return 'Network unavailable — please check your internet connection.';
  }
  if (lower.includes('quota') || lower.includes('resource-exhausted')) {
    return 'Daily database read quota reached.';
  }
  if (raw.includes('كود الدعوة')) {
    return 'Invalid, expired, or revoked invite code.';
  }
  if (raw.includes('تأكيد')) {
    return 'Confirmation required to complete this action.';
  }
  if (raw.includes('الحد الأقصى')) {
    return 'Maximum limit reached.';
  }
  return raw;
}

export function toggleLang(): AppLang {
  return setLang(getLang() === 'en' ? 'ar' : 'en');
}

if (typeof window !== 'undefined') {
  const initialLang = getLang();
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.lang = initialLang;
    document.documentElement.dir = dirOf(initialLang);
  }
  (window as unknown as Record<string, unknown>).MaydanI18n = {
    LANG_STORAGE_KEY,
    LANG_CHANGED_EVENT,
    AR,
    EN,
    getLang,
    setLang,
    toggleLang,
    isEn,
    dirOf,
    t,
    applyDomTranslations,
    translatePos,
    translatePosShort,
    translateFoot,
    translateAttendStatus,
    translateMatchResult,
    translateSeverity,
    translateRoleLabel,
    translateStat6Label,
    translateStat6Short,
    translateSkillLabel,
    translateSkill: translateSkillLabel,
    translateTierLabel,
    translateFormLabel,
    translateInviteStatus,
    translateCurrency,
    translatePlayerDisplayName,
    translateTeamName,
    formatLocalizedError,
  };
}
