import { ExpenseBudgetConfig, ExpenseCategoryId, ExpenseEntry } from '../types/app';

export interface ExpenseCategoryMeta {
  id: ExpenseCategoryId;
  label: string;
  short: string;
  color: string;
}

export const EXPENSE_CATEGORIES: ExpenseCategoryMeta[] = [
  { id: 'food', label: 'Ăn uống', short: 'ĂN UỐNG', color: '#E5A00D' },
  { id: 'transport', label: 'Di chuyển', short: 'DI CHUYỂN', color: '#4CAF7A' },
  { id: 'shopping', label: 'Mua sắm', short: 'MUA SẮM', color: '#DF4C5A' },
  { id: 'bills', label: 'Hóa đơn', short: 'HÓA ĐƠN', color: '#2F6FE4' },
  { id: 'study', label: 'Học tập', short: 'HỌC TẬP', color: '#8B5CF6' },
  { id: 'health', label: 'Sức khỏe', short: 'SỨC KHỎE', color: '#0D9488' },
  { id: 'other', label: 'Khác', short: 'KHÁC', color: '#64748B' },
];

export const EXPENSE_CATEGORY_MAP: Record<ExpenseCategoryId, ExpenseCategoryMeta> =
  EXPENSE_CATEGORIES.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<ExpenseCategoryId, ExpenseCategoryMeta>
  );

export function createDefaultBudgetConfig(): ExpenseBudgetConfig {
  return {
    monthlyBudget: 6000000,
    dailySafeLimitOverride: 0,
    categoryLimits: {},
  };
}

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatVnd(amount: number, compact = false): string {
  const safe = Math.round(Number.isFinite(amount) ? amount : 0);
  if (compact) {
    const abs = Math.abs(safe);
    const sign = safe < 0 ? '-' : '';
    if (abs >= 1_000_000) {
      const m = abs / 1_000_000;
      const str = Number.isInteger(m) ? String(m) : m.toFixed(1).replace(/\.0$/, '');
      return `${sign}${str}tr`;
    }
    if (abs >= 1_000) {
      return `${sign}${Math.round(abs / 1_000)}k`;
    }
  }
  return `${safe.toLocaleString('vi-VN')} đ`;
}

export function getDaysInMonth(year: number, monthIndex0: number): number {
  return new Date(year, monthIndex0 + 1, 0).getDate();
}

export interface MonthlyBudgetSnapshot {
  monthKey: string; // YYYY-MM
  monthlyBudget: number;
  monthSpent: number;
  monthRemaining: number;
  todaySpent: number;
  yesterdaySpent: number;
  daysTotal: number;
  daysLeftIncludingToday: number;
  autoDailySafeLimit: number;
  dailySafeLimit: number; // respects override if > 0
  todaySafeRemaining: number;
  isUsingOverride: boolean;
  isOverDailySafe: boolean;
  isOverMonthlyBudget: boolean;
}

export function computeMonthlyBudgetSnapshot(
  expenses: ExpenseEntry[],
  config: ExpenseBudgetConfig,
  now: Date = new Date()
): MonthlyBudgetSnapshot {
  const todayKey = getLocalDateKey(now);
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const yesterdayKey = getLocalDateKey(yesterday);
  const year = now.getFullYear();
  const month0 = now.getMonth();
  const monthKey = `${year}-${String(month0 + 1).padStart(2, '0')}`;

  let monthSpent = 0;
  let todaySpent = 0;
  let yesterdaySpent = 0;

  for (const e of expenses) {
    if (!e || !Number.isFinite(e.amount) || e.amount <= 0) continue;
    if (e.dateStr.startsWith(monthKey)) {
      monthSpent += e.amount;
    }
    if (e.dateStr === todayKey) {
      todaySpent += e.amount;
    } else if (e.dateStr === yesterdayKey) {
      yesterdaySpent += e.amount;
    }
  }

  const daysTotal = getDaysInMonth(year, month0);
  const dayOfMonth = now.getDate();
  const daysLeftIncludingToday = Math.max(1, daysTotal - dayOfMonth + 1);
  const monthlyBudget = Math.max(0, Math.round(config.monthlyBudget || 0));
  const monthRemaining = monthlyBudget - monthSpent;

  // Compute remaining budget excluding today so safe daily limit stays stable while logging today's spends
  const spentBeforeTodayInMonth = Math.max(0, monthSpent - todaySpent);
  const remainingStartOfToday = Math.max(0, monthlyBudget - spentBeforeTodayInMonth);
  const autoDailySafeLimit = Math.round(
    remainingStartOfToday / daysLeftIncludingToday
  );

  const override = Math.max(0, Math.round(config.dailySafeLimitOverride || 0));
  const isUsingOverride = override > 0;
  const dailySafeLimit = isUsingOverride ? override : autoDailySafeLimit;
  const todaySafeRemaining = dailySafeLimit - todaySpent;

  return {
    monthKey,
    monthlyBudget,
    monthSpent,
    monthRemaining,
    todaySpent,
    yesterdaySpent,
    daysTotal,
    daysLeftIncludingToday,
    autoDailySafeLimit,
    dailySafeLimit,
    todaySafeRemaining,
    isUsingOverride,
    isOverDailySafe: dailySafeLimit > 0 ? todaySpent > dailySafeLimit : todaySpent > 0,
    isOverMonthlyBudget: monthSpent > monthlyBudget && monthlyBudget > 0,
  };
}

export interface CategoryBreakdownSlice {
  category: ExpenseCategoryId;
  label: string;
  color: string;
  amount: number;
  percent: number;
  count: number;
  limit?: number;
}

export interface ExpensePeriodBreakdown {
  periodKey: string;
  totalAmount: number;
  entryCount: number;
  slices: CategoryBreakdownSlice[];
}

export function computeExpenseBreakdown(
  expenses: ExpenseEntry[],
  mode: 'month' | 'year',
  year: number,
  month1Based?: number,
  categoryLimits?: Partial<Record<ExpenseCategoryId, number>>
): ExpensePeriodBreakdown {
  const periodKey =
    mode === 'month'
      ? `${year}-${String(month1Based ?? 1).padStart(2, '0')}`
      : String(year);

  const sums = new Map<ExpenseCategoryId, { amount: number; count: number }>();
  let totalAmount = 0;
  let entryCount = 0;

  for (const e of expenses) {
    if (!e || !Number.isFinite(e.amount) || e.amount <= 0) continue;
    const matches =
      mode === 'month'
        ? e.dateStr.startsWith(periodKey)
        : e.dateStr.startsWith(`${year}-`);
    if (!matches) continue;

    totalAmount += e.amount;
    entryCount += 1;
    const prev = sums.get(e.category) ?? { amount: 0, count: 0 };
    prev.amount += e.amount;
    prev.count += 1;
    sums.set(e.category, prev);
  }

  const slices: CategoryBreakdownSlice[] = [];
  for (const [cat, stat] of sums.entries()) {
    const meta = EXPENSE_CATEGORY_MAP[cat] ?? EXPENSE_CATEGORY_MAP.other;
    slices.push({
      category: cat,
      label: meta.label,
      color: meta.color,
      amount: stat.amount,
      percent: totalAmount > 0 ? (stat.amount / totalAmount) * 100 : 0,
      count: stat.count,
      limit: categoryLimits?.[cat],
    });
  }

  slices.sort((a, b) => b.amount - a.amount);

  return {
    periodKey,
    totalAmount,
    entryCount,
    slices,
  };
}

/** Extracts likely VND payment amount from OCR invoice/receipt text without mistaking phone numbers or bank accounts. */
export function extractSuggestedExpenseAmount(text: string): number | undefined {
  const clean = text.trim();
  if (!clean) return undefined;

  const parseNum = (digitsRaw: string, hasK: boolean): number => {
    const num = Number(digitsRaw.replace(/[.,\s]/g, ''));
    if (!Number.isFinite(num) || num <= 0) return 0;
    return hasK ? num * 1000 : num;
  };

  let bestTotalLineAmt = 0;
  let bestGeneralAmt = 0;
  const lines = clean.split(/\r?\n/);

  for (const line of lines) {
    const isTotalLine = /(tổng|thanh\s*toán|cộng|total|amount|tiền|phải\s*trả)/i.test(line);
    // Match 120.000đ / 120,000 VNĐ / 45k
    const currencyRe = /\b(\d{1,3}(?:[.,]\d{3})+|\d{2,6})\s*(k|nghìn|ngàn|đ|vnđ|vnd)\b/gi;
    let m: RegExpExecArray | null;
    while ((m = currencyRe.exec(line)) !== null) {
      const unit = m[2].toLowerCase();
      const val = parseNum(m[1], unit === 'k' || unit === 'nghìn' || unit === 'ngàn');
      if (val >= 1000 && val <= 500_000_000) {
        if (isTotalLine && val > bestTotalLineAmt) bestTotalLineAmt = val;
        if (val > bestGeneralAmt) bestGeneralAmt = val;
      }
    }
    if (isTotalLine && bestTotalLineAmt === 0) {
      const grouped = line.match(/\b(\d{1,3}(?:[.,]\d{3})+)\b/);
      if (grouped) {
        const val = parseNum(grouped[1], false);
        if (val >= 1000 && val <= 500_000_000) bestTotalLineAmt = val;
      }
    }
  }

  const chosen = bestTotalLineAmt || bestGeneralAmt;
  return chosen >= 1000 ? chosen : undefined;
}
