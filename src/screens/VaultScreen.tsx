import React, { useCallback, useDeferredValue, useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as ImagePicker from 'expo-image-picker';
import {
  Camera,
  Clock,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Maximize2,
  Pause,
  Pin,
  Play,
  Plus,
  QrCode,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react-native';
import { FONTS, RADII, ThemePalette, scaleFont } from '../theme/tokens';
import {
  ExpenseBudgetConfig,
  ExpenseEntry,
  PomodoroStats,
  SavedBankAccount,
  SnippetCategory,
  SnippetItem,
  TabKey,
} from '../types/app';
import {
  computeMonthlyBudgetSnapshot,
  formatVnd,
} from '../engines/expenseEngine';
import { VIETNAM_BANK_BINS, buildVietQrString } from '../engines/qrParser';
import {
  POMODORO_MODE_META,
  PomodoroController,
  formatPomodoroClock,
} from '../hooks/usePomodoroTimer';
import { VietQrFramedCard } from '../components/VietQrFramedCard';
import {
  extractTemplateVariables,
  getSuggestedVariableDefault,
  interpolateTemplate,
  removeVietnameseTones,
} from '../engines/textTools';
import { TactileButton } from '../components/TactileButton';
import { HardwareToggle } from '../components/HardwareToggle';
import { ZoomableImageViewer } from '../components/ZoomableImageViewer';
import { hapticSuccess, hapticTap } from '../services/haptics';
import { deleteVaultImage, persistVaultImage } from '../services/imageVault';

const CATEGORY_META: Record<SnippetCategory, { label: string; code: string }> = {
  bank: { label: 'Ngân hàng', code: 'BANK' },
  code: { label: 'Mã / Code', code: 'CODE' },
  reply: { label: 'Mẫu trả lời', code: 'REPLY' },
  address: { label: 'Địa chỉ', code: 'ADDR' },
  work: { label: 'Công việc', code: 'WORK' },
  other: { label: 'Khác', code: 'MISC' },
};

interface VaultScreenProps {
  theme: ThemePalette;
  snippets: SnippetItem[];
  onSaveSnippets: (items: SnippetItem[]) => void;
  expenses: ExpenseEntry[];
  budgetConfig: ExpenseBudgetConfig;
  savedBanks: SavedBankAccount[];
  pomodoro: PomodoroController;
  pomodoroStats: PomodoroStats;
  onNavigateTab: (tab: TabKey) => void;
  onNotify: (msg: string) => void;
  onSendToQr: (text: string) => void;
}

function maskSnippetText(text: string): string {
  const clean = text.trim();
  if (!clean) return '';
  if (clean.length <= 4) return '••••';
  return `${'•'.repeat(Math.min(12, clean.length - 4))} ${clean.slice(-4)}`;
}

interface IndexedSnippet {
  item: SnippetItem;
  haystack: string;
  vars: string[];
}

interface SnippetRowProps {
  entry: IndexedSnippet;
  isRevealed: boolean;
  theme: ThemePalette;
  onTap: (item: SnippetItem, vars: string[]) => void;
  onCopyText: (item: SnippetItem, vars: string[]) => void;
  onOpenImage: (item: SnippetItem) => void;
  onToggleReveal: (id: string) => void;
  onTogglePin: (id: string) => void;
  onSendToQr: (text: string) => void;
  onEdit: (item: SnippetItem) => void;
  onDelete: (id: string) => void;
}

const SnippetRow = React.memo(function SnippetRow({
  entry,
  isRevealed,
  theme,
  onTap,
  onCopyText,
  onOpenImage,
  onToggleReveal,
  onTogglePin,
  onSendToQr,
  onEdit,
  onDelete,
}: SnippetRowProps) {
  const { item, vars } = entry;
  const hasImage = !!item.imageUri;
  const hasText = item.content.trim().length > 0;
  const displayBody =
    item.sensitive && !isRevealed ? maskSnippetText(item.content) : item.content;

  return (
    <Pressable
      onPress={() => onTap(item, vars)}
      style={({ pressed }) => [
        styles.row,
        {
          borderColor: theme.border,
          backgroundColor: pressed ? theme.well : theme.surface,
        },
      ]}
    >
      <View style={styles.rowTop}>
        <View style={styles.rowTags}>
          <Text
            style={[
              styles.catBadge,
              {
                borderColor: theme.border,
                color: theme.inkSecondary,
                backgroundColor: theme.well,
              },
            ]}
          >
            {CATEGORY_META[item.category].code}
          </Text>
          {hasImage ? (
            <Text
              style={[
                styles.imgBadge,
                {
                  borderColor: theme.accent,
                  color: theme.accent,
                  backgroundColor: theme.accentSoft,
                },
              ]}
            >
              ẢNH
            </Text>
          ) : null}
          {item.pinned ? (
            <Text style={[styles.pinBadge, { color: theme.accent }]}>
              ● GHIM
            </Text>
          ) : null}
          {vars.length > 0 ? (
            <Text style={[styles.tplBadge, { color: theme.success }]}>
              MẪU {`{${vars.length}}`}
            </Text>
          ) : null}
        </View>

        <Text style={[styles.copyCount, { color: theme.inkMuted }]}>
          ×{item.copyCount}
        </Text>
      </View>

      <View style={styles.rowMain}>
        <View style={styles.rowTextCol}>
          <Text
            style={[
              styles.rowTitle,
              {
                color: theme.ink,
                fontFamily: theme.uiFontSemiBold,
                fontSize: scaleFont(14.5, theme),
              },
            ]}
          >
            {item.title}
          </Text>
          {hasText ? (
            <Text
              numberOfLines={3}
              style={[
                styles.rowBody,
                {
                  color: theme.inkSecondary,
                  fontSize: scaleFont(13, theme),
                  lineHeight: scaleFont(19, theme),
                  fontFamily:
                    item.category === 'code' || item.sensitive
                      ? FONTS.monoRegular
                      : theme.uiFontRegular,
                },
              ]}
            >
              {displayBody}
            </Text>
          ) : (
            <Text
              style={[
                styles.rowBody,
                {
                  color: theme.inkMuted,
                  fontFamily: theme.uiFontRegular,
                  fontSize: scaleFont(12.5, theme),
                },
              ]}
            >
              Chạm để mở ảnh toàn màn hình
            </Text>
          )}
        </View>

        {hasImage ? (
          <Pressable
            onPress={() => onOpenImage(item)}
            style={[
              styles.thumbBox,
              { borderColor: theme.border, backgroundColor: theme.well },
            ]}
          >
            {item.sensitive && !isRevealed ? (
              <View style={styles.thumbMasked}>
                <EyeOff size={18} color={theme.inkMuted} />
              </View>
            ) : (
              <Image
                source={{ uri: item.imageUri }}
                style={styles.thumbImg}
                resizeMode="cover"
              />
            )}
          </Pressable>
        ) : null}
      </View>

      <View style={styles.rowActions}>
        <View style={styles.copyHintWrap}>
          {hasImage ? (
            <Maximize2 size={12} color={theme.accent} strokeWidth={1.8} />
          ) : (
            <Copy size={12} color={theme.accent} strokeWidth={1.8} />
          )}
          <Text style={[styles.copyHint, { color: theme.accent }]}>
            {hasImage
              ? 'CHẠM ĐỂ XEM ẢNH'
              : vars.length > 0
                ? 'ĐIỀN BIẾN & COPY'
                : 'CHẠM ĐỂ COPY'}
          </Text>
        </View>

        <View style={styles.iconActions}>
          {hasImage && hasText ? (
            <Pressable
              onPress={() => onCopyText(item, vars)}
              hitSlop={8}
              style={styles.iconBtn}
            >
              <Copy size={15} color={theme.inkSecondary} />
            </Pressable>
          ) : null}
          {item.sensitive ? (
            <Pressable
              onPress={() => onToggleReveal(item.id)}
              hitSlop={8}
              style={styles.iconBtn}
            >
              {isRevealed ? (
                <EyeOff size={15} color={theme.inkSecondary} />
              ) : (
                <Eye size={15} color={theme.inkSecondary} />
              )}
            </Pressable>
          ) : null}
          <Pressable
            onPress={() => onTogglePin(item.id)}
            hitSlop={8}
            style={styles.iconBtn}
          >
            <Pin
              size={15}
              color={item.pinned ? theme.accent : theme.inkMuted}
            />
          </Pressable>
          {hasText ? (
            <Pressable
              onPress={() => onSendToQr(item.content)}
              hitSlop={8}
              style={styles.iconBtn}
            >
              <QrCode size={15} color={theme.inkSecondary} />
            </Pressable>
          ) : null}
          <Pressable
            onPress={() => onEdit(item)}
            hitSlop={8}
            style={styles.iconBtn}
          >
            <Edit3 size={15} color={theme.inkSecondary} />
          </Pressable>
          <Pressable
            onPress={() => onDelete(item.id)}
            hitSlop={8}
            style={styles.iconBtn}
          >
            <Trash2 size={15} color={theme.danger} />
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
});

export const VaultScreen = React.memo(function VaultScreen({
  theme,
  snippets,
  onSaveSnippets,
  expenses,
  budgetConfig,
  savedBanks,
  pomodoro,
  pomodoroStats,
  onNavigateTab,
  onNotify,
  onSendToQr,
}: VaultScreenProps) {
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [activeCat, setActiveCat] = useState<'all' | SnippetCategory>('all');
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});

  // Bento Quick VietQR Zoom Modal state
  const [bentoQrOpen, setBentoQrOpen] = useState(false);
  const [bentoQrZoom, setBentoQrZoom] = useState<number>(1);

  // Image lightbox state
  const [viewerItem, setViewerItem] = useState<SnippetItem | null>(null);

  // Editor modal state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formContent, setFormContent] = useState('');
  const [formImageUri, setFormImageUri] = useState<string | undefined>(undefined);
  const [savingImage, setSavingImage] = useState(false);
  const [formCat, setFormCat] = useState<SnippetCategory>('bank');
  const [formPinned, setFormPinned] = useState(false);
  const [formSensitive, setFormSensitive] = useState(false);

  // Dynamic template filler modal
  const [templateTarget, setTemplateTarget] = useState<SnippetItem | null>(null);
  const [templateVars, setTemplateVars] = useState<string[]>([]);
  const [templateValues, setTemplateValues] = useState<Record<string, string>>({});

  const { indexedSnippets, categoryCounts } = useMemo(() => {
    const counts: Record<SnippetCategory, number> = {
      bank: 0,
      code: 0,
      reply: 0,
      address: 0,
      work: 0,
      other: 0,
    };
    const indexed: IndexedSnippet[] = snippets.map((item) => {
      counts[item.category] += 1;
      return {
        item,
        haystack: removeVietnameseTones(
          `${item.title} ${item.content} ${CATEGORY_META[item.category].label}`
        ).toLowerCase(),
        vars: extractTemplateVariables(item.content),
      };
    });
    return { indexedSnippets: indexed, categoryCounts: counts };
  }, [snippets]);

  const filtered = useMemo(() => {
    const qNorm = removeVietnameseTones(deferredQuery.trim()).toLowerCase();
    return indexedSnippets
      .filter((entry) => {
        if (activeCat !== 'all' && entry.item.category !== activeCat) return false;
        if (!qNorm) return true;
        return entry.haystack.includes(qNorm);
      })
      .sort((a, b) => {
        if (a.item.pinned !== b.item.pinned) return a.item.pinned ? -1 : 1;
        return b.item.copyCount - a.item.copyCount || b.item.updatedAt - a.item.updatedAt;
      });
  }, [indexedSnippets, deferredQuery, activeCat]);

  const bumpCopyCount = useCallback(
    (id: string) => {
      const next = snippets.map((s) =>
        s.id === id ? { ...s, copyCount: s.copyCount + 1, updatedAt: Date.now() } : s
      );
      onSaveSnippets(next);
    },
    [snippets, onSaveSnippets]
  );

  const handleCopyText = useCallback(
    async (item: SnippetItem, vars: string[]) => {
      if (vars.length > 0) {
        const initial: Record<string, string> = {};
        for (const v of vars) {
          initial[v] = getSuggestedVariableDefault(v);
        }
        setTemplateTarget(item);
        setTemplateVars(vars);
        setTemplateValues(initial);
        hapticTap('light');
        return;
      }
      if (!item.content.trim()) return;
      await Clipboard.setStringAsync(item.content);
      bumpCopyCount(item.id);
      hapticSuccess();
      onNotify(`Đã copy: ${item.title}`);
    },
    [bumpCopyCount, onNotify]
  );

  const handleOpenImage = useCallback(
    (item: SnippetItem) => {
      if (!item.imageUri) return;
      hapticTap('light');
      setViewerItem(item);
      bumpCopyCount(item.id);
    },
    [bumpCopyCount]
  );

  const handleTapSnippet = useCallback(
    async (item: SnippetItem, vars: string[]) => {
      if (item.imageUri) {
        handleOpenImage(item);
        return;
      }
      await handleCopyText(item, vars);
    },
    [handleOpenImage, handleCopyText]
  );

  const handleToggleReveal = useCallback((id: string) => {
    setRevealedIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  }, []);

  const handleCopyFilledTemplate = async () => {
    if (!templateTarget) return;
    const finalStr = interpolateTemplate(templateTarget.content, templateValues);
    await Clipboard.setStringAsync(finalStr);
    bumpCopyCount(templateTarget.id);
    setTemplateTarget(null);
    hapticSuccess();
    onNotify('Đã điền mẫu & copy vào bộ nhớ tạm');
  };

  const openCreateModal = () => {
    setEditingId(null);
    setFormTitle('');
    setFormContent('');
    setFormImageUri(undefined);
    setFormCat('bank');
    setFormPinned(false);
    setFormSensitive(false);
    setEditorOpen(true);
  };

  const openEditModal = useCallback((item: SnippetItem) => {
    setEditingId(item.id);
    setFormTitle(item.title);
    setFormContent(item.content);
    setFormImageUri(item.imageUri);
    setFormCat(item.category);
    setFormPinned(item.pinned);
    setFormSensitive(item.sensitive);
    setEditorOpen(true);
  }, []);

  const handleAttachFromGallery = async () => {
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.92,
      });
      if (res.canceled || !res.assets?.length) return;
      const asset = res.assets[0];
      setSavingImage(true);
      const storedUri = await persistVaultImage(asset.uri, asset.width);
      setFormImageUri(storedUri);
      hapticSuccess();
    } catch {
      onNotify('Không thể chọn ảnh từ thư viện');
    } finally {
      setSavingImage(false);
    }
  };

  const handleAttachFromCamera = async () => {
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        onNotify('Cần cấp quyền camera để chụp ảnh đính kèm');
        return;
      }
      const res = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 0.9,
      });
      if (res.canceled || !res.assets?.length) return;
      const asset = res.assets[0];
      setSavingImage(true);
      const storedUri = await persistVaultImage(asset.uri, asset.width);
      setFormImageUri(storedUri);
      hapticSuccess();
    } catch {
      onNotify('Không mở được camera trên thiết bị này');
    } finally {
      setSavingImage(false);
    }
  };

  const handleSaveForm = () => {
    if (!formTitle.trim() || (!formContent.trim() && !formImageUri)) {
      onNotify('Hãy nhập tiêu đề và nội dung hoặc chọn ảnh đính kèm');
      return;
    }
    const now = Date.now();
    if (editingId) {
      const oldItem = snippets.find((s) => s.id === editingId);
      if (oldItem?.imageUri && oldItem.imageUri !== formImageUri) {
        deleteVaultImage(oldItem.imageUri);
      }
      const next = snippets.map((s) =>
        s.id === editingId
          ? {
              ...s,
              title: formTitle.trim(),
              content: formContent,
              imageUri: formImageUri,
              category: formCat,
              pinned: formPinned,
              sensitive: formSensitive,
              updatedAt: now,
            }
          : s
      );
      onSaveSnippets(next);
      onNotify('Đã cập nhật mục ghi nhớ');
    } else {
      const item: SnippetItem = {
        id: `snp-${now}-${Math.random().toString(36).slice(2, 6)}`,
        title: formTitle.trim(),
        content: formContent,
        imageUri: formImageUri,
        category: formCat,
        pinned: formPinned,
        sensitive: formSensitive,
        copyCount: 0,
        createdAt: now,
        updatedAt: now,
      };
      onSaveSnippets([item, ...snippets]);
      onNotify('Đã lưu vào Kho Mã');
    }
    hapticSuccess();
    setEditorOpen(false);
  };

  const togglePin = useCallback(
    (id: string) => {
      hapticTap('light');
      onSaveSnippets(
        snippets.map((s) => (s.id === id ? { ...s, pinned: !s.pinned } : s))
      );
    },
    [snippets, onSaveSnippets]
  );

  const deleteSnippet = useCallback(
    (id: string) => {
      hapticTap('medium');
      const target = snippets.find((s) => s.id === id);
      if (target?.imageUri) {
        deleteVaultImage(target.imageUri);
      }
      onSaveSnippets(snippets.filter((s) => s.id !== id));
      onNotify('Đã xóa khỏi Kho Mã');
    },
    [snippets, onSaveSnippets, onNotify]
  );

  const budgetSnapshot = useMemo(
    () => computeMonthlyBudgetSnapshot(expenses, budgetConfig),
    [expenses, budgetConfig]
  );

  const primaryBank = useMemo(() => {
    if (!savedBanks.length) return undefined;
    return [...savedBanks].sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
      return b.useCount - a.useCount || b.updatedAt - a.updatedAt;
    })[0];
  }, [savedBanks]);

  const quickBankImageSnippet = useMemo(
    () =>
      snippets.find((s) => s.category === 'bank' && !!s.imageUri) ??
      snippets.find((s) => s.pinned && !!s.imageUri),
    [snippets]
  );

  const primaryBankQrPayload = useMemo(() => {
    if (!primaryBank) return '';
    return buildVietQrString({
      bankBin: primaryBank.bankBin,
      accountNumber: primaryBank.accountNumber,
    });
  }, [primaryBank]);

  const handlePressBentoQr = () => {
    hapticTap('light');
    if (primaryBank && primaryBankQrPayload) {
      setBentoQrZoom(1);
      setBentoQrOpen(true);
      return;
    }
    if (quickBankImageSnippet) {
      handleOpenImage(quickBankImageSnippet);
      return;
    }
    onNavigateTab('qr');
  };

  const primaryBankMeta = primaryBank
    ? VIETNAM_BANK_BINS[primaryBank.bankBin]
    : undefined;
  const pomoModeMeta = POMODORO_MODE_META[pomodoro.pomoMode];
  const isOverToday = budgetSnapshot.todaySafeRemaining < 0;
  const dailySafeDisplay = Math.abs(budgetSnapshot.todaySafeRemaining);

  const listHeaderNode = (
    <View style={styles.hubHeaderWrap}>
      {/* Bento 2-Column Top Cards */}
      <View style={styles.bentoGrid}>
        <Pressable
          onPress={() => {
            hapticTap('light');
            onNavigateTab('expense');
          }}
          style={({ pressed }) => [
            styles.bentoHeroCard,
            {
              backgroundColor: budgetSnapshot.isOverDailySafe
                ? theme.danger
                : theme.accent,
              opacity: pressed ? 0.92 : 1,
            },
          ]}
        >
          <View style={styles.bentoCardTopRow}>
            <ShieldCheck size={13} color={theme.accentInk} strokeWidth={2.2} />
            <Text
              style={[
                styles.bentoHeroEyebrow,
                { color: theme.accentInk, fontFamily: theme.uiFontSemiBold },
              ]}
            >
              {isOverToday ? 'Vượt hôm nay' : 'An toàn hôm nay'}
            </Text>
          </View>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={[
              styles.bentoHeroVal,
              { color: theme.accentInk, fontFamily: theme.uiFontBold },
            ]}
          >
            {formatVnd(dailySafeDisplay)}
          </Text>
          <Text
            numberOfLines={1}
            style={[
              styles.bentoHeroSub,
              { color: theme.accentInk, fontFamily: theme.uiFontMedium },
            ]}
          >
            Tháng còn {formatVnd(budgetSnapshot.monthRemaining, true)} · Chạm ghi
          </Text>
        </Pressable>

        <Pressable
          onPress={handlePressBentoQr}
          style={({ pressed }) => [
            styles.bentoCard,
            {
              backgroundColor: pressed ? theme.well : theme.surface,
              borderColor: theme.border,
            },
          ]}
        >
          <View style={styles.bentoQrTopRow}>
            <View
              style={[styles.bentoQrPill, { backgroundColor: theme.accentSoft }]}
            >
              <Text style={[styles.bentoQrPillText, { color: theme.accent }]}>
                VIETQR
              </Text>
            </View>
            <Text
              style={[
                styles.bentoActionLink,
                { color: theme.accent, fontFamily: theme.uiFontBold },
              ]}
            >
              {primaryBank || quickBankImageSnippet ? 'Phóng to' : 'Tạo mã'}
            </Text>
          </View>
          <Text
            numberOfLines={1}
            style={[
              styles.bentoCardTitle,
              { color: theme.ink, fontFamily: theme.uiFontBold },
            ]}
          >
            {primaryBank
              ? `${primaryBankMeta?.short ?? primaryBank.bankBin} · ${primaryBank.accountNumber}`
              : quickBankImageSnippet
                ? quickBankImageSnippet.title
                : 'Chưa ghim thẻ QR'}
          </Text>
          <Text
            numberOfLines={1}
            style={[
              styles.bentoCardSub,
              { color: theme.inkSecondary, fontFamily: theme.uiFontRegular },
            ]}
          >
            {primaryBank?.accountName
              ? primaryBank.accountName
              : primaryBank || quickBankImageSnippet
                ? '1 chạm phóng to nhận tiền'
                : 'Nhấn để tạo & lưu STK'}
          </Text>
        </Pressable>
      </View>

      {/* Bento Live Pomodoro Strip */}
      <Pressable
        onPress={() => {
          hapticTap('light');
          onNavigateTab('time');
        }}
        style={({ pressed }) => [
          styles.bentoPomoStrip,
          {
            backgroundColor: pressed ? theme.well : theme.surface,
            borderColor: pomodoro.running ? theme.accent : theme.border,
          },
        ]}
      >
        <View style={styles.bentoPomoLeft}>
          <View
            style={[
              styles.bentoPomoDot,
              {
                backgroundColor: pomodoro.running
                  ? theme.success
                  : theme.inkMuted,
              },
            ]}
          />
          <Clock size={14} color={theme.accent} strokeWidth={2} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text
              numberOfLines={1}
              style={[
                styles.bentoPomoTitle,
                { color: theme.ink, fontFamily: theme.uiFontSemiBold },
              ]}
            >
              {`Pomodoro #${pomodoro.cycleCount} · ${
                pomodoro.activeTaskObj?.title || pomoModeMeta.prompt
              }`}
            </Text>
            <Text
              style={[
                styles.bentoPomoSub,
                { color: theme.inkMuted, fontFamily: theme.uiFontRegular },
              ]}
            >
              {`Hôm nay ${pomodoroStats.todayCount} phiên · Chạm mở quản lý thời gian`}
            </Text>
          </View>
        </View>

        <View style={styles.bentoPomoRight}>
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              pomodoro.toggleStartPause();
            }}
            hitSlop={8}
            style={[
              styles.bentoPomoPlayBtn,
              {
                backgroundColor: pomodoro.running
                  ? theme.well
                  : theme.accentSoft,
                borderColor: pomodoro.running ? theme.border : theme.accent,
              },
            ]}
          >
            {pomodoro.running ? (
              <Pause size={12} color={theme.ink} strokeWidth={2.3} />
            ) : (
              <Play size={12} color={theme.accent} strokeWidth={2.3} />
            )}
          </Pressable>
          <Text style={[styles.bentoPomoClock, { color: theme.accent }]}>
            {formatPomodoroClock(pomodoro.secondsLeft)} ›
          </Text>
        </View>
      </Pressable>

      {/* Search + Add Strip */}
      <View style={styles.searchStrip}>
        <View
          style={[
            styles.searchBox,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Search size={15} color={theme.inkMuted} strokeWidth={1.8} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Tìm Kho Mã (gõ không dấu OK)..."
            placeholderTextColor={theme.inkMuted}
            style={[
              styles.searchInput,
              {
                color: theme.ink,
                fontFamily: theme.uiFontRegular,
                fontSize: scaleFont(13, theme),
              },
            ]}
          />
          {query ? (
            <Pressable onPress={() => setQuery('')}>
              <X size={14} color={theme.inkMuted} />
            </Pressable>
          ) : null}
        </View>

        <TactileButton
          label="THÊM"
          theme={theme}
          variant="primary"
          size="sm"
          mono
          icon={<Plus size={14} color={theme.accentInk} strokeWidth={2.2} />}
          onPress={openCreateModal}
          style={{ minHeight: 40, borderRadius: RADII.sm }}
        />
      </View>

      {/* Category Filter Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.catBar}
      >
        <Pressable
          onPress={() => setActiveCat('all')}
          style={[
            styles.catChip,
            {
              borderColor: activeCat === 'all' ? theme.accent : theme.border,
              backgroundColor:
                activeCat === 'all' ? theme.accent : theme.surface,
            },
          ]}
        >
          <Text
            style={[
              styles.catText,
              {
                color:
                  activeCat === 'all' ? theme.accentInk : theme.inkSecondary,
              },
            ]}
          >
            TẤT CẢ ({snippets.length})
          </Text>
        </Pressable>
        {(Object.keys(CATEGORY_META) as SnippetCategory[]).map((cat) => {
          const count = categoryCounts[cat];
          const active = activeCat === cat;
          return (
            <Pressable
              key={cat}
              onPress={() => setActiveCat(cat)}
              style={[
                styles.catChip,
                {
                  borderColor: active ? theme.accent : theme.border,
                  backgroundColor: active ? theme.accent : theme.surface,
                },
              ]}
            >
              <Text
                style={[
                  styles.catText,
                  { color: active ? theme.accentInk : theme.inkSecondary },
                ]}
              >
                {CATEGORY_META[cat].label.toUpperCase()} ({count})
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      {/* Virtualized Bento Home + Kho Mã Card Feed */}
      <FlatList
        data={filtered}
        keyExtractor={(entry) => entry.item.id}
        style={styles.listScroll}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={10}
        maxToRenderPerBatch={10}
        windowSize={7}
        removeClippedSubviews={Platform.OS === 'android'}
        ListHeaderComponent={listHeaderNode}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text
              style={[
                styles.emptyTitle,
                {
                  color: theme.ink,
                  fontFamily: theme.uiFontSemiBold,
                  fontSize: scaleFont(15, theme),
                },
              ]}
            >
              Không có mục nào khớp
            </Text>
            <Text
              style={[
                styles.emptyDesc,
                {
                  color: theme.inkMuted,
                  fontFamily: theme.uiFontRegular,
                  fontSize: scaleFont(13, theme),
                },
              ]}
            >
              Bấm "+ THÊM" để lưu số tài khoản, ảnh QR ngân hàng, mã lệnh hoặc mẫu trả lời.
            </Text>
          </View>
        }
        renderItem={({ item: entry }) => (
          <SnippetRow
            entry={entry}
            isRevealed={!!revealedIds[entry.item.id]}
            theme={theme}
            onTap={handleTapSnippet}
            onCopyText={handleCopyText}
            onOpenImage={handleOpenImage}
            onToggleReveal={handleToggleReveal}
            onTogglePin={togglePin}
            onSendToQr={onSendToQr}
            onEdit={openEditModal}
            onDelete={deleteSnippet}
          />
        )}
      />

      {/* Bento Quick VietQR Lightbox */}
      <Modal
        visible={bentoQrOpen && !!primaryBank}
        animationType="fade"
        transparent
        onRequestClose={() => setBentoQrOpen(false)}
      >
        <View style={styles.qrLightboxOverlay}>
          <View style={styles.qrLightboxHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.qrLightboxTitle}>
                VietQR · {primaryBankMeta?.short ?? primaryBank?.bankBin}
              </Text>
              <Text style={styles.qrLightboxSub}>
                Zoom {bentoQrZoom.toFixed(1)}× · Đưa khách quét trực tiếp
              </Text>
            </View>
            <Pressable
              onPress={() => setBentoQrOpen(false)}
              hitSlop={10}
              style={styles.qrLightboxClose}
            >
              <X size={20} color="#FFFFFF" strokeWidth={2.4} />
            </Pressable>
          </View>

          <View style={styles.qrLightboxBody}>
            {primaryBank ? (
              <View style={{ transform: [{ scale: bentoQrZoom }] }}>
                <VietQrFramedCard
                  value={primaryBankQrPayload}
                  meta={{
                    bankShort: primaryBankMeta?.short ?? primaryBank.bankBin,
                    bankName: primaryBankMeta?.name ?? 'Ngân hàng Việt Nam',
                    accountNumber: primaryBank.accountNumber,
                    accountName: primaryBank.accountName,
                  }}
                  width={286}
                  theme={theme}
                />
              </View>
            ) : null}
          </View>

          <View style={styles.qrLightboxFooter}>
            <View style={styles.qrLightboxZoomRow}>
              {[1, 1.15, 1.3].map((z) => {
                const active = Math.abs(bentoQrZoom - z) < 0.04;
                return (
                  <Pressable
                    key={z}
                    onPress={() => {
                      hapticTap('light');
                      setBentoQrZoom(z);
                    }}
                    style={[
                      styles.qrLightboxZoomPill,
                      active && { backgroundColor: theme.accent },
                    ]}
                  >
                    <Text style={styles.qrLightboxZoomText}>
                      {z === 1 ? '1.0×' : z === 1.15 ? '1.5×' : '2.0×'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <TactileButton
              label="MỞ TRUNG TÂM QR ĐẦY ĐỦ"
              theme={theme}
              variant="primary"
              mono
              size="sm"
              onPress={() => {
                setBentoQrOpen(false);
                onNavigateTab('qr');
              }}
            />
          </View>
        </View>
      </Modal>

      {/* Full-Screen Zoomable Image Lightbox (great for Shipper / Bank QR / Detailed Docs) */}
      <ZoomableImageViewer
        visible={!!viewerItem}
        uri={viewerItem?.imageUri}
        title={viewerItem?.title}
        content={viewerItem?.content}
        theme={theme}
        onClose={() => setViewerItem(null)}
        onCopyContent={
          viewerItem?.content.trim()
            ? async () => {
                if (!viewerItem) return;
                const vars = extractTemplateVariables(viewerItem.content);
                setViewerItem(null);
                await handleCopyText(viewerItem, vars);
              }
            : undefined
        }
      />

      {/* Create / Edit Snippet Modal */}
      <Modal
        visible={editorOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setEditorOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalSheet,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <View
              style={[styles.modalHeader, { borderBottomColor: theme.border }]}
            >
              <Text style={[styles.modalTitle, { color: theme.ink }]}>
                {editingId ? 'SỬA MỤC GHI NHỚ' : 'THÊM MỤC GHI NHỚ MỚI'}
              </Text>
              <Pressable onPress={() => setEditorOpen(false)} hitSlop={8}>
                <X size={18} color={theme.ink} />
              </Pressable>
            </View>

            <ScrollView
              style={styles.modalBody}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={[styles.fieldLabel, { color: theme.inkMuted }]}>
                TIÊU ĐỀ NGẮN
              </Text>
              <TextInput
                value={formTitle}
                onChangeText={setFormTitle}
                placeholder="VD: QR Ngân hàng MB, Số tài khoản VCB..."
                placeholderTextColor={theme.inkMuted}
                style={[
                  styles.fieldInput,
                  {
                    backgroundColor: theme.well,
                    borderColor: theme.border,
                    color: theme.ink,
                    fontFamily: theme.uiFontRegular,
                  },
                ]}
              />

              <Text style={[styles.fieldLabel, { color: theme.inkMuted }]}>
                PHÂN LOẠI
              </Text>
              <View style={styles.catGrid}>
                {(Object.keys(CATEGORY_META) as SnippetCategory[]).map((cat) => {
                  const active = formCat === cat;
                  return (
                    <Pressable
                      key={cat}
                      onPress={() => setFormCat(cat)}
                      style={[
                        styles.catSelectBtn,
                        {
                          borderColor: active ? theme.accent : theme.border,
                          backgroundColor: active
                            ? theme.accentSoft
                            : theme.well,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.catSelectText,
                          {
                            color: active ? theme.accent : theme.ink,
                            fontFamily: theme.uiFontMedium,
                          },
                        ]}
                      >
                        {CATEGORY_META[cat].label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Image Attachment Section */}
              <Text style={[styles.fieldLabel, { color: theme.inkMuted }]}>
                ẢNH ĐÍNH KÈM (QR NGÂN HÀNG / THẺ / GIẤY TỜ)
              </Text>
              <View style={styles.attachRow}>
                <TactileButton
                  label={savingImage ? 'ĐANG XỬ LÝ...' : 'CHỌN ẢNH'}
                  theme={theme}
                  size="sm"
                  mono
                  disabled={savingImage}
                  icon={<ImageIcon size={13} color={theme.ink} />}
                  onPress={handleAttachFromGallery}
                  style={{ flex: 1 }}
                />
                {Platform.OS !== 'web' ? (
                  <TactileButton
                    label="CHỤP ẢNH"
                    theme={theme}
                    size="sm"
                    mono
                    disabled={savingImage}
                    icon={<Camera size={13} color={theme.ink} />}
                    onPress={handleAttachFromCamera}
                    style={{ flex: 1 }}
                  />
                ) : null}
                {formImageUri ? (
                  <TactileButton
                    label="GỠ ẢNH"
                    theme={theme}
                    variant="danger"
                    size="sm"
                    mono
                    onPress={() => setFormImageUri(undefined)}
                  />
                ) : null}
              </View>

              {formImageUri ? (
                <View
                  style={[
                    styles.attachPreviewWrap,
                    { backgroundColor: theme.well, borderColor: theme.border },
                  ]}
                >
                  <Image
                    source={{ uri: formImageUri }}
                    style={styles.attachPreviewImg}
                    resizeMode="contain"
                  />
                </View>
              ) : null}

              <View style={styles.contentLabelRow}>
                <Text style={[styles.fieldLabel, { color: theme.inkMuted }]}>
                  NỘI DUNG CHỮ (TÙY CHỌN NẾU ĐÃ CÓ ẢNH)
                </Text>
              </View>
              <TextInput
                multiline
                value={formContent}
                onChangeText={setFormContent}
                placeholder="Nhập đoạn mã hoặc để trống nếu chỉ lưu ảnh QR..."
                placeholderTextColor={theme.inkMuted}
                textAlignVertical="top"
                style={[
                  styles.fieldTextArea,
                  {
                    backgroundColor: theme.well,
                    borderColor: theme.border,
                    color: theme.ink,
                    fontFamily: theme.uiFontRegular,
                  },
                ]}
              />

              <View style={styles.varHelpers}>
                {['{{tên}}', '{{ngày}}', '{{số_tiền}}', '{{mã_đơn}}'].map((v) => (
                  <Pressable
                    key={v}
                    onPress={() => setFormContent((prev) => prev + v)}
                    style={[
                      styles.varChip,
                      { borderColor: theme.border, backgroundColor: theme.well },
                    ]}
                  >
                    <Text style={[styles.varChipText, { color: theme.inkSecondary }]}>
                      + {v}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <View
                style={[styles.toggleGroup, { borderColor: theme.border }]}
              >
                <HardwareToggle
                  label="Ghim lên đầu danh sách"
                  value={formPinned}
                  onToggle={setFormPinned}
                  theme={theme}
                />
                <HardwareToggle
                  label="Ẩn nội dung nhạy cảm (•••)"
                  description="Che chữ và ảnh xem trước trên danh sách"
                  value={formSensitive}
                  onToggle={setFormSensitive}
                  theme={theme}
                />
              </View>
            </ScrollView>

            <View
              style={[styles.modalFooter, { borderTopColor: theme.border }]}
            >
              <TactileButton
                label="HỦY"
                theme={theme}
                mono
                onPress={() => setEditorOpen(false)}
              />
              <TactileButton
                label="LƯU KHO MÃ"
                theme={theme}
                variant="primary"
                mono
                disabled={savingImage}
                onPress={handleSaveForm}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Dynamic Template Filler Modal */}
      <Modal
        visible={!!templateTarget}
        animationType="fade"
        transparent
        onRequestClose={() => setTemplateTarget(null)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalSheet,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <View
              style={[styles.modalHeader, { borderBottomColor: theme.border }]}
            >
              <Text style={[styles.modalTitle, { color: theme.ink }]}>
                ĐIỀN BIẾN SỐ MẪU
              </Text>
              <Pressable onPress={() => setTemplateTarget(null)} hitSlop={8}>
                <X size={18} color={theme.ink} />
              </Pressable>
            </View>

            <ScrollView
              style={styles.modalBody}
              keyboardShouldPersistTaps="handled"
            >
              {templateVars.map((v) => (
                <View key={v} style={{ marginBottom: 10 }}>
                  <Text style={[styles.fieldLabel, { color: theme.inkMuted }]}>
                    {v.toUpperCase()}
                  </Text>
                  <TextInput
                    value={templateValues[v] ?? ''}
                    onChangeText={(txt) =>
                      setTemplateValues((prev) => ({ ...prev, [v]: txt }))
                    }
                    placeholder={`Nhập ${v}...`}
                    placeholderTextColor={theme.inkMuted}
                    style={[
                      styles.fieldInput,
                      {
                        backgroundColor: theme.well,
                        borderColor: theme.border,
                        color: theme.ink,
                        fontFamily: theme.uiFontRegular,
                      },
                    ]}
                  />
                </View>
              ))}

              <Text style={[styles.fieldLabel, { color: theme.inkMuted }]}>
                XEM TRƯỚC KẾT QUẢ
              </Text>
              <View
                style={[
                  styles.previewWell,
                  { backgroundColor: theme.well, borderColor: theme.border },
                ]}
              >
                <Text
                  style={[
                    styles.previewText,
                    { color: theme.ink, fontFamily: theme.uiFontRegular },
                  ]}
                >
                  {templateTarget
                    ? interpolateTemplate(templateTarget.content, templateValues)
                    : ''}
                </Text>
              </View>
            </ScrollView>

            <View
              style={[styles.modalFooter, { borderTopColor: theme.border }]}
            >
              <TactileButton
                label="ĐÓNG"
                theme={theme}
                mono
                onPress={() => setTemplateTarget(null)}
              />
              <TactileButton
                label="COPY ĐOẠN HOÀN CHỈNH"
                theme={theme}
                variant="primary"
                mono
                icon={<Copy size={13} color={theme.accentInk} />}
                onPress={handleCopyFilledTemplate}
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
  hubHeaderWrap: {
    paddingTop: 12,
    paddingBottom: 8,
    gap: 10,
  },
  bentoGrid: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 14,
  },
  bentoHeroCard: {
    flex: 1,
    borderRadius: RADII.md,
    padding: 13,
    justifyContent: 'space-between',
    gap: 4,
    minHeight: 96,
  },
  bentoCardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  bentoHeroEyebrow: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11.5,
    opacity: 0.9,
  },
  bentoHeroVal: {
    fontFamily: FONTS.monoBold,
    fontSize: 17,
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  bentoHeroSub: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11,
    opacity: 0.88,
  },
  bentoCard: {
    flex: 1,
    borderRadius: RADII.md,
    borderWidth: 1,
    padding: 13,
    justifyContent: 'space-between',
    gap: 4,
    minHeight: 96,
  },
  bentoQrTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bentoQrPill: {
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  bentoQrPillText: {
    fontFamily: FONTS.monoBold,
    fontSize: 10,
    letterSpacing: 0.4,
  },
  bentoActionLink: {
    fontFamily: FONTS.sansBold,
    fontSize: 11.5,
  },
  bentoCardTitle: {
    fontSize: 13,
    marginTop: 2,
  },
  bentoCardSub: {
    fontSize: 11.5,
  },
  bentoPomoStrip: {
    marginHorizontal: 14,
    borderRadius: RADII.md,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  bentoPomoLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minWidth: 0,
  },
  bentoPomoDot: {
    width: 7,
    height: 7,
    borderRadius: 999,
  },
  bentoPomoTitle: {
    fontSize: 12.5,
  },
  bentoPomoSub: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11,
    marginTop: 1,
  },
  bentoPomoRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  bentoPomoPlayBtn: {
    width: 26,
    height: 26,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bentoPomoClock: {
    fontFamily: FONTS.monoBold,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  searchStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingTop: 2,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: RADII.sm,
    paddingHorizontal: 12,
    height: 40,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 0,
  },
  catBar: {
    paddingHorizontal: 14,
    paddingVertical: 2,
    gap: 7,
  },
  catChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  catText: {
    fontFamily: FONTS.monoMedium,
    fontSize: 10.5,
    letterSpacing: 0.4,
  },
  listScroll: { flex: 1 },
  listContent: { paddingBottom: 36 },
  emptyBox: {
    padding: 32,
    alignItems: 'flex-start',
  },
  emptyTitle: {
    marginBottom: 6,
  },
  emptyDesc: {
    lineHeight: 20,
  },
  row: {
    marginHorizontal: 14,
    marginBottom: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderWidth: 1,
    borderRadius: RADII.md,
  },
  qrLightboxOverlay: {
    flex: 1,
    backgroundColor: 'rgba(5, 8, 17, 0.96)',
    justifyContent: 'space-between',
    padding: 18,
    paddingTop: 42,
    paddingBottom: 28,
  },
  qrLightboxHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  qrLightboxTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 16,
    color: '#FFFFFF',
  },
  qrLightboxSub: {
    fontFamily: FONTS.monoRegular,
    fontSize: 11.5,
    color: '#94A3B8',
    marginTop: 2,
  },
  qrLightboxClose: {
    width: 38,
    height: 38,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrLightboxBody: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  qrLightboxFooter: {
    gap: 12,
    alignItems: 'center',
  },
  qrLightboxZoomRow: {
    flexDirection: 'row',
    gap: 8,
  },
  qrLightboxZoomPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  qrLightboxZoomText: {
    fontFamily: FONTS.monoBold,
    fontSize: 12,
    color: '#FFFFFF',
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  rowTags: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  catBadge: {
    fontFamily: FONTS.monoBold,
    fontSize: 9.5,
    letterSpacing: 0.7,
    borderWidth: 1,
    borderRadius: 2,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  imgBadge: {
    fontFamily: FONTS.monoBold,
    fontSize: 9.5,
    letterSpacing: 0.7,
    borderWidth: 1,
    borderRadius: 2,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  pinBadge: {
    fontFamily: FONTS.monoBold,
    fontSize: 9.5,
    letterSpacing: 0.6,
  },
  tplBadge: {
    fontFamily: FONTS.monoBold,
    fontSize: 9.5,
    letterSpacing: 0.5,
  },
  copyCount: {
    fontFamily: FONTS.monoRegular,
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
  rowMain: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 8,
  },
  rowTextCol: {
    flex: 1,
  },
  rowTitle: {
    marginBottom: 4,
  },
  rowBody: {
    lineHeight: 19,
  },
  thumbBox: {
    width: 66,
    height: 66,
    borderWidth: 1,
    borderRadius: RADII.xs,
    overflow: 'hidden',
  },
  thumbImg: {
    width: '100%',
    height: '100%',
  },
  thumbMasked: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  copyHintWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  copyHint: {
    fontFamily: FONTS.monoBold,
    fontSize: 10,
    letterSpacing: 0.6,
  },
  iconActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBtn: {
    padding: 2,
  },
  viewerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(10,10,9,0.82)',
    justifyContent: 'center',
    padding: 16,
  },
  viewerCard: {
    borderWidth: 1,
    borderRadius: RADII.xs,
    overflow: 'hidden',
    maxHeight: '90%',
  },
  viewerTitle: {
    letterSpacing: 0.2,
  },
  viewerImageFrame: {
    backgroundColor: '#FFFFFF',
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 280,
    maxHeight: 440,
  },
  viewerImage: {
    width: '100%',
    height: 360,
  },
  viewerTextBox: {
    padding: 12,
    borderTopWidth: 1,
  },
  viewerText: {
    lineHeight: 19,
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
    letterSpacing: 0.9,
  },
  modalBody: { padding: 16 },
  fieldLabel: {
    fontFamily: FONTS.monoMedium,
    fontSize: 10,
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  fieldInput: {
    borderWidth: 1,
    borderRadius: RADII.xs,
    paddingHorizontal: 11,
    paddingVertical: 9,
    fontSize: 13.5,
    marginBottom: 12,
  },
  catGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  catSelectBtn: {
    borderWidth: 1,
    borderRadius: RADII.xs,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  catSelectText: {
    fontSize: 12,
  },
  attachRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  attachPreviewWrap: {
    borderWidth: 1,
    borderRadius: RADII.xs,
    padding: 8,
    marginBottom: 12,
    height: 150,
    alignItems: 'center',
    justifyContent: 'center',
  },
  attachPreviewImg: {
    width: '100%',
    height: '100%',
  },
  contentLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  fieldTextArea: {
    borderWidth: 1,
    borderRadius: RADII.xs,
    padding: 11,
    minHeight: 84,
    fontSize: 13.5,
    lineHeight: 20,
    marginBottom: 8,
  },
  varHelpers: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 14,
  },
  varChip: {
    borderWidth: 1,
    borderRadius: RADII.xs,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  varChipText: {
    fontFamily: FONTS.monoRegular,
    fontSize: 11,
  },
  toggleGroup: {
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    marginBottom: 12,
  },
  previewWell: {
    borderWidth: 1,
    borderRadius: RADII.xs,
    padding: 11,
    marginBottom: 12,
  },
  previewText: {
    fontSize: 13.5,
    lineHeight: 20,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 8,
    padding: 14,
    borderTopWidth: 1,
  },
});
