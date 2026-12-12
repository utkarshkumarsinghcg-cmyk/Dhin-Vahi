import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, font, radius, spacing } from '@/theme/theme';

interface Props {
  onComplete: (pin: string) => void;
  /** Change this number to clear the entered digits (e.g. after a wrong PIN). */
  clearToken?: number;
  error?: string | null;
  footer?: ReactNode;
  length?: number;
}

/** Big numeric keypad. Older users aim for 56px targets, not a tiny text field. */
export function PinPad({ onComplete, clearToken = 0, error, footer, length = 4 }: Props) {
  const { t } = useTranslation();
  const [digits, setDigits] = useState('');

  useEffect(() => {
    setDigits('');
  }, [clearToken]);

  const press = (key: string) => {
    if (key === 'back') {
      setDigits((d) => d.slice(0, -1));
      return;
    }
    if (digits.length >= length) return;
    const next = digits + key;
    setDigits(next);
    if (next.length === length) onComplete(next);
  };

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'blank', '0', 'back'];

  return (
    <View style={styles.wrap}>
      <View style={styles.dots}>
        {Array.from({ length }).map((_, i) => (
          <View key={i} style={[styles.dot, i < digits.length && styles.dotFilled]} />
        ))}
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <View style={styles.pad}>
        {keys.map((key) =>
          key === 'blank' ? (
            <View key={key} style={styles.key} />
          ) : (
            <Pressable
              key={key}
              onPress={() => press(key)}
              accessibilityRole="button"
              accessibilityLabel={key === 'back' ? t('common.delete') : key}
              android_ripple={{ color: 'rgba(15,118,110,0.12)' }}
              style={({ pressed }) => [styles.key, styles.keyFill, pressed && styles.pressed]}
            >
              {key === 'back' ? (
                <Ionicons name="backspace-outline" size={28} color={colors.textMuted} />
              ) : (
                <Text style={styles.keyText}>{key}</Text>
              )}
            </Pressable>
          ),
        )}
      </View>

      {footer}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  dots: { flexDirection: 'row', gap: spacing.lg, marginVertical: spacing.xl },
  dot: {
    width: 18,
    height: 18,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  dotFilled: { backgroundColor: colors.primary, borderColor: colors.primary },
  error: { color: colors.danger, fontWeight: '700', marginBottom: spacing.md },
  pad: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: 300,
    justifyContent: 'center',
    gap: spacing.sm,
  },
  key: { width: 88, height: 64, alignItems: 'center', justifyContent: 'center' },
  keyFill: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pressed: { backgroundColor: colors.primaryTint },
  keyText: { fontSize: 26, fontWeight: '700', color: colors.text },
});
