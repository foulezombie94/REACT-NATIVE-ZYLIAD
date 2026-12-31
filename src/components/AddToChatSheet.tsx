import React, { useState } from 'react';
import {
  LayoutAnimation,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  UIManager,
  View,
} from 'react-native';
import { usePreferences } from '../preferences';
import { theme } from '../theme';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

type AddToChatSheetProps = {
  onClose: () => void;
};

type Page = 'root' | 'style';

type ChatStyle = 'normal' | 'learning' | 'concise' | 'explanatory' | 'formal';

const STYLE_OPTIONS: ChatStyle[] = ['normal', 'learning', 'concise', 'explanatory', 'formal'];

const SHEET_BG = '#F9F9F8';
const TILE_BG = '#ECEBE9';
const TOGGLE_BLUE = '#3380F5';

export function AddToChatSheet({ onClose }: AddToChatSheetProps) {
  const { text: t } = usePreferences();
  const [page, setPage] = useState<Page>('root');
  const [webSearchOn, setWebSearchOn] = useState(true);
  const [style, setStyle] = useState<ChatStyle>('normal');

  const animate = () => {
    LayoutAnimation.configureNext(LayoutAnimation.create(220, 'easeInEaseOut', 'opacity'));
  };

  const headerLeadingAction = () => {
    if (page === 'style') {
      animate();
      setPage('root');
    } else {
      onClose();
    }
  };

  const pickStyle = (option: ChatStyle) => {
    setStyle(option);
    animate();
    setPage('root');
  };

  const onAttachmentPress = () => {
    onClose();
  };

  return (
    <Modal transparent animationType="slide" visible onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={styles.dim} onPress={onClose} accessibilityRole="button" accessibilityLabel={t('Fermer', 'Close')} />

        <View style={styles.sheet}>
          <View style={styles.grabber} />

          <View style={styles.header}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={page === 'root' ? t('Fermer', 'Close') : t('Retour', 'Back')}
              onPress={headerLeadingAction}
              style={styles.headerButton}
            >
              <Text style={styles.headerButtonGlyph}>{page === 'root' ? '✕' : '‹'}</Text>
            </Pressable>
            <Text style={styles.headerTitle}>
              {page === 'root' ? t('Ajouter à la discussion', 'Add to Chat') : t('Choisir un style', 'Choose style')}
            </Text>
          </View>

          <View style={styles.content}>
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
                    <Text style={styles.rowLabel}>{t('Recherche web', 'Web search')}</Text>
                    <View style={styles.rowSpacer} />
                    <Switch
                      accessibilityLabel={t('Recherche web', 'Web search')}
                      value={webSearchOn}
                      onValueChange={setWebSearchOn}
                      trackColor={{ false: '#D1D0CE', true: TOGGLE_BLUE }}
                      thumbColor={theme.white}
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
                    <Text style={styles.rowLabel}>{t('Choisir un style', 'Choose style')}</Text>
                    <View style={styles.rowSpacer} />
                    <Text style={styles.rowValue}>{styleTitle(style, t)}</Text>
                    <Text style={styles.chevron}>›</Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <View style={styles.stylePage}>
                {STYLE_OPTIONS.map((option, index) => (
                  <View key={option}>
                    <Pressable accessibilityRole="button" onPress={() => pickStyle(option)} style={styles.styleRow}>
                      <View style={styles.styleCopy}>
                        <Text style={styles.styleTitle}>{styleTitle(option, t)}</Text>
                        <Text style={styles.styleSubtitle}>{styleSubtitle(option, t)}</Text>
                      </View>
                      {style === option ? <Text style={styles.check}>✓</Text> : null}
                    </Pressable>
                    {index < STYLE_OPTIONS.length - 1 ? <View style={styles.styleDivider} /> : null}
                  </View>
                ))}
              </View>
            )}
          </View>
        </View>
      </View>
    </Modal>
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
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress} style={styles.tile}>
      <RowIcon glyph={glyph} large />
      <Text style={styles.tileTitle}>{title}</Text>
    </Pressable>
  );
}

function RowIcon({ glyph, large }: { glyph: 'camera' | 'photo' | 'doc' | 'globe' | 'leaf'; large?: boolean }) {
  const size = large ? 22 : 17;
  return (
    <View style={[styles.rowIconSlot, large && styles.rowIconSlotLarge]}>
      {glyph === 'camera' ? <CameraGlyph size={size} /> : null}
      {glyph === 'photo' ? <PhotoGlyph size={size} /> : null}
      {glyph === 'doc' ? <DocGlyph size={size} /> : null}
      {glyph === 'globe' ? <GlobeGlyph size={size} /> : null}
      {glyph === 'leaf' ? <LeafGlyph size={size} /> : null}
    </View>
  );
}

function CameraGlyph({ size }: { size: number }) {
  return (
    <View style={{ width: size + 4, height: size + 2, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: size + 2,
          height: size * 0.72,
          borderRadius: 3,
          borderWidth: 1.5,
          borderColor: theme.icon,
        }}
      />
      <View
        style={{
          position: 'absolute',
          top: size * 0.18,
          width: size * 0.35,
          height: size * 0.22,
          borderRadius: 2,
          borderWidth: 1.5,
          borderColor: theme.icon,
        }}
      />
    </View>
  );
}

function PhotoGlyph({ size }: { size: number }) {
  return (
    <View
      style={{
        width: size + 2,
        height: size,
        borderRadius: 3,
        borderWidth: 1.5,
        borderColor: theme.icon,
        overflow: 'hidden',
      }}
    >
      <View
        style={{
          position: 'absolute',
          bottom: -2,
          left: -2,
          width: size * 0.55,
          height: size * 0.55,
          borderRadius: size,
          backgroundColor: theme.icon,
          opacity: 0.85,
        }}
      />
      <View
        style={{
          position: 'absolute',
          top: 3,
          right: 4,
          width: size * 0.2,
          height: size * 0.2,
          borderRadius: size,
          backgroundColor: theme.icon,
        }}
      />
    </View>
  );
}

function DocGlyph({ size }: { size: number }) {
  return (
    <View style={{ width: size * 0.75, height: size + 2, borderWidth: 1.5, borderColor: theme.icon, borderRadius: 2 }}>
      <View style={{ marginTop: size * 0.28, marginHorizontal: 4, height: 1.5, backgroundColor: theme.icon }} />
      <View style={{ marginTop: 3, marginHorizontal: 4, height: 1.5, backgroundColor: theme.icon, opacity: 0.7 }} />
    </View>
  );
}

function GlobeGlyph({ size }: { size: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 1.4,
        borderColor: theme.icon,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View style={{ width: 1.2, height: size * 0.65, backgroundColor: theme.icon }} />
      <View
        style={{
          position: 'absolute',
          width: size * 0.55,
          height: size * 0.32,
          borderRadius: size,
          borderWidth: 1.2,
          borderColor: theme.icon,
        }}
      />
    </View>
  );
}

function LeafGlyph({ size }: { size: number }) {
  return (
    <View
      style={{
        width: size * 0.72,
        height: size,
        borderTopLeftRadius: size,
        borderTopRightRadius: size,
        borderBottomLeftRadius: 2,
        borderBottomRightRadius: size * 0.55,
        borderWidth: 1.4,
        borderColor: theme.icon,
        transform: [{ rotate: '-28deg' }],
      }}
    />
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

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  dim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.28)',
  },
  sheet: {
    backgroundColor: SHEET_BG,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingBottom: Platform.select({ ios: 28, default: 20 }),
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: -4 },
    elevation: 16,
  },
  grabber: {
    alignSelf: 'center',
    width: 36,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(0,0,0,0.18)',
    marginTop: 8,
    marginBottom: 6,
  },
  header: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  headerButton: {
    position: 'absolute',
    left: 16,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.white,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    zIndex: 1,
  },
  headerButtonGlyph: {
    fontSize: 15,
    fontWeight: '600',
    color: theme.icon,
    marginTop: -1,
  },
  headerTitle: {
    textAlign: 'center',
    fontSize: 17,
    fontWeight: '600',
    color: theme.icon,
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 18,
  },
  rootPage: {
    gap: 14,
  },
  tilesRow: {
    flexDirection: 'row',
    gap: 10,
  },
  tile: {
    flex: 1,
    height: 92,
    borderRadius: 18,
    backgroundColor: TILE_BG,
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
    backgroundColor: theme.white,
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
  rowValue: {
    fontSize: 17,
    color: theme.placeholder,
  },
  chevron: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.placeholder,
    marginLeft: 4,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: theme.hairline,
    marginLeft: 54,
  },
  stylePage: {
    borderRadius: 18,
    backgroundColor: theme.white,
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
  check: {
    fontSize: 15,
    fontWeight: '600',
    color: TOGGLE_BLUE,
    marginTop: 2,
  },
  styleDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: theme.hairline,
  },
});