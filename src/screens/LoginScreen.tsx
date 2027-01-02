import { ScaledText, ScaledTextInput } from '../components/ScaledText';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type TextInputInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBindSessionPreferences, useSession } from '../api/session';
import { GlassCircleButton } from '../components/GlassCircleButton';
import { ZyliadMark } from '../components/ZyliadMark';
import { haptic } from '../haptics';
import { usePreferences } from '../preferences';
import { createThemedStyles, useTheme } from '../theme';
import { AppIcon } from '../components/AppIcon';

type Props = {
  onClose: () => void;
};

export function LoginScreen({ onClose }: Props) {
  useBindSessionPreferences();
  const theme = useTheme();
  const styles = useStyles();
  const { text } = usePreferences();
  const session = useSession();
  const insets = useSafeAreaInsets();
  const passwordRef = useRef<TextInputInstance>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [focusedField, setFocusedField] = useState<'email' | 'password' | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showError, setShowError] = useState(false);

  const { isSignedIn, status, connect } = session;

  useEffect(() => {
    if (isSignedIn) {
      haptic('success');
      onClose();
    }
  }, [isSignedIn, onClose]);

  useEffect(() => {
    if (status === 'unreachable') void connect();
    // Retry once when the page opens, not on every status change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const canSubmit =
    status === 'connected' && !submitting && email.trim().length > 0 && password.length > 0;

  const submit = async () => {
    if (!canSubmit) return;
    haptic('confirm');
    setShowError(false);
    setSubmitting(true);
    await session.signIn(email.trim(), password);
    setSubmitting(false);
    setShowError(true);
  };

  const notice =
    status === 'missingConfig'
      ? text(
          'La connexion n’est pas encore configurée dans cette version de l’app.',
          'Sign-in is not set up in this version of the app yet.',
        )
      : status === 'unreachable'
        ? text(
            'Serveur injoignable. Vérifiez votre connexion internet.',
            'Can’t reach the server. Check your internet connection.',
          )
        : showError
          ? session.authMessage
          : null;

  return (
    <KeyboardAvoidingView
      style={styles.root}
      // iOS insets the ScrollView itself, which stays correct on a full-screen modal.
      behavior={Platform.OS === 'android' ? 'padding' : undefined}
    >
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <GlassCircleButton accessibilityLabel={text('Fermer', 'Close')} onPress={onClose}>
          <AppIcon name="close" size={24} color={theme.icon} />
        </GlassCircleButton>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      >
        <ZyliadMark size={52} />
        <ScaledText style={styles.title} accessibilityRole="header">
          {text('Connectez-vous à Zyliad', 'Sign in to Zyliad')}
        </ScaledText>
        <ScaledText style={styles.subtitle}>
          {text('Retrouvez vos projets et vos crédits.', 'Get back to your projects and credits.')}
        </ScaledText>

        <View style={styles.form}>
          <View style={styles.field}>
            <ScaledText style={styles.label}>{text('E-mail', 'Email')}</ScaledText>
            <View style={[styles.inputBox, focusedField === 'email' && styles.inputBoxFocused]}>
              <ScaledTextInput
                value={email}
                onChangeText={setEmail}
                onFocus={() => setFocusedField('email')}
                onBlur={() => setFocusedField(null)}
                accessibilityLabel={text('E-mail', 'Email')}
                placeholder={text('nom@exemple.com', 'name@example.com')}
                placeholderTextColor={theme.placeholder}
                style={styles.input}
                keyboardType="email-address"
                keyboardAppearance={theme.scheme}
                textContentType="username"
                autoComplete="email"
                autoCapitalize="none"
                autoCorrect={false}
                editable={!submitting}
                returnKeyType="next"
                submitBehavior="submit"
                onSubmitEditing={() => passwordRef.current?.focus()}
              />
            </View>
          </View>

          <View style={styles.field}>
            <ScaledText style={styles.label}>{text('Mot de passe', 'Password')}</ScaledText>
            <View style={[styles.inputBox, focusedField === 'password' && styles.inputBoxFocused]}>
              <ScaledTextInput
                ref={passwordRef}
                value={password}
                onChangeText={setPassword}
                onFocus={() => setFocusedField('password')}
                onBlur={() => setFocusedField(null)}
                accessibilityLabel={text('Mot de passe', 'Password')}
                style={styles.input}
                secureTextEntry={!passwordVisible}
                keyboardAppearance={theme.scheme}
                textContentType="password"
                autoComplete="current-password"
                autoCapitalize="none"
                autoCorrect={false}
                editable={!submitting}
                returnKeyType="go"
                onSubmitEditing={() => void submit()}
              />
              <Pressable
                onPress={() => {
                  haptic('tap');
                  setPasswordVisible((visible) => !visible);
                }}
                accessibilityRole="button"
                accessibilityLabel={
                  passwordVisible
                    ? text('Masquer le mot de passe', 'Hide password')
                    : text('Afficher le mot de passe', 'Show password')
                }
                style={styles.eye}
              >
                <AppIcon
                  name={passwordVisible ? 'eye-off-outline' : 'eye-outline'}
                  size={22}
                  color={theme.placeholder}
                />
              </Pressable>
            </View>
          </View>

          {notice ? (
            <View style={styles.notice} accessibilityRole="alert" accessibilityLiveRegion="polite">
              <AppIcon name="alert-circle-outline" size={18} color={theme.error} />
              <ScaledText style={styles.noticeText}>{notice}</ScaledText>
            </View>
          ) : null}

          <Pressable
            onPress={() => {
              if (!canSubmit) return;
              void submit();
            }}
            disabled={!canSubmit}
            accessibilityRole="button"
            accessibilityState={{ disabled: !canSubmit, busy: submitting }}
            accessibilityLabel={text('Se connecter', 'Sign in')}
            style={({ pressed }) => [
              styles.submit,
              !canSubmit && !submitting && styles.submitDisabled,
              pressed && styles.submitPressed,
            ]}
          >
            {submitting ? (
              <ActivityIndicator color={theme.voiceIcon} />
            ) : (
              <ScaledText style={styles.submitText}>{text('Se connecter', 'Sign in')}</ScaledText>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.background,
  },
  topBar: {
    alignItems: 'flex-start',
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  content: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 16,
  },
  title: {
    marginTop: 12,
    fontSize: 30,
    lineHeight: 36,
    fontFamily: 'Geist',
    color: theme.greeting,
    textAlign: 'center',
  },
  subtitle: {
    marginTop: 8,
    fontSize: 16,
    lineHeight: 22,
    color: theme.placeholder,
    textAlign: 'center',
  },
  form: {
    alignSelf: 'stretch',
    marginTop: 32,
    gap: 18,
  },
  field: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: theme.icon,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.fieldBorder,
    backgroundColor: theme.surface,
  },
  inputBoxFocused: {
    borderColor: theme.icon,
  },
  input: {
    flex: 1,
    minWidth: 0,
    alignSelf: 'stretch',
    paddingHorizontal: 16,
    fontSize: 17,
    color: theme.icon,
    // The box border already shows focus; this only drops the browser's own ring.
    ...Platform.select({ web: { outlineStyle: 'none' } as object, default: {} }),
  },
  eye: {
    width: 48,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notice: {
    flexDirection: 'row',
    gap: 8,
  },
  noticeText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 19,
    color: theme.error,
  },
  submit: {
    minHeight: 52,
    marginTop: 4,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.voiceFill,
  },
  submitDisabled: {
    opacity: 0.35,
  },
  submitPressed: {
    opacity: 0.8,
  },
  submitText: {
    fontSize: 17,
    fontWeight: '600',
    color: theme.voiceIcon,
  },
}));
