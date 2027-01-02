import { ScaledText } from './ScaledText';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Animated,
  BackHandler,
  Easing,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { haptic } from '../haptics';
import { usePreferences } from '../preferences';
import { createThemedStyles, useTheme } from '../theme';
import { AppIcon, type AppIconName } from './AppIcon';

type Props = {
  pinned: boolean;
  /** False until the conversation exists in the database. */
  saved: boolean;
  onShare: () => void;
  onSearch: () => void;
  onRename: () => void;
  onTogglePin: () => void;
  onDelete: () => void;
  onDismiss: () => void;
};

/** Drops down from the header's "..." button. A plain overlay, so the share sheet can open right after. */
export function ChatMenu({
  pinned,
  saved,
  onShare,
  onSearch,
  onRename,
  onTogglePin,
  onDelete,
  onDismiss,
}: Props) {
  const theme = useTheme();
  const styles = useStyles();
  const { text } = usePreferences();
  const insets = useSafeAreaInsets();
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.spring(progress, {
      toValue: 1,
      useNativeDriver: true,
      damping: 22,
      stiffness: 320,
      mass: 0.8,
    }).start();
  }, [progress]);

  const close = useCallback(
    (action?: () => void) => {
      Animated.timing(progress, {
        toValue: 0,
        duration: 120,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }).start(() => {
        onDismiss();
        action?.();
      });
    },
    [onDismiss, progress],
  );

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      close();
      return true;
    });
    return () => sub.remove();
  }, [close]);

  const items: {
    label: string;
    icon: AppIconName;
    action: () => void;
    needsSaved?: boolean;
    destructive?: boolean;
  }[] = [
    { label: text('Partager', 'Share'), icon: 'share-outline', action: onShare },
    { label: text('Rechercher dans la discussion', 'Search in chat'), icon: 'search-outline', action: onSearch },
    { label: text('Renommer', 'Rename'), icon: 'pencil-outline', action: onRename, needsSaved: true },
    {
      label: pinned ? text('Désépingler', 'Unpin') : text('Épingler', 'Pin'),
      icon: pinned ? 'pin' : 'pin-outline',
      action: onTogglePin,
      needsSaved: true,
    },
    {
      label: text('Supprimer', 'Delete'),
      icon: 'trash-outline',
      action: onDelete,
      needsSaved: true,
      destructive: true,
    },
  ];

  return (
    <View style={StyleSheet.absoluteFill}>
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={() => close()}
        accessibilityRole="button"
        accessibilityLabel={text('Fermer le menu', 'Close menu')}
      />
      <Animated.View
        accessibilityRole="menu"
        style={[
          styles.menu,
          {
            top: Math.max(insets.top, 8) + 56,
            opacity: progress,
            transform: [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }],
          },
        ]}
      >
        {items.map((item) => {
          const disabled = item.needsSaved === true && !saved;
          const color = item.destructive ? theme.error : theme.icon;
          return (
            <React.Fragment key={item.icon}>
              {item.destructive ? <View style={styles.divider} /> : null}
              <Pressable
                disabled={disabled}
                onPress={() => {
                  if (disabled) return;
                  haptic(item.destructive ? 'warning' : 'tap');
                  close(item.action);
                }}
                accessibilityRole="menuitem"
                accessibilityLabel={item.label}
                accessibilityState={{ disabled }}
                style={({ pressed }) => [styles.row, pressed && styles.rowPressed, disabled && styles.rowDisabled]}
              >
                <AppIcon name={item.icon} size={20} color={color} />
                <ScaledText style={[styles.label, { color }]} numberOfLines={1}>
                  {item.label}
                </ScaledText>
              </Pressable>
            </React.Fragment>
          );
        })}
      </Animated.View>
    </View>
  );
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  menu: {
    position: 'absolute',
    right: 16,
    width: 284,
    maxWidth: '85%',
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: theme.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.hairline,
    boxShadow: '0px 10px 32px rgba(0,0,0,0.18)',
    transformOrigin: 'top right',
  },
  row: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 18,
  },
  rowPressed: {
    backgroundColor: theme.pressed,
  },
  rowDisabled: {
    opacity: 0.35,
  },
  label: {
    flex: 1,
    fontSize: 16,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 6,
    backgroundColor: theme.divider,
  },
}));
