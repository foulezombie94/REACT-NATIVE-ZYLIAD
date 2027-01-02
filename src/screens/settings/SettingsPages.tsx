import { ScaledText } from '../../components/ScaledText';
import React, { useEffect } from 'react';
import {
  StyleSheet,
  View,
} from 'react-native';
import { usePreferences } from '../../preferences';
import { useTheme } from '../../theme';
import { formatCredits } from './creditsFormat';
import {
  SettingsLabeledValue,
  SettingsPageChrome,
  SettingsSection,
  SettingsToggleRow,
  useSettingsColors,
  withDividers,
} from './SettingsUi';
import type { SettingsSession } from './useSettingsSession';

type PageProps = {
  session: SettingsSession;
  onBack: () => void;
};

export function CreditsSettingsPage({ session, onBack }: PageProps) {
  const theme = useTheme();
  const { text } = usePreferences();
  const colors = useSettingsColors();

  useEffect(() => {
    void session.refreshCredits();
  }, [session]);

  const balance = session.credits != null ? formatCredits(session.credits) : '—';

  return (
    <SettingsPageChrome title={text('Crédits', 'Credits')} onBack={onBack}>
      <SettingsSection
        footer={text(
          'Une génération réserve 24 crédits. Un nouveau compte en reçoit 120.',
          'A generation reserves 24 credits. A new account receives 120.',
        )}
      >
        <View style={styles.creditsBlock}>
          <ScaledText style={[styles.creditsCaption, { color: colors.secondary }]}>{text('Solde', 'Balance')}</ScaledText>
          <ScaledText style={[styles.creditsValue, { color: theme.greeting }]} accessibilityRole="text">
            {balance}
          </ScaledText>
        </View>
      </SettingsSection>

      {!session.isSignedIn ? (
        <SettingsSection>
          <ScaledText style={[styles.bodySecondary, { color: colors.secondary }]}>
            {text(
              'Connectez-vous pour voir le solde de votre espace.',
              'Sign in to see your workspace balance.',
            )}
          </ScaledText>
        </SettingsSection>
      ) : null}
    </SettingsPageChrome>
  );
}

export function NotificationSettingsPage({ onBack }: Omit<PageProps, 'session'>) {
  const {
    text,
    notificationsEnabled,
    setNotificationsEnabled,
    generationReadyNotifications,
    setGenerationReadyNotifications,
  } = usePreferences();

  return (
    <SettingsPageChrome title="Notifications" onBack={onBack}>
      <SettingsSection>
        {withDividers([
          <SettingsToggleRow
            key="notifications"
            icon="notifications-outline"
            title={text('Notifications', 'Notifications')}
            value={notificationsEnabled}
            onValueChange={setNotificationsEnabled}
          />,
          <View
            key="generation-ready"
            style={!notificationsEnabled ? styles.toggleDimmed : undefined}
            pointerEvents={notificationsEnabled ? 'auto' : 'none'}
          >
            <SettingsToggleRow
              icon="film-outline"
              title={text('Génération terminée', 'Generation finished')}
              value={generationReadyNotifications}
              onValueChange={setGenerationReadyNotifications}
            />
          </View>,
        ])}
      </SettingsSection>
    </SettingsPageChrome>
  );
}

export function PrivacySettingsPage({ onBack }: Omit<PageProps, 'session'>) {
  const { text } = usePreferences();
  const colors = useSettingsColors();

  return (
    <SettingsPageChrome title={text('Confidentialité', 'Privacy')} onBack={onBack}>
      <SettingsSection>
        <ScaledText style={[styles.bodyPrimary, { color: colors.label }]}>
          {text(
            'Zyliad AI utilise votre compte pour ouvrir votre espace, vos projets et vos crédits. Les conversations et les fichiers restent liés à cet espace.',
            'Zyliad AI uses your account to open your workspace, projects, and credits. Conversations and files stay tied to that workspace.',
          )}
        </ScaledText>
      </SettingsSection>
    </SettingsPageChrome>
  );
}

export function AboutSettingsPage({ onBack }: Omit<PageProps, 'session'>) {
  const { text } = usePreferences();
  const colors = useSettingsColors();

  return (
    <SettingsPageChrome title={text('À propos', 'About')} onBack={onBack}>
      <SettingsSection>
        <View style={styles.aboutBlock}>
          <ScaledText style={[styles.aboutTitle, { color: colors.label }]}>Zyliad AI</ScaledText>
          <ScaledText style={[styles.bodySecondary, { color: colors.secondary }]}>
            {text(
              'Studio pour passer d’un prompt à un film court, puis monter le résultat.',
              'A studio for turning a prompt into a short film, then editing the result.',
            )}
          </ScaledText>
        </View>
      </SettingsSection>
      <SettingsSection>
        <SettingsLabeledValue label={text('Version', 'Version')} value="1.0" />
      </SettingsSection>
    </SettingsPageChrome>
  );
}

const styles = StyleSheet.create({
  creditsBlock: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 8,
  },
  creditsCaption: {
    fontSize: 15,
  },
  creditsValue: {
    fontSize: 40,
    fontWeight: '600',
  },
  bodySecondary: {
    fontSize: 17,
    lineHeight: 24,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  bodyPrimary: {
    fontSize: 17,
    lineHeight: 24,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  aboutBlock: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  aboutTitle: {
    fontSize: 28,
    fontWeight: '600',
  },
  toggleDimmed: {
    opacity: 0.45,
  },
});