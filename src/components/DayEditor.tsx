import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from './Button';
import { Notice } from './Notice';
import { QtyStepper } from './QtyStepper';
import { upsertDelivery } from '@/db/deliveries';
import type { Customer, Delivery, Shift } from '@/db/schema';
import { formatDate } from '@/utils/dates';
import { colors, font, radius, spacing } from '@/theme/theme';

interface Props {
  visible: boolean;
  customer: Customer;
  date: string;
  deliveries: Delivery[];
  onClose: () => void;
  onSaved: () => void;
}

/** Edit one day's quantity for each shift in a single sheet. */
export function DayEditor({ visible, customer, date, deliveries, onClose, onSaved }: Props) {
  const { t } = useTranslation();
  const shifts = useMemo<Shift[]>(() => {
    const base: Shift[] =
      customer.shift === 'both' ? ['morning', 'evening'] : [customer.shift];
    // Keep a row editable even if the customer's shift changed later.
    for (const delivery of deliveries) {
      if (!base.includes(delivery.shift)) base.push(delivery.shift);
    }
    return base;
  }, [customer.shift, deliveries]);

  const [values, setValues] = useState<Partial<Record<Shift, number>>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    const next: Partial<Record<Shift, number>> = {};
    for (const shift of shifts) {
      const existing = deliveries.find((d) => d.shift === shift);
      next[shift] = existing ? existing.qty_ml : customer.default_qty_ml;
    }
    setValues(next);
    setError(null);
  }, [visible, shifts, deliveries, customer.default_qty_ml]);

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      for (const shift of shifts) {
        const existing = deliveries.find((d) => d.shift === shift);
        await upsertDelivery({
          customer_id: customer.id,
          date,
          shift,
          qty_ml: values[shift] ?? 0,
          rate_per_litre_paise: existing?.rate_per_litre_paise ?? customer.rate_per_litre_paise,
        });
      }
      onSaved();
      onClose();
    } catch {
      setError(t('errors.saveFailed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.root} edges={['top', 'bottom', 'left', 'right']}>
        <View style={styles.content}>
          <View style={styles.head}>
            <View style={styles.headText}>
              <Text style={styles.title}>{t('detail.editQty')}</Text>
              <Text style={styles.subtitle}>
                {customer.name} · {formatDate(date)}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              style={({ pressed }) => [styles.close, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel={t('common.close')}
              hitSlop={6}
            >
              <Ionicons name="close" size={22} color={colors.text} />
            </Pressable>
          </View>

          {error ? <Notice message={error} tone="error" /> : null}

          <View style={styles.rows}>
            {shifts.map((shift) => (
              <View key={shift} style={styles.row}>
                <Text style={styles.shift}>{t(`shift.${shift}`)}</Text>
                <QtyStepper
                  valueMl={values[shift] ?? 0}
                  onChange={(ml) => setValues((prev) => ({ ...prev, [shift]: ml }))}
                  disabled={busy}
                />
              </View>
            ))}
          </View>

          <Button title={t('common.save')} onPress={save} loading={busy} style={styles.save} />
          <Button title={t('common.cancel')} variant="ghost" onPress={onClose} />
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.xl, gap: spacing.sm },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  headText: { flex: 1 },
  close: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: font.xxl, fontWeight: '800', color: colors.text, letterSpacing: -0.5 },
  subtitle: { fontSize: font.sm, color: colors.textMuted, marginTop: 3, marginBottom: spacing.sm },
  pressed: { opacity: 0.65 },
  rows: { gap: spacing.md },
  row: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm,
  },
  shift: { fontSize: font.md, fontWeight: '800', color: colors.text },
  save: { marginTop: spacing.lg },
});
