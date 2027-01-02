import { ScaledText } from '../components/ScaledText';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassCircleButton } from '../components/GlassCircleButton';
import { usePreferences } from '../preferences';
import { formatCredits } from './settings/creditsFormat';
import { languageNativeName } from './settings/language';
import {
  CreditsSettingsPage,
  NotificationSettingsPage,
  PrivacySettingsPage,
} from './settings/SettingsPages';
import { AppearanceSettingsPage } from './settings/AppearanceSettingsPage';
import { GenerationSettingsPage } from './settings/GenerationSettingsPage';
import { LanguageSettingsPage } from './settings/LanguageSettingsPage';
import { ProfileSettingsPage } from './settings/ProfileSettingsPage';
import {
  SettingsAccountRow,
  SettingsActionRow,
  SettingsNavRow,
  SettingsSection,
  SettingsToggleRow,
  useSettingsColors,
  withDividers,
} from './settings/SettingsUi';
import { SettingsInfoButton } from './settings/SettingsInfoButton';
import { useBindSessionPreferences, useSession } from '../api/session';
import { AppIcon } from '../components/AppIcon';

export type SettingsRoute =
  | 'profile'
  | 'credits'
  | 'generation'
  | 'language'
  | 'appearance'
  | 'notifications'
  | 'privacy';

export type SettingsScreenProps = {
  onClose: () => void;
  onSignIn: () => void;
};

export function SettingsScreen({ onClose, onSignIn }: SettingsScreenProps) {
  useBindSessionPreferences();
  const session = useSession();
  const preferences = usePreferences();
  const { text, appearance, language, hapticsEnabled, setHapticsEnabled } = preferences;
  const colors = useSettingsColors();
  const insets = useSafeAreaInsets();
  const [path, setPath] = useState<SettingsRoute[]>([]);

  const push = useCallback((route: SettingsRoute) => {
    setPath((current) => [...current, route]);
  }, []);

  const pop = useCallback(() => {
    setPath((current) => (current.length > 0 ? current.slice(0, -1) : current));
  }, []);

  useEffect(() => {
    void (async () => {
      if (session.status !== 'connected') {
        await session.connect();
      } else {
        await session.refreshCredits();
      }
    })();
  }, []);

  const appearanceLabel = useMemo(() => {
    switch (appearance) {
      case 'system':
        return text('Système', 'System');
      case 'light':
        return text('Clair', 'Light');
      case 'dark':
        return text('Sombre', 'Dark');
    }
  }, [appearance, text]);

  const creditsValue =
    session.credits != null ? formatCredits(session.credits) : null;

  const currentRoute = path[path.length - 1];

  if (currentRoute) {
    const pageProps = { session, onBack: pop };
    switch (currentRoute) {
      case 'profile':
        return <ProfileSettingsPage {...pageProps} onSignIn={onSignIn} />;
      case 'credits':
        return <CreditsSettingsPage {...pageProps} />;
      case 'generation':
        return <GenerationSettingsPage onBack={pop} />;
      case 'language':
        return <LanguageSettingsPage onBack={pop} />;
      case 'appearance':
        return <AppearanceSettingsPage onBack={pop} />;
      case 'notifications':
        return <NotificationSettingsPage onBack={pop} />;
      case 'privacy':
        return <PrivacySettingsPage onBack={pop} />;
    }
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <View style={styles.headerBar}>
        <View style={styles.header}>
          <View style={styles.headerSide}>
            <GlassCircleButton
              accessibilityLabel={text('Fermer', 'Close')}
              onPress={onClose}
            >
              <AppIcon name="close" size={18} color={colors.label} />
            </GlassCircleButton>
          </View>
          <ScaledText style={[styles.headerTitle, { color: colors.label }]}>{text('Paramètres', 'Settings')}</ScaledText>
          <View style={[styles.headerSide, styles.headerSideEnd]}>
            <SettingsInfoButton />
          </View>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 28 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <SettingsSection>
          <SettingsAccountRow
            name={
              session.displayName?.trim() ||
              session.email?.split('@')[0] ||
              text('Invité', 'Guest')
            }
            subtitle={
              session.isSignedIn
                ? session.email ?? text('Compte Zyliad', 'Zyliad account')
                : text('Connectez-vous pour ouvrir votre compte', 'Sign in to open your account')
            }
            onPress={() => push('profile')}
          />
        </SettingsSection>

        <SettingsSection title={text('Compte', 'Account')}>
          <SettingsNavRow
            icon="card-outline"
            title={text('Crédits', 'Credits')}
            value={creditsValue}
            onPress={() => push('credits')}
          />
        </SettingsSection>

        <SettingsSection title={text('Général', 'General')}>
          {withDividers([
            <SettingsNavRow
              key="generation"
              icon="film-outline"
              title={text('Génération', 'Generation')}
              onPress={() => push('generation')}
            />,
            <SettingsNavRow
              key="language"
              icon="globe-outline"
              title={text('Langue', 'Language')}
              value={languageNativeName(language)}
              onPress={() => push('language')}
            />,
            <SettingsNavRow
              key="appearance"
              icon="contrast"
              title={text('Apparence', 'Appearance')}
              value={appearanceLabel}
              onPress={() => push('appearance')}
            />,
            <SettingsNavRow
              key="notifications"
              icon="notifications-outline"
              title="Notifications"
              onPress={() => push('notifications')}
            />,
            <SettingsNavRow
              key="privacy"
              icon="lock-closed-outline"
              title={text('Confidentialité', 'Privacy')}
              onPress={() => push('privacy')}
            />,
            <SettingsToggleRow
              key="haptics"
              icon="phone-portrait-outline"
              title={text('Retour haptique', 'Haptic feedback')}
              value={hapticsEnabled}
              onValueChange={setHapticsEnabled}
            />,
          ])}
        </SettingsSection>

        <SettingsSection>
          <SettingsActionRow
            icon={session.isSignedIn ? 'log-out-outline' : 'log-in-outline'}
            title={session.isSignedIn ? text('Se déconnecter', 'Log out') : text('Se connecter', 'Sign in')}
            destructive={session.isSignedIn}
            onPress={() => {
              if (session.isSignedIn) {
                void session.signOut();
              } else {
                onSignIn();
              }
            }}
          />
        </SettingsSection>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  headerBar: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 8,
    minHeight: 54,
  },
  headerSide: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  headerSideEnd: {
    alignItems: 'flex-end',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 17,
    fontWeight: '600',
  },
  scrollContent: {
    paddingTop: 8,
  },
});