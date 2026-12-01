export type ThemeMode = 'paper' | 'charcoal';

export type TabKey = 'vault' | 'qr' | 'ocr' | 'time' | 'expense';

export type AccentColorId =
  | 'vermilion'
  | 'cobalt'
  | 'emerald'
  | 'amber'
  | 'crimson'
  | 'indigo';

export type FontFamilyId =
  | 'momotrust'
  | 'inter'
  | 'jakarta'
  | 'vietnam'
  | 'mono'
  | 'system'
  | 'serif';

export type FontScaleId = 'small' | 'normal' | 'large' | 'xlarge';

export type InkContrastId = 'default' | 'high' | 'warm';

export type OcrLangMode =
  | 'auto'
  | 'latin'
  | 'japanese'
  | 'korean'
  | 'chinese';

export interface AppSettings {
  themeMode: ThemeMode;
  accentColor: AccentColorId;
  fontFamily: FontFamilyId;
  fontScale: FontScaleId;
  inkContrast: InkContrastId;
  hapticsEnabled: boolean;
  autoNormalizeOcr: boolean;
  defaultOcrLang: OcrLangMode;
  vietqrClientId: string;
  vietqrApiKey: string;
  pomodoroMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
}

export type NormalizerPresetId =
  | 'document'
  | 'message'
  | 'list'
  | 'code'
  | 'custom';

export interface NormalizerOptions {
  fixDiacritics: boolean;
  modernTonePlacement: boolean; // hòa / thúy vs hoà / thuý
  stripInvisible: boolean;
  unwrapLines: boolean;
  fixPunctuationSpacing: boolean;
  normalizeBullets: boolean;
  autoCapitalize: boolean;
  straightenQuotes: boolean;
  formatAsNumberedList: boolean;
  dedupeLines?: boolean;
  removeTones?: boolean;
  sortLines?: boolean;
}

export interface ExtractedEntities {
  phones: string[];
  emails: string[];
  urls: string[];
  codes: string[];
}

export interface NormalizerStats {
  charsBefore: number;
  charsAfter: number;
  linesBefore: number;
  linesAfter: number;
  invisibleRemoved: number;
  diacriticsFixed: number;
  linesMerged: number;
  spacesNormalized: number;
}

export interface NormalizerResult {
  output: string;
  stats: NormalizerStats;
  entities: ExtractedEntities;
}

export type SnippetCategory =
  | 'bank'
  | 'code'
  | 'reply'
  | 'address'
  | 'work'
  | 'other';

export interface SnippetItem {
  id: string;
  title: string;
  content: string;
  imageUri?: string;
  category: SnippetCategory;
  pinned: boolean;
  sensitive: boolean;
  copyCount: number;
  createdAt: number;
  updatedAt: number;
}

export type QrKind = 'vietqr' | 'wifi' | 'url' | 'vcard' | 'text';

export interface ParsedVietQr {
  kind: 'vietqr';
  bankBin: string;
  bankName: string;
  bankShortName: string;
  accountNumber: string;
  amount?: string;
  purpose?: string;
  raw: string;
}

export interface ParsedWifiQr {
  kind: 'wifi';
  ssid: string;
  password: string;
  security: string;
  hidden: boolean;
  raw: string;
}

export interface ParsedUrlQr {
  kind: 'url';
  url: string;
  host: string;
  protocol: string;
  raw: string;
}

export interface ParsedVcardQr {
  kind: 'vcard';
  name: string;
  phones: string[];
  emails: string[];
  org?: string;
  address?: string;
  raw: string;
}

export interface ParsedTextQr {
  kind: 'text';
  text: string;
  raw: string;
}

export type ParsedQrPayload =
  | ParsedVietQr
  | ParsedWifiQr
  | ParsedUrlQr
  | ParsedVcardQr
  | ParsedTextQr;

export interface QrHistoryItem {
  id: string;
  raw: string;
  kind: QrKind;
  summary: string;
  scannedAt: number;
}

export interface SavedBankAccount {
  id: string;
  bankBin: string;
  accountNumber: string;
  accountName?: string;
  label?: string;
  pinned?: boolean;
  useCount: number;
  updatedAt: number;
}

export type PomodoroMode = 'focus' | 'short' | 'long';

export interface PomodoroTask {
  id: string;
  title: string;
  done: boolean;
  estimatedPomos: number;
  completedPomos: number;
  createdAt: number;
}

export interface PomodoroStats {
  todayDate: string; // YYYY-MM-DD
  todayCount: number;
  totalSessions: number;
  totalMinutes: number;
}

export interface PomodoroSessionRecord {
  id: string;
  dateStr: string; // YYYY-MM-DD local date
  completedAt: number; // epoch ms
  durationMinutes: number;
  taskTitle: string;
  cycleNumber: number;
}

export type TimeListType = 'todo' | 'noto';

export interface TimeTaskItem {
  id: string;
  listType: TimeListType;
  title: string;
  done: boolean;
  priority: 'high' | 'normal';
  createdAt: number;
}

export interface StudySubject {
  id: string;
  name: string;
  code?: string;
  examDate?: string;
  studyStrategy: string;
  examStrategy: string;
  keyKnowledge: string;
  confidence: 1 | 2 | 3 | 4 | 5;
  updatedAt: number;
}

export type ExpenseCategoryId =
  | 'food'
  | 'transport'
  | 'shopping'
  | 'bills'
  | 'health'
  | 'study'
  | 'other';

export interface ExpenseEntry {
  id: string;
  amount: number;
  category: ExpenseCategoryId;
  note: string;
  dateStr: string; // YYYY-MM-DD
  createdAt: number;
}

export interface ExpenseBudgetConfig {
  monthlyBudget: number;
  dailySafeLimitOverride: number; // 0 = auto calculate remaining / days left
  categoryLimits: Partial<Record<ExpenseCategoryId, number>>;
}

export interface QuickExpenseDraft {
  id: string;
  amount?: number;
  category?: ExpenseCategoryId;
  note?: string;
}
