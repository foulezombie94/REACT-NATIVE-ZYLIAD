import { BlurView } from 'expo-blur';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { refreshProjects, useConversation } from '../chat/conversation';
import { sidebarProjectsFrom, sidebarRecentsFrom } from '../data/sidebar';
import { useSession } from '../api/session';
import { usePreferences } from '../preferences';
import { chrome, theme } from '../theme';
import type { AppTab, SidebarRecentChat, SidebarTimestamp } from '../types';
import { GlassCircleButton } from './GlassCircleButton';
import { ZyliadMark } from './ZyliadMark';

type Props = {
  onClose: () => void;
  onSelectTab: (tab: AppTab) => void;
  onNewChat: () => void;
  onSettings: () => void;
};

export function Sidebar({ onClose, onSelectTab, onNewChat, onSettings }: Props) {
  const { text } = usePreferences();
  const session = useSession();
  const conversation = useConversation();
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    void refreshProjects(text, session.isSignedIn);
  }, [text, session.isSignedIn]);

  const recents = useMemo(() => sidebarRecentsFrom(conversation.projects), [conversation.projects]);
  const projects = useMemo(() => sidebarProjectsFrom(conversation.projects), [conversation.projects]);
  const filteredRecents = useMemo(() => filterRecents(recents, query), [recents, query]);
  const filteredProjects = useMemo(() => filterProjects(projects, query), [projects, query]);
  const trimmedQuery = query.trim();

  const openSearch = () => setSearching(true);
  const closeSearch = () => {
    setQuery('');
    setSearching(false);
  };

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        {searching ? (
          <View style={styles.searchRow}>
            <BlurView intensity={50} tint="light" style={styles.searchField}>
              <Text style={styles.searchIcon}>⌕</Text>
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder={text('Rechercher', 'Search')}
                placeholderTextColor={chrome.sidebarMuted}
                style={styles.searchInput}
                autoCapitalize="none"
                autoCorrect={false}
                autoFocus
                returnKeyType="search"
              />
              {query.length > 0 ? (
                <Pressable
                  onPress={() => setQuery('')}
                  accessibilityLabel={text('Effacer la recherche', 'Clear search')}
                  hitSlop={8}
                >
                  <Text style={styles.clearIcon}>⊗</Text>
                </Pressable>
              ) : null}
            </BlurView>
            <GlassCircleButton
              accessibilityLabel={text('Fermer la recherche', 'Close search')}
              onPress={closeSearch}
            >
              <SidebarIconXmark />
            </GlassCircleButton>
          </View>
        ) : (
          <View style={styles.titleRow}>
            <ZyliadMark size={22} />
            <Text style={styles.brand}>Zyliad AI</Text>
            <View style={styles.titleSpacer} />
            <GlassCircleButton
              accessibilityLabel={text('Rechercher', 'Search')}
              onPress={openSearch}
            >
              <SidebarIconSearch />
            </GlassCircleButton>
          </View>
        )}
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.destinations}>
          <SidebarDestinationRow
            label={text('Discussions', 'Chats')}
            icon="chat"
            onPress={() => {
              onSelectTab('chat');
              onClose();
            }}
          />
          <SidebarDestinationRow
            label={text('Projets', 'Projects')}
            icon="archive"
            onPress={() => {
              onSelectTab('projects');
              onClose();
            }}
          />
          <SidebarDestinationRow
            label="Code"
            icon="code"
            onPress={() => {
              onSelectTab('code');
              onClose();
            }}
          />
          <SidebarDestinationRow
            label={text('Artéfacts', 'Artifacts')}
            icon="artifacts"
            onPress={() => {
              onSelectTab('artifacts');
              onClose();
            }}
          />
        </View>

        {conversation.isLoadingProjects && conversation.projects.length === 0 ? (
          <Text style={styles.statusText}>{text('Chargement des projets…', 'Loading projects…')}</Text>
        ) : conversation.projectsError && conversation.projects.length === 0 ? (
          <Text style={styles.statusText}>{conversation.projectsError}</Text>
        ) : conversation.didLoadProjects && conversation.projects.length === 0 && trimmedQuery.length === 0 ? (
          <Text style={styles.statusText}>{text('Aucun projet pour le moment.', 'No projects yet.')}</Text>
        ) : filteredRecents.length === 0 && filteredProjects.length === 0 && trimmedQuery.length > 0 ? (
          <Text style={styles.statusText}>{text('Aucun résultat.', 'No results.')}</Text>
        ) : null}

        {filteredRecents.length > 0 ? (
          <RecentsSection
            title={text('Récents', 'Recents')}
            items={filteredRecents}
            timestampFor={timestampLabel}
            onPress={() => {
              onSelectTab('chat');
              onClose();
            }}
          />
        ) : null}

        {filteredProjects.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{text('Projets', 'Projects')}</Text>
            {filteredProjects.map((project) => (
              <Pressable
                key={project.id}
                onPress={() => {
                  onSelectTab('projects');
                  onClose();
                }}
                style={({ pressed }) => [styles.projectRow, pressed && styles.rowPressed]}
              >
                <Text style={styles.rowIcon}>▣</Text>
                <Text style={styles.rowTitle} numberOfLines={1}>
                  {project.name}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </ScrollView>

      <View style={styles.bottomBar}>
        <GlassCircleButton
          accessibilityLabel={text('Paramètres', 'Settings')}
          onPress={onSettings}
        >
          <SidebarIconGear />
        </GlassCircleButton>
        <View style={styles.bottomSpacer} />
        <GlassCircleButton
          accessibilityLabel={text('Commencer une discussion', 'Start a chat')}
          onPress={onNewChat}
          style={styles.composeButton}
        >
          <SidebarIconCompose color="#FFFFFF" />
        </GlassCircleButton>
      </View>
    </View>
  );

  function timestampLabel(timestamp: SidebarTimestamp): string {
    switch (timestamp.kind) {
      case 'hoursAgo':
        return `${timestamp.hours}h`;
      case 'yesterday':
        return text('Hier', 'Yesterday');
      case 'weekday':
        return weekdayLabel(timestamp.day);
      case 'pinned':
        return text('Épinglé', 'Pinned');
    }
  }

  function weekdayLabel(
    day: 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday',
  ): string {
    const map: Record<string, [string, string]> = {
      monday: ['Lun', 'Mon'],
      tuesday: ['Mar', 'Tue'],
      wednesday: ['Mer', 'Wed'],
      thursday: ['Jeu', 'Thu'],
      friday: ['Ven', 'Fri'],
      saturday: ['Sam', 'Sat'],
      sunday: ['Dim', 'Sun'],
    };
    const labels = map[day as string] ?? ['', ''];
    return text(labels[0], labels[1]);
  }
}

function filterRecents(items: SidebarRecentChat[], query: string) {
  const trimmed = query.trim();
  if (!trimmed) return items;
  const lower = trimmed.toLowerCase();
  return items.filter((item) => item.title.toLowerCase().includes(lower));
}

function filterProjects(
  items: { id: string; name: string }[],
  query: string,
) {
  const trimmed = query.trim();
  if (!trimmed) return items;
  const lower = trimmed.toLowerCase();
  return items.filter((item) => item.name.toLowerCase().includes(lower));
}

function RecentsSection({
  title,
  items,
  timestampFor,
  onPress,
}: {
  title: string;
  items: SidebarRecentChat[];
  timestampFor: (ts: SidebarTimestamp) => string;
  onPress: () => void;
}) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {items.map((chat) => (
        <Pressable
          key={chat.id}
          onPress={onPress}
          style={({ pressed }) => [styles.recentRow, pressed && styles.rowPressed]}
        >
          <Text style={styles.rowTitle} numberOfLines={1}>
            {chat.title}
          </Text>
          {chat.timestamp.kind !== 'pinned' ? (
            <Text style={styles.rowMeta}>{timestampFor(chat.timestamp)}</Text>
          ) : (
            <View />
          )}
        </Pressable>
      ))}
    </View>
  );
}

function SidebarDestinationRow({
  label,
  icon,
  onPress,
}: {
  label: string;
  icon: 'chat' | 'archive' | 'code' | 'artifacts';
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.destinationRow, pressed && styles.rowPressed]}
      accessibilityRole="button"
    >
      <SidebarRowIcon kind={icon} />
      <Text style={styles.destinationLabel}>{label}</Text>
    </Pressable>
  );
}

function SidebarIconSearch() {
  return (
    <View style={styles.glassIcon} accessible={false} importantForAccessibility="no-hide-descendants">
      <View style={[styles.searchRing, { borderColor: theme.icon }]} />
      <View style={[styles.searchHandle, { backgroundColor: theme.icon }]} />
    </View>
  );
}

function SidebarIconXmark() {
  return (
    <View style={styles.glassIcon} accessible={false} importantForAccessibility="no-hide-descendants">
      <View style={[styles.xmarkBar, { backgroundColor: theme.icon, transform: [{ rotate: '45deg' }] }]} />
      <View style={[styles.xmarkBar, { backgroundColor: theme.icon, transform: [{ rotate: '-45deg' }] }]} />
    </View>
  );
}

function SidebarIconGear() {
  return (
    <View style={styles.glassIcon} accessible={false} importantForAccessibility="no-hide-descendants">
      <View style={[styles.gearCore, { borderColor: theme.icon }]} />
      {[0, 45, 90, 135].map((deg) => (
        <View
          key={deg}
          style={[
            styles.gearTooth,
            { backgroundColor: theme.icon, transform: [{ rotate: `${deg}deg` }] },
          ]}
        />
      ))}
    </View>
  );
}

function SidebarIconCompose({ color }: { color: string }) {
  return (
    <View style={styles.glassIcon} accessible={false} importantForAccessibility="no-hide-descendants">
      <View style={[styles.composeSquare, { borderColor: color }]} />
      <View style={[styles.composePencil, { backgroundColor: color }]} />
    </View>
  );
}

function SidebarRowIcon({ kind }: { kind: 'chat' | 'archive' | 'code' | 'artifacts' }) {
  switch (kind) {
    case 'chat':
      return (
        <View style={styles.destIconBox}>
          <View style={[styles.destBubbleA, { backgroundColor: theme.icon }]} />
          <View style={[styles.destBubbleB, { backgroundColor: theme.icon }]} />
        </View>
      );
    case 'archive':
      return <Text style={styles.destGlyph}>▣</Text>;
    case 'code':
      return <Text style={styles.destGlyph}>{'</>'}</Text>;
    case 'artifacts':
      return (
        <View style={styles.destIconBox}>
          <View style={[styles.destStackBack, { backgroundColor: theme.icon }]} />
          <View style={[styles.destStackFront, { backgroundColor: theme.icon }]} />
        </View>
      );
  }
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.background,
  },
  header: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 10,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brand: {
    fontSize: 28,
    fontFamily: Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia' }),
    color: theme.greeting,
  },
  titleSpacer: {
    flex: 1,
    minWidth: 8,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  searchField: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    backgroundColor: 'rgba(255,255,255,0.55)',
  },
  searchIcon: {
    fontSize: 17,
    color: chrome.sidebarMuted,
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 17,
    color: chrome.sidebarRow,
    paddingVertical: 0,
  },
  clearIcon: {
    fontSize: 18,
    color: chrome.sidebarMuted,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 18,
    gap: 22,
  },
  destinations: {
    gap: 2,
  },
  destinationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 11,
    gap: 12,
  },
  destinationLabel: {
    fontSize: 17,
    color: chrome.sidebarRow,
    flex: 1,
  },
  destIconBox: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  destGlyph: {
    width: 22,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '600',
    color: theme.icon,
  },
  destBubbleA: {
    position: 'absolute',
    width: 11,
    height: 10,
    borderRadius: 4,
    left: 2,
    top: 4,
  },
  destBubbleB: {
    position: 'absolute',
    width: 10,
    height: 9,
    borderRadius: 4,
    right: 2,
    bottom: 4,
  },
  destStackBack: {
    position: 'absolute',
    width: 10,
    height: 12,
    borderRadius: 2,
    right: 3,
    top: 3,
  },
  destStackFront: {
    position: 'absolute',
    width: 10,
    height: 12,
    borderRadius: 2,
    left: 3,
    bottom: 3,
  },
  section: {
    gap: 6,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: chrome.sidebarMuted,
    paddingHorizontal: 8,
  },
  statusText: {
    fontSize: 14,
    color: chrome.sidebarMuted,
    paddingHorizontal: 8,
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 9,
    gap: 8,
  },
  projectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 9,
    gap: 10,
  },
  rowPressed: {
    backgroundColor: 'rgba(0,0,0,0.04)',
    borderRadius: 8,
  },
  rowTitle: {
    flex: 1,
    fontSize: 16,
    color: chrome.sidebarRow,
  },
  rowIcon: {
    width: 22,
    textAlign: 'center',
    fontSize: 14,
    color: chrome.tabIcon,
  },
  rowMeta: {
    fontSize: 13,
    color: chrome.sidebarMuted,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 18,
    backgroundColor: theme.background,
  },
  bottomSpacer: {
    flex: 1,
  },
  composeButton: {
    shadowColor: '#007AFF',
    shadowOpacity: 0.28,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
  },
  glassIcon: {
    width: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchRing: {
    width: 11,
    height: 11,
    borderRadius: 6,
    borderWidth: 1.6,
    position: 'absolute',
    top: 1,
    left: 1,
  },
  searchHandle: {
    position: 'absolute',
    width: 1.6,
    height: 5,
    borderRadius: 1,
    right: 2,
    bottom: 1,
    transform: [{ rotate: '45deg' }],
  },
  xmarkBar: {
    position: 'absolute',
    width: 14,
    height: 1.6,
    borderRadius: 1,
  },
  gearCore: {
    width: 9,
    height: 9,
    borderRadius: 5,
    borderWidth: 1.5,
  },
  gearTooth: {
    position: 'absolute',
    width: 2,
    height: 4,
    borderRadius: 1,
    top: -1,
  },
  composeSquare: {
    width: 12,
    height: 12,
    borderRadius: 2,
    borderWidth: 1.5,
    position: 'absolute',
    left: 1,
    top: 3,
  },
  composePencil: {
    position: 'absolute',
    width: 1.6,
    height: 9,
    borderRadius: 1,
    right: 3,
    top: 0,
    transform: [{ rotate: '45deg' }],
  },
});