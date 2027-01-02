import { ScaledText, ScaledTextInput } from '../../components/ScaledText';
import React, { useMemo } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Switch,
  View,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AccountAvatar } from '../../components/AccountAvatar';
import { haptic } from '../../haptics';
import { usePreferences } from '../../preferences';
import { useTheme } from '../../theme';
import { AppIcon, type AppIconName } from '../../components/AppIcon';

const SETTINGS_CONTENT_MAX_WIDTH = 560;

export function useSettingsColors() {
  const theme = useTheme();

  return useMemo(() => {
    const dark = theme.scheme === 'dark';
    return {
      scheme: theme.scheme,
      accent: theme.accent,
      background: theme.background,
      card: theme.surface,
      separator: dark ? 'rgba(84,84,88,0.65)' : 'rgba(60,60,67,0.12)',
      label: dark ? '#FFFFFF' : '#000000',
      secondary: dark ? 'rgba(235,235,245,0.6)' : 'rgba(60,60,67,0.6)',
      tertiary: dark ? 'rgba(235,235,245,0.3)' : 'rgba(60,60,67,0.3)',
      sectionHeader: dark ? 'rgba(235,235,245,0.55)' : 'rgba(60,60,67,0.55)',
      destructive: '#FF3B30',
      toggleOff: theme.toggleOff,
    };
  }, [theme]);
}

function SettingsRowIcon({ name, color }: { name: AppIconName; color: string }) {
  return (
    <View style={styles.iconSlot}>
      <AppIcon name={name} size={22} color={color} />
    </View>
  );
}

export function SettingsSection({
  title,
  children,
  footer,
}: {
  title?: string;
  children: React.ReactNode;
  footer?: string;
}) {
  const colors = useSettingsColors();
  return (
    <View style={styles.sectionWrap}>
      {title ? (
        <ScaledText style={[styles.sectionHeader, { color: colors.sectionHeader }]}>{title.toUpperCase()}</ScaledText>
      ) : null}
      <View style={[styles.sectionCard, { backgroundColor: colors.card }]}>{children}</View>
      {footer ? <ScaledText style={[styles.sectionFooter, { color: colors.secondary }]}>{footer}</ScaledText> : null}
    </View>
  );
}

function SettingsRowDivider() {
  const colors = useSettingsColors();
  return <View style={[styles.rowDivider, { backgroundColor: colors.separator }]} />;
}

export function SettingsAccountRow({
  name,
  subtitle,
  onPress,
}: {
  name: string;
  subtitle: string;
  onPress: () => void;
}) {
  const colors = useSettingsColors();
  return (
    <Pressable
      onPress={() => {
        haptic('tap');
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${subtitle}`}
      style={({ pressed }) => [styles.accountRow, pressed && styles.rowPressed]}
    >
      <AccountAvatar size={48} />
      <View style={styles.accountCopy}>
        <ScaledText style={[styles.accountName, { color: colors.label }]} numberOfLines={1}>
          {name}
        </ScaledText>
        <ScaledText style={[styles.accountSubtitle, { color: colors.secondary }]} numberOfLines={1}>
          {subtitle}
        </ScaledText>
      </View>
      <AppIcon name="chevron-forward" size={16} color={colors.tertiary} />
    </Pressable>
  );
}

export function SettingsNavRow({
  icon,
  title,
  value,
  onPress,
  showChevron = true,
}: {
  icon: AppIconName;
  title: string;
  value?: string | null;
  onPress: () => void;
  showChevron?: boolean;
}) {
  const colors = useSettingsColors();
  const displayValue = value?.trim() ? value : null;
  return (
    <Pressable
      onPress={() => {
        haptic('tap');
        onPress();
      }}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <SettingsRowIcon name={icon} color={colors.label} />
      <ScaledText style={[styles.rowTitle, { color: colors.label }]} numberOfLines={1}>
        {title}
      </ScaledText>
      <View style={styles.rowTrailing}>
        {displayValue ? (
          <ScaledText style={[styles.rowValue, { color: colors.secondary }]} numberOfLines={1}>
            {displayValue}
          </ScaledText>
        ) : null}
        {showChevron ? (
          <AppIcon name="chevron-forward" size={16} color={colors.tertiary} style={styles.chevron} />
        ) : null}
      </View>
    </Pressable>
  );
}

export function SettingsToggleRow({
  icon,
  title,
  value,
  onValueChange,
}: {
  icon: AppIconName;
  title: string;
  value: boolean;
  onValueChange: (next: boolean) => void;
}) {
  const colors = useSettingsColors();

  const handleChange = (next: boolean) => {
    // iOS Switch already plays the system haptic. Android needs an explicit toggle.
    // Apply "on" first so turning haptics back on can play the confirmation.
    if (next) {
      onValueChange(true);
      if (Platform.OS !== 'ios') haptic('toggleOn');
      return;
    }
    if (Platform.OS !== 'ios') haptic('toggleOff');
    onValueChange(false);
  };

  return (
    <View style={styles.row}>
      <SettingsRowIcon name={icon} color={colors.label} />
      <ScaledText style={[styles.rowTitle, { color: colors.label }]}>{title}</ScaledText>
      <Switch
        value={value}
        onValueChange={handleChange}
        trackColor={{ false: colors.toggleOff, true: colors.accent }}
        ios_backgroundColor={colors.toggleOff}
        thumbColor="#FFFFFF"
        // iOS switches default to the top of the row.
        style={styles.switch}
      />
    </View>
  );
}

export function SettingsChoiceRow({ title, selected, onPress }: { title: string; selected: boolean; onPress: () => void }) {
  const colors = useSettingsColors();
  return (
    <Pressable
      onPress={() => {
        haptic('select');
        onPress();
      }}
      style={({ pressed }) => [styles.choiceRow, pressed && styles.rowPressed]}
    >
      <ScaledText style={[styles.choiceTitle, { color: colors.label }]}>{title}</ScaledText>
      {selected ? <AppIcon name="checkmark" size={18} color={colors.accent} /> : <View style={styles.choiceSpacer} />}
    </Pressable>
  );
}

export function SettingsPageChrome({
  title,
  children,
  onBack,
  scrollEnabled = true,
}: {
  title: string;
  children: React.ReactNode;
  onBack?: () => void;
  scrollEnabled?: boolean;
}) {
  const colors = useSettingsColors();
  const insets = useSafeAreaInsets();
  const { text } = usePreferences();
  return (
    <View style={[styles.pageRoot, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <View style={styles.inlineNavBar}>
        <View style={styles.inlineNav}>
          {onBack ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={text('Retour', 'Back')}
              onPress={() => {
                haptic('tap');
                onBack();
              }}
              hitSlop={12}
              style={styles.backHit}
            >
              <AppIcon name="chevron-back" size={26} color={colors.accent} />
            </Pressable>
          ) : (
            <View style={styles.backHit} />
          )}
          <ScaledText style={[styles.inlineTitle, { color: colors.label }]} numberOfLines={1}>
            {title}
          </ScaledText>
          <View style={styles.backHit} />
        </View>
      </View>
      <KeyboardAwareScrollView
        bottomOffset={24}
        contentContainerStyle={[styles.pageScroll, { paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        scrollEnabled={scrollEnabled}
        showsVerticalScrollIndicator={false}
      >
        {children}
      </KeyboardAwareScrollView>
    </View>
  );
}

export function SettingsField({
  label,
  value,
  onChangeText,
  secureTextEntry,
  multiline,
  editable = true,
}: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  secureTextEntry?: boolean;
  multiline?: boolean;
  editable?: boolean;
}) {
  const colors = useSettingsColors();
  return (
    <View style={styles.fieldBlock}>
      <ScaledText style={[styles.fieldLabel, { color: colors.secondary }]}>{label}</ScaledText>
      <ScaledTextInput
        style={[
          styles.fieldInput,
          { color: colors.label, borderColor: colors.separator },
          multiline && styles.fieldMultiline,
        ]}
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={secureTextEntry}
        multiline={multiline}
        editable={editable}
        placeholderTextColor={colors.tertiary}
        keyboardAppearance={colors.scheme}
      />
    </View>
  );
}

export function SettingsLabeledValue({ label, value }: { label: string; value: string }) {
  const colors = useSettingsColors();
  return (
    <View style={styles.labeledRow}>
      <ScaledText style={[styles.labeledLabel, { color: colors.label }]}>{label}</ScaledText>
      <ScaledText style={[styles.labeledValue, { color: colors.secondary }]}>{value}</ScaledText>
    </View>
  );
}

export function SettingsActionRow({
  icon,
  title,
  destructive,
  onPress,
}: {
  icon: AppIconName;
  title: string;
  destructive?: boolean;
  onPress: () => void;
}) {
  const colors = useSettingsColors();
  const color = destructive ? colors.destructive : colors.accent;
  return (
    <Pressable
      onPress={() => {
        haptic(destructive ? 'warning' : 'tap');
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <SettingsRowIcon name={icon} color={color} />
      <ScaledText style={[styles.rowTitle, { color }]}>{title}</ScaledText>
    </Pressable>
  );
}

export function SettingsVersionFooter({ label }: { label: string }) {
  const colors = useSettingsColors();
  return <ScaledText style={[styles.versionFooter, { color: colors.secondary }]}>{label}</ScaledText>;
}

export function SettingsPrimaryButton({
  title,
  onPress,
  disabled,
  destructive,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  destructive?: boolean;
}) {
  const colors = useSettingsColors();
  return (
    <Pressable
      onPress={() => {
        if (disabled) return;
        haptic(destructive ? 'warning' : 'confirm');
        onPress();
      }}
      disabled={disabled}
      style={({ pressed }) => [
        styles.primaryButton,
        pressed && !disabled && styles.rowPressed,
        disabled && styles.primaryDisabled,
      ]}
    >
      <ScaledText
        style={[
          styles.primaryButtonText,
          destructive ? { color: colors.destructive } : { color: colors.accent },
          disabled && { opacity: 0.45 },
        ]}
      >
        {title}
      </ScaledText>
    </Pressable>
  );
}

export function SettingsGroupedForm({ sections }: { sections: React.ReactNode[] }) {
  return (
    <>
      {sections.map((section, index) => (
        <React.Fragment key={index}>
          {index > 0 ? <View style={styles.sectionGap} /> : null}
          {section}
        </React.Fragment>
      ))}
    </>
  );
}

export function withDividers(rows: React.ReactNode[]) {
  return rows.flatMap((row, index) => {
    if (index === 0) return [row];
    return [<SettingsRowDivider key={`d-${index}`} />, row];
  });
}

const styles = StyleSheet.create({
  sectionWrap: {
    marginBottom: 22,
    width: '100%',
    maxWidth: SETTINGS_CONTENT_MAX_WIDTH,
    alignSelf: 'center',
  },
  sectionHeader: {
    fontSize: 13,
    fontWeight: '500',
    marginBottom: 7,
    marginLeft: 20,
    letterSpacing: 0.4,
  },
  sectionCard: {
    marginHorizontal: 16,
    borderRadius: 16,
    overflow: 'hidden',
  },
  sectionFooter: {
    fontSize: 13,
    marginTop: 8,
    marginHorizontal: 20,
    lineHeight: 18,
  },
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 72,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  accountCopy: {
    flex: 1,
    gap: 2,
  },
  accountName: {
    fontSize: 17,
    fontWeight: '600',
  },
  accountSubtitle: {
    fontSize: 13,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 14,
  },
  switch: {
    alignSelf: 'center',
  },
  rowPressed: {
    opacity: 0.65,
  },
  rowTitle: {
    flex: 1,
    fontSize: 17,
  },
  rowTrailing: {
    flexDirection: 'row',
    alignItems: 'center',
    maxWidth: '46%',
    gap: 4,
  },
  rowValue: {
    fontSize: 17,
    textAlign: 'right',
  },
  chevron: {
    marginLeft: 2,
  },
  rowDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 52,
  },
  iconSlot: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  choiceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  choiceTitle: {
    fontSize: 17,
    flex: 1,
  },
  choiceSpacer: {
    width: 18,
  },
  pageRoot: {
    flex: 1,
  },
  inlineNavBar: {
    width: '100%',
    maxWidth: SETTINGS_CONTENT_MAX_WIDTH,
    alignSelf: 'center',
  },
  inlineNav: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingBottom: 8,
    minHeight: 44,
  },
  backHit: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 17,
    fontWeight: '600',
  },
  pageScroll: {
    paddingHorizontal: 0,
    width: '100%',
    maxWidth: SETTINGS_CONTENT_MAX_WIDTH,
    alignSelf: 'center',
  },
  versionFooter: {
    marginTop: 4,
    marginBottom: 8,
    textAlign: 'center',
    fontSize: 13,
  },
  fieldBlock: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  fieldLabel: {
    fontSize: 13,
    marginBottom: 6,
  },
  fieldInput: {
    fontSize: 17,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  fieldMultiline: {
    minHeight: 96,
    textAlignVertical: 'top',
  },
  labeledRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  labeledLabel: {
    fontSize: 17,
  },
  labeledValue: {
    fontSize: 17,
    flexShrink: 1,
    textAlign: 'right',
  },
  primaryButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  primaryButtonText: {
    fontSize: 17,
    fontWeight: '600',
  },
  primaryDisabled: {
    opacity: 0.5,
  },
  sectionGap: {
    height: 8,
  },
});