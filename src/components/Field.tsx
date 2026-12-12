import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type TextInputProps } from 'react-native';
import { TextInput } from 'react-native';
import { colors, font, radius, spacing } from '@/theme/theme';

interface Props extends TextInputProps {
  label: string;
  error?: string | null;
  suffix?: string;
  icon?: ReactNode;
}

export function Field({ label, error, suffix, icon, style, ...inputProps }: Props) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputRow, !!error && styles.inputError]}>
        {icon ? <View style={styles.icon}>{icon}</View> : null}
        <TextInput
          placeholderTextColor={colors.textFaint}
          style={[styles.input, style]}
          {...inputProps}
        />
        {suffix ? <Text style={styles.suffix}>{suffix}</Text> : null}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: spacing.lg },
  label: {
    fontSize: font.sm,
    fontWeight: '700',
    color: colors.textMuted,
    marginBottom: spacing.xs + 2,
    letterSpacing: 0.2,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    minHeight: 58,
    paddingHorizontal: spacing.md,
  },
  inputError: { borderColor: colors.danger, backgroundColor: colors.dangerTint },
  icon: { marginRight: spacing.sm },
  input: {
    flex: 1,
    fontSize: font.lg,
    color: colors.text,
    paddingVertical: spacing.md,
  },
  suffix: { fontSize: font.md, color: colors.textMuted, fontWeight: '600', marginLeft: spacing.sm },
  error: { marginTop: spacing.xs, color: colors.danger, fontSize: font.sm, fontWeight: '600' },
});
