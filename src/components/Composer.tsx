import React, { useEffect, useMemo, useRef } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
  type TextInputInstance,
} from 'react-native';
import { useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller';
import Animated, {
  Easing,
  interpolate,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { haptic } from '../haptics';
import { usePreferences } from '../preferences';
import { createThemedStyles, useTheme } from '../theme';
import { AppIcon } from './AppIcon';
import { GlassCircleButton } from './GlassCircleButton';
import { ScaledText, ScaledTextInput } from './ScaledText';

const INSET = 14;
const GAP_BELOW = 12;
const PILL_HEIGHT = 54;
const PILL_FIELD_HEIGHT = 38;
const LINE_HEIGHT = 24;
const ACTIONS_HEIGHT = 44;
const CONTROL_SIZE = 36;
const PADDING = { top: 14, side: 12, bottom: 10, betweenRows: 14 } as const;
const EXPANDED_CHROME = PADDING.top + PADDING.betweenRows + ACTIONS_HEIGHT + PADDING.bottom;

/** Room the screen keeps free for the resting composer. It grows over the content, not into it. */
export function composerRestingHeight(isConversationActive: boolean, textScale = 1): number {
  return (isConversationActive ? EXPANDED_CHROME + LINE_HEIGHT * textScale : PILL_HEIGHT) + GAP_BELOW;
}

export type ComposerProps = {
  text: string;
  onChangeText: (value: string) => void;
  onFocus?: () => void;
  isConversationActive?: boolean;
  modelLabel?: string;
  /** Receives how far the composer currently extends above its resting height. */
  growth: SharedValue<number>;
  onSend?: () => void;
  onPlus?: () => void;
  onMic?: () => void;
  onVoice?: () => void;
  onModel?: () => void;
};

/**
 * Opening and closing is one continuous transition on the UI thread, driven by the keyboard itself.
 * Both states share the same views, and focus is deliberately not React state: a render while the
 * keyboard starts moving makes iOS drop animation frames.
 */
export function Composer({
  text,
  onChangeText,
  onFocus,
  isConversationActive = false,
  modelLabel,
  growth,
  onSend,
  onPlus,
  onMic,
  onVoice,
  onModel,
}: ComposerProps) {
  const theme = useTheme();
  const styles = useStyles();
  const { text: t, textScale } = usePreferences();
  const lineHeight = LINE_HEIGHT * textScale;
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const inputRef = useRef<TextInputInstance>(null);
  // Leaves room for the header and keyboard on small phones; longer text scrolls inside the field.
  const maxFieldHeight = Math.min(Math.max(windowHeight * 0.22, 110), 220);
  const inputWidth = windowWidth - 2 * (INSET + PADDING.side);

  const hasText = text.trim().length > 0;
  const isEmpty = text.length === 0;
  const placeholder = isConversationActive
    ? t('Répondre à Zyliad', 'Reply to Zyliad')
    : t('Discuter avec Zyliad', 'Chat with Zyliad');

  const keyboard = useReanimatedKeyboardAnimation();
  /** Whether the keyboard on screen belongs to this field. */
  const ownsKeyboard = useSharedValue(0);
  /** Covers hardware keyboards, which never move the on-screen one. */
  const focusFade = useSharedValue(0);
  const active = useSharedValue(isConversationActive ? 1 : 0);
  const inputHeight = useSharedValue(lineHeight);

  useEffect(() => {
    active.set(withTiming(isConversationActive ? 1 : 0, { duration: 250 }));
  }, [active, isConversationActive]);

  const focus = useDerivedValue(() =>
    Math.max(ownsKeyboard.get() * keyboard.progress.get(), focusFade.get()),
  );
  const open = useDerivedValue(() => Math.max(focus.get(), active.get()));
  const expandedField = useDerivedValue(() =>
    interpolate(focus.get(), [0, 1], [lineHeight, Math.min(inputHeight.get(), maxFieldHeight)]),
  );
  const shellHeight = useDerivedValue(() =>
    interpolate(open.get(), [0, 1], [PILL_HEIGHT, EXPANDED_CHROME + expandedField.get()]),
  );

  const restingHeight = composerRestingHeight(isConversationActive, textScale) - GAP_BELOW;
  useAnimatedReaction(
    () => Math.max(shellHeight.get() - restingHeight, 0),
    (value) => growth.set(value),
  );

  const shellStyle = useAnimatedStyle(() => ({ height: shellHeight.get() }));
  const fieldStyle = useAnimatedStyle(() => ({
    top: interpolate(open.get(), [0, 1], [(PILL_HEIGHT - PILL_FIELD_HEIGHT) / 2, PADDING.top]),
    left: interpolate(open.get(), [0, 1], [46, PADDING.side]),
    right: interpolate(open.get(), [0, 1], [86, PADDING.side]),
    height: interpolate(open.get(), [0, 1], [PILL_FIELD_HEIGHT, expandedField.get()]),
  }));
  // Keeps the first line centered in the pill and at the top once expanded.
  const lineStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: interpolate(open.get(), [0, 1], [(PILL_FIELD_HEIGHT - lineHeight) / 2, 0]) }],
  }));
  const inputStyle = useAnimatedStyle(() => ({ opacity: focus.get() }));
  const previewStyle = useAnimatedStyle(() => ({ opacity: isEmpty ? 1 : 1 - focus.get() }));
  const actionsStyle = useAnimatedStyle(() => ({
    bottom: interpolate(open.get(), [0, 1], [(PILL_HEIGHT - ACTIONS_HEIGHT) / 2, PADDING.bottom]),
    paddingLeft: interpolate(open.get(), [0, 1], [4, PADDING.side]),
    paddingRight: interpolate(open.get(), [0, 1], [9, PADDING.side]),
  }));
  const plusStyle = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(open.get(), [0, 1], [CONTROL_SIZE / ACTIONS_HEIGHT, 1]) }],
  }));
  const chipStyle = useAnimatedStyle(() => ({
    opacity: interpolate(open.get(), [0.4, 1], [0, 1], 'clamp'),
  }));

  return (
    <View style={styles.screenInset}>
      <Animated.View style={[styles.shell, shellStyle]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => inputRef.current?.focus()} accessible={false} />

        <Animated.View style={[styles.actions, actionsStyle]} pointerEvents="box-none">
          <Animated.View style={plusStyle}>
            <GlassCircleButton accessibilityLabel={t('Ajouter', 'Add')} onPress={() => onPlus?.()}>
              <AppIcon name="add" size={24} color={theme.icon} />
            </GlassCircleButton>
          </Animated.View>
          <Animated.View style={chipStyle}>
            <ComposerModelChip label={modelLabel?.trim() || 'Zyliad'} onPress={() => onModel?.()} t={t} />
          </Animated.View>
          <View style={styles.spacer} pointerEvents="none" />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('Dicter', 'Dictate')}
            onPress={() => {
              if (!onMic) return;
              haptic('tap');
              onMic();
            }}
            style={styles.control}
          >
            <AppIcon name="mic-outline" size={20} color={theme.icon} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hasText ? t('Envoyer', 'Send') : t('Mode vocal', 'Voice mode')}
            onPress={() => {
              if (hasText) {
                if (!onSend) return;
                haptic('confirm');
                onSend();
                return;
              }
              if (!onVoice) return;
              haptic('tap');
              onVoice();
            }}
            style={[styles.control, hasText ? { backgroundColor: theme.sendFill } : styles.voice]}
          >
            <AppIcon
              name={hasText ? 'arrow-up' : 'waveform'}
              size={18}
              color={hasText ? theme.sendIcon : theme.voiceIcon}
            />
          </Pressable>
        </Animated.View>

        {/* box-none: while the input is invisible, taps reach the Pressable behind, which focuses it. */}
        <Animated.View style={[styles.field, fieldStyle]} pointerEvents="box-none">
          <Animated.View style={lineStyle} pointerEvents="box-none">
            <Animated.View style={inputStyle} pointerEvents="box-none">
              <ScaledTextInput
                ref={inputRef}
                accessibilityLabel={placeholder}
                value={text}
                onChangeText={onChangeText}
                // A fixed width: the text never re-wraps while the field around it animates.
                style={[styles.input, { width: inputWidth, maxHeight: maxFieldHeight, minHeight: lineHeight }]}
                onLayout={(event) => inputHeight.set(Math.max(event.nativeEvent.layout.height, lineHeight))}
                multiline
                onFocus={() => {
                  ownsKeyboard.set(1);
                  focusFade.set(withTiming(1, { duration: 250, easing: Easing.out(Easing.cubic) }));
                  onFocus?.();
                }}
                onBlur={() => focusFade.set(withTiming(0, { duration: 160, easing: Easing.out(Easing.quad) }))}
                keyboardAppearance={theme.scheme}
                submitBehavior="newline"
              />
            </Animated.View>
            {/* A multiline TextInput can't ellipsize, so one-line text goes through here. */}
            <Animated.View
              style={[styles.preview, previewStyle]}
              pointerEvents="none"
              aria-hidden
              importantForAccessibility="no-hide-descendants"
            >
              <ScaledText
                style={[styles.previewText, isEmpty && styles.placeholderText]}
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                {isEmpty ? placeholder : text.trim().replace(/\s+/g, ' ')}
              </ScaledText>
            </Animated.View>
          </Animated.View>
        </Animated.View>
      </Animated.View>
    </View>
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
  const styles = useStyles();
  const parts = useMemo(() => parseModelLabel(label), [label]);
  const effortLabel = parts.effort ? localizeEffort(parts.effort, t) : null;
  const fullName = effortLabel ? `${parts.name} ${effortLabel}` : parts.name;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t(`Modèle ${fullName}`, `Model ${fullName}`)}
      onPress={() => {
        haptic('tap');
        onPress();
      }}
      style={styles.modelChip}
    >
      <ScaledText style={styles.modelName}>{parts.name}</ScaledText>
      {effortLabel ? <ScaledText style={styles.modelEffort}>{effortLabel}</ScaledText> : null}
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

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  screenInset: {
    paddingHorizontal: INSET,
    paddingBottom: GAP_BELOW,
  },
  shell: {
    borderRadius: PILL_HEIGHT / 2,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.hairline,
    backgroundColor: theme.surface,
    boxShadow: `0px 4px 16px ${theme.composerShadow}`,
  },
  actions: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: ACTIONS_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  spacer: {
    flex: 1,
  },
  control: {
    width: CONTROL_SIZE,
    height: CONTROL_SIZE,
    borderRadius: CONTROL_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  voice: {
    backgroundColor: theme.voiceFill,
  },
  field: {
    position: 'absolute',
    overflow: 'hidden',
  },
  input: {
    fontSize: 17,
    lineHeight: 22,
    color: theme.icon,
    minHeight: LINE_HEIGHT,
    paddingTop: 0,
    paddingBottom: 0,
    paddingHorizontal: 8,
    textAlignVertical: 'top',
    // Browsers don't auto-grow a textarea; iOS and Android do it natively.
    ...Platform.select({ web: { fieldSizing: 'content', outlineStyle: 'none' } as object, default: {} }),
  },
  preview: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 8,
  },
  previewText: {
    fontSize: 17,
    lineHeight: 22,
    color: theme.icon,
  },
  placeholderText: {
    color: theme.placeholder,
  },
  modelChip: {
    height: ACTIONS_HEIGHT,
    marginLeft: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    borderRadius: ACTIONS_HEIGHT / 2,
    backgroundColor: theme.chipFill,
  },
  modelName: {
    fontSize: 14,
    fontWeight: '500',
    color: theme.icon,
  },
  modelEffort: {
    fontSize: 14,
    color: theme.placeholder,
  },
}));
