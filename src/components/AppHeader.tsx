import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Moon, Settings, Sun } from 'lucide-react-native';
import { FONTS, RADII, ThemePalette } from '../theme/tokens';
import { TabKey } from '../types/app';
import { formatPomodoroClock } from '../hooks/usePomodoroTimer';
import { hapticTap } from '../services/haptics';

const HEADER_COPY: Record<TabKey, { title: string; subtitle: string }> = {
  vault: { title: 'Trang chủ & Kho Mã', subtitle: 'Bento tổng hợp · Chạm copy' },
  qr: { title: 'Trung tâm VietQR', subtitle: 'Quét mã zoom · Thẻ VietQR' },
  ocr: { title: 'Quét Chữ OCR', subtitle: 'Cắt khung · Bố cục 2D' },
  time: { title: 'Quản lý Thời gian', subtitle: 'Pomodoro · To-Do · Môn học' },
  expense: { title: 'Quản lý Chi tiêu', subtitle: 'Hạn mức an toàn · Donut' },
};

interface AppHeaderProps {
  activeTab: TabKey;
  theme: ThemePalette;
  pomodoroRunning: boolean;
  pomodoroSecondsLeft: number;
  pomodoroTotalSeconds: number;
  onPressPomodoroPill: () => void;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
}

export const AppHeader = React.memo(function AppHeader({
  activeTab,
  theme,
  pomodoroRunning,
  pomodoroSecondsLeft,
  pomodoroTotalSeconds,
  onPressPomodoroPill,
  onToggleTheme,
  onOpenSettings,
}: AppHeaderProps) {
  const copy = HEADER_COPY[activeTab];
  const showLivePomo =
    activeTab !== 'time' &&
    (pomodoroRunning || pomodoroSecondsLeft < pomodoroTotalSeconds);

  return (
    <View
      style={[
        styles.header,
        {
          backgroundColor: theme.surface,
          borderBottomColor: theme.border,
        },
      ]}
    >
      <View style={styles.left}>
        <View style={[styles.logoBox, { backgroundColor: theme.accent }]}>
          <Text
            style={[
              styles.logoText,
              { color: theme.accentInk, fontFamily: theme.uiFontDisplay },
            ]}
          >
            K
          </Text>
        </View>
        <View style={styles.titleCol}>
          <Text
            numberOfLines={1}
            style={[
              styles.title,
              { color: theme.ink, fontFamily: theme.uiFontBold },
            ]}
          >
            {copy.title}
          </Text>
          <Text
            numberOfLines={1}
            style={[
              styles.subtitle,
              { color: theme.inkMuted, fontFamily: theme.uiFontRegular },
            ]}
          >
            {copy.subtitle}
          </Text>
        </View>
      </View>

      <View style={styles.right}>
        {showLivePomo ? (
          <Pressable
            onPress={() => {
              hapticTap('light');
              onPressPomodoroPill();
            }}
            style={({ pressed }) => [
              styles.pomoPill,
              {
                backgroundColor: theme.accentSoft,
                borderColor: theme.accent,
                opacity: pressed ? 0.82 : 1,
              },
            ]}
          >
            <View
              style={[
                styles.pomoDot,
                {
                  backgroundColor: pomodoroRunning
                    ? theme.success
                    : theme.warning,
                },
              ]}
            />
            <Text style={[styles.pomoPillText, { color: theme.accent }]}>
              {formatPomodoroClock(pomodoroSecondsLeft)}
            </Text>
          </Pressable>
        ) : null}

        <Pressable
          onPress={() => {
            hapticTap('light');
            onToggleTheme();
          }}
          accessibilityLabel="Đổi giao diện Sáng / Tối"
          style={({ pressed }) => [
            styles.iconBtn,
            {
              borderColor: theme.border,
              backgroundColor: pressed ? theme.accentSoft : theme.well,
            },
          ]}
        >
          {theme.mode === 'paper' ? (
            <Moon size={16} color={theme.ink} strokeWidth={1.9} />
          ) : (
            <Sun size={16} color={theme.ink} strokeWidth={1.9} />
          )}
        </Pressable>

        <Pressable
          onPress={() => {
            hapticTap('light');
            onOpenSettings();
          }}
          accessibilityLabel="Mở Cài đặt"
          style={({ pressed }) => [
            styles.iconBtn,
            {
              borderColor: theme.border,
              backgroundColor: pressed ? theme.accentSoft : theme.well,
            },
          ]}
        >
          <Settings size={16} color={theme.ink} strokeWidth={1.9} />
        </Pressable>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  header: {
    minHeight: 56,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  left: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minWidth: 0,
  },
  logoBox: {
    width: 34,
    height: 34,
    borderRadius: RADII.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    fontFamily: FONTS.sansBold,
    fontSize: 16,
    letterSpacing: 0.4,
  },
  titleCol: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 14.5,
    lineHeight: 18,
  },
  subtitle: {
    fontSize: 11.5,
    lineHeight: 15,
    marginTop: 1,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pomoPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  pomoDot: {
    width: 6,
    height: 6,
    borderRadius: 999,
  },
  pomoPillText: {
    fontFamily: FONTS.monoBold,
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderWidth: 1,
    borderRadius: RADII.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
