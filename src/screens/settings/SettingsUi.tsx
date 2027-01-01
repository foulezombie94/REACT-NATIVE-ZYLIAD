import * as Haptics from 'expo-haptics';
import React, { useMemo } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePreferences } from '../../preferences';
import { brand, useTheme } from '../../theme';
import { AppIcon, type AppIconName } from '../../components/AppIcon';

export const settingsIconTints = {
  profile: '#598CE2',
  credits: '#33AD73',
  generation: brand.spark,
  language: '#337AF5',
  appearance: '#7366E6',
  notifications: '#F25252',
  privacy: '#737880',
  haptics: '#598CE2',
  about: '#737880',
} as const;

export function useSettingsColors() {
  const theme = useTheme();

  return useMemo(() => {
    const dark = theme.scheme === 'dark';
    return {
      scheme: theme.scheme,
      background: theme.background,
      card: theme.surface,
      separator: dark ? 'rgba(84,84,88,0.65)' : 'rgba(60,60,67,0.12)',
      label: dark ? '#FFFFFF' : '#000000',
      secondary: dark ? 'rgba(235,235,245,0.6)' : 'rgba(60,60,67,0.6)',
      tertiary: dark ? 'rgba(235,235,245,0.3)' : 'rgba(60,60,67,0.3)',
      sectionHeader: dark ? 'rgba(235,235,245,0.55)' : 'rgba(60,60,67,0.55)',
      destructive: '#FF3B30',
    };
  }, [theme]);
}

export function SettingsIconTile({
  name,
  tint,
}: {
  name: AppIconName;
  tint: string;
}) {
  return (
    <View style={[styles.iconTile, { backgroundColor: tint }]}>
      <AppIcon name={name} size={15} color="#FFFFFF" />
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
        <Text style={[styles.sectionHeader, { color: colors.sectionHeader }]}>{title.toUpperCase()}</Text>
      ) : null}
      <View style={[styles.sectionCard, { backgroundColor: colors.card }]}>{children}</View>
      {footer ? <Text style={[styles.sectionFooter, { color: colors.secondary }]}>{footer}</Text> : null}
    </View>
  );
}

function SettingsRowDivider() {
  const colors = useSettingsColors();
  return <View style={[styles.rowDivider, { backgroundColor: colors.separator }]} />;
}

export function SettingsNavRow({
  icon,
  tint,
  title,
  value,
  onPress,
  showChevron = true,
}: {
  icon: AppIconName;
  tint: string;
  title: string;
  value?: string | null;
  onPress: () => void;
  showChevron?: boolean;
}) {
  const colors = useSettingsColors();
  const displayValue = value?.trim() ? value : null;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}>
      <SettingsIconTile name={icon} tint={tint} />
      <Text style={[styles.rowTitle, { color: colors.label }]} numberOfLines={1}>
        {title}
      </Text>
      <View style={styles.rowTrailing}>
        {displayValue ? (
          <Text style={[styles.rowValue, { color: colors.secondary }]} numberOfLines={1}>
            {displayValue}
          </Text>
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
  tint,
  title,
  value,
  onValueChange,
}: {
  icon: AppIconName;
  tint: string;
  title: string;
  value: boolean;
  onValueChange: (next: boolean) => void;
}) {
  const colors = useSettingsColors();
  const { hapticsEnabled } = usePreferences();

  const handleChange = (next: boolean) => {
    if (hapticsEnabled) {
      void Haptics.selectionAsync();
    }
    onValueChange(next);
  };

  return (
    <View style={styles.row}>
      <SettingsIconTile name={icon} tint={tint} />
      <Text style={[styles.rowTitle, { color: colors.label }]}>{title}</Text>
      <Switch
        value={value}
        onValueChange={handleChange}
        trackColor={{ false: colors.separator, true: brand.spark }}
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
    <Pressable onPress={onPress} style={({ pressed }) => [styles.choiceRow, pressed && styles.rowPressed]}>
      <Text style={[styles.choiceTitle, { color: colors.label }]}>{title}</Text>
      {selected ? <AppIcon name="checkmark" size={18} color={brand.spark} /> : <View style={styles.choiceSpacer} />}
    </Pressable>
  );
}

export function SettingsPageChrome({
  title,
  children,
  onBack,
}: {
  title: string;
  children: React.ReactNode;
  onBack?: () => void;
}) {
  const colors = useSettingsColors();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.pageRoot, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <View style={styles.inlineNav}>
        {onBack ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Retour"
            onPress={onBack}
            hitSlop={12}
            style={styles.backHit}
          >
            <AppIcon name="chevron-back" size={26} color={brand.spark} />
          </Pressable>
        ) : (
          <View style={styles.backHit} />
        )}
        <Text style={[styles.inlineTitle, { color: colors.label }]} numberOfLines={1}>
          {title}
        </Text>
        <View style={styles.backHit} />
      </View>
      <ScrollView
        contentContainerStyle={[styles.pageScroll, { paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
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
      <Text style={[styles.fieldLabel, { color: colors.secondary }]}>{label}</Text>
      <TextInput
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
      <Text style={[styles.labeledLabel, { color: colors.label }]}>{label}</Text>
      <Text style={[styles.labeledValue, { color: colors.secondary }]}>{value}</Text>
    </View>
  );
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
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.primaryButton,
        pressed && !disabled && styles.rowPressed,
        disabled && styles.primaryDisabled,
      ]}
    >
      <Text
        style={[
          styles.primaryButtonText,
          destructive ? { color: colors.destructive } : { color: brand.spark },
          disabled && { opacity: 0.45 },
        ]}
      >
        {title}
      </Text>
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
    marginBottom: 24,
  },
  sectionHeader: {
    fontSize: 13,
    fontWeight: '400',
    marginBottom: 8,
    marginLeft: 20,
    letterSpacing: 0.2,
  },
  sectionCard: {
    marginHorizontal: 16,
    borderRadius: 12,
    overflow: 'hidden',
  },
  sectionFooter: {
    fontSize: 13,
    marginTop: 8,
    marginHorizontal: 20,
    lineHeight: 18,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 12,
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
    marginLeft: 57,
  },
  iconTile: {
    width: 29,
    height: 29,
    borderRadius: 7,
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