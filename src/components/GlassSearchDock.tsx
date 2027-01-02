import { GlassView, isGlassEffectAPIAvailable } from 'expo-glass-effect';
import React, { useEffect, useRef } from 'react';
import { Keyboard, Platform, Pressable, StyleSheet, View, type TextInputInstance } from 'react-native';
import { KeyboardEvents, KeyboardStickyView } from 'react-native-keyboard-controller';
import { haptic } from '../haptics';
import { usePreferences } from '../preferences';
import { createThemedStyles, useTheme } from '../theme';
import { AppIcon } from './AppIcon';
import { ScaledTextInput } from './ScaledText';

type Props = {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  onClose: () => void;
  restBottom: number;
  openedOffset: number;
  /** Full-page search stays open when the keyboard hides, including while scrolling. */
  closeOnKeyboardHide?: boolean;
  /** When false, the field stays mounted but does not take focus. */
  active?: boolean;
};

function liquidGlassAvailable(): boolean {
  if (Platform.OS !== 'ios') return false;
  try {
    return isGlassEffectAPIAvailable();
  } catch {
    return false;
  }
}

/** Glass search field and close button, sitting just above the keyboard. */
export function GlassSearchDock({
  value,
  onChange,
  placeholder,
  onClose,
  restBottom,
  openedOffset,
  closeOnKeyboardHide = true,
  active = true,
}: Props) {
  const theme = useTheme();
  const styles = useStyles();
  const { text } = usePreferences();
  const inputRef = useRef<TextInputInstance>(null);
  const useLiquidGlass = liquidGlassAvailable();
  const glassFill = theme.neutralFill;

  useEffect(() => {
    if (!active) {
      inputRef.current?.blur();
      return;
    }
    const timer = setTimeout(() => inputRef.current?.focus(), 40);
    return () => clearTimeout(timer);
  }, [active]);

  useEffect(() => {
    if (!closeOnKeyboardHide) return;
    let shown = false;
    const onShow = () => {
      shown = true;
    };
    const onHide = () => {
      if (!shown) return;
      shown = false;
      onClose();
    };
    const eventName = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const nativeShow = KeyboardEvents.addListener('keyboardDidShow', onShow);
    const show = Keyboard.addListener('keyboardDidShow', onShow);
    const nativeHide = KeyboardEvents.addListener(eventName, onHide);
    const hide = Keyboard.addListener(eventName, onHide);
    return () => {
      nativeShow.remove();
      show.remove();
      nativeHide.remove();
      hide.remove();
    };
  }, [closeOnKeyboardHide, onClose]);

  const field = (
    <>
      <AppIcon name="search" size={18} color={theme.placeholder} />
      <ScaledTextInput
        ref={inputRef}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={theme.placeholder}
        accessibilityLabel={placeholder}
        style={styles.searchInput}
        keyboardAppearance={theme.scheme}
        autoCorrect={false}
        autoCapitalize="none"
        autoFocus={active}
        returnKeyType="search"
      />
    </>
  );

  return (
    <KeyboardStickyView
      offset={{ closed: 0, opened: openedOffset }}
      style={[styles.dock, { bottom: restBottom }]}
      pointerEvents="box-none"
    >
      {useLiquidGlass ? (
        <View style={styles.composerRow}>
          <GlassView
            glassEffectStyle="regular"
            isInteractive={false}
            tintColor={glassFill}
            colorScheme={theme.scheme}
            style={[styles.composer, styles.glassEdge, { backgroundColor: glassFill }]}
          >
            <Pressable style={styles.composerInner} onPress={() => inputRef.current?.focus()}>
              {field}
            </Pressable>
          </GlassView>
          <GlassView
            glassEffectStyle="regular"
            isInteractive={false}
            tintColor={glassFill}
            colorScheme={theme.scheme}
            style={[styles.close, styles.glassEdge, { backgroundColor: glassFill }]}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={text('Fermer la recherche', 'Close search')}
              onPress={() => {
                haptic('tap');
                onClose();
              }}
              style={styles.closeHit}
            >
              <AppIcon name="close" size={20} color={theme.icon} />
            </Pressable>
          </GlassView>
        </View>
      ) : (
        <View style={styles.composerRow}>
          <Pressable style={[styles.composer, styles.composerFallback]} onPress={() => inputRef.current?.focus()}>
            {field}
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={text('Fermer la recherche', 'Close search')}
            onPress={() => {
              haptic('tap');
              onClose();
            }}
            style={[styles.close, styles.closeFallback]}
          >
            <AppIcon name="close" size={20} color={theme.icon} />
          </Pressable>
        </View>
      )}
    </KeyboardStickyView>
  );
}

const useStyles = createThemedStyles((theme) =>
  StyleSheet.create({
    dock: {
      position: 'absolute',
      left: 0,
      right: 0,
      zIndex: 6,
    },
    composerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: 14,
    },
    composer: {
      flex: 1,
      minWidth: 0,
      height: 54,
      borderRadius: 27,
      overflow: 'hidden',
    },
    composerInner: {
      flex: 1,
      height: 54,
      paddingHorizontal: 16,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    glassEdge: {
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.glassBorder,
    },
    composerFallback: {
      paddingHorizontal: 16,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: theme.neutralFill,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.glassBorder,
    },
    searchInput: {
      flex: 1,
      minWidth: 0,
      alignSelf: 'stretch',
      paddingVertical: 0,
      fontSize: 17,
      color: theme.icon,
      ...Platform.select({ web: { outlineStyle: 'none' } as object, default: {} }),
    },
    close: {
      width: 54,
      height: 54,
      borderRadius: 27,
      overflow: 'hidden',
    },
    closeHit: {
      width: 54,
      height: 54,
      alignItems: 'center',
      justifyContent: 'center',
    },
    closeFallback: {
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.neutralFill,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.glassBorder,
    },
  }),
);
