import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Appearance,
  Easing,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import {
  SafeAreaProvider,
  SafeAreaView,
  initialWindowMetrics,
} from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { BeVietnamPro_400Regular } from '@expo-google-fonts/be-vietnam-pro/400Regular';
import { BeVietnamPro_500Medium } from '@expo-google-fonts/be-vietnam-pro/500Medium';
import { BeVietnamPro_600SemiBold } from '@expo-google-fonts/be-vietnam-pro/600SemiBold';
import { BeVietnamPro_700Bold } from '@expo-google-fonts/be-vietnam-pro/700Bold';
import { JetBrainsMono_400Regular } from '@expo-google-fonts/jetbrains-mono/400Regular';
import { JetBrainsMono_500Medium } from '@expo-google-fonts/jetbrains-mono/500Medium';
import { JetBrainsMono_700Bold } from '@expo-google-fonts/jetbrains-mono/700Bold';
import {
  FONTS,
  RADII,
  createDefaultSettings,
  resolveTheme,
} from './src/theme/tokens';
import {
  AppSettings,
  ExpenseBudgetConfig,
  ExpenseEntry,
  PomodoroStats,
  PomodoroTask,
  QrHistoryItem,
  SavedBankAccount,
  SnippetItem,
  StudySubject,
  TabKey,
  ThemeMode,
  TimeTaskItem,
} from './src/types/app';
import {
  hydrateAppState,
  saveAppSettings,
  saveBudgetConfig,
  saveExpenses,
  savePomodoroStats,
  savePomodoroTasks,
  saveQrHistory,
  saveSavedBanks,
  saveSnippets,
  saveStudySubjects,
  saveTimeTasks,
} from './src/services/storage';
import { createDefaultBudgetConfig, getLocalDateKey } from './src/engines/expenseEngine';
import { setHapticsEnabled } from './src/services/haptics';
import { AppHeader } from './src/components/AppHeader';
import { ChannelBar } from './src/components/ChannelBar';
import { VaultScreen } from './src/screens/VaultScreen';
import { QrScreen } from './src/screens/QrScreen';
import { OcrScreen } from './src/screens/OcrScreen';
import { TimeScreen } from './src/screens/TimeScreen';
import { ExpenseScreen } from './src/screens/ExpenseScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';

if (Platform.OS !== 'web') {
  SplashScreen.preventAutoHideAsync().catch(() => {});
  try {
    SplashScreen.setOptions({
      duration: 280,
      fade: true,
    });
  } catch {
    // Ignore where unsupported
  }
}

function AppShell() {
  const [fontsLoaded, fontError] = useFonts({
    BeVietnamPro_400Regular,
    BeVietnamPro_500Medium,
    BeVietnamPro_600SemiBold,
    BeVietnamPro_700Bold,
    JetBrainsMono_400Regular,
    JetBrainsMono_500Medium,
    JetBrainsMono_700Bold,
  });

  const [activeTab, setActiveTab] = useState<TabKey>('vault');
  const [mountedTabs, setMountedTabs] = useState<Record<TabKey, boolean>>({
    vault: true,
    qr: false,
    ocr: false,
    time: false,
    expense: false,
    settings: false,
  });
  const [hydrated, setHydrated] = useState(false);
  const [settings, setSettings] = useState<AppSettings>(() =>
    createDefaultSettings(
      Appearance.getColorScheme() === 'dark' ? 'charcoal' : 'paper'
    )
  );
  const [snippets, setSnippets] = useState<SnippetItem[]>([]);
  const [qrHistory, setQrHistory] = useState<QrHistoryItem[]>([]);
  const [savedBanks, setSavedBanks] = useState<SavedBankAccount[]>([]);
  const [pomodoroTasks, setPomodoroTasks] = useState<PomodoroTask[]>([]);
  const [pomodoroStats, setPomodoroStats] = useState<PomodoroStats>(() => ({
    todayDate: getLocalDateKey(),
    todayCount: 0,
    totalSessions: 0,
    totalMinutes: 0,
  }));
  const [timeTasks, setTimeTasks] = useState<TimeTaskItem[]>([]);
  const [studySubjects, setStudySubjects] = useState<StudySubject[]>([]);
  const [expenses, setExpenses] = useState<ExpenseEntry[]>([]);
  const [budgetConfig, setBudgetConfig] = useState<ExpenseBudgetConfig>(() =>
    createDefaultBudgetConfig()
  );
  const [qrInitialGenText, setQrInitialGenText] = useState<string | undefined>(
    undefined
  );

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const splashHiddenRef = useRef(false);

  // GPU-driven entrance & tab-switch animations
  const enterOpacity = useRef(new Animated.Value(0)).current;
  const enterShift = useRef(new Animated.Value(8)).current;
  const tabOpacity = useRef(new Animated.Value(1)).current;
  const toastAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let mounted = true;
    hydrateAppState().then((data) => {
      if (!mounted) return;
      setSettings(data.settings);
      setHapticsEnabled(data.settings.hapticsEnabled);
      setSnippets(data.snippets);
      setQrHistory(data.qrHistory);
      setSavedBanks(data.savedBanks);
      setPomodoroTasks(data.pomodoroTasks);
      setPomodoroStats(data.pomodoroStats);
      setTimeTasks(data.timeTasks);
      setStudySubjects(data.studySubjects);
      setExpenses(data.expenses);
      setBudgetConfig(data.budgetConfig);
      setHydrated(true);
    });
    return () => {
      mounted = false;
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const isAppReady = (fontsLoaded || !!fontError) && hydrated;
  const theme = useMemo(() => resolveTheme(settings), [settings]);

  // Sync native OS root window background & haptics setting
  useEffect(() => {
    if (!hydrated) return;
    setHapticsEnabled(settings.hapticsEnabled);
    SystemUI.setBackgroundColorAsync(theme.bg).catch(() => {});
  }, [hydrated, settings.hapticsEnabled, theme.bg]);

  const handleSelectTab = useCallback(
    (tab: TabKey) => {
      if (tab === activeTab) return;
      setMountedTabs((prev) => (prev[tab] ? prev : { ...prev, [tab]: true }));
      tabOpacity.setValue(0.88);
      setActiveTab(tab);
      Animated.timing(tabOpacity, {
        toValue: 1,
        duration: 140,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    },
    [activeTab, tabOpacity]
  );

  const handleRootLayout = useCallback(() => {
    if (!isAppReady || splashHiddenRef.current) return;
    splashHiddenRef.current = true;

    const reveal = () => {
      Animated.parallel([
        Animated.timing(enterOpacity, {
          toValue: 1,
          duration: 240,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(enterShift, {
          toValue: 0,
          duration: 240,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    };

    if (Platform.OS !== 'web') {
      SplashScreen.hideAsync()
        .catch(() => {})
        .finally(() => {
          requestAnimationFrame(reveal);
        });
    } else {
      requestAnimationFrame(reveal);
    }
  }, [isAppReady, enterOpacity, enterShift]);

  const notify = useCallback(
    (msg: string) => {
      setToastMsg(msg);
      toastAnim.setValue(0);
      Animated.timing(toastAnim, {
        toValue: 1,
        duration: 160,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();

      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => {
        Animated.timing(toastAnim, {
          toValue: 0,
          duration: 160,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }).start(({ finished }) => {
          if (finished) setToastMsg(null);
        });
      }, 2200);
    },
    [toastAnim]
  );

  const handleUpdateSettings = useCallback((next: AppSettings) => {
    setSettings(next);
    setHapticsEnabled(next.hapticsEnabled);
    saveAppSettings(next);
  }, []);

  const handleToggleTheme = useCallback(() => {
    setSettings((prev) => {
      const nextMode: ThemeMode =
        prev.themeMode === 'paper' ? 'charcoal' : 'paper';
      const next = { ...prev, themeMode: nextMode };
      saveAppSettings(next);
      return next;
    });
  }, []);

  const handleSaveSnippets = useCallback((items: SnippetItem[]) => {
    setSnippets(items);
    saveSnippets(items);
  }, []);

  const handleSaveQrHistory = useCallback((items: QrHistoryItem[]) => {
    setQrHistory(items);
    saveQrHistory(items);
  }, []);

  const handleClearQrHistory = useCallback(() => {
    setQrHistory([]);
    saveQrHistory([]);
  }, []);

  const handleSaveBanks = useCallback((items: SavedBankAccount[]) => {
    setSavedBanks(items);
    saveSavedBanks(items);
  }, []);

  const handleSavePomodoroTasks = useCallback((items: PomodoroTask[]) => {
    setPomodoroTasks(items);
    savePomodoroTasks(items);
  }, []);

  const handleSavePomodoroStats = useCallback((stats: PomodoroStats) => {
    setPomodoroStats(stats);
    savePomodoroStats(stats);
  }, []);

  const handleSaveTimeTasks = useCallback((items: TimeTaskItem[]) => {
    setTimeTasks(items);
    saveTimeTasks(items);
  }, []);

  const handleSaveSubjects = useCallback((items: StudySubject[]) => {
    setStudySubjects(items);
    saveStudySubjects(items);
  }, []);

  const handleSaveExpenses = useCallback((items: ExpenseEntry[]) => {
    setExpenses(items);
    saveExpenses(items);
  }, []);

  const handleSaveBudgetConfig = useCallback((cfg: ExpenseBudgetConfig) => {
    setBudgetConfig(cfg);
    saveBudgetConfig(cfg);
  }, []);

  const handleImportBackup = useCallback(
    (
      restoredSnippets: SnippetItem[],
      restoredHistory: QrHistoryItem[],
      restoredSettings?: Partial<AppSettings>,
      extraData?: Record<string, unknown>
    ) => {
      setSnippets(restoredSnippets);
      saveSnippets(restoredSnippets);
      setQrHistory(restoredHistory);
      saveQrHistory(restoredHistory);
      if (restoredSettings) {
        setSettings((prev) => {
          const next = { ...prev, ...restoredSettings };
          setHapticsEnabled(next.hapticsEnabled);
          saveAppSettings(next);
          return next;
        });
      }
      if (extraData) {
        if (Array.isArray(extraData.savedBanks)) {
          handleSaveBanks(extraData.savedBanks as SavedBankAccount[]);
        }
        if (Array.isArray(extraData.pomodoroTasks)) {
          handleSavePomodoroTasks(extraData.pomodoroTasks as PomodoroTask[]);
        }
        if (Array.isArray(extraData.timeTasks)) {
          handleSaveTimeTasks(extraData.timeTasks as TimeTaskItem[]);
        }
        if (Array.isArray(extraData.studySubjects)) {
          handleSaveSubjects(extraData.studySubjects as StudySubject[]);
        }
        if (Array.isArray(extraData.expenses)) {
          handleSaveExpenses(extraData.expenses as ExpenseEntry[]);
        }
        if (extraData.budgetConfig && typeof extraData.budgetConfig === 'object') {
          handleSaveBudgetConfig(extraData.budgetConfig as ExpenseBudgetConfig);
        }
      }
    },
    [
      handleSaveBanks,
      handleSavePomodoroTasks,
      handleSaveTimeTasks,
      handleSaveSubjects,
      handleSaveExpenses,
      handleSaveBudgetConfig,
    ]
  );

  const handleQuickSaveToVault = useCallback(
    (title: string, content: string, imageUri?: string) => {
      const now = Date.now();
      const item: SnippetItem = {
        id: `snp-${now}-${Math.random().toString(36).slice(2, 6)}`,
        title: title || 'Mục lưu nhanh',
        content,
        imageUri,
        category: imageUri ? 'bank' : 'other',
        pinned: false,
        sensitive: false,
        copyCount: 0,
        createdAt: now,
        updatedAt: now,
      };
      setSnippets((prev) => {
        const next = [item, ...prev];
        saveSnippets(next);
        return next;
      });
      notify('Đã lưu vào Kho Mã (01)');
    },
    [notify]
  );

  const handleSendToQr = useCallback(
    (text: string) => {
      setQrInitialGenText(text);
      handleSelectTab('qr');
    },
    [handleSelectTab]
  );

  const handleConsumeInitialGenText = useCallback(() => {
    setQrInitialGenText(undefined);
  }, []);

  if (!isAppReady) {
    if (Platform.OS !== 'web') {
      return null;
    }
    return <View style={[styles.webBootFill, { backgroundColor: theme.bg }]} />;
  }

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[
        styles.safeArea,
        {
          backgroundColor: theme.bg,
        },
      ]}
    >
      <StatusBar style={theme.statusBarStyle} />

      <View
        onLayout={handleRootLayout}
        style={[
          styles.mobileFrame,
          {
            backgroundColor: theme.bg,
            borderColor: theme.border,
          },
        ]}
      >
        <Animated.View
          style={[
            styles.frameInner,
            {
              opacity: enterOpacity,
              transform: [{ translateY: enterShift }],
            },
          ]}
        >
          <AppHeader
            activeTab={activeTab}
            theme={theme}
            onToggleTheme={handleToggleTheme}
          />

          <Animated.View style={[styles.screenBody, { opacity: tabOpacity }]}>
            <View
              style={[
                styles.tabPane,
                activeTab !== 'vault' && styles.hiddenPane,
              ]}
            >
              <VaultScreen
                theme={theme}
                snippets={snippets}
                onSaveSnippets={handleSaveSnippets}
                onNotify={notify}
                onSendToQr={handleSendToQr}
              />
            </View>

            {mountedTabs.qr ? (
              <View
                style={[
                  styles.tabPane,
                  activeTab !== 'qr' && styles.hiddenPane,
                ]}
              >
                <QrScreen
                  theme={theme}
                  isActive={activeTab === 'qr'}
                  history={qrHistory}
                  onSaveHistory={handleSaveQrHistory}
                  savedBanks={savedBanks}
                  onSaveBanks={handleSaveBanks}
                  vietqrClientId={settings.vietqrClientId}
                  vietqrApiKey={settings.vietqrApiKey}
                  initialGenText={qrInitialGenText}
                  onConsumeInitialGenText={handleConsumeInitialGenText}
                  onNotify={notify}
                  onSaveToVault={handleQuickSaveToVault}
                />
              </View>
            ) : null}

            {mountedTabs.ocr ? (
              <View
                style={[
                  styles.tabPane,
                  activeTab !== 'ocr' && styles.hiddenPane,
                ]}
              >
                <OcrScreen
                  theme={theme}
                  isActive={activeTab === 'ocr'}
                  defaultLang={settings.defaultOcrLang}
                  autoNormalize={settings.autoNormalizeOcr}
                  onNotify={notify}
                  onSaveToVault={handleQuickSaveToVault}
                  onSendToQr={handleSendToQr}
                />
              </View>
            ) : null}

            {mountedTabs.time ? (
              <View
                style={[
                  styles.tabPane,
                  activeTab !== 'time' && styles.hiddenPane,
                ]}
              >
                <TimeScreen
                  theme={theme}
                  settings={settings}
                  onUpdateSettings={handleUpdateSettings}
                  pomodoroTasks={pomodoroTasks}
                  onSavePomodoroTasks={handleSavePomodoroTasks}
                  pomodoroStats={pomodoroStats}
                  onSavePomodoroStats={handleSavePomodoroStats}
                  timeTasks={timeTasks}
                  onSaveTimeTasks={handleSaveTimeTasks}
                  subjects={studySubjects}
                  onSaveSubjects={handleSaveSubjects}
                  onNotify={notify}
                />
              </View>
            ) : null}

            {mountedTabs.expense ? (
              <View
                style={[
                  styles.tabPane,
                  activeTab !== 'expense' && styles.hiddenPane,
                ]}
              >
                <ExpenseScreen
                  theme={theme}
                  expenses={expenses}
                  onSaveExpenses={handleSaveExpenses}
                  budgetConfig={budgetConfig}
                  onSaveBudgetConfig={handleSaveBudgetConfig}
                  onNotify={notify}
                />
              </View>
            ) : null}

            {mountedTabs.settings ? (
              <View
                style={[
                  styles.tabPane,
                  activeTab !== 'settings' && styles.hiddenPane,
                ]}
              >
                <SettingsScreen
                  theme={theme}
                  settings={settings}
                  onUpdateSettings={handleUpdateSettings}
                  snippets={snippets}
                  qrHistory={qrHistory}
                  extraBackupData={{
                    savedBanks,
                    pomodoroTasks,
                    timeTasks,
                    studySubjects,
                    expenses,
                    budgetConfig,
                  }}
                  onImportBackup={handleImportBackup}
                  onClearQrHistory={handleClearQrHistory}
                  onNotify={notify}
                />
              </View>
            ) : null}

            {toastMsg ? (
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.toastBar,
                  {
                    backgroundColor: theme.ink,
                    borderColor: theme.accent,
                    opacity: toastAnim,
                    transform: [
                      {
                        translateY: toastAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [8, 0],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <View style={[styles.toastDot, { backgroundColor: theme.accent }]} />
                <Text numberOfLines={1} style={[styles.toastText, { color: theme.bg }]}>
                  {toastMsg}
                </Text>
              </Animated.View>
            ) : null}
          </Animated.View>

          <ChannelBar
            active={activeTab}
            onSelect={handleSelectTab}
            theme={theme}
          />
        </Animated.View>
      </View>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <AppShell />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  webBootFill: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    alignItems: 'center',
  },
  mobileFrame: {
    flex: 1,
    width: '100%',
    maxWidth: 520,
    ...(Platform.OS === 'web'
      ? { borderLeftWidth: 1, borderRightWidth: 1 }
      : {}),
  },
  frameInner: {
    flex: 1,
  },
  screenBody: {
    flex: 1,
    position: 'relative',
  },
  tabPane: {
    flex: 1,
  },
  hiddenPane: {
    display: 'none',
  },
  toastBar: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 12,
    borderWidth: 1,
    borderRadius: RADII.xs,
    paddingHorizontal: 12,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  toastDot: {
    width: 6,
    height: 6,
    borderRadius: 1,
  },
  toastText: {
    fontFamily: FONTS.monoMedium,
    fontSize: 11.5,
    letterSpacing: 0.3,
    flex: 1,
  },
});
