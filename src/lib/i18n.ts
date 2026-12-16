import type { AppLanguage } from '../types/note';

export interface Translations {
  appName: string;
  searchPlaceholder: string;
  newNote: string;
  showSidebar: string;
  hideSidebar: string;
  pinnedSection: string;
  notesSection: string;
  noNotesMatch: string;
  noNotesYet: string;
  createFirstNote: string;
  untitledNote: string;
  lockedPreview: string;
  poppedOutBadge: string;
  lightMode: string;
  darkMode: string;
  resetDemo: string;
  editedPrefix: string;
  allChangesSaved: string;
  saving: string;
  pinNote: string;
  unpinNote: string;
  paperColor: string;
  typography: string;
  fontLabel: string;
  sizeLabel: string;
  lockSettings: string;
  lockNow: string;
  popOut: string;
  poppedOutActive: string;
  deleteNote: string;
  confirmDeleteTitle: string;
  confirmDeleteBody: string;
  cancel: string;
  confirm: string;
  titlePlaceholder: string;
  editorPlaceholder: string;
  // Lock curtain
  lockedTitle: string;
  enterNotePassword: string;
  enterMasterPassword: string;
  biometricPromptTitle: string;
  biometricPromptBody: string;
  unlockButton: string;
  unlockWithTouchId: string;
  authenticatingTouchId: string;
  wrongPassword: string;
  passwordPlaceholder: string;
  hintPrefix: string;
  demoPasswordPrefix: string;
  keyCancel: string;
  keySubmit: string;
  // Lock settings modal
  securityTitle: string;
  securitySubtitle: string;
  lockModeNone: string;
  lockModeNoneDesc: string;
  lockModeNotePassword: string;
  lockModeNotePasswordDesc: string;
  lockModeMasterPassword: string;
  lockModeMasterPasswordDesc: string;
  lockModeBiometric: string;
  lockModeBiometricDesc: string;
  newPasswordLabel: string;
  newPasswordPlaceholder: string;
  passwordHintLabel: string;
  passwordHintPlaceholder: string;
  masterPasswordDemoNote: string;
  masterPasswordSetupLabel: string;
  masterPasswordSetupPlaceholder: string;
  masterPasswordReadyNote: string;
  biometricUnavailableOnPlatform: string;
  biometricFailed: string;
  alwaysOnTop: string;
  saveSecurity: string;
  passwordRequiredError: string;
  // Popout window
  bringToMain: string;
  closePopout: string;
  floatingStickyTag: string;
  // Formatting toolbar
  fmtH1: string;
  fmtH2: string;
  fmtH3: string;
  fmtBold: string;
  fmtItalic: string;
  fmtUnderline: string;
  fmtStrike: string;
  fmtBulletList: string;
  fmtOrderedList: string;
  fmtTaskList: string;
  fmtCodeBlock: string;
  fmtLink: string;
  linkPrompt: string;
}

const en: Translations = {
  appName: 'Chirkut',
  searchPlaceholder: 'Search notes…',
  newNote: 'New Note',
  showSidebar: 'Show sidebar',
  hideSidebar: 'Hide sidebar',
  pinnedSection: 'Pinned',
  notesSection: 'Notes',
  noNotesMatch: 'No notes match your search.',
  noNotesYet: 'No notes yet.',
  createFirstNote: 'Create your first note',
  untitledNote: 'Untitled note',
  lockedPreview: 'Encrypted note — unlock to view',
  poppedOutBadge: 'Popped out',
  lightMode: 'Light',
  darkMode: 'Dark',
  resetDemo: 'Reset demo',
  editedPrefix: 'Edited',
  allChangesSaved: 'All changes saved',
  saving: 'Saving…',
  pinNote: 'Pin note',
  unpinNote: 'Unpin note',
  paperColor: 'Paper tint',
  typography: 'Typography',
  fontLabel: 'Font',
  sizeLabel: 'Size',
  lockSettings: 'Lock & Security',
  lockNow: 'Lock now',
  popOut: 'Pop out sticky',
  poppedOutActive: 'Floating window open',
  deleteNote: 'Delete note',
  confirmDeleteTitle: 'Delete this note?',
  confirmDeleteBody: 'This removes the note permanently from local storage.',
  cancel: 'Cancel',
  confirm: 'Delete',
  titlePlaceholder: 'Note title…',
  editorPlaceholder: 'Start writing, or type # for headings, - [ ] for checklists…',
  lockedTitle: 'This note is locked',
  enterNotePassword: 'Enter the note password to decrypt and read.',
  enterMasterPassword: 'Enter your app master password (unlocks all master-protected notes).',
  biometricPromptTitle: 'Touch ID / Device Auth',
  biometricPromptBody: 'Verify your identity via macOS LocalAuthentication to release the note key.',
  unlockButton: 'Unlock',
  unlockWithTouchId: 'Unlock with Touch ID',
  authenticatingTouchId: 'Waiting for Touch ID…',
  wrongPassword: 'Incorrect password. Try again.',
  passwordPlaceholder: 'Enter password…',
  hintPrefix: 'Hint:',
  demoPasswordPrefix: 'Prototype password:',
  keyCancel: 'Clear',
  keySubmit: 'Unlock',
  securityTitle: 'Note Security',
  securitySubtitle: 'Choose how this note’s encryption key (DEK) is protected.',
  lockModeNone: 'Unlocked',
  lockModeNoneDesc: 'Readable immediately with no lock screen.',
  lockModeNotePassword: 'Per-Note Password',
  lockModeNotePasswordDesc: 'Unique password wrapped with Argon2id for this note only.',
  lockModeMasterPassword: 'App Master Password',
  lockModeMasterPasswordDesc: 'Shared master password; unlocks once per session.',
  lockModeBiometric: 'Touch ID / Device Password',
  lockModeBiometricDesc: 'DEK stored in OS Keyring, gated by native device auth.',
  newPasswordLabel: 'Note password',
  newPasswordPlaceholder: 'Set password for this note…',
  passwordHintLabel: 'Optional hint',
  passwordHintPlaceholder: 'e.g. Favorite café name',
  masterPasswordDemoNote: 'Prototype master password is "master".',
  masterPasswordSetupLabel: 'Create App Master Password',
  masterPasswordSetupPlaceholder: 'Used once per session to unlock protected notes…',
  masterPasswordReadyNote: 'Protected by your App Master Password. Unlocks once per session.',
  biometricUnavailableOnPlatform: 'Unavailable on this OS build — use Master Password or Per-Note Password.',
  biometricFailed: 'Touch ID or device authentication was cancelled or failed.',
  alwaysOnTop: 'Keep above other windows',
  saveSecurity: 'Apply Lock',
  passwordRequiredError: 'Please enter a password for per-note lock.',
  bringToMain: 'Focus in main window',
  closePopout: 'Close floating window',
  floatingStickyTag: 'Sticky',
  fmtH1: 'Heading 1',
  fmtH2: 'Heading 2',
  fmtH3: 'Heading 3',
  fmtBold: 'Bold',
  fmtItalic: 'Italic',
  fmtUnderline: 'Underline',
  fmtStrike: 'Strikethrough',
  fmtBulletList: 'Bullet list',
  fmtOrderedList: 'Numbered list',
  fmtTaskList: 'Checklist',
  fmtCodeBlock: 'Code block',
  fmtLink: 'Add or remove link',
  linkPrompt: 'Enter URL (leave empty to remove link):',
};

const bn: Translations = {
  appName: 'চিরকুট',
  searchPlaceholder: 'নোট খুঁজুন…',
  newNote: 'নতুন নোট',
  showSidebar: 'সাইডবার দেখান',
  hideSidebar: 'সাইডবার লুকান',
  pinnedSection: 'পিন করা',
  notesSection: 'সব নোট',
  noNotesMatch: 'কোনো নোট পাওয়া যায়নি।',
  noNotesYet: 'এখনো কোনো নোট নেই।',
  createFirstNote: 'প্রথম নোট তৈরি করুন',
  untitledNote: 'শিরোনামহীন নোট',
  lockedPreview: 'লক করা নোট — দেখতে আনলক করুন',
  poppedOutBadge: 'পপ-আউট খোলা',
  lightMode: 'লাইট',
  darkMode: 'ডার্ক',
  resetDemo: 'ডেমো রিসেট',
  editedPrefix: 'সম্পাদিত',
  allChangesSaved: 'সব পরিবর্তন সংরক্ষিত',
  saving: 'সংরক্ষণ হচ্ছে…',
  pinNote: 'পিন করুন',
  unpinNote: 'আনপিন করুন',
  paperColor: 'কাগজের রঙ',
  typography: 'ফন্ট ও সাইজ',
  fontLabel: 'ফন্ট',
  sizeLabel: 'সাইজ',
  lockSettings: 'লক ও নিরাপত্তা',
  lockNow: 'এখনই লক করুন',
  popOut: 'ভাসমান স্টিকি খুলুন',
  poppedOutActive: 'ভাসমান উইন্ডো খোলা আছে',
  deleteNote: 'নোট মুছুন',
  confirmDeleteTitle: 'নোটটি মুছে ফেলবেন?',
  confirmDeleteBody: 'নোটটি লোকাল স্টোরেজ থেকে স্থায়ীভাবে মুছে যাবে।',
  cancel: 'বাতিল',
  confirm: 'মুছুন',
  titlePlaceholder: 'নোটের শিরোনাম…',
  editorPlaceholder: 'লেখা শুরু করুন, অথবা হেডিং-এর জন্য # এবং চেকলিস্টের জন্য - [ ] লিখুন…',
  lockedTitle: 'নোটটি লক করা আছে',
  enterNotePassword: 'এই নোটটি খুলতে নোটের পাসওয়ার্ড দিন।',
  enterMasterPassword: 'মাস্টার পাসওয়ার্ড দিন (একবার আনলক করলে সেশন জুড়ে খোলা থাকবে)।',
  biometricPromptTitle: 'Touch ID / ডিভাইস অথ',
  biometricPromptBody: 'নোটের কী আনলক করতে macOS LocalAuthentication দিয়ে যাচাই করুন।',
  unlockButton: 'আনলক করুন',
  unlockWithTouchId: 'Touch ID দিয়ে খুলুন',
  authenticatingTouchId: 'Touch ID যাচাই হচ্ছে…',
  wrongPassword: 'পাসওয়ার্ড মেলেনি। আবার চেষ্টা করুন।',
  passwordPlaceholder: 'পাসওয়ার্ড লিখুন…',
  hintPrefix: 'হিন্ট:',
  demoPasswordPrefix: 'প্রোটোটাইপ পাসওয়ার্ড:',
  keyCancel: 'মুছুন',
  keySubmit: 'খুলুন',
  securityTitle: 'নোট নিরাপত্তা',
  securitySubtitle: 'এই নোটের এনক্রিপশন কী (DEK) কীভাবে সুরক্ষিত থাকবে তা বেছে নিন।',
  lockModeNone: 'আনলকড',
  lockModeNoneDesc: 'কোনো লক ছাড়াই সরাসরি খোলা যাবে।',
  lockModeNotePassword: 'আলাদা নোট পাসওয়ার্ড',
  lockModeNotePasswordDesc: 'শুধু এই নোটের জন্য Argon2id দিয়ে সুরক্ষিত পাসওয়ার্ড।',
  lockModeMasterPassword: 'অ্যাপ মাস্টার পাসওয়ার্ড',
  lockModeMasterPasswordDesc: 'একটি মাস্টার পাসওয়ার্ড; প্রতি সেশনে একবার আনলক করলেই চলবে।',
  lockModeBiometric: 'Touch ID / ডিভাইস পাসওয়ার্ড',
  lockModeBiometricDesc: 'OS Keyring-এ কী সংরক্ষিত, নেটিভ বায়োমেট্রিক দিয়ে খোলে।',
  newPasswordLabel: 'নোট পাসওয়ার্ড',
  newPasswordPlaceholder: 'নোটের জন্য পাসওয়ার্ড দিন…',
  passwordHintLabel: 'ঐচ্ছিক হিন্ট',
  passwordHintPlaceholder: 'যেমন: প্রিয় ক্যাফের নাম',
  masterPasswordDemoNote: 'প্রোটোটাইপে মাস্টার পাসওয়ার্ড হলো "master"।',
  masterPasswordSetupLabel: 'অ্যাপ মাস্টার পাসওয়ার্ড তৈরি করুন',
  masterPasswordSetupPlaceholder: 'প্রতি সেশনে একবার দিয়ে সব মাস্টার-লকড নোট খুলবেন…',
  masterPasswordReadyNote: 'আপনার অ্যাপ মাস্টার পাসওয়ার্ড দিয়ে সুরক্ষিত — প্রতি সেশনে একবার আনলক করলেই চলবে।',
  biometricUnavailableOnPlatform: 'এই প্ল্যাটফর্মে এখনো চালু হয়নি — মাস্টার বা আলাদা নোট পাসওয়ার্ড ব্যবহার করুন।',
  biometricFailed: 'Touch ID বা ডিভাইস যাচাই বাতিল হয়েছে বা ব্যর্থ হয়েছে।',
  alwaysOnTop: 'অন্য উইন্ডোর উপরে রাখুন',
  saveSecurity: 'লক সেট করুন',
  passwordRequiredError: 'আলাদা নোট লকের জন্য একটি পাসওয়ার্ড দিন।',
  bringToMain: 'মূল উইন্ডোতে দেখুন',
  closePopout: 'ভাসমান উইন্ডো বন্ধ করুন',
  floatingStickyTag: 'স্টিকি',
  fmtH1: 'হেডিং ১',
  fmtH2: 'হেডিং ২',
  fmtH3: 'হেডিং ৩',
  fmtBold: 'বোল্ড',
  fmtItalic: 'ইটালিক',
  fmtUnderline: 'আন্ডারলাইন',
  fmtStrike: 'স্ট্রাইকথ্রু',
  fmtBulletList: 'বুলেট লিস্ট',
  fmtOrderedList: 'নম্বর লিস্ট',
  fmtTaskList: 'চেকলিস্ট',
  fmtCodeBlock: 'কোড ব্লক',
  fmtLink: 'লিংক যোগ বা বাদ দিন',
  linkPrompt: 'URL দিন (লিংক বাদ দিতে খালি রাখুন):',
};

const ar: Translations = {
  appName: 'تشيركوت',
  searchPlaceholder: 'ابحث في الملاحظات…',
  newNote: 'ملاحظة جديدة',
  showSidebar: 'إظهار الشريط الجانبي',
  hideSidebar: 'إخفاء الشريط الجانبي',
  pinnedSection: 'المثبتة',
  notesSection: 'كل الملاحظات',
  noNotesMatch: 'لا توجد ملاحظات مطابقة لبحثك.',
  noNotesYet: 'لا توجد ملاحظات بعد.',
  createFirstNote: 'أنشئ أول ملاحظة',
  untitledNote: 'ملاحظة بلا عنوان',
  lockedPreview: 'ملاحظة مشفّرة — افتح القفل للعرض',
  poppedOutBadge: 'في نافذة عائمة',
  lightMode: 'فاتح',
  darkMode: 'داكن',
  resetDemo: 'إعادة ضبط العرض التجريبي',
  editedPrefix: 'عُدّلت',
  allChangesSaved: 'تم حفظ كل التغييرات',
  saving: 'جارٍ الحفظ…',
  pinNote: 'تثبيت الملاحظة',
  unpinNote: 'إلغاء التثبيت',
  paperColor: 'لون الورقة',
  typography: 'الخط والحجم',
  fontLabel: 'الخط',
  sizeLabel: 'الحجم',
  lockSettings: 'القفل والأمان',
  lockNow: 'اقفل الآن',
  popOut: 'افتح ملاحظة لاصقة عائمة',
  poppedOutActive: 'النافذة العائمة مفتوحة',
  deleteNote: 'حذف الملاحظة',
  confirmDeleteTitle: 'حذف هذه الملاحظة؟',
  confirmDeleteBody: 'ستُحذف الملاحظة نهائيًا من التخزين المحلي.',
  cancel: 'إلغاء',
  confirm: 'حذف',
  titlePlaceholder: 'عنوان الملاحظة…',
  editorPlaceholder: 'ابدأ الكتابة، أو اكتب # للعناوين و - [ ] لقوائم المهام…',
  lockedTitle: 'هذه الملاحظة مقفلة',
  enterNotePassword: 'أدخل كلمة مرور الملاحظة لفك التشفير والقراءة.',
  enterMasterPassword: 'أدخل كلمة المرور الرئيسية للتطبيق (تفتح كل الملاحظات المحمية بها).',
  biometricPromptTitle: 'Touch ID / مصادقة الجهاز',
  biometricPromptBody: 'تحقّق من هويتك عبر LocalAuthentication في macOS لفك مفتاح الملاحظة.',
  unlockButton: 'فتح القفل',
  unlockWithTouchId: 'الفتح بواسطة Touch ID',
  authenticatingTouchId: 'بانتظار Touch ID…',
  wrongPassword: 'كلمة المرور غير صحيحة. حاول مرة أخرى.',
  passwordPlaceholder: 'أدخل كلمة المرور…',
  hintPrefix: 'تلميح:',
  demoPasswordPrefix: 'كلمة مرور النموذج:',
  keyCancel: 'مسح',
  keySubmit: 'فتح القفل',
  securityTitle: 'أمان الملاحظة',
  securitySubtitle: 'اختر كيف يُحمى مفتاح تشفير هذه الملاحظة (DEK).',
  lockModeNone: 'غير مقفلة',
  lockModeNoneDesc: 'تُقرأ فورًا دون شاشة قفل.',
  lockModeNotePassword: 'كلمة مرور لكل ملاحظة',
  lockModeNotePasswordDesc: 'كلمة مرور فريدة تُغلَّف بخوارزمية Argon2id لهذه الملاحظة فقط.',
  lockModeMasterPassword: 'كلمة المرور الرئيسية للتطبيق',
  lockModeMasterPasswordDesc: 'كلمة مرور مشتركة تُفتح مرة واحدة في كل جلسة.',
  lockModeBiometric: 'Touch ID / كلمة مرور الجهاز',
  lockModeBiometricDesc: 'يُخزَّن المفتاح في سلسلة مفاتيح النظام ويُحمى بمصادقة الجهاز.',
  newPasswordLabel: 'كلمة مرور الملاحظة',
  newPasswordPlaceholder: 'عيّن كلمة مرور لهذه الملاحظة…',
  passwordHintLabel: 'تلميح اختياري',
  passwordHintPlaceholder: 'مثال: اسم مقهاك المفضل',
  masterPasswordDemoNote: 'كلمة المرور الرئيسية في النموذج هي "master".',
  masterPasswordSetupLabel: 'أنشئ كلمة المرور الرئيسية للتطبيق',
  masterPasswordSetupPlaceholder: 'تُدخل مرة واحدة في كل جلسة لفتح الملاحظات المحمية…',
  masterPasswordReadyNote: 'محمية بكلمة المرور الرئيسية للتطبيق. تُفتح مرة واحدة في كل جلسة.',
  biometricUnavailableOnPlatform: 'غير متاح في هذا النظام. استخدم كلمة المرور الرئيسية أو كلمة مرور الملاحظة.',
  biometricFailed: 'أُلغيت مصادقة Touch ID أو الجهاز أو فشلت.',
  alwaysOnTop: 'أبقِها فوق النوافذ الأخرى',
  saveSecurity: 'تطبيق القفل',
  passwordRequiredError: 'يرجى إدخال كلمة مرور لقفل الملاحظة.',
  bringToMain: 'عرض في النافذة الرئيسية',
  closePopout: 'إغلاق النافذة العائمة',
  floatingStickyTag: 'لاصقة',
  fmtH1: 'عنوان ١',
  fmtH2: 'عنوان ٢',
  fmtH3: 'عنوان ٣',
  fmtBold: 'غامق',
  fmtItalic: 'مائل',
  fmtUnderline: 'تسطير',
  fmtStrike: 'يتوسطه خط',
  fmtBulletList: 'قائمة نقطية',
  fmtOrderedList: 'قائمة مرقمة',
  fmtTaskList: 'قائمة مهام',
  fmtCodeBlock: 'كتلة برمجية',
  fmtLink: 'إضافة رابط أو إزالته',
  linkPrompt: 'أدخل الرابط (اتركه فارغًا لإزالة الرابط):',
};

export const DICTIONARY: Record<AppLanguage, Translations> = { en, bn, ar };

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBengaliDigits(value: number | string): string {
  return String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

const AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function toArabicDigits(value: number | string): string {
  return String(value).replace(/\d/g, (d) => AR_DIGITS[Number(d)] ?? d);
}

export function isRtl(lang: AppLanguage): boolean {
  return lang === 'ar';
}

export function languageDir(lang: AppLanguage): 'ltr' | 'rtl' {
  return isRtl(lang) ? 'rtl' : 'ltr';
}

export function formatRelativeTime(iso: string, lang: AppLanguage): string {
  const then = new Date(iso).getTime();
  const now = Date.now();
  const diffSec = Math.max(0, Math.floor((now - then) / 1000));

  const pick = (en: string, bn: string, ar: string) =>
    lang === 'bn' ? bn : lang === 'ar' ? ar : en;
  const num = (n: number) =>
    lang === 'bn' ? toBengaliDigits(n) : lang === 'ar' ? toArabicDigits(n) : String(n);

  if (diffSec < 45) {
    return pick('Just now', 'এইমাত্র', 'الآن');
  }
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    return pick(`${diffMin}m ago`, `${num(diffMin)} মি. আগে`, `منذ ${num(diffMin)} د`);
  }
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) {
    return pick(`${diffHours}h ago`, `${num(diffHours)} ঘ. আগে`, `منذ ${num(diffHours)} س`);
  }
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) {
    return pick('Yesterday', 'গতকাল', 'أمس');
  }
  if (diffDays < 7) {
    return pick(`${diffDays}d ago`, `${num(diffDays)} দিন আগে`, `منذ ${num(diffDays)} أيام`);
  }

  const locale = lang === 'bn' ? 'bn-BD' : lang === 'ar' ? 'ar-SA-u-nu-arab' : 'en-US';
  return new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: 'numeric',
  }).format(new Date(iso));
}
