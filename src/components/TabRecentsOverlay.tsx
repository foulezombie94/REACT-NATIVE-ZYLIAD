import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useConversation } from '../chat/conversation';
import { tabNewItemTitle, tabRecentItems, tabTitle } from '../data/tabs';
import { usePreferences } from '../preferences';
import { chrome, theme } from '../theme';
import type { AppTab, TabRecentItem } from '../types';

type Props = {
  tab: AppTab;
  onSelect: (item: TabRecentItem) => void;
  onNewItem: () => void;
  onDismiss: () => void;
};

export function TabRecentsOverlay({ tab, onSelect, onNewItem, onDismiss }: Props) {
  const { text, language } = usePreferences();
  const conversation = useConversation();
  const items = tabRecentItems(tab, text, conversation.projects);

  return (
    <View style={styles.root} pointerEvents="box-none">
      <Pressable
        style={styles.dim}
        onPress={onDismiss}
        accessibilityLabel={text('Fermer', 'Dismiss')}
        accessibilityRole="button"
      />
      <View style={styles.sheet}>
        <Text
          key={language}
          style={styles.header}
          accessibilityRole="header"
        >
          {tabTitle(tab, text)}
        </Text>

        {items.map((item) => (
          <Pressable
            key={item.title}
            onPress={() => onSelect(item)}
            style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
            accessibilityRole="button"
          >
            <Text style={styles.rowTitle}>{item.title}</Text>
            <Text style={styles.rowSubtitle}>{item.subtitle}</Text>
          </Pressable>
        ))}

        <View style={styles.divider} />

        <Pressable
          onPress={onNewItem}
          style={({ pressed }) => [styles.newRow, pressed && styles.rowPressed]}
          accessibilityRole="button"
        >
          <Text style={styles.newLabel}>{tabNewItemTitle(tab, text)}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'flex-end',
  },
  dim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.12)',
  },
  sheet: {
    marginHorizontal: 16,
    marginBottom: 86,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.96)',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
    overflow: 'hidden',
  },
  header: {
    fontSize: 13,
    fontWeight: '600',
    color: chrome.sidebarMuted,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 8,
  },
  row: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  rowPressed: {
    backgroundColor: 'rgba(0,0,0,0.04)',
  },
  rowTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: chrome.sidebarRow,
  },
  rowSubtitle: {
    fontSize: 13,
    color: chrome.sidebarMuted,
    marginTop: 2,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(0,0,0,0.2)',
    opacity: 0.5,
    marginHorizontal: 0,
  },
  newRow: {
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  newLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.spark,
  },
});