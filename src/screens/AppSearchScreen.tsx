import { GlassView, isGlassEffectAPIAvailable } from 'expo-glass-effect';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  View,
  type TextInputInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSession } from '../api/session';
import { refreshProjects, useConversation } from '../chat/conversation';
import { refreshChats, useSavedChats, type SavedChat } from '../chat/savedChats';
import { AppIcon } from '../components/AppIcon';
import { ScaledText, ScaledTextInput } from '../components/ScaledText';
import { haptic } from '../haptics';
import { usePreferences } from '../preferences';
import { createThemedStyles, useTheme } from '../theme';
import type { ZyliadProject } from '../types';

type SearchItem =
  | ({ kind: 'chat' } & SavedChat)
  | { kind: 'project'; id: string; title: string; prompt: string; project: ZyliadProject };

type SearchFilter = 'all' | 'chats' | 'projects';

type Props = {
  onClose: () => void;
  onOpenChat: (id: string) => void;
  onOpenProject: (project: ZyliadProject) => void;
  onEditChat: (chat: SavedChat) => void;
};

function liquidGlassAvailable(): boolean {
  if (Platform.OS !== 'ios') return false;
  try {
    return isGlassEffectAPIAvailable();
  } catch {
    return false;
  }
}

export function AppSearchScreen({ onClose, onOpenChat, onOpenProject, onEditChat }: Props) {
  const theme = useTheme();
  const styles = useStyles();
  const { text } = usePreferences();
  const insets = useSafeAreaInsets();
  const conversation = useConversation();
  const savedChats = useSavedChats();
  const session = useSession();
  const inputRef = useRef<TextInputInstance>(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<SearchFilter>('all');
  const useLiquidGlass = liquidGlassAvailable();
  const glassFill = theme.neutralFill;

  const closeSearch = useCallback(() => {
    setQuery('');
    Keyboard.dismiss();
    onClose();
  }, [onClose]);

  useEffect(() => {
    const timer = setTimeout(() => inputRef.current?.focus(), 40);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    void refreshChats();
    void refreshProjects(text, session.isSignedIn);
  }, [session.isSignedIn, text]);

  const items = useMemo<SearchItem[]>(() => {
    const chats: SearchItem[] = savedChats.map((chat) => ({
      kind: 'chat',
      ...chat,
    }));
    const projects: SearchItem[] = conversation.projects.map((project) => ({
      kind: 'project',
      id: project.id,
      title: project.title,
      prompt: project.prompt,
      project,
    }));
    const scoped =
      filter === 'chats' ? chats : filter === 'projects' ? projects : [...chats, ...projects];
    const needle = query.trim().toLowerCase();
    if (!needle) return scoped;
    return scoped.filter((item) => {
      const haystack = item.kind === 'project' ? `${item.title} ${item.prompt}` : item.title;
      return haystack.toLowerCase().includes(needle);
    });
  }, [conversation.projects, filter, query, savedChats]);

  const filters: { id: SearchFilter; label: string }[] = [
    { id: 'all', label: text('Tout', 'All') },
    { id: 'chats', label: text('Discussions', 'Chats') },
    { id: 'projects', label: text('Projets', 'Projects') },
  ];

  const field = (
    <>
      <AppIcon name="search" size={18} color={theme.placeholder} />
      <ScaledTextInput
        ref={inputRef}
        value={query}
        onChangeText={setQuery}
        placeholder={text('Rechercher', 'Search')}
        placeholderTextColor={theme.placeholder}
        accessibilityLabel={text('Rechercher', 'Search')}
        style={styles.searchInput}
        keyboardAppearance={theme.scheme}
        autoCorrect={false}
        autoCapitalize="none"
        autoFocus
        returnKeyType="search"
      />
      {query.length > 0 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={text('Effacer la recherche', 'Clear search')}
          onPress={() => {
            haptic('tap');
            setQuery('');
          }}
          hitSlop={8}
        >
          <AppIcon name="close-circle" size={18} color={theme.placeholder} />
        </Pressable>
      ) : null}
    </>
  );

  return (
    <View style={[styles.root, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
      <View style={styles.header}>
        {useLiquidGlass ? (
          <GlassView
            glassEffectStyle="regular"
            isInteractive={false}
            tintColor={glassFill}
            colorScheme={theme.scheme}
            style={[styles.field, styles.glassEdge, { backgroundColor: glassFill }]}
          >
            <Pressable style={styles.fieldInner} onPress={() => inputRef.current?.focus()}>
              {field}
            </Pressable>
          </GlassView>
        ) : (
          <Pressable
            style={[styles.field, styles.fieldFallback]}
            onPress={() => inputRef.current?.focus()}
          >
            {field}
          </Pressable>
        )}
        {useLiquidGlass ? (
          <GlassView
            glassEffectStyle="regular"
            isInteractive={false}
            tintColor={glassFill}
            colorScheme={theme.scheme}
            style={[styles.close, styles.glassEdge, { backgroundColor: glassFill }]}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={text('Fermer la recherche', 'Close search')}
              onPress={() => {
                haptic('tap');
                closeSearch();
              }}
              style={styles.closeHit}
            >
              <AppIcon name="close" size={20} color={theme.icon} />
            </Pressable>
          </GlassView>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={text('Fermer la recherche', 'Close search')}
            onPress={() => {
              haptic('tap');
              closeSearch();
            }}
            style={[styles.close, styles.closeFallback]}
          >
            <AppIcon name="close" size={20} color={theme.icon} />
          </Pressable>
        )}
      </View>

      <View style={styles.filters}>
        {filters.map((item) => {
          const selected = filter === item.id;
          return (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={item.label}
              onPress={() => {
                if (filter !== item.id) haptic('select');
                setFilter(item.id);
              }}
              style={[styles.chip, selected && styles.chipSelected]}
            >
              <ScaledText style={[styles.chipLabel, selected && styles.chipLabelSelected]}>
                {item.label}
              </ScaledText>
            </Pressable>
          );
        })}
      </View>

      <FlatList
        data={items}
        keyExtractor={(item) => `${item.kind}-${item.id}`}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={[styles.list, { paddingBottom: Math.max(insets.bottom, 16) + 12 }]}
        ListEmptyComponent={
          <ScaledText style={styles.empty}>
            {query.trim()
              ? text('Aucun résultat.', 'No results.')
              : filter === 'projects'
                ? text('Aucun projet pour le moment.', 'No projects yet.')
                : filter === 'chats'
                  ? text('Aucune discussion pour le moment.', 'No chats yet.')
                  : text('Aucune discussion ni projet pour le moment.', 'No chats or projects yet.')}
          </ScaledText>
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={item.title}
            accessibilityHint={
              item.kind === 'chat'
                ? text('Appui long pour modifier', 'Long press to edit')
                : undefined
            }
            delayLongPress={380}
            onPress={() => {
              haptic('tap');
              closeSearch();
              if (item.kind === 'chat') onOpenChat(item.id);
              else onOpenProject(item.project);
            }}
            onLongPress={
              item.kind === 'chat'
                ? () => {
                    haptic('longPress');
                    onEditChat(item);
                  }
                : undefined
            }
            style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
          >
            <AppIcon
              name={item.kind === 'chat' ? 'chatbubble-outline' : 'folder-outline'}
              size={20}
              color={theme.icon}
            />
            <View style={styles.rowCopy}>
              <ScaledText style={styles.rowTitle} numberOfLines={1}>
                {item.title}
              </ScaledText>
              <ScaledText style={styles.rowMeta}>
                {item.kind === 'chat' ? text('Discussion', 'Chat') : text('Projet', 'Project')}
              </ScaledText>
            </View>
            {item.kind === 'chat' && item.pinned ? (
              <AppIcon name="pin" size={16} color={theme.placeholder} />
            ) : null}
          </Pressable>
        )}
      />
    </View>
  );
}

const useStyles = createThemedStyles((theme) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: theme.background,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: 14,
      paddingBottom: 12,
    },
    field: {
      flex: 1,
      minWidth: 0,
      height: 48,
      borderRadius: 24,
      overflow: 'hidden',
    },
    fieldInner: {
      flex: 1,
      height: 48,
      paddingHorizontal: 14,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    fieldFallback: {
      paddingHorizontal: 14,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: theme.neutralFill,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.glassBorder,
    },
    glassEdge: {
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.glassBorder,
    },
    searchInput: {
      flex: 1,
      minWidth: 0,
      alignSelf: 'stretch',
      paddingVertical: 0,
      fontSize: 17,
      color: theme.icon,
      ...Platform.select({ web: { outlineStyle: 'none' } as object, default: {} }),
    },
    close: {
      width: 48,
      height: 48,
      borderRadius: 24,
      overflow: 'hidden',
    },
    closeHit: {
      width: 48,
      height: 48,
      alignItems: 'center',
      justifyContent: 'center',
    },
    closeFallback: {
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.neutralFill,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.glassBorder,
    },
    filters: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingHorizontal: 14,
      paddingBottom: 10,
    },
    chip: {
      height: 34,
      paddingHorizontal: 14,
      borderRadius: 17,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.neutralFill,
    },
    chipSelected: {
      backgroundColor: theme.icon,
    },
    chipLabel: {
      fontSize: 15,
      fontWeight: '600',
      color: theme.icon,
    },
    chipLabelSelected: {
      color: theme.background,
    },
    list: {
      paddingHorizontal: 16,
      flexGrow: 1,
    },
    empty: {
      paddingTop: 28,
      fontSize: 16,
      color: theme.placeholder,
    },
    row: {
      minHeight: 56,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 10,
    },
    rowPressed: {
      opacity: 0.45,
    },
    rowCopy: {
      flex: 1,
      minWidth: 0,
    },
    rowTitle: {
      fontSize: 17,
      color: theme.icon,
    },
    rowMeta: {
      marginTop: 2,
      fontSize: 13,
      color: theme.placeholder,
    },
  }),
);
