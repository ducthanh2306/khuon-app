import { Appearance } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AppSettings,
  ExpenseBudgetConfig,
  ExpenseEntry,
  NormalizerOptions,
  PomodoroSessionRecord,
  PomodoroStats,
  PomodoroTask,
  QrHistoryItem,
  SavedBankAccount,
  SnippetItem,
  StudySubject,
  ThemeMode,
  TimeTaskItem,
} from '../types/app';
import { DEFAULT_NORMALIZER_OPTIONS } from '../engines/textNormalizer';
import {
  createDefaultBudgetConfig,
  getLocalDateKey,
} from '../engines/expenseEngine';
import { createDefaultSettings } from '../theme/tokens';

const KEYS = {
  snippets: '@khuon/snippets_v1',
  qrHistory: '@khuon/qr_history_v1',
  theme: '@khuon/theme_v1',
  settings: '@khuon/settings_v1',
  normalizerOptions: '@khuon/norm_opts_v1',
  draftInput: '@khuon/draft_input_v1',
  savedBanks: '@khuon/saved_banks_v1',
  pomodoroTasks: '@khuon/pomo_tasks_v1',
  pomodoroStats: '@khuon/pomo_stats_v1',
  pomodoroHistory: '@khuon/pomo_history_v1',
  timeTasks: '@khuon/time_tasks_v1',
  studySubjects: '@khuon/study_subjects_v1',
  expenses: '@khuon/expenses_v1',
  budgetConfig: '@khuon/budget_cfg_v1',
};

const SEED_SNIPPETS: SnippetItem[] = [
  {
    id: 'seed-bank-1',
    title: 'Số TK nhận chuyển khoản (Mẫu)',
    content: 'MB Bank · 090123456789 · NGUYEN VAN A',
    category: 'bank',
    pinned: true,
    sensitive: false,
    copyCount: 12,
    createdAt: 1764000000000,
    updatedAt: 1764000000000,
  },
  {
    id: 'seed-reply-1',
    title: 'Xác nhận giao đơn (Mẫu biến số)',
    content:
      'Chào {{tên}}, đơn hàng {{mã_đơn}} dự kiến giao ngày {{ngày}}. Anh/chị giữ máy giúp em nhé!',
    category: 'reply',
    pinned: true,
    sensitive: false,
    copyCount: 8,
    createdAt: 1764000100000,
    updatedAt: 1764000100000,
  },
  {
    id: 'seed-code-1',
    title: 'Mã số thuế / CCCD (Ẩn bảo mật)',
    content: '079095001234',
    category: 'code',
    pinned: false,
    sensitive: true,
    copyCount: 4,
    createdAt: 1764000200000,
    updatedAt: 1764000200000,
  },
  {
    id: 'seed-addr-1',
    title: 'Địa chỉ nhận hàng cố định',
    content: 'Số 12 Nguyễn Thị Minh Khai, P. Bến Nghé, Q.1, TP.HCM',
    category: 'address',
    pinned: false,
    sensitive: false,
    copyCount: 5,
    createdAt: 1764000300000,
    updatedAt: 1764000300000,
  },
];

const SEED_SUBJECTS: StudySubject[] = [
  {
    id: 'subj-seed-1',
    name: 'Giải tích / Toán cao cấp',
    code: 'MATH101',
    examDate: 'Giữa kỳ',
    studyStrategy:
      'Làm trước dạng bài mẫu từng chương (vi phân, tích phân, chuỗi), chia Pomodoro 25p giải 5 bài không nhìn lời giải rồi mới dò.',
    examStrategy:
      'Đọc lướt toàn đề 3 phút, chốt câu tích phân/giới hạn dễ trước để giữ tâm lý. Luôn kiểm tra lại điều kiện biên và dấu.',
    keyKnowledge:
      '• Quy tắc L’Hôpital khi dạng 0/0 hoặc ∞/∞\n• Tích phân từng phần: Nhất log - Nhì đa - Tam lượng - Tứ mũ\n• Chuỗi Taylor cơ bản tại x = 0',
    confidence: 4,
    updatedAt: 1764000000000,
  },
];

const SEED_TIME_TASKS: TimeTaskItem[] = [
  {
    id: 'tt-seed-1',
    listType: 'todo',
    title: 'Hoàn thành 2 phiên Pomodoro ôn tập trọng tâm',
    done: false,
    priority: 'high',
    createdAt: 1764000000000,
  },
  {
    id: 'tt-seed-2',
    listType: 'noto',
    title: 'Không lướt mạng xã hội trước khi xong việc chính',
    done: false,
    priority: 'high',
    createdAt: 1764000000000,
  },
];

function safeParseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function saveSnippets(items: SnippetItem[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.snippets, JSON.stringify(items));
}

export async function saveQrHistory(items: QrHistoryItem[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.qrHistory, JSON.stringify(items.slice(0, 60)));
}

export async function saveAppSettings(settings: AppSettings): Promise<void> {
  await AsyncStorage.multiSet([
    [KEYS.settings, JSON.stringify(settings)],
    [KEYS.theme, settings.themeMode],
  ]);
}

export async function saveSavedBanks(banks: SavedBankAccount[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.savedBanks, JSON.stringify(banks.slice(0, 40)));
}

export async function savePomodoroTasks(tasks: PomodoroTask[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.pomodoroTasks, JSON.stringify(tasks.slice(0, 60)));
}

export async function savePomodoroStats(stats: PomodoroStats): Promise<void> {
  await AsyncStorage.setItem(KEYS.pomodoroStats, JSON.stringify(stats));
}

export async function savePomodoroHistory(
  records: PomodoroSessionRecord[]
): Promise<void> {
  await AsyncStorage.setItem(
    KEYS.pomodoroHistory,
    JSON.stringify(records.slice(0, 500))
  );
}

export async function saveTimeTasks(tasks: TimeTaskItem[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.timeTasks, JSON.stringify(tasks.slice(0, 120)));
}

export async function saveStudySubjects(subjects: StudySubject[]): Promise<void> {
  await AsyncStorage.setItem(
    KEYS.studySubjects,
    JSON.stringify(subjects.slice(0, 60))
  );
}

export async function saveExpenses(entries: ExpenseEntry[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.expenses, JSON.stringify(entries));
}

export async function saveBudgetConfig(cfg: ExpenseBudgetConfig): Promise<void> {
  await AsyncStorage.setItem(KEYS.budgetConfig, JSON.stringify(cfg));
}

export interface HydratedAppState {
  settings: AppSettings;
  snippets: SnippetItem[];
  qrHistory: QrHistoryItem[];
  savedBanks: SavedBankAccount[];
  pomodoroTasks: PomodoroTask[];
  pomodoroStats: PomodoroStats;
  pomodoroHistory: PomodoroSessionRecord[];
  timeTasks: TimeTaskItem[];
  studySubjects: StudySubject[];
  expenses: ExpenseEntry[];
  budgetConfig: ExpenseBudgetConfig;
  normOptions: NormalizerOptions;
  draftInput: string;
}

export async function hydrateAppState(): Promise<HydratedAppState> {
  const fallbackMode: ThemeMode =
    Appearance.getColorScheme() === 'dark' ? 'charcoal' : 'paper';
  const defaultSettings = createDefaultSettings(fallbackMode);
  const todayKey = getLocalDateKey();
  const defaultPomoStats: PomodoroStats = {
    todayDate: todayKey,
    todayCount: 0,
    totalSessions: 0,
    totalMinutes: 0,
  };
  const defaultBudget = createDefaultBudgetConfig();

  try {
    const keyList = [
      KEYS.settings,
      KEYS.theme,
      KEYS.snippets,
      KEYS.qrHistory,
      KEYS.savedBanks,
      KEYS.pomodoroTasks,
      KEYS.pomodoroStats,
      KEYS.pomodoroHistory,
      KEYS.timeTasks,
      KEYS.studySubjects,
      KEYS.expenses,
      KEYS.budgetConfig,
      KEYS.normalizerOptions,
      KEYS.draftInput,
    ];
    const pairs = await AsyncStorage.multiGet(keyList);
    const map = new Map<string, string | null>(pairs);

    // Settings (with legacy theme migration)
    const rawSettings = map.get(KEYS.settings);
    let settings = defaultSettings;
    if (rawSettings) {
      settings = { ...defaultSettings, ...safeParseJson(rawSettings, {}) };
    } else {
      const legacyTheme = map.get(KEYS.theme);
      if (legacyTheme === 'charcoal' || legacyTheme === 'paper') {
        settings = { ...defaultSettings, themeMode: legacyTheme };
      }
    }

    // Snippets (seed only when key doesn't exist yet)
    const rawSnippets = map.get(KEYS.snippets);
    let snippets = SEED_SNIPPETS;
    if (rawSnippets === null || rawSnippets === undefined) {
      await AsyncStorage.setItem(KEYS.snippets, JSON.stringify(SEED_SNIPPETS));
    } else {
      const parsed = safeParseJson<unknown>(rawSnippets, SEED_SNIPPETS);
      snippets = Array.isArray(parsed) ? (parsed as SnippetItem[]) : SEED_SNIPPETS;
    }

    const parsedHistory = safeParseJson<unknown>(map.get(KEYS.qrHistory), []);
    const qrHistory = Array.isArray(parsedHistory)
      ? (parsedHistory as QrHistoryItem[])
      : [];

    const parsedBanks = safeParseJson<unknown>(map.get(KEYS.savedBanks), []);
    const savedBanks = Array.isArray(parsedBanks)
      ? (parsedBanks as SavedBankAccount[])
      : [];

    const parsedPomoTasks = safeParseJson<unknown>(map.get(KEYS.pomodoroTasks), []);
    const pomodoroTasks = Array.isArray(parsedPomoTasks)
      ? (parsedPomoTasks as PomodoroTask[])
      : [];

    const rawStats = safeParseJson<Partial<PomodoroStats>>(
      map.get(KEYS.pomodoroStats),
      {}
    );
    const pomodoroStats: PomodoroStats = {
      todayDate: todayKey,
      todayCount: rawStats.todayDate === todayKey ? Number(rawStats.todayCount || 0) : 0,
      totalSessions: Number(rawStats.totalSessions || 0),
      totalMinutes: Number(rawStats.totalMinutes || 0),
    };

    const parsedPomoHistory = safeParseJson<unknown>(
      map.get(KEYS.pomodoroHistory),
      []
    );
    const pomodoroHistory = Array.isArray(parsedPomoHistory)
      ? (parsedPomoHistory as PomodoroSessionRecord[])
      : [];

    const rawTimeTasks = map.get(KEYS.timeTasks);
    let timeTasks = SEED_TIME_TASKS;
    if (rawTimeTasks === null || rawTimeTasks === undefined) {
      await AsyncStorage.setItem(KEYS.timeTasks, JSON.stringify(SEED_TIME_TASKS));
    } else {
      const parsed = safeParseJson<unknown>(rawTimeTasks, SEED_TIME_TASKS);
      timeTasks = Array.isArray(parsed) ? (parsed as TimeTaskItem[]) : SEED_TIME_TASKS;
    }

    const rawSubjects = map.get(KEYS.studySubjects);
    let studySubjects = SEED_SUBJECTS;
    if (rawSubjects === null || rawSubjects === undefined) {
      await AsyncStorage.setItem(
        KEYS.studySubjects,
        JSON.stringify(SEED_SUBJECTS)
      );
    } else {
      const parsed = safeParseJson<unknown>(rawSubjects, SEED_SUBJECTS);
      studySubjects = Array.isArray(parsed)
        ? (parsed as StudySubject[])
        : SEED_SUBJECTS;
    }

    const parsedExpenses = safeParseJson<unknown>(map.get(KEYS.expenses), []);
    const expenses = Array.isArray(parsedExpenses)
      ? (parsedExpenses as ExpenseEntry[])
      : [];

    const rawBudget = safeParseJson<Partial<ExpenseBudgetConfig>>(
      map.get(KEYS.budgetConfig),
      {}
    );
    const budgetConfig: ExpenseBudgetConfig = {
      monthlyBudget:
        typeof rawBudget.monthlyBudget === 'number'
          ? rawBudget.monthlyBudget
          : defaultBudget.monthlyBudget,
      dailySafeLimitOverride:
        typeof rawBudget.dailySafeLimitOverride === 'number'
          ? rawBudget.dailySafeLimitOverride
          : 0,
      categoryLimits: rawBudget.categoryLimits ?? {},
    };

    const normOptions = {
      ...DEFAULT_NORMALIZER_OPTIONS,
      ...safeParseJson<Partial<NormalizerOptions>>(
        map.get(KEYS.normalizerOptions),
        {}
      ),
    };
    const draftInput = map.get(KEYS.draftInput) ?? '';

    return {
      settings,
      snippets,
      qrHistory,
      savedBanks,
      pomodoroTasks,
      pomodoroStats,
      pomodoroHistory,
      timeTasks,
      studySubjects,
      expenses,
      budgetConfig,
      normOptions,
      draftInput,
    };
  } catch {
    return {
      settings: defaultSettings,
      snippets: SEED_SNIPPETS,
      qrHistory: [],
      savedBanks: [],
      pomodoroTasks: [],
      pomodoroStats: defaultPomoStats,
      pomodoroHistory: [],
      timeTasks: SEED_TIME_TASKS,
      studySubjects: SEED_SUBJECTS,
      expenses: [],
      budgetConfig: defaultBudget,
      normOptions: DEFAULT_NORMALIZER_OPTIONS,
      draftInput: '',
    };
  }
}
