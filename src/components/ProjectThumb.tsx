import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { AppIcon } from './AppIcon';

const PALETTES: [string, string][] = [
  ['#1A2744', '#3D1F4D'],
  ['#1C3A2E', '#16324A'],
  ['#3A2416', '#4A1C2A'],
  ['#1B2A4A', '#243018'],
  ['#2A1840', '#1A3048'],
  ['#3A2A12', '#1D2C22'],
];

function paletteFor(id: string): [string, string] {
  let hash = 0;
  for (let index = 0; index < id.length; index += 1) {
    hash = (hash * 31 + id.charCodeAt(index)) >>> 0;
  }
  return PALETTES[hash % PALETTES.length] ?? PALETTES[0];
}

type Props = {
  id: string;
  style?: StyleProp<ViewStyle>;
  iconSize?: number;
};

/** Gradient poster used when a project has no preview frame yet. */
export function ProjectThumb({ id, style, iconSize = 16 }: Props) {
  const colors = paletteFor(id);
  return (
    <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.thumb, style]}>
      <AppIcon name="film-outline" size={iconSize} color="rgba(255,255,255,0.88)" />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  thumb: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
