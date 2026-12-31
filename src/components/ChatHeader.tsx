import React from 'react';
import { StyleSheet, View } from 'react-native';
import { usePreferences } from '../preferences';
import { theme } from '../theme';
import { GlassCircleButton } from './GlassCircleButton';

type ChatHeaderProps = {
  onMenu: () => void;
  onIncognito: () => void;
};

export function ChatHeader({ onMenu, onIncognito }: ChatHeaderProps) {
  const { text } = usePreferences();

  return (
    <View style={styles.bar}>
      <GlassCircleButton accessibilityLabel={text('Menu', 'Menu')} onPress={onMenu}>
        <ChatHeaderMenuIcon />
      </GlassCircleButton>
      <View style={styles.spacer} />
      <GlassCircleButton
        accessibilityLabel={text('Discussion incognito', 'Incognito chat')}
        onPress={onIncognito}
      >
        <ChatHeaderGhostIcon size={20} />
      </GlassCircleButton>
    </View>
  );
}

function ChatHeaderMenuIcon() {
  return (
    <View style={styles.menuIcon} accessible={false} importantForAccessibility="no-hide-descendants">
      <View style={styles.menuLine} />
      <View style={styles.menuLine} />
    </View>
  );
}

function ChatHeaderGhostIcon({ size = 20, color = theme.icon }: { size?: number; color?: string }) {
  const eye = size * 0.145;
  const stroke = size * 0.078;
  const width = size * 0.92;

  return (
    <View
      style={[
        styles.ghost,
        {
          width,
          height: size,
          borderWidth: stroke,
          borderColor: color,
          borderTopLeftRadius: width / 2,
          borderTopRightRadius: width / 2,
          borderBottomLeftRadius: size * 0.22,
          borderBottomRightRadius: size * 0.22,
        },
      ]}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      <View style={[styles.ghostEyes, { gap: size * 0.24, marginTop: size * 0.14 }]}>
        <View style={{ width: eye, height: eye, borderRadius: eye / 2, backgroundColor: color }} />
        <View style={{ width: eye, height: eye, borderRadius: eye / 2, backgroundColor: color }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 6,
    gap: 10,
  },
  spacer: {
    flex: 1,
  },
  menuIcon: {
    gap: 4.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuLine: {
    width: 15,
    height: 1.55,
    borderRadius: 1,
    backgroundColor: theme.icon,
  },
  ghost: {
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  ghostEyes: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});