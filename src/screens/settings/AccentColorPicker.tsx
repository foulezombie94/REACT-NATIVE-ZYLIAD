import { ScaledText } from '../../components/ScaledText';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  PanResponder,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { AppIcon } from '../../components/AppIcon';
import { ACCENT_IDS, accentLabel, accentSwatch, type AccentId } from '../../data/accent';
import { haptic } from '../../haptics';
import { useTheme } from '../../theme';
import { useSettingsColors } from './SettingsUi';

export type AccentColorPickerProps = {
  value: AccentId;
  onChange: (value: AccentId) => void;
  language: 'fr' | 'en';
  scheme: 'light' | 'dark';
  accessibilityLabel: string;
};

const SWATCH_SIZE = 22;
const COMPACT_WIDTH = 700;

function AccentSwatch({ color, size = SWATCH_SIZE }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 22 22">
      <Circle cx="11" cy="11" r="11" fill={color} />
    </Svg>
  );
}

export function AccentColorPicker({
  value,
  onChange,
  language,
  scheme,
  accessibilityLabel,
}: AccentColorPickerProps) {
  const theme = useTheme();
  const colors = useSettingsColors();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const compact = width < COMPACT_WIDTH;
  const [open, setOpen] = useState(false);
  const [sheetHeight, setSheetHeight] = useState(460);
  const [progress] = useState(() => new Animated.Value(0));
  const [dragY] = useState(() => new Animated.Value(0));
  const selectedLabel = accentLabel(value, language, scheme);
  const title = language === 'fr' ? 'Couleur d’accentuation' : 'Accent color';
  const closeLabel = language === 'fr' ? 'Fermer' : 'Close';

  const dismiss = useCallback(() => {
    Animated.timing(progress, {
      toValue: 0,
      duration: 180,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (!finished) return;
      dragY.setValue(0);
      setOpen(false);
    });
  }, [dragY, progress]);

  useEffect(() => {
    if (!open) return;
    dragY.setValue(0);
    progress.setValue(0);
    Animated.spring(progress, {
      toValue: 1,
      damping: 24,
      stiffness: 280,
      mass: 0.86,
      useNativeDriver: true,
    }).start();
  }, [dragY, open, progress]);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_event, gesture) =>
          compact && gesture.dy > 8 && Math.abs(gesture.dy) > Math.abs(gesture.dx),
        onPanResponderMove: (_event, gesture) => {
          if (gesture.dy > 0) dragY.setValue(gesture.dy);
        },
        onPanResponderRelease: (_event, gesture) => {
          if (gesture.dy > 88 || gesture.vy > 1.1) {
            dismiss();
            return;
          }
          Animated.spring(dragY, {
            toValue: 0,
            damping: 22,
            stiffness: 280,
            mass: 0.8,
            useNativeDriver: true,
          }).start();
        },
      }),
    [compact, dismiss, dragY],
  );

  const pick = (id: AccentId) => {
    if (id !== value) {
      haptic('select');
      onChange(id);
    }
    dismiss();
  };

  const sheetTranslate = Animated.add(
    progress.interpolate({
      inputRange: [0, 1],
      outputRange: [compact ? sheetHeight : 18, 0],
    }),
    dragY,
  );

  return (
    <View>
      <Pressable
        onPress={() => {
          haptic('tap');
          setOpen(true);
        }}
        accessibilityRole="button"
        accessibilityLabel={`${accessibilityLabel}, ${selectedLabel}`}
        accessibilityState={{ expanded: open }}
        style={({ pressed }) => [styles.trigger, pressed && styles.pressed]}
      >
        <AccentSwatch color={accentSwatch(value, scheme)} size={16} />
        <ScaledText style={[styles.triggerLabel, { color: colors.secondary }]}>{selectedLabel}</ScaledText>
        <AppIcon name="chevron-down" size={12} color={colors.tertiary} />
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={dismiss}
      >
        <View style={[styles.modalRoot, !compact && styles.modalRootWide]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={dismiss}
            accessibilityRole="button"
            accessibilityLabel={closeLabel}
          >
            <Animated.View
              style={[
                styles.scrim,
                {
                  backgroundColor: theme.scrim,
                  opacity: progress,
                },
              ]}
            />
          </Pressable>

          <Animated.View
            onLayout={(event) => setSheetHeight(event.nativeEvent.layout.height)}
            {...(compact ? pan.panHandlers : undefined)}
            style={[
              compact ? styles.sheet : styles.card,
              {
                backgroundColor: compact ? colors.background : colors.card,
                paddingBottom: compact ? Math.max(insets.bottom, 12) + 8 : 8,
                opacity: compact ? 1 : progress,
                transform: compact
                  ? [{ translateY: sheetTranslate }]
                  : [
                      {
                        scale: progress.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0.96, 1],
                        }),
                      },
                    ],
              },
            ]}
          >
            {compact ? (
              <View style={styles.grabberHit}>
                <View style={[styles.grabber, { backgroundColor: theme.grabber }]} />
              </View>
            ) : null}

            <ScaledText style={[styles.title, { color: colors.label }]}>{title}</ScaledText>

            <View
              style={[
                styles.list,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.separator,
                },
              ]}
              accessibilityRole="menu"
            >
              {ACCENT_IDS.map((id, index) => {
                const checked = value === id;
                const name = accentLabel(id, language, scheme);
                return (
                  <View key={id}>
                    {index > 0 ? (
                      <View style={[styles.divider, { backgroundColor: colors.separator }]} />
                    ) : null}
                    <Pressable
                      onPress={() => pick(id)}
                      accessibilityRole="menuitem"
                      accessibilityState={{ selected: checked }}
                      accessibilityLabel={name}
                      style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.pressed }]}
                    >
                      <AccentSwatch color={accentSwatch(id, scheme)} />
                      <ScaledText style={[styles.name, { color: colors.label }]}>{name}</ScaledText>
                      {checked ? <AppIcon name="checkmark" size={18} color={theme.accent} /> : null}
                    </Pressable>
                  </View>
                );
              })}
            </View>
          </Animated.View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  trigger: {
    minHeight: 32,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
    paddingLeft: 8,
  },
  triggerLabel: {
    fontSize: 17,
  },
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalRootWide: {
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  scrim: {
    ...StyleSheet.absoluteFill,
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  card: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 360,
    borderRadius: 22,
    paddingHorizontal: 12,
    paddingTop: 16,
  },
  grabberHit: {
    alignItems: 'center',
    paddingTop: 4,
    paddingBottom: 10,
  },
  grabber: {
    width: 36,
    height: 5,
    borderRadius: 3,
  },
  title: {
    fontSize: 17,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 14,
  },
  list: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
  },
  row: {
    minHeight: 52,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  name: {
    flex: 1,
    fontSize: 17,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 50,
  },
  pressed: {
    opacity: 0.72,
  },
});
