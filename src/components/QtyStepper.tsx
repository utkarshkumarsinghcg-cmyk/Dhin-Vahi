import Ionicons from '@expo/vector-icons/Ionicons';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { mlToLitres } from '@/utils/billing';
import { colors, font, radius, spacing } from '@/theme/theme';

interface Props {
  valueMl: number;
  onChange: (ml: number) => void;
  step?: number;
  max?: number;
  disabled?: boolean;
}

/** Large +/- control. Quantity is integer millilitres; the step is 250 ml. */
export function QtyStepper({ valueMl, onChange, step = 250, max = 60000, disabled }: Props) {
  const { t } = useTranslation();
  const next = mlToLitres(Math.max(step, 0));
  const canDown = !disabled && valueMl > 0;
  const canUp = !disabled && valueMl < max;

  return (
    <View style={styles.wrap}>
      <Pressable
        onPress={() => onChange(Math.max(0, valueMl - step))}
        disabled={!canDown}
        accessibilityRole="button"
        accessibilityLabel={t('entry.removeQty', { qty: `${next} ${t('common.litre')}` })}
        style={({ pressed }) => [styles.btn, pressed && styles.pressed, !canDown && styles.off]}
      >
        <Ionicons name="remove" size={28} color={canDown ? colors.primary : colors.textFaint} />
      </Pressable>

      <View style={styles.value}>
        <Text
          style={[styles.valueText, valueMl === 0 && styles.valueMuted]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
        >
          {valueMl === 0 ? t('entry.noMilk') : `${mlToLitres(valueMl)} ${t('common.litre')}`}
        </Text>
      </View>

      <Pressable
        onPress={() => onChange(Math.min(max, valueMl + step))}
        disabled={!canUp}
        accessibilityRole="button"
        accessibilityLabel={t('entry.addQty', { qty: `${next} ${t('common.litre')}` })}
        style={({ pressed }) => [styles.btn, pressed && styles.pressed, !canUp && styles.off]}
      >
        <Ionicons name="add" size={28} color={canUp ? colors.primary : colors.textFaint} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  btn: {
    width: 52,
    height: 52,
    borderRadius: radius.sm,
    backgroundColor: colors.primaryTint,
    borderWidth: 1,
    borderColor: colors.primaryRing,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.65, transform: [{ scale: 0.97 }] },
  off: {
    backgroundColor: colors.surfaceMuted,
    borderColor: 'transparent',
  },
  value: { flex: 1, minWidth: 56, alignItems: 'center', paddingHorizontal: 2 },
  valueText: {
    fontSize: font.xl,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
  },
  valueMuted: { color: colors.textFaint, fontWeight: '700', fontSize: font.lg },
});
