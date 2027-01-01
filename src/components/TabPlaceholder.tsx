import React, { useEffect } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { refreshProjects, useConversation } from '../chat/conversation';
import { statusLabel } from '../data/sidebar';
import { tabPlaceholderCopy, tabTitle } from '../data/tabs';
import { useSession } from '../api/session';
import { usePreferences } from '../preferences';
import { createThemedStyles } from '../theme';
import type { AppTab } from '../types';
import { TabIcon } from './TabIcon';

type Props = {
  tab: AppTab;
};

export function TabPlaceholder({ tab }: Props) {
  const styles = useStyles();
  const { text } = usePreferences();
  const session = useSession();
  const conversation = useConversation();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (tab === 'projects') {
      void refreshProjects(text, session.isSignedIn);
    }
  }, [tab, text, session.isSignedIn]);

  if (tab === 'projects') {
    return (
      <View style={styles.projectsRoot}>
        <Text style={[styles.projectsTitle, { paddingTop: Math.max(insets.top, 8) + 52 }]}>{tabTitle(tab, text)}</Text>
        {conversation.isLoadingProjects && conversation.projects.length === 0 ? (
          <Text style={styles.status}>{text('Chargement des projets…', 'Loading projects…')}</Text>
        ) : conversation.projectsError && conversation.projects.length === 0 ? (
          <Text style={styles.status}>{conversation.projectsError}</Text>
        ) : conversation.projects.length === 0 ? (
          <Text style={styles.status}>{text('Aucun projet pour le moment.', 'No projects yet.')}</Text>
        ) : (
          <ScrollView contentContainerStyle={styles.projectList}>
            {conversation.projects.map((project) => (
              <View key={project.id} style={styles.projectRow}>
                <Text style={styles.projectTitle}>{project.title}</Text>
                <Text style={styles.projectStatus}>{statusLabel(project.status, text)}</Text>
                {project.prompt ? (
                  <Text style={styles.projectPrompt} numberOfLines={2}>
                    {project.prompt}
                  </Text>
                ) : null}
              </View>
            ))}
          </ScrollView>
        )}
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <View style={styles.iconWrap}>
        <TabIcon tab={tab} selected />
      </View>
      <Text style={styles.title}>{tabTitle(tab, text)}</Text>
      <Text style={styles.copy}>{tabPlaceholderCopy(tab, text)}</Text>
    </View>
  );
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.background,
    paddingHorizontal: 36,
  },
  iconWrap: {
    transform: [{ scale: 1.35 }],
    marginBottom: 10,
  },
  title: {
    fontSize: 28,
    fontFamily: Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia' }),
    color: theme.greeting,
    marginBottom: 10,
  },
  copy: {
    fontSize: 16,
    color: theme.placeholder,
    textAlign: 'center',
    lineHeight: 22,
  },
  projectsRoot: {
    flex: 1,
    backgroundColor: theme.background,
  },
  projectsTitle: {
    fontSize: 28,
    fontFamily: Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia' }),
    color: theme.greeting,
    paddingHorizontal: 22,
    paddingBottom: 16,
  },
  status: {
    fontSize: 16,
    color: theme.placeholder,
    paddingHorizontal: 22,
  },
  projectList: {
    paddingBottom: 18,
  },
  projectRow: {
    paddingHorizontal: 22,
    paddingVertical: 12,
    gap: 4,
  },
  projectTitle: {
    fontSize: 17,
    fontWeight: '500',
    color: theme.sidebarRow,
  },
  projectStatus: {
    fontSize: 13,
    color: theme.sidebarMuted,
  },
  projectPrompt: {
    fontSize: 14,
    color: theme.placeholder,
  },
}));
