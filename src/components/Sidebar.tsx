import { MenuView } from '@expo/ui/community/menu';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Animated,
  Easing,
  LayoutAnimation,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  UIManager,
  View,
} from 'react-native';
import { classifyError, errorMessage, errorTitle } from '../api/errors';
import { openConversation, createProject, refreshProjects, useConversation } from '../chat/conversation';
import { editChat, useSavedChats, type SavedChat } from '../chat/savedChats';
import { useSession } from '../api/session';
import { statusLabel } from '../data/sidebar';
import { haptic } from '../haptics';
import { usePreferences } from '../preferences';
import { createThemedStyles, useTheme } from '../theme';
import type { AppTab } from '../types';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AccountAvatar } from './AccountAvatar';
import { ChatDialog } from './ChatDialog';
import { ScaledText, ScaledTextInput } from './ScaledText';
import { GlassCircleButton } from './GlassCircleButton';
import { AppIcon } from './AppIcon';

type Props = {
  open: boolean;
  onClose: () => void;
  onSelectTab: (tab: AppTab) => void;
  onNewChat: () => void;
  onAccount: () => void;
  onSearch: () => void;
  selectRequest?: { id: string; nonce: number } | null;
  selectionReset?: number;
  onRequestDelete: (chats: SavedChat[]) => void;
  onShareChat: (chat: SavedChat) => void;
  onSearchChat: (chat: SavedChat) => void;
};

const INSET = 28;
const FLOATING_SIZE = 52;
const RECENTS_PAGE = 8;
const RECENTS_HEADER = 30;
const SELECT_BLUE = '#007AFF';

type RecentsFilter = 'all' | 'chats' | 'projects' | 'pinned';

type RecentItem =
  | ({ kind: 'chat' } & SavedChat)
  | { kind: 'project'; id: string; title: string };

export function Sidebar({
  open,
  onClose,
  onSelectTab,
  onNewChat,
  onAccount,
  onSearch,
  selectRequest = null,
  selectionReset = 0,
  onRequestDelete,
  onShareChat,
  onSearchChat,
}: Props) {
  const theme = useTheme();
  const styles = useStyles();
  const { text } = usePreferences();
  const session = useSession();
  const conversation = useConversation();
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, 18);

  useEffect(() => {
    void refreshProjects(text, session.isSignedIn);
  }, [text, session.isSignedIn]);

  const savedChats = useSavedChats();
  const [filter, setFilter] = useState<RecentsFilter>('all');
  const [filterOpen, setFilterOpen] = useState(false);
  const [selecting, setSelecting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [moreOpen, setMoreOpen] = useState(false);
  const [projectOpen, setProjectOpen] = useState(false);
  const [creatingProject, setCreatingProject] = useState(false);
  const [projectName, setProjectName] = useState('');
  const [createIssue, setCreateIssue] = useState<ReturnType<typeof classifyError> | null>(null);
  const [renameChat, setRenameChat] = useState<SavedChat | null>(null);
  const [seenSelectNonce, setSeenSelectNonce] = useState(0);
  const [seenSelectionReset, setSeenSelectionReset] = useState(selectionReset);
  const [sidebarOpen, setSidebarOpen] = useState(open);
  const [selectionProgress] = useState(() => new Animated.Value(0));

  const recents = useMemo<RecentItem[]>(() => {
    const chats: RecentItem[] = savedChats.map((chat) => ({ kind: 'chat', ...chat }));
    const projects: RecentItem[] = conversation.projects.map((project) => ({
      kind: 'project',
      id: project.id,
      title: project.title,
    }));
    if (filter === 'chats') return chats;
    if (filter === 'projects') return projects;
    if (filter === 'pinned') return chats.filter((chat) => chat.kind === 'chat' && chat.pinned);
    return [...chats, ...projects];
  }, [conversation.projects, filter, savedChats]);
  const [visibleCount, setVisibleCount] = useState(RECENTS_PAGE);
  const visibleRecents = recents.slice(0, visibleCount);
  const hasMore = visibleRecents.length < recents.length;
  const filterOptions: { id: RecentsFilter; label: string }[] = [
    { id: 'all', label: text('Tout', 'All') },
    { id: 'chats', label: text('Discussions', 'Chats') },
    { id: 'projects', label: text('Projets', 'Projects') },
    { id: 'pinned', label: text('Épinglées', 'Pinned') },
  ];
  const selectedChats = savedChats.filter((chat) => selectedIds.includes(chat.id));
  const selectedCount = selectedChats.length;
  const onlySelected = selectedCount === 1 ? selectedChats[0] : null;
  const allSelectedPinned = selectedCount > 0 && selectedChats.every((chat) => chat.pinned);

  const applyFilter = (next: RecentsFilter) => {
    setFilter(next);
    setVisibleCount(RECENTS_PAGE);
    setFilterOpen(false);
  };

  const startSelecting = (chatId: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.create(260, 'easeInEaseOut', 'opacity'));
    setSelecting(true);
    setSelectedIds([chatId]);
    setMoreOpen(false);
    setFilterOpen(false);
    Animated.spring(selectionProgress, {
      toValue: 1,
      useNativeDriver: true,
      damping: 18,
      stiffness: 220,
      mass: 0.8,
    }).start();
  };

  const finishSelecting = () => {
    LayoutAnimation.configureNext(LayoutAnimation.create(220, 'easeInEaseOut', 'opacity'));
    setSelecting(false);
    setSelectedIds([]);
    setMoreOpen(false);
    setProjectOpen(false);
    setCreatingProject(false);
    setRenameChat(null);
    selectionProgress.setValue(0);
  };

  const stopSelecting = () => {
    Animated.timing(selectionProgress, {
      toValue: 0,
      duration: 180,
      easing: Easing.in(Easing.quad),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) finishSelecting();
    });
  };

  const toggleSelected = (chatId: string) => {
    setSelectedIds((current) =>
      current.includes(chatId) ? current.filter((id) => id !== chatId) : [...current, chatId],
    );
  };

  if (open !== sidebarOpen) {
    setSidebarOpen(open);
    if (!open) {
      setSelecting(false);
      setSelectedIds([]);
      setMoreOpen(false);
      setProjectOpen(false);
      setCreatingProject(false);
      setRenameChat(null);
      selectionProgress.setValue(0);
    }
  }

  if (selectionReset !== seenSelectionReset) {
    setSeenSelectionReset(selectionReset);
    setSelecting(false);
    setSelectedIds([]);
    setMoreOpen(false);
    setProjectOpen(false);
    setCreatingProject(false);
    setRenameChat(null);
    selectionProgress.setValue(0);
  }

  if (selectRequest && selectRequest.nonce !== seenSelectNonce) {
    setSeenSelectNonce(selectRequest.nonce);
    setSelecting(true);
    setSelectedIds([selectRequest.id]);
    setMoreOpen(false);
    setFilterOpen(false);
    selectionProgress.setValue(1);
  }

  const fail = () => {
    Alert.alert(
      text('Échec', 'That didn’t work'),
      text('Vérifiez votre connexion et réessayez.', 'Check your connection and try again.'),
    );
  };

  const pinSelected = () => {
    const pinned = !allSelectedPinned;
    void Promise.all(selectedChats.map((chat) => editChat(chat.id, { pinned }))).catch(fail);
  };

  const assignProject = (projectId: string | null) => {
    void Promise.all(selectedChats.map((chat) => editChat(chat.id, { projectId })))
      .then(() => {
        setProjectOpen(false);
        setCreatingProject(false);
      })
      .catch(fail);
  };

  const submitProject = () => {
    setCreateIssue(null);
    void createProject(projectName, text)
      .then((project) => {
        setProjectName('');
        assignProject(project.id);
      })
      .catch((error) => {
        setCreateIssue(classifyError(error));
      });
  };

  const moreActions = [
    ...(onlySelected
      ? [
          { id: 'rename', title: text('Renommer', 'Rename') },
          { id: 'share', title: text('Partager', 'Share') },
          { id: 'search', title: text('Rechercher dans la discussion', 'Search in chat') },
        ]
      : [{ id: 'select-all', title: text('Tout sélectionner', 'Select all') }]),
    {
      id: 'pin',
      title: allSelectedPinned ? text('Désépingler', 'Unpin') : text('Épingler', 'Pin'),
    },
  ];

  const onMoreAction = (id: string) => {
    setMoreOpen(false);
    if (id === 'rename' && onlySelected) setRenameChat(onlySelected);
    if (id === 'share' && onlySelected) onShareChat(onlySelected);
    if (id === 'search' && onlySelected) onSearchChat(onlySelected);
    if (id === 'select-all') {
      setSelectedIds(savedChats.map((chat) => chat.id));
    }
    if (id === 'pin') pinSelected();
  };

  const [listHeight, setListHeight] = useState(0);
  const footerHeight = bottomInset + FLOATING_SIZE + 24;
  const rowHeight = Math.min(
    Math.max((listHeight - RECENTS_HEADER - footerHeight) / RECENTS_PAGE, 52),
    84,
  );

  const moreButton = (
    <GlassCircleButton
      accessibilityLabel={text('Options', 'Options')}
      decorative={Platform.OS !== 'web'}
      onPress={Platform.OS === 'web' ? () => setMoreOpen((value) => !value) : undefined}
      size={44}
    >
      <AppIcon name="ellipsis-horizontal" size={20} color={theme.sidebarTitle} />
    </GlassCircleButton>
  );

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <View style={styles.titleStack}>
            <Animated.View
              pointerEvents={selecting ? 'none' : 'auto'}
              style={{
                opacity: selectionProgress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [1, 0],
                }),
              }}
            >
              <ScaledText style={styles.brand} numberOfLines={1}>
                Zyliad
              </ScaledText>
            </Animated.View>
            <Animated.View
              pointerEvents={selecting ? 'auto' : 'none'}
              style={[
                styles.selectionTitleWrap,
                {
                  opacity: selectionProgress,
                  transform: [
                    {
                      translateY: selectionProgress.interpolate({
                        inputRange: [0, 1],
                        outputRange: [8, 0],
                      }),
                    },
                  ],
                },
              ]}
            >
              <ScaledText style={styles.selectionTitle} numberOfLines={1}>
                {selectedCount === 1
                  ? text('1 sélectionnée', '1 selected')
                  : text(`${selectedCount} sélectionnées`, `${selectedCount} selected`)}
              </ScaledText>
            </Animated.View>
          </View>
          <View style={styles.headerActions}>
            <Animated.View
              pointerEvents={selecting ? 'none' : 'auto'}
              style={{
                opacity: selectionProgress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [1, 0],
                }),
              }}
            >
              <Pressable
                accessibilityLabel={text('Rechercher', 'Search')}
                onPress={() => {
                  haptic('tap');
                  onSearch();
                }}
                hitSlop={10}
                style={styles.iconHit}
              >
                <AppIcon name="search-outline" size={24} color={theme.sidebarTitle} />
              </Pressable>
            </Animated.View>
            <Animated.View
              pointerEvents={selecting ? 'auto' : 'none'}
              style={[
                styles.selectionActions,
                {
                  opacity: selectionProgress,
                  transform: [
                    {
                      scale: selectionProgress.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.86, 1],
                      }),
                    },
                  ],
                },
              ]}
            >
              {Platform.OS === 'web' ? (
                moreButton
              ) : (
                <MenuView
                  actions={moreActions}
                  onPressAction={({ nativeEvent }) => onMoreAction(nativeEvent.event)}
                >
                  {moreButton}
                </MenuView>
              )}
              <GlassCircleButton
                accessibilityLabel={text('Valider', 'Done')}
                haptic="confirm"
                onPress={stopSelecting}
                filled
                fillColor="#1C1C1C"
                size={44}
              >
                <AppIcon name="checkmark" size={20} color="#FFFFFF" />
              </GlassCircleButton>
            </Animated.View>
          </View>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: footerHeight }]}
        keyboardShouldPersistTaps="handled"
        onLayout={(event) => setListHeight(event.nativeEvent.layout.height)}
      >
        <View style={styles.recentsHeader}>
          <ScaledText style={styles.sectionTitle}>{text('Récents', 'Recents')}</ScaledText>
          {Platform.OS === 'web' ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={text('Filtrer', 'Filter')}
              accessibilityState={{ expanded: filterOpen }}
              onPress={() => {
                haptic('tap');
                setFilterOpen((value) => !value);
              }}
              hitSlop={10}
              style={styles.filterHit}
            >
              <AppIcon
                name="filter"
                size={22}
                color={filter === 'all' ? theme.sidebarTitle : theme.accent}
              />
            </Pressable>
          ) : (
            <MenuView
              style={styles.filterHit}
              actions={filterOptions.map((option) => ({
                id: option.id,
                title: option.label,
                state: filter === option.id ? 'on' : 'off',
              }))}
              onPressAction={({ nativeEvent }) => applyFilter(nativeEvent.event as RecentsFilter)}
            >
              <View
                accessibilityRole="button"
                accessibilityLabel={text('Filtrer', 'Filter')}
                style={styles.filterHit}
              >
                <AppIcon
                  name="filter"
                  size={22}
                  color={filter === 'all' ? theme.sidebarTitle : theme.accent}
                />
              </View>
            </MenuView>
          )}
        </View>

        {visibleRecents.length === 0 ? (
          <ScaledText style={styles.emptyFilter}>
            {filter === 'projects'
              ? text('Aucun projet.', 'No projects.')
              : filter === 'pinned'
                ? text('Aucune discussion épinglée.', 'No pinned chats.')
                : filter === 'chats'
                  ? text('Aucune discussion.', 'No chats.')
                  : text('Aucun élément récent.', 'Nothing recent yet.')}
          </ScaledText>
        ) : null}

        {visibleRecents.map((item) => {
          const selected = item.kind === 'chat' && selectedIds.includes(item.id);
          return (
            <Pressable
              key={`${item.kind}-${item.id}`}
              accessibilityRole="button"
              accessibilityLabel={item.title}
              accessibilityState={selecting && item.kind === 'chat' ? { selected } : undefined}
              accessibilityHint={
                item.kind === 'chat' && !selecting
                  ? text('Appui long pour sélectionner', 'Long press to select')
                  : undefined
              }
              delayLongPress={380}
              onPress={() => {
                if (selecting) {
                  if (item.kind === 'chat') {
                    haptic('select');
                    toggleSelected(item.id);
                  }
                  return;
                }
                haptic('tap');
                if (item.kind === 'chat') void openConversation(item.id, text);
                onSelectTab(item.kind === 'project' ? 'projects' : 'chat');
                onClose();
              }}
              onLongPress={
                item.kind === 'chat'
                  ? () => {
                      haptic('longPress');
                      startSelecting(item.id);
                    }
                  : undefined
              }
              style={({ pressed }) => [
                styles.recentRow,
                { minHeight: rowHeight },
                selected && styles.recentRowSelected,
                pressed && styles.rowPressed,
              ]}
            >
              {selecting && item.kind === 'chat' ? (
                <Animated.View
                  style={{
                    opacity: selectionProgress,
                    transform: [
                      {
                        translateX: selectionProgress.interpolate({
                          inputRange: [0, 1],
                          outputRange: [-10, 0],
                        }),
                      },
                    ],
                  }}
                >
                  <View style={[styles.checkbox, selected && styles.checkboxSelected]}>
                    {selected ? <AppIcon name="checkmark" size={14} color="#FFFFFF" /> : null}
                  </View>
                </Animated.View>
              ) : selecting ? (
                <View style={styles.checkboxSpacer} />
              ) : null}
              <ScaledText style={styles.rowTitle} numberOfLines={1}>
                {item.title}
              </ScaledText>
              {item.kind === 'chat' && item.pinned ? (
                <AppIcon
                  name="pin"
                  size={16}
                  color={theme.sidebarSecondary}
                  accessibilityLabel={text('Épinglée', 'Pinned')}
                />
              ) : item.kind === 'chat' && item.projectId ? (
                <AppIcon name="folder-outline" size={16} color={theme.sidebarSecondary} />
              ) : item.kind === 'project' ? (
                <AppIcon name="folder-outline" size={16} color={theme.sidebarSecondary} />
              ) : null}
            </Pressable>
          );
        })}

        {hasMore ? (
          <Pressable
            onPress={() => {
              haptic('tap');
              setVisibleCount((count) => count + RECENTS_PAGE);
            }}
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

      <View style={[styles.bottomBar, { bottom: bottomInset }]} pointerEvents="box-none">
        <Animated.View
          pointerEvents={selecting ? 'none' : 'auto'}
          style={[
            styles.bottomGroup,
            {
              opacity: selectionProgress.interpolate({
                inputRange: [0, 1],
                outputRange: [1, 0],
              }),
            },
          ]}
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
        </Animated.View>
        <Animated.View
          pointerEvents={selecting ? 'auto' : 'none'}
          style={[
            styles.bottomGroup,
            styles.bottomGroupOverlay,
            {
              opacity: selectionProgress,
              transform: [
                {
                  translateY: selectionProgress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [16, 0],
                  }),
                },
                {
                  scale: selectionProgress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.92, 1],
                  }),
                },
              ],
            },
          ]}
        >
          <GlassCircleButton
            accessibilityLabel={text('Ajouter à un projet', 'Add to a project')}
            haptic="confirm"
            disabled={selectedCount === 0}
            onPress={() => {
              if (selectedCount === 0) return;
              void refreshProjects(text, session.isSignedIn);
              setProjectOpen(true);
            }}
            clear
            size={FLOATING_SIZE}
          >
            <AppIcon name="folder-plus" size={22} color={theme.sidebarTitle} />
          </GlassCircleButton>
          <GlassCircleButton
            accessibilityLabel={text('Supprimer', 'Delete')}
            haptic="warning"
            disabled={selectedCount === 0}
            onPress={() => {
              if (selectedCount === 0) return;
              onRequestDelete(selectedChats);
            }}
            clear
            size={FLOATING_SIZE}
          >
            <AppIcon name="trash-outline" size={22} color={theme.sidebarTitle} />
          </GlassCircleButton>
        </Animated.View>
      </View>

      {filterOpen ? (
        <View style={styles.filterLayer} pointerEvents="box-none">
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setFilterOpen(false)}
            accessibilityRole="button"
            accessibilityLabel={text('Fermer le filtre', 'Close filter')}
          />
          <View style={[styles.filterMenu, { top: insets.top + 96 }]}>
            {filterOptions.map((option) => {
              const selected = filter === option.id;
              return (
                <Pressable
                  key={option.id}
                  accessibilityRole="menuitem"
                  accessibilityState={{ selected }}
                  accessibilityLabel={option.label}
                  onPress={() => {
                    haptic('select');
                    applyFilter(option.id);
                  }}
                  style={({ pressed }) => [styles.filterRow, pressed && styles.rowPressed]}
                >
                  <ScaledText style={styles.filterLabel}>{option.label}</ScaledText>
                  {selected ? <AppIcon name="checkmark" size={18} color={theme.sidebarTitle} /> : null}
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}

      {moreOpen ? (
        <View style={styles.filterLayer} pointerEvents="box-none">
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setMoreOpen(false)}
            accessibilityRole="button"
            accessibilityLabel={text('Fermer le menu', 'Close menu')}
          />
          <View style={[styles.filterMenu, { top: insets.top + 62 }]}>
            {moreActions.map((action) => (
              <Pressable
                key={action.id}
                accessibilityRole="menuitem"
                accessibilityLabel={action.title}
                onPress={() => {
                  haptic(action.id === 'rename' ? 'tap' : 'select');
                  onMoreAction(action.id);
                }}
                style={({ pressed }) => [styles.filterRow, pressed && styles.rowPressed]}
              >
                <ScaledText style={styles.filterLabel}>{action.title}</ScaledText>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}

      {projectOpen ? (
        <View style={styles.sheetLayer}>
          <Pressable
            style={styles.sheetScrim}
            onPress={() => {
              setProjectOpen(false);
              setCreatingProject(false);
            }}
            accessibilityRole="button"
            accessibilityLabel={text('Fermer', 'Close')}
          />
          <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}>
            <ScaledText style={styles.sheetTitle}>
              {creatingProject
                ? text('Nouveau projet', 'New project')
                : text('Ajouter à un projet', 'Add to a project')}
            </ScaledText>
            {creatingProject ? (
              <>
                <ScaledTextInput
                  value={projectName}
                  onChangeText={setProjectName}
                  placeholder={text('Nom du projet', 'Project name')}
                  placeholderTextColor={theme.placeholder}
                  accessibilityLabel={text('Nom du projet', 'Project name')}
                  style={styles.nameInput}
                  keyboardAppearance={theme.scheme}
                  autoFocus
                  maxLength={80}
                  returnKeyType="done"
                  onSubmitEditing={submitProject}
                />
                {createIssue ? (
                  <View accessibilityRole="alert">
                    <ScaledText style={styles.sheetStatus}>
                      {errorTitle(createIssue.kind, 'createProject', text)}
                    </ScaledText>
                    <ScaledText style={styles.sheetStatus}>
                      {errorMessage(createIssue, 'createProject', text)}
                    </ScaledText>
                  </View>
                ) : null}
                <Pressable
                  accessibilityRole="button"
                  disabled={projectName.trim().length === 0}
                  onPress={() => {
                    if (projectName.trim().length === 0) return;
                    haptic('confirm');
                    submitProject();
                  }}
                  style={[styles.sheetAction, projectName.trim().length === 0 && styles.disabled]}
                >
                  <ScaledText style={styles.sheetActionLabel}>{text('Créer', 'Create')}</ScaledText>
                </Pressable>
              </>
            ) : (
              <ScrollView style={styles.sheetList} keyboardShouldPersistTaps="handled">
                {!session.isSignedIn ? (
                  <ScaledText style={styles.sheetStatus}>
                    {text(
                      'Connectez-vous depuis Paramètres pour voir vos projets.',
                      'Sign in from Settings to see your projects.',
                    )}
                  </ScaledText>
                ) : (
                  <>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => {
                        haptic('tap');
                        setCreatingProject(true);
                      }}
                      style={({ pressed }) => [styles.sheetRow, pressed && styles.rowPressed]}
                    >
                      <AppIcon name="add" size={20} color={theme.icon} />
                      <ScaledText style={styles.sheetRowTitle}>{text('Nouveau projet', 'New project')}</ScaledText>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => {
                        haptic('select');
                        assignProject(null);
                      }}
                      style={({ pressed }) => [styles.sheetRow, pressed && styles.rowPressed]}
                    >
                      <AppIcon name="close" size={18} color={theme.icon} />
                      <ScaledText style={styles.sheetRowTitle}>{text('Aucun projet', 'No project')}</ScaledText>
                    </Pressable>
                    {conversation.projects.map((project) => (
                      <Pressable
                        key={project.id}
                        accessibilityRole="button"
                        onPress={() => {
                          haptic('select');
                          assignProject(project.id);
                        }}
                        style={({ pressed }) => [styles.sheetRow, pressed && styles.rowPressed]}
                      >
                        <AppIcon name="folder-outline" size={20} color={theme.icon} />
                        <View style={styles.sheetCopy}>
                          <ScaledText style={styles.sheetRowTitle} numberOfLines={1}>
                            {project.title}
                          </ScaledText>
                          <ScaledText style={styles.sheetMeta}>
                            {statusLabel(project.status, text)}
                          </ScaledText>
                        </View>
                      </Pressable>
                    ))}
                    {conversation.projects.length === 0 ? (
                      <ScaledText style={styles.sheetStatus}>
                        {text('Aucun projet pour le moment.', 'No projects yet.')}
                      </ScaledText>
                    ) : null}
                  </>
                )}
              </ScrollView>
            )}
          </View>
        </View>
      ) : null}

      {renameChat ? (
        <View style={styles.dialogLayer}>
          <ChatDialog
            mode="rename"
            title={renameChat.title}
            onConfirm={async (title) => {
              await editChat(renameChat.id, { title });
            }}
            onDismiss={() => setRenameChat(null)}
          />
        </View>
      ) : null}

    </View>
  );
}

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.sidebar,
  },
  header: {
    paddingHorizontal: INSET,
    paddingTop: 6,
    paddingBottom: 14,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
  },
  brand: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '600',
    color: theme.sidebarTitle,
  },
  selectionTitle: {
    flexShrink: 1,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '600',
    color: theme.sidebarTitle,
  },
  titleStack: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
    paddingRight: 12,
  },
  selectionTitleWrap: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
  },
  headerActions: {
    minWidth: 98,
    minHeight: 44,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  selectionActions: {
    ...StyleSheet.absoluteFill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
  },
  iconHit: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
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
    paddingRight: 7,
  },
  filterHit: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyFilter: {
    paddingTop: 14,
    fontSize: 16,
    color: theme.sidebarSecondary,
  },
  filterLayer: {
    ...StyleSheet.absoluteFill,
    zIndex: 8,
  },
  filterMenu: {
    position: 'absolute',
    right: INSET,
    minWidth: 196,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: theme.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.hairline,
    boxShadow: '0px 10px 32px rgba(0,0,0,0.18)',
  },
  filterRow: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 16,
  },
  filterLabel: {
    fontSize: 16,
    color: theme.sidebarTitle,
  },
  sectionTitle: {
    fontSize: 16,
    color: theme.sidebarSecondary,
  },
  recentRow: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 8,
    marginHorizontal: -8,
    borderRadius: 14,
  },
  recentRowSelected: {
    backgroundColor: theme.sidebarField,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: theme.sidebarSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxSelected: {
    backgroundColor: SELECT_BLUE,
    borderColor: SELECT_BLUE,
  },
  checkboxSpacer: {
    width: 24,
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
    height: FLOATING_SIZE,
  },
  bottomGroup: {
    ...StyleSheet.absoluteFill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bottomGroupOverlay: {
    zIndex: 1,
  },
  sheetLayer: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'flex-end',
    zIndex: 12,
  },
  sheetScrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: theme.scrim,
  },
  sheet: {
    maxHeight: '72%',
    paddingHorizontal: 20,
    paddingTop: 18,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: theme.surface,
  },
  sheetTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: theme.icon,
    marginBottom: 12,
  },
  sheetList: {
    maxHeight: 360,
  },
  sheetRow: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sheetCopy: {
    flex: 1,
    minWidth: 0,
  },
  sheetRowTitle: {
    flex: 1,
    fontSize: 17,
    color: theme.icon,
  },
  sheetMeta: {
    marginTop: 2,
    fontSize: 13,
    color: theme.placeholder,
  },
  sheetStatus: {
    paddingVertical: 10,
    fontSize: 15,
    color: theme.placeholder,
  },
  nameInput: {
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.fieldBorder,
    backgroundColor: theme.background,
    fontSize: 16,
    color: theme.icon,
    ...Platform.select({ web: { outlineStyle: 'none' } as object, default: {} }),
  },
  sheetAction: {
    marginTop: 14,
    minHeight: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.accent,
  },
  sheetActionLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.onAccent,
  },
  disabled: {
    opacity: 0.4,
  },
  dialogLayer: {
    ...StyleSheet.absoluteFill,
    zIndex: 16,
  },
}));
