import { ScaledText } from '../../components/ScaledText';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useMemo, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { AppIcon } from '../../components/AppIcon';
import { usePreferences } from '../../preferences';
import { brand, useTheme } from '../../theme';
import type { VideoFormat } from '../../types';
import { SettingsPageChrome, useSettingsColors } from './SettingsUi';

const FORMATS: VideoFormat[] = ['vertical', 'horizontal', 'square'];
const PREVIEW_STAGE_HEIGHT = 248;
const FRAME_BOX = 44;

function formatRatio(format: VideoFormat): number {
  switch (format) {
    case 'vertical':
      return 9 / 16;
    case 'horizontal':
      return 16 / 9;
    case 'square':
      return 1;
  }
}

function fitFrame(ratio: number, maxWidth: number, maxHeight: number) {
  let width = maxWidth;
  let height = width / ratio;
  if (height > maxHeight) {
    height = maxHeight;
    width = height * ratio;
  }
  return { width, height };
}

function scaledFrame(ratio: number, box: number) {
  return ratio >= 1 ? { width: box, height: box / ratio } : { width: box * ratio, height: box };
}

export function GenerationSettingsPage({ onBack }: { onBack: () => void }) {
  const theme = useTheme();
  const colors = useSettingsColors();
  const {
    text,
    defaultFormat,
    setDefaultFormat,
    hapticsEnabled,
  } = usePreferences();
  const [stage, setStage] = useState({ width: 0, height: PREVIEW_STAGE_HEIGHT });

  const formatMeta = (format: VideoFormat) => {
    switch (format) {
      case 'vertical':
        return {
          title: 'TikTok',
          places: 'Reels · Shorts',
          ratio: '9:16',
          spoken: text('TikTok, Reels et Shorts, vertical 9:16', 'TikTok, Reels and Shorts, vertical 9:16'),
        };
      case 'horizontal':
        return {
          title: 'YouTube',
          places: 'LinkedIn · X',
          ratio: '16:9',
          spoken: text('YouTube, LinkedIn et X, horizontal 16:9', 'YouTube, LinkedIn and X, horizontal 16:9'),
        };
      case 'square':
        return {
          title: 'Instagram',
          places: 'Facebook · X',
          ratio: '1:1',
          spoken: text('Instagram, Facebook et X, carré 1:1', 'Instagram, Facebook and X, square 1:1'),
        };
    }
  };

  const selected = formatMeta(defaultFormat);
  const preview = useMemo(() => {
    const maxWidth = Math.max(0, stage.width - 36);
    const maxHeight = Math.max(0, stage.height - 28);
    return fitFrame(formatRatio(defaultFormat), maxWidth, maxHeight);
  }, [defaultFormat, stage.height, stage.width]);

  const tick = () => {
    if (hapticsEnabled) {
      void Haptics.selectionAsync();
    }
  };

  const onStageLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setStage((current) =>
      current.width === width && current.height === height ? current : { width, height },
    );
  };

  return (
    <SettingsPageChrome title={text('Génération', 'Generation')} onBack={onBack}>
      <View style={styles.block}>
        <ScaledText style={[styles.sectionHeader, { color: colors.sectionHeader }]}>
          {text('Aperçu', 'Preview').toUpperCase()}
        </ScaledText>
        <View style={[styles.previewCard, { backgroundColor: colors.card }]}>
          <View
            onLayout={onStageLayout}
            style={[styles.previewStage, { backgroundColor: theme.tile }]}
            accessibilityRole="image"
            accessibilityLabel={text(
              `Aperçu ${selected.title} ${selected.ratio}`,
              `Preview ${selected.title} ${selected.ratio}`,
            )}
          >
            {preview.width > 0 ? (
              <View
                style={[
                  styles.previewFrame,
                  {
                    width: preview.width,
                    height: preview.height,
                    borderColor: theme.scheme === 'dark' ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.12)',
                  },
                ]}
              >
                <LinearGradient
                  colors={
                    theme.scheme === 'dark'
                      ? ['#3A2A24', '#1A1614', '#241C18']
                      : ['#4A342C', '#241C18', '#3A2A24']
                  }
                  start={{ x: 0.1, y: 0 }}
                  end={{ x: 0.9, y: 1 }}
                  style={StyleSheet.absoluteFill}
                />
                <View style={styles.previewPlay}>
                  <View style={styles.previewPlayCircle}>
                    <AppIcon name="play" size={18} color={brand.white} />
                  </View>
                </View>
                <LinearGradient
                  colors={['transparent', 'rgba(0,0,0,0.72)']}
                  style={styles.previewOverlay}
                >
                  <ScaledText style={styles.previewTitle} numberOfLines={1}>
                    {selected.title} · {selected.ratio}
                  </ScaledText>
                </LinearGradient>
              </View>
            ) : null}
          </View>
        </View>
      </View>

      <View style={styles.block}>
        <ScaledText style={[styles.sectionHeader, { color: colors.sectionHeader }]}>
          {text('Format par défaut', 'Default format').toUpperCase()}
        </ScaledText>
        <View
          style={styles.formatRow}
          accessibilityRole="radiogroup"
          accessibilityLabel={text('Format par défaut', 'Default format')}
        >
          {FORMATS.map((format) => {
            const meta = formatMeta(format);
            const checked = defaultFormat === format;
            const frame = scaledFrame(formatRatio(format), FRAME_BOX);
            return (
              <Pressable
                key={format}
                onPress={() => {
                  if (checked) return;
                  tick();
                  setDefaultFormat(format);
                }}
                accessibilityRole="radio"
                accessibilityState={{ checked }}
                accessibilityLabel={meta.spoken}
                style={({ pressed }) => [
                  styles.formatCard,
                  {
                    backgroundColor: checked
                      ? theme.scheme === 'dark'
                        ? 'rgba(217,119,87,0.18)'
                        : 'rgba(217,119,87,0.10)'
                      : colors.card,
                    borderColor: checked ? theme.accent : colors.separator,
                  },
                  pressed && styles.pressed,
                ]}
              >
                {checked ? (
                  <View style={[styles.checkBadge, { backgroundColor: theme.accent }]}>
                    <AppIcon name="checkmark" size={11} color={theme.onAccent} />
                  </View>
                ) : null}
                <View style={styles.formatFrameSlot}>
                  <View
                    style={[
                      styles.formatFrame,
                      frame,
                      {
                        borderColor: checked ? theme.accent : colors.secondary,
                        backgroundColor: checked
                          ? 'rgba(217,119,87,0.22)'
                          : theme.scheme === 'dark'
                            ? 'rgba(255,255,255,0.06)'
                            : 'rgba(0,0,0,0.04)',
                      },
                    ]}
                  />
                </View>
                <ScaledText style={[styles.formatTitle, { color: colors.label }]} numberOfLines={1}>
                  {meta.title}
                </ScaledText>
                <ScaledText style={[styles.formatPlaces, { color: colors.secondary }]} numberOfLines={1}>
                  {meta.places}
                </ScaledText>
                <ScaledText style={[styles.formatRatio, { color: checked ? theme.accent : colors.secondary }]}>
                  {meta.ratio}
                </ScaledText>
              </Pressable>
            );
          })}
        </View>
      </View>
    </SettingsPageChrome>
  );
}

const styles = StyleSheet.create({
  block: {
    marginBottom: 24,
  },
  sectionHeader: {
    fontSize: 13,
    fontWeight: '400',
    marginBottom: 8,
    marginLeft: 20,
    letterSpacing: 0.2,
  },
  previewCard: {
    marginHorizontal: 16,
    borderRadius: 18,
    overflow: 'hidden',
  },
  previewStage: {
    height: PREVIEW_STAGE_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewFrame: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
  },
  previewPlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 28,
  },
  previewPlayCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(217,119,87,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 2,
  },
  previewOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 12,
    paddingTop: 28,
    paddingBottom: 10,
    gap: 4,
  },
  previewTitle: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  formatRow: {
    flexDirection: 'row',
    gap: 10,
    marginHorizontal: 16,
  },
  formatCard: {
    flex: 1,
    minHeight: 132,
    borderRadius: 18,
    borderWidth: 1.5,
    paddingHorizontal: 8,
    paddingTop: 14,
    paddingBottom: 12,
    alignItems: 'center',
  },
  checkBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: brand.spark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formatFrameSlot: {
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  formatFrame: {
    borderWidth: 1.75,
    borderRadius: 5,
  },
  formatTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  formatPlaces: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
    textAlign: 'center',
  },
  formatRatio: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 2,
  },
  pressed: {
    opacity: 0.72,
  },
});
