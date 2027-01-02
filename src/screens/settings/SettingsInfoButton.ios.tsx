import {
  Button,
  Divider,
  Host,
  Label,
  Menu,
  RNHostView,
  Text,
  VStack,
} from '@expo/ui/swift-ui';
import { font, foregroundStyle, frame } from '@expo/ui/swift-ui/modifiers';
import * as Clipboard from 'expo-clipboard';
import React from 'react';
import { StyleSheet } from 'react-native';
import { AppIcon } from '../../components/AppIcon';
import { GlassCircleButton } from '../../components/GlassCircleButton';
import { haptic } from '../../haptics';
import { usePreferences } from '../../preferences';
import {
  APP_NAME,
  APP_VERSION_LABEL,
  settingsInfoLabels,
} from './settingsInfo';
import { useSettingsColors } from './SettingsUi';

export function SettingsInfoButton() {
  const { text } = usePreferences();
  const colors = useSettingsColors();
  const labels = settingsInfoLabels(text);
  const noop = () => {
    // Buttons stay tappable; the pages behind them are not wired yet.
  };
  const copyVersion = () => {
    haptic('success');
    void Clipboard.setStringAsync(`${APP_NAME} ${APP_VERSION_LABEL}`);
  };

  return (
    <Host style={styles.host} ignoreSafeArea="all">
      <Menu
        modifiers={[frame({ width: 44, height: 44 })]}
        label={
          <RNHostView matchContents>
            <GlassCircleButton decorative accessibilityLabel={labels.title}>
              <AppIcon name="information-circle-outline" size={20} color={colors.label} />
            </GlassCircleButton>
          </RNHostView>
        }
      >
        <Button label={labels.terms} systemImage="doc.text" onPress={noop} />
        <Button label={labels.privacy} systemImage="lock" onPress={noop} />
        <Button label={labels.report} systemImage="flag" onPress={noop} />
        <Divider />
        <Button onPress={copyVersion}>
          <Label systemImage="doc.on.doc">
            <VStack alignment="leading" spacing={1}>
              <Text modifiers={[font({ family: 'Geist', size: 16 })]}>{APP_NAME}</Text>
              <Text
                modifiers={[
                  font({ family: 'Geist Mono', size: 13 }),
                  foregroundStyle({ type: 'hierarchical', style: 'secondary' }),
                ]}
              >
                {APP_VERSION_LABEL}
              </Text>
            </VStack>
          </Label>
        </Button>
      </Menu>
    </Host>
  );
}

const styles = StyleSheet.create({
  host: {
    width: 44,
    height: 44,
  },
});
