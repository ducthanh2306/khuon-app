import React, { useMemo, useRef, useState } from 'react';
import {
  Image,
  LayoutChangeEvent,
  PanResponder,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { FONTS, RADII, ThemePalette } from '../theme/tokens';

export interface NormalizedCropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface ImageRegionCropperProps {
  uri: string;
  imageWidth: number;
  imageHeight: number;
  crop: NormalizedCropRect;
  onChangeCrop: (next: NormalizedCropRect) => void;
  onGestureActive?: (active: boolean) => void;
  theme: ThemePalette;
  stageHeight?: number;
}

type DragMode =
  | 'move'
  | 'draw'
  | 'tl'
  | 'tr'
  | 'bl'
  | 'br'
  | 't'
  | 'b'
  | 'l'
  | 'r';

const MIN_CROP = 0.07;
const STAGE_PAD = 18;

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function hitTestDragMode(
  px: number,
  py: number,
  boxLeft: number,
  boxTop: number,
  boxW: number,
  boxH: number
): DragMode {
  const right = boxLeft + boxW;
  const bottom = boxTop + boxH;

  // Check corners first with generous radius
  const corners: Array<{ mode: 'tl' | 'tr' | 'bl' | 'br'; x: number; y: number }> = [
    { mode: 'tl', x: boxLeft, y: boxTop },
    { mode: 'tr', x: right, y: boxTop },
    { mode: 'bl', x: boxLeft, y: bottom },
    { mode: 'br', x: right, y: bottom },
  ];

  let bestCorner: 'tl' | 'tr' | 'bl' | 'br' | null = null;
  let bestDist = 30;
  for (const c of corners) {
    const d = Math.hypot(px - c.x, py - c.y);
    if (d <= bestDist) {
      bestDist = d;
      bestCorner = c.mode;
    }
  }
  if (bestCorner) return bestCorner;

  // Check 4 edges for clean single-axis trimming
  const edgeTol = 20;
  const edgePad = 14;
  if (
    Math.abs(py - boxTop) <= edgeTol &&
    px >= boxLeft - edgePad &&
    px <= right + edgePad
  ) {
    return 't';
  }
  if (
    Math.abs(py - bottom) <= edgeTol &&
    px >= boxLeft - edgePad &&
    px <= right + edgePad
  ) {
    return 'b';
  }
  if (
    Math.abs(px - boxLeft) <= edgeTol &&
    py >= boxTop - edgePad &&
    py <= bottom + edgePad
  ) {
    return 'l';
  }
  if (
    Math.abs(px - right) <= edgeTol &&
    py >= boxTop - edgePad &&
    py <= bottom + edgePad
  ) {
    return 'r';
  }

  // Inside active box -> move whole frame
  if (px >= boxLeft && px <= right && py >= boxTop && py <= bottom) {
    return 'move';
  }

  // Outside active box -> draw fresh crop region immediately
  return 'draw';
}

export const ImageRegionCropper = React.memo(function ImageRegionCropper({
  uri,
  imageWidth,
  imageHeight,
  crop,
  onChangeCrop,
  onGestureActive,
  theme,
  stageHeight = 340,
}: ImageRegionCropperProps) {
  const [stageWidth, setStageWidth] = useState(320);
  const [activeMode, setActiveMode] = useState<DragMode | null>(null);

  const cropRef = useRef(crop);
  cropRef.current = crop;
  const onChangeRef = useRef(onChangeCrop);
  onChangeRef.current = onChangeCrop;
  const onGestureRef = useRef(onGestureActive);
  onGestureRef.current = onGestureActive;

  const layout = useMemo(() => {
    const availW = Math.max(100, stageWidth - STAGE_PAD * 2);
    const availH = Math.max(100, stageHeight - STAGE_PAD * 2);
    const safeImgW = Math.max(1, imageWidth);
    const safeImgH = Math.max(1, imageHeight);
    const scale = Math.min(availW / safeImgW, availH / safeImgH);
    const renderW = Math.max(40, safeImgW * scale);
    const renderH = Math.max(40, safeImgH * scale);
    const offsetX = (stageWidth - renderW) / 2;
    const offsetY = (stageHeight - renderH) / 2;
    return { renderW, renderH, offsetX, offsetY };
  }, [stageWidth, stageHeight, imageWidth, imageHeight]);

  const layoutRef = useRef(layout);
  layoutRef.current = layout;

  const dragSessionRef = useRef<{
    mode: DragMode;
    startCrop: NormalizedCropRect;
    anchorNormX: number;
    anchorNormY: number;
  }>({
    mode: 'move',
    startCrop: crop,
    anchorNormX: 0,
    anchorNormY: 0,
  });

  const stageResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponderCapture: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (evt) => {
        onGestureRef.current?.(true);
        const { offsetX, offsetY, renderW, renderH } = layoutRef.current;
        const c = cropRef.current;

        // Because all visual children inside the stage use pointerEvents="none",
        // locationX/locationY are always cleanly relative to the stage wrapper.
        const px = evt.nativeEvent.locationX - offsetX;
        const py = evt.nativeEvent.locationY - offsetY;

        const boxLeft = c.x * renderW;
        const boxTop = c.y * renderH;
        const boxW = c.w * renderW;
        const boxH = c.h * renderH;

        const mode = hitTestDragMode(px, py, boxLeft, boxTop, boxW, boxH);
        const anchorNormX = clamp(px / Math.max(1, renderW), 0, 1);
        const anchorNormY = clamp(py / Math.max(1, renderH), 0, 1);

        dragSessionRef.current = {
          mode,
          startCrop: { ...c },
          anchorNormX,
          anchorNormY,
        };
        setActiveMode(mode);
      },
      onPanResponderMove: (_evt, gs) => {
        const { renderW, renderH } = layoutRef.current;
        const dx = gs.dx / Math.max(1, renderW);
        const dy = gs.dy / Math.max(1, renderH);
        const { mode, startCrop: s, anchorNormX, anchorNormY } = dragSessionRef.current;

        if (mode === 'draw') {
          if (Math.abs(dx) < 0.015 && Math.abs(dy) < 0.015) return;
          const endX = clamp(anchorNormX + dx, 0, 1);
          const endY = clamp(anchorNormY + dy, 0, 1);
          const x = Math.min(anchorNormX, endX);
          const y = Math.min(anchorNormY, endY);
          const w = Math.max(MIN_CROP, Math.abs(endX - anchorNormX));
          const h = Math.max(MIN_CROP, Math.abs(endY - anchorNormY));
          onChangeRef.current({
            x: clamp(x, 0, 1 - MIN_CROP),
            y: clamp(y, 0, 1 - MIN_CROP),
            w: clamp(w, MIN_CROP, 1 - x),
            h: clamp(h, MIN_CROP, 1 - y),
          });
          return;
        }

        if (mode === 'move') {
          onChangeRef.current({
            x: clamp(s.x + dx, 0, 1 - s.w),
            y: clamp(s.y + dy, 0, 1 - s.h),
            w: s.w,
            h: s.h,
          });
          return;
        }

        const right = s.x + s.w;
        const bottom = s.y + s.h;
        let nextX = s.x;
        let nextY = s.y;
        let nextRight = right;
        let nextBottom = bottom;

        if (mode === 'tl' || mode === 'bl' || mode === 'l') {
          nextX = clamp(s.x + dx, 0, right - MIN_CROP);
        }
        if (mode === 'tr' || mode === 'br' || mode === 'r') {
          nextRight = clamp(right + dx, s.x + MIN_CROP, 1);
        }
        if (mode === 'tl' || mode === 'tr' || mode === 't') {
          nextY = clamp(s.y + dy, 0, bottom - MIN_CROP);
        }
        if (mode === 'bl' || mode === 'br' || mode === 'b') {
          nextBottom = clamp(bottom + dy, s.y + MIN_CROP, 1);
        }

        onChangeRef.current({
          x: nextX,
          y: nextY,
          w: Math.max(MIN_CROP, nextRight - nextX),
          h: Math.max(MIN_CROP, nextBottom - nextY),
        });
      },
      onPanResponderRelease: () => {
        setActiveMode(null);
        onGestureRef.current?.(false);
      },
      onPanResponderTerminate: () => {
        setActiveMode(null);
        onGestureRef.current?.(false);
      },
    })
  ).current;

  const handleStageLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0 && Math.abs(w - stageWidth) > 1) {
      setStageWidth(w);
    }
  };

  const boxLeft = crop.x * layout.renderW;
  const boxTop = crop.y * layout.renderH;
  const boxW = crop.w * layout.renderW;
  const boxH = crop.h * layout.renderH;

  return (
    <View
      onLayout={handleStageLayout}
      onTouchStart={() => onGestureActive?.(true)}
      onTouchEnd={() => {
        if (!activeMode) onGestureActive?.(false);
      }}
      onTouchCancel={() => {
        setActiveMode(null);
        onGestureActive?.(false);
      }}
      {...stageResponder.panHandlers}
      style={[
        styles.stage,
        {
          height: stageHeight,
          backgroundColor: '#121211',
          borderColor: theme.border,
        },
      ]}
    >
      {/* Non-interactive rendered image + masks + crisp 8-point frame */}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: layout.offsetX,
          top: layout.offsetY,
          width: layout.renderW,
          height: layout.renderH,
        }}
      >
        <Image
          source={{ uri }}
          style={{ width: layout.renderW, height: layout.renderH }}
          resizeMode="stretch"
        />

        {/* Outside dimmed masks */}
        <View
          style={[styles.dimMask, { top: 0, left: 0, right: 0, height: boxTop }]}
        />
        <View
          style={[
            styles.dimMask,
            { top: boxTop + boxH, left: 0, right: 0, bottom: 0 },
          ]}
        />
        <View
          style={[
            styles.dimMask,
            { top: boxTop, left: 0, width: boxLeft, height: boxH },
          ]}
        />
        <View
          style={[
            styles.dimMask,
            {
              top: boxTop,
              left: boxLeft + boxW,
              right: 0,
              height: boxH,
            },
          ]}
        />

        {/* Active selection frame */}
        <View
          style={[
            styles.cropBox,
            {
              left: boxLeft,
              top: boxTop,
              width: boxW,
              height: boxH,
              borderColor: theme.accent,
            },
          ]}
        >
          {/* Rule-of-thirds guide grid */}
          <View style={[styles.gridLineH, { top: '33.3%' }]} />
          <View style={[styles.gridLineH, { top: '66.6%' }]} />
          <View style={[styles.gridLineV, { left: '33.3%' }]} />
          <View style={[styles.gridLineV, { left: '66.6%' }]} />

          {/* 4 Corner Brackets */}
          <View
            style={[
              styles.cornerMark,
              styles.cTL,
              { borderColor: activeMode === 'tl' ? '#FFFFFF' : theme.accent },
            ]}
          />
          <View
            style={[
              styles.cornerMark,
              styles.cTR,
              { borderColor: activeMode === 'tr' ? '#FFFFFF' : theme.accent },
            ]}
          />
          <View
            style={[
              styles.cornerMark,
              styles.cBL,
              { borderColor: activeMode === 'bl' ? '#FFFFFF' : theme.accent },
            ]}
          />
          <View
            style={[
              styles.cornerMark,
              styles.cBR,
              { borderColor: activeMode === 'br' ? '#FFFFFF' : theme.accent },
            ]}
          />

          {/* 4 Edge Trim Grip Pills */}
          <View
            style={[
              styles.edgePillH,
              {
                top: -3,
                backgroundColor: activeMode === 't' ? '#FFFFFF' : theme.accent,
              },
            ]}
          />
          <View
            style={[
              styles.edgePillH,
              {
                bottom: -3,
                backgroundColor: activeMode === 'b' ? '#FFFFFF' : theme.accent,
              },
            ]}
          />
          <View
            style={[
              styles.edgePillV,
              {
                left: -3,
                backgroundColor: activeMode === 'l' ? '#FFFFFF' : theme.accent,
              },
            ]}
          />
          <View
            style={[
              styles.edgePillV,
              {
                right: -3,
                backgroundColor: activeMode === 'r' ? '#FFFFFF' : theme.accent,
              },
            ]}
          />
        </View>
      </View>

      {/* Subtle top-left helper tag */}
      <View pointerEvents="none" style={styles.hintPill}>
        <Text style={styles.hintText}>
          KÉO GÓC / CẠNH ĐỂ CẮT · VẼ KHUNG MỚI BÊN NGOÀI
        </Text>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  stage: {
    width: '100%',
    borderWidth: 1,
    borderRadius: RADII.xs,
    overflow: 'hidden',
    position: 'relative',
  },
  dimMask: {
    position: 'absolute',
    backgroundColor: 'rgba(10, 10, 9, 0.58)',
  },
  cropBox: {
    position: 'absolute',
    borderWidth: 1.5,
  },
  gridLineH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
  },
  gridLineV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
  },
  cornerMark: {
    position: 'absolute',
    width: 18,
    height: 18,
  },
  cTL: { top: -2, left: -2, borderTopWidth: 4, borderLeftWidth: 4 },
  cTR: { top: -2, right: -2, borderTopWidth: 4, borderRightWidth: 4 },
  cBL: { bottom: -2, left: -2, borderBottomWidth: 4, borderLeftWidth: 4 },
  cBR: { bottom: -2, right: -2, borderBottomWidth: 4, borderRightWidth: 4 },
  edgePillH: {
    position: 'absolute',
    alignSelf: 'center',
    left: '50%',
    marginLeft: -15,
    width: 30,
    height: 5,
    borderRadius: 3,
  },
  edgePillV: {
    position: 'absolute',
    top: '50%',
    marginTop: -15,
    width: 5,
    height: 30,
    borderRadius: 3,
  },
  hintPill: {
    position: 'absolute',
    bottom: 4,
    alignSelf: 'center',
    backgroundColor: 'rgba(10, 10, 9, 0.72)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADII.xs,
  },
  hintText: {
    fontFamily: FONTS.monoMedium,
    fontSize: 9,
    color: '#D8D5CC',
    letterSpacing: 0.4,
  },
});
