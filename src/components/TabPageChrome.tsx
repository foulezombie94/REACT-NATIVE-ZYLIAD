import { GlassView, isGlassEffectAPIAvailable } from 'expo-glass-effect';
import React, { useCallback, useState } from 'react';
import { Keyboard, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { haptic } from '../haptics';
import { createThemedStyles, useTheme } from '../theme';
import { AppIcon } from './AppIcon';
import { GlassSearchDock } from './GlassSearchDock';
import { ScaledText } from './ScaledText';
import { tabBarHeight } from './TabBar';

const GAP_ABOVE = 10;
const CAPSULE_HEIGHT = 52;
const CAPSULE_HIT = 50;

type Props = {
  title: string;
  searchValue: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder: string;
  addLabel: string;
  onAdd: () => void;
};

function liquidGlassAvailable(): boolean {
  if (Platform.OS !== 'ios') return false;
  try {
    return isGlassEffectAPIAvailable();
  } catch {
    return false;
  }
}

/**
 * Large-title header. Search opens a glass composer just above the keyboard,
 * with a floating close button on the right.
 */
export function TabPageChrome({
  title,
  searchValue,
  onSearchChange,
  searchPlaceholder,
  addLabel,
  onAdd,
}: Props) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const barHeight = tabBarHeight(insets.bottom);
  const [searching, setSearching] = useState(false);

  const closeSearch = useCallback(() => {
    onSearchChange('');
    setSearching(false);
    Keyboard.dismiss();
  }, [onSearchChange]);

  return (
    <>
      <View style={[styles.wrap, { paddingTop: Math.max(insets.top, 12) + 8 }]}>
        <View style={styles.titleRow}>
          <ScaledText style={styles.title} accessibilityRole="header">
            {title}
          </ScaledText>
          <HeaderCapsule
            searchLabel={searchPlaceholder}
            addLabel={addLabel}
            onSearch={() => setSearching(true)}
            onAdd={onAdd}
          />
        </View>
      </View>

      {searching ? (
        <GlassSearchDock
          value={searchValue}
          onChange={onSearchChange}
          placeholder={searchPlaceholder}
          onClose={closeSearch}
          restBottom={GAP_ABOVE}
          openedOffset={barHeight}
        />
      ) : null}
    </>
  );
}

function HeaderCapsule({
  searchLabel,
  addLabel,
  onSearch,
  onAdd,
}: {
  searchLabel: string;
  addLabel: string;
  onSearch: () => void;
  onAdd: () => void;
}) {
  const theme = useTheme();
  const styles = useStyles();
  const useLiquidGlass = liquidGlassAvailable();
  const fill = theme.neutralFill;

  const body = (
    <View style={styles.capsuleInner}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={searchLabel}
        onPress={() => {
          haptic('tap');
          onSearch();
        }}
        style={({ pressed }) => [styles.capsuleHit, pressed && !useLiquidGlass && styles.pressed]}
      >
        <AppIcon name="search" size={22} color={theme.icon} />
      </Pressable>
      <View style={styles.capsuleDivider} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={addLabel}
        onPress={() => {
          haptic('tap');
          onAdd();
        }}
        style={({ pressed }) => [styles.capsuleHit, pressed && !useLiquidGlass && styles.pressed]}
      >
        <AppIcon name="add" size={24} color={theme.icon} />
      </Pressable>
    </View>
  );

  if (useLiquidGlass) {
    return (
      <View style={styles.capsuleHost}>
        <GlassView
          glassEffectStyle="regular"
          isInteractive
          tintColor={fill}
          colorScheme={theme.scheme}
          style={[styles.capsule, styles.capsuleStretch]}
        >
          {body}
        </GlassView>
      </View>
    );
  }

  return <View style={[styles.capsule, styles.capsuleFallback, { backgroundColor: fill }]}>{body}</View>;
}

const useStyles = createThemedStyles((theme) =>
  StyleSheet.create({
    wrap: {
      paddingHorizontal: 16,
      paddingBottom: 12,
      overflow: 'visible',
    },
    titleRow: {
      minHeight: CAPSULE_HEIGHT,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
      overflow: 'visible',
    },
    title: {
      flex: 1,
      fontSize: 34,
      fontWeight: '700',
      letterSpacing: -0.6,
      color: theme.greeting,
    },
    capsuleHost: {
      height: CAPSULE_HEIGHT,
      overflow: 'visible',
    },
    capsule: {
      height: CAPSULE_HEIGHT,
      borderRadius: CAPSULE_HEIGHT / 2,
      overflow: 'hidden',
    },
    capsuleStretch: {
      overflow: 'visible',
      backgroundColor: 'transparent',
    },
    capsuleFallback: {
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.glassBorder,
      shadowColor: '#000',
      shadowOpacity: 0.08,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 2 },
    },
    capsuleInner: {
      height: CAPSULE_HEIGHT,
      flexDirection: 'row',
      alignItems: 'center',
    },
    capsuleHit: {
      width: CAPSULE_HIT,
      height: CAPSULE_HEIGHT,
      alignItems: 'center',
      justifyContent: 'center',
    },
    capsuleDivider: {
      width: StyleSheet.hairlineWidth,
      height: 22,
      backgroundColor: theme.hairline,
    },
    pressed: {
      opacity: 0.55,
    },
  }),
);
