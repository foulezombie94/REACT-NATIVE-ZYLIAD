import { MenuView } from '@expo/ui/community/menu';
import * as Clipboard from 'expo-clipboard';
import React from 'react';
import { AppIcon } from '../../components/AppIcon';
import { GlassCircleButton } from '../../components/GlassCircleButton';
import { usePreferences } from '../../preferences';
import { APP_NAME, APP_VERSION_LABEL, settingsInfoLabels } from './settingsInfo';
import { useSettingsColors } from './SettingsUi';

export function SettingsInfoButton() {
  const { text } = usePreferences();
  const colors = useSettingsColors();
  const labels = settingsInfoLabels(text);

  return (
    <MenuView
      style={{ width: 44, height: 44 }}
      actions={[
        { id: 'terms', title: labels.terms },
        { id: 'privacy', title: labels.privacy },
        { id: 'report', title: labels.report },
        {
          id: 'copy',
          title: `${APP_NAME}  ${APP_VERSION_LABEL}`,
        },
      ]}
      onPressAction={({ nativeEvent }) => {
        if (nativeEvent.event === 'copy') {
          void Clipboard.setStringAsync(`${APP_NAME} ${APP_VERSION_LABEL}`);
        }
      }}
    >
      <GlassCircleButton decorative accessibilityLabel={labels.title}>
        <AppIcon name="information-circle-outline" size={20} color={colors.label} />
      </GlassCircleButton>
    </MenuView>
  );
}
