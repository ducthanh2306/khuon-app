import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { FONTS, RADII, ThemePalette } from '../theme/tokens';
import {
  CategoryBreakdownSlice,
  formatVnd,
} from '../engines/expenseEngine';
import { ExpenseCategoryId } from '../types/app';
import { hapticTap } from '../services/haptics';

interface ExpenseDonutChartProps {
  slices: CategoryBreakdownSlice[];
  totalAmount: number;
  periodLabel: string;
  theme: ThemePalette;
  size?: number;
}

function polarToCartesian(
  cx: number,
  cy: number,
  r: number,
  angleDeg: number
): { x: number; y: number } {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function buildAnnularArcPath(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  startDeg: number,
  endDeg: number
): string {
  const sweep = Math.min(359.6, Math.max(0.5, endDeg - startDeg));
  const clampedEnd = startDeg + sweep;
  const p1 = polarToCartesian(cx, cy, outerR, startDeg);
  const p2 = polarToCartesian(cx, cy, outerR, clampedEnd);
  const p3 = polarToCartesian(cx, cy, innerR, clampedEnd);
  const p4 = polarToCartesian(cx, cy, innerR, startDeg);
  const largeArc = sweep > 180 ? 1 : 0;

  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

export const ExpenseDonutChart = React.memo(function ExpenseDonutChart({
  slices,
  totalAmount,
  periodLabel,
  theme,
  size = 224,
}: ExpenseDonutChartProps) {
  const [selectedCat, setSelectedCat] = useState<ExpenseCategoryId | null>(
    null
  );

  const activeSlice = useMemo(() => {
    if (!slices.length) return null;
    if (selectedCat) {
      const found = slices.find((s) => s.category === selectedCat);
      if (found) return found;
    }
    return slices[0];
  }, [slices, selectedCat]);

  const cx = size / 2;
  const cy = size / 2;
  const outerR = size * 0.46;
  const innerR = size * 0.27;

  const arcSegments = useMemo(() => {
    if (slices.length === 0 || totalAmount <= 0) return [];
    let angle = 0;
    const gapDeg = slices.length > 1 ? 2.2 : 0;
    return slices.map((slice) => {
      const rawSpan = (slice.amount / totalAmount) * 360;
      const startDeg = angle + gapDeg / 2;
      const endDeg = angle + rawSpan - gapDeg / 2;
      angle += rawSpan;
      const isSelected = activeSlice?.category === slice.category;
      const rOut = isSelected ? outerR + 4 : outerR;
      return {
        slice,
        isSelected,
        d:
          slices.length === 1
            ? null
            : buildAnnularArcPath(
                cx,
                cy,
                rOut,
                innerR,
                startDeg,
                Math.max(startDeg + 1, endDeg)
              ),
      };
    });
  }, [slices, totalAmount, activeSlice, cx, cy, outerR, innerR]);

  if (slices.length === 0 || totalAmount <= 0) {
    return (
      <View style={styles.emptyWrap}>
        <Svg width={size} height={size}>
          <Circle
            cx={cx}
            cy={cy}
            r={(outerR + innerR) / 2}
            stroke={theme.well}
            strokeWidth={outerR - innerR}
            fill="none"
          />
        </Svg>
        <View style={styles.centerEmpty}>
          <Text style={[styles.centerPeriod, { color: theme.inkMuted }]}>
            {periodLabel}
          </Text>
          <Text style={[styles.centerTotal, { color: theme.inkMuted }]}>
            0 đ
          </Text>
          <Text style={[styles.centerHint, { color: theme.inkMuted }]}>
            Chưa có chi tiêu
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={[styles.chartStage, { width: size, height: size }]}>
        <Svg width={size} height={size}>
          <G>
            {arcSegments.map(({ slice, isSelected, d }) => {
              if (!d) {
                return (
                  <Circle
                    key={slice.category}
                    cx={cx}
                    cy={cy}
                    r={(outerR + innerR) / 2}
                    stroke={slice.color}
                    strokeWidth={outerR - innerR}
                    fill="none"
                    onPress={() => {
                      hapticTap('light');
                      setSelectedCat(slice.category);
                    }}
                  />
                );
              }
              return (
                <Path
                  key={slice.category}
                  d={d}
                  fill={slice.color}
                  opacity={selectedCat && !isSelected ? 0.65 : 1}
                  onPress={() => {
                    hapticTap('light');
                    setSelectedCat((prev) =>
                      prev === slice.category ? null : slice.category
                    );
                  }}
                />
              );
            })}
          </G>
        </Svg>

        {/* Center Callout Card (matching sample donut tooltip aesthetic) */}
        <Pressable
          onPress={() => setSelectedCat(null)}
          style={[
            styles.centerCallout,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
            },
          ]}
        >
          {activeSlice ? (
            <>
              <View style={styles.calloutTop}>
                <View
                  style={[
                    styles.calloutDot,
                    { backgroundColor: activeSlice.color },
                  ]}
                />
                <Text
                  numberOfLines={1}
                  style={[styles.calloutLabel, { color: theme.inkSecondary }]}
                >
                  {activeSlice.label}
                </Text>
              </View>
              <Text
                numberOfLines={1}
                style={[styles.calloutAmt, { color: theme.ink }]}
              >
                {formatVnd(activeSlice.amount)}
              </Text>
              <Text style={[styles.calloutPct, { color: activeSlice.color }]}>
                {activeSlice.percent.toFixed(1)}%
              </Text>
            </>
          ) : null}
        </Pressable>
      </View>

      {/* Swatch Legend Grid matching sample bottom bar */}
      <View style={styles.legendWrap}>
        {slices.map((slice) => {
          const active = activeSlice?.category === slice.category;
          return (
            <Pressable
              key={slice.category}
              onPress={() => {
                hapticTap('light');
                setSelectedCat(slice.category);
              }}
              style={[
                styles.legendPill,
                {
                  borderColor: active ? slice.color : theme.border,
                  backgroundColor: active ? theme.well : 'transparent',
                },
              ]}
            >
              <View
                style={[styles.legendSwatch, { backgroundColor: slice.color }]}
              />
              <Text
                style={[
                  styles.legendLabel,
                  {
                    color: active ? theme.ink : theme.inkSecondary,
                    fontFamily: active ? theme.uiFontBold : theme.uiFontMedium,
                  },
                ]}
              >
                {slice.label} ({Math.round(slice.percent)}%)
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={[styles.totalFooter, { color: theme.inkMuted }]}>
        TỔNG {periodLabel}:{' '}
        <Text style={{ color: theme.ink, fontFamily: FONTS.monoBold }}>
          {formatVnd(totalAmount)}
        </Text>
      </Text>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 12,
  },
  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    paddingVertical: 8,
  },
  centerEmpty: {
    position: 'absolute',
    alignItems: 'center',
    gap: 2,
  },
  centerPeriod: {
    fontFamily: FONTS.monoMedium,
    fontSize: 9.5,
  },
  centerTotal: {
    fontFamily: FONTS.monoBold,
    fontSize: 16,
  },
  centerHint: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11,
  },
  chartStage: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerCallout: {
    position: 'absolute',
    borderWidth: 1,
    borderRadius: RADII.sm,
    paddingHorizontal: 10,
    paddingVertical: 7,
    alignItems: 'center',
    maxWidth: 126,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
  },
  calloutTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  calloutDot: {
    width: 8,
    height: 8,
    borderRadius: 2,
  },
  calloutLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10.5,
  },
  calloutAmt: {
    fontFamily: FONTS.monoBold,
    fontSize: 11.5,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  calloutPct: {
    fontFamily: FONTS.monoBold,
    fontSize: 10,
    marginTop: 1,
  },
  legendWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  legendPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: RADII.xs,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  legendSwatch: {
    width: 10,
    height: 10,
    borderRadius: 2,
  },
  legendLabel: {
    fontSize: 11.5,
  },
  totalFooter: {
    fontFamily: FONTS.monoMedium,
    fontSize: 10.5,
    letterSpacing: 0.5,
  },
});
