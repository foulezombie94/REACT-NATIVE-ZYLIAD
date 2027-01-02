import React from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type TextStyle,
} from 'react-native';
import { GEIST, GEIST_MONO } from '../fonts';
import { usePreferences } from '../preferences';

export const TEXT_SCALE_MIN = 0.85;
export const TEXT_SCALE_MAX = 1.4;
export const TEXT_SCALE_DEFAULT = 1;

export function clampTextScale(value: number): number {
  if (!Number.isFinite(value)) return TEXT_SCALE_DEFAULT;
  return Math.min(TEXT_SCALE_MAX, Math.max(TEXT_SCALE_MIN, value));
}

export function scaledTextStyle(style: StyleProp<TextStyle>, scale: number): TextStyle | null {
  if (scale === 1) return null;
  const flat = StyleSheet.flatten(style);
  if (!flat) return null;
  const next: { fontSize?: number; lineHeight?: number } = {};
  if (typeof flat.fontSize === 'number') next.fontSize = flat.fontSize * scale;
  if (typeof flat.lineHeight === 'number') next.lineHeight = flat.lineHeight * scale;
  return next.fontSize != null || next.lineHeight != null ? next : null;
}

type AppTextProps = TextProps & {
  mono?: boolean;
};

export function ScaledText({ style, mono = false, ...props }: AppTextProps) {
  const { textScale } = usePreferences();
  return (
    <Text
      {...props}
      style={[{ fontFamily: mono ? GEIST_MONO : GEIST }, style, scaledTextStyle(style, textScale)]}
    />
  );
}

export const ScaledTextInput = React.forwardRef<React.ComponentRef<typeof TextInput>, TextInputProps>(
  function ScaledTextInput({ style, ...props }, ref) {
    const { textScale } = usePreferences();
    return (
      <TextInput
        {...props}
        ref={ref}
        style={[{ fontFamily: GEIST }, style, scaledTextStyle(style, textScale)]}
      />
    );
  },
);
