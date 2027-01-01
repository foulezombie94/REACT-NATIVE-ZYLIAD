import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePreferences } from '../preferences';
import { useTheme } from '../theme';
import { GlassCircleButton } from './GlassCircleButton';
import { AppIcon } from './AppIcon';

type ChatHeaderProps = {
  onMenu: () => void;
  /** Opens the conversation menu; omitted until a conversation has started. */
  onMore?: () => void;
};

export function ChatHeader({ onMenu, onMore }: ChatHeaderProps) {
  const theme = useTheme();
  const { text } = usePreferences();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.bar, { paddingTop: Math.max(insets.top, 8) + 4 }]}>
      <GlassCircleButton accessibilityLabel={text('Menu', 'Menu')} onPress={onMenu}>
        <AppIcon name="menu" size={22} color={theme.icon} />
      </GlassCircleButton>
      {onMore ? (
        <GlassCircleButton
          accessibilityLabel={text('Options de la discussion', 'Chat options')}
          onPress={onMore}
        >
          <AppIcon name="ellipsis-horizontal" size={22} color={theme.icon} />
        </GlassCircleButton>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 6,
  },
});
