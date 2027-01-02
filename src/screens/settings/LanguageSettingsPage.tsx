import { ScaledText } from '../../components/ScaledText';
import * as Haptics from 'expo-haptics';
import React from 'react';
import {
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { SvgXml } from 'react-native-svg';
import { AppIcon } from '../../components/AppIcon';
import { FLAG_FR, FLAG_US } from '../../data/flags';
import { usePreferences } from '../../preferences';
import { useTheme } from '../../theme';
import type { AppLanguage } from '../../types';
import { languageNativeName } from './language';
import { SettingsPageChrome, useSettingsColors } from './SettingsUi';

const LANGUAGES: AppLanguage[] = ['fr', 'en'];

function LanguageFlag({
  language,
  preview = false,
}: {
  language: AppLanguage;
  preview?: boolean;
}) {
  const french = language === 'fr';
  return (
    <View
      style={[
        styles.flag,
        french
          ? preview
            ? styles.flagFrPreview
            : styles.flagFr
          : preview
            ? styles.flagUsPreview
            : styles.flagUs,
      ]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <SvgXml
        xml={french ? FLAG_FR : FLAG_US}
        width="100%"
        height="100%"
        preserveAspectRatio="none"
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

function languageSecondaryName(language: AppLanguage): string {
  return language === 'fr' ? 'French' : 'Anglais';
}

function languagePreview(language: AppLanguage): { greeting: string; sample: string } {
  if (language === 'fr') {
    return {
      greeting: 'Comment puis-je vous aider ?',
      sample: 'Paramètres · Génération · Langue',
    };
  }
  return {
    greeting: 'How can I help you?',
    sample: 'Settings · Generation · Language',
  };
}

export function LanguageSettingsPage({ onBack }: { onBack: () => void }) {
  const theme = useTheme();
  const colors = useSettingsColors();
  const { text, language, setLanguage, hapticsEnabled } = usePreferences();
  const preview = languagePreview(language);

  const tick = () => {
    if (hapticsEnabled) {
      void Haptics.selectionAsync();
    }
  };

  return (
    <SettingsPageChrome title={text('Langue', 'Language')} onBack={onBack}>
      <View style={styles.block}>
        <ScaledText style={[styles.sectionHeader, { color: colors.sectionHeader }]}>
          {text('Aperçu', 'Preview').toUpperCase()}
        </ScaledText>
        <View style={[styles.previewCard, { backgroundColor: colors.card }]}>
          <View style={[styles.previewStage, { backgroundColor: theme.tile }]}>
            <LanguageFlag language={language} preview />
            <ScaledText style={[styles.previewGreeting, { color: colors.label }]}>{preview.greeting}</ScaledText>
            <ScaledText style={[styles.previewSample, { color: colors.secondary }]}>{preview.sample}</ScaledText>
          </View>
        </View>
      </View>

      <View style={styles.block}>
        <ScaledText style={[styles.sectionHeader, { color: colors.sectionHeader }]}>
          {text('Langue de l’app', 'App language').toUpperCase()}
        </ScaledText>
        <View
          style={styles.list}
          accessibilityRole="radiogroup"
          accessibilityLabel={text('Langue de l’app', 'App language')}
        >
          {LANGUAGES.map((lang) => {
            const checked = language === lang;
            const native = languageNativeName(lang);
            const secondary = languageSecondaryName(lang);
            return (
              <Pressable
                key={lang}
                onPress={() => {
                  if (checked) return;
                  tick();
                  setLanguage(lang);
                }}
                accessibilityRole="radio"
                accessibilityState={{ checked }}
                accessibilityLabel={`${native}, ${secondary}`}
                style={({ pressed }) => [
                  styles.card,
                  {
                    backgroundColor: checked
                      ? theme.scheme === 'dark'
                        ? 'rgba(217,119,87,0.18)'
                        : 'rgba(217,119,87,0.10)'
                      : colors.card,
                    borderColor: checked ? theme.accent : colors.separator,
                  },
                  pressed && styles.pressed,
                ]}
              >
                <LanguageFlag language={lang} />
                <View style={styles.cardCopy}>
                  <ScaledText style={[styles.nativeName, { color: colors.label }]}>{native}</ScaledText>
                  <ScaledText style={[styles.secondaryName, { color: colors.secondary }]}>{secondary}</ScaledText>
                </View>
                {checked ? (
                  <View style={[styles.checkBadge, { backgroundColor: theme.accent }]}>
                    <AppIcon name="checkmark" size={12} color={theme.onAccent} />
                  </View>
                ) : (
                  <View style={styles.checkSpacer} />
                )}
              </Pressable>
            );
          })}
        </View>
      </View>
    </SettingsPageChrome>
  );
}

const styles = StyleSheet.create({
  block: {
    marginBottom: 24,
  },
  sectionHeader: {
    fontSize: 13,
    fontWeight: '400',
    marginBottom: 8,
    marginLeft: 20,
    letterSpacing: 0.2,
  },
  previewCard: {
    marginHorizontal: 16,
    borderRadius: 18,
    overflow: 'hidden',
  },
  previewStage: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 28,
    gap: 10,
  },
  previewGreeting: {
    fontSize: 22,
    fontWeight: '600',
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  previewSample: {
    fontSize: 14,
    textAlign: 'center',
  },
  list: {
    gap: 10,
    marginHorizontal: 16,
  },
  card: {
    minHeight: 76,
    borderRadius: 18,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  flag: {
    borderRadius: 4,
    overflow: 'hidden',
  },
  flagFr: {
    width: 36,
    height: 24,
  },
  flagUs: {
    width: 38,
    height: 20,
  },
  flagFrPreview: {
    width: 54,
    height: 36,
    marginBottom: 4,
  },
  flagUsPreview: {
    width: 57,
    height: 30,
    marginBottom: 4,
  },
  cardCopy: {
    flex: 1,
    gap: 2,
  },
  nativeName: {
    fontSize: 18,
    fontWeight: '600',
  },
  secondaryName: {
    fontSize: 14,
  },
  checkBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#D97757',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkSpacer: {
    width: 22,
  },
  pressed: {
    opacity: 0.72,
  },
});
