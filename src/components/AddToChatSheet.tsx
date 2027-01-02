import { ScaledText } from './ScaledText';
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
import { usePreferences } from '../preferences';
import { brand, createThemedStyles, useTheme } from '../theme';
import { AppIcon, type AppIconName } from './AppIcon';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

type AddToChatSheetProps = {
  onClose: () => void;
};

type Page = 'root' | 'style';

type ChatStyle = 'normal' | 'learning' | 'concise' | 'explanatory' | 'formal';

const STYLE_OPTIONS: ChatStyle[] = ['normal', 'learning', 'concise', 'explanatory', 'formal'];

const TOGGLE_BLUE = '#3380F5';

/**
 * Popup above the composer. It fills its parent, whose bottom edge is the top of the composer, so it
 * follows the composer when that grows or moves with the keyboard.
 */
export function AddToChatSheet({ onClose }: AddToChatSheetProps) {
  const theme = useTheme();
  const styles = useStyles();
  const { text: t } = usePreferences();
  const [page, setPage] = useState<Page>('root');
  const [webSearchOn, setWebSearchOn] = useState(true);
  const [style, setStyle] = useState<ChatStyle>('normal');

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

  const close = useCallback(() => {
    Animated.timing(progress, {
      toValue: 0,
      duration: 120,
      easing: Easing.in(Easing.quad),
      useNativeDriver: true,
    }).start(onClose);
  }, [onClose, progress]);

  const back = useCallback(() => {
    if (page === 'style') {
      LayoutAnimation.configureNext(LayoutAnimation.create(220, 'easeInEaseOut', 'opacity'));
      setPage('root');
    } else {
      close();
    }
  }, [close, page]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      back();
      return true;
    });
    return () => sub.remove();
  }, [back]);

  const pickStyle = (option: ChatStyle) => {
    setStyle(option);
    animate();
    setPage('root');
  };

  const onAttachmentPress = close;

  return (
    <View style={styles.overlay}>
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
        <ScrollView bounces={false} showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
            {page === 'style' ? (
              <View style={styles.header}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('Retour', 'Back')}
                  onPress={back}
                  style={styles.headerButton}
                >
                  <AppIcon name="chevron-back" size={20} color={theme.icon} />
                </Pressable>
                <ScaledText style={styles.headerTitle}>{t('Choisir un style', 'Choose style')}</ScaledText>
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
                      onValueChange={setWebSearchOn}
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
                      animate();
                      setPage('style');
                    }}
                    style={styles.cardRow}
                  >
                    <RowIcon glyph="leaf" />
                    <ScaledText style={styles.rowLabel}>{t('Choisir un style', 'Choose style')}</ScaledText>
                    <View style={styles.rowSpacer} />
                    <ScaledText style={styles.rowValue}>{styleTitle(style, t)}</ScaledText>
                    <AppIcon name="chevron-forward" size={16} color={theme.placeholder} />
                  </Pressable>
                </View>
              </View>
            ) : (
              <View style={styles.stylePage}>
                {STYLE_OPTIONS.map((option, index) => (
                  <View key={option}>
                    <Pressable accessibilityRole="button" onPress={() => pickStyle(option)} style={styles.styleRow}>
                      <View style={styles.styleCopy}>
                        <ScaledText style={styles.styleTitle}>{styleTitle(option, t)}</ScaledText>
                        <ScaledText style={styles.styleSubtitle}>{styleSubtitle(option, t)}</ScaledText>
                      </View>
                      {style === option ? <AppIcon name="checkmark" size={18} color={TOGGLE_BLUE} /> : null}
                    </Pressable>
                    {index < STYLE_OPTIONS.length - 1 ? <View style={styles.styleDivider} /> : null}
                  </View>
                ))}
              </View>
            )}
        </ScrollView>
      </Animated.View>
    </View>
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
    <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress} style={styles.tile}>
      <RowIcon glyph={glyph} large />
      <ScaledText style={styles.tileTitle}>{title}</ScaledText>
    </Pressable>
  );
}

const ROW_ICONS: Record<'camera' | 'photo' | 'doc' | 'globe' | 'leaf', AppIconName> = {
  camera: 'camera-outline',
  photo: 'images-outline',
  doc: 'document-outline',
  globe: 'globe-outline',
  leaf: 'leaf-outline',
};

function RowIcon({ glyph, large }: { glyph: 'camera' | 'photo' | 'doc' | 'globe' | 'leaf'; large?: boolean }) {
  const theme = useTheme();
  const styles = useStyles();
  return (
    <View style={[styles.rowIconSlot, large && styles.rowIconSlotLarge]}>
      <AppIcon name={ROW_ICONS[glyph]} size={large ? 24 : 20} color={theme.icon} />
    </View>
  );
}

function styleTitle(style: ChatStyle, t: (french: string, english: string) => string) {
  switch (style) {
    case 'normal':
      return t('Normal', 'Normal');
    case 'learning':
      return t('Apprentissage', 'Learning');
    case 'concise':
      return t('Concis', 'Concise');
    case 'explanatory':
      return t('Explicatif', 'Explanatory');
    case 'formal':
      return t('Formel', 'Formal');
  }
}

function styleSubtitle(style: ChatStyle, t: (french: string, english: string) => string) {
  switch (style) {
    case 'normal':
      return t('Réponses par défaut de Zyliad AI', 'Default responses from Zyliad AI');
    case 'learning':
      return t(
        'Réponses patientes et pédagogiques qui construisent la compréhension',
        'Patient, educational responses that build understanding',
      );
    case 'concise':
      return t('Réponses plus courtes et plus de messages', 'Shorter responses & more messages');
    case 'explanatory':
      return t('Réponses pédagogiques pour apprendre', 'Educational responses for learning');
    case 'formal':
      return t('Réponses claires et bien structurées', 'Clear and well-structured responses');
  }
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
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: theme.hairline,
    marginLeft: 54,
  },
  stylePage: {
    borderRadius: 18,
    backgroundColor: theme.surface,
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
  styleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 4,
    paddingVertical: 12,
    gap: 8,
  },
  styleCopy: {
    flex: 1,
    gap: 3,
  },
  styleTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: theme.icon,
  },
  styleSubtitle: {
    fontSize: 14,
    color: theme.placeholder,
  },
  styleDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: theme.hairline,
  },
}));