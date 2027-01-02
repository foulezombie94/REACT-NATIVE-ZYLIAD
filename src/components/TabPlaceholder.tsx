import { ScaledText } from './ScaledText';
import React, { useEffect } from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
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
        <ScaledText style={[styles.projectsTitle, { paddingTop: Math.max(insets.top, 8) + 52 }]}>{tabTitle(tab, text)}</ScaledText>
        {conversation.isLoadingProjects && conversation.projects.length === 0 ? (
          <ScaledText style={styles.status}>{text('Chargement des projets…', 'Loading projects…')}</ScaledText>
        ) : conversation.projectsError && conversation.projects.length === 0 ? (
          <ScaledText style={styles.status}>{conversation.projectsError}</ScaledText>
        ) : conversation.projects.length === 0 ? (
          <ScaledText style={styles.status}>{text('Aucun projet pour le moment.', 'No projects yet.')}</ScaledText>
        ) : (
          <ScrollView contentContainerStyle={styles.projectList}>
            {conversation.projects.map((project) => (
              <View key={project.id} style={styles.projectRow}>
                <ScaledText style={styles.projectTitle}>{project.title}</ScaledText>
                <ScaledText style={styles.projectStatus}>{statusLabel(project.status, text)}</ScaledText>
                {project.prompt ? (
                  <ScaledText style={styles.projectPrompt} numberOfLines={2}>
                    {project.prompt}
                  </ScaledText>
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
      <ScaledText style={styles.title}>{tabTitle(tab, text)}</ScaledText>
      <ScaledText style={styles.copy}>{tabPlaceholderCopy(tab, text)}</ScaledText>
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
    fontFamily: 'Geist',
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
    fontFamily: 'Geist',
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
