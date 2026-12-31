import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme';

const serifFamily = Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia' });

type ZyliadMarkProps = {
  size?: number;
};

export function ZyliadMark({ size = 32 }: ZyliadMarkProps) {
  return (
    <View
      style={[styles.frame, { width: size, height: size }]}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      <Text style={[styles.mark, { fontSize: size * 0.72, lineHeight: size }]}>Z</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  mark: {
    fontFamily: serifFamily,
    fontWeight: '400',
    color: theme.spark,
  },
});