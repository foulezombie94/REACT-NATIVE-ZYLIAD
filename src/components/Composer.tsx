import { BlurView } from 'expo-blur';
import React, { useMemo } from 'react';
import {
  LayoutAnimation,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  UIManager,
  View,
} from 'react-native';
import { usePreferences } from '../preferences';
import { theme } from '../theme';
import { GlassCircleButton } from './GlassCircleButton';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const METRICS = {
  screenInset: 14,
  pillHeight: 54,
  expandedCornerRadius: 28,
  expandedHorizontalPadding: 12,
  expandedTopPadding: 14,
  expandedBottomPadding: 10,
  controlSize: 36,
  plusHitSize: 36,
  iconSize: 18,
  plusIconSize: 20,
  rowSpacing: 8,
} as const;

const PALETTE = {
  chipEffort: '#9E9C99',
  voiceFill: '#1C1C1C',
  hairline: 'rgba(0,0,0,0.06)',
  shadow: 'rgba(0,0,0,0.10)',
  controlGlassFill: 'rgba(255,255,255,0.55)',
} as const;

export type ComposerProps = {
  text: string;
  onChangeText: (value: string) => void;
  focused: boolean;
  onFocus: () => void;
  onBlur: () => void;
  placeholder?: string;
  isConversationActive?: boolean;
  modelLabel?: string;
  onSend?: () => void;
  onPlus?: () => void;
  onMic?: () => void;
  onVoice?: () => void;
  onModel?: () => void;
};

export function Composer({
  text,
  onChangeText,
  focused,
  onFocus,
  onBlur,
  placeholder,
  isConversationActive = false,
  modelLabel,
  onSend,
  onPlus,
  onMic,
  onVoice,
  onModel,
}: ComposerProps) {
  const { text: t } = usePreferences();

  const hasText = text.trim().length > 0;
  const isExpanded = isConversationActive || focused || hasText;

  const resolvedPlaceholder = useMemo(() => {
    if (placeholder?.trim()) return placeholder;
    return isConversationActive
      ? t('Répondre à Zyliad', 'Reply to Zyliad')
      : t('Discuter avec Zyliad', 'Chat with Zyliad');
  }, [placeholder, isConversationActive, t]);

  const resolvedModelLabel = modelLabel?.trim() ? modelLabel.trim() : 'Zyliad';

  const shapeStyle = isExpanded ? styles.shapeExpanded : styles.shapePill;

  const notifyLayout = () => {
    LayoutAnimation.configureNext(LayoutAnimation.create(280, 'easeInEaseOut', 'opacity'));
  };

  const handleSend = () => {
    if (!hasText) return;
    onSend?.();
  };

  const surface = (
    <View style={[styles.surface, shapeStyle]}>
      {Platform.OS === 'ios' ? (
        <BlurView intensity={55} tint="systemChromeMaterial" style={StyleSheet.absoluteFill} />
      ) : null}
      <View style={[styles.surfaceFill, shapeStyle]} />
    </View>
  );

  return (
    <View style={styles.screenInset}>
      <Pressable
        onPress={() => {
          notifyLayout();
          onFocus();
        }}
        style={[
          styles.shell,
          shapeStyle,
          isExpanded ? styles.shellExpanded : styles.shellPill,
          {
            shadowRadius: isExpanded ? 20 : 18,
            shadowOffset: { width: 0, height: isExpanded ? 8 : 6 },
          },
        ]}
      >
        {surface}
        <View style={[styles.border, shapeStyle]} pointerEvents="none" />

        <View style={isExpanded ? styles.innerExpanded : styles.innerPill}>
          <View style={styles.row}>
            {!isExpanded ? <ComposerPlusButton filled={false} onPress={() => onPlus?.()} label={t('Ajouter', 'Add')} /> : null}

            <TextInput
              accessibilityLabel={resolvedPlaceholder}
              nativeID="composer-field"
              value={text}
              onChangeText={onChangeText}
              placeholder={resolvedPlaceholder}
              placeholderTextColor={theme.placeholder}
              style={[styles.field, isExpanded && styles.fieldExpanded]}
              multiline
              numberOfLines={isExpanded ? 6 : 1}
              onFocus={() => {
                notifyLayout();
                onFocus();
              }}
              onBlur={onBlur}
              returnKeyType="send"
              blurOnSubmit={false}
              onSubmitEditing={handleSend}
            />

            {!isExpanded ? (
              <>
                <ComposerMicButton onPress={() => onMic?.()} label={t('Dicter', 'Dictate')} />
                <ComposerTrailingButton
                  hasText={hasText}
                  onSend={handleSend}
                  onVoice={() => onVoice?.()}
                  sendLabel={t('Envoyer', 'Send')}
                  voiceLabel={t('Mode vocal', 'Voice mode')}
                />
              </>
            ) : null}
          </View>

          {isExpanded ? (
            <View style={styles.expandedRow}>
              <ComposerPlusButton filled onPress={() => onPlus?.()} label={t('Ajouter', 'Add')} />
              <ComposerModelChip label={resolvedModelLabel} onPress={() => onModel?.()} t={t} />
              <View style={styles.expandedSpacer} />
              <ComposerMicButton onPress={() => onMic?.()} label={t('Dicter', 'Dictate')} />
              <ComposerTrailingButton
                hasText={hasText}
                onSend={handleSend}
                onVoice={() => onVoice?.()}
                sendLabel={t('Envoyer', 'Send')}
                voiceLabel={t('Mode vocal', 'Voice mode')}
              />
            </View>
          ) : null}
        </View>
      </Pressable>
    </View>
  );
}

function ComposerPlusButton({
  filled,
  onPress,
  label,
}: {
  filled: boolean;
  onPress: () => void;
  label: string;
}) {
  if (filled) {
    return (
      <GlassCircleButton accessibilityLabel={label} onPress={onPress} style={styles.glassChip}>
        <Text style={styles.plusGlyph}>+</Text>
      </GlassCircleButton>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={styles.plusHit}
    >
      <Text style={styles.plusGlyph}>+</Text>
    </Pressable>
  );
}

function ComposerMicButton({ onPress, label }: { onPress: () => void; label: string }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.controlHit}>
      <MicIcon />
    </Pressable>
  );
}

function ComposerTrailingButton({
  hasText,
  onSend,
  onVoice,
  sendLabel,
  voiceLabel,
}: {
  hasText: boolean;
  onSend: () => void;
  onVoice: () => void;
  sendLabel: string;
  voiceLabel: string;
}) {
  if (hasText) {
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={sendLabel} onPress={onSend} style={styles.controlHit}>
        <View style={styles.sendCircle}>
          <Text style={styles.sendArrow}>↑</Text>
        </View>
      </Pressable>
    );
  }
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={voiceLabel} onPress={onVoice} style={styles.controlHit}>
      <View style={styles.voiceCircle}>
        <WaveformGlyph />
      </View>
    </Pressable>
  );
}

function ComposerModelChip({
  label,
  onPress,
  t,
}: {
  label: string;
  onPress: () => void;
  t: (french: string, english: string) => string;
}) {
  const parts = useMemo(() => parseModelLabel(label), [label]);
  const effortLabel = parts.effort ? localizeEffort(parts.effort, t) : null;
  const accessibility = t(
    `Modèle ${effortLabel ? `${parts.name} ${effortLabel}` : parts.name}`,
    `Model ${effortLabel ? `${parts.name} ${effortLabel}` : parts.name}`,
  );

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibility} onPress={onPress} style={styles.modelChip}>
      {Platform.OS === 'ios' ? (
        <BlurView intensity={40} tint="systemChromeMaterial" style={StyleSheet.absoluteFill} />
      ) : null}
      <View style={styles.modelChipFill} />
      <View style={styles.modelChipContent}>
        <Text style={styles.modelName}>{parts.name}</Text>
        {effortLabel ? <Text style={styles.modelEffort}>{effortLabel}</Text> : null}
      </View>
    </Pressable>
  );
}

function parseModelLabel(label: string): { name: string; effort: string | null } {
  const tokens = label.split(' ').filter(Boolean);
  const efforts = new Set(['Low', 'Medium', 'High', 'Max']);
  const last = tokens[tokens.length - 1];
  if (last && efforts.has(last) && tokens.length > 1) {
    return { name: tokens.slice(0, -1).join(' '), effort: last };
  }
  return { name: label, effort: null };
}

function localizeEffort(effort: string, t: (french: string, english: string) => string) {
  switch (effort) {
    case 'Low':
      return t('Faible', 'Low');
    case 'Medium':
      return t('Moyen', 'Medium');
    case 'High':
      return t('Élevé', 'High');
    case 'Max':
      return t('Max', 'Max');
    default:
      return effort;
  }
}

function MicIcon() {
  return (
    <View style={styles.micBody}>
      <View style={styles.micHead} />
      <View style={styles.micStem} />
      <View style={styles.micBase} />
    </View>
  );
}

function WaveformGlyph() {
  const heights = [7, 13, 18, 11, 8];
  return (
    <View style={styles.waveRow}>
      {heights.map((h, i) => (
        <View key={i} style={[styles.waveBar, { height: h }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screenInset: {
    paddingHorizontal: METRICS.screenInset,
    paddingBottom: 8,
  },
  shell: {
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.1,
  },
  shellPill: {
    minHeight: METRICS.pillHeight,
    justifyContent: 'center',
  },
  shellExpanded: {
    paddingTop: METRICS.expandedTopPadding,
    paddingBottom: METRICS.expandedBottomPadding,
    paddingHorizontal: METRICS.expandedHorizontalPadding,
  },
  shapePill: {
    borderRadius: METRICS.pillHeight / 2,
  },
  shapeExpanded: {
    borderRadius: METRICS.expandedCornerRadius,
  },
  surface: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
  },
  surfaceFill: {
    ...StyleSheet.absoluteFill,
    backgroundColor: theme.composerFill,
  },
  border: {
    ...StyleSheet.absoluteFill,
    borderWidth: 0.5,
    borderColor: PALETTE.hairline,
  },
  innerPill: {
    paddingLeft: 6,
    paddingRight: 8,
    justifyContent: 'center',
    minHeight: METRICS.pillHeight,
  },
  innerExpanded: {
    gap: 14,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  field: {
    flex: 1,
    fontSize: 17,
    color: theme.icon,
    paddingVertical: Platform.OS === 'ios' ? 10 : 8,
    paddingHorizontal: 2,
    maxHeight: 22,
  },
  fieldExpanded: {
    maxHeight: 140,
    paddingHorizontal: 8,
    paddingVertical: 0,
  },
  expandedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: METRICS.rowSpacing,
  },
  expandedSpacer: {
    flex: 1,
    minWidth: 8,
  },
  plusHit: {
    width: METRICS.plusHitSize,
    height: METRICS.plusHitSize,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusGlyph: {
    fontSize: METRICS.plusIconSize,
    fontWeight: '500',
    color: theme.icon,
    lineHeight: METRICS.plusIconSize + 2,
  },
  glassChip: {
    width: 44,
    height: 44,
  },
  controlHit: {
    width: METRICS.controlSize,
    height: METRICS.controlSize,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendCircle: {
    width: METRICS.controlSize,
    height: METRICS.controlSize,
    borderRadius: METRICS.controlSize / 2,
    backgroundColor: theme.send,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendArrow: {
    color: theme.white,
    fontSize: 16,
    fontWeight: '600',
    marginTop: -1,
  },
  voiceCircle: {
    width: METRICS.controlSize,
    height: METRICS.controlSize,
    borderRadius: METRICS.controlSize / 2,
    backgroundColor: PALETTE.voiceFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  waveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2.1,
  },
  waveBar: {
    width: 2.3,
    borderRadius: 1.15,
    backgroundColor: theme.white,
  },
  modelChip: {
    overflow: 'hidden',
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.55)',
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  modelChipFill: {
    ...StyleSheet.absoluteFill,
    backgroundColor: PALETTE.controlGlassFill,
  },
  modelChipContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  modelName: {
    fontSize: 14,
    fontWeight: '500',
    color: theme.icon,
  },
  modelEffort: {
    fontSize: 14,
    fontWeight: '400',
    color: PALETTE.chipEffort,
  },
  micBody: {
    width: 12,
    height: 16,
    alignItems: 'center',
  },
  micHead: {
    width: 8,
    height: 11,
    borderRadius: 4,
    borderWidth: 1.4,
    borderColor: theme.icon,
    backgroundColor: 'transparent',
  },
  micStem: {
    width: 1.4,
    height: 3,
    backgroundColor: theme.icon,
    marginTop: 1,
  },
  micBase: {
    width: 10,
    height: 1.4,
    borderRadius: 1,
    backgroundColor: theme.icon,
    marginTop: 1,
  },
});