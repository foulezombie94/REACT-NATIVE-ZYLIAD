import { ScaledText } from '../../components/ScaledText';
import * as Clipboard from 'expo-clipboard';
import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { AppIcon } from '../../components/AppIcon';
import { GlassCircleButton } from '../../components/GlassCircleButton';
import { haptic } from '../../haptics';
import { usePreferences } from '../../preferences';
import { APP_NAME, APP_VERSION_LABEL, settingsInfoLabels } from './settingsInfo';
import { useSettingsColors } from './SettingsUi';

export function SettingsInfoButton() {
  const { text } = usePreferences();
  const colors = useSettingsColors();
  const labels = settingsInfoLabels(text);
  const [open, setOpen] = useState(false);

  const close = () => setOpen(false);

  return (
    <>
      <GlassCircleButton accessibilityLabel={labels.title} onPress={() => setOpen(true)}>
        <AppIcon name="information-circle-outline" size={20} color={colors.label} />
      </GlassCircleButton>
      <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
        <Pressable style={styles.scrim} onPress={close} accessibilityLabel={labels.cancel}>
          <Pressable
            style={[styles.sheet, { backgroundColor: colors.card }]}
            onPress={(event) => event.stopPropagation()}
          >
            {[labels.terms, labels.privacy, labels.report].map((label) => (
              <Pressable
                key={label}
                accessibilityRole="button"
                accessibilityLabel={label}
                onPress={() => {
                  haptic('tap');
                  close();
                }}
                style={({ pressed }) => [styles.action, pressed && styles.pressed]}
              >
                <ScaledText style={[styles.actionLabel, { color: colors.accent }]}>{label}</ScaledText>
              </Pressable>
            ))}
            <View style={styles.meta}>
              <ScaledText style={[styles.appName, { color: colors.label }]}>{APP_NAME}</ScaledText>
              <ScaledText mono style={[styles.version, { color: colors.secondary }]}>{APP_VERSION_LABEL}</ScaledText>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={labels.copy}
              onPress={() => {
                haptic('success');
                void Clipboard.setStringAsync(`${APP_NAME} ${APP_VERSION_LABEL}`);
                close();
              }}
              style={({ pressed }) => [styles.action, pressed && styles.pressed]}
            >
              <ScaledText style={[styles.actionLabel, { color: colors.accent }]}>{labels.copy}</ScaledText>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={labels.cancel}
              onPress={() => {
                haptic('tap');
                close();
              }}
              style={({ pressed }) => [styles.action, pressed && styles.pressed]}
            >
              <ScaledText style={[styles.cancelLabel, { color: colors.label }]}>{labels.cancel}</ScaledText>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  scrim: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.28)',
    padding: 12,
  },
  sheet: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  meta: {
    alignItems: 'center',
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(60,60,67,0.18)',
  },
  appName: {
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '600',
  },
  version: {
    textAlign: 'center',
    fontSize: 13,
    marginTop: 2,
  },
  action: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(60,60,67,0.18)',
  },
  actionLabel: {
    fontSize: 17,
  },
  cancelLabel: {
    fontSize: 17,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.65,
  },
});
