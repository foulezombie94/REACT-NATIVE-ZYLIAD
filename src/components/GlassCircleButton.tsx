import { BlurView } from 'expo-blur';
import React from 'react';
import { Platform, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import { theme } from '../theme';

type GlassCircleButtonProps = {
  accessibilityLabel: string;
  onPress: () => void;
  foregroundColor?: string;
  style?: ViewStyle;
  children: React.ReactNode;
};

export function GlassCircleButton({
  accessibilityLabel,
  onPress,
  foregroundColor: _foregroundColor = theme.icon,
  style,
  children,
}: GlassCircleButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [styles.hit, style, pressed && styles.pressed]}
    >
      <View style={styles.circle}>
        {Platform.OS === 'ios' ? (
          <BlurView intensity={40} tint="systemChromeMaterial" style={StyleSheet.absoluteFill} />
        ) : null}
        <View style={[styles.fill, Platform.OS !== 'ios' && styles.fillAndroid]} />
        <View style={styles.content}>{children}</View>
      </View>
    </Pressable>
  );
}

const SIZE = 44;

const styles = StyleSheet.create({
  hit: {
    width: SIZE,
    height: SIZE,
  },
  pressed: {
    opacity: 0.88,
  },
  circle: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.55)',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  fill: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(255,255,255,0.42)',
  },
  fillAndroid: {
    backgroundColor: 'rgba(255,255,255,0.78)',
  },
  content: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});