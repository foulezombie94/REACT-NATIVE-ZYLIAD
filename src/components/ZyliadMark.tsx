import { ScaledText } from './ScaledText';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { brand } from '../theme';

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
      <ScaledText style={[styles.mark, { fontSize: size * 0.72, lineHeight: size }]}>Z</ScaledText>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  mark: {
    fontFamily: 'Geist',
    fontWeight: '400',
    color: brand.spark,
  },
});