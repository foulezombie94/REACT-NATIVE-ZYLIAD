import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { SymbolView, type SFSymbol } from 'expo-symbols';
import React from 'react';
import { Platform, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';

/**
 * Icon name (Ionicons, used on Android and web) → SF Symbol used on iOS.
 * `scale` shrinks symbols that fill their whole box, such as the cross and chevrons.
 */
const SYMBOLS = {
  add: { sf: 'plus', scale: 0.85 },
  'alert-circle-outline': { sf: 'exclamationmark.circle' },
  'arrow-up': { sf: 'arrow.up', scale: 0.95 },
  'camera-outline': { sf: 'camera' },
  card: { sf: 'creditcard.fill' },
  'card-outline': { sf: 'creditcard' },
  chatbubble: { sf: 'bubble.left.fill' },
  'chatbubble-outline': { sf: 'bubble.left' },
  checkmark: { sf: 'checkmark', scale: 0.85 },
  'chevron-back': { sf: 'chevron.left', scale: 0.8 },
  'chevron-down': { sf: 'chevron.down', scale: 0.8 },
  'chevron-forward': { sf: 'chevron.right', scale: 0.8 },
  'chevron-up': { sf: 'chevron.up', scale: 0.8 },
  close: { sf: 'xmark', scale: 0.72 },
  'close-circle': { sf: 'xmark.circle.fill' },
  compass: { sf: 'location.north.circle.fill' },
  'compass-outline': { sf: 'location.north.circle' },
  contrast: { sf: 'circle.lefthalf.filled' },
  'create-outline': { sf: 'square.and.pencil' },
  'document-outline': { sf: 'doc' },
  'ellipse-outline': { sf: 'circle' },
  'ellipsis-horizontal': { sf: 'ellipsis', scale: 0.9 },
  'eye-off-outline': { sf: 'eye.slash' },
  'eye-outline': { sf: 'eye' },
  film: { sf: 'film' },
  'film-outline': { sf: 'film' },
  filter: { sf: 'line.3.horizontal.decrease' },
  folder: { sf: 'folder.fill' },
  'folder-outline': { sf: 'folder' },
  'folder-plus': { sf: 'folder.badge.plus' },
  globe: { sf: 'globe' },
  'globe-outline': { sf: 'globe' },
  'images-outline': { sf: 'photo.on.rectangle' },
  'information-circle': { sf: 'info.circle.fill' },
  'information-circle-outline': { sf: 'info.circle' },
  'leaf-outline': { sf: 'leaf' },
  'lock-closed': { sf: 'lock.fill' },
  'lock-closed-outline': { sf: 'lock' },
  'log-in-outline': { sf: 'rectangle.portrait.and.arrow.right' },
  'log-out-outline': { sf: 'rectangle.portrait.and.arrow.right' },
  menu: { sf: 'line.3.horizontal', scale: 0.9 },
  moon: { sf: 'moon.fill' },
  'mic-outline': { sf: 'mic' },
  notifications: { sf: 'bell.fill' },
  'notifications-outline': { sf: 'bell' },
  'options-outline': { sf: 'slider.horizontal.3' },
  'pencil-outline': { sf: 'pencil', scale: 0.9 },
  person: { sf: 'person.fill' },
  'person-circle': { sf: 'person.crop.circle.fill' },
  'phone-portrait-outline': { sf: 'iphone.radiowaves.left.and.right' },
  pin: { sf: 'pin.fill' },
  'pin-outline': { sf: 'pin' },
  play: { sf: 'play.fill', scale: 0.82 },
  search: { sf: 'magnifyingglass' },
  sunny: { sf: 'sun.max.fill' },
  'search-outline': { sf: 'magnifyingglass' },
  'share-outline': { sf: 'square.and.arrow.up' },
  'trash-outline': { sf: 'trash' },
  waveform: { sf: 'waveform' },
} as const satisfies Record<string, { sf: SFSymbol; scale?: number }>;

export type AppIconName = keyof typeof SYMBOLS;

type Props = {
  name: AppIconName;
  size: number;
  color: string;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

export function AppIcon({ name, size, color, style, accessibilityLabel }: Props) {
  if (Platform.OS === 'ios') {
    const symbol: { sf: SFSymbol; scale?: number } = SYMBOLS[name];
    return (
      <View
        style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }, style]}
        accessible={accessibilityLabel !== undefined}
        accessibilityLabel={accessibilityLabel}
      >
        <SymbolView name={symbol.sf} size={size * (symbol.scale ?? 1)} tintColor={color} weight="medium" />
      </View>
    );
  }

  const fontProps = { size, color, accessibilityLabel, style: style as StyleProp<TextStyle> };
  // Ionicons has no waveform, its pin reads as a needle, and its filter is a funnel.
  if (name === 'waveform' || name === 'pin' || name === 'pin-outline') {
    return <MaterialCommunityIcons name={name} {...fontProps} />;
  }
  if (name === 'filter') {
    return <MaterialCommunityIcons name="filter-variant" {...fontProps} />;
  }
  if (name === 'folder-plus') {
    return <MaterialCommunityIcons name="folder-plus-outline" {...fontProps} />;
  }
  return <Ionicons name={name} {...fontProps} />;
}
