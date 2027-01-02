import { GlassView, isGlassEffectAPIAvailable } from 'expo-glass-effect';
import React from 'react';
import { Platform, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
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
  children,
}: GlassCircleButtonProps) {
  const theme = useTheme();
  const useLiquidGlass = liquidGlassAvailable();
  const fill = filled ? fillColor : theme.neutralFill;
  const box = { width: size, height: size };
  const circle = { ...box, borderRadius: size / 2 };
  const glass = useLiquidGlass ? (
    <GlassView
      glassEffectStyle={clear ? 'clear' : 'regular'}
      isInteractive
      tintColor={clear ? undefined : fill}
      colorScheme={theme.scheme}
      style={[
        styles.circle,
        circle,
        !clear && { backgroundColor: fill },
        // Keeps the edge visible when the fill is close to the page color, such as black on dark.
        filled && { borderWidth: StyleSheet.hairlineWidth, borderColor: theme.glassBorder },
        clear && { borderWidth: StyleSheet.hairlineWidth, borderColor: theme.clearGlassBorder },
      ]}
    >
      <View style={styles.content}>{children}</View>
    </GlassView>
  ) : (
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
      <View style={styles.content}>{children}</View>
    </View>
  );

  if (decorative) {
    return (
      <View
        pointerEvents="none"
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        style={[box, style]}
      >
        {glass}
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [box, style, pressed && styles.pressed]}
    >
      {glass}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: {
    transform: [{ scale: 0.96 }],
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
  content: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
