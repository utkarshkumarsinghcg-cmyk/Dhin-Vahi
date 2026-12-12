import { useState, type ReactNode } from 'react';
import { StyleSheet, Text, View, type TextInputProps } from 'react-native';
import { TextInput } from 'react-native';
import { colors, font, radius, spacing } from '@/theme/theme';

interface Props extends TextInputProps {
  label: string;
  error?: string | null;
  suffix?: string;
  icon?: ReactNode;
}

export function Field({ label, error, suffix, icon, style, onFocus, onBlur, ...inputProps }: Props) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputRow, focused && styles.inputFocus, !!error && styles.inputError]}>
        {icon ? <View style={styles.icon}>{icon}</View> : null}
        <TextInput
          placeholderTextColor={colors.textFaint}
          style={[styles.input, style]}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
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
    fontSize: 13,
    fontWeight: '700',
    color: colors.textMuted,
    marginBottom: 6,
    letterSpacing: 0.1,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    minHeight: 60,
    paddingHorizontal: spacing.md,
  },
  inputFocus: { borderColor: colors.primary, backgroundColor: colors.surface },
  inputError: { borderColor: colors.danger, backgroundColor: colors.dangerTint },
  icon: { marginRight: spacing.sm },
  input: {
    flex: 1,
    fontSize: font.lg,
    fontWeight: '600',
    color: colors.text,
    paddingVertical: spacing.md,
  },
  suffix: { fontSize: font.md, color: colors.textMuted, fontWeight: '700', marginLeft: spacing.sm },
  error: { marginTop: 5, color: colors.danger, fontSize: 13, fontWeight: '600' },
});
