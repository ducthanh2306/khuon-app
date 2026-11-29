import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  ShieldCheck,
  Sliders,
  Trash2,
  TrendingDown,
  Wallet,
  X,
} from 'lucide-react-native';
import { FONTS, RADII, ThemePalette, scaleFont } from '../theme/tokens';
import {
  ExpenseBudgetConfig,
  ExpenseCategoryId,
  ExpenseEntry,
} from '../types/app';
import {
  EXPENSE_CATEGORIES,
  EXPENSE_CATEGORY_MAP,
  computeExpenseBreakdown,
  computeMonthlyBudgetSnapshot,
  formatVnd,
  getLocalDateKey,
} from '../engines/expenseEngine';
import { ExpenseDonutChart } from '../components/ExpenseDonutChart';
import { TactileButton } from '../components/TactileButton';
import { hapticSuccess, hapticTap } from '../services/haptics';

interface ExpenseScreenProps {
  theme: ThemePalette;
  expenses: ExpenseEntry[];
  onSaveExpenses: (entries: ExpenseEntry[]) => void;
  budgetConfig: ExpenseBudgetConfig;
  onSaveBudgetConfig: (cfg: ExpenseBudgetConfig) => void;
  onNotify: (msg: string) => void;
}

const QUICK_AMOUNTS = [20000, 50000, 100000, 200000];

export const ExpenseScreen = React.memo(function ExpenseScreen({
  theme,
  expenses,
  onSaveExpenses,
  budgetConfig,
  onSaveBudgetConfig,
  onNotify,
}: ExpenseScreenProps) {
  const now = new Date();
  const todayKey = getLocalDateKey(now);
  const yesterdayKey = getLocalDateKey(
    new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
  );

  // Add Expense form state
  const [amountRaw, setAmountRaw] = useState('');
  const [selectedCat, setSelectedCat] = useState<ExpenseCategoryId>('food');
  const [note, setNote] = useState('');
  const [entryDate, setEntryDate] = useState(todayKey);

  // Chart period selector state
  const [chartMode, setChartMode] = useState<'month' | 'year'>('month');
  const [chartYear, setChartYear] = useState(now.getFullYear());
  const [chartMonth, setChartMonth] = useState(now.getMonth() + 1); // 1-12

  // Limits modal state
  const [limitModalOpen, setLimitModalOpen] = useState(false);
  const [cfgMonthly, setCfgMonthly] = useState(
    String(budgetConfig.monthlyBudget || 0)
  );
  const [cfgDailyOverride, setCfgDailyOverride] = useState(
    String(budgetConfig.dailySafeLimitOverride || 0)
  );
  const [cfgCatLimits, setCfgCatLimits] = useState<Record<string, string>>({});

  const snapshot = useMemo(
    () => computeMonthlyBudgetSnapshot(expenses, budgetConfig, now),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [expenses, budgetConfig, todayKey]
  );

  const breakdown = useMemo(
    () =>
      computeExpenseBreakdown(
        expenses,
        chartMode,
        chartYear,
        chartMonth,
        budgetConfig.categoryLimits
      ),
    [expenses, chartMode, chartYear, chartMonth, budgetConfig.categoryLimits]
  );

  const recentExpenses = useMemo(() => {
    return [...expenses]
      .sort((a, b) => b.dateStr.localeCompare(a.dateStr) || b.createdAt - a.createdAt)
      .slice(0, 40);
  }, [expenses]);

  const parsedAmount = Number(amountRaw.replace(/[^\d]/g, '')) || 0;

  const handleAddExpense = () => {
    if (parsedAmount <= 0) {
      onNotify('Hãy nhập số tiền chi tiêu lớn hơn 0');
      return;
    }
    const cleanDate = /^\d{4}-\d{2}-\d{2}$/.test(entryDate.trim())
      ? entryDate.trim()
      : todayKey;
    const catMeta = EXPENSE_CATEGORY_MAP[selectedCat] ?? EXPENSE_CATEGORY_MAP.other;
    const item: ExpenseEntry = {
      id: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      amount: parsedAmount,
      category: selectedCat,
      note: note.trim() || catMeta.label,
      dateStr: cleanDate,
      createdAt: Date.now(),
    };
    onSaveExpenses([item, ...expenses]);
    setAmountRaw('');
    setNote('');
    hapticSuccess();
    onNotify(`Đã ghi ${formatVnd(parsedAmount)} (${catMeta.label})`);
  };

  const handleDeleteExpense = (id: string) => {
    hapticTap('medium');
    onSaveExpenses(expenses.filter((e) => e.id !== id));
    onNotify('Đã xóa khoản chi');
  };

  const openLimitsModal = () => {
    setCfgMonthly(String(budgetConfig.monthlyBudget || 0));
    setCfgDailyOverride(String(budgetConfig.dailySafeLimitOverride || 0));
    const map: Record<string, string> = {};
    for (const c of EXPENSE_CATEGORIES) {
      const val = budgetConfig.categoryLimits?.[c.id];
      map[c.id] = val ? String(val) : '';
    }
    setCfgCatLimits(map);
    hapticTap('light');
    setLimitModalOpen(true);
  };

  const handleSaveLimits = () => {
    const monthly = Math.max(0, Number(cfgMonthly.replace(/[^\d]/g, '')) || 0);
    const dailyOv = Math.max(
      0,
      Number(cfgDailyOverride.replace(/[^\d]/g, '')) || 0
    );
    const catLimits: Partial<Record<ExpenseCategoryId, number>> = {};
    for (const c of EXPENSE_CATEGORIES) {
      const v = Number((cfgCatLimits[c.id] ?? '').replace(/[^\d]/g, '')) || 0;
      if (v > 0) catLimits[c.id] = v;
    }
    onSaveBudgetConfig({
      monthlyBudget: monthly,
      dailySafeLimitOverride: dailyOv,
      categoryLimits: catLimits,
    });
    setLimitModalOpen(false);
    hapticSuccess();
    onNotify('Đã cập nhật hạn mức chi tiêu');
  };

  const shiftPeriod = (delta: -1 | 1) => {
    hapticTap('light');
    if (chartMode === 'year') {
      setChartYear((y) => y + delta);
      return;
    }
    let m = chartMonth + delta;
    let y = chartYear;
    if (m < 1) {
      m = 12;
      y -= 1;
    } else if (m > 12) {
      m = 1;
      y += 1;
    }
    setChartMonth(m);
    setChartYear(y);
  };

  const periodTitle =
    chartMode === 'month' ? `THÁNG ${chartMonth}/${chartYear}` : `NĂM ${chartYear}`;

  const monthBudgetPct =
    snapshot.monthlyBudget > 0
      ? Math.min(100, (snapshot.monthSpent / snapshot.monthlyBudget) * 100)
      : 0;

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* === 1. HERO DASHBOARD: NGÂN SÁCH THÁNG / HẠN MỨC AN TOÀN / HÔM NAY === */}
        <View
          style={[
            styles.heroCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <View style={styles.rowBetween}>
            <View style={styles.heroTitleRow}>
              <Wallet size={15} color={theme.accent} />
              <Text style={[styles.sectionTag, { color: theme.inkMuted }]}>
                NGÂN SÁCH CÒN LẠI THÁNG {now.getMonth() + 1}
              </Text>
            </View>
            <Pressable
              onPress={openLimitsModal}
              hitSlop={6}
              style={[
                styles.limitBtn,
                { borderColor: theme.border, backgroundColor: theme.well },
              ]}
            >
              <Sliders size={12} color={theme.accent} />
              <Text style={[styles.limitBtnText, { color: theme.ink }]}>
                HẠN MỨC
              </Text>
            </Pressable>
          </View>

          <Text
            style={[
              styles.heroRemainingVal,
              {
                color: snapshot.isOverMonthlyBudget ? theme.danger : theme.ink,
              },
            ]}
          >
            {formatVnd(snapshot.monthRemaining)}
          </Text>

          <View
            style={[
              styles.budgetProgressTrack,
              { backgroundColor: theme.well, borderColor: theme.border },
            ]}
          >
            <View
              style={[
                styles.budgetProgressFill,
                {
                  width: `${monthBudgetPct}%`,
                  backgroundColor: snapshot.isOverMonthlyBudget
                    ? theme.danger
                    : monthBudgetPct > 80
                      ? theme.warning
                      : theme.accent,
                },
              ]}
            />
          </View>

          <View style={styles.rowBetween}>
            <Text style={[styles.monoSub, { color: theme.inkMuted }]}>
              ĐÃ CHI: {formatVnd(snapshot.monthSpent)}
            </Text>
            <Text style={[styles.monoSub, { color: theme.inkMuted }]}>
              NGÂN SÁCH: {formatVnd(snapshot.monthlyBudget)}
            </Text>
          </View>

          {/* 2 Split KPI Boxes: Daily Safe Limit & Today Spending */}
          <View style={styles.kpiGrid}>
            <View
              style={[
                styles.kpiBox,
                { backgroundColor: theme.well, borderColor: theme.border },
              ]}
            >
              <View style={styles.kpiHead}>
                <ShieldCheck
                  size={13}
                  color={snapshot.isOverDailySafe ? theme.danger : theme.success}
                />
                <Text style={[styles.kpiTag, { color: theme.inkMuted }]}>
                  HẠN MỨC AN TOÀN / NGÀY
                </Text>
              </View>
              <Text style={[styles.kpiBig, { color: theme.ink }]}>
                {formatVnd(snapshot.dailySafeLimit)}
              </Text>
              <Text
                style={[
                  styles.kpiFoot,
                  {
                    color:
                      snapshot.todaySafeRemaining < 0
                        ? theme.danger
                        : theme.success,
                  },
                ]}
              >
                {snapshot.todaySafeRemaining >= 0
                  ? `Hôm nay còn ${formatVnd(snapshot.todaySafeRemaining)}`
                  : `Vượt hôm nay ${formatVnd(Math.abs(snapshot.todaySafeRemaining))}`}
              </Text>
              <Text style={[styles.kpiMicro, { color: theme.inkMuted }]}>
                {snapshot.isUsingOverride
                  ? 'Đặt cố định'
                  : `Chia cho ${snapshot.daysLeftIncludingToday} ngày còn lại`}
              </Text>
            </View>

            <View
              style={[
                styles.kpiBox,
                { backgroundColor: theme.well, borderColor: theme.border },
              ]}
            >
              <View style={styles.kpiHead}>
                <TrendingDown size={13} color={theme.accent} />
                <Text style={[styles.kpiTag, { color: theme.inkMuted }]}>
                  CHI TIÊU HÔM NAY
                </Text>
              </View>
              <Text
                style={[
                  styles.kpiBig,
                  {
                    color: snapshot.isOverDailySafe ? theme.danger : theme.accent,
                  },
                ]}
              >
                {formatVnd(snapshot.todaySpent)}
              </Text>
              <Text style={[styles.kpiFoot, { color: theme.inkSecondary }]}>
                Hôm qua: {formatVnd(snapshot.yesterdaySpent)}
              </Text>
              <Text style={[styles.kpiMicro, { color: theme.inkMuted }]}>
                {expenses.filter((e) => e.dateStr === todayKey).length} giao dịch hôm nay
              </Text>
            </View>
          </View>
        </View>

        {/* === 2. GHI NHANH CHI TIÊU === */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <View style={styles.rowBetween}>
            <Text style={[styles.sectionTag, { color: theme.inkMuted }]}>
              GHI KHOẢN CHI MỚI
            </Text>
            {parsedAmount > 0 ? (
              <Text style={[styles.amountLive, { color: theme.accent }]}>
                {formatVnd(parsedAmount)}
              </Text>
            ) : null}
          </View>

          <TextInput
            value={amountRaw}
            onChangeText={(t) => setAmountRaw(t.replace(/[^\d]/g, ''))}
            placeholder="Nhập số tiền VNĐ (VD: 45000)..."
            placeholderTextColor={theme.inkMuted}
            keyboardType="numeric"
            style={[
              styles.amountInput,
              {
                backgroundColor: theme.well,
                borderColor: theme.border,
                color: theme.ink,
              },
            ]}
          />

          {/* Quick Amount Step Chips */}
          <View style={styles.quickAmtRow}>
            {QUICK_AMOUNTS.map((val) => (
              <Pressable
                key={val}
                onPress={() => {
                  hapticTap('light');
                  setAmountRaw(String(parsedAmount + val));
                }}
                style={[
                  styles.quickAmtChip,
                  { borderColor: theme.border, backgroundColor: theme.well },
                ]}
              >
                <Text style={[styles.quickAmtText, { color: theme.inkSecondary }]}>
                  +{formatVnd(val, true)}
                </Text>
              </Pressable>
            ))}
            {parsedAmount > 0 ? (
              <Pressable
                onPress={() => setAmountRaw('')}
                style={[
                  styles.quickAmtChip,
                  { borderColor: theme.border, backgroundColor: theme.well },
                ]}
              >
                <Text style={[styles.quickAmtText, { color: theme.danger }]}>
                  XÓA
                </Text>
              </Pressable>
            ) : null}
          </View>

          {/* Preset Categories */}
          <Text style={[styles.fieldMiniTag, { color: theme.inkMuted }]}>
            CHỌN NHÓM CHI TIÊU
          </Text>
          <View style={styles.catGrid}>
            {EXPENSE_CATEGORIES.map((cat) => {
              const active = selectedCat === cat.id;
              return (
                <Pressable
                  key={cat.id}
                  onPress={() => {
                    hapticTap('light');
                    setSelectedCat(cat.id);
                  }}
                  style={[
                    styles.catChip,
                    {
                      borderColor: active ? cat.color : theme.border,
                      backgroundColor: active ? theme.well : 'transparent',
                    },
                  ]}
                >
                  <View style={[styles.catDot, { backgroundColor: cat.color }]} />
                  <Text
                    style={[
                      styles.catLabel,
                      {
                        color: active ? theme.ink : theme.inkSecondary,
                        fontFamily: active ? theme.uiFontBold : theme.uiFontMedium,
                      },
                    ]}
                  >
                    {cat.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.noteDateRow}>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="Ghi chú ngắn (Cơm trưa, Xăng, Điện...)"
              placeholderTextColor={theme.inkMuted}
              style={[
                styles.noteInput,
                {
                  flex: 1,
                  backgroundColor: theme.well,
                  borderColor: theme.border,
                  color: theme.ink,
                  fontFamily: theme.uiFontRegular,
                },
              ]}
            />
            <Pressable
              onPress={() =>
                setEntryDate((d) => (d === todayKey ? yesterdayKey : todayKey))
              }
              style={[
                styles.dateToggleBtn,
                { borderColor: theme.border, backgroundColor: theme.well },
              ]}
            >
              <Text style={[styles.dateToggleText, { color: theme.ink }]}>
                {entryDate === todayKey
                  ? 'HÔM NAY'
                  : entryDate === yesterdayKey
                    ? 'HÔM QUA'
                    : entryDate}
              </Text>
            </Pressable>
          </View>

          <TactileButton
            label="+ GHI CHI TIÊU"
            theme={theme}
            variant="primary"
            mono
            icon={<Plus size={14} color={theme.accentInk} />}
            onPress={handleAddExpense}
          />
        </View>

        {/* === 3. TỶ TRỌNG CHI TIÊU THEO NHÓM (BIỂU ĐỒ TRÒN DONUT) === */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <View style={styles.rowBetween}>
            <Text style={[styles.sectionTag, { color: theme.inkMuted }]}>
              TỶ TRỌNG CHI TIÊU THEO NHÓM
            </Text>
            <View style={styles.periodModeRow}>
              <Pressable
                onPress={() => setChartMode('month')}
                style={[
                  styles.periodPill,
                  {
                    borderColor: chartMode === 'month' ? theme.accent : theme.border,
                    backgroundColor:
                      chartMode === 'month' ? theme.accentSoft : 'transparent',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.periodPillText,
                    { color: chartMode === 'month' ? theme.accent : theme.inkMuted },
                  ]}
                >
                  THÁNG
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setChartMode('year')}
                style={[
                  styles.periodPill,
                  {
                    borderColor: chartMode === 'year' ? theme.accent : theme.border,
                    backgroundColor:
                      chartMode === 'year' ? theme.accentSoft : 'transparent',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.periodPillText,
                    { color: chartMode === 'year' ? theme.accent : theme.inkMuted },
                  ]}
                >
                  NĂM
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Period Switcher (< THÁNG 11/2026 >) */}
          <View
            style={[
              styles.periodNavBar,
              { backgroundColor: theme.well, borderColor: theme.border },
            ]}
          >
            <Pressable onPress={() => shiftPeriod(-1)} hitSlop={10} style={{ padding: 4 }}>
              <ChevronLeft size={16} color={theme.ink} />
            </Pressable>
            <Text style={[styles.periodNavTitle, { color: theme.ink }]}>
              {periodTitle} · {breakdown.entryCount} KHOẢN
            </Text>
            <Pressable onPress={() => shiftPeriod(1)} hitSlop={10} style={{ padding: 4 }}>
              <ChevronRight size={16} color={theme.ink} />
            </Pressable>
          </View>

          <ExpenseDonutChart
            slices={breakdown.slices}
            totalAmount={breakdown.totalAmount}
            periodLabel={periodTitle}
            theme={theme}
          />

          {/* Detailed Category Bars & Category Limit Progress */}
          {breakdown.slices.length > 0 ? (
            <View style={styles.catDetailsList}>
              {breakdown.slices.map((s) => {
                const overCatLimit = s.limit && s.limit > 0 && s.amount > s.limit;
                return (
                  <View key={s.category} style={styles.catDetailRow}>
                    <View style={styles.rowBetween}>
                      <View style={styles.catDetailLeft}>
                        <View
                          style={[styles.catDot, { backgroundColor: s.color }]}
                        />
                        <Text
                          style={[
                            styles.catDetailName,
                            { color: theme.ink, fontFamily: theme.uiFontMedium },
                          ]}
                        >
                          {s.label} ({s.count})
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.catDetailAmt,
                          { color: overCatLimit ? theme.danger : theme.ink },
                        ]}
                      >
                        {formatVnd(s.amount)}
                        {s.limit && s.limit > 0 ? ` / ${formatVnd(s.limit, true)}` : ''}
                      </Text>
                    </View>
                    <View style={[styles.catBarTrack, { backgroundColor: theme.well }]}>
                      <View
                        style={[
                          styles.catBarFill,
                          {
                            width: `${Math.min(100, Math.max(3, s.percent))}%`,
                            backgroundColor: overCatLimit ? theme.danger : s.color,
                          },
                        ]}
                      />
                    </View>
                  </View>
                );
              })}
            </View>
          ) : null}
        </View>

        {/* === 4. LỊCH SỬ CHI TIÊU GẦN ĐÂY === */}
        <View
          style={[
            styles.historyBlock,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <View
            style={[
              styles.historyHead,
              { backgroundColor: theme.well, borderBottomColor: theme.border },
            ]}
          >
            <Text style={[styles.sectionTag, { color: theme.inkMuted }]}>
              GIAO DỊCH GẦN ĐÂY ({expenses.length})
            </Text>
          </View>
          {recentExpenses.length === 0 ? (
            <Text
              style={[
                styles.emptyHist,
                {
                  color: theme.inkMuted,
                  fontFamily: theme.uiFontRegular,
                  fontSize: scaleFont(12.5, theme),
                },
              ]}
            >
              Chưa có giao dịch chi tiêu nào. Nhập số tiền và chọn nhóm ở khung trên để bắt đầu theo dõi!
            </Text>
          ) : (
            recentExpenses.map((entry) => {
              const meta =
                EXPENSE_CATEGORY_MAP[entry.category] ?? EXPENSE_CATEGORY_MAP.other;
              return (
                <View
                  key={entry.id}
                  style={[styles.expRow, { borderBottomColor: theme.border }]}
                >
                  <View
                    style={[styles.expBadge, { backgroundColor: meta.color }]}
                  />
                  <View style={{ flex: 1 }}>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.expNote,
                        { color: theme.ink, fontFamily: theme.uiFontSemiBold },
                      ]}
                    >
                      {entry.note}
                    </Text>
                    <Text style={[styles.expMeta, { color: theme.inkMuted }]}>
                      {meta.label} · {entry.dateStr === todayKey ? 'Hôm nay' : entry.dateStr}
                    </Text>
                  </View>
                  <Text style={[styles.expAmt, { color: theme.ink }]}>
                    -{formatVnd(entry.amount)}
                  </Text>
                  <Pressable
                    onPress={() => handleDeleteExpense(entry.id)}
                    hitSlop={8}
                    style={{ padding: 5 }}
                  >
                    <Trash2 size={14} color={theme.inkMuted} />
                  </Pressable>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>

      {/* Budget & Category Limits Setup Modal */}
      <Modal
        visible={limitModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setLimitModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalSheet,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <View style={[styles.modalHeader, { borderBottomColor: theme.border }]}>
              <Text style={[styles.modalTitle, { color: theme.ink }]}>
                THIẾT LẬP HẠN MỨC CHI TIÊU
              </Text>
              <Pressable onPress={() => setLimitModalOpen(false)} hitSlop={8}>
                <X size={18} color={theme.ink} />
              </Pressable>
            </View>

            <ScrollView style={styles.modalBody} keyboardShouldPersistTaps="handled">
              <Text style={[styles.fieldMiniTag, { color: theme.inkMuted }]}>
                NGÂN SÁCH TỔNG TRONG THÁNG (VNĐ)
              </Text>
              <TextInput
                value={cfgMonthly}
                onChangeText={(t) => setCfgMonthly(t.replace(/[^\d]/g, ''))}
                keyboardType="numeric"
                placeholder="VD: 6000000"
                placeholderTextColor={theme.inkMuted}
                style={[
                  styles.amountInput,
                  { backgroundColor: theme.well, borderColor: theme.border, color: theme.ink },
                ]}
              />

              <Text style={[styles.fieldMiniTag, { color: theme.inkMuted, marginTop: 12 }]}>
                HẠN MỨC AN TOÀN / NGÀY (ĐỂ 0 = TỰ CHIA ĐỀU SỐ DƯ)
              </Text>
              <TextInput
                value={cfgDailyOverride}
                onChangeText={(t) => setCfgDailyOverride(t.replace(/[^\d]/g, ''))}
                keyboardType="numeric"
                placeholder="0 (Tự động chia ngân sách còn lại)"
                placeholderTextColor={theme.inkMuted}
                style={[
                  styles.amountInput,
                  { backgroundColor: theme.well, borderColor: theme.border, color: theme.ink },
                ]}
              />

              <Text style={[styles.fieldMiniTag, { color: theme.inkMuted, marginTop: 14 }]}>
                HẠN MỨC RIÊNG TỪNG NHÓM / THÁNG (TÙY CHỌN)
              </Text>
              <View style={{ gap: 8, marginTop: 4 }}>
                {EXPENSE_CATEGORIES.map((c) => (
                  <View key={c.id} style={styles.catLimitRow}>
                    <View style={styles.catLimitLabel}>
                      <View style={[styles.catDot, { backgroundColor: c.color }]} />
                      <Text style={{ color: theme.ink, fontFamily: theme.uiFontMedium, fontSize: 13 }}>
                        {c.label}
                      </Text>
                    </View>
                    <TextInput
                      value={cfgCatLimits[c.id] ?? ''}
                      onChangeText={(t) =>
                        setCfgCatLimits((p) => ({
                          ...p,
                          [c.id]: t.replace(/[^\d]/g, ''),
                        }))
                      }
                      keyboardType="numeric"
                      placeholder="Không giới hạn"
                      placeholderTextColor={theme.inkMuted}
                      style={[
                        styles.catLimitInput,
                        { backgroundColor: theme.well, borderColor: theme.border, color: theme.ink },
                      ]}
                    />
                  </View>
                ))}
              </View>
              <View style={{ height: 18 }} />
            </ScrollView>

            <View style={[styles.modalFooter, { borderTopColor: theme.border }]}>
              <TactileButton
                label="HỦY"
                theme={theme}
                mono
                onPress={() => setLimitModalOpen(false)}
              />
              <TactileButton
                label="LƯU HẠN MỨC"
                theme={theme}
                variant="primary"
                mono
                onPress={handleSaveLimits}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
});

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { flex: 1 },
  scrollContent: {
    padding: 14,
    paddingBottom: 32,
    gap: 12,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  heroCard: {
    borderWidth: 1,
    borderRadius: RADII.xs,
    padding: 14,
    gap: 10,
  },
  heroTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTag: {
    fontFamily: FONTS.monoMedium,
    fontSize: 10,
    letterSpacing: 0.7,
  },
  limitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: RADII.xs,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  limitBtnText: {
    fontFamily: FONTS.monoBold,
    fontSize: 10,
  },
  heroRemainingVal: {
    fontFamily: FONTS.monoBold,
    fontSize: 28,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.4,
  },
  budgetProgressTrack: {
    height: 7,
    borderRadius: 2,
    borderWidth: 1,
    overflow: 'hidden',
  },
  budgetProgressFill: {
    height: '100%',
  },
  monoSub: {
    fontFamily: FONTS.monoMedium,
    fontSize: 10,
    fontVariant: ['tabular-nums'],
  },
  kpiGrid: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2,
  },
  kpiBox: {
    flex: 1,
    borderWidth: 1,
    borderRadius: RADII.xs,
    padding: 10,
    gap: 4,
  },
  kpiHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  kpiTag: {
    fontFamily: FONTS.monoMedium,
    fontSize: 8.8,
    letterSpacing: 0.4,
    flexShrink: 1,
  },
  kpiBig: {
    fontFamily: FONTS.monoBold,
    fontSize: 16,
    fontVariant: ['tabular-nums'],
  },
  kpiFoot: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11,
  },
  kpiMicro: {
    fontFamily: FONTS.sansRegular,
    fontSize: 10,
  },
  card: {
    borderWidth: 1,
    borderRadius: RADII.xs,
    padding: 12,
    gap: 10,
  },
  amountLive: {
    fontFamily: FONTS.monoBold,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  amountInput: {
    borderWidth: 1,
    borderRadius: RADII.xs,
    paddingHorizontal: 11,
    paddingVertical: 9,
    fontFamily: FONTS.monoBold,
    fontSize: 16,
  },
  quickAmtRow: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
  },
  quickAmtChip: {
    borderWidth: 1,
    borderRadius: 2,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  quickAmtText: {
    fontFamily: FONTS.monoBold,
    fontSize: 10.5,
  },
  fieldMiniTag: {
    fontFamily: FONTS.monoMedium,
    fontSize: 9.5,
    letterSpacing: 0.6,
  },
  catGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: RADII.xs,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  catDot: {
    width: 9,
    height: 9,
    borderRadius: 2,
  },
  catLabel: {
    fontSize: 12,
  },
  noteDateRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  noteInput: {
    borderWidth: 1,
    borderRadius: RADII.xs,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
  },
  dateToggleBtn: {
    borderWidth: 1,
    borderRadius: RADII.xs,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  dateToggleText: {
    fontFamily: FONTS.monoBold,
    fontSize: 10,
  },
  periodModeRow: {
    flexDirection: 'row',
    gap: 6,
  },
  periodPill: {
    borderWidth: 1,
    borderRadius: RADII.xs,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  periodPillText: {
    fontFamily: FONTS.monoBold,
    fontSize: 10,
  },
  periodNavBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: RADII.xs,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  periodNavTitle: {
    fontFamily: FONTS.monoBold,
    fontSize: 11,
    letterSpacing: 0.6,
  },
  catDetailsList: {
    gap: 8,
    marginTop: 4,
  },
  catDetailRow: {
    gap: 4,
  },
  catDetailLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  catDetailName: {
    fontSize: 12.5,
  },
  catDetailAmt: {
    fontFamily: FONTS.monoBold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  catBarTrack: {
    height: 5,
    borderRadius: 2,
    overflow: 'hidden',
  },
  catBarFill: {
    height: '100%',
  },
  historyBlock: {
    borderWidth: 1,
    borderRadius: RADII.xs,
    overflow: 'hidden',
  },
  historyHead: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderBottomWidth: 1,
  },
  emptyHist: {
    padding: 14,
    lineHeight: 19,
  },
  expRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 10,
  },
  expBadge: {
    width: 8,
    height: 26,
    borderRadius: 2,
  },
  expNote: {
    fontSize: 13.5,
  },
  expMeta: {
    fontFamily: FONTS.monoRegular,
    fontSize: 10.5,
    marginTop: 2,
  },
  expAmt: {
    fontFamily: FONTS.monoBold,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(17,17,16,0.55)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontFamily: FONTS.monoBold,
    fontSize: 12,
    letterSpacing: 0.8,
  },
  modalBody: {
    padding: 16,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 8,
    padding: 14,
    borderTopWidth: 1,
  },
  catLimitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  catLimitLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  catLimitInput: {
    width: 145,
    borderWidth: 1,
    borderRadius: RADII.xs,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontFamily: FONTS.monoRegular,
    fontSize: 12.5,
    textAlign: 'right',
  },
});
