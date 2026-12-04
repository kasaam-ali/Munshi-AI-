import React, { createContext, useContext, useState } from 'react';

export type Language = 'roman' | 'urdu';

export interface Translations {
  // Brand & App
  brandName: string;
  shopName: string;
  loadingKhata: string;
  backendErrorTitle: string;
  backendErrorHint: string;
  retryConnection: string;

  // Navigation
  navEntry: string;
  navEntryMobile: string;
  navHome: string;
  navHomeMobile: string;
  navCustomers: string;
  navCustomersMobile: string;
  navClosing: string;
  navClosingMobile: string;
  navWeekly: string;
  navWeeklyMobile: string;
  liveSheet: string;
  sheetShort: string;
  sheetSynced: string;
  localKhataDb: string;
  syncedShort: string;
  localShort: string;
  judgeInspector: string;
  judgeShort: string;
  splashSyncing: string;

  // Transaction Type Human Badges
  badgeCashSale: string;
  badgeVasooli: string;
  badgeUdhaar: string;

  // Entry & Home extras
  entryTitle: string;
  entrySubtitle: string;
  khataDekhein: string;
  newEntryCta: string;
  salesPlusVasooli: string;
  moreCount: (count: number) => string;
  batchEntriesNotice: (count: number) => string;
  audioPreparing: string;
  limitBtnShort: string;

  // Notifications
  alertsScheduleTitle: string;
  markReadBtn: string;
  filterAll: string;
  filterStock: string;
  filterClosing: string;
  filterVasooli: string;
  noCategoryAlerts: string;

  // Home Page
  homeTitle: string;
  homeSubtitle: string;
  openLiveSheet: string;
  totalLenaHai: string;
  overdueSuffix: string;
  acrossCustomers: (count: number) => string;
  aajKiSale: string;
  cashPlusUdhaar: string;
  cashVsUdhaar: string;
  cashIn: string;
  udhaarOut: string;
  voiceEntry: string;
  receiptParchi: string;
  micNotSupported: string;
  micPermissionDenied: string;
  voiceListening: string;
  voicePreparing: string;
  receiptScanning: string;
  scanningFile: (name: string) => string;
  micActivePrompt: string;
  micIdlePrompt: string;
  quickTextPlaceholder: string;
  uploadPrompt: string;
  uploadHint: string;
  quickDemoSamples: string;
  sampleTariq: string;
  sampleCash: string;
  sampleEasypaisa: string;
  sampleParchi: string;
  recentLedger: string;
  entriesCount: (count: number) => string;
  noTransactionsYet: string;
  khataEntryFallback: string;
  balLabel: string;
  khataUpdatedToast: (name: string, amountFormatted: string, synced: boolean) => string;
  innerLoopTitle: string;

  // Proposal Card
  duplicateBlockedTitle: string;
  verificationSlipTitle: string;
  sourceLabel: string;
  fraudGuardTid: (tid: string) => string;
  duplicateTidFallback: string;
  creditLimitExceeded: string;
  limitWord: string;
  creditLimitBody: (name: string, currentFormatted: string, projectedFormatted: string) => string;
  overrideCreditLimit: string;
  customerLabel: string;
  existingKhata: string;
  newCustomer: string;
  ambiguousSuffix: string;
  entryTypeLabel: string;
  typeUdhaar: string;
  typePayment: string;
  typeCashSale: string;
  amountPkrLabel: string;
  enterAmountPrompt: string;
  itemsLabel: string;
  listenUrduSummary: string;
  dismissBlockedAlert: string;
  cancel: string;
  syncing: string;
  confirmAndSync: string;

  // Customers Page
  customersTitle: string;
  customersSubtitle: string;
  searchCustomersPlaceholder: string;
  noCustomerFound: string;
  colCustomer: string;
  colStatus: string;
  colCreditUtil: string;
  colUdhaarBalance: string;
  colActions: string;
  daysOverdueBadge: (days: number) => string;
  limitBreachedBadge: string;
  statusActive: string;
  statusSettled: string;
  pctUsed: (pct: number) => string;
  limitLabel: (limitFormatted: string) => string;
  noLimitSet: string;
  whatsappBtn: string;
  adjustLimitBtn: string;
  updatingBtn: string;
  lenaHaiLabel: string;
  limitUsageLabel: string;
  limitUpdatedToast: (name: string, limitFormatted: string, synced: boolean) => string;
  customersLoopTitle: string;

  // Closing Page
  closingTitle: string;
  closingSubtitle: string;
  runClosingBtn: string;
  closingRunningBtn: string;
  closingEmptyTitle: string;
  closingEmptyHint: string;
  transactionsCount: (count: number) => string;
  syncedToClosings: string;
  savedToLocalDb: string;
  aajKiKulSale: string;
  cashOnlineIn: string;
  nayaUdhaarOut: string;
  cashOnlinePctLabel: (pct: number) => string;
  udhaarOutPctLabel: (pct: number) => string;
  closingAudioBtn: string;
  closingAudioTitle: string;
  closingLoopTitle: string;
  customerBreakdownTitle: string;
  noActivityToday: string;
  udhaarPrefix: string;
  paidPrefix: string;
  overdueRiskFlagsTitle: string;
  noOverdueCustomers: string;
  daysOverdueText: (days: number) => string;

  // Weekly Radar Page
  weeklyTitle: string;
  weeklySubtitle: string;
  runWeeklyBtn: string;
  weeklyRunningBtn: string;
  weeklyEmptyTitle: string;
  weeklyEmptyHint: string;
  sales7d: string;
  cashIn7d: string;
  udhaarOut7d: string;
  recoveryRate: string;
  weeklyLoopTitle: string;
  restockRadarTitle: string;
  noRestockAlerts: string;
  sold7dLabel: (units: number, spikePct: number) => string;
  last48hLabel: string;
  unitsWord: string;
  priorDailyAvg: (avg: string) => string;
  orderLabel: string;
  orderOnWhatsapp: string;
  topDebtorsTitle: string;
  activeBalanceText: string;
  vasooliBtn: string;
  weeklyAudioBtn: string;
  weeklyAudioTitle: string;

  // Shared Components
  stopBtn: string;
  googleSheetsSynced: string;
  localDbCommitted: string;
}

const ROMAN_TRANSLATIONS: Translations = {
  brandName: 'MunshiAI',
  shopName: 'Al-Madina Karyana',
  loadingKhata: 'MunshiAI Khata Load Ho Raha Hai...',
  backendErrorTitle: 'Backend Se Rabta Nahi Ho Saka',
  backendErrorHint: 'Make sure FastAPI server is running on port 8000.',
  retryConnection: 'Retry Connection',

  navEntry: 'Bol Kar',
  navEntryMobile: 'Bol Kar',
  navHome: 'Khata',
  navHomeMobile: 'Khata',
  navCustomers: 'Vasooli',
  navCustomersMobile: 'Vasooli',
  navClosing: 'Raat',
  navClosingMobile: 'Raat',
  navWeekly: 'Stock',
  navWeeklyMobile: 'Stock',
  liveSheet: 'Live Sheet',
  sheetShort: 'Sheet',
  sheetSynced: 'Sheet Synced',
  localKhataDb: 'Local Khata DB',
  syncedShort: 'Synced',
  localShort: 'Local',
  judgeInspector: 'Judge Inspector',
  judgeShort: 'Judge',
  splashSyncing: 'Syncing Khata, Google Sheets & Stock Radar...',

  badgeCashSale: 'Cash Sale',
  badgeVasooli: 'Vasooli',
  badgeUdhaar: 'Udhaar',

  entryTitle: 'Bol Kar / Receipt Entry',
  entrySubtitle: 'Urdu voice ya Easypaisa/parchi scan se nayi khata entry darj karein.',
  khataDekhein: 'Khata Dekhein',
  newEntryCta: 'New Entry',
  salesPlusVasooli: 'Sales + Vasooli',
  moreCount: (count) => `+${count} more`,
  batchEntriesNotice: (count) =>
    `${count} entries aik sath detect hui hain — har aik ko verify karke confirm karein:`,
  audioPreparing: 'Audio Tayyar Ho Raha Hai...',
  limitBtnShort: 'Limit',

  alertsScheduleTitle: 'Munshi Alerts & Schedule',
  markReadBtn: 'Mark read',
  filterAll: 'All',
  filterStock: 'Stock',
  filterClosing: '10 PM',
  filterVasooli: 'Vasooli',
  noCategoryAlerts: 'Is category mein koi alert nahi hai.',

  homeTitle: 'Aaj Ka Khata',
  homeSubtitle: 'Bol kar ya receipt scan kar ke rozana khata darj karein.',
  openLiveSheet: 'Open Live Sheet',
  totalLenaHai: 'Total Lena Hai',
  overdueSuffix: 'overdue',
  acrossCustomers: (count) => `Across ${count} active customers`,
  aajKiSale: 'Aaj Ki Sale',
  cashPlusUdhaar: 'Cash + Udhaar total business',
  cashVsUdhaar: 'Cash vs Udhaar (Aaj)',
  cashIn: 'Cash In',
  udhaarOut: 'Udhaar Out',
  voiceEntry: 'Voice Entry',
  receiptParchi: 'Receipt / Parchi',
  micNotSupported: 'Microphone browser mein supported nahi hai. Neeche text ya demo sample istemal karein.',
  micPermissionDenied: 'Mic permission nahi mili. Neeche text box ya demo buttons use karein.',
  voiceListening: 'Munshi aap ki aawaz samajh raha hai...',
  voicePreparing: 'Munshi entry tayyar kar raha hai...',
  receiptScanning: 'Receipt / Parchi scan ho rahi hai...',
  scanningFile: (name) => `Scanning ${name}...`,
  micActivePrompt: 'Sun raha hoon — stop karne ke liye dabayein',
  micIdlePrompt: 'Urdu ya Roman Urdu mein bolein',
  quickTextPlaceholder: 'Ya type karein: Tariq ko 1450 cheeni udhaar...',
  uploadPrompt: 'Easypaisa / JazzCash ya Parchi Upload Karein',
  uploadHint: 'PNG, JPG, WEBP — Click or drag & drop',
  quickDemoSamples: 'Quick Demo Samples',
  sampleTariq: 'Tariq 1,450 Udhaar',
  sampleCash: 'Cash Sale 2,200',
  sampleEasypaisa: 'Easypaisa Rs. 1,500',
  sampleParchi: 'Handwritten Parchi',
  recentLedger: 'Recent Ledger',
  entriesCount: (count) => `${count} entries`,
  noTransactionsYet: 'Abhi koi transaction nahi hai.',
  khataEntryFallback: 'Khata entry',
  balLabel: 'Bal',
  khataUpdatedToast: (name, amountFormatted, synced) =>
    `${name} ka khata update ho gaya (${amountFormatted}). ${
      synced ? 'Google Sheet bhi sync ho gayi!' : ''
    }`,
  innerLoopTitle: 'Real-Time Khata Intake & Fraud Guard',

  duplicateBlockedTitle: 'Duplicate Receipt Blocked',
  verificationSlipTitle: 'Verification Slip — Confirm Entry',
  sourceLabel: 'Source',
  fraudGuardTid: (tid) => `Fraud Guard: Duplicate TID (${tid})`,
  duplicateTidFallback:
    'Yeh Easypaisa/JazzCash TID pehle hi khate mein darj ho chuka hai. Dobara entry block kar di gayi hai.',
  creditLimitExceeded: 'Credit Limit Exceeded',
  limitWord: 'Limit',
  creditLimitBody: (name, currentFormatted, projectedFormatted) =>
    `${name} ka mojooda balance ${currentFormatted} hai. Is entry ke baad ${projectedFormatted} ho jaye ga.`,
  overrideCreditLimit: 'Override Credit Limit & Allow Udhaar',
  customerLabel: 'Customer',
  existingKhata: 'Existing khata',
  newCustomer: 'New customer',
  ambiguousSuffix: ' (ambiguous)',
  entryTypeLabel: 'Entry Type',
  typeUdhaar: 'UDHAAR (Credit)',
  typePayment: 'VASOOLI / PAYMENT',
  typeCashSale: 'CASH SALE',
  amountPkrLabel: 'Amount (PKR)',
  enterAmountPrompt: 'Raqam darj karein',
  itemsLabel: 'Items',
  listenUrduSummary: 'Listen to Urdu summary',
  dismissBlockedAlert: 'Dismiss Blocked Alert',
  cancel: 'Cancel',
  syncing: 'Syncing...',
  confirmAndSync: 'Confirm & Sync to Sheet',

  customersTitle: 'Customers & Vasooli',
  customersSubtitle: 'Credit limits check karein aur 1-tap WhatsApp Vasooli reminder bhejein.',
  searchCustomersPlaceholder: 'Naam ya phone se talaash karein...',
  noCustomerFound: 'Koi customer nahi mila.',
  colCustomer: 'Customer',
  colStatus: 'Status',
  colCreditUtil: 'Credit Utilization',
  colUdhaarBalance: 'Udhaar Balance',
  colActions: 'Actions',
  daysOverdueBadge: (days) => `${days}d overdue`,
  limitBreachedBadge: 'Limit breached',
  statusActive: 'Active',
  statusSettled: 'Settled',
  pctUsed: (pct) => `${pct}% used`,
  limitLabel: (limitFormatted) => `Limit ${limitFormatted}`,
  noLimitSet: 'No limit set',
  whatsappBtn: 'WhatsApp',
  adjustLimitBtn: 'Adjust Limit',
  updatingBtn: 'Updating...',
  lenaHaiLabel: 'Lena Hai',
  limitUsageLabel: 'Limit Usage',
  limitUpdatedToast: (name, limitFormatted, synced) =>
    `${name} ki credit limit ${limitFormatted} kar di gayi.${synced ? ' (Google Sheet synced)' : ''}`,
  customersLoopTitle: 'Customer Risk & Deterministic Credit Limit Gate',

  closingTitle: 'Raat Ka Hisaab',
  closingSubtitle: '10 PM daily closing — kul sale, cash vasooli, naya udhaar aur Urdu brief.',
  runClosingBtn: 'Run 10 PM Closing',
  closingRunningBtn: 'Hisaab Tayyar Ho Raha Hai...',
  closingEmptyTitle: 'Abhi tak aaj ka Raat Ka Hisaab nahi chalaya gaya',
  closingEmptyHint: 'Upar "Run 10 PM Closing" button dabayein.',
  transactionsCount: (count) => `${count} transactions`,
  syncedToClosings: 'Synced to Closings_Reports',
  savedToLocalDb: 'Saved to Local Khata DB',
  aajKiKulSale: 'Aaj Ki Kul Sale',
  cashOnlineIn: 'Cash / Online In',
  nayaUdhaarOut: 'Naya Udhaar Out',
  cashOnlinePctLabel: (pct) => `Cash / Online In (${pct}%)`,
  udhaarOutPctLabel: (pct) => `Udhaar Out (${pct}%)`,
  closingAudioBtn: 'Munshi Brief Sunein',
  closingAudioTitle: 'Raat Ka Urdu Munshi Brief',
  closingLoopTitle: '10 PM Nightly Closing Autonomous Loop',
  customerBreakdownTitle: 'Customer-Wise Breakdown',
  noActivityToday: 'No customer activity today.',
  udhaarPrefix: 'Udhaar',
  paidPrefix: 'Paid',
  overdueRiskFlagsTitle: 'Overdue Risk Flags',
  noOverdueCustomers: 'Koi customer overdue nahi hai.',
  daysOverdueText: (days) => `${days} days overdue`,

  weeklyTitle: 'Hafta & Stock Radar',
  weeklySubtitle: '7-day cash recovery rate aur tez bikne wale items ki restock alerts.',
  runWeeklyBtn: 'Run Weekly & Stock Audit',
  weeklyRunningBtn: 'Audit Chal Raha Hai...',
  weeklyEmptyTitle: 'Weekly & Stock Radar abhi run nahi hua',
  weeklyEmptyHint: 'Upar "Run Weekly & Stock Audit" button dabayein.',
  sales7d: '7-Day Sales',
  cashIn7d: 'Cash In (7d)',
  udhaarOut7d: 'Udhaar Out (7d)',
  recoveryRate: 'Recovery Rate',
  weeklyLoopTitle: 'Weekly Pulse & Deterministic Item Velocity Detector',
  restockRadarTitle: 'Restock Radar',
  noRestockAlerts: 'Koi urgent restock alert nahi hai.',
  sold7dLabel: (units, spikePct) => `${units}x sold · +${spikePct}%`,
  last48hLabel: 'Last 48h:',
  unitsWord: 'units',
  priorDailyAvg: (avg) => `(Prior ${avg}/day)`,
  orderLabel: 'Order:',
  orderOnWhatsapp: 'Order on WhatsApp',
  topDebtorsTitle: 'Top Debtors (Vasooli Priority)',
  activeBalanceText: 'Active balance',
  vasooliBtn: 'Vasooli',
  weeklyAudioBtn: 'Haftay Ka Brief Sunein',
  weeklyAudioTitle: 'Weekly Urdu Munshi Summary',

  stopBtn: 'Rokein',
  googleSheetsSynced: 'Google Sheets Synced',
  localDbCommitted: 'Local DB Committed',
};

const URDU_TRANSLATIONS: Translations = {
  brandName: 'MunshiAI',
  shopName: 'المدینہ کریانہ',
  loadingKhata: 'منشی اے آئی کھاتہ لوڈ ہو رہا ہے...',
  backendErrorTitle: 'بیک اینڈ سے رابطہ نہیں ہو سکا',
  backendErrorHint: 'براہ کرم یقینی بنائیں کہ FastAPI سرور پورٹ 8000 پر چل رہا ہے۔',
  retryConnection: 'دوبارہ کوشش کریں',

  navEntry: 'اندراج',
  navEntryMobile: 'اندراج',
  navHome: 'کھاتہ',
  navHomeMobile: 'کھاتہ',
  navCustomers: 'گاہک',
  navCustomersMobile: 'گاہک',
  navClosing: 'رات',
  navClosingMobile: 'رات',
  navWeekly: 'اسٹاک',
  navWeeklyMobile: 'اسٹاک',
  liveSheet: 'لائیو شیٹ',
  sheetShort: 'شیٹ',
  sheetSynced: 'شیٹ سنک ہے',
  localKhataDb: 'لوکل کھاتہ ڈی بی',
  syncedShort: 'سنک',
  localShort: 'لوکل',
  judgeInspector: 'جج انسپکٹر',
  judgeShort: 'جج',
  splashSyncing: 'کھاتہ، گوگل شیٹس اور اسٹاک ریڈار سنک ہو رہا ہے...',

  badgeCashSale: 'نقد سیل',
  badgeVasooli: 'وصولی',
  badgeUdhaar: 'ادھار',

  entryTitle: 'بول کر یا رسید اندراج',
  entrySubtitle: 'اردو آواز یا ایزی پیسہ/پرچی اسکین سے نئی کھاتہ انٹری درج کریں۔',
  khataDekhein: 'کھاتہ دیکھیں',
  newEntryCta: 'نیا اندراج',
  salesPlusVasooli: 'نقد سیل + وصولی',
  moreCount: (count) => `+${count} مزید`,
  batchEntriesNotice: (count) =>
    `${count} اندراجات ایک ساتھ ملے ہیں — ہر ایک کی تصدیق کر کے محفوظ کریں:`,
  audioPreparing: 'آڈیو تیار ہو رہا ہے...',
  limitBtnShort: 'حد',

  alertsScheduleTitle: 'منشی الرٹس اور شیڈول',
  markReadBtn: 'سب پڑھا گیا',
  filterAll: 'سب',
  filterStock: 'اسٹاک',
  filterClosing: 'رات 10',
  filterVasooli: 'وصولی',
  noCategoryAlerts: 'اس زمرے میں کوئی الرٹ نہیں ہے۔',

  homeTitle: 'آج کا کھاتہ',
  homeSubtitle: 'بول کر یا رسید اسکین کر کے روزانہ کھاتہ درج کریں۔',
  openLiveSheet: 'لائیو شیٹ کھولیں',
  totalLenaHai: 'کل لینا ہے',
  overdueSuffix: 'واجب الادا',
  acrossCustomers: (count) => `کل ${count} فعال گاہک`,
  aajKiSale: 'آج کی سیل',
  cashPlusUdhaar: 'نقد اور ادھار کل کاروبار',
  cashVsUdhaar: 'نقد بمقابلہ ادھار (آج)',
  cashIn: 'نقد وصولی',
  udhaarOut: 'نیا ادھار',
  voiceEntry: 'بول کر لکھوائیں',
  receiptParchi: 'رسید یا پرچی',
  micNotSupported: 'اس براؤزر میں مائیکروفون سپورٹ نہیں ہے۔ نیچے ٹیکسٹ یا ڈیمو بٹن استعمال کریں۔',
  micPermissionDenied: 'مائیکروفون کی اجازت نہیں ملی۔ نیچے ٹیکسٹ باکس یا ڈیمو بٹن استعمال کریں۔',
  voiceListening: 'منشی آپ کی آواز سمجھ رہا ہے...',
  voicePreparing: 'منشی انٹری تیار کر رہا ہے...',
  receiptScanning: 'رسید یا پرچی اسکین ہو رہی ہے...',
  scanningFile: (name) => `${name} اسکین ہو رہی ہے...`,
  micActivePrompt: 'سن رہا ہوں — روکنے کے لیے دبائیں',
  micIdlePrompt: 'اردو یا رومن اردو میں بولیں',
  quickTextPlaceholder: 'یا ٹائپ کریں: طارق کو 1450 چینی ادھار...',
  uploadPrompt: 'ایزی پیسہ / جاز کیش یا پرچی اپ لوڈ کریں',
  uploadHint: 'PNG, JPG, WEBP — کلک کریں یا فائل یہاں چھوڑیں',
  quickDemoSamples: 'فوری ڈیمو مثالیں',
  sampleTariq: 'طارق 1,450 ادھار',
  sampleCash: 'نقد سیل 2,200',
  sampleEasypaisa: 'ایزی پیسہ Rs. 1,500',
  sampleParchi: 'ہاتھ کی لکھی پرچی',
  recentLedger: 'حالیہ کھاتہ اندراجات',
  entriesCount: (count) => `${count} اندراجات`,
  noTransactionsYet: 'ابھی تک کوئی لین دین درج نہیں ہوا۔',
  khataEntryFallback: 'کھاتہ اندراج',
  balLabel: 'بقایا',
  khataUpdatedToast: (name, amountFormatted, synced) =>
    `${name} کا کھاتہ اپ ڈیٹ ہو گیا (${amountFormatted})۔ ${
      synced ? 'گوگل شیٹ بھی سنک ہو گئی!' : ''
    }`,
  innerLoopTitle: 'ریئل ٹائم کھاتہ انٹیک اور فراڈ گارڈ',

  duplicateBlockedTitle: 'ڈپلیکیٹ رسید بلاک کر دی گئی',
  verificationSlipTitle: 'تصدیقی پرچی — انٹری کنفرم کریں',
  sourceLabel: 'ذریعہ',
  fraudGuardTid: (tid) => `فراڈ گارڈ: ڈپلیکیٹ TID (${tid})`,
  duplicateTidFallback:
    'یہ ایزی پیسہ یا جاز کیش TID پہلے ہی کھاتے میں درج ہو چکا ہے۔ دوبارہ اندراج روک دیا گیا ہے۔',
  creditLimitExceeded: 'ادھار کی حد سے تجاوز',
  limitWord: 'حد',
  creditLimitBody: (name, currentFormatted, projectedFormatted) =>
    `${name} کا موجودہ بقایا ${currentFormatted} ہے۔ اس اندراج کے بعد ${projectedFormatted} ہو جائے گا۔`,
  overrideCreditLimit: 'کریڈٹ لمٹ اوور رائیڈ کریں اور ادھار کی اجازت دیں',
  customerLabel: 'گاہک',
  existingKhata: 'موجودہ کھاتہ',
  newCustomer: 'نیا گاہک',
  ambiguousSuffix: ' (غیر واضح)',
  entryTypeLabel: 'اندراج کی قسم',
  typeUdhaar: 'ادھار (کریڈٹ)',
  typePayment: 'وصولی / ادائیگی',
  typeCashSale: 'نقد سیل',
  amountPkrLabel: 'رقم (روپے)',
  enterAmountPrompt: 'رقم درج کریں',
  itemsLabel: 'اشیاء',
  listenUrduSummary: 'اردو خلاصہ سنیں',
  dismissBlockedAlert: 'بلاک الرٹ بند کریں',
  cancel: 'منسوخ کریں',
  syncing: 'سیو ہو رہا ہے...',
  confirmAndSync: 'تصدیق اور سیو کریں',

  customersTitle: 'گاہک اور وصولی',
  customersSubtitle: 'ادھار کی حد چیک کریں اور ایک کلک پر واٹس ایپ وصولی یاددہانی بھیجیں۔',
  searchCustomersPlaceholder: 'نام یا فون نمبر سے تلاش کریں...',
  noCustomerFound: 'کوئی گاہک نہیں ملا۔',
  colCustomer: 'گاہک',
  colStatus: 'حیثیت',
  colCreditUtil: 'حد کا استعمال',
  colUdhaarBalance: 'واجب الادا بقایا',
  colActions: 'اقدامات',
  daysOverdueBadge: (days) => `${days} دن سے بقایا`,
  limitBreachedBadge: 'حد سے زیادہ',
  statusActive: 'فعال',
  statusSettled: 'حساب برابر',
  pctUsed: (pct) => `${pct}% استعمال`,
  limitLabel: (limitFormatted) => `حد ${limitFormatted}`,
  noLimitSet: 'کوئی حد مقرر نہیں',
  whatsappBtn: 'واٹس ایپ',
  adjustLimitBtn: 'حد کم کریں',
  updatingBtn: 'اپ ڈیٹ ہو رہا ہے...',
  lenaHaiLabel: 'لینا ہے',
  limitUsageLabel: 'حد کا استعمال',
  limitUpdatedToast: (name, limitFormatted, synced) =>
    `${name} کی کریڈٹ لمٹ ${limitFormatted} کر دی گئی۔${synced ? ' (گوگل شیٹ سنک)' : ''}`,
  customersLoopTitle: 'گاہک رسک اور کریڈٹ لمٹ گارڈ',

  closingTitle: 'رات کا حساب',
  closingSubtitle: 'رات 10 بجے کا روزانہ حساب — کل سیل، نقد وصولی، نیا ادھار اور اردو بریف۔',
  runClosingBtn: 'رات 10 بجے کا حساب چلائیں',
  closingRunningBtn: 'حساب تیار ہو رہا ہے...',
  closingEmptyTitle: 'ابھی تک آج کا رات کا حساب نہیں چلایا گیا',
  closingEmptyHint: 'اوپر "رات 10 بجے کا حساب چلائیں" بٹن دبائیں۔',
  transactionsCount: (count) => `${count} اندراجات`,
  syncedToClosings: 'Closings_Reports میں سنک ہو گیا',
  savedToLocalDb: 'لوکل کھاتہ ڈی بی میں محفوظ',
  aajKiKulSale: 'آج کی کل سیل',
  cashOnlineIn: 'نقد / آن لائن وصولی',
  nayaUdhaarOut: 'نیا ادھار',
  cashOnlinePctLabel: (pct) => `نقد / آن لائن (${pct}%)`,
  udhaarOutPctLabel: (pct) => `ادھار (${pct}%)`,
  closingAudioBtn: 'منشی بریف سنیں',
  closingAudioTitle: 'رات کا اردو منشی بریف',
  closingLoopTitle: 'رات 10 بجے کا خودکار کلوزنگ لوپ',
  customerBreakdownTitle: 'گاہک کے حساب سے تفصیل',
  noActivityToday: 'آج کسی گاہک کا لین دین نہیں ہوا۔',
  udhaarPrefix: 'ادھار',
  paidPrefix: 'وصولی',
  overdueRiskFlagsTitle: 'تاخیر والے گاہک',
  noOverdueCustomers: 'کوئی گاہک تاخیر کا شکار نہیں ہے۔',
  daysOverdueText: (days) => `${days} دن تاخیر`,

  weeklyTitle: 'ہفتہ اور اسٹاک ریڈار',
  weeklySubtitle: '7 دن کی نقد وصولی کی شرح اور تیز بکنے والی اشیاء کے اسٹاک الرٹس۔',
  runWeeklyBtn: 'ہفتہ وار اور اسٹاک آڈٹ چلائیں',
  weeklyRunningBtn: 'آڈٹ چل رہا ہے...',
  weeklyEmptyTitle: 'ہفتہ وار اور اسٹاک ریڈار ابھی تک نہیں چلایا گیا',
  weeklyEmptyHint: 'اوپر "ہفتہ وار اور اسٹاک آڈٹ چلائیں" بٹن دبائیں۔',
  sales7d: '7 دن کی سیل',
  cashIn7d: 'نقد وصولی (7 دن)',
  udhaarOut7d: 'ادھار (7 دن)',
  recoveryRate: 'وصولی کی شرح',
  weeklyLoopTitle: 'ہفتہ وار پلس اور اسٹاک رفتار ڈیٹیکٹر',
  restockRadarTitle: 'اسٹاک ریڈار',
  noRestockAlerts: 'اس وقت کوئی فوری اسٹاک الرٹ نہیں ہے۔',
  sold7dLabel: (units, spikePct) => `${units}x فروخت · +${spikePct}%`,
  last48hLabel: 'گزشتہ 48 گھنٹے:',
  unitsWord: 'یونٹس',
  priorDailyAvg: (avg) => `(پچھلا اوسط ${avg}/دن)`,
  orderLabel: 'آرڈر:',
  orderOnWhatsapp: 'واٹس ایپ پر آرڈر کریں',
  topDebtorsTitle: 'بڑے مقروض (وصولی ترجیح)',
  activeBalanceText: 'موجودہ بقایا',
  vasooliBtn: 'وصولی',
  weeklyAudioBtn: 'ہفتے کا بریف سنیں',
  weeklyAudioTitle: 'ہفتہ وار اردو منشی خلاصہ',

  stopBtn: 'روکیں',
  googleSheetsSynced: 'گوگل شیٹس سنک ہے',
  localDbCommitted: 'لوکل ڈی بی میں محفوظ',
};

interface LanguageContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: Translations;
  isUrdu: boolean;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguage] = useState<Language>('roman');

  const value: LanguageContextValue = {
    language,
    setLanguage,
    t: language === 'urdu' ? URDU_TRANSLATIONS : ROMAN_TRANSLATIONS,
    isUrdu: language === 'urdu',
  };

  return React.createElement(LanguageContext.Provider, { value }, children);
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
