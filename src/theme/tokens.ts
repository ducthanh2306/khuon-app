import { Platform } from 'react-native';
import {
  AccentColorId,
  AppSettings,
  FontFamilyId,
  FontScaleId,
  InkContrastId,
  ThemeMode,
} from '../types/app';

export interface ThemePalette {
  mode: ThemeMode;
  bg: string;
  surface: string;
  well: string;
  ink: string;
  inkSecondary: string;
  inkMuted: string;
  border: string;
  borderStrong: string;
  accent: string;
  accentInk: string;
  accentSoft: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  statusBarStyle: 'dark' | 'light';
  uiFontRegular: string;
  uiFontMedium: string;
  uiFontSemiBold: string;
  uiFontBold: string;
  uiFontDisplay: string;
  fontScale: number;
}

export const FONTS = {
  sansRegular: 'MomoTrustSans_400Regular',
  sansMedium: 'MomoTrustSans_500Medium',
  sansSemiBold: 'MomoTrustSans_600SemiBold',
  sansBold: 'MomoTrustSans_700Bold',
  momoDisplay: 'MomoTrustDisplay_400Regular',
  interRegular: 'Inter_400Regular',
  interMedium: 'Inter_500Medium',
  interSemiBold: 'Inter_600SemiBold',
  interBold: 'Inter_700Bold',
  jakartaRegular: 'PlusJakartaSans_400Regular',
  jakartaMedium: 'PlusJakartaSans_500Medium',
  jakartaSemiBold: 'PlusJakartaSans_600SemiBold',
  jakartaBold: 'PlusJakartaSans_700Bold',
  vietnamRegular: 'BeVietnamPro_400Regular',
  vietnamMedium: 'BeVietnamPro_500Medium',
  vietnamSemiBold: 'BeVietnamPro_600SemiBold',
  vietnamBold: 'BeVietnamPro_700Bold',
  monoRegular: 'JetBrainsMono_400Regular',
  monoMedium: 'JetBrainsMono_500Medium',
  monoBold: 'JetBrainsMono_700Bold',
  fallbackSans: Platform.select({
    ios: 'System',
    android: 'sans-serif',
    default: 'system-ui, -apple-system, sans-serif',
  }) as string,
  fallbackMono: Platform.select({
    ios: 'Menlo',
    android: 'monospace',
    default: 'ui-monospace, SFMono-Regular, Menlo, monospace',
  }) as string,
  fallbackSerif: Platform.select({
    ios: 'Georgia',
    android: 'serif',
    default: 'Georgia, Cambria, serif',
  }) as string,
};

export const PAPER_THEME: ThemePalette = {
  mode: 'paper',
  bg: '#F6F7FB',
  surface: '#FFFFFF',
  well: '#EEF1F7',
  ink: '#0F172A',
  inkSecondary: '#475569',
  inkMuted: '#94A3B8',
  border: '#E2E8F0',
  borderStrong: '#CBD5E1',
  accent: '#4F46E5',
  accentInk: '#FFFFFF',
  accentSoft: '#EEF2FF',
  success: '#10B981',
  successSoft: '#ECFDF5',
  warning: '#F59E0B',
  warningSoft: '#FFFBEB',
  danger: '#EF4444',
  dangerSoft: '#FEF2F2',
  statusBarStyle: 'dark',
  uiFontRegular: FONTS.sansRegular,
  uiFontMedium: FONTS.sansMedium,
  uiFontSemiBold: FONTS.sansSemiBold,
  uiFontBold: FONTS.sansBold,
  uiFontDisplay: FONTS.momoDisplay,
  fontScale: 1,
};

export const CHARCOAL_THEME: ThemePalette = {
  mode: 'charcoal',
  bg: '#0B0F19',
  surface: '#131A2A',
  well: '#1B2438',
  ink: '#F8FAFC',
  inkSecondary: '#94A3B8',
  inkMuted: '#64748B',
  border: '#1E293B',
  borderStrong: '#334155',
  accent: '#6366F1',
  accentInk: '#FFFFFF',
  accentSoft: 'rgba(99, 102, 241, 0.18)',
  success: '#10B981',
  successSoft: 'rgba(16, 185, 129, 0.16)',
  warning: '#F59E0B',
  warningSoft: 'rgba(245, 158, 11, 0.16)',
  danger: '#EF4444',
  dangerSoft: 'rgba(239, 68, 68, 0.16)',
  statusBarStyle: 'light',
  uiFontRegular: FONTS.sansRegular,
  uiFontMedium: FONTS.sansMedium,
  uiFontSemiBold: FONTS.sansSemiBold,
  uiFontBold: FONTS.sansBold,
  uiFontDisplay: FONTS.momoDisplay,
  fontScale: 1,
};

export const THEMES: Record<ThemeMode, ThemePalette> = {
  paper: PAPER_THEME,
  charcoal: CHARCOAL_THEME,
};

export const ACCENT_PRESETS: Record<
  AccentColorId,
  {
    label: string;
    paper: { accent: string; accentInk: string; accentSoft: string };
    charcoal: { accent: string; accentInk: string; accentSoft: string };
  }
> = {
  indigo: {
    label: 'Indigo Fintech',
    paper: { accent: '#4F46E5', accentInk: '#FFFFFF', accentSoft: '#EEF2FF' },
    charcoal: {
      accent: '#6366F1',
      accentInk: '#FFFFFF',
      accentSoft: 'rgba(99, 102, 241, 0.18)',
    },
  },
  cobalt: {
    label: 'Royal Bento',
    paper: { accent: '#2563EB', accentInk: '#FFFFFF', accentSoft: '#DBEAFE' },
    charcoal: {
      accent: '#3B82F6',
      accentInk: '#FFFFFF',
      accentSoft: 'rgba(59, 130, 246, 0.18)',
    },
  },
  emerald: {
    label: 'Emerald',
    paper: { accent: '#059669', accentInk: '#FFFFFF', accentSoft: '#ECFDF5' },
    charcoal: {
      accent: '#10B981',
      accentInk: '#FFFFFF',
      accentSoft: 'rgba(16, 185, 129, 0.18)',
    },
  },
  vermilion: {
    label: 'Cam Tín Hiệu',
    paper: { accent: '#EA580C', accentInk: '#FFFFFF', accentSoft: '#FFF7ED' },
    charcoal: {
      accent: '#FB923C',
      accentInk: '#0F172A',
      accentSoft: 'rgba(251, 146, 60, 0.18)',
    },
  },
  amber: {
    label: 'Vàng Hổ Phách',
    paper: { accent: '#D97706', accentInk: '#FFFFFF', accentSoft: '#FFFBEB' },
    charcoal: {
      accent: '#FBBF24',
      accentInk: '#0F172A',
      accentSoft: 'rgba(251, 191, 36, 0.18)',
    },
  },
  crimson: {
    label: 'Đỏ Rubi',
    paper: { accent: '#E11D48', accentInk: '#FFFFFF', accentSoft: '#FFF1F2' },
    charcoal: {
      accent: '#FB7185',
      accentInk: '#0F172A',
      accentSoft: 'rgba(251, 113, 133, 0.18)',
    },
  },
};

export const FONT_PRESETS: Record<
  FontFamilyId,
  {
    label: string;
    sample: string;
    regular: string;
    medium: string;
    semiBold: string;
    bold: string;
    display?: string;
  }
> = {
  momotrust: {
    label: 'MoMo Trust Sans',
    sample: 'Chuẩn ví MoMo — mềm mại, rõ số dư',
    regular: FONTS.sansRegular,
    medium: FONTS.sansMedium,
    semiBold: FONTS.sansSemiBold,
    bold: FONTS.sansBold,
    display: FONTS.momoDisplay,
  },
  inter: {
    label: 'Inter (Ngân hàng)',
    sample: 'Chuẩn app Bank & Fintech toàn cầu',
    regular: FONTS.interRegular,
    medium: FONTS.interMedium,
    semiBold: FONTS.interSemiBold,
    bold: FONTS.interBold,
  },
  jakarta: {
    label: 'Plus Jakarta Sans',
    sample: 'Hiện đại chuẩn Neo-Bank & Ví số',
    regular: FONTS.jakartaRegular,
    medium: FONTS.jakartaMedium,
    semiBold: FONTS.jakartaSemiBold,
    bold: FONTS.jakartaBold,
  },
  vietnam: {
    label: 'Be Vietnam Pro',
    sample: 'Chữ hiện đại, rõ dấu tiếng Việt',
    regular: FONTS.vietnamRegular,
    medium: FONTS.vietnamMedium,
    semiBold: FONTS.vietnamSemiBold,
    bold: FONTS.vietnamBold,
  },
  mono: {
    label: 'JetBrains Mono',
    sample: 'Chữ kỹ thuật đồng đều 01234',
    regular: FONTS.monoRegular,
    medium: FONTS.monoMedium,
    semiBold: FONTS.monoMedium,
    bold: FONTS.monoBold,
  },
  system: {
    label: 'Hệ thống (SF/Roboto)',
    sample: 'Phông gốc iOS SF Pro & Android Roboto',
    regular: FONTS.fallbackSans,
    medium: FONTS.fallbackSans,
    semiBold: FONTS.fallbackSans,
    bold: FONTS.fallbackSans,
  },
  serif: {
    label: 'Sách (Serif)',
    sample: 'Kiểu chữ có chân dễ đọc tài liệu',
    regular: FONTS.fallbackSerif,
    medium: FONTS.fallbackSerif,
    semiBold: FONTS.fallbackSerif,
    bold: FONTS.fallbackSerif,
  },
};

export const FONT_SCALE_FACTORS: Record<
  FontScaleId,
  { label: string; factor: number }
> = {
  small: { label: 'Nhỏ (0.9×)', factor: 0.9 },
  normal: { label: 'Chuẩn (1.0×)', factor: 1.0 },
  large: { label: 'Lớn (1.15×)', factor: 1.15 },
  xlarge: { label: 'Rất lớn (1.3×)', factor: 1.3 },
};

const INK_OVERRIDES: Record<
  ThemeMode,
  Record<InkContrastId, { ink: string; inkSecondary: string; inkMuted: string }>
> = {
  paper: {
    default: { ink: '#0F172A', inkSecondary: '#475569', inkMuted: '#94A3B8' },
    high: { ink: '#020617', inkSecondary: '#1E293B', inkMuted: '#475569' },
    warm: { ink: '#2F271E', inkSecondary: '#665A4C', inkMuted: '#918474' },
  },
  charcoal: {
    default: { ink: '#F8FAFC', inkSecondary: '#94A3B8', inkMuted: '#64748B' },
    high: { ink: '#FFFFFF', inkSecondary: '#E2E8F0', inkMuted: '#94A3B8' },
    warm: { ink: '#F2E5CF', inkSecondary: '#BFA98B', inkMuted: '#8A7860' },
  },
};

export function createDefaultSettings(mode: ThemeMode = 'paper'): AppSettings {
  return {
    themeMode: mode,
    accentColor: 'indigo',
    fontFamily: 'momotrust',
    fontScale: 'normal',
    inkContrast: 'default',
    hapticsEnabled: true,
    autoNormalizeOcr: true,
    defaultOcrLang: 'auto',
    vietqrClientId: '',
    vietqrApiKey: '',
    pomodoroMinutes: 25,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
  };
}

export function resolveTheme(settings: AppSettings): ThemePalette {
  const base = THEMES[settings.themeMode] ?? PAPER_THEME;
  const accentSet =
    ACCENT_PRESETS[settings.accentColor]?.[settings.themeMode] ??
    ACCENT_PRESETS.indigo[settings.themeMode];
  const fontSet = FONT_PRESETS[settings.fontFamily] ?? FONT_PRESETS.momotrust;
  const inkSet =
    INK_OVERRIDES[settings.themeMode]?.[settings.inkContrast] ??
    INK_OVERRIDES[settings.themeMode].default;
  const scale = FONT_SCALE_FACTORS[settings.fontScale]?.factor ?? 1;

  return {
    ...base,
    ...accentSet,
    ...inkSet,
    uiFontRegular: fontSet.regular,
    uiFontMedium: fontSet.medium,
    uiFontSemiBold: fontSet.semiBold,
    uiFontBold: fontSet.bold,
    uiFontDisplay: fontSet.display ?? fontSet.bold,
    fontScale: scale,
  };
}

export function scaleFont(size: number, theme: ThemePalette): number {
  return Math.round(size * theme.fontScale * 10) / 10;
}

export const RADII = {
  none: 0,
  xs: 10,
  sm: 14,
  md: 18,
  lg: 24,
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
};
