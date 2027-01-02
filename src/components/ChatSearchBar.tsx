import { ScaledText, ScaledTextInput } from './ScaledText';
import React from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { ChatSearch } from '../chat/search';
import { haptic } from '../haptics';
import { usePreferences } from '../preferences';
import { createThemedStyles, useTheme } from '../theme';
import { AppIcon } from './AppIcon';

type Props = {
  search: ChatSearch;
  matchCount: number;
  onChange: (search: ChatSearch | null) => void;
};

export function ChatSearchBar({ search, matchCount, onChange }: Props) {
  const theme = useTheme();
  const styles = useStyles();
  const { text } = usePreferences();
  const insets = useSafeAreaInsets();
  const hasQuery = search.query.trim().length > 0;

  const step = (by: number) => {
    if (matchCount === 0) return;
    onChange({ ...search, index: (search.index + by + matchCount) % matchCount });
  };

  return (
    <View style={[styles.bar, { paddingTop: Math.max(insets.top, 8) + 4 }]}>
      <View style={styles.field}>
        <AppIcon name="search-outline" size={18} color={theme.placeholder} />
        <ScaledTextInput
          value={search.query}
          onChangeText={(query) => onChange({ query, index: 0 })}
          placeholder={text('Rechercher', 'Search')}
          placeholderTextColor={theme.placeholder}
          accessibilityLabel={text('Rechercher dans la discussion', 'Search in chat')}
          style={styles.input}
          keyboardAppearance={theme.scheme}
          autoCapitalize="none"
          autoCorrect={false}
          autoFocus
          returnKeyType="search"
          submitBehavior="submit"
          onSubmitEditing={() => step(1)}
        />
        {hasQuery ? (
          <ScaledText style={styles.count} accessibilityLiveRegion="polite">
            {matchCount === 0 ? '0' : `${search.index + 1}/${matchCount}`}
          </ScaledText>
        ) : null}
      </View>
      <Pressable
        onPress={() => {
          if (matchCount === 0) return;
          haptic('select');
          step(-1);
        }}
        disabled={matchCount === 0}
        accessibilityRole="button"
        accessibilityLabel={text('Résultat précédent', 'Previous result')}
        style={[styles.icon, matchCount === 0 && styles.iconDisabled]}
      >
        <AppIcon name="chevron-up" size={22} color={theme.icon} />
      </Pressable>
      <Pressable
        onPress={() => {
          if (matchCount === 0) return;
          haptic('select');
          step(1);
        }}
        disabled={matchCount === 0}
        accessibilityRole="button"
        accessibilityLabel={text('Résultat suivant', 'Next result')}
        style={[styles.icon, matchCount === 0 && styles.iconDisabled]}
      >
        <AppIcon name="chevron-down" size={22} color={theme.icon} />
      </Pressable>
      <Pressable
        onPress={() => {
          haptic('tap');
          onChange(null);
        }}
        accessibilityRole="button"
        accessibilityLabel={text('Fermer la recherche', 'Close search')}
        style={styles.icon}
      >
        <AppIcon name="close" size={22} color={theme.icon} />
      </Pressable>
    </View>
  );
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 16,
    paddingRight: 8,
    paddingBottom: 6,
  },
  field: {
    flex: 1,
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    marginRight: 4,
    borderRadius: 22,
    backgroundColor: theme.neutralFill,
  },
  input: {
    flex: 1,
    minWidth: 0,
    alignSelf: 'stretch',
    paddingVertical: 0,
    fontSize: 16,
    color: theme.icon,
    ...Platform.select({ web: { outlineStyle: 'none' } as object, default: {} }),
  },
  count: {
    fontSize: 13,
    color: theme.placeholder,
    fontVariant: ['tabular-nums'],
  },
  icon: {
    width: 38,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconDisabled: {
    opacity: 0.35,
  },
}));
