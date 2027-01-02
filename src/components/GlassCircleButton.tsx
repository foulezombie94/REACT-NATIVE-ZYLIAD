import { GlassView, isGlassEffectAPIAvailable } from 'expo-glass-effect';
import React from 'react';
import { Platform, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import { haptic, type HapticKind } from '../haptics';
import { useTheme } from '../theme';

type GlassCircleButtonProps = {
  accessibilityLabel: string;
  onPress?: () => void;
  filled?: boolean;
  fillColor?: string;
  /** Untinted glass, for content that brings its own color. */
  clear?: boolean;
  size?: number;
  style?: ViewStyle;
  /** Visual only: the parent owns the tap, such as a native SwiftUI Menu. */
  decorative?: boolean;
  /** Liquid glass stretch on touch. Off for controls that must keep a fixed shape. */
  interactive?: boolean;
  /** Haptic played on press. Pass false to silence a control that already has its own. */
  haptic?: HapticKind | false;
  disabled?: boolean;
  children: React.ReactNode;
};

function liquidGlassAvailable(): boolean {
  if (Platform.OS !== 'ios') return false;
  try {
    return isGlassEffectAPIAvailable();
  } catch {
    return false;
  }
}

export function GlassCircleButton({
  accessibilityLabel,
  onPress,
  filled = false,
  fillColor = '#007AFF',
  clear = false,
  size = 44,
  style,
  decorative = false,
  interactive = true,
  haptic: hapticKind = 'tap',
  disabled = false,
  children,
}: GlassCircleButtonProps) {
  const theme = useTheme();
  const useLiquidGlass = liquidGlassAvailable();
  const fill = filled ? fillColor : theme.neutralFill;
  const box = { width: size, height: size };
  const circle = { ...box, borderRadius: size / 2 };
  const fillBox = [styles.fill, box];
  const glassStyle = [
    styles.circle,
    styles.stretchGlass,
    circle,
    // Color comes from tintColor so the fill stretches with the glass. A solid
    // background stays as a second circle while the glass morphs.
    !clear && { backgroundColor: 'transparent' },
    // Keeps the edge visible when the fill is close to the page color, such as black on dark.
    filled && { borderWidth: StyleSheet.hairlineWidth, borderColor: theme.glassBorder },
    clear && { borderWidth: StyleSheet.hairlineWidth, borderColor: theme.clearGlassBorder },
  ];

  const hit = decorative ? (
    <View
      pointerEvents="none"
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={fillBox}
    >
      {children}
    </View>
  ) : (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        if (disabled || !onPress) return;
        if (hapticKind !== false) haptic(hapticKind);
        onPress();
      }}
      style={({ pressed }) => [fillBox, pressed && !useLiquidGlass && !disabled && styles.pressed]}
    >
      {children}
    </Pressable>
  );

  if (useLiquidGlass) {
    return (
      <View style={[box, styles.stretchHost, disabled && styles.disabled, style]}>
        <GlassView
          glassEffectStyle={clear ? 'clear' : 'regular'}
          isInteractive={interactive && !decorative && !disabled}
          tintColor={clear ? undefined : fill}
          colorScheme={theme.scheme}
          style={glassStyle}
        >
          {hit}
        </GlassView>
      </View>
    );
  }

  return (
    <View style={[box, disabled && styles.disabled, style]}>
      <View
        style={[
          styles.circle,
          circle,
          styles.circleFallback,
          clear
            ? {
                backgroundColor: theme.clearGlassFill,
                borderColor: theme.clearGlassBorder,
                borderWidth: 1,
              }
            : { backgroundColor: fill, borderColor: theme.glassBorder },
        ]}
      >
        {hit}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pressed: {
    transform: [{ scale: 0.96 }],
  },
  disabled: {
    opacity: 0.38,
  },
  stretchHost: {
    overflow: 'visible',
  },
  stretchGlass: {
    overflow: 'visible',
  },
  fill: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  circle: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleFallback: {
    borderWidth: StyleSheet.hairlineWidth,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
});
