import * as Haptics from 'expo-haptics';
import { Slider } from '@expo/ui/community/slider';
import React from 'react';
import {
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { AppIcon, type AppIconName } from '../../components/AppIcon';
import {
  ScaledText,
  TEXT_SCALE_MAX,
  TEXT_SCALE_MIN,
} from '../../components/ScaledText';
import { usePreferences } from '../../preferences';
import { themeForScheme, useTheme, type Theme } from '../../theme';
import type { AppAppearance } from '../../types';
import { AccentColorPicker } from './AccentColorPicker';
import { SettingsPageChrome, useSettingsColors } from './SettingsUi';

const APPEARANCES: AppAppearance[] = ['system', 'light', 'dark'];

export function AppearanceSettingsPage({ onBack }: { onBack: () => void }) {
  const theme = useTheme();
  const colors = useSettingsColors();
  const {
    text,
    appearance,
    setAppearance,
    accentColor,
    setAccentColor,
    textScale,
    setTextScale,
    hapticsEnabled,
    language,
  } = usePreferences();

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

  const icon = (value: AppAppearance): AppIconName => {
    switch (value) {
      case 'system':
        return 'contrast';
      case 'light':
        return 'sunny';
      case 'dark':
        return 'moon';
    }
  };

  const tick = () => {
    if (hapticsEnabled) {
      void Haptics.selectionAsync();
    }
  };

  return (
    <SettingsPageChrome title={text('Apparence', 'Appearance')} onBack={onBack}>
      <View
        style={styles.themeRow}
        accessibilityRole="radiogroup"
        accessibilityLabel={text('Thème', 'Theme')}
      >
        {APPEARANCES.map((value) => {
          const checked = appearance === value;
          return (
            <Pressable
              key={value}
              onPress={() => {
                if (checked) return;
                tick();
                setAppearance(value);
              }}
              accessibilityRole="radio"
              accessibilityState={{ checked }}
              accessibilityLabel={label(value)}
              style={({ pressed }) => [styles.themeChoice, pressed && styles.pressed]}
            >
              <View
                style={[
                  styles.themeTile,
                  {
                    backgroundColor: checked
                      ? theme.scheme === 'dark'
                        ? '#3A3A36'
                        : '#FFFFFF'
                      : theme.scheme === 'dark'
                        ? '#242422'
                        : '#F1F0EE',
                    borderColor: checked ? theme.accent : 'transparent',
                  },
                ]}
              >
                <ThemePreview appearance={value} />
                <View style={styles.themeIcon}>
                  <AppIcon
                    name={icon(value)}
                    size={18}
                    color={checked ? colors.label : colors.secondary}
                  />
                </View>
              </View>
              <ScaledText style={[styles.themeLabel, { color: checked ? colors.label : colors.secondary }]}>
                {label(value)}
              </ScaledText>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.block}>
        <View style={[styles.accentOpen, { backgroundColor: colors.card }]}>
          <ScaledText style={[styles.accentOpenTitle, { color: colors.label }]}>
            {text('Couleur d’accentuation', 'Accent color')}
          </ScaledText>
          <AccentColorPicker
            value={accentColor}
            language={language}
            scheme={theme.scheme}
            accessibilityLabel={text('Couleur d’accentuation', 'Accent color')}
            onChange={(value) => {
              tick();
              setAccentColor(value);
            }}
          />
        </View>
      </View>

      <View style={styles.block}>
        <ScaledText style={[styles.sectionHeader, { color: colors.sectionHeader }]}>
          {text('Taille du texte', 'Text size').toUpperCase()}
        </ScaledText>
        <View style={[styles.sizeCard, { backgroundColor: colors.card }]}>
          <TextSizeSlider
            value={textScale}
            onChange={setTextScale}
            tint={theme.accent}
            labelColor={colors.secondary}
            accessibilityLabel={text('Taille du texte', 'Text size')}
          />
        </View>
      </View>

      <View style={[styles.previewCard, { backgroundColor: theme.surface }]}>
        <View style={[styles.userBubble, { backgroundColor: theme.userBubble }]}>
          <ScaledText style={[styles.userText, { color: theme.userBubbleText }]}>
            {text('Montre-moi un plan de tournage.', 'Show me a shooting plan.')}
          </ScaledText>
        </View>
        <ScaledText style={[styles.assistantText, { color: theme.greeting }]}>
          {text(
            'Voici une première version, claire et courte, prête à être tournée.',
            'Here is a first version, clear and short, ready to shoot.',
          )}
        </ScaledText>
        <View style={[styles.previewPill, { backgroundColor: theme.tile }]}>
          <ScaledText style={[styles.previewPillText, { color: theme.sidebarSecondary }]}>
            {text('Aperçu', 'Preview')}
          </ScaledText>
        </View>
      </View>

    </SettingsPageChrome>
  );
}

function TextSizeSlider({
  value,
  onChange,
  tint,
  labelColor,
  accessibilityLabel,
}: {
  value: number;
  onChange: (value: number) => void;
  tint: string;
  labelColor: string;
  accessibilityLabel: string;
}) {
  return (
    <View style={styles.sizeRow}>
      <ScaledText style={[styles.sizeSmall, { color: labelColor }]} allowFontScaling={false}>
        A
      </ScaledText>
      <Slider
        value={value}
        minimumValue={TEXT_SCALE_MIN}
        maximumValue={TEXT_SCALE_MAX}
        step={0}
        onValueChange={onChange}
        minimumTrackTintColor={tint}
        accessibilityLabel={accessibilityLabel}
        style={styles.sizeSlider}
      />
      <ScaledText style={[styles.sizeLarge, { color: labelColor }]} allowFontScaling={false}>
        A
      </ScaledText>
    </View>
  );
}

function ThemePreview({ appearance }: { appearance: AppAppearance }) {
  if (appearance === 'system') {
    return (
      <View style={styles.splitPreview}>
        <MiniChat palette={themeForScheme('light')} />
        <MiniChat palette={themeForScheme('dark')} />
      </View>
    );
  }
  return <MiniChat palette={themeForScheme(appearance)} />;
}

function MiniChat({ palette }: { palette: Theme }) {
  return (
    <View style={[styles.miniChat, { backgroundColor: palette.background }]}>
      <View style={[styles.miniBubble, { backgroundColor: palette.userBubble }]} />
      <View style={[styles.miniLine, { backgroundColor: palette.greeting, width: '78%' }]} />
      <View style={[styles.miniLine, { backgroundColor: palette.greeting, width: '54%', opacity: 0.45 }]} />
      <View style={[styles.miniComposer, { backgroundColor: palette.surface, borderColor: palette.hairline }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  themeRow: {
    flexDirection: 'row',
    gap: 10,
    marginHorizontal: 16,
    marginBottom: 16,
  },
  themeChoice: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
  },
  themeTile: {
    width: '100%',
    height: 118,
    borderRadius: 18,
    borderWidth: 1.5,
    overflow: 'hidden',
    padding: 8,
  },
  themeIcon: {
    position: 'absolute',
    right: 8,
    bottom: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(127,127,127,0.16)',
  },
  themeLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  splitPreview: {
    flex: 1,
    flexDirection: 'row',
    borderRadius: 12,
    overflow: 'hidden',
  },
  miniChat: {
    flex: 1,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingTop: 10,
    paddingBottom: 8,
    gap: 6,
  },
  miniBubble: {
    alignSelf: 'flex-end',
    width: '62%',
    height: 16,
    borderRadius: 8,
  },
  miniLine: {
    height: 5,
    borderRadius: 3,
    opacity: 0.7,
  },
  miniComposer: {
    marginTop: 'auto',
    height: 14,
    borderRadius: 7,
    borderWidth: StyleSheet.hairlineWidth,
  },
  sizeCard: {
    marginHorizontal: 16,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  sizeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 44,
  },
  sizeSmall: {
    fontSize: 13,
    fontWeight: '600',
    width: 16,
    textAlign: 'center',
  },
  sizeLarge: {
    fontSize: 22,
    fontWeight: '600',
    width: 22,
    textAlign: 'center',
  },
  sizeSlider: {
    flex: 1,
    height: 44,
  },
  previewCard: {
    marginHorizontal: 16,
    marginBottom: 24,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 16,
    gap: 14,
  },
  userBubble: {
    alignSelf: 'flex-end',
    maxWidth: '86%',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  userText: {
    fontSize: 16,
    lineHeight: 22,
  },
  assistantText: {
    fontSize: 16,
    lineHeight: 23,
  },
  previewPill: {
    alignSelf: 'center',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  previewPillText: {
    fontSize: 13,
    fontWeight: '600',
  },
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
  accentOpen: {
    marginHorizontal: 16,
    minHeight: 52,
    borderRadius: 18,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  accentOpenTitle: {
    flex: 1,
    fontSize: 17,
  },
  pressed: {
    opacity: 0.72,
  },
});
