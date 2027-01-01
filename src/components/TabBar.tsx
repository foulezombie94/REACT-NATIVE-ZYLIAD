import * as Haptics from 'expo-haptics';
import React, { useCallback, useMemo, useState } from 'react';
import {
  Animated,
  LayoutChangeEvent,
  PanResponder,
  Pressable,
  StyleSheet,
  View,
  type GestureResponderEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { appTabs, tabTitle } from '../data/tabs';
import { usePreferences } from '../preferences';
import { createThemedStyles } from '../theme';
import type { AppTab } from '../types';
import { TabIcon } from './TabIcon';

const PILL_WIDTH = 68;
const PILL_HEIGHT = 38;
const BAR_HEIGHT = 54;
const H_PADDING = 18;

/** Height including the home indicator area. */
export function tabBarHeight(bottomInset: number): number {
  return Math.max(BAR_HEIGHT, 50 + Math.max(bottomInset, 8));
}

type Props = {
  selection: AppTab;
  onChange: (tab: AppTab) => void;
  onLongPress?: (tab: AppTab) => void;
};

export function TabBar({ selection, onChange, onLongPress }: Props) {
  const styles = useStyles();
  const { text, hapticsEnabled } = usePreferences();
  const insets = useSafeAreaInsets();
  const [barWidth, setBarWidth] = useState(0);
  const pillX = useMemo(() => new Animated.Value(0), []);

  const selectedIndex = appTabs.indexOf(selection);

  const layoutPill = useCallback(
    (width: number, index: number, animate: boolean) => {
      if (width <= 0) return;
      const slot = (width - H_PADDING * 2) / appTabs.length;
      const target = H_PADDING + index * slot + (slot - PILL_WIDTH) / 2;
      if (animate) {
        Animated.spring(pillX, {
          toValue: target,
          useNativeDriver: true,
          speed: 28,
          bounciness: 0,
        }).start();
      } else {
        pillX.setValue(target);
      }
    },
    [pillX],
  );

  const onBarLayout = (event: LayoutChangeEvent) => {
    const { width } = event.nativeEvent.layout;
    setBarWidth(width);
    layoutPill(width, selectedIndex, false);
  };

  const selectTab = useCallback(
    (tab: AppTab, animate = true) => {
      if (tab === selection) return;
      const index = appTabs.indexOf(tab);
      layoutPill(barWidth, index, animate);
      onChange(tab);
      if (hapticsEnabled) {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    },
    [barWidth, hapticsEnabled, layoutPill, onChange, selection],
  );

  React.useEffect(() => {
    layoutPill(barWidth, selectedIndex, true);
  }, [barWidth, layoutPill, selectedIndex]);

  const tabAtX = useCallback(
    (x: number) => {
      const usable = Math.max(barWidth - H_PADDING * 2, 1);
      const slot = usable / appTabs.length;
      const index = Math.min(
        Math.max(Math.floor((x - H_PADDING) / slot), 0),
        appTabs.length - 1,
      );
      return appTabs[index];
    },
    [barWidth],
  );

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_e, gesture) =>
          barWidth > 0 && Math.abs(gesture.dx) > 12,
        onPanResponderGrant: (event: GestureResponderEvent) => {
          selectTab(tabAtX(event.nativeEvent.locationX), true);
        },
        onPanResponderMove: (event: GestureResponderEvent) => {
          selectTab(tabAtX(event.nativeEvent.locationX), true);
        },
      }),
    [barWidth, selectTab, tabAtX],
  );

  return (
    <View
      style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 8) }]}
      onLayout={onBarLayout}
      accessibilityLabel={text('Onglets', 'Tabs')}
      accessible
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.pill,
          {
            transform: [{ translateX: pillX }],
          },
        ]}
      />
      <View style={styles.row} {...panResponder.panHandlers}>
        {appTabs.map((tab) => {
          const selected = tab === selection;
          return (
            <Pressable
              key={tab}
              onPress={() => selectTab(tab, true)}
              onLongPress={() => onLongPress?.(tab)}
              delayLongPress={450}
              style={styles.tabButton}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={tabTitle(tab, text)}
            >
              <TabIcon tab={tab} selected={selected} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  bar: {
    minHeight: BAR_HEIGHT,
    backgroundColor: theme.background,
    paddingHorizontal: H_PADDING,
    paddingTop: 6,
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
  },
  pill: {
    position: 'absolute',
    top: 6 + (44 - PILL_HEIGHT) / 2,
    left: 0,
    width: PILL_WIDTH,
    height: PILL_HEIGHT,
    borderRadius: PILL_HEIGHT / 2,
    backgroundColor: theme.tabPill,
  },
  tabButton: {
    flex: 1,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));