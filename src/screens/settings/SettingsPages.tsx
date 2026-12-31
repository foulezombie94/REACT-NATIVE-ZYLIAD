import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { usePreferences } from '../../preferences';
import { theme } from '../../theme';
import type { AppAppearance, AppLanguage, VideoFormat } from '../../types';
import { formatCredits } from './creditsFormat';
import { languageNativeName } from './language';
import {
  SettingsChoiceRow,
  SettingsField,
  SettingsLabeledValue,
  SettingsPageChrome,
  SettingsPrimaryButton,
  SettingsSection,
  SettingsToggleRow,
  useSettingsColors,
  withDividers,
} from './SettingsUi';
import type { SettingsSession } from './useSettingsSession';

const DURATIONS = [18, 24, 30, 48, 60] as const;
const LANGUAGES: AppLanguage[] = ['fr', 'en'];
const APPEARANCES: AppAppearance[] = ['system', 'light', 'dark'];
const FORMATS: VideoFormat[] = ['vertical', 'horizontal', 'square'];

type PageProps = {
  session: SettingsSession;
  onBack: () => void;
};

export function ProfileSettingsPage({ session, onBack }: PageProps) {
  const { text, nickname, setNickname, instructions, setInstructions } = usePreferences();
  const colors = useSettingsColors();
  const [fullName, setFullName] = useState(session.displayName ?? '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setFullName(session.displayName ?? '');
  }, [session.displayName]);

  const canSignIn =
    email.trim().length > 0 && password.length > 0 && session.status === 'connected';

  return (
    <SettingsPageChrome title={text('Profil', 'Profile')} onBack={onBack}>
      {session.isSignedIn ? (
        <>
          <SettingsSection
            footer={text('Zyliad AI vous appelle par ce surnom.', 'Zyliad AI uses this nickname when it talks to you.')}
          >
            {withDividers([
              <SettingsField
                key="name"
                label={text('Nom complet', 'Full name')}
                value={fullName}
                onChangeText={setFullName}
              />,
              <SettingsField
                key="nick"
                label={text('Surnom', 'Nickname')}
                value={nickname}
                onChangeText={setNickname}
              />,
            ])}
          </SettingsSection>

          <SettingsSection title={text('Instructions', 'Instructions')}>
            <SettingsField
              label={text('Décrivez le ton et le format souhaités', 'Describe the tone and format you want')}
              value={instructions}
              onChangeText={setInstructions}
              multiline
            />
          </SettingsSection>

          {session.email ? (
            <SettingsSection>
              <SettingsLabeledValue label={text('E-mail', 'Email')} value={session.email} />
            </SettingsSection>
          ) : null}

          <SettingsSection>
            <SettingsPrimaryButton
              title={saving ? text('Enregistrement…', 'Saving…') : text('Enregistrer', 'Save')}
              disabled={saving || fullName.trim().length === 0}
              onPress={() => {
                setSaving(true);
                void session.updateDisplayName(fullName).finally(() => setSaving(false));
              }}
            />
          </SettingsSection>
        </>
      ) : (
        <>
          <SettingsSection>
            {withDividers([
              <SettingsField
                key="email"
                label={text('E-mail', 'Email')}
                value={email}
                onChangeText={setEmail}
              />,
              <SettingsField
                key="password"
                label={text('Mot de passe', 'Password')}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
              />,
            ])}
          </SettingsSection>
          <SettingsSection>
            <SettingsPrimaryButton
              title={text('Se connecter', 'Sign in')}
              disabled={!canSignIn}
              onPress={() => {
                void session.signIn(email, password);
              }}
            />
          </SettingsSection>
        </>
      )}

      {session.authMessage ? (
        <SettingsSection>
          <Text style={[styles.footnote, { color: colors.secondary }]}>{session.authMessage}</Text>
        </SettingsSection>
      ) : null}
    </SettingsPageChrome>
  );
}

export function CreditsSettingsPage({ session, onBack }: PageProps) {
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
          <Text style={[styles.creditsCaption, { color: colors.secondary }]}>{text('Solde', 'Balance')}</Text>
          <Text style={[styles.creditsValue, { color: theme.greeting }]} accessibilityRole="text">
            {balance}
          </Text>
        </View>
      </SettingsSection>

      {!session.isSignedIn ? (
        <SettingsSection>
          <Text style={[styles.bodySecondary, { color: colors.secondary }]}>
            {text(
              'Connectez-vous pour voir le solde de votre espace.',
              'Sign in to see your workspace balance.',
            )}
          </Text>
        </SettingsSection>
      ) : null}
    </SettingsPageChrome>
  );
}

export function GenerationSettingsPage({ onBack }: Omit<PageProps, 'session'>) {
  const { text, defaultFormat, setDefaultFormat, defaultDuration, setDefaultDuration } = usePreferences();

  const formatTitle = (format: VideoFormat) => {
    switch (format) {
      case 'vertical':
        return text('Vertical 9:16', 'Vertical 9:16');
      case 'horizontal':
        return text('Horizontal 16:9', 'Horizontal 16:9');
      case 'square':
        return text('Carré 1:1', 'Square 1:1');
    }
  };

  return (
    <SettingsPageChrome title={text('Génération', 'Generation')} onBack={onBack}>
      <SettingsSection title={text('Format par défaut', 'Default format')}>
        {withDividers(
          FORMATS.map((format) => (
            <SettingsChoiceRow
              key={format}
              title={formatTitle(format)}
              selected={defaultFormat === format}
              onPress={() => setDefaultFormat(format)}
            />
          )),
        )}
      </SettingsSection>
      <SettingsSection title={text('Durée par défaut', 'Default duration')}>
        {withDividers(
          DURATIONS.map((duration) => (
            <SettingsChoiceRow
              key={duration}
              title={`${duration} s`}
              selected={defaultDuration === duration}
              onPress={() => setDefaultDuration(duration)}
            />
          )),
        )}
      </SettingsSection>
    </SettingsPageChrome>
  );
}

export function LanguageSettingsPage({ onBack }: Omit<PageProps, 'session'>) {
  const { text, language, setLanguage } = usePreferences();

  return (
    <SettingsPageChrome title={text('Langue', 'Language')} onBack={onBack}>
      <SettingsSection>
        {withDividers(
          LANGUAGES.map((lang) => (
            <SettingsChoiceRow
              key={lang}
              title={languageNativeName(lang)}
              selected={language === lang}
              onPress={() => setLanguage(lang)}
            />
          )),
        )}
      </SettingsSection>
    </SettingsPageChrome>
  );
}

export function AppearanceSettingsPage({ onBack }: Omit<PageProps, 'session'>) {
  const { text, appearance, setAppearance } = usePreferences();

  const label = (value: AppAppearance) => {
    switch (value) {
      case 'system':
        return text('Système', 'System');
      case 'light':
        return text('Clair', 'Light');
      case 'dark':
        return text('Sombre', 'Dark');
    }
  };

  return (
    <SettingsPageChrome title={text('Apparence', 'Appearance')} onBack={onBack}>
      <SettingsSection>
        {withDividers(
          APPEARANCES.map((value) => (
            <SettingsChoiceRow
              key={value}
              title={label(value)}
              selected={appearance === value}
              onPress={() => setAppearance(value)}
            />
          )),
        )}
      </SettingsSection>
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
            icon="notifications"
            tint="#F25252"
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
              icon="film"
              tint={theme.spark}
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
        <Text style={[styles.bodyPrimary, { color: colors.label }]}>
          {text(
            'Zyliad AI utilise votre compte pour ouvrir votre espace, vos projets et vos crédits. Les conversations et les fichiers restent liés à cet espace.',
            'Zyliad AI uses your account to open your workspace, projects, and credits. Conversations and files stay tied to that workspace.',
          )}
        </Text>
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
          <Text style={[styles.aboutTitle, { color: colors.label }]}>Zyliad AI</Text>
          <Text style={[styles.bodySecondary, { color: colors.secondary }]}>
            {text(
              'Studio pour passer d’un prompt à un film court, puis monter le résultat.',
              'A studio for turning a prompt into a short film, then editing the result.',
            )}
          </Text>
        </View>
      </SettingsSection>
      <SettingsSection>
        <SettingsLabeledValue label={text('Version', 'Version')} value="1.0" />
      </SettingsSection>
    </SettingsPageChrome>
  );
}

const styles = StyleSheet.create({
  footnote: {
    fontSize: 13,
    paddingHorizontal: 16,
    paddingVertical: 10,
    lineHeight: 18,
  },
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