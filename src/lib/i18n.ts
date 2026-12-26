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
  fmtHighlight: string;
  fmtQuote: string;
  fmtTable: string;
  fmtDivider: string;
  linkPrompt: string;
  // Editor UX: block reorder, sidebar resize, slash menu, table & markdown copy
  resizeSidebar: string;
  dragToReorder: string;
  addBlockBelow: string;
  moveItemUp: string;
  moveItemDown: string;
  duplicateBlock: string;
  deleteBlock: string;
  copyCode: string;
  copiedCode: string;
  blockTypeTable: string;
  blockTypeCode: string;
  blockTypeDivider: string;
  blockTypeImage: string;
  slashMenuTitle: string;
  tableAddRow: string;
  tableAddCol: string;
  tableDelRow: string;
  tableDelCol: string;
  tableMoveRowUp: string;
  tableMoveRowDown: string;
  tableDel: string;
  copyMarkdown: string;
  copiedMarkdown: string;
  shortcutMoveListItem: string;
  // Sidebar navigation & Delete auth modal
  trash: string;
  settings: string;
  moveToTrash: string;
  deleteProtectedTitle: string;
  deleteProtectedTrashDesc: string;
  deleteProtectedPermanentDesc: string;
  deleteWithTouchId: string;
  confirmMoveToTrash: string;
  confirmDeleteForever: string;
  // Trash view
  trashTitle: string;
  trashSubtitle: string;
  trashEmpty: string;
  trashEmptyDesc: string;
  emptyTrash: string;
  emptyTrashConfirm: string;
  restoreNote: string;
  deleteForever: string;
  emptyTrashSkippedLocked: string;
  trashCountLabel: string;
  // Settings page
  settingsTitle: string;
  settingsSubtitle: string;
  backToNotes: string;
  settingsAppearanceSection: string;
  settingsLanguageLabel: string;
  settingsThemeLabel: string;
  settingsDefaultsSection: string;
  settingsDefaultsDesc: string;
  settingsDefaultColor: string;
  settingsDefaultFont: string;
  settingsDefaultSize: string;
  settingsSecuritySection: string;
  settingsMasterPassword: string;
  settingsMasterConfigured: string;
  settingsMasterNotSet: string;
  settingsCurrentMasterPlaceholder: string;
  settingsNewMasterPlaceholder: string;
  settingsConfirmMasterPlaceholder: string;
  settingsMasterMismatch: string;
  settingsMasterSaved: string;
  settingsSetMasterBtn: string;
  settingsChangeMasterBtn: string;
  settingsLockAllNotes: string;
  settingsLockAllDone: string;
  settingsBiometricStatus: string;
  settingsBiometricAvailable: string;
  settingsBiometricUnavailable: string;
  settingsDeleteProtectionTitle: string;
  settingsDeleteProtectionDesc: string;
  settingsTrashSection: string;
  settingsTrashRetention: string;
  settingsOpenTrash: string;
  settingsShortcutsSection: string;
  shortcutNewNote: string;
  shortcutSearch: string;
  shortcutToggleSidebar: string;
  shortcutOpenSettings: string;
  settingsAboutSection: string;
  settingsVersionLabel: string;
  settingsLicenseLabel: string;
  settingsLocalFirstDesc: string;
  // App updates
  settingsUpdatesSection: string;
  settingsCheckUpdates: string;
  updateChecking: string;
  updateUpToDate: string;
  updateAvailableTitle: string;
  updateInstallRestart: string;
  updateDownloadRelease: string;
  updateDownloading: string;
  updateRestarting: string;
  updateError: string;
  updateDismiss: string;
  updateAutoNote: string;
  // Web PWA & JSON Backup
  settingsBackupSection: string;
  settingsBackupDesc: string;
  exportBackupBtn: string;
  importBackupBtn: string;
  backupExported: string;
  backupImportedResult: string;
  backupImportFailed: string;
  storagePersistedLabel: string;
  storagePersistedYes: string;
  storagePersistedDefault: string;
  settingsPwaInstallTitle: string;
  settingsPwaInstallDesc: string;
  settingsPwaInstallBtn: string;
  settingsPwaIosHint: string;
  settingsPwaBrowserMenuHint: string;
  settingsPwaInstalled: string;
  pwaUpdateTitle: string;
  pwaUpdateDesc: string;
  pwaReloadNow: string;
  settingsWebLocalFirstDesc: string;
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
  editorPlaceholder: 'Start writing, type / for blocks, # for headings, or - [ ] for checklists…',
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
  fmtHighlight: 'Highlight (==text==)',
  fmtQuote: 'Quote',
  fmtTable: 'Insert table',
  fmtDivider: 'Divider',
  linkPrompt: 'Enter URL (leave empty to remove link):',
  resizeSidebar: 'Drag to resize sidebar (double-click to reset)',
  dragToReorder: 'Drag to move block or click for menu',
  addBlockBelow: 'Click to add a block below',
  moveItemUp: 'Move up',
  moveItemDown: 'Move down',
  duplicateBlock: 'Duplicate',
  deleteBlock: 'Delete',
  copyCode: 'Copy',
  copiedCode: 'Copied',
  blockTypeTable: 'Table',
  blockTypeCode: 'Code',
  blockTypeDivider: 'Divider',
  blockTypeImage: 'Image',
  slashMenuTitle: 'Insert block',
  tableAddRow: 'Row',
  tableAddCol: 'Col',
  tableDelRow: 'Row',
  tableDelCol: 'Col',
  tableMoveRowUp: 'Move row up',
  tableMoveRowDown: 'Move row down',
  tableDel: 'Delete table',
  copyMarkdown: 'Copy note as Markdown',
  copiedMarkdown: 'Copied as Markdown',
  shortcutMoveListItem: 'Move block or list item up / down',
  trash: 'Trash',
  settings: 'Settings',
  moveToTrash: 'Move to Trash',
  deleteProtectedTitle: 'Verify before deleting',
  deleteProtectedTrashDesc: 'This note is protected. Verify to move it to Trash.',
  deleteProtectedPermanentDesc: 'Verify to permanently delete this note. This cannot be undone.',
  deleteWithTouchId: 'Verify with Touch ID',
  confirmMoveToTrash: 'Move to Trash',
  confirmDeleteForever: 'Delete Forever',
  trashTitle: 'Trash',
  trashSubtitle: 'Deleted notes stay here for 30 days before permanent removal.',
  trashEmpty: 'Trash is empty',
  trashEmptyDesc: 'Notes you delete appear here for 30 days before being removed permanently.',
  emptyTrash: 'Empty Trash',
  emptyTrashConfirm: 'Empty unlocked notes?',
  restoreNote: 'Restore',
  deleteForever: 'Delete forever',
  emptyTrashSkippedLocked: 'Locked notes were kept in Trash because they require password or Touch ID verification.',
  trashCountLabel: 'in Trash',
  settingsTitle: 'Settings',
  settingsSubtitle: 'Customize your workspace, default note style, security, and Trash.',
  backToNotes: 'Back to notes',
  settingsAppearanceSection: 'Appearance & Language',
  settingsLanguageLabel: 'Interface language',
  settingsThemeLabel: 'Color theme',
  settingsDefaultsSection: 'New Note Defaults',
  settingsDefaultsDesc: 'Applied automatically whenever you create a new note.',
  settingsDefaultColor: 'Default paper tint',
  settingsDefaultFont: 'Default font family',
  settingsDefaultSize: 'Default text size',
  settingsSecuritySection: 'Security & Encryption',
  settingsMasterPassword: 'App Master Password',
  settingsMasterConfigured: 'Configured',
  settingsMasterNotSet: 'Not set',
  settingsCurrentMasterPlaceholder: 'Current master password',
  settingsNewMasterPlaceholder: 'New master password',
  settingsConfirmMasterPlaceholder: 'Confirm new master password',
  settingsMasterMismatch: 'New password and confirmation do not match.',
  settingsMasterSaved: 'Master password updated.',
  settingsSetMasterBtn: 'Set Master Password',
  settingsChangeMasterBtn: 'Update Master Password',
  settingsLockAllNotes: 'Lock all unlocked notes now',
  settingsLockAllDone: 'All protected notes locked.',
  settingsBiometricStatus: 'Device Biometric (Touch ID / Keyring)',
  settingsBiometricAvailable: 'Available on this device',
  settingsBiometricUnavailable: 'Unavailable on this OS build',
  settingsDeleteProtectionTitle: 'Protected Delete Verification',
  settingsDeleteProtectionDesc: 'Password- and biometric-locked notes always require verification before moving to Trash or deleting permanently.',
  settingsTrashSection: 'Trash & Storage',
  settingsTrashRetention: 'Auto-deletes trashed notes after 30 days',
  settingsOpenTrash: 'Open Trash',
  settingsShortcutsSection: 'Keyboard Shortcuts',
  shortcutNewNote: 'Create a new note',
  shortcutSearch: 'Search notes',
  shortcutToggleSidebar: 'Toggle sidebar',
  shortcutOpenSettings: 'Open or close Settings',
  settingsAboutSection: 'About Chirkut',
  settingsVersionLabel: 'Version',
  settingsLicenseLabel: 'License',
  settingsLocalFirstDesc: 'Local-first SQLite storage with AES-256-GCM + Argon2id per-note encryption and zero telemetry.',
  settingsUpdatesSection: 'App Updates',
  settingsCheckUpdates: 'Check for updates',
  updateChecking: 'Checking for updates…',
  updateUpToDate: 'You are on the latest version.',
  updateAvailableTitle: 'Update available',
  updateInstallRestart: 'Update & Restart',
  updateDownloadRelease: 'Download release',
  updateDownloading: 'Downloading update…',
  updateRestarting: 'Installing & restarting…',
  updateError: 'Could not check for updates.',
  updateDismiss: 'Later',
  updateAutoNote: 'Desktop builds (macOS, Windows, Linux AppImage) update directly in-app; Android and .deb link to GitHub Releases.',
  settingsBackupSection: 'Backup & Restore (JSON)',
  settingsBackupDesc: 'Export your notes and encrypted ciphertexts to a JSON backup file, or restore a backup into this browser.',
  exportBackupBtn: 'Export Backup (.json)',
  importBackupBtn: 'Import Backup (.json)',
  backupExported: 'Backup file downloaded.',
  backupImportedResult: 'Imported {imported} notes ({skipped} skipped).',
  backupImportFailed: 'Could not import backup file.',
  storagePersistedLabel: 'Browser Storage Persistence',
  storagePersistedYes: 'Protected (persistent storage enabled)',
  storagePersistedDefault: 'Best-effort (install PWA or export backups regularly)',
  settingsPwaInstallTitle: 'Install Web App (PWA)',
  settingsPwaInstallDesc: 'Install Chirkut on your home screen or desktop for offline access without native installers.',
  settingsPwaInstallBtn: 'Install Chirkut',
  settingsPwaIosHint: 'On iPhone/iPad Safari, tap Share and choose "Add to Home Screen".',
  settingsPwaBrowserMenuHint: 'Open your browser menu and select "Install App" or "Add to Home Screen".',
  settingsPwaInstalled: 'Installed as an offline web app',
  pwaUpdateTitle: 'New web version available',
  pwaUpdateDesc: 'Reload Chirkut to apply the latest offline update.',
  pwaReloadNow: 'Reload & Update',
  settingsWebLocalFirstDesc: 'Local-first browser IndexedDB storage with Web Crypto AES-256-GCM + PBKDF2 per-note encryption and zero telemetry.',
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
  editorPlaceholder: 'লেখা শুরু করুন, ব্লকের জন্য /, হেডিং-এর জন্য # বা চেকলিস্টের জন্য - [ ] লিখুন…',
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
  fmtHighlight: 'হাইলাইট (==text==)',
  fmtQuote: 'কোট',
  fmtTable: 'টেবিল যোগ করুন',
  fmtDivider: 'ডিভাইডার',
  linkPrompt: 'URL দিন (লিংক বাদ দিতে খালি রাখুন):',
  resizeSidebar: 'টেনে সাইডবার ছোট-বড় করুন (ডাবল-ক্লিকে রিসেট)',
  dragToReorder: 'ব্লক সরাতে টানুন বা মেনুর জন্য ক্লিক করুন',
  addBlockBelow: 'নিচে নতুন ব্লক যোগ করুন',
  moveItemUp: 'উপরে নিন',
  moveItemDown: 'নিচে নিন',
  duplicateBlock: 'ডুপ্লিকেট করুন',
  deleteBlock: 'মুছে ফেলুন',
  copyCode: 'কপি',
  copiedCode: 'কপি হয়েছে',
  blockTypeTable: 'টেবিল',
  blockTypeCode: 'কোড',
  blockTypeDivider: 'ডিভাইডার',
  blockTypeImage: 'ছবি',
  slashMenuTitle: 'ব্লক যোগ করুন',
  tableAddRow: 'রো',
  tableAddCol: 'কলাম',
  tableDelRow: 'রো',
  tableDelCol: 'কলাম',
  tableMoveRowUp: 'রো উপরে নিন',
  tableMoveRowDown: 'রো নিচে নিন',
  tableDel: 'টেবিল মুছুন',
  copyMarkdown: 'Markdown হিসেবে কপি করুন',
  copiedMarkdown: 'Markdown কপি হয়েছে',
  shortcutMoveListItem: 'যেকোনো ব্লক বা লিস্ট আইটেম উপরে / নিচে নিন',
  trash: 'ট্র্যাশ',
  settings: 'সেটিংস',
  moveToTrash: 'ট্র্যাশে পাঠান',
  deleteProtectedTitle: 'মুছে ফেলার আগে যাচাই করুন',
  deleteProtectedTrashDesc: 'এই নোটটি পাসওয়ার্ড বা বায়োমেট্রিক দিয়ে সুরক্ষিত। ট্র্যাশে পাঠাতে যাচাই করুন।',
  deleteProtectedPermanentDesc: 'স্থায়ীভাবে মুছে ফেলতে যাচাই করুন। এটি আর ফেরত আনা যাবে না।',
  deleteWithTouchId: 'Touch ID দিয়ে যাচাই করুন',
  confirmMoveToTrash: 'ট্র্যাশে পাঠান',
  confirmDeleteForever: 'স্থায়ীভাবে মুছুন',
  trashTitle: 'ট্র্যাশ',
  trashSubtitle: 'মুছে ফেলা নোটগুলো ৩০ দিন এখানে থাকবে, এরপর স্থায়ীভাবে মুছে যাবে।',
  trashEmpty: 'ট্র্যাশ খালি',
  trashEmptyDesc: 'নোট মুছে ফেললে সেগুলো স্থায়ীভাবে মুছে যাওয়ার আগে ৩০ দিন এখানে থাকবে।',
  emptyTrash: 'ট্র্যাশ খালি করুন',
  emptyTrashConfirm: 'লক ছাড়া নোটগুলো স্থায়ীভাবে মুছবেন?',
  restoreNote: 'পুনরুদ্ধার করুন',
  deleteForever: 'স্থায়ীভাবে মুছুন',
  emptyTrashSkippedLocked: 'পাসওয়ার্ড বা Touch ID সুরক্ষিত নোটগুলো ট্র্যাশে রেখে দেওয়া হয়েছে — সেগুলো আলাদাভাবে যাচাই করে মুছতে হবে।',
  trashCountLabel: 'ট্র্যাশে আছে',
  settingsTitle: 'সেটিংস',
  settingsSubtitle: 'অ্যাপের থিম, ভাষা, নতুন নোটের ডিফল্ট স্টাইল, নিরাপত্তা এবং ট্র্যাশ ম্যানেজ করুন।',
  backToNotes: 'নোটে ফিরে যান',
  settingsAppearanceSection: 'থিম ও ভাষা',
  settingsLanguageLabel: 'ইন্টারফেসের ভাষা',
  settingsThemeLabel: 'কালার থিম',
  settingsDefaultsSection: 'নতুন নোটের ডিফল্ট স্টাইল',
  settingsDefaultsDesc: 'নতুন নোট তৈরি করলে স্বয়ংক্রিয়ভাবে এই স্টাইলগুলো প্রয়োগ হবে।',
  settingsDefaultColor: 'ডিফল্ট কাগজের রঙ',
  settingsDefaultFont: 'ডিফল্ট ফন্ট',
  settingsDefaultSize: 'ডিফল্ট লেখার সাইজ',
  settingsSecuritySection: 'নিরাপত্তা ও এনক্রিপশন',
  settingsMasterPassword: 'অ্যাপ মাস্টার পাসওয়ার্ড',
  settingsMasterConfigured: 'সেট করা আছে',
  settingsMasterNotSet: 'সেট করা নেই',
  settingsCurrentMasterPlaceholder: 'বর্তমান মাস্টার পাসওয়ার্ড',
  settingsNewMasterPlaceholder: 'নতুন মাস্টার পাসওয়ার্ড',
  settingsConfirmMasterPlaceholder: 'নতুন মাস্টার পাসওয়ার্ড আবার লিখুন',
  settingsMasterMismatch: 'নতুন পাসওয়ার্ড ও কনফার্মেশন মেলেনি।',
  settingsMasterSaved: 'মাস্টার পাসওয়ার্ড আপডেট হয়েছে।',
  settingsSetMasterBtn: 'মাস্টার পাসওয়ার্ড সেট করুন',
  settingsChangeMasterBtn: 'মাস্টার পাসওয়ার্ড পরিবর্তন করুন',
  settingsLockAllNotes: 'সব খোলা নোট এখনই লক করুন',
  settingsLockAllDone: 'সব সুরক্ষিত নোট লক করা হয়েছে।',
  settingsBiometricStatus: 'ডিভাইস বায়োমেট্রিক (Touch ID / Keyring)',
  settingsBiometricAvailable: 'এই ডিভাইসে সক্রিয় আছে',
  settingsBiometricUnavailable: 'এই OS বিল্ডে উপলব্ধ নয়',
  settingsDeleteProtectionTitle: 'সুরক্ষিত নোট ডিলিট যাচাই',
  settingsDeleteProtectionDesc: 'পাসওয়ার্ড বা বায়োমেট্রিক-সুরক্ষিত নোট ট্র্যাশে পাঠাতে বা স্থায়ীভাবে মুছতে সবসময় যাচাই প্রয়োজন হয়।',
  settingsTrashSection: 'ট্র্যাশ ও স্টোরেজ',
  settingsTrashRetention: 'ট্র্যাশে থাকা নোট ৩০ দিন পর স্বয়ংক্রিয়ভাবে মুছে যায়',
  settingsOpenTrash: 'ট্র্যাশ খুলুন',
  settingsShortcutsSection: 'কীবোর্ড শর্টকাট',
  shortcutNewNote: 'নতুন নোট তৈরি করুন',
  shortcutSearch: 'নোট খুঁজুন',
  shortcutToggleSidebar: 'সাইডবার দেখান বা লুকান',
  shortcutOpenSettings: 'সেটিংস খুলুন বা বন্ধ করুন',
  settingsAboutSection: 'চিরকুট সম্পর্কে',
  settingsVersionLabel: 'ভার্সন',
  settingsLicenseLabel: 'লাইসেন্স',
  settingsLocalFirstDesc: 'লোকাল-ফার্স্ট SQLite স্টোরেজ, AES-256-GCM + Argon2id এনক্রিপশন এবং শূন্য টেলিমেট্রি।',
  settingsUpdatesSection: 'অ্যাপ আপডেট',
  settingsCheckUpdates: 'আপডেট চেক করুন',
  updateChecking: 'আপডেট খোঁজা হচ্ছে…',
  updateUpToDate: 'আপনার অ্যাপটি সর্বশেষ ভার্সনে আছে।',
  updateAvailableTitle: 'নতুন আপডেট পাওয়া গেছে',
  updateInstallRestart: 'আপডেট ও রিস্টার্ট',
  updateDownloadRelease: 'রিলিজ ডাউনলোড করুন',
  updateDownloading: 'আপডেট ডাউনলোড হচ্ছে…',
  updateRestarting: 'ইনস্টল ও রিস্টার্ট হচ্ছে…',
  updateError: 'আপডেট চেক করা যায়নি।',
  updateDismiss: 'পরে',
  updateAutoNote: 'ডেক্সটপ বিল্ড (macOS, Windows, Linux AppImage) সরাসরি অ্যাপের ভেতর থেকে আপডেট হয়; Android ও .deb এর জন্য GitHub Releases লিংক খোলে।',
  settingsBackupSection: 'ব্যাকআপ ও রিস্টোর (JSON)',
  settingsBackupDesc: 'সব নোট এবং এনক্রিপ্টেড ডেটা JSON ফাইলে ব্যাকআপ রাখুন, অথবা আগের ব্যাকআপ এই ব্রাউজারে রিস্টোর করুন।',
  exportBackupBtn: 'ব্যাকআপ এক্সপোর্ট (.json)',
  importBackupBtn: 'ব্যাকআপ ইম্পোর্ট (.json)',
  backupExported: 'ব্যাকআপ ফাইল ডাউনলোড হয়েছে।',
  backupImportedResult: '{imported}টি নোট ইম্পোর্ট হয়েছে ({skipped}টি স্কিপ করা হয়েছে)।',
  backupImportFailed: 'ব্যাকআপ ফাইল ইম্পোর্ট করা যায়নি।',
  storagePersistedLabel: 'ব্রাউজার স্টোরেজ স্থায়িত্ব',
  storagePersistedYes: 'সুরক্ষিত (Persistent storage চালু)',
  storagePersistedDefault: 'সাধারণ মোড (PWA ইনস্টল করুন বা নিয়মিত ব্যাকআপ রাখুন)',
  settingsPwaInstallTitle: 'ওয়েব অ্যাপ (PWA) ইনস্টল করুন',
  settingsPwaInstallDesc: 'নেটিভ অ্যাপ ইনস্টল না করেই অফলাইনে ব্যবহারের জন্য চিরকুটকে হোম স্ক্রিন বা ডেক্সটপে ইনস্টল করুন।',
  settingsPwaInstallBtn: 'চিরকুট ইনস্টল করুন',
  settingsPwaIosHint: 'iPhone/iPad Safari-তে Share বাটনে ট্যাপ করে "Add to Home Screen" বেছে নিন।',
  settingsPwaBrowserMenuHint: 'ব্রাউজারের মেনু খুলে "Install App" বা "Add to Home Screen" নির্বাচন করুন।',
  settingsPwaInstalled: 'অফলাইন ওয়েব অ্যাপ হিসেবে ইনস্টল করা আছে',
  pwaUpdateTitle: 'ওয়েব অ্যাপের নতুন ভার্সন এসেছে',
  pwaUpdateDesc: 'নতুন অফলাইন আপডেটটি চালু করতে চিরকুট রিলোড করুন।',
  pwaReloadNow: 'রিলোড ও আপডেট',
  settingsWebLocalFirstDesc: 'ব্রাউজার IndexedDB-তে লোকাল-ফার্স্ট স্টোরেজ, Web Crypto AES-256-GCM + PBKDF2 এনক্রিপশন এবং শূন্য টেলিমেট্রি।',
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
  editorPlaceholder: 'ابدأ الكتابة، أو اكتب / لإدراج كتلة، # للعناوين، و - [ ] لقوائم المهام…',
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
  fmtHighlight: 'تمييز (==text==)',
  fmtQuote: 'اقتباس',
  fmtTable: 'إدراج جدول',
  fmtDivider: 'فاصل أفقي',
  linkPrompt: 'أدخل الرابط (اتركه فارغًا لإزالة الرابط):',
  resizeSidebar: 'اسحب لتغيير عرض الشريط الجانبي (انقر مرتين لإعادة الضبط)',
  dragToReorder: 'اسحب لنقل الكتلة أو انقر لفتح القائمة',
  addBlockBelow: 'انقر لإضافة كتلة أسفلها',
  moveItemUp: 'تحريك لأعلى',
  moveItemDown: 'تحريك لأسفل',
  duplicateBlock: 'تكرار',
  deleteBlock: 'حذف',
  copyCode: 'نسخ',
  copiedCode: 'تم النسخ',
  blockTypeTable: 'جدول',
  blockTypeCode: 'كود',
  blockTypeDivider: 'فاصل',
  blockTypeImage: 'صورة',
  slashMenuTitle: 'إدراج كتلة',
  tableAddRow: 'صف',
  tableAddCol: 'عمود',
  tableDelRow: 'صف',
  tableDelCol: 'عمود',
  tableMoveRowUp: 'تحريك الصف لأعلى',
  tableMoveRowDown: 'تحريك الصف لأسفل',
  tableDel: 'حذف الجدول',
  copyMarkdown: 'نسخ الملاحظة بصيغة Markdown',
  copiedMarkdown: 'تم النسخ بصيغة Markdown',
  shortcutMoveListItem: 'تحريك أي كتلة أو عنصر قائمة لأعلى / لأسفل',
  trash: 'المهملات',
  settings: 'الإعدادات',
  moveToTrash: 'نقل إلى المهملات',
  deleteProtectedTitle: 'التحقق قبل الحذف',
  deleteProtectedTrashDesc: 'هذه الملاحظة محمية. تحقّق من هويتك لنقلها إلى المهملات.',
  deleteProtectedPermanentDesc: 'تحقّق لحذف هذه الملاحظة نهائيًا. لا يمكن التراجع عن هذا الإجراء.',
  deleteWithTouchId: 'التحقق عبر Touch ID',
  confirmMoveToTrash: 'نقل إلى المهملات',
  confirmDeleteForever: 'حذف نهائي',
  trashTitle: 'سلة المهملات',
  trashSubtitle: 'تبقى الملاحظات المحذوفة هنا لمدة ٣٠ يومًا قبل الحذف النهائي.',
  trashEmpty: 'سلة المهملات فارغة',
  trashEmptyDesc: 'تظهر الملاحظات المحذوفة هنا لمدة ٣٠ يومًا قبل إزالتها نهائيًا.',
  emptyTrash: 'إفراغ المهملات',
  emptyTrashConfirm: 'حذف الملاحظات غير المقفلة نهائيًا؟',
  restoreNote: 'استعادة',
  deleteForever: 'حذف نهائي',
  emptyTrashSkippedLocked: 'أُبقيت الملاحظات المحمية في المهملات لأنها تتطلب التحقق بكلمة المرور أو Touch ID.',
  trashCountLabel: 'في المهملات',
  settingsTitle: 'الإعدادات',
  settingsSubtitle: 'خصّص المظهر واللغة والنمط الافتراضي للملاحظات والأمان والمهملات.',
  backToNotes: 'العودة إلى الملاحظات',
  settingsAppearanceSection: 'المظهر واللغة',
  settingsLanguageLabel: 'لغة الواجهة',
  settingsThemeLabel: 'سمة الألوان',
  settingsDefaultsSection: 'إعدادات الملاحظة الجديدة',
  settingsDefaultsDesc: 'تُطبَّق تلقائيًا عند إنشاء أي ملاحظة جديدة.',
  settingsDefaultColor: 'لون الورق الافتراضي',
  settingsDefaultFont: 'الخط الافتراضي',
  settingsDefaultSize: 'حجم النص الافتراضي',
  settingsSecuritySection: 'الأمان والتشفير',
  settingsMasterPassword: 'كلمة المرور الرئيسية للتطبيق',
  settingsMasterConfigured: 'مُعدّة',
  settingsMasterNotSet: 'غير مُعدّة',
  settingsCurrentMasterPlaceholder: 'كلمة المرور الرئيسية الحالية',
  settingsNewMasterPlaceholder: 'كلمة المرور الرئيسية الجديدة',
  settingsConfirmMasterPlaceholder: 'تأكيد كلمة المرور الجديدة',
  settingsMasterMismatch: 'كلمة المرور الجديدة وتأكيدها غير متطابقين.',
  settingsMasterSaved: 'تم تحديث كلمة المرور الرئيسية.',
  settingsSetMasterBtn: 'تعيين كلمة المرور الرئيسية',
  settingsChangeMasterBtn: 'تحديث كلمة المرور الرئيسية',
  settingsLockAllNotes: 'قفل جميع الملاحظات المفتوحة الآن',
  settingsLockAllDone: 'تم قفل جميع الملاحظات المحمية.',
  settingsBiometricStatus: 'المصادقة الحيوية للجهاز (Touch ID)',
  settingsBiometricAvailable: 'متاحة على هذا الجهاز',
  settingsBiometricUnavailable: 'غير متاحة في هذا النظام',
  settingsDeleteProtectionTitle: 'حماية الحذف بكلمة مرور',
  settingsDeleteProtectionDesc: 'تتطلب الملاحظات المحمية بكلمة مرور أو بالبصمة التحقق دائمًا قبل نقلها للمهملات أو حذفها نهائيًا.',
  settingsTrashSection: 'المهملات والتخزين',
  settingsTrashRetention: 'تُحذف الملاحظات في المهملات تلقائيًا بعد ٣٠ يومًا',
  settingsOpenTrash: 'فتح المهملات',
  settingsShortcutsSection: 'اختصارات لوحة المفاتيح',
  shortcutNewNote: 'إنشاء ملاحظة جديدة',
  shortcutSearch: 'البحث في الملاحظات',
  shortcutToggleSidebar: 'إظهار أو إخفاء الشريط الجانبي',
  shortcutOpenSettings: 'فتح أو إغلاق الإعدادات',
  settingsAboutSection: 'حول تشيركوت',
  settingsVersionLabel: 'الإصدار',
  settingsLicenseLabel: 'الترخيص',
  settingsLocalFirstDesc: 'تخزين محلي في SQLite مع تشفير AES-256-GCM وArgon2id بدون أي تتبع.',
  settingsUpdatesSection: 'تحديثات التطبيق',
  settingsCheckUpdates: 'التحقق من التحديثات',
  updateChecking: 'جارٍ البحث عن تحديثات…',
  updateUpToDate: 'تستخدم أحدث إصدار متاح.',
  updateAvailableTitle: 'يتوفر تحديث جديد',
  updateInstallRestart: 'تحديث وإعادة التشغيل',
  updateDownloadRelease: 'تنزيل الإصدار',
  updateDownloading: 'جارٍ تنزيل التحديث…',
  updateRestarting: 'جارٍ التثبيت وإعادة التشغيل…',
  updateError: 'تعذّر التحقق من التحديثات.',
  updateDismiss: 'لاحقًا',
  updateAutoNote: 'إصدارات سطح المكتب (macOS وWindows وLinux AppImage) تتحدّث مباشرة داخل التطبيق؛ أما Android و.deb فتفتح صفحة GitHub Releases.',
  settingsBackupSection: 'النسخ الاحتياطي والاستعادة (JSON)',
  settingsBackupDesc: 'صدّر ملاحظاتك وبياناتك المشفّرة إلى ملف JSON احتياطي، أو استعد نسخة سابقة إلى هذا المتصفح.',
  exportBackupBtn: 'تصدير نسخة احتياطية (.json)',
  importBackupBtn: 'استيراد نسخة احتياطية (.json)',
  backupExported: 'تم تنزيل ملف النسخ الاحتياطي.',
  backupImportedResult: 'تم استيراد {imported} ملاحظة (وتخطي {skipped}).',
  backupImportFailed: 'تعذّر استيراد ملف النسخ الاحتياطي.',
  storagePersistedLabel: 'ثبات تخزين المتصفح',
  storagePersistedYes: 'محمي (التخزين الدائم مفعّل)',
  storagePersistedDefault: 'عادي (ثبّت PWA أو صدّر نسخًا احتياطية بانتظام)',
  settingsPwaInstallTitle: 'تثبيت تطبيق الويب (PWA)',
  settingsPwaInstallDesc: 'ثبّت تشيركوت على شاشتك الرئيسية أو سطح المكتب للعمل دون إنترنت بدون مثبّتات تقليدية.',
  settingsPwaInstallBtn: 'تثبيت تشيركوت',
  settingsPwaIosHint: 'على متصفح Safari في iPhone/iPad، اضغط على مشاركة ثم اختر "إضافة إلى الشاشة الرئيسية".',
  settingsPwaBrowserMenuHint: 'افتح قائمة المتصفح واختر "تثبيت التطبيق" أو "إضافة إلى الشاشة الرئيسية".',
  settingsPwaInstalled: 'مثبّت كتطبيق ويب يعمل دون إنترنت',
  pwaUpdateTitle: 'يتوفر إصدار ويب جديد',
  pwaUpdateDesc: 'أعد تحميل تشيركوت لتطبيق أحدث إصدار دون اتصال.',
  pwaReloadNow: 'إعادة التحميل والتحديث',
  settingsWebLocalFirstDesc: 'تخزين محلي في IndexedDB بالمتصفح مع تشفير AES-256-GCM وPBKDF2 عبر Web Crypto بدون أي تتبع.',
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

export function formatTrashDaysLeft(
  deletedAt: string | null | undefined,
  lang: AppLanguage
): string {
  const retentionMs = 30 * 86_400_000;
  const deletedMs = deletedAt ? new Date(deletedAt).getTime() : Date.now();
  const remainingMs = Math.max(0, deletedMs + retentionMs - Date.now());
  const daysLeft = Math.max(0, Math.ceil(remainingMs / 86_400_000));
  const num = (n: number) =>
    lang === 'bn' ? toBengaliDigits(n) : lang === 'ar' ? toArabicDigits(n) : String(n);

  if (lang === 'bn') {
    return `${num(daysLeft)} দিন বাকি`;
  }
  if (lang === 'ar') {
    return `متبقي ${num(daysLeft)} يوم`;
  }
  return daysLeft === 1 ? '1 day left' : `${daysLeft} days left`;
}
