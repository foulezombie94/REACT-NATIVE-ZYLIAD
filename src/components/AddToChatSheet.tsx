import { ScaledText, ScaledTextInput } from './ScaledText';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Animated,
  BackHandler,
  Easing,
  LayoutAnimation,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  UIManager,
  View,
} from 'react-native';
import { useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller';
import Reanimated, { useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { classifyError, errorMessage, errorTitle } from '../api/errors';
import { useSession } from '../api/session';
import { createProject, refreshProjects, useConversation } from '../chat/conversation';
import { statusLabel } from '../data/sidebar';
import { haptic } from '../haptics';
import { usePreferences } from '../preferences';
import { brand, createThemedStyles, useTheme } from '../theme';
import type { ZyliadProject } from '../types';
import { AppIcon, type AppIconName } from './AppIcon';
import { tabBarHeight } from './TabBar';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

type AddToChatSheetProps = {
  onClose: () => void;
};

type Page = 'root' | 'projects' | 'create';

const TOGGLE_BLUE = '#3380F5';

/**
 * Popup above the composer. It fills its parent, whose bottom edge is the top of the composer, so it
 * follows the composer when that grows or moves with the keyboard.
 */
export function AddToChatSheet({ onClose }: AddToChatSheetProps) {
  const theme = useTheme();
  const styles = useStyles();
  const { text: t, language } = usePreferences();
  const session = useSession();
  const conversation = useConversation();
  const insets = useSafeAreaInsets();
  const barHeight = tabBarHeight(insets.bottom);
  const keyboard = useReanimatedKeyboardAnimation();
  const [page, setPage] = useState<Page>('root');
  const [webSearchOn, setWebSearchOn] = useState(true);
  const [selectedProject, setSelectedProject] = useState<ZyliadProject | null>(null);
  const [projectName, setProjectName] = useState('');
  const [createIssue, setCreateIssue] = useState<ReturnType<typeof classifyError> | null>(null);

  const animate = () => {
    LayoutAnimation.configureNext(LayoutAnimation.create(220, 'easeInEaseOut', 'opacity'));
  };

  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.spring(progress, {
      toValue: 1,
      useNativeDriver: true,
      damping: 22,
      stiffness: 320,
      mass: 0.8,
    }).start();
  }, [progress]);

  const overlayLift = useAnimatedStyle(() => ({
    paddingBottom: 10 + Math.max(-keyboard.height.get() - barHeight, 0),
  }));

  const close = useCallback(() => {
    Animated.timing(progress, {
      toValue: 0,
      duration: 120,
      easing: Easing.in(Easing.quad),
      useNativeDriver: true,
    }).start(onClose);
  }, [onClose, progress]);

  const back = useCallback(() => {
    if (page === 'create') {
      animate();
      setPage('projects');
      return;
    }
    if (page === 'projects') {
      animate();
      setPage('root');
      return;
    }
    close();
  }, [close, page]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      back();
      return true;
    });
    return () => sub.remove();
  }, [back]);

  useEffect(() => {
    if (page === 'root') return;
    const text = (french: string, english: string) => (language === 'fr' ? french : english);
    void refreshProjects(text, session.isSignedIn);
  }, [language, page, session.isSignedIn]);

  const onAttachmentPress = close;

  const openProjects = () => {
    animate();
    setPage('projects');
  };

  const pickProject = (project: ZyliadProject) => {
    setSelectedProject(project);
    animate();
    setPage('root');
  };

  const submitProject = () => {
    setCreateIssue(null);
    void createProject(projectName, t)
      .then((project) => {
        setProjectName('');
        setCreateIssue(null);
        pickProject(project);
      })
      .catch((error) => {
        setCreateIssue(classifyError(error));
      });
  };

  const headerTitle =
    page === 'create' ? t('Nouveau projet', 'New project') : t('Ajouter un projet', 'Add a project');

  return (
    <Reanimated.View style={[styles.overlay, overlayLift]}>
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={close}
        accessibilityRole="button"
        accessibilityLabel={t('Fermer', 'Close')}
      />
      <Animated.View
        style={[
          styles.popup,
          {
            opacity: progress,
            transform: [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }],
          },
        ]}
      >
        <ScrollView
          bounces={false}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
        >
          {page !== 'root' ? (
            <View style={styles.header}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('Retour', 'Back')}
                onPress={() => {
                  haptic('tap');
                  back();
                }}
                style={styles.headerButton}
              >
                <AppIcon name="chevron-back" size={20} color={theme.icon} />
              </Pressable>
              <ScaledText style={styles.headerTitle}>{headerTitle}</ScaledText>
            </View>
          ) : null}

          {page === 'root' ? (
            <View style={styles.rootPage}>
              <View style={styles.tilesRow}>
                <AttachmentTile title={t('Caméra', 'Camera')} glyph="camera" onPress={onAttachmentPress} />
                <AttachmentTile title={t('Photos', 'Photos')} glyph="photo" onPress={onAttachmentPress} />
                <AttachmentTile title={t('Fichiers', 'Files')} glyph="doc" onPress={onAttachmentPress} />
              </View>

              <View style={styles.card}>
                <View style={styles.cardRow}>
                  <RowIcon glyph="globe" />
                  <ScaledText style={styles.rowLabel}>{t('Recherche web', 'Web search')}</ScaledText>
                  <View style={styles.rowSpacer} />
                  <Switch
                    accessibilityLabel={t('Recherche web', 'Web search')}
                    value={webSearchOn}
                    onValueChange={(next) => {
                      if (Platform.OS !== 'ios') haptic(next ? 'toggleOn' : 'toggleOff');
                      setWebSearchOn(next);
                    }}
                    trackColor={{ false: theme.toggleOff, true: TOGGLE_BLUE }}
                    thumbColor={brand.white}
                    // iOS switches default to the top of the row.
                    style={styles.switch}
                  />
                </View>

                <View style={styles.divider} />

                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    haptic('tap');
                    openProjects();
                  }}
                  style={styles.cardRow}
                >
                  <RowIcon glyph="folder" />
                  <ScaledText style={styles.rowLabel}>{t('Ajouter un projet', 'Add a project')}</ScaledText>
                  <View style={styles.rowSpacer} />
                  {selectedProject ? (
                    <ScaledText style={styles.rowValue} numberOfLines={1}>
                      {selectedProject.title}
                    </ScaledText>
                  ) : null}
                  <AppIcon name="chevron-forward" size={16} color={theme.placeholder} />
                </Pressable>
              </View>
            </View>
          ) : null}

          {page === 'projects' ? (
            <View style={styles.projectPage}>
              {!session.isSignedIn ? (
                <ScaledText style={styles.status}>
                  {t(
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
                      animate();
                      setPage('create');
                    }}
                    style={styles.projectRow}
                  >
                    <View style={styles.newProjectIcon}>
                      <AppIcon name="add" size={18} color={theme.icon} />
                    </View>
                    <ScaledText style={styles.projectTitle}>{t('Nouveau projet', 'New project')}</ScaledText>
                  </Pressable>
                  {conversation.projects.length > 0 ? <View style={styles.styleDivider} /> : null}
                  {conversation.isLoadingProjects && conversation.projects.length === 0 ? (
                    <ScaledText style={styles.status}>
                      {t('Chargement des projets…', 'Loading projects…')}
                    </ScaledText>
                  ) : null}
                  {conversation.projectsIssue && conversation.projects.length === 0 ? (
                    <View>
                      <ScaledText style={styles.status}>
                        {errorTitle(conversation.projectsIssue.kind, 'projects', t)}
                      </ScaledText>
                      <ScaledText style={styles.status}>
                        {errorMessage(conversation.projectsIssue, 'projects', t)}
                      </ScaledText>
                    </View>
                  ) : null}
                  {conversation.projects.map((project, index) => (
                    <View key={project.id}>
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => {
                          haptic('select');
                          pickProject(project);
                        }}
                        style={styles.projectRow}
                      >
                        <View style={styles.projectCopy}>
                          <ScaledText style={styles.projectTitle}>{project.title}</ScaledText>
                          <ScaledText style={styles.projectStatus}>
                            {statusLabel(project.status, t)}
                          </ScaledText>
                        </View>
                        {selectedProject?.id === project.id ? (
                          <AppIcon name="checkmark" size={18} color={TOGGLE_BLUE} />
                        ) : null}
                      </Pressable>
                      {index < conversation.projects.length - 1 ? <View style={styles.styleDivider} /> : null}
                    </View>
                  ))}
                  {!conversation.isLoadingProjects &&
                  !conversation.projectsIssue &&
                  conversation.projects.length === 0 ? (
                    <ScaledText style={styles.status}>
                      {t('Aucun projet pour le moment.', 'No projects yet.')}
                    </ScaledText>
                  ) : null}
                </>
              )}
            </View>
          ) : null}

          {page === 'create' ? (
            <View style={styles.createPage}>
              <ScaledTextInput
                value={projectName}
                onChangeText={setProjectName}
                placeholder={t('Nom du projet', 'Project name')}
                placeholderTextColor={theme.placeholder}
                accessibilityLabel={t('Nom du projet', 'Project name')}
                style={styles.nameInput}
                keyboardAppearance={theme.scheme}
                autoFocus
                maxLength={80}
                returnKeyType="done"
                onSubmitEditing={submitProject}
              />
              {createIssue ? (
                <View accessibilityRole="alert">
                  <ScaledText style={styles.status}>
                    {errorTitle(createIssue.kind, 'createProject', t)}
                  </ScaledText>
                  <ScaledText style={styles.status}>
                    {errorMessage(createIssue, 'createProject', t)}
                  </ScaledText>
                </View>
              ) : null}
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: projectName.trim().length === 0 }}
                disabled={projectName.trim().length === 0}
                onPress={() => {
                  if (projectName.trim().length === 0) return;
                  haptic('confirm');
                  submitProject();
                }}
                style={[styles.createButton, projectName.trim().length === 0 && styles.createButtonDisabled]}
              >
                <ScaledText style={styles.createButtonLabel}>{t('Créer', 'Create')}</ScaledText>
              </Pressable>
            </View>
          ) : null}
        </ScrollView>
      </Animated.View>
    </Reanimated.View>
  );
}

function AttachmentTile({
  title,
  glyph,
  onPress,
}: {
  title: string;
  glyph: 'camera' | 'photo' | 'doc';
  onPress: () => void;
}) {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={() => {
        haptic('tap');
        onPress();
      }}
      style={styles.tile}
    >
      <RowIcon glyph={glyph} large />
      <ScaledText style={styles.tileTitle}>{title}</ScaledText>
    </Pressable>
  );
}

const ROW_ICONS: Record<'camera' | 'photo' | 'doc' | 'globe' | 'folder', AppIconName> = {
  camera: 'camera-outline',
  photo: 'images-outline',
  doc: 'document-outline',
  globe: 'globe-outline',
  folder: 'folder-outline',
};

function RowIcon({
  glyph,
  large,
}: {
  glyph: 'camera' | 'photo' | 'doc' | 'globe' | 'folder';
  large?: boolean;
}) {
  const theme = useTheme();
  const styles = useStyles();
  return (
    <View style={[styles.rowIconSlot, large && styles.rowIconSlotLarge]}>
      <AppIcon name={ROW_ICONS[glyph]} size={large ? 24 : 20} color={theme.icon} />
    </View>
  );
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'flex-end',
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 10,
  },
  popup: {
    alignSelf: 'flex-start',
    width: '100%',
    maxWidth: 420,
    maxHeight: '100%',
    borderRadius: 26,
    backgroundColor: theme.sheet,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.hairline,
    boxShadow: '0px 10px 32px rgba(0,0,0,0.18)',
    transformOrigin: 'bottom left',
  },
  header: {
    minHeight: 36,
    justifyContent: 'center',
    marginBottom: 10,
  },
  headerButton: {
    position: 'absolute',
    left: 0,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.neutralFill,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  headerTitle: {
    textAlign: 'center',
    fontSize: 17,
    fontWeight: '600',
    color: theme.icon,
  },
  content: {
    padding: 12,
  },
  rootPage: {
    gap: 10,
  },
  tilesRow: {
    flexDirection: 'row',
    gap: 10,
  },
  tile: {
    flex: 1,
    height: 92,
    borderRadius: 18,
    backgroundColor: theme.tile,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  tileTitle: {
    fontSize: 15,
    fontWeight: '500',
    color: theme.icon,
  },
  card: {
    borderRadius: 18,
    backgroundColor: theme.surface,
    overflow: 'hidden',
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    paddingHorizontal: 14,
    gap: 12,
  },
  rowIconSlot: {
    width: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowIconSlotLarge: {
    width: 'auto',
  },
  rowLabel: {
    fontSize: 17,
    color: theme.icon,
    flexShrink: 1,
  },
  rowSpacer: {
    flex: 1,
  },
  switch: {
    alignSelf: 'center',
  },
  rowValue: {
    fontSize: 17,
    color: theme.placeholder,
    maxWidth: 120,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: theme.hairline,
    marginLeft: 54,
  },
  projectPage: {
    borderRadius: 18,
    backgroundColor: theme.surface,
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
  projectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 12,
    gap: 10,
  },
  newProjectIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: theme.neutralFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  projectCopy: {
    flex: 1,
    gap: 3,
  },
  projectTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: '600',
    color: theme.icon,
  },
  projectStatus: {
    fontSize: 14,
    color: theme.placeholder,
  },
  styleDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: theme.hairline,
    marginLeft: 10,
  },
  status: {
    fontSize: 15,
    color: theme.placeholder,
    paddingHorizontal: 12,
    paddingVertical: 14,
  },
  createPage: {
    gap: 12,
  },
  nameInput: {
    minHeight: 52,
    borderRadius: 16,
    backgroundColor: theme.surface,
    paddingHorizontal: 14,
    fontSize: 17,
    color: theme.icon,
  },
  createButton: {
    minHeight: 48,
    borderRadius: 16,
    backgroundColor: theme.icon,
    alignItems: 'center',
    justifyContent: 'center',
  },
  createButtonDisabled: {
    opacity: 0.35,
  },
  createButtonLabel: {
    fontSize: 17,
    fontWeight: '600',
    color: theme.background,
  },
}));
