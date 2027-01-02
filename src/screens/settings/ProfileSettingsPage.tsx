import { ScaledText } from '../../components/ScaledText';
import * as Haptics from 'expo-haptics';
import React, { useEffect } from 'react';
import {
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { refreshCredits } from '../../api/session';
import { AccountAvatar } from '../../components/AccountAvatar';
import { AVATAR_COLORS } from '../../data/avatar';
import { usePreferences } from '../../preferences';
import { useTheme } from '../../theme';
import { formatCredits } from './creditsFormat';
import { SettingsPageChrome, useSettingsColors } from './SettingsUi';
import type { SettingsSession } from './useSettingsSession';

function accountName(session: SettingsSession, guest: string): string {
  const displayName = session.displayName?.trim();
  if (displayName) return displayName;
  const email = session.email?.trim();
  if (email) return email.split('@')[0] ?? email;
  return guest;
}

export function ProfileSettingsPage({
  session,
  onBack,
  onSignIn,
}: {
  session: SettingsSession;
  onBack: () => void;
  onSignIn: () => void;
}) {
  const theme = useTheme();
  const colors = useSettingsColors();
  const { text, hapticsEnabled } = usePreferences();
  const signedIn = session.isSignedIn;
  const name = accountName(session, text('Invité', 'Guest'));
  const email = session.email?.trim() || null;
  const credits = session.credits != null ? formatCredits(session.credits) : '—';

  useEffect(() => {
    if (signedIn) {
      void refreshCredits();
    }
  }, [signedIn]);

  const tick = () => {
    if (hapticsEnabled) {
      void Haptics.selectionAsync();
    }
  };

  return (
    <SettingsPageChrome title={text('Profil', 'Profile')} onBack={onBack}>
      <View style={[styles.identityCard, { backgroundColor: colors.card }]}>
        <View style={[styles.identityStage, { backgroundColor: theme.tile }]}>
          <AccountAvatar size={84} />
          <ScaledText style={[styles.identityName, { color: colors.label }]} numberOfLines={1}>
            {name}
          </ScaledText>
          <ScaledText style={[styles.identityEmail, { color: colors.secondary }]} numberOfLines={1}>
            {signedIn ? email ?? text('E-mail indisponible', 'Email unavailable') : text('Non connecté', 'Not signed in')}
          </ScaledText>
          <AvatarColorRow />
        </View>
      </View>

      {signedIn ? (
        <View style={styles.factRow}>
          <View style={[styles.factCard, { backgroundColor: colors.card, borderColor: colors.separator }]}>
            <ScaledText style={[styles.factLabel, { color: colors.secondary }]}>{text('E-mail', 'Email')}</ScaledText>
            <ScaledText style={[styles.factValue, { color: colors.label }]} numberOfLines={2}>
              {email ?? '—'}
            </ScaledText>
          </View>
          <View style={[styles.factCard, { backgroundColor: colors.card, borderColor: colors.separator }]}>
            <ScaledText style={[styles.factLabel, { color: colors.secondary }]}>{text('Crédits', 'Credits')}</ScaledText>
            <ScaledText style={[styles.factCredits, { color: theme.greeting }]}>{credits}</ScaledText>
          </View>
        </View>
      ) : null}

      <Pressable
        onPress={() => {
          tick();
          if (signedIn) {
            void session.signOut();
          } else {
            onSignIn();
          }
        }}
        style={({ pressed }) => [
          styles.action,
          { backgroundColor: colors.card, borderColor: colors.separator },
          pressed && styles.pressed,
        ]}
      >
        <ScaledText style={[styles.actionText, { color: signedIn ? colors.destructive : theme.accent }]}>
          {signedIn ? text('Se déconnecter', 'Log out') : text('Se connecter', 'Sign in')}
        </ScaledText>
      </Pressable>

      {session.authMessage ? (
        <ScaledText style={[styles.message, { color: colors.secondary }]}>{session.authMessage}</ScaledText>
      ) : null}
    </SettingsPageChrome>
  );
}

function AvatarColorRow() {
  const { text, avatarColor, setAvatarColor, hapticsEnabled } = usePreferences();
  const colors = useSettingsColors();
  return (
    <View style={styles.swatches} accessibilityRole="radiogroup">
      {AVATAR_COLORS.map((color, index) => {
        const checked = color === avatarColor;
        return (
          <Pressable
            key={color}
            onPress={() => {
              if (hapticsEnabled) {
                void Haptics.selectionAsync();
              }
              setAvatarColor(color);
            }}
            accessibilityRole="radio"
            accessibilityState={{ checked }}
            accessibilityLabel={text(`Couleur ${index + 1}`, `Color ${index + 1}`)}
            style={[styles.swatchRing, { borderColor: checked ? colors.label : 'transparent' }]}
          >
            <View style={[styles.swatch, { backgroundColor: color, borderColor: colors.separator }]} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  identityCard: {
    marginHorizontal: 16,
    marginBottom: 14,
    borderRadius: 18,
    overflow: 'hidden',
  },
  identityStage: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 22,
    gap: 8,
  },
  identityName: {
    marginTop: 8,
    fontSize: 24,
    fontWeight: '600',
    letterSpacing: -0.4,
    textAlign: 'center',
  },
  identityEmail: {
    fontSize: 15,
    textAlign: 'center',
  },
  swatches: {
    marginTop: 10,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
    maxWidth: 4 * 40 + 3 * 10,
  },
  swatchRing: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatch: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: StyleSheet.hairlineWidth,
  },
  factRow: {
    flexDirection: 'row',
    gap: 10,
    marginHorizontal: 16,
    marginBottom: 14,
  },
  factCard: {
    flex: 1,
    minHeight: 108,
    borderRadius: 18,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    paddingVertical: 14,
    justifyContent: 'space-between',
    gap: 10,
  },
  factLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  factValue: {
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 20,
  },
  factCredits: {
    fontSize: 28,
    fontWeight: '600',
    letterSpacing: -0.4,
  },
  action: {
    marginHorizontal: 16,
    minHeight: 52,
    borderRadius: 18,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionText: {
    fontSize: 17,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.72,
  },
  message: {
    marginTop: 14,
    marginHorizontal: 20,
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
});
