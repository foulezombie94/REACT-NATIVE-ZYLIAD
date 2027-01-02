import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/**
 * Semantic haptics. Each kind maps to the system pattern Apple and Android
 * already use for that meaning, so the same action always feels the same.
 *
 * tap        light button / small control
 * select     tab, chip, picker, list choice
 * confirm    send, save, primary action
 * longPress  hold to select or open a secondary action
 * toggleOn   switch turned on (Android; iOS Switch already plays this)
 * toggleOff  switch turned off (Android; iOS Switch already plays this)
 * success    a task finished
 * warning    a destructive or cautionary action
 * error      a task failed
 */
export type HapticKind =
  | 'tap'
  | 'select'
  | 'confirm'
  | 'longPress'
  | 'toggleOn'
  | 'toggleOff'
  | 'success'
  | 'warning'
  | 'error';

let enabled = true;

export function setHapticsEnabled(next: boolean) {
  enabled = next;
}

export function hapticsAreEnabled() {
  return enabled;
}

function androidType(kind: HapticKind): Haptics.AndroidHaptics {
  switch (kind) {
    case 'tap':
      return Haptics.AndroidHaptics.Virtual_Key;
    case 'select':
      return Haptics.AndroidHaptics.Segment_Tick;
    case 'confirm':
    case 'success':
      return Haptics.AndroidHaptics.Confirm;
    case 'longPress':
      return Haptics.AndroidHaptics.Long_Press;
    case 'toggleOn':
      return Haptics.AndroidHaptics.Toggle_On;
    case 'toggleOff':
      return Haptics.AndroidHaptics.Toggle_Off;
    case 'warning':
      return Haptics.AndroidHaptics.Context_Click;
    case 'error':
      return Haptics.AndroidHaptics.Reject;
  }
}

function playNative(kind: HapticKind): Promise<void> {
  if (Platform.OS === 'android') {
    return Haptics.performAndroidHapticsAsync(androidType(kind));
  }

  switch (kind) {
    case 'tap':
      return Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    case 'select':
    case 'toggleOn':
    case 'toggleOff':
      return Haptics.selectionAsync();
    case 'confirm':
    case 'longPress':
      return Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    case 'success':
      return Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    case 'warning':
      return Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    case 'error':
      return Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  }
}

export function haptic(kind: HapticKind) {
  if (!enabled) return;
  void playNative(kind).catch(() => {});
}

/** Plays the haptic, then runs the handler. Use on button presses. */
export function withHaptic(kind: HapticKind, handler?: () => void) {
  return () => {
    haptic(kind);
    handler?.();
  };
}
