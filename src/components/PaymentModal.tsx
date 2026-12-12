import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Button } from './Button';
import { Field } from './Field';
import { Notice } from './Notice';
import { addPayment } from '@/db/payments';
import { addDays, formatDate, todayISO } from '@/utils/dates';
import { parseAmountPaise } from '@/utils/validation';
import { colors, font, radius, spacing } from '@/theme/theme';

interface Props {
  visible: boolean;
  customerId: number;
  onClose: () => void;
  onSaved: (message: string) => void;
}

export function PaymentModal({ visible, customerId, onClose, onSaved }: Props) {
  const { t } = useTranslation();
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(todayISO());
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const reset = () => {
    setAmount('');
    setNote('');
    setDate(todayISO());
    setError(null);
  };

  const close = () => {
    reset();
    onClose();
  };

  const save = async () => {
    const paise = parseAmountPaise(amount);
    if (paise === null) {
      setError(t('errors.amountInvalid'));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await addPayment({ customer_id: customerId, date, amount_paise: paise, note });
      onSaved(t('detail.paymentSaved'));
      reset();
      onClose();
    } catch {
      setError(t('errors.paymentFailed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={close}>
      <SafeAreaView style={styles.root} edges={['top', 'bottom', 'left', 'right']}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <Text style={styles.title}>{t('bill.addPayment')}</Text>

            {error ? <Notice message={error} tone="error" /> : null}

            <Field
              label={t('bill.amount')}
              value={amount}
              onChangeText={setAmount}
              placeholder="0"
              keyboardType="decimal-pad"
              autoFocus
            />

            <View style={styles.dateRow}>
              <Pressable
                onPress={() => setDate((d) => addDays(d, -1))}
                style={({ pressed }) => [styles.arrow, pressed && styles.pressed]}
                accessibilityRole="button"
              >
                <Ionicons name="chevron-back" size={20} color={colors.text} />
              </Pressable>
              <View style={styles.dateField}>
                <Ionicons name="calendar-outline" size={18} color={colors.primary} />
                <Text style={styles.dateText}>{formatDate(date)}</Text>
              </View>
              <Pressable
                onPress={() => setDate((d) => addDays(d, 1))}
                style={({ pressed }) => [styles.arrow, pressed && styles.pressed]}
                accessibilityRole="button"
              >
                <Ionicons name="chevron-forward" size={20} color={colors.text} />
              </Pressable>
            </View>

            <Field
              label={`${t('detail.paymentNote')} (${t('common.optional')})`}
              value={note}
              onChangeText={setNote}
              placeholder={t('detail.paymentNotePlaceholder')}
            />

            <Button title={t('common.save')} onPress={save} loading={busy} />
            <Button title={t('common.cancel')} variant="ghost" onPress={close} />
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  content: { padding: spacing.xl },
  title: {
    fontSize: font.xxl,
    fontWeight: '800',
    color: colors.text,
    marginBottom: spacing.lg,
  },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.lg },
  arrow: {
    width: 48,
    height: 52,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.7 },
  dateField: {
    flex: 1,
    height: 52,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  dateText: { fontSize: font.md, fontWeight: '700', color: colors.text },
});
