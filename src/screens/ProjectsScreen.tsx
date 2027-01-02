import { ScaledText, ScaledTextInput } from '../components/ScaledText';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { classifyError, errorAction, errorMessage, errorTitle } from '../api/errors';
import { useSession } from '../api/session';
import { createProject, refreshProjects, useConversation } from '../chat/conversation';
import { ProjectThumb } from '../components/ProjectThumb';
import { StatusState } from '../components/StatusState';
import { TabPageChrome } from '../components/TabPageChrome';
import { statusLabel } from '../data/sidebar';
import { tabTitle } from '../data/tabs';
import { haptic } from '../haptics';
import { usePreferences } from '../preferences';
import { createThemedStyles, useTheme } from '../theme';
import type { ZyliadProject } from '../types';

type Props = {
  onSignIn: () => void;
  onOpenProject: (project: ZyliadProject) => void;
};

function visiblePrompt(prompt: string) {
  return prompt.split('\nUnivers visuel :')[0]?.trim() || prompt;
}

function formatUpdated(value: string, language: 'fr' | 'en') {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(language === 'en' ? 'en' : 'fr', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function ProjectsScreen({ onSignIn, onOpenProject }: Props) {
  const theme = useTheme();
  const styles = useStyles();
  const { text, language } = usePreferences();
  const session = useSession();
  const conversation = useConversation();
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);

  const reload = useCallback(() => {
    const localize = (french: string, english: string) => (language === 'fr' ? french : english);
    void refreshProjects(localize, session.isSignedIn);
  }, [language, session.isSignedIn]);

  useEffect(() => {
    reload();
  }, [reload]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return conversation.projects;
    return conversation.projects.filter((project) => {
      const haystack = `${project.title} ${visiblePrompt(project.prompt)}`.toLowerCase();
      return haystack.includes(needle);
    });
  }, [conversation.projects, query]);

  const openCreate = () => {
    if (!session.isSignedIn) {
      onSignIn();
      return;
    }
    setCreating(true);
  };

  const empty = !conversation.isLoadingProjects && visible.length === 0;

  return (
    <View style={styles.root}>
      <TabPageChrome
        title={tabTitle('projects', text)}
        searchValue={query}
        onSearchChange={setQuery}
        searchPlaceholder={text('Rechercher un projet', 'Search projects')}
        addLabel={text('Nouveau projet', 'New project')}
        onAdd={openCreate}
      />

      {conversation.projectsIssue && conversation.projects.length > 0 ? (
        <View style={styles.banner} accessibilityRole="alert">
          <View style={styles.bannerCopy}>
            <ScaledText style={styles.bannerTitle}>
              {errorTitle(conversation.projectsIssue.kind, 'projects', text)}
            </ScaledText>
            <ScaledText style={styles.bannerMessage}>
              {errorMessage(conversation.projectsIssue, 'projects', text)}
            </ScaledText>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={errorAction(conversation.projectsIssue.kind) === 'signIn' ? onSignIn : reload}
          >
            <ScaledText style={styles.bannerAction}>
              {errorAction(conversation.projectsIssue.kind) === 'signIn'
                ? text('Se connecter', 'Sign in')
                : text('Réessayer', 'Retry')}
            </ScaledText>
          </Pressable>
        </View>
      ) : null}

      <FlatList
        data={visible}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={
          <RefreshControl
            refreshing={conversation.isLoadingProjects && conversation.projects.length > 0}
            onRefresh={reload}
            tintColor={theme.placeholder}
          />
        }
        ListEmptyComponent={
          conversation.isLoadingProjects && conversation.projects.length === 0 ? (
            <View style={styles.empty}>
              <ActivityIndicator color={theme.placeholder} />
              <ScaledText style={styles.emptyCopy}>{text('Chargement des projets…', 'Loading projects…')}</ScaledText>
            </View>
          ) : !session.isSignedIn ? (
            <StatusState
              title={text('Connectez-vous pour voir vos projets', 'Sign in to see your projects')}
              message={text(
                'Vos films, générations et montages apparaîtront ici.',
                'Your films, generations, and edits will appear here.',
              )}
              actionLabel={text('Se connecter', 'Sign in')}
              onAction={onSignIn}
            />
          ) : conversation.projectsIssue ? (
            <StatusState
              title={errorTitle(conversation.projectsIssue.kind, 'projects', text)}
              message={errorMessage(conversation.projectsIssue, 'projects', text)}
              actionLabel={
                errorAction(conversation.projectsIssue.kind) === 'signIn'
                  ? text('Se connecter', 'Sign in')
                  : errorAction(conversation.projectsIssue.kind) === 'retry'
                    ? text('Réessayer', 'Retry')
                    : undefined
              }
              onAction={
                errorAction(conversation.projectsIssue.kind) === 'signIn'
                  ? onSignIn
                  : errorAction(conversation.projectsIssue.kind) === 'retry'
                    ? reload
                    : undefined
              }
            />
          ) : query.trim() ? (
            <StatusState
              title={text('Aucun projet trouvé', 'No projects found')}
              message={text(`Aucun résultat pour « ${query.trim()} ».`, `No results for “${query.trim()}”.`)}
            />
          ) : (
            <StatusState
              title={text('Aucun projet pour le moment', 'No projects yet')}
              message={text(
                'Un projet regroupe le brief, les générations et le montage.',
                'A project holds the brief, generations, and edit.',
              )}
              actionLabel={text('Nouveau projet', 'New project')}
              onAction={openCreate}
            />
          )
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={item.title}
            onPress={() => {
              haptic('tap');
              onOpenProject(item);
            }}
            style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
          >
            <ProjectThumb id={item.id} iconSize={18} style={styles.poster} />
            <View style={styles.cardCopy}>
              <View style={styles.cardTop}>
                <ScaledText style={styles.cardTitle} numberOfLines={1}>
                  {item.title}
                </ScaledText>
                <View style={[styles.statusPill, item.status === 'failed' && styles.statusFailed]}>
                  <ScaledText style={[styles.statusText, item.status === 'failed' && styles.statusFailedText]}>
                    {statusLabel(item.status, text)}
                  </ScaledText>
                </View>
              </View>
              <ScaledText style={styles.cardMeta}>
                {text('Mis à jour', 'Updated')} {formatUpdated(item.updatedAt, language)}
              </ScaledText>
              {visiblePrompt(item.prompt) ? (
                <ScaledText style={styles.cardPrompt} numberOfLines={2}>
                  {visiblePrompt(item.prompt)}
                </ScaledText>
              ) : null}
            </View>
          </Pressable>
        )}
        ListFooterComponent={empty ? undefined : <View style={styles.footer} />}
      />

      {creating ? (
        <CreateProjectSheet
          onClose={() => setCreating(false)}
          onCreated={(project) => {
            setCreating(false);
            onOpenProject(project);
          }}
        />
      ) : null}
    </View>
  );
}

function CreateProjectSheet({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (project: ZyliadProject) => void;
}) {
  const theme = useTheme();
  const styles = useStyles();
  const { text } = usePreferences();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ title: string; message: string } | null>(null);
  const canCreate = name.trim().length > 0 && !busy;

  const submit = async () => {
    if (!canCreate) return;
    setBusy(true);
    setError(null);
    try {
      const project = await createProject(name, text);
      onCreated(project);
    } catch (caught) {
      const issue = classifyError(caught);
      setBusy(false);
      setError({
        title: errorTitle(issue.kind, 'createProject', text),
        message: errorMessage(issue, 'createProject', text),
      });
    }
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.sheetRoot}>
      <Pressable
        style={styles.scrim}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel={text('Annuler', 'Cancel')}
      />
      <View style={styles.sheet} accessibilityViewIsModal>
        <View style={styles.grabber} />
        <ScaledText style={styles.sheetTitle}>{text('Nouveau projet', 'New project')}</ScaledText>
        <ScaledText style={styles.sheetHint}>
          {text(
            'Un projet regroupe le brief, les générations et le montage.',
            'A project holds the brief, generations, and edit.',
          )}
        </ScaledText>
        <ScaledTextInput
          value={name}
          onChangeText={setName}
          placeholder={text('Nom du projet', 'Project name')}
          placeholderTextColor={theme.placeholder}
          accessibilityLabel={text('Nom du projet', 'Project name')}
          style={styles.sheetInput}
          keyboardAppearance={theme.scheme}
          autoFocus
          maxLength={80}
          returnKeyType="done"
          onSubmitEditing={() => void submit()}
        />
        {error ? (
          <View accessibilityRole="alert">
            <ScaledText style={styles.sheetError}>{error.title}</ScaledText>
            <ScaledText style={styles.sheetErrorDetail}>{error.message}</ScaledText>
          </View>
        ) : null}
        <View style={styles.sheetActions}>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              haptic('tap');
              onClose();
            }}
            style={styles.sheetCancel}
          >
            <ScaledText style={styles.sheetCancelLabel}>{text('Annuler', 'Cancel')}</ScaledText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !canCreate, busy }}
            disabled={!canCreate}
            onPress={() => {
              if (!canCreate) return;
              haptic('confirm');
              void submit();
            }}
            style={[styles.sheetCreate, !canCreate && styles.sheetCreateDisabled]}
          >
            {busy ? (
              <ActivityIndicator color={theme.background} />
            ) : (
              <ScaledText style={styles.sheetCreateLabel}>{text('Créer', 'Create')}</ScaledText>
            )}
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const useStyles = createThemedStyles((theme) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: theme.background,
    },
    list: {
      paddingHorizontal: 16,
      paddingBottom: 24,
      flexGrow: 1,
    },
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 10,
      marginBottom: 10,
      borderRadius: 20,
      backgroundColor: theme.surface,
    },
    cardPressed: {
      backgroundColor: theme.pressed,
    },
    poster: {
      width: 72,
      height: 72,
      borderRadius: 16,
    },
    cardCopy: {
      flex: 1,
      minWidth: 0,
      gap: 3,
      paddingRight: 6,
    },
    cardTop: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    cardTitle: {
      flex: 1,
      fontSize: 17,
      fontWeight: '600',
      color: theme.icon,
    },
    statusPill: {
      borderRadius: 999,
      backgroundColor: theme.tile,
      paddingHorizontal: 8,
      paddingVertical: 3,
    },
    statusFailed: {
      backgroundColor: 'rgba(220,38,38,0.12)',
    },
    statusText: {
      fontSize: 12,
      fontWeight: '600',
      color: theme.placeholder,
    },
    statusFailedText: {
      color: theme.error,
    },
    cardMeta: {
      fontSize: 13,
      color: theme.placeholder,
    },
    cardPrompt: {
      fontSize: 14,
      lineHeight: 19,
      color: theme.sidebarMuted,
    },
    empty: {
      flexGrow: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 28,
      paddingVertical: 48,
      gap: 10,
    },
    emptyCopy: {
      fontSize: 15,
      lineHeight: 21,
      color: theme.placeholder,
      textAlign: 'center',
    },
    primaryButton: {
      marginTop: 8,
      minHeight: 44,
      paddingHorizontal: 18,
      borderRadius: 14,
      backgroundColor: theme.icon,
      alignItems: 'center',
      justifyContent: 'center',
    },
    primaryLabel: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.background,
    },
    footer: {
      height: 8,
    },
    sheetRoot: {
      ...StyleSheet.absoluteFill,
      justifyContent: 'flex-end',
    },
    scrim: {
      ...StyleSheet.absoluteFill,
      backgroundColor: theme.scrim,
    },
    sheet: {
      margin: 12,
      padding: 18,
      borderRadius: 24,
      backgroundColor: theme.surface,
      gap: 12,
    },
    grabber: {
      alignSelf: 'center',
      width: 36,
      height: 5,
      borderRadius: 3,
      backgroundColor: theme.grabber,
      marginBottom: 4,
    },
    sheetTitle: {
      fontSize: 20,
      fontWeight: '700',
      color: theme.icon,
    },
    sheetHint: {
      fontSize: 15,
      lineHeight: 20,
      color: theme.placeholder,
    },
    sheetInput: {
      minHeight: 48,
      borderRadius: 14,
      backgroundColor: theme.tile,
      paddingHorizontal: 14,
      fontSize: 17,
      color: theme.icon,
    },
    banner: {
      marginHorizontal: 16,
      marginBottom: 10,
      paddingHorizontal: 14,
      paddingVertical: 12,
      borderRadius: 16,
      backgroundColor: theme.surface,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    bannerCopy: {
      flex: 1,
      minWidth: 0,
      gap: 2,
    },
    bannerTitle: {
      fontSize: 15,
      fontWeight: '600',
      color: theme.icon,
    },
    bannerMessage: {
      fontSize: 13,
      lineHeight: 18,
      color: theme.placeholder,
    },
    bannerAction: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.accent,
    },
    sheetError: {
      fontSize: 15,
      fontWeight: '600',
      color: theme.error,
    },
    sheetErrorDetail: {
      marginTop: 2,
      fontSize: 14,
      lineHeight: 19,
      color: theme.error,
    },
    sheetActions: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      gap: 10,
    },
    sheetCancel: {
      minHeight: 44,
      paddingHorizontal: 14,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sheetCancelLabel: {
      fontSize: 16,
      color: theme.icon,
    },
    sheetCreate: {
      minHeight: 44,
      minWidth: 92,
      paddingHorizontal: 16,
      borderRadius: 14,
      backgroundColor: theme.icon,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sheetCreateDisabled: {
      opacity: 0.35,
    },
    sheetCreateLabel: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.background,
    },
  }),
);
