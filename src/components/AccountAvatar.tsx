import { ScaledText } from './ScaledText';
import React from 'react';
import {
  StyleSheet,
  View,
} from 'react-native';
import { useSession } from '../api/session';
import { avatarInitials, defaultAvatarColor } from '../data/avatar';
import { usePreferences } from '../preferences';
import { brand } from '../theme';
import { AppIcon } from './AppIcon';

type Props = {
  size: number;
};

/** Account initials on the chosen color, or a person icon when no name is known. */
export function AccountAvatar({ size }: Props) {
  const session = useSession();
  const { avatarColor } = usePreferences();
  const initials = avatarInitials(session.displayName?.trim() || session.email || '');

  return (
    <View
      style={[
        styles.circle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: avatarColor ?? defaultAvatarColor(initials),
        },
      ]}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      {initials ? (
        <ScaledText style={[styles.initials, { fontSize: size * 0.4 }]} allowFontScaling={false}>
          {initials}
        </ScaledText>
      ) : (
        <AppIcon name="person" size={size * 0.5} color={brand.white} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: brand.white,
    fontWeight: '600',
  },
});
