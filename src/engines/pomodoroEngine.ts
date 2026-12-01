import { PomodoroSessionRecord } from '../types/app';
import { getLocalDateKey } from './expenseEngine';

export interface PomodoroDayGroup {
  dateStr: string;
  shortDate: string;
  displayDate: string;
  sessionCount: number;
  totalMinutes: number;
  sessions: PomodoroSessionRecord[];
}

/** Computes remaining countdown seconds when pausing without resetting to full duration. */
export function computeRemainingSecondsAfterPause(
  endTimeMs: number | null,
  nowMs: number,
  fallbackSeconds: number
): number {
  if (endTimeMs !== null) {
    return Math.max(1, Math.ceil((endTimeMs - nowMs) / 1000));
  }
  return Math.max(1, Math.floor(fallbackSeconds));
}

export function formatSessionClockTime(timestampMs: number): string {
  const d = new Date(timestampMs);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function formatShortVnDate(dateStr: string): string {
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  return `${Number(parts[2])}/${Number(parts[1])}`;
}

/** Groups completed Pomodoro focus sessions by local date (newest day & newest session first). */
export function groupPomodoroHistoryByDay(
  records: PomodoroSessionRecord[],
  now: Date = new Date()
): PomodoroDayGroup[] {
  const todayStr = getLocalDateKey(now);
  const yesterdayStr = getLocalDateKey(
    new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
  );

  const byDate = new Map<string, PomodoroSessionRecord[]>();
  for (const item of records) {
    if (!item || !item.dateStr) continue;
    const bucket = byDate.get(item.dateStr);
    if (bucket) bucket.push(item);
    else byDate.set(item.dateStr, [item]);
  }

  const groups: PomodoroDayGroup[] = [];
  for (const [dateStr, list] of byDate.entries()) {
    const sorted = [...list].sort((a, b) => b.completedAt - a.completedAt);
    const totalMinutes = sorted.reduce(
      (sum, item) => sum + Math.max(1, Math.round(item.durationMinutes || 0)),
      0
    );
    const shortDate = formatShortVnDate(dateStr);
    const parts = dateStr.split('-');
    const fullDate =
      parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : dateStr;
    const displayDate =
      dateStr === todayStr
        ? `Hôm nay (${shortDate})`
        : dateStr === yesterdayStr
          ? `Hôm qua (${shortDate})`
          : `Ngày ${fullDate}`;

    groups.push({
      dateStr,
      shortDate,
      displayDate,
      sessionCount: sorted.length,
      totalMinutes,
      sessions: sorted,
    });
  }

  groups.sort((a, b) => b.dateStr.localeCompare(a.dateStr));
  return groups;
}

export function formatPomodoroDayHeadline(group: PomodoroDayGroup): string {
  return `Hoàn thành ${group.sessionCount} phiên (${group.totalMinutes}p) trong ngày ${group.shortDate}`;
}
