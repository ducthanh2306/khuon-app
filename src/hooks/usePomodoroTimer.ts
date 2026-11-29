import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppSettings,
  PomodoroMode,
  PomodoroStats,
  PomodoroTask,
} from '../types/app';
import { getLocalDateKey } from '../engines/expenseEngine';
import { hapticSuccess, hapticTap } from '../services/haptics';

export const POMODORO_MODE_META: Record<
  PomodoroMode,
  { cardBg: string; cardSub: string; label: string; prompt: string }
> = {
  focus: {
    cardBg: '#4F46E5',
    cardSub: '#6366F1',
    label: 'Pomodoro',
    prompt: 'Giờ tập trung cao độ!',
  },
  short: {
    cardBg: '#0D9488',
    cardSub: '#14B8A6',
    label: 'Nghỉ ngắn',
    prompt: 'Thư giãn mắt và hít thở sâu',
  },
  long: {
    cardBg: '#2563EB',
    cardSub: '#3B82F6',
    label: 'Nghỉ dài',
    prompt: 'Nghỉ ngơi phục hồi năng lượng',
  },
};

export function formatPomodoroClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface UsePomodoroTimerParams {
  settings: AppSettings;
  pomodoroTasks: PomodoroTask[];
  onSavePomodoroTasks: (tasks: PomodoroTask[]) => void;
  pomodoroStats: PomodoroStats;
  onSavePomodoroStats: (stats: PomodoroStats) => void;
  onNotify: (msg: string) => void;
}

export interface PomodoroController {
  pomoMode: PomodoroMode;
  secondsLeft: number;
  totalPhaseSec: number;
  progressPct: number;
  running: boolean;
  cycleCount: number;
  activeTaskId: string | null;
  activeTaskObj: PomodoroTask | undefined;
  setActiveTaskId: (id: string | null) => void;
  toggleStartPause: () => void;
  resetTimer: () => void;
  switchPomoMode: (next: PomodoroMode) => void;
  completePhase: (finishedMode?: PomodoroMode) => void;
  startFocusTask: (title: string, estimatedPomos?: number, autoStart?: boolean) => void;
}

/** Shared Pomodoro timer state controller lifted to AppShell so Hub and Header stay live across tabs. */
export function usePomodoroTimer({
  settings,
  pomodoroTasks,
  onSavePomodoroTasks,
  pomodoroStats,
  onSavePomodoroStats,
  onNotify,
}: UsePomodoroTimerParams): PomodoroController {
  const focusSec = Math.max(1, settings.pomodoroMinutes || 25) * 60;
  const shortSec = Math.max(1, settings.shortBreakMinutes || 5) * 60;
  const longSec = Math.max(1, settings.longBreakMinutes || 15) * 60;

  const getModeDuration = useCallback(
    (m: PomodoroMode) => (m === 'focus' ? focusSec : m === 'short' ? shortSec : longSec),
    [focusSec, shortSec, longSec]
  );

  const [pomoMode, setPomoMode] = useState<PomodoroMode>('focus');
  const [secondsLeft, setSecondsLeft] = useState<number>(focusSec);
  const [running, setRunning] = useState(false);
  const [cycleCount, setCycleCount] = useState(1);
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);

  const endTimeRef = useRef<number | null>(null);
  const pomoModeRef = useRef<PomodoroMode>(pomoMode);
  pomoModeRef.current = pomoMode;

  const statsRef = useRef(pomodoroStats);
  statsRef.current = pomodoroStats;
  const tasksRef = useRef(pomodoroTasks);
  tasksRef.current = pomodoroTasks;
  const activeTaskIdRef = useRef(activeTaskId);
  activeTaskIdRef.current = activeTaskId;
  const cycleRef = useRef(cycleCount);
  cycleRef.current = cycleCount;

  useEffect(() => {
    if (!running && endTimeRef.current === null) {
      setSecondsLeft(getModeDuration(pomoMode));
    }
  }, [focusSec, shortSec, longSec, pomoMode, running, getModeDuration]);

  const completePhase = useCallback(
    (finishedMode: PomodoroMode = pomoModeRef.current) => {
      hapticSuccess();
      setRunning(false);
      endTimeRef.current = null;

      if (finishedMode === 'focus') {
        const todayKey = getLocalDateKey();
        const prevStats = statsRef.current;
        const focusMins = Math.max(1, Math.round(focusSec / 60));
        const nextStats: PomodoroStats = {
          todayDate: todayKey,
          todayCount:
            prevStats.todayDate === todayKey ? prevStats.todayCount + 1 : 1,
          totalSessions: prevStats.totalSessions + 1,
          totalMinutes: prevStats.totalMinutes + focusMins,
        };
        onSavePomodoroStats(nextStats);

        if (activeTaskIdRef.current) {
          onSavePomodoroTasks(
            tasksRef.current.map((t) =>
              t.id === activeTaskIdRef.current
                ? { ...t, completedPomos: t.completedPomos + 1 }
                : t
            )
          );
        }

        const nextCycle = cycleRef.current + 1;
        setCycleCount(nextCycle);
        const nextMode: PomodoroMode =
          cycleRef.current % 4 === 0 ? 'long' : 'short';
        setPomoMode(nextMode);
        setSecondsLeft(getModeDuration(nextMode));
        onNotify(
          `Hoàn thành phiên #${cycleRef.current}! Chuyển sang ${POMODORO_MODE_META[nextMode].label}.`
        );
      } else {
        setPomoMode('focus');
        setSecondsLeft(focusSec);
        onNotify('Hết giờ nghỉ — Sẵn sàng quay lại tập trung!');
      }
    },
    [focusSec, getModeDuration, onNotify, onSavePomodoroStats, onSavePomodoroTasks]
  );

  useEffect(() => {
    if (!running) return;
    if (endTimeRef.current === null) {
      endTimeRef.current = Date.now() + secondsLeft * 1000;
    }

    const id = setInterval(() => {
      if (!endTimeRef.current) return;
      const rem = Math.ceil((endTimeRef.current - Date.now()) / 1000);
      if (rem <= 0) {
        clearInterval(id);
        completePhase(pomoModeRef.current);
      } else {
        setSecondsLeft(rem);
      }
    }, 250);

    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, completePhase]);

  const switchPomoMode = useCallback(
    (next: PomodoroMode) => {
      hapticTap('light');
      setRunning(false);
      endTimeRef.current = null;
      setPomoMode(next);
      setSecondsLeft(getModeDuration(next));
    },
    [getModeDuration]
  );

  const toggleStartPause = useCallback(() => {
    hapticTap('medium');
    if (running) {
      if (endTimeRef.current) {
        setSecondsLeft(
          Math.max(1, Math.ceil((endTimeRef.current - Date.now()) / 1000))
        );
      }
      endTimeRef.current = null;
      setRunning(false);
    } else {
      endTimeRef.current = Date.now() + Math.max(1, secondsLeft) * 1000;
      setRunning(true);
    }
  }, [running, secondsLeft]);

  const resetTimer = useCallback(() => {
    hapticTap('light');
    setRunning(false);
    endTimeRef.current = null;
    setSecondsLeft(getModeDuration(pomoMode));
  }, [getModeDuration, pomoMode]);

  const startFocusTask = useCallback(
    (title: string, estimatedPomos = 2, autoStart = true) => {
      const clean = title.trim();
      if (!clean) return;
      const existing = tasksRef.current.find(
        (t) => !t.done && t.title.toLowerCase() === clean.toLowerCase()
      );
      let targetId: string;
      if (existing) {
        targetId = existing.id;
      } else {
        const pt: PomodoroTask = {
          id: `pt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: clean,
          done: false,
          estimatedPomos,
          completedPomos: 0,
          createdAt: Date.now(),
        };
        targetId = pt.id;
        onSavePomodoroTasks([pt, ...tasksRef.current]);
      }

      setActiveTaskId(targetId);
      setPomoMode('focus');
      setSecondsLeft(focusSec);
      if (autoStart) {
        endTimeRef.current = Date.now() + focusSec * 1000;
        setRunning(true);
      } else {
        endTimeRef.current = null;
        setRunning(false);
      }
      hapticSuccess();
      onNotify(autoStart ? `Bắt đầu tập trung: ${clean}` : `Đã ghim: ${clean}`);
    },
    [focusSec, onNotify, onSavePomodoroTasks]
  );

  const totalPhaseSec = useMemo(
    () => Math.max(1, getModeDuration(pomoMode)),
    [getModeDuration, pomoMode]
  );
  const progressPct = useMemo(
    () =>
      Math.max(
        0,
        Math.min(100, ((totalPhaseSec - secondsLeft) / totalPhaseSec) * 100)
      ),
    [totalPhaseSec, secondsLeft]
  );
  const activeTaskObj = useMemo(
    () => pomodoroTasks.find((t) => t.id === activeTaskId),
    [pomodoroTasks, activeTaskId]
  );

  return {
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
  };
}
