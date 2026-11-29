import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import QRCode from 'qrcode';
import Svg, {
  Circle,
  G,
  Line,
  Path,
  Rect,
  Text as SvgText,
} from 'react-native-svg';
import { FONTS, RADII, ThemePalette } from '../theme/tokens';

export interface VietQrCardMeta {
  bankShort: string;
  bankName: string;
  accountNumber: string;
  accountName?: string;
  amount?: string;
  purpose?: string;
}

interface VietQrFramedCardProps {
  value: string;
  meta: VietQrCardMeta;
  width?: number;
  theme: ThemePalette;
  svgRef?: React.RefObject<Svg | null>;
}

function truncateText(text: string, maxLen: number): string {
  const clean = text.trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1)}…`;
}

export const VietQrFramedCard = React.memo(function VietQrFramedCard({
  value,
  meta,
  width = 304,
  theme,
  svgRef,
}: VietQrFramedCardProps) {
  const qrGeom = useMemo(() => {
    const clean = value.trim();
    if (!clean) return null;
    try {
      const qr = QRCode.create(clean, { errorCorrectionLevel: 'M' });
      const count = qr.modules.size;
      const data = qr.modules.data;
      const parts: string[] = [];
      for (let r = 0; r < count; r += 1) {
        const rowOffset = r * count;
        let c = 0;
        while (c < count) {
          if (!data[rowOffset + c]) {
            c += 1;
            continue;
          }
          const start = c;
          while (c < count && data[rowOffset + c]) c += 1;
          parts.push(`M${start} ${r}h${c - start}v1h-${c - start}z`);
        }
      }
      return { d: parts.join(''), count };
    } catch {
      return null;
    }
  }, [value]);

  const cardH = Math.round(width * (456 / 360));

  if (!qrGeom) {
    return (
      <View
        style={[
          styles.emptyCard,
          {
            width,
            height: 220,
            borderColor: theme.border,
            backgroundColor: theme.well,
          },
        ]}
      >
        <Text style={[styles.emptyLabel, { color: theme.inkMuted }]}>
          NHẬP SỐ TÀI KHOẢN ĐỂ HIỂN THỊ THẺ VIETQR
        </Text>
      </View>
    );
  }

  const holderName = meta.accountName?.trim().toUpperCase() || '';
  const cleanAmt = (meta.amount ?? '').replace(/[^\d]/g, '');
  const formattedAmt = cleanAmt
    ? `${Number(cleanAmt).toLocaleString('vi-VN')} VND`
    : '';
  const purposeStr = meta.purpose?.trim()
    ? truncateText(meta.purpose.trim(), 34)
    : '';

  const headerLine1 = holderName
    ? truncateText(holderName, 26)
    : truncateText(`${meta.bankShort} · ${meta.bankName}`, 28);
  const headerLine2 = meta.accountNumber.trim() || '---';

  // Fit QR cleanly inside 236x236 box centered inside 360x456 card
  const qrBoxSize = 236;
  const qrX = (360 - qrBoxSize) / 2;
  const qrY = 108;
  const qrScale = qrBoxSize / qrGeom.count;

  const hasSubInfo = Boolean(formattedAmt || purposeStr);
  const subLabel = [formattedAmt, purposeStr].filter(Boolean).join(' · ');

  return (
    <View
      style={[
        styles.outerStage,
        {
          borderColor: theme.border,
          backgroundColor: theme.mode === 'charcoal' ? '#1A2433' : '#EAF2FD',
        },
      ]}
    >
      <View style={styles.cardShadowWrap}>
        <Svg
          ref={svgRef as any}
          width={width}
          height={cardH}
          viewBox="0 0 360 456"
        >
          {/* Backdrop inside exported PNG */}
          <Rect x={0} y={0} width={360} height={456} rx={16} fill="#FFFFFF" />

          {/* Header Band */}
          <Rect x={0} y={0} width={360} height={86} rx={16} fill="#F2F6FC" />
          <Rect x={0} y={70} width={360} height={16} fill="#F2F6FC" />
          <Line x1={0} y1={86} x2={360} y2={86} stroke="#E2E8F2" strokeWidth={1} />

          {/* Bank Geometric Emblem on Top-Left */}
          <G transform="translate(22, 21)">
            <Circle cx={22} cy={22} r={20} fill="#FFFFFF" stroke="#D8E3F2" strokeWidth={1.2} />
            {/* Stylized banking burst / monogram */}
            <Path
              d="M22 8 L24 16 M22 36 L20 28 M8 22 L16 20 M36 22 L28 24 M12 12 L18 18 M32 32 L26 26 M32 12 L26 18 M12 32 L18 26"
              stroke="#E11D48"
              strokeWidth={2.4}
              strokeLinecap="round"
            />
            <Circle cx={22} cy={22} r={3.2} fill="#1C3D7A" />
          </G>

          {/* Beneficiary Name + Account Number */}
          <SvgText
            x={78}
            y={38}
            fill="#1B366B"
            fontSize={holderName ? 15 : 14}
            fontWeight="700"
            fontFamily="sans-serif"
          >
            {headerLine1}
          </SvgText>
          <SvgText
            x={78}
            y={60}
            fill="#273142"
            fontSize={16}
            fontWeight="600"
            fontFamily="monospace"
          >
            {headerLine2}
          </SvgText>
          {holderName ? (
            <SvgText
              x={338}
              y={59}
              fill="#64748B"
              fontSize={11}
              fontWeight="700"
              textAnchor="end"
              fontFamily="sans-serif"
            >
              {truncateText(meta.bankShort, 10)}
            </SvgText>
          ) : null}

          {/* White quiet-zone + sharp QR Matrix */}
          <Rect
            x={qrX - 8}
            y={qrY - 8}
            width={qrBoxSize + 16}
            height={qrBoxSize + 16}
            rx={8}
            fill="#FFFFFF"
          />
          <G transform={`translate(${qrX}, ${qrY}) scale(${qrScale})`}>
            <Path d={qrGeom.d} fill="#1B2538" />
          </G>

          {/* Optional Amount / Purpose pill above footer */}
          {hasSubInfo ? (
            <G>
              <Rect
                x={28}
                y={356}
                width={304}
                height={24}
                rx={6}
                fill="#F4F7FB"
                stroke="#E2E8F2"
                strokeWidth={1}
              />
              <SvgText
                x={180}
                y={372}
                fill="#1E3A70"
                fontSize={11}
                fontWeight="700"
                textAnchor="middle"
                fontFamily="sans-serif"
              >
                {truncateText(subLabel, 40)}
              </SvgText>
            </G>
          ) : null}

          {/* Footer Divider */}
          <Line x1={26} y1={392} x2={334} y2={392} stroke="#EDF1F7" strokeWidth={1} />

          {/* VietQR Brand Mark (Bottom Left) */}
          <G transform="translate(34, 406)">
            <Path
              d="M2 2 L12 22 L22 2 L16.5 2 L12 11.5 L7.5 2 Z"
              fill="#E11D48"
            />
            <Path d="M16 4 L26 2 L20 12 Z" fill="#F43F5E" opacity={0.85} />
            <SvgText
              x={27}
              y={19}
              fill="#1C3D7A"
              fontSize={18}
              fontWeight="800"
              letterSpacing={0.5}
              fontFamily="sans-serif"
            >
              IETQR
            </SvgText>
          </G>

          {/* napas 247 Brand Mark (Bottom Right) */}
          <G transform="translate(216, 406)">
            <SvgText
              x={0}
              y={19}
              fill="#1C3D7A"
              fontSize={18}
              fontWeight="800"
              fontStyle="italic"
              fontFamily="sans-serif"
            >
              napas
            </SvgText>
            <SvgText
              x={68}
              y={19}
              fill="#1C3D7A"
              fontSize={18}
              fontWeight="800"
              fontFamily="sans-serif"
            >
              24
            </SvgText>
            <SvgText
              x={92}
              y={19}
              fill="#4CB848"
              fontSize={18}
              fontWeight="900"
              fontFamily="sans-serif"
            >
              7
            </SvgText>
          </G>
        </Svg>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  outerStage: {
    padding: 14,
    borderWidth: 1,
    borderRadius: RADII.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardShadowWrap: {
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
  },
  emptyCard: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: RADII.xs,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
  },
  emptyLabel: {
    fontFamily: FONTS.monoMedium,
    fontSize: 11,
    textAlign: 'center',
    letterSpacing: 0.5,
  },
});
