import { ScaledText, ScaledTextInput } from './ScaledText';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { haptic } from '../haptics';
import { usePreferences } from '../preferences';
import { createThemedStyles, useTheme } from '../theme';

type Props = {
  mode: 'rename' | 'delete';
  title: string;
  /** Rejects when the change could not be saved. */
  onConfirm: (title: string) => Promise<void>;
  onDismiss: () => void;
};

export function ChatDialog({ mode, title, onConfirm, onDismiss }: Props) {
  const theme = useTheme();
  const styles = useStyles();
  const { text } = usePreferences();
  const [value, setValue] = useState(title);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const renaming = mode === 'rename';
  const canConfirm = !busy && (!renaming || value.trim().length > 0);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onDismiss();
      return true;
    });
    return () => sub.remove();
  }, [onDismiss]);

  const confirm = async () => {
    if (!canConfirm) return;
    setBusy(true);
    setFailed(false);
    haptic(renaming ? 'confirm' : 'warning');
    try {
      await onConfirm(value.trim());
      haptic('success');
      onDismiss();
    } catch {
      haptic('error');
      setFailed(true);
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.root}>
      <Pressable
        style={styles.scrim}
        onPress={onDismiss}
        accessibilityRole="button"
        accessibilityLabel={text('Annuler', 'Cancel')}
      />
      <View style={styles.card} accessibilityViewIsModal>
        <ScaledText style={styles.heading} accessibilityRole="header">
          {renaming ? text('Renommer la discussion', 'Rename chat') : text('Supprimer la discussion ?', 'Delete chat?')}
        </ScaledText>
        {renaming ? (
          <ScaledTextInput
            value={value}
            onChangeText={setValue}
            accessibilityLabel={text('Nom de la discussion', 'Chat name')}
            style={styles.input}
            keyboardAppearance={theme.scheme}
            maxLength={200}
            autoFocus
            selectTextOnFocus
            returnKeyType="done"
            onSubmitEditing={() => void confirm()}
          />
        ) : (
          <ScaledText style={styles.body}>
            {text(
              `« ${title} » sera supprimée définitivement.`,
              `“${title}” will be permanently deleted.`,
            )}
          </ScaledText>
        )}
        {failed ? (
          <ScaledText style={styles.error} accessibilityRole="alert">
            {text('Échec. Vérifiez votre connexion et réessayez.', 'That didn’t work. Check your connection and try again.')}
          </ScaledText>
        ) : null}
        <View style={styles.actions}>
          <Pressable
            onPress={() => {
              haptic('tap');
              onDismiss();
            }}
            accessibilityRole="button"
            style={({ pressed }) => [styles.button, styles.cancel, pressed && styles.pressed]}
          >
            <ScaledText style={styles.cancelText}>{text('Annuler', 'Cancel')}</ScaledText>
          </Pressable>
          <Pressable
            onPress={() => {
              if (!canConfirm) return;
              void confirm();
            }}
            disabled={!canConfirm}
            accessibilityRole="button"
            accessibilityState={{ disabled: !canConfirm, busy }}
            style={({ pressed }) => [
              styles.button,
              renaming ? styles.save : styles.delete,
              (pressed || (!canConfirm && !busy)) && styles.pressed,
            ]}
          >
            {busy ? (
              <ActivityIndicator color={renaming ? theme.voiceIcon : '#FFFFFF'} />
            ) : (
              <ScaledText style={renaming ? styles.saveText : styles.deleteText}>
                {renaming ? text('Enregistrer', 'Save') : text('Supprimer', 'Delete')}
              </ScaledText>
            )}
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  scrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: theme.scrim,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    gap: 14,
    padding: 20,
    borderRadius: 24,
    backgroundColor: theme.surface,
  },
  heading: {
    fontSize: 18,
    fontWeight: '600',
    color: theme.icon,
  },
  body: {
    fontSize: 15,
    lineHeight: 21,
    color: theme.placeholder,
  },
  input: {
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.fieldBorder,
    backgroundColor: theme.background,
    fontSize: 16,
    color: theme.icon,
    ...Platform.select({ web: { outlineStyle: 'none' } as object, default: {} }),
  },
  error: {
    fontSize: 14,
    color: theme.error,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  button: {
    flex: 1,
    minHeight: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
  cancel: {
    backgroundColor: theme.neutralFill,
  },
  cancelText: {
    fontSize: 16,
    fontWeight: '500',
    color: theme.icon,
  },
  save: {
    backgroundColor: theme.voiceFill,
  },
  saveText: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.voiceIcon,
  },
  delete: {
    backgroundColor: '#C93A32',
  },
  deleteText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
}));
