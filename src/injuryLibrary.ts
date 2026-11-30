import { escapeHtml } from './security';
import {
  getLang,
  LANG_CHANGED_EVENT,
  translatePlayerDisplayName,
  translateSeverity,
  type AppLang,
} from './i18n';

export interface InjuryGuide {
  id: string;
  name: string;
  shortLocation: string;
  icon: string;
  summary: string;
  causes6v6: string;
  warningSigns: string[];
  safeFirstAid: string[];
  avoidActions: string[];
  seeDoctorNow: string[];
  prevention: string[];
  returnStages: string[];
  sourceRef: string;
  lastReviewed: string;
}

export const INJURY_DISCLAIMER_AR =
  'هذا القسم للتوعية العامة والإسعاف الأولي الميداني فقط، وليس تشخيصاً طبياً ولا يغني عن الطبيب المختص، ولا يحتوي على أي أسماء أدوية أو جرعات.';

export const INJURY_DISCLAIMER_EN =
  'This section is for general awareness and field first-aid education only. It is not medical diagnosis, does not replace a licensed clinician, and lists no medications or dosages.';

export const INJURY_REVIEW_DATE = '2026-11';
export const INJURY_TRUSTED_SOURCE =
  'إرشادات التوعية والإسعاف الرياضي الميداني (NHS Sports Injuries & Mayo Clinic First Aid)';
export const INJURY_TRUSTED_SOURCE_EN =
  'Sports Awareness & Field First-Aid Guidelines (NHS Sports Injuries & Mayo Clinic First Aid)';

export const INJURIES_LIBRARY_9: InjuryGuide[] = [
  {
    id: 'ankle_sprain',
    name: 'التواء الكاحل',
    shortLocation: 'الكاحل',
    icon: '🦶',
    summary:
      'تمدّد أو شدّ مفاجئ في الأربطة التي تثبّت مفصل الكاحل، وغالباً يحدث عند التفاف القدم للداخل أثناء الجري أو الهبوط.',
    causes6v6:
      'التوقف السريع وتغيير الاتجاه المفاجئ على العشب الصناعي، أو احتكاك جانبي في المساحات الضيقة، أو ارتداء حذاء غير مناسب لأرضية السداسي.',
    warningSigns: [
      'ألم فوري على الجانب الخارجي أو الداخلي للكاحل.',
      'تورّم تدريجي أو كدمة حول المفصل خلال ساعات.',
      'صعوبة تحميل وزن الجسم على القدم أو شعور بعدم الثبات.',
    ],
    safeFirstAid: [
      'أوقف اللعب فوراً ولا تحاول «اختبار» الكاحل بالجري.',
      'أرح القدم وضع كمادة باردة ملفوفة بقماش لمدة 15 دقيقة مع راحة بين الجلسات.',
      'ارفع الساق فوق مستوى القلب أثناء الاستلقاء لتقليل التورّم.',
      'استخدم رباطاً ضاغطاً خفيفاً ومريحاً دون شدّ يمنع تدفّق الدم.',
    ],
    avoidActions: [
      'تجنّب إكمال المباراة أو الضغط على الكاحل لتجربته.',
      'تجنّب الكمادات الساخنة أو التدليك العنيف في أول 48 ساعة.',
      'تجنّب لفّ الرباط بقوة مفرطة تسبّب تنميلاً أو برودة بالأصابع.',
    ],
    seeDoctorNow: [
      'عدم القدرة على المشي 4 خطوات أو الدوس على القدم إطلاقاً.',
      'سماع صوت طقطقة قوية لحظة الالتواء أو تغيّر شكل المفصل.',
      'تورّم شديد وسريع أو ألم مباشر فوق عظمة الكاحل أو تنميل بالقدم.',
    ],
    prevention: [
      'اختيار حذاء سداسي مناسب (Turf/TF) بثبات جانبي جيد بدون مسامير طويلة.',
      'إحماء مفصل الكاحل بحركات دائرية وتوازن على قدم واحدة قبل المباراة.',
      'تقوية عضلات الساق المحيطة بالكاحل وتجنب اللعب عند الإرهاق الشديد.',
    ],
    returnStages: [
      'المرحلة 1 — راحة وحماية: المشي اليومي العادي بدون عرج واختفاء التورّم.',
      'المرحلة 2 — حركة وتوازن: تمارين حركة خفيفة وتوازن ثابت بدون ألم.',
      'المرحلة 3 — جري وتمرير: جري مستقيم خفيف ثم تمريرات قصيرة وتغيير اتجاه تدريجي.',
      'المرحلة 4 — عودة للسداسي: مشاركة بدقائق محدودة في تقسيمة ودّية قبل اللعب الكامل.',
    ],
    sourceRef: INJURY_TRUSTED_SOURCE,
    lastReviewed: INJURY_REVIEW_DATE,
  },
  {
    id: 'hamstring_strain',
    name: 'شد العضلة الخلفية',
    shortLocation: 'خلف الفخذ',
    icon: '🦵',
    summary:
      'إجهاد أو شدّ في العضلات الخلفية للفخذ يحدث عادةً أثناء الانطلاق السريع أو مدّ الساق فجأة للوصول للكرة.',
    causes6v6:
      'الانطلاقات المتكررة لمسافات قصيرة (سبرنت 15–20م) دون إحماء كافٍ، أو اللعب بعد جلوس طويل، أو تراكم الإجهاد خلال الأسبوع.',
    warningSigns: [
      'وخزة حادة أو شدّ مفاجئ في مؤخرة الفخذ أثناء الجري.',
      'تيبّس وألم عند ثني الركبة أو مدّ الساق للأمام.',
      'ضعف في دفع القدم عند المشي السريع.',
    ],
    safeFirstAid: [
      'توقّف عن اللعب فوراً واخرج من الملعب بهدوء.',
      'ضع كمادة باردة ملفوفة بقماش على موضع الألم لمدة 15 دقيقة.',
      'تجنّب الإطالة العنيفة أو التدليك القوي في الساعات الأولى.',
      'أرح الساق وتجنّب الجري أو التسديد حتى يهدأ الألم تماماً.',
    ],
    avoidActions: [
      'تجنّب محاولة «فكّ الشدّ» بإطالة قوية ومفاجئة في نفس اليوم.',
      'تجنّب العودة للجري السريع أو التسديد بمجرد خفّة الألم مؤقتاً.',
    ],
    seeDoctorNow: [
      'سماع أو الإحساس بفرقعة واضحة خلف الفخذ لحظة الإصابة.',
      'ظهور كدمة واسعة أو فجوة ملموسة في العضلة.',
      'ألم شديد يمنع المشي الطبيعي أو لا يتحسّن بعد عدة أيام من الراحة.',
    ],
    prevention: [
      'إحماء ديناميكي متدرج (جري خفيف ورفع ركب) قبل أي انطلاقة سريعة.',
      'احترام إشارة الإجهاد والنوم الجيد وعدم اللعب بمباريات متتالية دون استشفاء.',
      'شرب ماء كافٍ قبل المباراة والاهتمام بتقوية العضلات الخلفية بانتظام.',
    ],
    returnStages: [
      'المرحلة 1 — هدوء الألم: المشي الطبيعي والجلوس دون أي شدّ مزعج.',
      'المرحلة 2 — حركة لطيفة: ثني ومدّ خفيف دون مقاومة أو ألم.',
      'المرحلة 3 — جري متدرّج: جري خفيف ثم زيادة السرعة تدريجياً دون سبرنت كامل.',
      'المرحلة 4 — عودة كاملة: تجربة انطلاقات قصيرة وتمرير ثم العودة التدريجية للمباراة.',
    ],
    sourceRef: INJURY_TRUSTED_SOURCE,
    lastReviewed: INJURY_REVIEW_DATE,
  },
  {
    id: 'groin_strain',
    name: 'شد الفخذ الداخلي',
    shortLocation: 'الفخذ الداخلي (الأربية)',
    icon: '⚡',
    summary:
      'شدّ في العضلات الضامّة بالجزء الداخلي للفخذ، يرتبط كثيراً بالتمرير بباطن القدم والتسديد والانزلاق الجانبي.',
    causes6v6:
      'التسديد القوي المتكرر في ملاعب السداسي دون تسخين كافٍ، أو فتح الساق بشكل مفاجئ لاعتراض تمريرة أرضية سريعة.',
    warningSigns: [
      'ألم بالجزء الداخلي من الفخذ أو قرب منطقة الحوض عند ضمّ الساقين.',
      'انزعاج واضح عند التمرير بباطن القدم أو تغيير الاتجاه الجانبي.',
      'تيبّس في الصباح التالي للمباراة.',
    ],
    safeFirstAid: [
      'أوقف التسديد واللعب فوراً لتجنّب تفاقم الشدّ.',
      'ضع كمادة باردة ملفوفة بقماش على المنطقة المصابة 15 دقيقة.',
      'أرح الساق وتجنّب الحركات الجانبية الواسعة أو القرفصاء العميقة.',
    ],
    avoidActions: [
      'تجنّب التسديد أو التمرير الطويل بباطن القدم قبل اختفاء الألم.',
      'تجنّب فتح الساقين بزاوية واسعة لإطالة قسرية أثناء وجود ألم حاد.',
    ],
    seeDoctorNow: [
      'ألم حاد ومستمر في منطقة الأربية أو أسفل البطن.',
      'ظهور انتفاخ واضح أو كدمة كبيرة أو ألم عند السعال والحركة البسيطة.',
      'استمرار الألم لأكثر من أسبوع رغم الراحة.',
    ],
    prevention: [
      'إحماء تدريجي للحوض والفخذ الداخلي بحركات جانبية خفيفة قبل التسديد.',
      'عدم البدء بتسديدات بكامل القوة في أول دقائق الملعب.',
      'تقوية عضلات الجذع والحوض بانتظام لتحسين التوازن.',
    ],
    returnStages: [
      'المرحلة 1 — راحة: مشي يومي طبيعي بدون ألم عند ضمّ الساقين.',
      'المرحلة 2 — حركة جانبية خفيفة: خطوات جانبية بطيئة دون شدّ.',
      'المرحلة 3 — تمريرات قصيرة: تمرير خفيف بباطن القدم وجري متدرج.',
      'المرحلة 4 — تسديد تدريجي: رفع قوة التمرير والتسديد قبل خوض مباراة كاملة.',
    ],
    sourceRef: INJURY_TRUSTED_SOURCE,
    lastReviewed: INJURY_REVIEW_DATE,
  },
  {
    id: 'knee_injury',
    name: 'إصابة الركبة',
    shortLocation: 'الركبة',
    icon: '🛡️',
    summary:
      'إجهاد أو التواء في مفصل الركبة أو الأربطة المحيطة به نتيجة دوران الجسم والقدم ثابتة على الأرضية.',
    causes6v6:
      'ثبات الحذاء في العشب الصناعي أثناء الدوران السريع بالكرة، أو التحام مباشر على جانب الركبة، أو هبوط غير متوازن.',
    warningSigns: [
      'ألم داخل المفصل أو على جانبيه مع تورّم أو حرارة موضعية.',
      'شعور بأن الركبة «تخونك» أو لا تثبت عند الوقوف.',
      'صعوبة ثني الركبة بالكامل أو فردها.',
    ],
    safeFirstAid: [
      'أوقف اللعب فوراً ولا تضع وزناً زائداً على الركبة.',
      'استخدم كمادة باردة ملفوفة بقماش لمدة 15 دقيقة وارفع الساق.',
      'حافظ على الركبة في وضع مريح دون محاولة طقطقتها أو الضغط عليها.',
    ],
    avoidActions: [
      'تجنّب الدوران أو الثني القسري للركبة للتأكد من سلامتها.',
      'تجنّب الاستمرار باللعب مع إحساس بعدم ثبات المفصل أو تورّم.',
    ],
    seeDoctorNow: [
      'قفل الركبة (عدم القدرة على فردها أو ثنيها) أو عدم ثبات واضح.',
      'سماع صوت «طقطقة» داخل الركبة مع تورّم سريع خلال ساعات قليلة.',
      'عدم القدرة على الوقوف أو تحميل الوزن على الساق.',
    ],
    prevention: [
      'تجنّب الأحذية ذات المسامير الطويلة على العشب الصناعي لأنها تُثبّت القدم بقوة زائدة.',
      'تقوية عضلات الفخذ الأمامية والخلفية لحماية المفصل.',
      'الهبوط بركبتين مثنيتين قليلاً وتجنب الالتحامات المتهوّرة.',
    ],
    returnStages: [
      'المرحلة 1 — حماية واستقرار: اختفاء التورّم وثني وفرد مريح بدون ألم.',
      'المرحلة 2 — توازن وقوة خفيفة: ثبات على الساق ومشي سريع مريح.',
      'المرحلة 3 — جري مستقيم: جري خفيف دون دوران حاد أو التحام.',
      'المرحلة 4 — عودة تدريجية: تغيير اتجاه لطيف وتقسيمة بدون احتكاك قبل المباراة الكاملة.',
    ],
    sourceRef: INJURY_TRUSTED_SOURCE,
    lastReviewed: INJURY_REVIEW_DATE,
  },
  {
    id: 'leg_cramp',
    name: 'تشنج الساق',
    shortLocation: 'بطة الساق (السمانة)',
    icon: '💧',
    summary:
      'انقباض لا إرادي مؤقت ومفاجئ في عضلة بطة الساق أو القدم، شائع في نهاية المباريات السريعة والأجواء الحارة.',
    causes6v6:
      'نسق اللعب العالي في السداسي بدون توقف، وقلة شرب الماء قبل المباراة، أو اللعب بعد مجهود بدني طويل دون تعويض سوائل.',
    warningSigns: [
      'تصلّب مفاجئ ومؤلم في عضلة السمانة أو أسفل القدم.',
      'ثقل متكرر ووخز خفيف في الساقين قبل حدوث التشنج الكامل.',
    ],
    safeFirstAid: [
      'توقّف فوراً واجلس بأمان خارج خط الملعب.',
      'قم بإطالة لطيفة وبطيئة للعضلة (سحب مشط القدم نحوك بلطف دون عنف).',
      'اشرب ماءً بارداً بهدوء مع تدليك خفيف للعضلة حتى ترتخي.',
      'لا تعد للّعب فوراً إذا تكرر التشنج؛ خذ استراحة كافية.',
    ],
    avoidActions: [
      'تجنّب شدّ القدم بقوة عنيفة أثناء التشنج لتفادي تمزّق الألياف.',
      'تجنّب الجري السريع مباشرة بعد ارتخاء التشنج دون راحة وترطيب.',
    ],
    seeDoctorNow: [
      'استمرار الألم الحاد أو التورّم والاحمرار بعد زوال التشنج.',
      'تكرر التشنجات الشديدة بشكل متواصل رغم شرب الماء والراحة.',
      'الشعور بدوار شديد أو إعياء حراري عام.',
    ],
    prevention: [
      'شرب الماء بانتظام طوال اليوم قبل المباراة وليس قبل الصافرة بدقائق فقط.',
      'إحماء جيد وتبديلات دورية عادلة كل 7–10 دقائق في السداسي.',
      'تجنّب اللعب مباشرة بعد قلة نوم شديدة أو إجهاد بدني عالٍ.',
    ],
    returnStages: [
      'المرحلة 1 — إرخاء وتعويض: ارتخاء كامل للعضلة وشرب سوائل كافية.',
      'المرحلة 2 — مشي خفيف: التأكد من عدم وجود شدّ متبقٍ في اليوم التالي.',
      'المرحلة 3 — إحماء أطول: التركيز على الإطالة الحركية للساق قبل التمرين.',
      'المرحلة 4 — عودة طبيعية: اللعب بفترات متوازنة مع تبديلات منتظمة.',
    ],
    sourceRef: INJURY_TRUSTED_SOURCE,
    lastReviewed: INJURY_REVIEW_DATE,
  },
  {
    id: 'direct_bruise',
    name: 'الكدمات المباشرة',
    shortLocation: 'الفخذ أو الساق',
    icon: '💥',
    summary:
      'رضّة ناتجة عن اصطدام مباشر بركبة أو كرة قوية أو سقوط على أرضية الملعب، تسبب ألماً موضعياً وتغيّر لون الجلد أحياناً.',
    causes6v6:
      'الالتحامات القريبة في المساحات الضيقة، والتصدّي للتسديدات القريبة، أو السقوط على العشب الصناعي الخشن.',
    warningSigns: [
      'ألم موضعي واضح عند اللمس وتورّم خفيف في مكان الصدمة.',
      'ظهور احمرار أو ازرقاق تدريجي خلال اليوم التالي.',
      'تيبّس في العضلة عند محاولة الثني.',
    ],
    safeFirstAid: [
      'أرح الجزء المصاب وقيّم شدة الألم خارج الملعب.',
      'ضع كمادة باردة ملفوفة بقماش لمدة 15 دقيقة لتخفيف التورّم.',
      'تجنّب التدليك القوي أو الحرارة المباشرة على الكدمة الحديثة.',
    ],
    avoidActions: [
      'تجنّب فرك أو تدليك موضع الكدمة بقوة في أول يومين.',
      'تجنّب وضع الماء الساخن على التورّم الحديث.',
    ],
    seeDoctorNow: [
      'ألم عظمي حاد ومحدّد جداً يشتبه معه بكسر أو شرخ.',
      'تورّم كبير وصلب يتزايد بسرعة أو صعوبة في تحريك المفصل المجاور.',
      'خدر أو تنميل في الطرف المصاب أو إصابة قريبة من العين أو الأضلاع.',
    ],
    prevention: [
      'ارتداء واقيات الساق (الشين غارد) حتى في مباريات السداسي الودية.',
      'التحكم بسرعة الدخول في الكرات المشتركة واللعب النظيف.',
      'حماية الجسم بالتوازن السليم عند الهبوط.',
    ],
    returnStages: [
      'المرحلة 1 — تبريد وراحة: زوال التورّم والألم عند الحركة اليومية.',
      'المرحلة 2 — استعادة المدى: ثني ومدّ العضلة المصابة براحة تامة.',
      'المرحلة 3 — جري خفيف: حركة وتمرير بدون احتكاك مباشر.',
      'المرحلة 4 — عودة للمباراة: استخدام واقي الساق والعودة للعب الكامل عند غياب الألم.',
    ],
    sourceRef: INJURY_TRUSTED_SOURCE,
    lastReviewed: INJURY_REVIEW_DATE,
  },
  {
    id: 'shin_splints',
    name: 'التهاب الساق (قصبة الساق)',
    shortLocation: 'مقدمة الساق',
    icon: '🦴',
    summary:
      'ألم وإجهاد على طول الحافة الأمامية أو الداخلية لعظمة الساق نتيجة تكرار الصدمات على أرضيات صلبة.',
    causes6v6:
      'اللعب المتكرر على أرضيات سداسي صلبة أو عشب صناعي متهالك، أو ارتداء حذاء بنعل رقيق، أو زيادة عدد المباريات فجأة.',
    warningSigns: [
      'ألم نابض أو مزعج على طول قصبة الساق يبدأ في بداية اللعب أو بعده.',
      'حساسية وألم عند الضغط بالأصابع على الحافة الداخلية للساق.',
    ],
    safeFirstAid: [
      'خفّف حجم الجري وخذ راحة من الأرضيات الصلبة لعدة أيام.',
      'ضع كمادة باردة ملفوفة بقماش على الساق لمدة 15 دقيقة بعد النشاط.',
      'راجع حالة حذاء اللعب وبطانته قبل العودة للملعب.',
    ],
    avoidActions: [
      'تجنّب تجاهل ألم قصبة الساق المتصاعد واللعب عدة أيام متتالية.',
      'تجنّب اللعب بأحذية مستهلكة النعل على ملاعب صلبة.',
    ],
    seeDoctorNow: [
      'ألم حاد ومتركّز في نقطة صغيرة ومحددة جداً على العظمة.',
      'استمرار الألم أثناء المشي العادي أو حتى أثناء الراحة والنوم.',
      'ظهور تورّم واضح فوق عظمة الساق.',
    ],
    prevention: [
      'استخدام حذاء سداسي ببطانة ممتصة للصدمات ومناسب للأرضية.',
      'زيادة عدد المباريات تدريجياً وعدم القفز من انقطاع طويل لـ 4 مباريات أسبوعياً.',
      'إحماء عضلات السمانة والقدم جيداً قبل اللعب.',
    ],
    returnStages: [
      'المرحلة 1 — راحة من الصدمات: المشي اليومي بدون ألم نهائياً.',
      'المرحلة 2 — نشاط لطيف: حركة خفيفة وتمارين توازن دون قفز متكرر.',
      'المرحلة 3 — جري قصير: دقائق قليلة على أرضية جيدة ومراقبة الساق بعد اللعب.',
      'المرحلة 4 — عودة منتظمة: تقليل عدد المباريات الأسبوعية ثم زيادتها بالتدريج.',
    ],
    sourceRef: INJURY_TRUSTED_SOURCE,
    lastReviewed: INJURY_REVIEW_DATE,
  },
  {
    id: 'gk_fingers',
    name: 'أصابع الحارس',
    shortLocation: 'الأصابع واليد',
    icon: '🧤',
    summary:
      'التواء أو رضّة في مفاصل الأصابع نتيجة ارتطام كرة سريعة بطرف الأصابع أثناء التصدّي في المسافات القريبة.',
    causes6v6:
      'التسديدات القوية من مسافات قصيرة جداً في ملاعب السداسي، أو محاولة صدّ الكرة بأصابع مفرودة تماماً دون قفازات مناسبة.',
    warningSigns: [
      'ألم فوري وتورّم حول مفصل الإصبع.',
      'صعوبة ثني الإصبع أو الإمساك بالكرة.',
      'احمرار أو كدمة حول المفصل.',
    ],
    safeFirstAid: [
      'أوقف التصدّي فوراً وانزع القفاز وأي خاتم أو ساعة بهدوء قبل التورّم.',
      'ضع كمادة باردة ملفوفة بقماش لمدة 10–15 دقيقة وارفع اليد.',
      'لا تحاول شدّ أو «سحب» الإصبع بقوة لإرجاعه.',
    ],
    avoidActions: [
      'تجنّب سحب الإصبع أو محاولة تقويمه يدوياً بأي شكل.',
      'تجنّب الاستمرار في التصدّي لتسديدات قوية قبل زوال التورّم والألم.',
    ],
    seeDoctorNow: [
      'وجود اعوجاج واضح في شكل الإصبع أو عدم القدرة على تحريكه.',
      'تورّم شديد وسريع أو ألم حاد جداً مع تغيّر لون طرف الإصبع.',
      'جرح مفتوح فوق المفصل أو فقدان الإحساس.',
    ],
    prevention: [
      'ارتداء قفازات حارس مرمى مقاسها مناسب (يفضّل بدعامة أصابع إن وُجدت).',
      'إحماء المعصم والأصابع قبل المباراة، وتوجيه الكرة براحة اليد والذراعين لا بأطراف الأصابع.',
      'استقبال التسديدات القريبة جداً بجسم متوازن وزاوية إغلاق صحيحة.',
    ],
    returnStages: [
      'المرحلة 1 — حماية وراحة: اختفاء التورّم والقدرة على ثني وفرد الإصبع بدون ألم.',
      'المرحلة 2 — حركة خفيفة: تمارين قبض وفتح لينة لليد بدون كرة.',
      'المرحلة 3 — مسك كرات خفيفة: تمرير والتقاط كرات بطيئة بالقفازات.',
      'المرحلة 4 — عودة للحراسة: صدّ تسديدات متوسطة ثم قوية تدريجياً.',
    ],
    sourceRef: INJURY_TRUSTED_SOURCE,
    lastReviewed: INJURY_REVIEW_DATE,
  },
  {
    id: 'head_impact',
    name: 'ضربة على الرأس',
    shortLocation: 'الرأس',
    icon: '🧠',
    summary:
      'ارتطام مباشر للرأس بالكرة القوية أو برأس لاعب آخر أو بالأرض، ويتطلب حذراً عالياً وخروجاً فورياً للتقييم.',
    causes6v6:
      'الكرات العالية المشتركة في المساحات الصغيرة، أو السقوط على الأرضية، أو كرة قريبة قوية تصيب الوجه أو الرأس.',
    warningSigns: [
      'دوار أو تشوّش في الرؤية أو إحساس بعدم التوازن.',
      'صداع مفاجئ أو بطء في الاستجابة والتركيز.',
      'غثيان أو حساسية زائدة للضوء أو الصوت.',
    ],
    safeFirstAid: [
      'أخرج اللاعب من الملعب فوراً دون استثناء — «عند الشك، اخرج فوراً».',
      'اجلسه في مكان هادئ ومريح وتابع وعيه وكلامه وتوازنه باستمرار.',
      'لا تتركه وحيداً ولا تسمح له بالعودة للّعب في نفس اليوم مطلقاً.',
    ],
    avoidActions: [
      'تجنّب السماح للاعب بالعودة للملعب في نفس اليوم حتى لو شعر بتحسّن مؤقت.',
      'تجنّب ترك المصاب يغادر الملعب وحده أو يقود السيارة بعد ضربة رأس.',
    ],
    seeDoctorNow: [
      'فقدان الوعي ولو لثانية واحدة، أو نسيان ما حدث قبل أو بعد الضربة.',
      'صداع شديد يتزايد، تقيّؤ، تشوّش ذهني، تلعثم، أو ضعف بأحد الأطراف.',
      'نزيف أو خروج سائل من الأنف أو الأذن، أو نعاس غير طبيعي (توجّه للطوارئ فوراً).',
    ],
    prevention: [
      'تجنّب القفز العشوائي بالكوع المرفوع أو الالتحام الرأسي المتهوّر في السداسي.',
      'اللعب الأرضي السريع (أساس كرة السداسي) يقلّل الصدامات الهوائية.',
      'إيقاف اللعب فوراً من الجميع عند سقوط أي لاعب ممسكاً برأسه.',
    ],
    returnStages: [
      'المرحلة 1 — راحة وتقييم طبي: عدم العودة للّعب إلا بعد التأكد الطبي واختفاء الأعراض تماماً.',
      'المرحلة 2 — نشاط يومي هادئ: مشي خفيف فقط دون أي صداع أو دوار.',
      'المرحلة 3 — حركة فردية خفيفة: جري هادئ بدون ضربات رأسية وبدون احتكاك.',
      'المرحلة 4 — عودة تدريجية آمنة: موافقة طبية ثم مشاركة تدريجية عند الاطمئنان الكامل.',
    ],
    sourceRef: INJURY_TRUSTED_SOURCE,
    lastReviewed: INJURY_REVIEW_DATE,
  },
];

const INJURIES_EN_BY_ID: Record<
  string,
  Pick<
    InjuryGuide,
    | 'name'
    | 'shortLocation'
    | 'summary'
    | 'causes6v6'
    | 'warningSigns'
    | 'safeFirstAid'
    | 'avoidActions'
    | 'seeDoctorNow'
    | 'prevention'
    | 'returnStages'
  >
> = {
  ankle_sprain: {
    name: 'Ankle Sprain',
    shortLocation: 'Ankle',
    summary:
      'Sudden stretching or tearing of the ligaments supporting the ankle joint, typically when the foot rolls inward during running or landing.',
    causes6v6:
      'Quick stops and sharp direction cuts on artificial turf, side-on duels in tight spaces, or footwear lacking lateral grip for 6v6 surfaces.',
    warningSigns: [
      'Immediate pain along the outer or inner side of the ankle.',
      'Gradual swelling or bruising around the joint within hours.',
      'Difficulty bearing weight on the foot or feeling joint instability.',
    ],
    safeFirstAid: [
      'Stop playing immediately — do not "test" the ankle by jogging.',
      'Rest the foot and apply a cloth-wrapped cold pack for 15 minutes with breaks.',
      'Elevate the leg above heart level while resting to limit swelling.',
      'Apply a gentle elastic wrap for light support without cutting off circulation.',
    ],
    avoidActions: [
      'Do not play through the pain or force weight onto the ankle.',
      'Avoid hot packs or deep massage during the first 48 hours.',
      'Do not wrap too tightly if toes feel numb, tingly, or cold.',
    ],
    seeDoctorNow: [
      'Inability to bear weight or take 4 steps on the foot at all.',
      'Hearing or feeling a loud pop at impact, or visible joint deformity.',
      'Rapid severe swelling, tenderness directly over the ankle bone, or numbness.',
    ],
    prevention: [
      'Wear 6v6 Turf (TF) shoes with solid lateral support instead of long studs.',
      'Warm up the ankle with circles and single-leg balance before kickoff.',
      'Strengthen lower-leg stabilizer muscles and avoid playing under heavy fatigue.',
    ],
    returnStages: [
      'Stage 1 — Rest & Protection: Normal daily walking with zero limp and resolved swelling.',
      'Stage 2 — Mobility & Balance: Pain-free ankle range-of-motion and single-leg stability.',
      'Stage 3 — Jogging & Passing: Straight-line jogging, short passes, then gradual cuts.',
      'Stage 4 — Return to 6v6: Limited friendly minutes before full-intensity matches.',
    ],
  },
  hamstring_strain: {
    name: 'Hamstring Strain',
    shortLocation: 'Back of Thigh',
    summary:
      'Strain or overstretch of the muscles at the back of the thigh, commonly during explosive sprints or reaching suddenly for a ball.',
    causes6v6:
      'Repeated 15–20m sprints without proper warm-up, playing straight after long sitting, or accumulated fatigue across the week.',
    warningSigns: [
      'Sharp twinge or sudden pull in the back of the thigh while sprinting.',
      'Stiffness and pain when bending the knee or straightening the leg forward.',
      'Weakness pushing off the ground during brisk walking.',
    ],
    safeFirstAid: [
      'Stop playing immediately and walk calmly off the pitch.',
      'Apply a cloth-wrapped cold pack over the tender spot for 15 minutes.',
      'Avoid aggressive stretching or hard massage in the first hours.',
      'Rest the leg and avoid sprinting or shooting until pain subsides.',
    ],
    avoidActions: [
      'Do not try to "stretch out" an acute strain forcefully the same day.',
      'Do not rush back to full sprints just because mild pain settles briefly.',
    ],
    seeDoctorNow: [
      'Audible or felt pop/snap at the back of the thigh at onset.',
      'Widespread bruising or a palpable gap/dent in the muscle.',
      'Severe pain preventing normal walking or no improvement after several days of rest.',
    ],
    prevention: [
      'Gradual dynamic warm-up (light jog, high knees, leg swings) before any sprint.',
      'Respect fatigue signals, prioritize sleep, and avoid back-to-back matches without recovery.',
      'Stay well hydrated and train hamstring strength regularly.',
    ],
    returnStages: [
      'Stage 1 — Pain Calming: Normal walking and sitting without pulling pain.',
      'Stage 2 — Gentle Mobility: Pain-free knee flexion/extension without resistance.',
      'Stage 3 — Progressive Running: Light jogging building speed gradually below max sprint.',
      'Stage 4 — Full Return: Short controlled sprints and passing before match play.',
    ],
  },
  groin_strain: {
    name: 'Groin / Adductor Strain',
    shortLocation: 'Inner Thigh (Groin)',
    summary:
      'Strain in the adductor muscles along the inner thigh, closely linked to side-foot passes, shooting, and wide lateral lunges.',
    causes6v6:
      'Hard shots on a tight 6v6 pitch without gradual warming up, or lunging wide to intercept a fast ground pass.',
    warningSigns: [
      'Pain in the inner thigh or near the pelvis when squeezing the legs together.',
      'Noticeable discomfort during side-foot passing or lateral direction changes.',
      'Morning stiffness the day after a match.',
    ],
    safeFirstAid: [
      'Stop shooting and playing right away to avoid worsening the tear.',
      'Apply a cloth-wrapped cold pack for 15 minutes over the tender area.',
      'Rest the leg and avoid wide lateral steps or deep squats.',
    ],
    avoidActions: [
      'Avoid long passes or hard side-foot shots before pain completely clears.',
      'Avoid forcing wide splits/stretches while sharp pain is present.',
    ],
    seeDoctorNow: [
      'Sharp persistent pain in the groin or lower abdomen.',
      'Visible swelling, large bruising, or pain when coughing or moving lightly.',
      'Pain lasting longer than a week despite rest.',
    ],
    prevention: [
      'Warm up hips and inner thighs with light lateral steps before shooting.',
      'Avoid blasting full-power shots in the opening 5 minutes.',
      'Strengthen core and hip stabilizers consistently for better balance.',
    ],
    returnStages: [
      'Stage 1 — Rest: Daily walking pain-free when bringing legs together.',
      'Stage 2 — Light Lateral Motion: Slow side-steps without pulling.',
      'Stage 3 — Short Passes: Easy inside-foot passes and gradual jogging.',
      'Stage 4 — Progressive Shooting: Gradually increase pass/shot power before a full game.',
    ],
  },
  knee_injury: {
    name: 'Knee Sprain / Injury',
    shortLocation: 'Knee',
    summary:
      'Stress or twist of the knee joint or supporting ligaments when the body rotates while the foot stays planted.',
    causes6v6:
      'Studs locking into synthetic turf during sharp turns on the ball, direct contact on the side of the knee, or awkward landings.',
    warningSigns: [
      'Pain inside or along the sides of the knee with swelling or warmth.',
      'A sensation that the knee "gives way" or feels unstable when standing.',
      'Difficulty fully bending or straightening the knee.',
    ],
    safeFirstAid: [
      'Stop playing immediately and avoid excess weight on the knee.',
      'Apply a cloth-wrapped cold pack for 15 minutes and elevate the leg.',
      'Keep the knee in a comfortable position without forcing pops or bends.',
    ],
    avoidActions: [
      'Do not twist or force the knee to bend/straighten to test it.',
      'Do not keep playing if the joint feels unstable or visibly swollen.',
    ],
    seeDoctorNow: [
      'Locked knee (unable to bend or extend fully) or clear instability.',
      'Hearing an internal "pop" followed by rapid swelling within hours.',
      'Inability to stand or bear weight on that leg.',
    ],
    prevention: [
      'Avoid long blade/FG studs on artificial turf so your foot does not lock.',
      'Strengthen quadriceps and hamstrings to protect the joint.',
      'Land with slightly bent knees and avoid reckless side tackles.',
    ],
    returnStages: [
      'Stage 1 — Protection & Stability: Swelling gone with comfortable full flexion/extension.',
      'Stage 2 — Balance & Light Strength: Stable single-leg stance and comfortable brisk walking.',
      'Stage 3 — Straight-Line Jogging: Light runs without sharp twists or contact.',
      'Stage 4 — Gradual Return: Gentle cuts and non-contact scrimmage before full matches.',
    ],
  },
  leg_cramp: {
    name: 'Leg Muscle Cramp',
    shortLocation: 'Calf / Foot',
    summary:
      'Temporary involuntary tightening of the calf or foot muscle, common late in high-tempo matches and warm weather.',
    causes6v6:
      'Relentless high pace in 6v6 with few pauses, insufficient hydration earlier in the day, or fatigue without electrolyte/fluid replacement.',
    warningSigns: [
      'Sudden painful hardening or knotting in the calf or arch of the foot.',
      'Repeated heaviness or light twitching before a full cramp hits.',
    ],
    safeFirstAid: [
      'Stop immediately and sit safely off the pitch touchline.',
      'Gently and slowly stretch the muscle (pull toes softly toward you without jerking).',
      'Sip cool water calmly and lightly massage the muscle until it relaxes.',
      'Do not rush right back on if cramping repeats — take proper rest.',
    ],
    avoidActions: [
      'Never yank the foot violently during a cramp (risks fiber tearing).',
      'Avoid sprinting immediately after release without rest and hydration.',
    ],
    seeDoctorNow: [
      'Severe pain, swelling, or redness remaining after the cramp resolves.',
      'Frequent severe cramps despite hydration and adequate rest.',
      'Dizziness, confusion, or signs of heat exhaustion.',
    ],
    prevention: [
      'Hydrate steadily throughout the day before kickoff — not just 5 minutes prior.',
      'Warm up properly and rotate fairly every 7–10 minutes in 6v6.',
      'Avoid intense matches after severe sleep deprivation or heavy exhaustion.',
    ],
    returnStages: [
      'Stage 1 — Release & Rehydrate: Complete muscle relaxation and fluid intake.',
      'Stage 2 — Light Walk: Confirm zero lingering soreness the next day.',
      'Stage 3 — Extended Warm-Up: Focus on dynamic calf/foot mobility pre-session.',
      'Stage 4 — Normal Play: Balanced shifts with regular substitutions.',
    ],
  },
  direct_bruise: {
    name: 'Direct Contusion (Bruise)',
    shortLocation: 'Thigh or Shin',
    summary:
      'Impact bruise from a collision with a knee, fast shot, or fall on the turf, causing localized soreness and occasional skin discoloration.',
    causes6v6:
      'Close-quarters 50/50 duels, blocking shots from point-blank range, or landing on rough artificial turf.',
    warningSigns: [
      'Clear localized pain when pressed and mild swelling at the impact site.',
      'Gradual redness or purple/blue bruising over the next 24 hours.',
      'Stiffness when trying to bend the impacted muscle.',
    ],
    safeFirstAid: [
      'Rest the bruised area and evaluate pain levels off the pitch.',
      'Apply a cloth-wrapped cold pack for 15 minutes to limit swelling.',
      'Avoid hard massage or direct heat on a fresh impact bruise.',
    ],
    avoidActions: [
      'Do not rub or aggressively knead a fresh contusion for the first 48 hours.',
      'Avoid hot water/compresses on recent swelling.',
    ],
    seeDoctorNow: [
      'Sharp focal bone pain raising suspicion of a fracture or crack.',
      'Large, firm, rapidly expanding swelling or difficulty moving nearby joints.',
      'Numbness/tingling in the limb or impacts near the eyes or ribs.',
    ],
    prevention: [
      'Wear shin guards even during friendly 6v6 sessions.',
      'Control entry speed into 50/50 challenges and play cleanly.',
      'Keep balanced posture during challenges and landings.',
    ],
    returnStages: [
      'Stage 1 — Cool & Rest: Swelling settled and daily walking pain-free.',
      'Stage 2 — Range Recovery: Full comfortable bending and straightening of the muscle.',
      'Stage 3 — Light Jog: Easy movement and passing without direct contact.',
      'Stage 4 — Match Return: Wear protective gear and return fully once pain-free.',
    ],
  },
  shin_splints: {
    name: 'Shin Splints',
    shortLocation: 'Front / Inner Shin',
    summary:
      'Ache and overload stress along the front or inner edge of the shin bone from repeated impact on firm pitches.',
    causes6v6:
      'Frequent games on hard turf or worn-out surfaces, thin-soled shoes, or a sudden jump in weekly matches.',
    warningSigns: [
      'Throbbing or nagging ache along the shin at the start or end of play.',
      'Tenderness when pressing fingers along the inner edge of the shin bone.',
    ],
    safeFirstAid: [
      'Cut back running volume and rest from hard surfaces for several days.',
      'Apply a cloth-wrapped cold pack along the shin for 15 minutes post-activity.',
      'Inspect shoe cushioning and insoles before returning to play.',
    ],
    avoidActions: [
      'Do not ignore escalating shin pain across consecutive match days.',
      'Avoid playing in worn-out thin soles on hard artificial courts.',
    ],
    seeDoctorNow: [
      'Sharp pinpoint pain concentrated in one small spot directly on the bone.',
      'Pain persisting during normal walking or even at rest / night.',
      'Visible localized swelling over the shin bone.',
    ],
    prevention: [
      'Use cushioned Turf (TF) footwear suited to the playing surface.',
      'Build weekly match load gradually instead of jumping straight to 4 games/week.',
      'Warm up calves and foot arches thoroughly before kickoff.',
    ],
    returnStages: [
      'Stage 1 — Impact Rest: Completely pain-free everyday walking.',
      'Stage 2 — Low-Impact Motion: Light mobility and balance without repeated jumping.',
      'Stage 3 — Short Jog: Brief session on good turf, checking shin response afterward.',
      'Stage 4 — Gradual Schedule: Start with fewer weekly matches and scale slowly.',
    ],
  },
  gk_fingers: {
    name: 'Goalkeeper Finger Sprain',
    shortLocation: 'Fingers & Hand',
    summary:
      'Joint sprain or jam in the finger knuckles caused by a fast close-range shot striking the fingertips while parrying.',
    causes6v6:
      'Powerful shots from close 6v6 range or reaching with fully stiff fingertips without proper goalkeeper gloves.',
    warningSigns: [
      'Immediate pain and swelling around a finger joint.',
      'Difficulty bending the finger or gripping the ball.',
      'Redness or bruising around the knuckle.',
    ],
    safeFirstAid: [
      'Stop shot-stopping immediately and gently remove glove, rings, or watch before swelling sets.',
      'Apply a cloth-wrapped cold pack for 10–15 minutes and elevate the hand.',
      'Never pull or yank the finger forcefully to "pop" it back.',
    ],
    avoidActions: [
      'Never pull, twist, or try to realign a finger manually.',
      'Avoid facing hard shots before swelling and pain have resolved.',
    ],
    seeDoctorNow: [
      'Visible crooked deformity or total inability to move the finger.',
      'Rapid severe swelling, intense pain, or color change at the fingertip.',
      'An open cut over the joint or loss of sensation.',
    ],
    prevention: [
      'Wear properly sized goalkeeper gloves (finger-save spines help if available).',
      'Warm up wrists and fingers pre-match; parry shots with palms/forearms rather than fingertips.',
      'Meet close shots with balanced body shape and tight angle closure.',
    ],
    returnStages: [
      'Stage 1 — Protect & Rest: Swelling gone with pain-free full finger bend/extension.',
      'Stage 2 — Gentle Motion: Soft open-and-close hand exercises without a ball.',
      'Stage 3 — Light Handling: Catching slow passes wearing gloves.',
      'Stage 4 — Return in Goal: Gradually progress from medium to full-power shots.',
    ],
  },
  head_impact: {
    name: 'Head Impact / Concussion Risk',
    shortLocation: 'Head',
    summary:
      'Direct impact to the head from a hard shot, head-to-head clash, or fall onto the turf — requires high caution and immediate removal.',
    causes6v6:
      'Aerial 50/50 challenges in tight spaces, awkward falls, or close-range shots striking the head or face.',
    warningSigns: [
      'Dizziness, blurred vision, or feeling off-balance.',
      'Sudden headache, slow reaction, or trouble concentrating.',
      'Nausea or unusual sensitivity to light or noise.',
    ],
    safeFirstAid: [
      'Remove the player immediately with no exceptions — "When in doubt, sit them out."',
      'Seat them in a quiet spot and continuously monitor alertness, speech, and balance.',
      'Never leave them alone and never allow same-day return to play.',
    ],
    avoidActions: [
      'Never let a player return to the pitch the same day, even if they feel better briefly.',
      'Never let an affected player leave alone or drive after a head impact.',
    ],
    seeDoctorNow: [
      'Loss of consciousness even for one second, or memory gaps before/after impact.',
      'Worsening severe headache, vomiting, confusion, slurred speech, or limb weakness.',
      'Bleeding/fluid from nose or ears, or unusual drowsiness (seek emergency care immediately).',
    ],
    prevention: [
      'Avoid reckless jumping with raised elbows or wild aerial clashes in 6v6.',
      'Fast ground passing (the core of 6v6) reduces high aerial collisions.',
      'Stop play immediately whenever any player goes down holding their head.',
    ],
    returnStages: [
      'Stage 1 — Rest & Medical Clearance: Zero return until medically cleared and symptom-free.',
      'Stage 2 — Calm Daily Activity: Light walking only with zero headache or dizziness.',
      'Stage 3 — Light Solo Motion: Easy jogging with zero heading and zero contact.',
      'Stage 4 — Safe Gradual Return: Medical sign-off followed by progressive re-entry.',
    ],
  },
};

export function localizeInjuryGuide(item: InjuryGuide, lang: AppLang = 'ar'): InjuryGuide {
  if (lang !== 'en') return item;
  const tr = INJURIES_EN_BY_ID[item.id];
  if (!tr) return item;
  return {
    ...item,
    ...tr,
    sourceRef: INJURY_TRUSTED_SOURCE_EN,
  };
}

export function getInjuryByIdOrName(query: string): InjuryGuide | undefined {
  const q = String(query || '').trim();
  if (!q) return undefined;
  const qLower = q.toLowerCase();
  return INJURIES_LIBRARY_9.find((item) => {
    const enItem = INJURIES_EN_BY_ID[item.id];
    return (
      item.id === q ||
      item.name === q ||
      item.name.includes(q) ||
      q.includes(item.name) ||
      (enItem && (enItem.name.toLowerCase() === qLower || enItem.name.toLowerCase().includes(qLower)))
    );
  });
}

export function renderInjuryDetailHtml(item: InjuryGuide, lang: AppLang = getLang()): string {
  const en = lang === 'en';
  const base = INJURIES_LIBRARY_9.find((x) => x.id === item.id) || item;
  const view = localizeInjuryGuide(item, lang);
  const disclaimer = en ? INJURY_DISCLAIMER_EN : INJURY_DISCLAIMER_AR;

  const renderList = (rows: string[]) =>
    `<ul style="margin:6px 0 0 0;padding-inline-start:18px;display:flex;flex-direction:column;gap:4px;font-size:0.8rem;line-height:1.55;">${rows
      .map((r) => `<li>${escapeHtml(r)}</li>`)
      .join('')}</ul>`;

  return `
    <div style="display:flex;flex-direction:column;gap:10px;">
      <div class="row between" style="align-items:center;border-bottom:1px solid var(--border);padding-bottom:8px;">
        <div class="row" style="gap:8px;align-items:center;">
          <span style="font-size:1.5rem;" aria-hidden="true">${escapeHtml(view.icon)}</span>
          <div>
            <h3 style="margin:0;color:var(--primary);font-size:1.05rem;">${escapeHtml(view.name)}</h3>
            <div class="muted" style="font-size:0.74rem;">${en ? 'Common area:' : 'الموضع الشائع:'} ${escapeHtml(view.shortLocation)}</div>
          </div>
        </div>
      </div>

      <div class="item-box" style="margin:0;">
        <strong style="color:#fef9c3;">${en ? '1. Simple Overview' : '1. وصف مبسّط'}</strong>
        <p style="margin-top:4px;font-size:0.8rem;line-height:1.6;color:#e4e4e7;">${escapeHtml(view.summary)}</p>
      </div>

      <div class="item-box" style="margin:0;">
        <strong style="color:#fef9c3;">${en ? '2. Common 6v6 Causes' : '2. الأسباب الشائعة في ملاعب السداسي (6v6)'}</strong>
        <p style="margin-top:4px;font-size:0.8rem;line-height:1.6;color:#e4e4e7;">${escapeHtml(view.causes6v6)}</p>
      </div>

      <div class="item-box" style="margin:0;">
        <strong style="color:#fde68a;">${en ? '3. Warning Signs' : '3. الأعراض التحذيرية'}</strong>
        ${renderList(view.warningSigns)}
      </div>

      <div class="item-box" style="margin:0;border-color:rgba(34,197,94,0.32);">
        <strong style="color:#86efac;">${en ? '4. Safe First Aid (No Medications/Dosages)' : '4. الإسعاف الأولي الآمن (بدون أدوية أو جرعات)'}</strong>
        ${renderList(view.safeFirstAid)}
      </div>

      <div class="item-box" style="margin:0;border-color:rgba(245,158,11,0.38);background:rgba(245,158,11,0.06);">
        <strong style="color:#fcd34d;">${en ? '⛔ What to Avoid & When to Stop Playing' : '⛔ ما يجب تجنّبه ومتى تتوقف عن اللعب'}</strong>
        ${renderList(view.avoidActions)}
      </div>

      <div class="alert-danger" style="margin:0;border-width:1.5px;border-color:rgba(244,63,94,0.75);background:rgba(244,63,94,0.16);">
        <strong style="color:#fda4af;font-size:0.88rem;">${en ? '🚨 5. When to See a Doctor Immediately' : '🚨 5. متى تراجع الطبيب فوراً'}</strong>
        ${renderList(view.seeDoctorNow)}
      </div>

      <div class="item-box" style="margin:0;">
        <strong style="color:#93c5fd;">${en ? '6. Pre-Match & In-Game Prevention' : '6. الوقاية قبل وأثناء المباراة'}</strong>
        ${renderList(view.prevention)}
      </div>

      <div class="item-box" style="margin:0;border-color:rgba(250,204,21,0.3);">
        <strong style="color:var(--primary);">${en ? '7. Gradual Return-to-Play Stages' : '7. مراحل العودة التدريجية للّعب'}</strong>
        ${renderList(view.returnStages)}
      </div>

      <div class="item-box" style="margin:0;padding:8px 10px;font-size:0.71rem;color:#cbd5e1;">
        <div><strong>📚 ${en ? 'Reference:' : 'المرجع التوعوي:'}</strong> ${escapeHtml(view.sourceRef)}</div>
        <div class="muted" style="font-size:0.69rem;margin-top:2px;">${en ? 'Last reviewed:' : 'آخر مراجعة توعوية:'} ${escapeHtml(view.lastReviewed)}</div>
      </div>

      <div class="muted" style="font-size:0.72rem;text-align:center;padding:4px 0;">
        ${escapeHtml(disclaimer)}
      </div>

      <button type="button" id="btnLogThisInjury" data-inj-name="${escapeHtml(base.name)}" data-inj-loc="${escapeHtml(view.shortLocation)}" class="btn-primary" style="width:100%;">
        📝 ${en ? 'Log This Injury to My Private Log' : 'سجّل هذه الإصابة في سجلي الخاص'}
      </button>
    </div>
  `;
}

export interface InjuryLogRow {
  type?: string;
  location?: string;
  severity?: string;
  date?: string;
  expectedReturn?: string;
  playerId?: string;
  ownerUid?: string;
}

export interface InjuryMountHooks {
  getInjuries: () => InjuryLogRow[];
  getPlayers: () => Array<Record<string, unknown>>;
  getCurrentUser: () => Record<string, unknown> | null;
  isCaptain: () => boolean;
  onRecoverAvailable?: () => void | Promise<void>;
}

class MaydanInjuryLibraryUI {
  private hooks: InjuryMountHooks | null = null;
  private bound = false;
  private activeGuideId: string | null = null;

  mount(hooks: InjuryMountHooks): void {
    this.hooks = hooks;
    this.render();
    if (!this.bound) {
      this.bound = true;
      const closeBtn = document.getElementById('closeInjModal');
      if (closeBtn) {
        closeBtn.addEventListener('click', () => {
          this.activeGuideId = null;
          document.getElementById('injModal')?.classList.add('hidden');
        });
      }
      const modalBg = document.getElementById('injModal');
      if (modalBg) {
        modalBg.addEventListener('click', (e) => {
          if (e.target === modalBg) {
            this.activeGuideId = null;
            modalBg.classList.add('hidden');
          }
        });
      }
      if (typeof window !== 'undefined') {
        window.addEventListener(LANG_CHANGED_EVENT, () => {
          if (!this.hooks) return;
          this.render();
          const modalEl = document.getElementById('injModal');
          if (this.activeGuideId && modalEl && !modalEl.classList.contains('hidden')) {
            this.openGuide(this.activeGuideId);
          }
        });
      }
    }
  }

  openGuide(idOrName: string): void {
    const lang = getLang();
    const baseItem = getInjuryByIdOrName(idOrName) || INJURIES_LIBRARY_9[0];
    const locItem = localizeInjuryGuide(baseItem, lang);
    this.activeGuideId = baseItem.id;
    const contentEl = document.getElementById('injModalContent');
    const modalEl = document.getElementById('injModal');
    if (!contentEl || !modalEl) return;

    contentEl.innerHTML = renderInjuryDetailHtml(baseItem, lang);
    modalEl.classList.remove('hidden');

    const logBtn = document.getElementById('btnLogThisInjury');
    if (logBtn) {
      logBtn.addEventListener('click', () => {
        const injTypeEl = document.getElementById('injType') as HTMLSelectElement | null;
        const injLocEl = document.getElementById('injLoc') as HTMLInputElement | null;
        const injDateEl = document.getElementById('injDate') as HTMLInputElement | null;
        if (injTypeEl) injTypeEl.value = baseItem.name;
        if (injLocEl && !injLocEl.value.trim()) injLocEl.value = locItem.shortLocation;
        if (injDateEl && !injDateEl.value) injDateEl.value = new Date().toISOString().slice(0, 10);
        this.activeGuideId = null;
        modalEl.classList.add('hidden');
        document.getElementById('injForm')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        injLocEl?.focus();
      });
    }
  }

  render(): void {
    if (!this.hooks) return;
    const lang = getLang();
    const en = lang === 'en';
    const user = this.hooks.getCurrentUser();
    const isCaptain = this.hooks.isCaptain();
    const players = this.hooks.getPlayers();
    const allInjuries = this.hooks.getInjuries();

    const typeSel = document.getElementById('injType') as HTMLSelectElement | null;
    if (typeSel) {
      const prev = typeSel.value;
      typeSel.innerHTML = INJURIES_LIBRARY_9.map((i) => {
        const loc = localizeInjuryGuide(i, lang);
        return `<option value="${escapeHtml(i.name)}">${escapeHtml(loc.name)}</option>`;
      }).join('');
      if (prev) typeSel.value = prev;
    }

    const grid = document.getElementById('injLibGrid');
    if (grid) {
      grid.innerHTML = INJURIES_LIBRARY_9.map((item) => {
        const view = localizeInjuryGuide(item, lang);
        return `
          <button type="button" data-inj-id="${escapeHtml(item.id)}" class="inj-item item-box" style="text-align:start;color:#fff;display:flex;flex-direction:column;justify-content:space-between;gap:6px;min-height:84px;">
            <div class="row between" style="width:100%;flex-wrap:nowrap;">
              <strong style="font-size:0.86rem;">${escapeHtml(view.name)}</strong>
              <span aria-hidden="true">${escapeHtml(item.icon)}</span>
            </div>
            <div class="muted" style="font-size:0.72rem;line-height:1.4;">${escapeHtml(view.shortLocation)} · ${en ? '7 awareness fields' : '7 حقول توعوية'}</div>
            <div style="color:var(--primary);font-size:0.73rem;font-weight:700;">${en ? 'View Full Guide →' : 'عرض الدليل الكامل ←'}</div>
          </button>
        `;
      }).join('');

      grid.querySelectorAll<HTMLButtonElement>('[data-inj-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.openGuide(btn.dataset.injId || '');
        });
      });
    }

    const listEl = document.getElementById('myInjList');
    if (listEl && user) {
      const uid = String(user.id || '');
      const ownerUid = String(user.ownerUid || uid);
      const isUnavailable = user.availableStatus === 'unavailable' || user.availableStatus === 'غير متاح';
      const statusBannerHtml = `
        <div class="item-box row between" style="margin-bottom:8px;border-color:${isUnavailable ? 'rgba(239,68,68,0.45)' : 'rgba(34,197,94,0.38)'};background:${isUnavailable ? 'rgba(239,68,68,0.08)' : 'rgba(34,197,94,0.07)'};gap:8px;">
          <div>
            <strong style="font-size:0.84rem;color:${isUnavailable ? '#fda4af' : '#86efac'};">
              ${
                isUnavailable
                  ? en ? '⛔ Current Status: Unavailable (Injured)' : '⛔ حالتك الحالية: غير متاح (مصاب)'
                  : en ? '🟢 Current Status: Available to Play' : '🟢 حالتك الحالية: متاح للعب'
              }
            </strong>
            <div class="muted" style="font-size:0.72rem;">
              ${
                isUnavailable
                  ? en
                    ? 'When recovered, tap the button to restore your squad & lineup availability.'
                    : 'عند تعافيك اضغط الزر لاستعادة جاهزيتك في القائمة والتشكيلة.'
                  : en
                    ? 'Shown to teammates as "Available" without exposing any medical details.'
                    : 'تظهر لزملائك كـ «متاح للعب» بدون كشف أي تفاصيل طبية.'
              }
            </div>
          </div>
          ${
            isUnavailable
              ? `<button type="button" id="btnRecoverAvailable" class="btn-emerald" style="font-size:0.78rem;padding:8px 12px;white-space:nowrap;">✅ ${en ? 'Recovered / Available' : 'تعافيت / متاح للعب'}</button>`
              : ''
          }
        </div>
      `;

      // Privacy invariant: non-captains ONLY see own injury records
      const visibleInj = isCaptain
        ? allInjuries
        : allInjuries.filter((i) => i.playerId === uid || i.ownerUid === ownerUid);

      if (!visibleInj.length) {
        listEl.innerHTML =
          statusBannerHtml +
          `<p class="muted" style="font-size:0.78rem;">${
            en ? 'No injuries logged right now — stay safe!' : 'لا توجد إصابات مسجّلة حالياً — نسأل الله السلامة للجميع.'
          }</p>`;
      } else {
        const nameById = (pid?: string) => {
          if (!pid) return '';
          const found = players.find((p) => String(p.id) === pid || String(p.ownerUid) === pid);
          return found
            ? translatePlayerDisplayName(
                { name: String(found.name || ''), nameEn: typeof found.nameEn === 'string' ? found.nameEn : undefined },
                lang
              )
            : '';
        };
        listEl.innerHTML =
          statusBannerHtml +
          visibleInj
            .slice()
            .reverse()
            .map((inj) => {
              const pLabel = isCaptain && inj.playerId !== uid ? `${nameById(inj.playerId)} · ` : '';
              const sevColor =
                inj.severity === 'شديدة'
                  ? '#fda4af'
                  : inj.severity === 'متوسطة'
                    ? '#fde68a'
                    : '#86efac';
              const guideMatch = getInjuryByIdOrName(inj.type || '');
              const typeDisplay = guideMatch ? localizeInjuryGuide(guideMatch, lang).name : String(inj.type || '');
              const sevDisplay = translateSeverity(inj.severity || 'خفيفة', lang);
              return `
                <div class="item-box row between" style="gap:8px;">
                  <div>
                    <div style="font-weight:800;font-size:0.84rem;">
                      🔒 ${escapeHtml(pLabel)}${escapeHtml(typeDisplay)}
                      <span style="color:${sevColor};font-size:0.75rem;margin-inline-start:4px;">(${escapeHtml(sevDisplay)})</span>
                    </div>
                    <div class="muted" style="font-size:0.74rem;">
                      ${en ? 'Area:' : 'الموضع:'} ${escapeHtml(inj.location || '—')} · ${en ? 'Expected return:' : 'عودة متوقعة:'} ${escapeHtml(inj.expectedReturn || '—')}
                    </div>
                  </div>
                  <button type="button" data-open-guide="${escapeHtml(inj.type || '')}" class="icon-btn" style="font-size:0.72rem;white-space:nowrap;">📖 ${en ? 'Guide' : 'الدليل'}</button>
                </div>
              `;
            })
            .join('');

        listEl.querySelectorAll<HTMLButtonElement>('[data-open-guide]').forEach((btn) => {
          btn.addEventListener('click', () => {
            this.openGuide(btn.dataset.openGuide || '');
          });
        });
      }

      const recoverBtn = document.getElementById('btnRecoverAvailable');
      if (recoverBtn && this.hooks?.onRecoverAvailable) {
        recoverBtn.addEventListener('click', () => {
          void this.hooks?.onRecoverAvailable?.();
        });
      }
    }
  }
}

export const injuryLibraryUI = new MaydanInjuryLibraryUI();

declare global {
  interface Window {
    MaydanInjuries?: {
      ui: MaydanInjuryLibraryUI;
      INJURIES_LIBRARY_9: InjuryGuide[];
      INJURY_DISCLAIMER_AR: string;
      INJURY_DISCLAIMER_EN: string;
      getInjuryByIdOrName: typeof getInjuryByIdOrName;
      localizeInjuryGuide: typeof localizeInjuryGuide;
    };
  }
}

if (typeof window !== 'undefined') {
  window.MaydanInjuries = {
    ui: injuryLibraryUI,
    INJURIES_LIBRARY_9,
    INJURY_DISCLAIMER_AR,
    INJURY_DISCLAIMER_EN,
    getInjuryByIdOrName,
    localizeInjuryGuide,
  };
}
