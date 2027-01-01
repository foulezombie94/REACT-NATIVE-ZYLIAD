import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassCircleButton } from '../components/GlassCircleButton';
import { usePreferences } from '../preferences';
import { formatCredits } from './settings/creditsFormat';
import { languageNativeName } from './settings/language';
import {
  AboutSettingsPage,
  AppearanceSettingsPage,
  CreditsSettingsPage,
  GenerationSettingsPage,
  LanguageSettingsPage,
  NotificationSettingsPage,
  PrivacySettingsPage,
  ProfileSettingsPage,
} from './settings/SettingsPages';
import {
  SettingsNavRow,
  SettingsPrimaryButton,
  SettingsSection,
  SettingsToggleRow,
  settingsIconTints,
  useSettingsColors,
  withDividers,
} from './settings/SettingsUi';
import { useBindSessionPreferences, useSession } from '../api/session';
import { AppIcon } from '../components/AppIcon';

export type SettingsRoute =
  | 'profile'
  | 'credits'
  | 'generation'
  | 'language'
  | 'appearance'
  | 'notifications'
  | 'privacy'
  | 'about';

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
      case 'about':
        return <AboutSettingsPage onBack={pop} />;
    }
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={[styles.largeTitle, { color: colors.label }]}>{text('Paramètres', 'Settings')}</Text>
        <GlassCircleButton
          accessibilityLabel={text('Fermer', 'Close')}
          onPress={onClose}
          style={styles.close}
        >
          <AppIcon name="close" size={24} color={colors.label} />
        </GlassCircleButton>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <SettingsSection title={text('Compte', 'Account')}>
          {withDividers([
            <SettingsNavRow
              key="profile"
              icon="person-circle"
              tint={settingsIconTints.profile}
              title={text('Profil', 'Profile')}
              value={session.displayName}
              onPress={() => push('profile')}
            />,
            <SettingsNavRow
              key="credits"
              icon="card"
              tint={settingsIconTints.credits}
              title={text('Crédits', 'Credits')}
              value={creditsValue}
              onPress={() => push('credits')}
            />,
          ])}
        </SettingsSection>

        <SettingsSection title={text('Studio', 'Studio')}>
          {withDividers([
            <SettingsNavRow
              key="generation"
              icon="film"
              tint={settingsIconTints.generation}
              title={text('Génération', 'Generation')}
              onPress={() => push('generation')}
            />,
            <SettingsNavRow
              key="language"
              icon="globe"
              tint={settingsIconTints.language}
              title={text('Langue', 'Language')}
              value={languageNativeName(language)}
              onPress={() => push('language')}
            />,
          ])}
        </SettingsSection>

        <SettingsSection title={text('Préférences', 'Preferences')}>
          {withDividers([
            <SettingsNavRow
              key="appearance"
              icon="contrast"
              tint={settingsIconTints.appearance}
              title={text('Apparence', 'Appearance')}
              value={appearanceLabel}
              onPress={() => push('appearance')}
            />,
            <SettingsNavRow
              key="notifications"
              icon="notifications"
              tint={settingsIconTints.notifications}
              title="Notifications"
              onPress={() => push('notifications')}
            />,
            <SettingsNavRow
              key="privacy"
              icon="lock-closed"
              tint={settingsIconTints.privacy}
              title={text('Confidentialité', 'Privacy')}
              onPress={() => push('privacy')}
            />,
            <SettingsToggleRow
              key="haptics"
              icon="phone-portrait-outline"
              tint={settingsIconTints.haptics}
              title={text('Retour haptique', 'Haptic feedback')}
              value={hapticsEnabled}
              onValueChange={setHapticsEnabled}
            />,
          ])}
        </SettingsSection>

        <SettingsSection>
          <SettingsNavRow
            icon="information-circle"
            tint={settingsIconTints.about}
            title={text('À propos de Zyliad AI', 'About Zyliad AI')}
            onPress={() => push('about')}
          />
        </SettingsSection>

        <SettingsSection>
          <SettingsPrimaryButton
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
  header: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
  },
  largeTitle: {
    flex: 1,
    fontSize: 34,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  close: {
    marginBottom: 4,
  },
});