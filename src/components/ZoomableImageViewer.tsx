import React, { useEffect, useRef, useState } from 'react';
import {
  Image,
  Modal,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Copy, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react-native';
import { FONTS, RADII, ThemePalette, scaleFont } from '../theme/tokens';
import { hapticTap } from '../services/haptics';

interface ZoomableImageViewerProps {
  visible: boolean;
  uri?: string;
  title?: string;
  content?: string;
  theme: ThemePalette;
  onClose: () => void;
  onCopyContent?: () => void;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 4.5;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export const ZoomableImageViewer = React.memo(function ZoomableImageViewer({
  visible,
  uri,
  title,
  content,
  theme,
  onClose,
  onCopyContent,
}: ZoomableImageViewerProps) {
  const { width: winW, height: winH } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const [scale, setScale] = useState(1);
  const [translate, setTranslate] = useState({ x: 0, y: 0 });

  const scaleRef = useRef(1);
  scaleRef.current = scale;
  const translateRef = useRef({ x: 0, y: 0 });
  translateRef.current = translate;
  const winSizeRef = useRef({ w: winW, h: winH });
  winSizeRef.current = { w: winW, h: winH };

  // Reset zoom & pan whenever viewer opens for an image
  useEffect(() => {
    if (visible) {
      setScale(1);
      setTranslate({ x: 0, y: 0 });
    }
  }, [visible, uri]);

  const applyZoom = (nextScale: number, nextTx = translateRef.current.x, nextTy = translateRef.current.y) => {
    const clampedScale = clamp(Math.round(nextScale * 100) / 100, MIN_ZOOM, MAX_ZOOM);
    if (clampedScale <= 1.01) {
      setScale(1);
      setTranslate({ x: 0, y: 0 });
      return;
    }
    const maxPanX = ((clampedScale - 1) * winSizeRef.current.w) / 2;
    const maxPanY = ((clampedScale - 1) * (winSizeRef.current.h * 0.72)) / 2;
    setScale(clampedScale);
    setTranslate({
      x: clamp(nextTx, -maxPanX, maxPanX),
      y: clamp(nextTy, -maxPanY, maxPanY),
    });
  };

  const gestureStateRef = useRef<{
    pinchStartDist: number;
    pinchStartScale: number;
    panStartX: number;
    panStartY: number;
    lastTapMs: number;
    moved: boolean;
  }>({
    pinchStartDist: 0,
    pinchStartScale: 1,
    panStartX: 0,
    panStartY: 0,
    lastTapMs: 0,
    moved: false,
  });

  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt) => {
        const touches = evt.nativeEvent.touches;
        const g = gestureStateRef.current;
        g.moved = false;
        if (touches && touches.length >= 2) {
          g.pinchStartDist = Math.hypot(
            touches[1].pageX - touches[0].pageX,
            touches[1].pageY - touches[0].pageY
          );
          g.pinchStartScale = scaleRef.current;
        } else {
          g.pinchStartDist = 0;
          g.panStartX = translateRef.current.x;
          g.panStartY = translateRef.current.y;
        }
      },
      onPanResponderMove: (evt, gs) => {
        const touches = evt.nativeEvent.touches;
        const g = gestureStateRef.current;

        if (touches && touches.length >= 2) {
          g.moved = true;
          const dist = Math.hypot(
            touches[1].pageX - touches[0].pageX,
            touches[1].pageY - touches[0].pageY
          );
          if (g.pinchStartDist <= 0) {
            g.pinchStartDist = dist;
            g.pinchStartScale = scaleRef.current;
            return;
          }
          const ratio = dist / Math.max(10, g.pinchStartDist);
          applyZoom(g.pinchStartScale * ratio);
          return;
        }

        if (Math.abs(gs.dx) > 4 || Math.abs(gs.dy) > 4) {
          g.moved = true;
        }
        if (scaleRef.current > 1.02) {
          applyZoom(
            scaleRef.current,
            g.panStartX + gs.dx,
            g.panStartY + gs.dy
          );
        }
      },
      onPanResponderRelease: () => {
        const g = gestureStateRef.current;
        g.pinchStartDist = 0;
        if (!g.moved) {
          const now = Date.now();
          if (now - g.lastTapMs < 300) {
            // Double tap switches between 1.0x and 2.5x
            hapticTap('light');
            applyZoom(scaleRef.current > 1.3 ? 1 : 2.5);
            g.lastTapMs = 0;
          } else {
            g.lastTapMs = now;
          }
        }
      },
    })
  ).current;

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent={false}
      statusBarTranslucent
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <View style={styles.root}>
        {/* Interactive Fullscreen Canvas */}
        <View style={styles.stage} {...responder.panHandlers}>
          {uri ? (
            <View
              style={[
                styles.imageWrap,
                {
                  width: winW,
                  height: winH * 0.78,
                  transform: [
                    { translateX: translate.x },
                    { translateY: translate.y },
                    { scale },
                  ],
                },
              ]}
            >
              <Image
                source={{ uri }}
                style={{ width: winW - 16, height: winH * 0.76 }}
                resizeMode="contain"
              />
            </View>
          ) : null}
        </View>

        {/* Top Header Bar with Explicit Corner X Close Button */}
        <View
          style={[
            styles.topBar,
            { paddingTop: Math.max(insets.top + 8, 16) },
          ]}
        >
          <View style={styles.titlePill}>
            <Text
              numberOfLines={1}
              style={[styles.titleText, { fontFamily: theme.uiFontBold }]}
            >
              {title || 'ẢNH KHO MÃ'}
            </Text>
            <Text style={styles.zoomBadge}>{scale.toFixed(1)}×</Text>
          </View>

          <Pressable
            onPress={() => {
              hapticTap('light');
              onClose();
            }}
            hitSlop={14}
            accessibilityLabel="Đóng xem ảnh toàn màn hình"
            style={({ pressed }) => [
              styles.closeCornerBtn,
              pressed && { opacity: 0.75, transform: [{ scale: 0.95 }] },
            ]}
          >
            <X size={22} color="#FFFFFF" strokeWidth={2.4} />
          </Pressable>
        </View>

        {/* Bottom Zoom Controls & Snippet Content Dock */}
        <View
          style={[
            styles.bottomDock,
            { paddingBottom: Math.max(insets.bottom + 12, 16) },
          ]}
        >
          {content && content.trim() ? (
            <Text
              numberOfLines={2}
              selectable
              style={[
                styles.captionText,
                {
                  fontFamily: theme.uiFontRegular,
                  fontSize: scaleFont(12.5, theme),
                },
              ]}
            >
              {content.trim()}
            </Text>
          ) : null}

          <View style={styles.controlsRow}>
            <View style={styles.zoomGroup}>
              <Pressable
                onPress={() => {
                  hapticTap('light');
                  applyZoom(scale - 0.5);
                }}
                style={styles.iconCtrlBtn}
                hitSlop={8}
              >
                <ZoomOut size={16} color="#FFFFFF" />
              </Pressable>

              {[1, 2, 3].map((preset) => {
                const active = Math.abs(scale - preset) < 0.2;
                return (
                  <Pressable
                    key={preset}
                    onPress={() => {
                      hapticTap('light');
                      applyZoom(preset);
                    }}
                    style={[
                      styles.presetBtn,
                      active && {
                        backgroundColor: theme.accent,
                        borderColor: theme.accent,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.presetText,
                        active && { color: theme.accentInk },
                      ]}
                    >
                      {preset}.0×
                    </Text>
                  </Pressable>
                );
              })}

              <Pressable
                onPress={() => {
                  hapticTap('light');
                  applyZoom(scale + 0.5);
                }}
                style={styles.iconCtrlBtn}
                hitSlop={8}
              >
                <ZoomIn size={16} color="#FFFFFF" />
              </Pressable>

              {scale > 1.05 ? (
                <Pressable
                  onPress={() => {
                    hapticTap('light');
                    applyZoom(1);
                  }}
                  style={styles.iconCtrlBtn}
                  hitSlop={8}
                >
                  <RotateCcw size={15} color="#FFFFFF" />
                </Pressable>
              ) : null}
            </View>

            {content && content.trim() && onCopyContent ? (
              <Pressable
                onPress={() => {
                  hapticTap('medium');
                  onCopyContent();
                }}
                style={[styles.copyBtn, { backgroundColor: theme.accent }]}
              >
                <Copy size={13} color={theme.accentInk} />
                <Text style={[styles.copyBtnText, { color: theme.accentInk }]}>
                  COPY
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0A0A09',
  },
  stage: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  imageWrap: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 14,
    paddingBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: 'rgba(10, 10, 9, 0.55)',
  },
  titlePill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  titleText: {
    color: '#F4F3EF',
    fontSize: 14,
    flexShrink: 1,
  },
  zoomBadge: {
    fontFamily: FONTS.monoBold,
    fontSize: 11,
    color: '#F4F3EF',
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: RADII.xs,
  },
  closeCornerBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomDock: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 14,
    paddingTop: 12,
    gap: 10,
    backgroundColor: 'rgba(10, 10, 9, 0.72)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.12)',
  },
  captionText: {
    color: '#E6E4DD',
    lineHeight: 18,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  zoomGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconCtrlBtn: {
    width: 34,
    height: 32,
    borderRadius: RADII.xs,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetBtn: {
    height: 32,
    paddingHorizontal: 9,
    borderRadius: RADII.xs,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetText: {
    fontFamily: FONTS.monoBold,
    fontSize: 11,
    color: '#F4F3EF',
  },
  copyBtn: {
    height: 32,
    paddingHorizontal: 12,
    borderRadius: RADII.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  copyBtnText: {
    fontFamily: FONTS.monoBold,
    fontSize: 11,
    letterSpacing: 0.5,
  },
});
