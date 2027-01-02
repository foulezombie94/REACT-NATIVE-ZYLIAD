import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { openConversation, refreshProjects, useConversation } from '../chat/conversation';
import { useSavedChats } from '../chat/savedChats';
import { sidebarRecentsFrom } from '../data/sidebar';
import { useSession } from '../api/session';
import { usePreferences } from '../preferences';
import { createThemedStyles, useTheme } from '../theme';
import type { AppTab, SidebarRecentChat } from '../types';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AccountAvatar } from './AccountAvatar';
import { ScaledText, ScaledTextInput } from './ScaledText';
import { GlassCircleButton } from './GlassCircleButton';
import { AppIcon } from './AppIcon';

type Props = {
  open: boolean;
  onClose: () => void;
  onSelectTab: (tab: AppTab) => void;
  onNewChat: () => void;
  onAccount: () => void;
};

const INSET = 28;
const FLOATING_SIZE = 52;
const RECENTS_PAGE = 8;
const RECENTS_HEADER = 30;

export function Sidebar({ open, onClose, onSelectTab, onNewChat, onAccount }: Props) {
  const theme = useTheme();
  const styles = useStyles();
  const { text } = usePreferences();
  const session = useSession();
  const conversation = useConversation();
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, 18);
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);

  // The sidebar stays mounted while hidden, so a search left open would greet the next opening.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (!open) {
      setQuery('');
      setSearching(false);
    }
  }

  useEffect(() => {
    void refreshProjects(text, session.isSignedIn);
  }, [text, session.isSignedIn]);

  const savedChats = useSavedChats();
  const recents = useMemo(
    () => [...savedChats, ...sidebarRecentsFrom(conversation.projects)],
    [conversation.projects, savedChats],
  );
  const filteredRecents = useMemo(() => filterRecents(recents, query), [recents, query]);
  const trimmedQuery = query.trim();
  const [visibleCount, setVisibleCount] = useState(RECENTS_PAGE);
  // A search always shows every match.
  const visibleRecents = trimmedQuery ? filteredRecents : filteredRecents.slice(0, visibleCount);
  const hasMore = visibleRecents.length < filteredRecents.length;
  const [listHeight, setListHeight] = useState(0);
  const footerHeight = bottomInset + FLOATING_SIZE + 24;
  // One page of rows fills the list down to the floating buttons, so "Show more" starts under the fade.
  const rowHeight = Math.min(
    Math.max((listHeight - RECENTS_HEADER - footerHeight) / RECENTS_PAGE, 52),
    84,
  );

  const openSearch = () => setSearching(true);
  const closeSearch = () => {
    setQuery('');
    setSearching(false);
  };

  return (
    <View
      style={[styles.root, { paddingTop: insets.top }]}
    >
      <View style={styles.header}>
        {searching ? (
          <View style={styles.searchRow}>
            <View style={styles.searchField}>
              <AppIcon name="search" size={18} color={theme.sidebarSecondary} style={styles.searchIcon} />
              <ScaledTextInput
                value={query}
                onChangeText={setQuery}
                placeholder={text('Rechercher', 'Search')}
                placeholderTextColor={theme.sidebarSecondary}
                style={styles.searchInput}
                autoCapitalize="none"
                autoCorrect={false}
                autoFocus
                keyboardAppearance={theme.scheme}
                returnKeyType="search"
              />
              {query.length > 0 ? (
                <Pressable
                  onPress={() => setQuery('')}
                  accessibilityLabel={text('Effacer la recherche', 'Clear search')}
                  hitSlop={8}
                >
                  <AppIcon name="close-circle" size={18} color={theme.sidebarSecondary} />
                </Pressable>
              ) : null}
            </View>
            <Pressable
              accessibilityLabel={text('Fermer la recherche', 'Close search')}
              onPress={closeSearch}
              hitSlop={10}
              style={styles.iconHit}
            >
              <AppIcon name="close" size={22} color={theme.sidebarTitle} />
            </Pressable>
          </View>
        ) : (
          <View
            style={styles.titleRow}
          >
            <ScaledText style={styles.brand}>Zyliad</ScaledText>
            <View style={styles.titleSpacer} />
            <Pressable
              accessibilityLabel={text('Rechercher', 'Search')}
              onPress={openSearch}
              hitSlop={10}
              style={styles.iconHit}
            >
              <AppIcon name="search-outline" size={24} color={theme.sidebarTitle} />
            </Pressable>
          </View>
        )}
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: footerHeight }]}
        keyboardShouldPersistTaps="handled"
        onLayout={(event) => setListHeight(event.nativeEvent.layout.height)}
      >
        <View style={styles.recentsHeader}>
          <ScaledText style={styles.sectionTitle}>{text('Récents', 'Recents')}</ScaledText>
          <AppIcon name="options-outline" size={22} color={theme.sidebarTitle} />
        </View>

        {trimmedQuery.length > 0 && filteredRecents.length === 0 ? (
          <ScaledText style={styles.statusText}>{text('Aucun résultat.', 'No results.')}</ScaledText>
        ) : null}

        {visibleRecents.map((chat) => (
          <Pressable
            key={chat.id}
            onPress={() => {
              if ('pinned' in chat) void openConversation(chat.id, text);
              onSelectTab('chat');
              onClose();
            }}
            style={({ pressed }) => [styles.recentRow, { minHeight: rowHeight }, pressed && styles.rowPressed]}
          >
            <ScaledText style={styles.rowTitle} numberOfLines={1}>
              {chat.title}
            </ScaledText>
            {'pinned' in chat && chat.pinned ? (
              <AppIcon
                name="pin"
                size={16}
                color={theme.sidebarSecondary}
                accessibilityLabel={text('Épinglée', 'Pinned')}
              />
            ) : null}
          </Pressable>
        ))}

        {hasMore ? (
          <Pressable
            onPress={() => setVisibleCount((count) => count + RECENTS_PAGE)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.recentRow, pressed && styles.rowPressed]}
          >
            <ScaledText style={styles.showMore}>{text('Afficher plus', 'Show more')}</ScaledText>
          </Pressable>
        ) : null}
      </ScrollView>

      <LinearGradient
        colors={[`${theme.sidebar}00`, theme.sidebar]}
        locations={[0, 0.2]}
        style={[styles.fade, { height: footerHeight + 20 }]}
        pointerEvents="none"
      />

      <View
        style={[styles.bottomBar, { bottom: bottomInset }]}
        pointerEvents="box-none"
      >
        <GlassCircleButton
          accessibilityLabel={session.isSignedIn ? text('Paramètres', 'Settings') : text('Se connecter', 'Sign in')}
          onPress={onAccount}
          clear
          size={FLOATING_SIZE}
        >
          <AccountAvatar size={FLOATING_SIZE - 12} />
        </GlassCircleButton>
        <GlassCircleButton
          accessibilityLabel={text('Commencer une discussion', 'Start a chat')}
          onPress={onNewChat}
          filled
          fillColor={theme.writeFill}
          size={FLOATING_SIZE}
        >
          <AppIcon name="create-outline" size={22} color={theme.writeIcon} />
        </GlassCircleButton>
      </View>
    </View>
  );
}

function filterRecents<T extends Pick<SidebarRecentChat, 'title'>>(items: T[], query: string): T[] {
  const trimmed = query.trim();
  if (!trimmed) return items;
  const lower = trimmed.toLowerCase();
  return items.filter((item) => item.title.toLowerCase().includes(lower));
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.sidebar,
  },
  header: {
    paddingHorizontal: INSET,
    paddingTop: 10,
    paddingBottom: 18,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
  },
  brand: {
    fontSize: 34,
    lineHeight: 40,
    fontFamily: 'Geist',
    color: theme.sidebarTitle,
  },
  titleSpacer: {
    flex: 1,
    minWidth: 8,
  },
  iconHit: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 44,
  },
  searchField: {
    flex: 1,
    height: 40,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    backgroundColor: theme.sidebarField,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 17,
    color: theme.sidebarTitle,
    paddingVertical: 0,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: INSET,
  },
  recentsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: RECENTS_HEADER,
    // Centers the 22pt filter icon under the 36pt search button.
    paddingRight: 7,
  },
  sectionTitle: {
    fontSize: 16,
    color: theme.sidebarSecondary,
  },
  statusText: {
    fontSize: 16,
    color: theme.sidebarSecondary,
    paddingVertical: 12,
  },
  recentRow: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
  },
  rowPressed: {
    opacity: 0.45,
  },
  rowTitle: {
    flex: 1,
    fontSize: 17,
    lineHeight: 22,
    color: theme.sidebarTitle,
  },
  showMore: {
    fontSize: 17,
    lineHeight: 22,
    color: theme.sidebarSecondary,
  },
  fade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  bottomBar: {
    position: 'absolute',
    left: INSET,
    right: INSET,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
}));
