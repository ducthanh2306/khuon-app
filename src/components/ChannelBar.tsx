import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Clock,
  LayoutGrid,
  QrCode,
  ScanText,
  Wallet,
} from 'lucide-react-native';
import { RADII, ThemePalette } from '../theme/tokens';
import { TabKey } from '../types/app';
import { hapticTap } from '../services/haptics';

interface ChannelBarProps {
  active: TabKey;
  onSelect: (tab: TabKey) => void;
  theme: ThemePalette;
}

const LEFT_TABS: Array<{ key: TabKey; label: string }> = [
  { key: 'vault', label: 'Hub·Kho' },
  { key: 'ocr', label: 'OCR' },
];

const RIGHT_TABS: Array<{ key: TabKey; label: string }> = [
  { key: 'time', label: 'Thời gian' },
  { key: 'expense', label: 'Chi tiêu' },
];

function renderDockIcon(key: TabKey, color: string) {
  switch (key) {
    case 'vault':
      return <LayoutGrid size={19} color={color} strokeWidth={1.9} />;
    case 'ocr':
      return <ScanText size={19} color={color} strokeWidth={1.9} />;
    case 'time':
      return <Clock size={19} color={color} strokeWidth={1.9} />;
    case 'expense':
      return <Wallet size={19} color={color} strokeWidth={1.9} />;
    default:
      return null;
  }
}

export const ChannelBar = React.memo(function ChannelBar({
  active,
  onSelect,
  theme,
}: ChannelBarProps) {
  const insets = useSafeAreaInsets();
  const isQrActive = active === 'qr';

  const renderTabButton = (tab: { key: TabKey; label: string }) => {
    const isActive = tab.key === active;
    const iconColor = isActive ? theme.accent : theme.inkMuted;
    return (
      <Pressable
        key={tab.key}
        onPress={() => {
          if (!isActive) {
            hapticTap('light');
            onSelect(tab.key);
          }
        }}
        style={({ pressed }) => [
          styles.slotBtn,
          {
            backgroundColor: isActive
              ? theme.accentSoft
              : pressed
                ? theme.well
                : 'transparent',
          },
        ]}
      >
        {renderDockIcon(tab.key, iconColor)}
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
          style={[
            styles.slotLabel,
            {
              color: isActive ? theme.accent : theme.inkSecondary,
              fontFamily: isActive ? theme.uiFontBold : theme.uiFontSemiBold,
            },
          ]}
        >
          {tab.label}
        </Text>
      </Pressable>
    );
  };

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: theme.surface,
          borderTopColor: theme.border,
          paddingBottom: Math.max(insets.bottom, 8),
        },
      ]}
    >
      {LEFT_TABS.map(renderTabButton)}

      {/* Prominent Elevated Center QR Button */}
      <View style={styles.centerSlot}>
        <Pressable
          onPress={() => {
            if (!isQrActive) {
              hapticTap('medium');
              onSelect('qr');
            }
          }}
          accessibilityLabel="Quét và Tạo QR"
          style={({ pressed }) => [
            styles.centerQrBtn,
            {
              backgroundColor: theme.accent,
              borderColor: theme.surface,
              shadowColor: theme.accent,
              transform: [
                {
                  scale: pressed ? 0.94 : isQrActive ? 1.05 : 1,
                },
              ],
            },
          ]}
        >
          <QrCode size={24} color={theme.accentInk} strokeWidth={2.2} />
        </Pressable>
        <Text
          numberOfLines={1}
          style={[
            styles.centerQrLabel,
            {
              color: isQrActive ? theme.accent : theme.ink,
              fontFamily: theme.uiFontBold,
            },
          ]}
        >
          QR / Ví
        </Text>
      </View>

      {RIGHT_TABS.map(renderTabButton)}
    </View>
  );
});

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderTopWidth: 1,
    paddingTop: 6,
    paddingHorizontal: 6,
    overflow: 'visible',
    zIndex: 20,
  },
  slotBtn: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 2,
    borderRadius: RADII.sm,
    gap: 3,
  },
  slotLabel: {
    fontSize: 11,
    letterSpacing: 0.1,
  },
  centerSlot: {
    flex: 1.05,
    alignItems: 'center',
    justifyContent: 'flex-end',
    overflow: 'visible',
  },
  centerQrBtn: {
    marginTop: -24,
    width: 56,
    height: 56,
    borderRadius: RADII.md,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS === 'web'
      ? { boxShadow: '0 8px 20px -4px rgba(79, 70, 229, 0.45)' }
      : {
          elevation: 8,
          shadowOffset: { width: 0, height: 6 },
          shadowOpacity: 0.32,
          shadowRadius: 10,
        }),
  },
  centerQrLabel: {
    fontSize: 11,
    marginTop: 3,
    letterSpacing: 0.15,
  },
});
