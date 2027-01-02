import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  BackHandler,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { haptic } from '../haptics';
import { usePreferences } from '../preferences';
import { createThemedStyles } from '../theme';
import type { SavedChat } from '../chat/savedChats';
import { ScaledText } from './ScaledText';

type Props = {
  chats: SavedChat[];
  onConfirm: () => Promise<void>;
  onDismiss: () => void;
};

export function ChatDeletePage({ chats, onConfirm, onDismiss }: Props) {
  const styles = useStyles();
  const { text } = usePreferences();
  const insets = useSafeAreaInsets();
  const [progress] = useState(() => new Animated.Value(0));
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const count = chats.length;

  useEffect(() => {
    Animated.spring(progress, {
      toValue: 1,
      useNativeDriver: true,
      damping: 20,
      stiffness: 240,
      mass: 0.85,
    }).start();
  }, [progress]);

  const close = useCallback(() => {
    if (busy) return;
    Animated.timing(progress, {
      toValue: 0,
      duration: 160,
      easing: Easing.in(Easing.quad),
      useNativeDriver: true,
    }).start(onDismiss);
  }, [busy, onDismiss, progress]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      close();
      return true;
    });
    return () => sub.remove();
  }, [close]);

  const confirm = async () => {
    if (busy) return;
    haptic('warning');
    setBusy(true);
    setFailed(false);
    try {
      await onConfirm();
      haptic('success');
    } catch {
      haptic('error');
      setFailed(true);
      setBusy(false);
    }
  };

  return (
    <Animated.View
      accessibilityViewIsModal
      style={[
        styles.root,
        {
          paddingTop: Math.max(insets.top, 12) + 8,
          opacity: progress,
          transform: [
            {
              translateY: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [16, 0],
              }),
            },
          ],
        },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={text('Annuler', 'Cancel')}
        disabled={busy}
        onPress={() => {
          if (busy) return;
          haptic('tap');
          close();
        }}
        hitSlop={8}
        style={styles.cancelLink}
      >
        <ScaledText style={styles.cancelLinkText}>{text('Annuler', 'Cancel')}</ScaledText>
      </Pressable>

      <View style={styles.copy}>
        <ScaledText style={styles.title} accessibilityRole="header">
          {count === 1
            ? text('Supprimer la discussion ?', 'Delete this chat?')
            : text(`Supprimer ${count} discussions ?`, `Delete ${count} chats?`)}
        </ScaledText>
        <ScaledText style={styles.body}>
          {count === 1
            ? text(
                'Cette discussion sera retirée définitivement de votre historique.',
                'This chat will be permanently removed from your history.',
              )
            : text(
                'Ces discussions seront retirées définitivement de votre historique.',
                'These chats will be permanently removed from your history.',
              )}
        </ScaledText>
      </View>

      <ScrollView
        style={styles.list}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.group}>
          {chats.map((chat, index) => (
            <View key={chat.id}>
              {index > 0 ? <View style={styles.separator} /> : null}
              <View style={styles.chatRow}>
                <ScaledText style={styles.chatTitle} numberOfLines={2}>
                  {chat.title}
                </ScaledText>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>

      {failed ? (
        <ScaledText style={styles.error} accessibilityRole="alert">
          {text(
            'La suppression a échoué. Vérifiez votre connexion et réessayez.',
            'Couldn’t delete. Check your connection and try again.',
          )}
        </ScaledText>
      ) : null}

      <View style={[styles.actions, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={text('Supprimer', 'Delete')}
          accessibilityState={{ busy }}
          disabled={busy}
          onPress={() => void confirm()}
          style={({ pressed }) => [styles.button, styles.delete, pressed && styles.pressed]}
        >
          {busy ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <ScaledText style={styles.deleteText}>{text('Supprimer', 'Delete')}</ScaledText>
          )}
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={text('Annuler', 'Cancel')}
          disabled={busy}
          onPress={() => {
            if (busy) return;
            haptic('tap');
            close();
          }}
          style={({ pressed }) => [styles.button, styles.cancel, pressed && styles.pressed]}
        >
          <ScaledText style={styles.cancelText}>{text('Annuler', 'Cancel')}</ScaledText>
        </Pressable>
      </View>
    </Animated.View>
  );
}

const useStyles = createThemedStyles((theme) =>
  StyleSheet.create({
    root: {
      ...StyleSheet.absoluteFill,
      backgroundColor: theme.background,
      paddingHorizontal: 20,
    },
    cancelLink: {
      alignSelf: 'flex-start',
      minHeight: 44,
      justifyContent: 'center',
    },
    cancelLinkText: {
      fontSize: 17,
      color: theme.accent,
    },
    copy: {
      paddingTop: 18,
      paddingBottom: 22,
      gap: 10,
    },
    title: {
      fontSize: 34,
      lineHeight: 40,
      fontWeight: '700',
      color: theme.icon,
    },
    body: {
      fontSize: 17,
      lineHeight: 23,
      color: theme.placeholder,
    },
    list: {
      flex: 1,
    },
    listContent: {
      paddingBottom: 16,
    },
    group: {
      borderRadius: 16,
      overflow: 'hidden',
      backgroundColor: theme.surface,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.hairline,
    },
    chatRow: {
      minHeight: 52,
      justifyContent: 'center',
      paddingHorizontal: 16,
      paddingVertical: 14,
    },
    chatTitle: {
      fontSize: 17,
      lineHeight: 22,
      color: theme.icon,
    },
    separator: {
      height: StyleSheet.hairlineWidth,
      marginLeft: 16,
      backgroundColor: theme.hairline,
    },
    error: {
      marginBottom: 10,
      fontSize: 15,
      lineHeight: 20,
      color: theme.error,
    },
    actions: {
      gap: 10,
      paddingTop: 8,
    },
    button: {
      minHeight: 52,
      borderRadius: 26,
      alignItems: 'center',
      justifyContent: 'center',
    },
    delete: {
      backgroundColor: '#C93A32',
    },
    deleteText: {
      fontSize: 17,
      fontWeight: '600',
      color: '#FFFFFF',
    },
    cancel: {
      backgroundColor: theme.neutralFill,
    },
    cancelText: {
      fontSize: 17,
      fontWeight: '600',
      color: theme.icon,
    },
    pressed: {
      opacity: 0.7,
    },
  }),
);
