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
  Award,
  Ban,
  BarChart3,
  BookOpen,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Clock,
  Edit3,
  Flame,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Settings,
  SkipForward,
  Star,
  Target,
  Trash2,
  X,
} from 'lucide-react-native';
import { FONTS, RADII, ThemePalette, scaleFont } from '../theme/tokens';
import {
  AppSettings,
  PomodoroMode,
  PomodoroSessionRecord,
  PomodoroStats,
  PomodoroTask,
  StudySubject,
  TimeListType,
  TimeTaskItem,
} from '../types/app';
import {
  formatPomodoroDayHeadline,
  formatSessionClockTime,
  groupPomodoroHistoryByDay,
} from '../engines/pomodoroEngine';
import {
  POMODORO_MODE_META,
  PomodoroController,
  formatPomodoroClock,
} from '../hooks/usePomodoroTimer';
import { TactileButton } from '../components/TactileButton';
import { hapticSuccess, hapticTap } from '../services/haptics';

type TimeSubTab = 'pomodoro' | 'tasks' | 'subjects';

interface TimeScreenProps {
  theme: ThemePalette;
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
  pomodoro: PomodoroController;
  pomodoroTasks: PomodoroTask[];
  onSavePomodoroTasks: (tasks: PomodoroTask[]) => void;
  pomodoroStats: PomodoroStats;
  pomodoroHistory: PomodoroSessionRecord[];
  timeTasks: TimeTaskItem[];
  onSaveTimeTasks: (tasks: TimeTaskItem[]) => void;
  subjects: StudySubject[];
  onSaveSubjects: (subjects: StudySubject[]) => void;
  onNotify: (msg: string) => void;
}

export const TimeScreen = React.memo(function TimeScreen({
  theme,
  settings,
  onUpdateSettings,
  pomodoro,
  pomodoroTasks,
  onSavePomodoroTasks,
  pomodoroStats,
  pomodoroHistory,
  timeTasks,
  onSaveTimeTasks,
  subjects,
  onSaveSubjects,
  onNotify,
}: TimeScreenProps) {
  const [subTab, setSubTab] = useState<TimeSubTab>('pomodoro');

  const {
    pomoMode,
    secondsLeft,
    totalPhaseSec,
    progressPct,
    running,
    cycleCount,
    activeTaskId,
    activeTaskObj,
    setActiveTaskId,
    toggleStartPause,
    resetTimer,
    switchPomoMode,
    completePhase,
    startFocusTask,
  } = pomodoro;

  // Pomodoro Add Task inline / Modal
  const [pomoTaskInput, setPomoTaskInput] = useState('');
  const [pomoTaskEst, setPomoTaskEst] = useState(2);
  const [showAddPomoTask, setShowAddPomoTask] = useState(false);

  // Pomodoro Report & Config modals
  const [reportOpen, setReportOpen] = useState(false);
  const [expandedHistoryDays, setExpandedHistoryDays] = useState<
    Record<string, boolean>
  >({});
  const [timerSettingsOpen, setTimerSettingsOpen] = useState(false);

  const historyDayGroups = useMemo(
    () => groupPomodoroHistoryByDay(pomodoroHistory),
    [pomodoroHistory]
  );

  const openHistoryReportModal = () => {
    hapticTap('light');
    if (historyDayGroups[0]) {
      setExpandedHistoryDays((prev) =>
        Object.keys(prev).length > 0 ? prev : { [historyDayGroups[0].dateStr]: true }
      );
    }
    setReportOpen(true);
  };
  const [cfgFocusMin, setCfgFocusMin] = useState(
    String(settings.pomodoroMinutes || 25)
  );
  const [cfgShortMin, setCfgShortMin] = useState(
    String(settings.shortBreakMinutes || 5)
  );
  const [cfgLongMin, setCfgLongMin] = useState(
    String(settings.longBreakMinutes || 15)
  );

  const addPomoTask = () => {
    const title = pomoTaskInput.trim();
    if (!title) return;
    const item: PomodoroTask = {
      id: `pt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title,
      done: false,
      estimatedPomos: Math.max(1, Math.min(12, pomoTaskEst)),
      completedPomos: 0,
      createdAt: Date.now(),
    };
    onSavePomodoroTasks([item, ...pomodoroTasks]);
    if (!activeTaskId) setActiveTaskId(item.id);
    setPomoTaskInput('');
    setPomoTaskEst(2);
    setShowAddPomoTask(false);
    hapticSuccess();
  };

  const modeStyle =
    pomoMode === 'focus'
      ? { ...POMODORO_MODE_META.focus, cardBg: theme.accent }
      : POMODORO_MODE_META[pomoMode];

  // --- TO-DO / NO-DO LIST STATE ---
  const [listFilter, setListFilter] = useState<'all' | TimeListType>('all');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskListType, setNewTaskListType] = useState<TimeListType>('todo');
  const [newTaskPriority, setNewTaskPriority] = useState<'high' | 'normal'>('normal');

  const todoItems = useMemo(
    () => timeTasks.filter((t) => t.listType === 'todo'),
    [timeTasks]
  );
  const notoItems = useMemo(
    () => timeTasks.filter((t) => t.listType === 'noto'),
    [timeTasks]
  );

  const handleAddTimeTask = () => {
    const title = newTaskTitle.trim();
    if (!title) return;
    const created: TimeTaskItem = {
      id: `tt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      listType: newTaskListType,
      title,
      done: false,
      priority: newTaskPriority,
      createdAt: Date.now(),
    };
    onSaveTimeTasks([created, ...timeTasks]);
    setNewTaskTitle('');
    hapticSuccess();
    onNotify(
      newTaskListType === 'todo'
        ? 'Đã thêm vào To-Do List'
        : 'Đã thêm quy tắc vào No-Do List'
    );
  };

  const handleToggleTimeTask = (id: string) => {
    hapticTap('light');
    onSaveTimeTasks(
      timeTasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
    );
  };

  const handleDeleteTimeTask = (id: string) => {
    hapticTap('medium');
    onSaveTimeTasks(timeTasks.filter((t) => t.id !== id));
  };

  const handleSendTodoToPomo = (item: TimeTaskItem) => {
    startFocusTask(item.title, item.priority === 'high' ? 3 : 2, false);
    setSubTab('pomodoro');
  };

  // --- STUDY SUBJECTS & STRATEGY STATE ---
  const [expandedSubjectIds, setExpandedSubjectIds] = useState<
    Record<string, boolean>
  >(() => (subjects[0] ? { [subjects[0].id]: true } : {}));
  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);
  const [subjName, setSubjName] = useState('');
  const [subjCode, setSubjCode] = useState('');
  const [subjExamDate, setSubjExamDate] = useState('');
  const [subjStudyStrat, setSubjStudyStrat] = useState('');
  const [subjExamStrat, setSubjExamStrat] = useState('');
  const [subjKnowledge, setSubjKnowledge] = useState('');
  const [subjConfidence, setSubjConfidence] = useState<1 | 2 | 3 | 4 | 5>(3);

  const openNewSubjectModal = () => {
    setEditingSubjectId(null);
    setSubjName('');
    setSubjCode('');
    setSubjExamDate('');
    setSubjStudyStrat('');
    setSubjExamStrat('');
    setSubjKnowledge('');
    setSubjConfidence(3);
    setSubjectModalOpen(true);
  };

  const openEditSubjectModal = (s: StudySubject) => {
    setEditingSubjectId(s.id);
    setSubjName(s.name);
    setSubjCode(s.code ?? '');
    setSubjExamDate(s.examDate ?? '');
    setSubjStudyStrat(s.studyStrategy);
    setSubjExamStrat(s.examStrategy);
    setSubjKnowledge(s.keyKnowledge);
    setSubjConfidence(s.confidence);
    setSubjectModalOpen(true);
  };

  const handleSaveSubject = () => {
    const cleanName = subjName.trim();
    if (!cleanName) {
      onNotify('Hãy nhập tên môn học');
      return;
    }
    const now = Date.now();
    if (editingSubjectId) {
      onSaveSubjects(
        subjects.map((s) =>
          s.id === editingSubjectId
            ? {
                ...s,
                name: cleanName,
                code: subjCode.trim() || undefined,
                examDate: subjExamDate.trim() || undefined,
                studyStrategy: subjStudyStrat.trim(),
                examStrategy: subjExamStrat.trim(),
                keyKnowledge: subjKnowledge.trim(),
                confidence: subjConfidence,
                updatedAt: now,
              }
            : s
        )
      );
      setExpandedSubjectIds((p) => ({ ...p, [editingSubjectId]: true }));
      onNotify('Đã cập nhật chiến thuật môn học');
    } else {
      const id = `subj-${now}-${Math.random().toString(36).slice(2, 6)}`;
      const created: StudySubject = {
        id,
        name: cleanName,
        code: subjCode.trim() || undefined,
        examDate: subjExamDate.trim() || undefined,
        studyStrategy: subjStudyStrat.trim(),
        examStrategy: subjExamStrat.trim(),
        keyKnowledge: subjKnowledge.trim(),
        confidence: subjConfidence,
        updatedAt: now,
      };
      onSaveSubjects([created, ...subjects]);
      setExpandedSubjectIds((p) => ({ ...p, [id]: true }));
      onNotify(`Đã thêm môn học: ${cleanName}`);
    }
    setSubjectModalOpen(false);
    hapticSuccess();
  };

  const handleDeleteSubject = (id: string) => {
    hapticTap('medium');
    onSaveSubjects(subjects.filter((s) => s.id !== id));
    onNotify('Đã xóa môn học');
  };

  const handleSaveTimerDurations = () => {
    const f = Math.max(1, Math.min(120, Number(cfgFocusMin) || 25));
    const s = Math.max(1, Math.min(60, Number(cfgShortMin) || 5));
    const l = Math.max(1, Math.min(90, Number(cfgLongMin) || 15));
    switchPomoMode(pomoMode);
    onUpdateSettings({
      ...settings,
      pomodoroMinutes: f,
      shortBreakMinutes: s,
      longBreakMinutes: l,
    });
    setTimerSettingsOpen(false);
    hapticSuccess();
    onNotify('Đã cập nhật thời lượng Pomodoro');
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      {/* Sub-navigation Strip */}
      <View
        style={[
          styles.subTabBar,
          { backgroundColor: theme.surface, borderBottomColor: theme.border },
        ]}
      >
        {(
          [
            {
              key: 'pomodoro',
              label: running
                ? `POMO ${formatPomodoroClock(secondsLeft)}`
                : 'POMODORO',
            },
            {
              key: 'tasks',
              label: `TO-DO / NO-DO`,
            },
            {
              key: 'subjects',
              label: `CHIẾN THUẬT MÔN`,
            },
          ] as Array<{ key: TimeSubTab; label: string }>
        ).map((tab, idx) => {
          const active = subTab === tab.key;
          return (
            <Pressable
              key={tab.key}
              onPress={() => {
                hapticTap('light');
                setSubTab(tab.key);
              }}
              style={[
                styles.subTabBtn,
                idx > 0 && { borderLeftWidth: 1, borderLeftColor: theme.border },
                active && { backgroundColor: theme.well },
              ]}
            >
              <Text
                numberOfLines={1}
                style={[
                  styles.subTabText,
                  { color: active ? theme.accent : theme.inkSecondary },
                ]}
              >
                {tab.label}
              </Text>
              {active ? (
                <View style={[styles.subTabBarLine, { backgroundColor: theme.accent }]} />
              ) : null}
            </Pressable>
          );
        })}
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* === 1. POMODORO TAB (Pomofocus-inspired + Enhanced) === */}
        {subTab === 'pomodoro' ? (
          <View style={{ gap: 12 }}>
            {/* Top Utility Header (Report + Timer Setting) */}
            <View style={styles.pomoTopBar}>
              <View style={styles.pomoBrand}>
                <Clock size={15} color={theme.accent} />
                <Text
                  style={[
                    styles.pomoBrandTitle,
                    { color: theme.ink, fontFamily: theme.uiFontBold },
                  ]}
                >
                  ĐỒNG HỒ TẬP TRUNG
                </Text>
              </View>
              <View style={styles.pomoTopBtns}>
                <Pressable
                  onPress={openHistoryReportModal}
                  style={[
                    styles.pomoMiniBtn,
                    { backgroundColor: theme.surface, borderColor: theme.border },
                  ]}
                >
                  <BarChart3 size={13} color={theme.ink} />
                  <Text style={[styles.pomoMiniBtnText, { color: theme.ink }]}>
                    LỊCH SỬ
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    hapticTap('light');
                    setCfgFocusMin(String(settings.pomodoroMinutes || 25));
                    setCfgShortMin(String(settings.shortBreakMinutes || 5));
                    setCfgLongMin(String(settings.longBreakMinutes || 15));
                    setTimerSettingsOpen(true);
                  }}
                  style={[
                    styles.pomoMiniBtn,
                    { backgroundColor: theme.surface, borderColor: theme.border },
                  ]}
                >
                  <Settings size={13} color={theme.ink} />
                  <Text style={[styles.pomoMiniBtnText, { color: theme.ink }]}>
                    GIỜ
                  </Text>
                </Pressable>
              </View>
            </View>

            {/* Thin Horizontal Progress Bar */}
            <View
              style={[
                styles.progressTrack,
                { backgroundColor: theme.well, borderColor: theme.border },
              ]}
            >
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${progressPct}%`,
                    backgroundColor: modeStyle.cardBg,
                  },
                ]}
              />
            </View>

            {/* Hero Pomofocus Card */}
            <View
              style={[
                styles.pomoCard,
                { backgroundColor: modeStyle.cardBg },
              ]}
            >
              {/* Mode Selector Strip */}
              <View style={styles.pomoModeRow}>
                {(['focus', 'short', 'long'] as PomodoroMode[]).map((m) => {
                  const active = pomoMode === m;
                  return (
                    <Pressable
                      key={m}
                      onPress={() => switchPomoMode(m)}
                      style={[
                        styles.pomoModePill,
                        active && { backgroundColor: 'rgba(0,0,0,0.2)' },
                      ]}
                    >
                      <Text
                        style={[
                          styles.pomoModeLabel,
                          { opacity: active ? 1 : 0.78 },
                        ]}
                      >
                        {POMODORO_MODE_META[m].label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Big Tabular Digits */}
              <Text style={styles.pomoClockText}>
                {formatPomodoroClock(secondsLeft)}
              </Text>

              {/* Prominent Raised Tactile Button + Quick Skip/Reset */}
              <View style={styles.pomoMainActions}>
                <Pressable
                  onPress={resetTimer}
                  hitSlop={8}
                  style={styles.pomoSideCircle}
                >
                  <RotateCcw size={18} color="#FFFFFF" />
                </Pressable>

                <Pressable
                  onPress={toggleStartPause}
                  style={({ pressed }) => [
                    styles.pomoStartBtn,
                    running && styles.pomoStartBtnActive,
                    pressed && { transform: [{ translateY: 2 }] },
                  ]}
                >
                  {running ? (
                    <Pause size={18} color={modeStyle.cardBg} strokeWidth={2.5} />
                  ) : (
                    <Play size={18} color={modeStyle.cardBg} strokeWidth={2.5} />
                  )}
                  <Text
                    style={[
                      styles.pomoStartText,
                      { color: modeStyle.cardBg },
                    ]}
                  >
                    {running
                      ? 'TẠM DỪNG'
                      : secondsLeft < totalPhaseSec
                        ? 'TIẾP TỤC'
                        : 'BẮT ĐẦU'}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => completePhase(pomoMode)}
                  hitSlop={8}
                  style={styles.pomoSideCircle}
                >
                  <SkipForward size={18} color="#FFFFFF" />
                </Pressable>
              </View>
            </View>

            {/* Session Cycle & Active Task Focus */}
            <View style={styles.cycleMetaBox}>
              <Text style={[styles.cycleHash, { color: theme.accent }]}>
                #{cycleCount} · HÔM NAY {pomodoroStats.todayCount} PHIÊN
              </Text>
              <Text
                style={[
                  styles.cyclePrompt,
                  { color: theme.ink, fontFamily: theme.uiFontSemiBold },
                ]}
              >
                {activeTaskObj ? activeTaskObj.title : modeStyle.prompt}
              </Text>
            </View>

            {/* Tasks Under Pomodoro */}
            <View style={styles.pomoTasksSection}>
              <View
                style={[
                  styles.pomoTaskHeader,
                  { borderBottomColor: theme.border },
                ]}
              >
                <Text
                  style={[
                    styles.sectionHeadTitle,
                    { color: theme.ink, fontFamily: theme.uiFontBold },
                  ]}
                >
                  Nhiệm vụ phiên tập trung
                </Text>
                <Text style={[styles.monoCount, { color: theme.inkMuted }]}>
                  {pomodoroTasks.filter((t) => t.done).length}/{pomodoroTasks.length} XONG
                </Text>
              </View>

              {pomodoroTasks.map((task) => {
                const isSelected = task.id === activeTaskId;
                return (
                  <Pressable
                    key={task.id}
                    onPress={() => {
                      hapticTap('light');
                      setActiveTaskId(task.id);
                    }}
                    style={[
                      styles.pomoTaskRow,
                      {
                        backgroundColor: theme.surface,
                        borderColor: isSelected ? theme.accent : theme.border,
                        borderLeftWidth: isSelected ? 4 : 1,
                      },
                    ]}
                  >
                    <Pressable
                      onPress={() => {
                        hapticTap('light');
                        onSavePomodoroTasks(
                          pomodoroTasks.map((t) =>
                            t.id === task.id ? { ...t, done: !t.done } : t
                          )
                        );
                      }}
                      hitSlop={8}
                      style={[
                        styles.checkCircle,
                        {
                          borderColor: task.done ? theme.success : theme.borderStrong,
                          backgroundColor: task.done ? theme.success : 'transparent',
                        },
                      ]}
                    >
                      {task.done ? <Check size={12} color="#FFFFFF" strokeWidth={3} /> : null}
                    </Pressable>

                    <Text
                      style={[
                        styles.pomoTaskTitle,
                        {
                          color: task.done ? theme.inkMuted : theme.ink,
                          fontFamily: theme.uiFontMedium,
                          textDecorationLine: task.done ? 'line-through' : 'none',
                        },
                      ]}
                    >
                      {task.title}
                    </Text>

                    <Text style={[styles.pomoCountBadge, { color: theme.inkMuted }]}>
                      {task.completedPomos}/{task.estimatedPomos}
                    </Text>

                    <Pressable
                      onPress={() => {
                        onSavePomodoroTasks(
                          pomodoroTasks.filter((t) => t.id !== task.id)
                        );
                        if (activeTaskId === task.id) setActiveTaskId(null);
                      }}
                      hitSlop={8}
                      style={{ padding: 4 }}
                    >
                      <Trash2 size={14} color={theme.inkMuted} />
                    </Pressable>
                  </Pressable>
                );
              })}

              {showAddPomoTask ? (
                <View
                  style={[
                    styles.addPomoCard,
                    { backgroundColor: theme.surface, borderColor: theme.border },
                  ]}
                >
                  <TextInput
                    value={pomoTaskInput}
                    onChangeText={setPomoTaskInput}
                    placeholder="Bạn đang chuẩn bị làm gì?"
                    placeholderTextColor={theme.inkMuted}
                    autoFocus
                    onSubmitEditing={addPomoTask}
                    style={[
                      styles.addPomoInput,
                      {
                        color: theme.ink,
                        borderBottomColor: theme.border,
                        fontFamily: theme.uiFontMedium,
                      },
                    ]}
                  />
                  <View style={styles.addPomoFooter}>
                    <View style={styles.estPicker}>
                      <Text style={[styles.estLabel, { color: theme.inkMuted }]}>
                        SỐ PHIÊN DỰ KIẾN:
                      </Text>
                      <Pressable
                        onPress={() => setPomoTaskEst((e) => Math.max(1, e - 1))}
                        style={[styles.estStepBtn, { backgroundColor: theme.well }]}
                      >
                        <Text style={{ color: theme.ink, fontFamily: FONTS.monoBold }}>
                          −
                        </Text>
                      </Pressable>
                      <Text style={[styles.estVal, { color: theme.ink }]}>
                        {pomoTaskEst}
                      </Text>
                      <Pressable
                        onPress={() => setPomoTaskEst((e) => Math.min(12, e + 1))}
                        style={[styles.estStepBtn, { backgroundColor: theme.well }]}
                      >
                        <Text style={{ color: theme.ink, fontFamily: FONTS.monoBold }}>
                          +
                        </Text>
                      </Pressable>
                    </View>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <TactileButton
                        label="HỦY"
                        theme={theme}
                        size="sm"
                        mono
                        onPress={() => setShowAddPomoTask(false)}
                      />
                      <TactileButton
                        label="LƯU"
                        theme={theme}
                        variant="primary"
                        size="sm"
                        mono
                        onPress={addPomoTask}
                      />
                    </View>
                  </View>
                </View>
              ) : (
                <Pressable
                  onPress={() => {
                    hapticTap('light');
                    setShowAddPomoTask(true);
                  }}
                  style={[
                    styles.dashedAddBtn,
                    {
                      borderColor: theme.borderStrong,
                      backgroundColor: theme.surface,
                    },
                  ]}
                >
                  <Plus size={16} color={theme.accent} />
                  <Text
                    style={[
                      styles.dashedAddText,
                      { color: theme.ink, fontFamily: theme.uiFontBold },
                    ]}
                  >
                    Thêm nhiệm vụ (Add Task)
                  </Text>
                </Pressable>
              )}
            </View>
          </View>
        ) : null}

        {/* === 2. TO-DO & NO-DO LIST TAB === */}
        {subTab === 'tasks' ? (
          <View style={{ gap: 12 }}>
            {/* Quick Add Bar */}
            <View
              style={[
                styles.card,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <Text style={[styles.sectionTag, { color: theme.inkMuted }]}>
                THÊM MỤC TO-DO / NO-DO
              </Text>
              <View style={styles.rowBtns}>
                <TactileButton
                  label="VIỆC CẦN LÀM (TO-DO)"
                  theme={theme}
                  size="sm"
                  mono
                  variant={newTaskListType === 'todo' ? 'primary' : 'secondary'}
                  icon={
                    <CheckSquare
                      size={13}
                      color={newTaskListType === 'todo' ? theme.accentInk : theme.ink}
                    />
                  }
                  onPress={() => setNewTaskListType('todo')}
                  style={{ flex: 1 }}
                />
                <TactileButton
                  label="KHÔNG LÀM (NO-DO)"
                  theme={theme}
                  size="sm"
                  mono
                  variant={newTaskListType === 'noto' ? 'primary' : 'secondary'}
                  icon={
                    <Ban
                      size={13}
                      color={newTaskListType === 'noto' ? theme.accentInk : theme.danger}
                    />
                  }
                  onPress={() => setNewTaskListType('noto')}
                  style={{ flex: 1 }}
                />
              </View>

              <View style={styles.quickAddRow}>
                <TextInput
                  value={newTaskTitle}
                  onChangeText={setNewTaskTitle}
                  onSubmitEditing={handleAddTimeTask}
                  placeholder={
                    newTaskListType === 'todo'
                      ? 'VD: Ôn xong 30 câu trắc nghiệm...'
                      : 'VD: Không cầm điện thoại quá 15p lúc nghỉ...'
                  }
                  placeholderTextColor={theme.inkMuted}
                  style={[
                    styles.inputBox,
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
                    setNewTaskPriority((p) => (p === 'high' ? 'normal' : 'high'))
                  }
                  style={[
                    styles.prioBtn,
                    {
                      borderColor:
                        newTaskPriority === 'high' ? theme.accent : theme.border,
                      backgroundColor:
                        newTaskPriority === 'high' ? theme.accentSoft : theme.well,
                    },
                  ]}
                >
                  <Flame
                    size={15}
                    color={newTaskPriority === 'high' ? theme.accent : theme.inkMuted}
                  />
                </Pressable>
                <TactileButton
                  label="THÊM"
                  theme={theme}
                  variant="primary"
                  mono
                  size="sm"
                  onPress={handleAddTimeTask}
                />
              </View>
            </View>

            {/* Filter Chips */}
            <View style={styles.rowBtns}>
              {(
                [
                  { id: 'all', label: `TẤT CẢ (${timeTasks.length})` },
                  { id: 'todo', label: `TO-DO (${todoItems.length})` },
                  { id: 'noto', label: `NO-DO (${notoItems.length})` },
                ] as Array<{ id: 'all' | TimeListType; label: string }>
              ).map((f) => {
                const active = listFilter === f.id;
                return (
                  <Pressable
                    key={f.id}
                    onPress={() => setListFilter(f.id)}
                    style={[
                      styles.filterChip,
                      {
                        borderColor: active ? theme.ink : theme.border,
                        backgroundColor: active ? theme.ink : theme.surface,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        { color: active ? theme.bg : theme.inkSecondary },
                      ]}
                    >
                      {f.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* TO-DO Section */}
            {listFilter !== 'noto' ? (
              <View
                style={[
                  styles.listBlock,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
              >
                <View
                  style={[
                    styles.listBlockHead,
                    { backgroundColor: theme.well, borderBottomColor: theme.border },
                  ]}
                >
                  <View style={styles.listHeadLeft}>
                    <CheckSquare size={14} color={theme.accent} />
                    <Text style={[styles.listHeadTitle, { color: theme.ink }]}>
                      TO-DO LIST · VIỆC CẦN LÀM
                    </Text>
                  </View>
                  <Text style={[styles.monoCount, { color: theme.inkMuted }]}>
                    {todoItems.filter((t) => t.done).length}/{todoItems.length}
                  </Text>
                </View>
                {todoItems.length === 0 ? (
                  <Text style={[styles.emptyLine, { color: theme.inkMuted }]}>
                    Chưa có việc cần làm nào. Thêm mục đầu tiên ở khung trên.
                  </Text>
                ) : (
                  todoItems.map((item) => (
                    <View
                      key={item.id}
                      style={[styles.timeTaskRow, { borderBottomColor: theme.border }]}
                    >
                      <Pressable
                        onPress={() => handleToggleTimeTask(item.id)}
                        hitSlop={8}
                        style={[
                          styles.squareCheck,
                          {
                            borderColor: item.done ? theme.success : theme.borderStrong,
                            backgroundColor: item.done ? theme.success : 'transparent',
                          },
                        ]}
                      >
                        {item.done ? <Check size={12} color="#FFFFFF" strokeWidth={3} /> : null}
                      </Pressable>
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.timeTaskText,
                            {
                              color: item.done ? theme.inkMuted : theme.ink,
                              fontFamily: theme.uiFontMedium,
                              textDecorationLine: item.done ? 'line-through' : 'none',
                            },
                          ]}
                        >
                          {item.priority === 'high' ? '★ ' : ''}
                          {item.title}
                        </Text>
                      </View>
                      {!item.done ? (
                        <Pressable
                          onPress={() => handleSendTodoToPomo(item)}
                          hitSlop={6}
                          style={[
                            styles.pomoSendTag,
                            { borderColor: theme.border, backgroundColor: theme.well },
                          ]}
                        >
                          <Text style={[styles.pomoSendText, { color: theme.accent }]}>
                            ▶ POMO
                          </Text>
                        </Pressable>
                      ) : null}
                      <Pressable
                        onPress={() => handleDeleteTimeTask(item.id)}
                        hitSlop={8}
                        style={{ padding: 4 }}
                      >
                        <Trash2 size={14} color={theme.inkMuted} />
                      </Pressable>
                    </View>
                  ))
                )}
              </View>
            ) : null}

            {/* NO-DO Section */}
            {listFilter !== 'todo' ? (
              <View
                style={[
                  styles.listBlock,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
              >
                <View
                  style={[
                    styles.listBlockHead,
                    { backgroundColor: theme.dangerSoft, borderBottomColor: theme.border },
                  ]}
                >
                  <View style={styles.listHeadLeft}>
                    <Ban size={14} color={theme.danger} />
                    <Text style={[styles.listHeadTitle, { color: theme.danger }]}>
                      NO-DO LIST · VIỆC TUYỆT ĐỐI TRÁNH
                    </Text>
                  </View>
                  <Text style={[styles.monoCount, { color: theme.danger }]}>
                    {notoItems.filter((t) => t.done).length}/{notoItems.length} GIỮ TỐT
                  </Text>
                </View>
                {notoItems.length === 0 ? (
                  <Text style={[styles.emptyLine, { color: theme.inkMuted }]}>
                    Chưa có quy tắc kỷ luật nào (VD: Không chơi game trước 21h).
                  </Text>
                ) : (
                  notoItems.map((item) => (
                    <View
                      key={item.id}
                      style={[styles.timeTaskRow, { borderBottomColor: theme.border }]}
                    >
                      <Pressable
                        onPress={() => handleToggleTimeTask(item.id)}
                        hitSlop={8}
                        style={[
                          styles.squareCheck,
                          {
                            borderColor: item.done ? theme.success : theme.danger,
                            backgroundColor: item.done ? theme.success : 'transparent',
                          },
                        ]}
                      >
                        {item.done ? (
                          <Check size={12} color="#FFFFFF" strokeWidth={3} />
                        ) : (
                          <X size={11} color={theme.danger} strokeWidth={2.5} />
                        )}
                      </Pressable>
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.timeTaskText,
                            {
                              color: item.done ? theme.success : theme.ink,
                              fontFamily: theme.uiFontMedium,
                            },
                          ]}
                        >
                          {item.title}
                        </Text>
                        <Text style={[styles.notoHint, { color: theme.inkMuted }]}>
                          {item.done
                            ? '✓ Đã giữ kỷ luật hôm nay'
                            : 'Chạm ô vuông khi giữ vững cả ngày'}
                        </Text>
                      </View>
                      <Pressable
                        onPress={() => handleDeleteTimeTask(item.id)}
                        hitSlop={8}
                        style={{ padding: 4 }}
                      >
                        <Trash2 size={14} color={theme.inkMuted} />
                      </Pressable>
                    </View>
                  ))
                )}
              </View>
            ) : null}
          </View>
        ) : null}

        {/* === 3. STUDY SUBJECTS & STRATEGY PLAYBOOK TAB === */}
        {subTab === 'subjects' ? (
          <View style={{ gap: 12 }}>
            <View style={styles.subjTopBar}>
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.pomoBrandTitle,
                    { color: theme.ink, fontFamily: theme.uiFontBold },
                  ]}
                >
                  SỔ TAY CHIẾN THUẬT MÔN HỌC
                </Text>
                <Text style={[styles.subjTopSub, { color: theme.inkMuted }]}>
                  Ghi chú cách học, mẹo làm bài thi & kiến thức cốt lõi từng môn
                </Text>
              </View>
              <TactileButton
                label="+ MÔN HỌC"
                theme={theme}
                variant="primary"
                mono
                size="sm"
                onPress={openNewSubjectModal}
              />
            </View>

            {subjects.length === 0 ? (
              <View
                style={[
                  styles.card,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
              >
                <Text style={[styles.emptyLine, { color: theme.inkMuted }]}>
                  Chưa có môn học nào. Nhấn "+ MÔN HỌC" để lưu chiến thuật ôn thi và kiến thức trọng tâm.
                </Text>
              </View>
            ) : (
              subjects.map((subj) => {
                const expanded = !!expandedSubjectIds[subj.id];
                return (
                  <View
                    key={subj.id}
                    style={[
                      styles.subjectCard,
                      { backgroundColor: theme.surface, borderColor: theme.border },
                    ]}
                  >
                    <Pressable
                      onPress={() => {
                        hapticTap('light');
                        setExpandedSubjectIds((p) => ({
                          ...p,
                          [subj.id]: !p[subj.id],
                        }));
                      }}
                      style={[
                        styles.subjectHeader,
                        expanded && { borderBottomWidth: 1, borderBottomColor: theme.border },
                      ]}
                    >
                      <View style={{ flex: 1, gap: 3 }}>
                        <View style={styles.subjectBadges}>
                          {subj.code ? (
                            <Text
                              style={[
                                styles.subjCodeTag,
                                {
                                  color: theme.accent,
                                  borderColor: theme.border,
                                  backgroundColor: theme.well,
                                },
                              ]}
                            >
                              {subj.code}
                            </Text>
                          ) : null}
                          {subj.examDate ? (
                            <Text style={[styles.subjExamTag, { color: theme.inkMuted }]}>
                              MỐC: {subj.examDate}
                            </Text>
                          ) : null}
                          <View style={styles.starsRow}>
                            {[1, 2, 3, 4, 5].map((lv) => (
                              <Star
                                key={lv}
                                size={10}
                                color={lv <= subj.confidence ? theme.accent : theme.borderStrong}
                                fill={lv <= subj.confidence ? theme.accent : 'transparent'}
                              />
                            ))}
                          </View>
                        </View>
                        <Text
                          style={[
                            styles.subjectName,
                            {
                              color: theme.ink,
                              fontFamily: theme.uiFontBold,
                              fontSize: scaleFont(15, theme),
                            },
                          ]}
                        >
                          {subj.name}
                        </Text>
                      </View>

                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Pressable
                          onPress={() => {
                            startFocusTask(`Ôn ${subj.name}`, 2, true);
                            setSubTab('pomodoro');
                          }}
                          hitSlop={6}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 4,
                            backgroundColor: theme.accentSoft,
                            borderRadius: 999,
                            paddingHorizontal: 8,
                            paddingVertical: 4,
                          }}
                        >
                          <Play size={10} color={theme.accent} strokeWidth={2.5} />
                          <Text
                            style={{
                              fontFamily: FONTS.monoBold,
                              fontSize: 10,
                              color: theme.accent,
                            }}
                          >
                            {settings.pomodoroMinutes || 25}p
                          </Text>
                        </Pressable>
                        <Pressable
                          onPress={() => openEditSubjectModal(subj)}
                          hitSlop={8}
                          style={{ padding: 5 }}
                        >
                          <Edit3 size={15} color={theme.inkSecondary} />
                        </Pressable>
                        <Pressable
                          onPress={() => handleDeleteSubject(subj.id)}
                          hitSlop={8}
                          style={{ padding: 5 }}
                        >
                          <Trash2 size={15} color={theme.danger} />
                        </Pressable>
                        {expanded ? (
                          <ChevronUp size={18} color={theme.inkMuted} />
                        ) : (
                          <ChevronDown size={18} color={theme.inkMuted} />
                        )}
                      </View>
                    </Pressable>

                    {expanded ? (
                      <View style={styles.subjectBody}>
                        <View style={[styles.stratBox, { backgroundColor: theme.well }]}>
                          <View style={styles.stratHead}>
                            <BookOpen size={13} color={theme.accent} />
                            <Text style={[styles.stratLabel, { color: theme.accent }]}>
                              CHIẾN THUẬT HỌC BÀI / ÔN TẬP
                            </Text>
                          </View>
                          <Text
                            selectable
                            style={[
                              styles.stratText,
                              {
                                color: theme.ink,
                                fontFamily: theme.uiFontRegular,
                                fontSize: scaleFont(13, theme),
                              },
                            ]}
                          >
                            {subj.studyStrategy || '(Chưa ghi chú chiến thuật học)'}
                          </Text>
                        </View>

                        <View style={[styles.stratBox, { backgroundColor: theme.well }]}>
                          <View style={styles.stratHead}>
                            <Target size={13} color={theme.warning} />
                            <Text style={[styles.stratLabel, { color: theme.warning }]}>
                              CHIẾN THUẬT ĐI THI / PHÂN BỔ THỜI GIAN
                            </Text>
                          </View>
                          <Text
                            selectable
                            style={[
                              styles.stratText,
                              {
                                color: theme.ink,
                                fontFamily: theme.uiFontRegular,
                                fontSize: scaleFont(13, theme),
                              },
                            ]}
                          >
                            {subj.examStrategy || '(Chưa ghi chú chiến thuật phòng thi)'}
                          </Text>
                        </View>

                        <View style={[styles.stratBox, { backgroundColor: theme.well }]}>
                          <View style={styles.stratHead}>
                            <Award size={13} color={theme.success} />
                            <Text style={[styles.stratLabel, { color: theme.success }]}>
                              KIẾN THỨC TRỌNG TÂM & CÔNG THỨC CỐT LÕI
                            </Text>
                          </View>
                          <Text
                            selectable
                            style={[
                              styles.stratText,
                              {
                                color: theme.ink,
                                fontFamily: FONTS.monoRegular,
                                fontSize: scaleFont(12.5, theme),
                              },
                            ]}
                          >
                            {subj.keyKnowledge || '(Chưa ghi chú kiến thức cốt lõi)'}
                          </Text>
                        </View>
                      </View>
                    ) : null}
                  </View>
                );
              })
            )}
          </View>
        ) : null}
      </ScrollView>

      {/* Integrated Pomodoro History & Stats Modal */}
      <Modal
        visible={reportOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setReportOpen(false)}
      >
        <View style={styles.modalOverlayBottom}>
          <View
            style={[
              styles.modalSheet,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
                borderTopLeftRadius: RADII.lg,
                borderTopRightRadius: RADII.lg,
              },
            ]}
          >
            <View style={[styles.modalHeader, { borderBottomColor: theme.border }]}>
              <Text style={[styles.modalTitle, { color: theme.ink }]}>
                LỊCH SỬ &amp; THỐNG KÊ POMODORO
              </Text>
              <Pressable onPress={() => setReportOpen(false)} hitSlop={8}>
                <X size={18} color={theme.ink} />
              </Pressable>
            </View>

            <View style={styles.reportGrid}>
              <View style={[styles.reportStat, { backgroundColor: theme.well, borderColor: theme.border }]}>
                <Text style={[styles.reportNum, { color: theme.accent }]}>
                  {pomodoroStats.todayCount}
                </Text>
                <Text style={[styles.reportLbl, { color: theme.inkMuted }]}>
                  PHIÊN HÔM NAY
                </Text>
              </View>
              <View style={[styles.reportStat, { backgroundColor: theme.well, borderColor: theme.border }]}>
                <Text style={[styles.reportNum, { color: theme.ink }]}>
                  {pomodoroStats.totalSessions}
                </Text>
                <Text style={[styles.reportLbl, { color: theme.inkMuted }]}>
                  TỔNG PHIÊN
                </Text>
              </View>
              <View style={[styles.reportStat, { backgroundColor: theme.well, borderColor: theme.border }]}>
                <Text style={[styles.reportNum, { color: theme.success }]}>
                  {pomodoroStats.totalMinutes >= 60
                    ? `${(pomodoroStats.totalMinutes / 60).toFixed(1)}h`
                    : `${pomodoroStats.totalMinutes}p`}
                </Text>
                <Text style={[styles.reportLbl, { color: theme.inkMuted }]}>
                  TỔNG FOCUS
                </Text>
              </View>
            </View>

            <ScrollView
              style={styles.historyScroll}
              contentContainerStyle={styles.historyListContent}
            >
              <Text style={[styles.fieldTag, { color: theme.inkMuted }]}>
                NHẬT KÝ THEO NGÀY (CHẠM ĐỂ XEM CHI TIẾT)
              </Text>

              {historyDayGroups.length === 0 ? (
                <View
                  style={[
                    styles.historyEmptyBox,
                    { backgroundColor: theme.well, borderColor: theme.border },
                  ]}
                >
                  <Text
                    style={[
                      styles.historyEmptyText,
                      { color: theme.inkSecondary, fontFamily: theme.uiFontRegular },
                    ]}
                  >
                    {pomodoroStats.totalSessions > 0
                      ? `Bạn đã hoàn thành ${pomodoroStats.totalSessions} phiên (${pomodoroStats.totalMinutes}p) từ trước. Các phiên mới hoàn thành từ hôm nay sẽ tự động lưu chi tiết theo từng ngày tại đây.`
                      : 'Chưa có phiên Pomodoro hoàn thành nào. Khi bạn chạy hết 1 phiên (hoặc hoàn thành sớm), hệ thống sẽ lưu lịch sử theo từng ngày tại đây.'}
                  </Text>
                </View>
              ) : (
                historyDayGroups.map((group) => {
                  const isOpen = !!expandedHistoryDays[group.dateStr];
                  return (
                    <View
                      key={group.dateStr}
                      style={[
                        styles.historyDayCard,
                        { backgroundColor: theme.bg, borderColor: theme.border },
                      ]}
                    >
                      <Pressable
                        onPress={() => {
                          hapticTap('light');
                          setExpandedHistoryDays((prev) => ({
                            ...prev,
                            [group.dateStr]: !prev[group.dateStr],
                          }));
                        }}
                        style={({ pressed }) => [
                          styles.historyDayHeader,
                          pressed && { backgroundColor: theme.well },
                        ]}
                      >
                        <View style={{ flex: 1, gap: 3 }}>
                          <Text
                            style={[
                              styles.historyDayTag,
                              { color: theme.accent },
                            ]}
                          >
                            {group.displayDate}
                          </Text>
                          <Text
                            style={[
                              styles.historyDaySummary,
                              { color: theme.ink, fontFamily: theme.uiFontSemiBold },
                            ]}
                          >
                            {formatPomodoroDayHeadline(group)}
                          </Text>
                        </View>

                        <View style={styles.historyExpandBadge}>
                          <Text style={[styles.historyExpandText, { color: theme.inkSecondary }]}>
                            {isOpen ? 'Thu gọn' : 'Chi tiết'}
                          </Text>
                          {isOpen ? (
                            <ChevronUp size={16} color={theme.inkSecondary} />
                          ) : (
                            <ChevronDown size={16} color={theme.inkSecondary} />
                          )}
                        </View>
                      </Pressable>

                      {isOpen ? (
                        <View
                          style={[
                            styles.historyDetailList,
                            { borderTopColor: theme.border, backgroundColor: theme.surface },
                          ]}
                        >
                          {group.sessions.map((sess, idx) => (
                            <View
                              key={sess.id}
                              style={[
                                styles.historySessRow,
                                idx > 0 && {
                                  borderTopWidth: 1,
                                  borderTopColor: theme.border,
                                },
                              ]}
                            >
                              <View
                                style={[
                                  styles.historyTimeChip,
                                  { backgroundColor: theme.well },
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.historyTimeText,
                                    { color: theme.inkSecondary },
                                  ]}
                                >
                                  {formatSessionClockTime(sess.completedAt)}
                                </Text>
                              </View>
                              <View style={{ flex: 1, minWidth: 0 }}>
                                <Text
                                  numberOfLines={2}
                                  style={[
                                    styles.historySessTitle,
                                    { color: theme.ink, fontFamily: theme.uiFontMedium },
                                  ]}
                                >
                                  {sess.taskTitle}
                                </Text>
                                <Text
                                  style={[
                                    styles.historySessMeta,
                                    { color: theme.inkMuted },
                                  ]}
                                >
                                  Phiên #{sess.cycleNumber}
                                </Text>
                              </View>
                              <View
                                style={[
                                  styles.historyDurPill,
                                  { backgroundColor: theme.accentSoft },
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.historyDurText,
                                    { color: theme.accent },
                                  ]}
                                >
                                  +{sess.durationMinutes}p
                                </Text>
                              </View>
                            </View>
                          ))}
                        </View>
                      ) : null}
                    </View>
                  );
                })
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Pomodoro Timer Settings Modal */}
      <Modal
        visible={timerSettingsOpen}
        animationType="fade"
        transparent
        onRequestClose={() => setTimerSettingsOpen(false)}
      >
        <View style={styles.modalOverlayCenter}>
          <View
            style={[
              styles.dialogCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <View style={[styles.modalHeader, { borderBottomColor: theme.border }]}>
              <Text style={[styles.modalTitle, { color: theme.ink }]}>
                CẤU HÌNH THỜI LƯỢNG (PHÚT)
              </Text>
              <Pressable onPress={() => setTimerSettingsOpen(false)} hitSlop={8}>
                <X size={18} color={theme.ink} />
              </Pressable>
            </View>
            <View style={styles.timerCfgBody}>
              <View style={styles.timerCfgRow}>
                <Text style={[styles.timerCfgLbl, { color: theme.ink }]}>Pomodoro</Text>
                <TextInput
                  value={cfgFocusMin}
                  onChangeText={(t) => setCfgFocusMin(t.replace(/[^\d]/g, ''))}
                  keyboardType="numeric"
                  style={[
                    styles.timerCfgInput,
                    { backgroundColor: theme.well, borderColor: theme.border, color: theme.ink },
                  ]}
                />
              </View>
              <View style={styles.timerCfgRow}>
                <Text style={[styles.timerCfgLbl, { color: theme.ink }]}>Nghỉ ngắn</Text>
                <TextInput
                  value={cfgShortMin}
                  onChangeText={(t) => setCfgShortMin(t.replace(/[^\d]/g, ''))}
                  keyboardType="numeric"
                  style={[
                    styles.timerCfgInput,
                    { backgroundColor: theme.well, borderColor: theme.border, color: theme.ink },
                  ]}
                />
              </View>
              <View style={styles.timerCfgRow}>
                <Text style={[styles.timerCfgLbl, { color: theme.ink }]}>Nghỉ dài</Text>
                <TextInput
                  value={cfgLongMin}
                  onChangeText={(t) => setCfgLongMin(t.replace(/[^\d]/g, ''))}
                  keyboardType="numeric"
                  style={[
                    styles.timerCfgInput,
                    { backgroundColor: theme.well, borderColor: theme.border, color: theme.ink },
                  ]}
                />
              </View>
              <TactileButton
                label="ÁP DỤNG"
                theme={theme}
                variant="primary"
                mono
                onPress={handleSaveTimerDurations}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Add / Edit Study Subject Modal */}
      <Modal
        visible={subjectModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setSubjectModalOpen(false)}
      >
        <View style={styles.modalOverlayBottom}>
          <View
            style={[
              styles.modalSheet,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <View style={[styles.modalHeader, { borderBottomColor: theme.border }]}>
              <Text style={[styles.modalTitle, { color: theme.ink }]}>
                {editingSubjectId ? 'CHỈNH SỬA MÔN HỌC' : 'THÊM MÔN HỌC & CHIẾN THUẬT'}
              </Text>
              <Pressable onPress={() => setSubjectModalOpen(false)} hitSlop={8}>
                <X size={18} color={theme.ink} />
              </Pressable>
            </View>
            <ScrollView
              style={styles.modalBody}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={[styles.fieldTag, { color: theme.inkMuted }]}>TÊN MÔN HỌC *</Text>
              <TextInput
                value={subjName}
                onChangeText={setSubjName}
                placeholder="VD: Tiếng Anh TOEIC, Lập trình C++, Kinh tế..."
                placeholderTextColor={theme.inkMuted}
                style={[
                  styles.inputBox,
                  { backgroundColor: theme.well, borderColor: theme.border, color: theme.ink },
                ]}
              />

              <View style={[styles.rowBtns, { marginTop: 10 }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.fieldTag, { color: theme.inkMuted }]}>MÃ MÔN</Text>
                  <TextInput
                    value={subjCode}
                    onChangeText={setSubjCode}
                    placeholder="VD: IT301"
                    placeholderTextColor={theme.inkMuted}
                    style={[
                      styles.inputBox,
                      { backgroundColor: theme.well, borderColor: theme.border, color: theme.ink },
                    ]}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.fieldTag, { color: theme.inkMuted }]}>MỐC THI / HẠN</Text>
                  <TextInput
                    value={subjExamDate}
                    onChangeText={setSubjExamDate}
                    placeholder="VD: 20/12 · 08:00"
                    placeholderTextColor={theme.inkMuted}
                    style={[
                      styles.inputBox,
                      { backgroundColor: theme.well, borderColor: theme.border, color: theme.ink },
                    ]}
                  />
                </View>
              </View>

              <Text style={[styles.fieldTag, { color: theme.inkMuted, marginTop: 10 }]}>
                MỨC ĐỘ NẮM VỮNG KIẾN THỨC ({subjConfidence}/5)
              </Text>
              <View style={styles.starPickerRow}>
                {([1, 2, 3, 4, 5] as const).map((lv) => (
                  <Pressable
                    key={lv}
                    onPress={() => setSubjConfidence(lv)}
                    style={[
                      styles.starBtn,
                      {
                        borderColor: lv <= subjConfidence ? theme.accent : theme.border,
                        backgroundColor:
                          lv <= subjConfidence ? theme.accentSoft : theme.well,
                      },
                    ]}
                  >
                    <Star
                      size={16}
                      color={lv <= subjConfidence ? theme.accent : theme.inkMuted}
                      fill={lv <= subjConfidence ? theme.accent : 'transparent'}
                    />
                  </Pressable>
                ))}
              </View>

              <Text style={[styles.fieldTag, { color: theme.inkMuted, marginTop: 10 }]}>
                CHIẾN THUẬT HỌC BÀI / ÔN TẬP
              </Text>
              <TextInput
                multiline
                value={subjStudyStrat}
                onChangeText={setSubjStudyStrat}
                placeholder="Cách chia thời gian học, thứ tự học các chương, luyện đề..."
                placeholderTextColor={theme.inkMuted}
                textAlignVertical="top"
                style={[
                  styles.areaInput,
                  { backgroundColor: theme.well, borderColor: theme.border, color: theme.ink },
                ]}
              />

              <Text style={[styles.fieldTag, { color: theme.inkMuted, marginTop: 10 }]}>
                CHIẾN THUẬT ĐI THI / LÀM BÀI
              </Text>
              <TextInput
                multiline
                value={subjExamStrat}
                onChangeText={setSubjExamStrat}
                placeholder="Đọc đề thế nào, câu nào làm trước, mẹo kiểm tra lỗi sai..."
                placeholderTextColor={theme.inkMuted}
                textAlignVertical="top"
                style={[
                  styles.areaInput,
                  { backgroundColor: theme.well, borderColor: theme.border, color: theme.ink },
                ]}
              />

              <Text style={[styles.fieldTag, { color: theme.inkMuted, marginTop: 10 }]}>
                KIẾN THỨC TRỌNG TÂM & CÔNG THỨC CẦN NHỚ
              </Text>
              <TextInput
                multiline
                value={subjKnowledge}
                onChangeText={setSubjKnowledge}
                placeholder="Ghi công thức, từ khóa, bẫy thường gặp..."
                placeholderTextColor={theme.inkMuted}
                textAlignVertical="top"
                style={[
                  styles.areaInput,
                  {
                    minHeight: 96,
                    backgroundColor: theme.well,
                    borderColor: theme.border,
                    color: theme.ink,
                    fontFamily: FONTS.monoRegular,
                  },
                ]}
              />
              <View style={{ height: 20 }} />
            </ScrollView>
            <View style={[styles.modalFooter, { borderTopColor: theme.border }]}>
              <TactileButton
                label="HỦY"
                theme={theme}
                mono
                onPress={() => setSubjectModalOpen(false)}
              />
              <TactileButton
                label="LƯU MÔN HỌC"
                theme={theme}
                variant="primary"
                mono
                onPress={handleSaveSubject}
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
  subTabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    height: 40,
  },
  subTabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    paddingHorizontal: 4,
  },
  subTabText: {
    fontFamily: FONTS.monoBold,
    fontSize: 10.5,
    letterSpacing: 0.4,
  },
  subTabBarLine: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 2,
  },
  scroll: { flex: 1 },
  scrollContent: {
    padding: 14,
    paddingBottom: 32,
  },
  pomoTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  pomoBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pomoBrandTitle: {
    fontSize: 13,
    letterSpacing: 0.4,
  },
  pomoTopBtns: {
    flexDirection: 'row',
    gap: 6,
  },
  pomoMiniBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: RADII.xs,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  pomoMiniBtnText: {
    fontFamily: FONTS.monoBold,
    fontSize: 10,
    letterSpacing: 0.4,
  },
  progressTrack: {
    height: 4,
    borderRadius: 2,
    borderWidth: 1,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
  },
  pomoCard: {
    borderRadius: RADII.sm,
    paddingVertical: 20,
    paddingHorizontal: 16,
    alignItems: 'center',
    gap: 16,
  },
  pomoModeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.12)',
    padding: 4,
    borderRadius: RADII.xs,
  },
  pomoModePill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADII.xs,
  },
  pomoModeLabel: {
    fontFamily: FONTS.sansBold,
    fontSize: 12.5,
    color: '#FFFFFF',
  },
  pomoClockText: {
    fontFamily: FONTS.monoBold,
    fontSize: 64,
    lineHeight: 72,
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
    letterSpacing: 2,
  },
  pomoMainActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  pomoStartBtn: {
    backgroundColor: '#FFFFFF',
    minWidth: 164,
    height: 48,
    borderRadius: RADII.xs,
    borderBottomWidth: 4,
    borderBottomColor: '#DCD9D0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 20,
  },
  pomoStartBtnActive: {
    borderBottomWidth: 2,
    transform: [{ translateY: 2 }],
  },
  pomoStartText: {
    fontFamily: FONTS.monoBold,
    fontSize: 15,
    letterSpacing: 1,
  },
  pomoSideCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cycleMetaBox: {
    alignItems: 'center',
    gap: 3,
    paddingVertical: 2,
  },
  cycleHash: {
    fontFamily: FONTS.monoBold,
    fontSize: 11,
    letterSpacing: 0.8,
  },
  cyclePrompt: {
    fontSize: 14,
    textAlign: 'center',
  },
  pomoTasksSection: {
    gap: 8,
    marginTop: 4,
  },
  pomoTaskHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 6,
    borderBottomWidth: 1,
  },
  sectionHeadTitle: {
    fontSize: 14,
  },
  monoCount: {
    fontFamily: FONTS.monoBold,
    fontSize: 10.5,
  },
  pomoTaskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: RADII.xs,
    paddingHorizontal: 12,
    paddingVertical: 11,
    gap: 10,
  },
  checkCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pomoTaskTitle: {
    flex: 1,
    fontSize: 13.5,
  },
  pomoCountBadge: {
    fontFamily: FONTS.monoBold,
    fontSize: 12,
  },
  addPomoCard: {
    borderWidth: 1,
    borderRadius: RADII.xs,
    padding: 12,
    gap: 10,
  },
  addPomoInput: {
    fontSize: 14,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  addPomoFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
  },
  estPicker: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  estLabel: {
    fontFamily: FONTS.monoMedium,
    fontSize: 10,
  },
  estStepBtn: {
    width: 26,
    height: 26,
    borderRadius: RADII.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  estVal: {
    fontFamily: FONTS.monoBold,
    fontSize: 13,
    minWidth: 16,
    textAlign: 'center',
  },
  dashedAddBtn: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: RADII.xs,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  dashedAddText: {
    fontSize: 13,
  },
  card: {
    borderWidth: 1,
    borderRadius: RADII.xs,
    padding: 12,
    gap: 10,
  },
  sectionTag: {
    fontFamily: FONTS.monoMedium,
    fontSize: 10,
    letterSpacing: 0.7,
  },
  rowBtns: {
    flexDirection: 'row',
    gap: 8,
  },
  quickAddRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  inputBox: {
    borderWidth: 1,
    borderRadius: RADII.xs,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13.5,
  },
  prioBtn: {
    width: 36,
    height: 36,
    borderRadius: RADII.xs,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterChip: {
    flex: 1,
    borderWidth: 1,
    borderRadius: RADII.xs,
    paddingVertical: 6,
    alignItems: 'center',
  },
  filterChipText: {
    fontFamily: FONTS.monoBold,
    fontSize: 10,
    letterSpacing: 0.5,
  },
  listBlock: {
    borderWidth: 1,
    borderRadius: RADII.xs,
    overflow: 'hidden',
  },
  listBlockHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderBottomWidth: 1,
  },
  listHeadLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  listHeadTitle: {
    fontFamily: FONTS.monoBold,
    fontSize: 10.5,
    letterSpacing: 0.7,
  },
  emptyLine: {
    padding: 14,
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    lineHeight: 18,
  },
  timeTaskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderBottomWidth: 1,
    gap: 10,
  },
  squareCheck: {
    width: 20,
    height: 20,
    borderRadius: 3,
    borderWidth: 1.6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeTaskText: {
    fontSize: 13.5,
    lineHeight: 19,
  },
  notoHint: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11,
    marginTop: 2,
  },
  pomoSendTag: {
    borderWidth: 1,
    borderRadius: 2,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  pomoSendText: {
    fontFamily: FONTS.monoBold,
    fontSize: 9.5,
  },
  subjTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  subjTopSub: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11.5,
    marginTop: 2,
  },
  subjectCard: {
    borderWidth: 1,
    borderRadius: RADII.xs,
    overflow: 'hidden',
  },
  subjectHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 8,
  },
  subjectBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  subjCodeTag: {
    fontFamily: FONTS.monoBold,
    fontSize: 9.5,
    borderWidth: 1,
    borderRadius: 2,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  subjExamTag: {
    fontFamily: FONTS.monoMedium,
    fontSize: 10,
  },
  starsRow: {
    flexDirection: 'row',
    gap: 2,
  },
  subjectName: {
    letterSpacing: -0.1,
  },
  subjectBody: {
    padding: 12,
    gap: 8,
  },
  stratBox: {
    padding: 10,
    borderRadius: RADII.xs,
    gap: 4,
  },
  stratHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stratLabel: {
    fontFamily: FONTS.monoBold,
    fontSize: 10,
    letterSpacing: 0.6,
  },
  stratText: {
    lineHeight: 19,
  },
  modalOverlayCenter: {
    flex: 1,
    backgroundColor: 'rgba(17,17,16,0.6)',
    justifyContent: 'center',
    padding: 20,
  },
  dialogCard: {
    borderWidth: 1,
    borderRadius: RADII.xs,
    overflow: 'hidden',
  },
  modalOverlayBottom: {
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
  reportGrid: {
    flexDirection: 'row',
    padding: 16,
    gap: 10,
  },
  reportStat: {
    flex: 1,
    borderWidth: 1,
    borderRadius: RADII.xs,
    padding: 12,
    alignItems: 'center',
    gap: 4,
  },
  reportNum: {
    fontFamily: FONTS.monoBold,
    fontSize: 22,
    fontVariant: ['tabular-nums'],
  },
  reportLbl: {
    fontFamily: FONTS.monoMedium,
    fontSize: 9.5,
    textAlign: 'center',
  },
  historyScroll: {
    maxHeight: 390,
  },
  historyListContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    gap: 10,
  },
  historyEmptyBox: {
    borderWidth: 1,
    borderRadius: RADII.xs,
    padding: 14,
  },
  historyEmptyText: {
    fontSize: 12.5,
    lineHeight: 19,
  },
  historyDayCard: {
    borderWidth: 1,
    borderRadius: RADII.xs,
    overflow: 'hidden',
  },
  historyDayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 13,
    paddingVertical: 11,
    gap: 10,
  },
  historyDayTag: {
    fontFamily: FONTS.monoBold,
    fontSize: 10.5,
    letterSpacing: 0.4,
  },
  historyDaySummary: {
    fontSize: 13,
    lineHeight: 18,
  },
  historyExpandBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  historyExpandText: {
    fontFamily: FONTS.monoMedium,
    fontSize: 10.5,
  },
  historyDetailList: {
    borderTopWidth: 1,
  },
  historySessRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
  },
  historyTimeChip: {
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  historyTimeText: {
    fontFamily: FONTS.monoBold,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  historySessTitle: {
    fontSize: 12.5,
  },
  historySessMeta: {
    fontFamily: FONTS.monoRegular,
    fontSize: 10.5,
    marginTop: 1,
  },
  historyDurPill: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  historyDurText: {
    fontFamily: FONTS.monoBold,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  timerCfgBody: {
    padding: 16,
    gap: 12,
  },
  timerCfgRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  timerCfgLbl: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
  },
  timerCfgInput: {
    width: 90,
    borderWidth: 1,
    borderRadius: RADII.xs,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontFamily: FONTS.monoBold,
    fontSize: 15,
    textAlign: 'center',
  },
  fieldTag: {
    fontFamily: FONTS.monoMedium,
    fontSize: 10,
    letterSpacing: 0.7,
    marginBottom: 5,
  },
  starPickerRow: {
    flexDirection: 'row',
    gap: 8,
  },
  starBtn: {
    borderWidth: 1,
    borderRadius: RADII.xs,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  areaInput: {
    borderWidth: 1,
    borderRadius: RADII.xs,
    paddingHorizontal: 10,
    paddingVertical: 8,
    minHeight: 72,
    fontSize: 13.5,
    lineHeight: 19,
  },
});
