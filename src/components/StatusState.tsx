import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { haptic } from '../haptics';
import { createThemedStyles } from '../theme';
import { ScaledText } from './ScaledText';

type Props = {
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  compact?: boolean;
};

/** Text-only empty or error state. No decorative icon. */
export function StatusState({ title, message, actionLabel, onAction, compact = false }: Props) {
  const styles = useStyles();
  return (
    <View style={[styles.root, compact && styles.compact]}>
      <ScaledText style={[styles.title, compact && styles.compactTitle]}>{title}</ScaledText>
      {message ? <ScaledText style={styles.message}>{message}</ScaledText> : null}
      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            haptic('tap');
            onAction();
          }}
          style={styles.button}
        >
          <ScaledText style={styles.buttonLabel}>{actionLabel}</ScaledText>
        </Pressable>
      ) : null}
    </View>
  );
}

const useStyles = createThemedStyles((theme) =>
  StyleSheet.create({
    root: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 28,
      paddingVertical: 48,
      gap: 8,
    },
    compact: {
      paddingVertical: 20,
      paddingHorizontal: 16,
      borderRadius: 18,
      backgroundColor: theme.surface,
    },
    title: {
      fontSize: 20,
      fontWeight: '600',
      color: theme.greeting,
      textAlign: 'center',
    },
    compactTitle: {
      fontSize: 17,
    },
    message: {
      fontSize: 15,
      lineHeight: 21,
      color: theme.placeholder,
      textAlign: 'center',
    },
    button: {
      marginTop: 8,
      minHeight: 44,
      paddingHorizontal: 18,
      borderRadius: 14,
      backgroundColor: theme.icon,
      alignItems: 'center',
      justifyContent: 'center',
    },
    buttonLabel: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.background,
    },
  }),
);
