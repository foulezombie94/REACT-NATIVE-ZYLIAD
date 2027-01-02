import { ScaledText } from './ScaledText';
import React from 'react';
import {
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useConversation } from '../chat/conversation';
import { tabNewItemTitle, tabRecentItems, tabTitle } from '../data/tabs';
import { haptic } from '../haptics';
import { usePreferences } from '../preferences';
import { createThemedStyles, useTheme } from '../theme';
import type { AppTab, TabRecentItem } from '../types';

type Props = {
  tab: AppTab;
  onSelect: (item: TabRecentItem) => void;
  onNewItem: () => void;
  onDismiss: () => void;
};

export function TabRecentsOverlay({ tab, onSelect, onNewItem, onDismiss }: Props) {
  const styles = useStyles();
  const theme = useTheme();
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
        <ScaledText
          key={language}
          style={styles.header}
          accessibilityRole="header"
        >
          {tabTitle(tab, text)}
        </ScaledText>

        {items.map((item) => (
          <Pressable
            key={item.title}
            onPress={() => {
              haptic('tap');
              onSelect(item);
            }}
            style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
            accessibilityRole="button"
          >
            <ScaledText style={styles.rowTitle}>{item.title}</ScaledText>
            <ScaledText style={styles.rowSubtitle}>{item.subtitle}</ScaledText>
          </Pressable>
        ))}

        <View style={styles.divider} />

        <Pressable
          onPress={() => {
            haptic('tap');
            onNewItem();
          }}
          style={({ pressed }) => [styles.newRow, pressed && styles.rowPressed]}
          accessibilityRole="button"
        >
          <ScaledText style={[styles.newLabel, { color: theme.accent }]}>{tabNewItemTitle(tab, text)}</ScaledText>
        </Pressable>
      </View>
    </View>
  );
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'flex-end',
  },
  dim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: theme.scrimSoft,
  },
  sheet: {
    marginHorizontal: 16,
    marginBottom: 86,
    borderRadius: 22,
    backgroundColor: theme.popover,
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
    color: theme.sidebarMuted,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 8,
  },
  row: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  rowPressed: {
    backgroundColor: theme.pressed,
  },
  rowTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: theme.sidebarRow,
  },
  rowSubtitle: {
    fontSize: 13,
    color: theme.sidebarMuted,
    marginTop: 2,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: theme.divider,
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
    color: '#D97757',
  },
}));