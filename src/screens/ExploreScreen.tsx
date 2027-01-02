import { ScaledText } from '../components/ScaledText';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { errorAction, errorMessage, errorTitle } from '../api/errors';
import { useSession } from '../api/session';
import { refreshProjects, useConversation } from '../chat/conversation';
import { StatusState } from '../components/StatusState';
import { AppIcon, type AppIconName } from '../components/AppIcon';
import { ProjectThumb } from '../components/ProjectThumb';
import { TabPageChrome } from '../components/TabPageChrome';
import { statusLabel } from '../data/sidebar';
import { tabTitle } from '../data/tabs';
import { haptic } from '../haptics';
import { usePreferences } from '../preferences';
import { createThemedStyles, useTheme } from '../theme';
import type { ZyliadProject } from '../types';

type Props = {
  onOpenProjects: () => void;
  onStartChat: (prompt?: string) => void;
};

type Tool = {
  id: string;
  icon: AppIconName;
  title: [string, string];
  copy: [string, string];
  prompt?: [string, string];
  action: 'chat' | 'projects';
};

const TOOLS: Tool[] = [
  {
    id: 'production',
    icon: 'create-outline',
    title: ['Production', 'Production'],
    copy: ['Une idée devient un film complet.', 'An idea becomes a full film.'],
    prompt: [
      'Produis un film court de 30 secondes à partir de cette idée : une lettre oubliée dans une gare de nuit.',
      'Produce a 30-second short film from this idea: a forgotten letter in a night station.',
    ],
    action: 'chat',
  },
  {
    id: 'video',
    icon: 'film-outline',
    title: ['Vidéo', 'Video'],
    copy: ['Générer un plan à partir d’un prompt.', 'Generate a shot from a prompt.'],
    prompt: [
      'Crée une vidéo verticale de 30 secondes sur une rencontre inattendue dans un train de nuit.',
      'Make a 30-second vertical video about an unexpected meeting on a night train.',
    ],
    action: 'chat',
  },
  {
    id: 'series',
    icon: 'play',
    title: ['Séries', 'Series'],
    copy: ['Des épisodes qui gardent la même histoire.', 'Episodes that keep the same story.'],
    prompt: [
      'Écris un micro-drama en trois épisodes : deux voisins découvrent un secret commun.',
      'Write a three-episode micro-drama: two neighbors discover a shared secret.',
    ],
    action: 'chat',
  },
  {
    id: 'characters',
    icon: 'person',
    title: ['Personnages', 'Characters'],
    copy: ['Des visages et des voix réutilisables.', 'Reusable faces and voices.'],
    prompt: [
      'Crée un personnage principal pour une série : une cheffe de gare discrète qui connaît tous les voyageurs.',
      'Create a lead character for a series: a quiet station master who knows every traveler.',
    ],
    action: 'chat',
  },
  {
    id: 'edit',
    icon: 'options-outline',
    title: ['Montage', 'Edit'],
    copy: ['Assembler, rythmer et exporter le film.', 'Assemble, pace, and export the film.'],
    action: 'projects',
  },
  {
    id: 'content',
    icon: 'images-outline',
    title: ['Contenu', 'Content'],
    copy: ['Des formats prêts pour les réseaux.', 'Formats ready for social networks.'],
    prompt: [
      'Crée un clip social vertical de 15 secondes pour le lancement d’une marque de thé.',
      'Make a 15-second vertical social clip for a tea brand launch.',
    ],
    action: 'chat',
  },
];

const IDEAS: { label: [string, string]; prompt: [string, string] }[] = [
  {
    label: ['Film court', 'Short film'],
    prompt: [
      'Écris un film court de 30 secondes sur une rencontre inattendue dans un train de nuit.',
      'Write a 30-second short film about an unexpected meeting on a night train.',
    ],
  },
  {
    label: ['Pub produit', 'Product ad'],
    prompt: [
      'Crée une pub produit de 20 secondes pour un casque audio minimaliste.',
      'Make a 20-second product ad for a minimalist pair of headphones.',
    ],
  },
  {
    label: ['Clip social', 'Social clip'],
    prompt: [
      'Crée un clip social vertical de 15 secondes pour le lancement d’une marque de thé.',
      'Make a 15-second vertical social clip for a tea brand launch.',
    ],
  },
  {
    label: ['Explicatif', 'Explainer'],
    prompt: [
      'Explique comment fonctionne un panneau solaire en 30 secondes.',
      'Explain how a solar panel works in 30 seconds.',
    ],
  },
];

function matches(query: string, ...parts: string[]) {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return parts.some((part) => part.toLowerCase().includes(needle));
}

export function ExploreScreen({ onOpenProjects, onStartChat }: Props) {
  const theme = useTheme();
  const styles = useStyles();
  const { text, language } = usePreferences();
  const session = useSession();
  const conversation = useConversation();
  const [query, setQuery] = useState('');

  useEffect(() => {
    const localize = (french: string, english: string) => (language === 'fr' ? french : english);
    void refreshProjects(localize, session.isSignedIn);
  }, [language, session.isSignedIn]);

  const tools = useMemo(
    () =>
      TOOLS.filter((tool) =>
        matches(query, text(tool.title[0], tool.title[1]), text(tool.copy[0], tool.copy[1])),
      ),
    [query, text],
  );
  const ideas = useMemo(
    () => IDEAS.filter((idea) => matches(query, text(idea.label[0], idea.label[1]), text(idea.prompt[0], idea.prompt[1]))),
    [query, text],
  );
  const recent = useMemo(
    () => conversation.projects.filter((project) => matches(query, project.title, project.prompt)).slice(0, 4),
    [conversation.projects, query],
  );
  const nothing = tools.length === 0 && ideas.length === 0 && recent.length === 0;

  const openTool = (tool: Tool) => {
    if (tool.action === 'projects') {
      onOpenProjects();
      return;
    }
    onStartChat(tool.prompt ? text(tool.prompt[0], tool.prompt[1]) : undefined);
  };

  return (
    <View style={styles.root}>
      <TabPageChrome
        title={tabTitle('explore', text)}
        searchValue={query}
        onSearchChange={setQuery}
        searchPlaceholder={text('Rechercher un outil ou une idée', 'Search a tool or idea')}
        addLabel={text('Nouvelle discussion', 'New chat')}
        onAdd={() => onStartChat()}
      />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {nothing ? (
          <View style={styles.empty}>
            <ScaledText style={styles.emptyTitle}>{text('Aucun résultat', 'No results')}</ScaledText>
            <ScaledText style={styles.emptyCopy}>
              {text('Essayez un autre outil, une idée ou un projet.', 'Try another tool, idea, or project.')}
            </ScaledText>
          </View>
        ) : (
          <>
            {tools.length > 0 ? (
              <>
                <ScaledText style={styles.section}>{text('Créer', 'Create')}</ScaledText>
                <View style={styles.group}>
                  {tools.map((tool, index) => (
                    <View key={tool.id}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={text(tool.title[0], tool.title[1])}
                        onPress={() => {
                          haptic('tap');
                          openTool(tool);
                        }}
                        style={({ pressed }) => [styles.toolRow, pressed && styles.pressed]}
                      >
                        <View style={styles.toolIcon}>
                          <AppIcon name={tool.icon} size={20} color={theme.icon} />
                        </View>
                        <View style={styles.toolCopy}>
                          <ScaledText style={styles.toolTitle}>{text(tool.title[0], tool.title[1])}</ScaledText>
                          <ScaledText style={styles.toolHint}>{text(tool.copy[0], tool.copy[1])}</ScaledText>
                        </View>
                        <AppIcon name="chevron-forward" size={16} color={theme.placeholder} />
                      </Pressable>
                      {index < tools.length - 1 ? <View style={styles.divider} /> : null}
                    </View>
                  ))}
                </View>
              </>
            ) : null}

            {ideas.length > 0 ? (
              <>
                <ScaledText style={styles.section}>{text('Idées', 'Ideas')}</ScaledText>
                <View style={styles.ideas}>
                  {ideas.map((idea) => (
                    <Pressable
                      key={idea.label[1]}
                      accessibilityRole="button"
                      onPress={() => {
                        haptic('tap');
                        onStartChat(text(idea.prompt[0], idea.prompt[1]));
                      }}
                      style={({ pressed }) => [styles.idea, pressed && styles.pressed]}
                    >
                      <ScaledText style={styles.ideaLabel}>{text(idea.label[0], idea.label[1])}</ScaledText>
                    </Pressable>
                  ))}
                </View>
              </>
            ) : null}

            {recent.length > 0 || !query.trim() ? (
              <>
                <View style={styles.recentHeader}>
                  <ScaledText style={styles.sectionInline}>{text('Projets récents', 'Recent projects')}</ScaledText>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      haptic('tap');
                      onOpenProjects();
                    }}
                  >
                    <ScaledText style={styles.seeAll}>{text('Tout voir', 'See all')}</ScaledText>
                  </Pressable>
                </View>

                {conversation.projectsIssue && conversation.projects.length === 0 ? (
                  <StatusState
                    compact
                    title={errorTitle(conversation.projectsIssue.kind, 'projects', text)}
                    message={errorMessage(conversation.projectsIssue, 'projects', text)}
                    actionLabel={
                      errorAction(conversation.projectsIssue.kind) === 'retry'
                        ? text('Réessayer', 'Retry')
                        : undefined
                    }
                    onAction={
                      errorAction(conversation.projectsIssue.kind) === 'retry'
                        ? () => {
                            const localize = (french: string, english: string) =>
                              language === 'fr' ? french : english;
                            void refreshProjects(localize, session.isSignedIn);
                          }
                        : undefined
                    }
                  />
                ) : recent.length === 0 ? (
                  <View style={styles.recentEmpty}>
                    <ScaledText style={styles.recentEmptyCopy}>
                      {session.isSignedIn
                        ? text('Vos prochains films apparaîtront ici.', 'Your next films will appear here.')
                        : text('Connectez-vous pour retrouver vos projets.', 'Sign in to find your projects.')}
                    </ScaledText>
                  </View>
                ) : (
                  <View style={styles.group}>
                    {recent.map((project, index) => (
                      <View key={project.id}>
                        <RecentProjectRow
                          project={project}
                          onPress={() => onStartChat(project.prompt || project.title)}
                        />
                        {index < recent.length - 1 ? <View style={styles.dividerInset} /> : null}
                      </View>
                    ))}
                  </View>
                )}
              </>
            ) : null}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function RecentProjectRow({ project, onPress }: { project: ZyliadProject; onPress: () => void }) {
  const styles = useStyles();
  const { text } = usePreferences();
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={project.title}
      onPress={() => {
        haptic('tap');
        onPress();
      }}
      style={({ pressed }) => [styles.recentRow, pressed && styles.pressed]}
    >
      <ProjectThumb id={project.id} iconSize={14} style={styles.recentThumb} />
      <View style={styles.recentCopy}>
        <ScaledText style={styles.recentTitle} numberOfLines={1}>
          {project.title}
        </ScaledText>
        <ScaledText style={styles.recentMeta}>{statusLabel(project.status, text)}</ScaledText>
      </View>
      <AppIcon name="chevron-forward" size={16} color={theme.placeholder} />
    </Pressable>
  );
}

const useStyles = createThemedStyles((theme) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: theme.background,
    },
    content: {
      paddingHorizontal: 16,
      paddingBottom: 28,
    },
    section: {
      marginTop: 8,
      marginBottom: 10,
      fontSize: 13,
      fontWeight: '600',
      letterSpacing: 0.4,
      textTransform: 'uppercase',
      color: theme.placeholder,
    },
    sectionInline: {
      fontSize: 13,
      fontWeight: '600',
      letterSpacing: 0.4,
      textTransform: 'uppercase',
      color: theme.placeholder,
    },
    group: {
      borderRadius: 20,
      backgroundColor: theme.surface,
      overflow: 'hidden',
    },
    toolRow: {
      minHeight: 64,
      paddingHorizontal: 14,
      paddingVertical: 12,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    pressed: {
      backgroundColor: theme.pressed,
    },
    toolIcon: {
      width: 36,
      height: 36,
      borderRadius: 12,
      backgroundColor: theme.tile,
      alignItems: 'center',
      justifyContent: 'center',
    },
    toolCopy: {
      flex: 1,
      minWidth: 0,
      gap: 2,
    },
    toolTitle: {
      fontSize: 17,
      fontWeight: '600',
      color: theme.icon,
    },
    toolHint: {
      fontSize: 13,
      lineHeight: 18,
      color: theme.placeholder,
    },
    divider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: theme.hairline,
      marginLeft: 62,
    },
    dividerInset: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: theme.hairline,
      marginLeft: 70,
    },
    ideas: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    idea: {
      minHeight: 40,
      borderRadius: 20,
      backgroundColor: theme.surface,
      paddingHorizontal: 14,
      alignItems: 'center',
      justifyContent: 'center',
    },
    ideaLabel: {
      fontSize: 15,
      fontWeight: '500',
      color: theme.icon,
    },
    recentHeader: {
      marginTop: 22,
      marginBottom: 10,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    seeAll: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.accent,
    },
    recentEmpty: {
      borderRadius: 18,
      backgroundColor: theme.surface,
      padding: 16,
    },
    recentEmptyCopy: {
      fontSize: 15,
      lineHeight: 20,
      color: theme.placeholder,
    },
    recentRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 10,
      paddingHorizontal: 12,
    },
    recentThumb: {
      width: 44,
      height: 44,
      borderRadius: 12,
    },
    recentCopy: {
      flex: 1,
      minWidth: 0,
    },
    recentTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.icon,
    },
    recentMeta: {
      marginTop: 2,
      fontSize: 13,
      color: theme.placeholder,
    },
    empty: {
      paddingTop: 48,
      alignItems: 'center',
      gap: 8,
    },
    emptyTitle: {
      fontSize: 20,
      fontWeight: '600',
      color: theme.greeting,
    },
    emptyCopy: {
      fontSize: 15,
      lineHeight: 21,
      color: theme.placeholder,
      textAlign: 'center',
    },
  }),
);
