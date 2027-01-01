import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { AppTab } from '../types';
import { useTheme } from '../theme';
import { AppIcon, type AppIconName } from './AppIcon';

type Props = {
  tab: AppTab;
  selected?: boolean;
};

const TAB_ICONS: Record<AppTab, { idle: AppIconName; active: AppIconName }> = {
  chat: { idle: 'chatbubble-outline', active: 'chatbubble' },
  projects: { idle: 'folder-outline', active: 'folder' },
  explore: { idle: 'compass-outline', active: 'compass' },
};

export function TabIcon({ tab, selected = false }: Props) {
  const theme = useTheme();
  const color = selected ? theme.tabIconSelected : theme.tabIcon;
  const icon = TAB_ICONS[tab];

  return (
    <View style={styles.iconBox} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <AppIcon name={selected ? icon.active : icon.idle} size={24} color={color} />
    </View>
  );
}

const styles = StyleSheet.create({
  iconBox: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
