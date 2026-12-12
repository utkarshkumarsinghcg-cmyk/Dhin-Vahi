import Ionicons from '@expo/vector-icons/Ionicons';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from './Button';
import { Field } from './Field';
import { Notice } from './Notice';
import { Segmented } from './Segmented';
import type { CustomerInput } from '@/db/customers';
import type { Customer, ShiftChoice } from '@/db/schema';
import { useApp } from '@/store/app';
import { mlToLitres } from '@/utils/billing';
import { pickContact } from '@/utils/contacts';
import {
  parseQuantityMl,
  parseRatePaise,
  validateName,
  validatePhone,
} from '@/utils/validation';
import { colors, font, radius, spacing } from '@/theme/theme';

/** 6250 paise -> "62.50", 6200 -> "62". Keeps the field short and readable. */
function paiseToInput(paise: number): string {
  const value = paise / 100;
  return Number.isInteger(value) ? String(value) : value.toFixed(2).replace(/0$/, '');
}

interface Props {
  initial?: Customer | null;
  submitLabel: string;
  onSubmit: (input: CustomerInput) => Promise<void>;
  children?: ReactNode;
}

export function CustomerForm({ initial, submitLabel, onSubmit, children }: Props) {
  const { t } = useTranslation();
  const defaultQtyMl = useApp((s) => s.defaultQtyMl);
  const defaultRatePaise = useApp((s) => s.defaultRatePaise);

  const [name, setName] = useState(initial?.name ?? '');
  const [phone, setPhone] = useState(initial?.phone ?? '');
  const [qty, setQty] = useState(mlToLitres(initial?.default_qty_ml ?? defaultQtyMl));
  const [rate, setRate] = useState(paiseToInput(initial?.rate_per_litre_paise ?? defaultRatePaise));
  const [shift, setShift] = useState<ShiftChoice>(initial?.shift ?? 'both');

  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const importContact = async () => {
    setNotice(null);
    try {
      const picked = await pickContact();
      if (!picked) return;
      if (picked.name) setName(picked.name);
      if (picked.phone) setPhone(picked.phone.replace(/^\+91/, ''));
    } catch {
      setNotice(t('errors.permissionDenied'));
    }
  };

  const submit = async () => {
    setNotice(null);
    const nameError = validateName(name);
    const phoneError = validatePhone(phone);
    const qtyMl = parseQuantityMl(qty);
    const ratePaise = parseRatePaise(rate);

    const nextErrors = {
      name: nameError,
      phone: phoneError,
      qty: qtyMl === null ? 'errors.qtyInvalid' : null,
      rate: ratePaise === null ? 'errors.rateInvalid' : null,
    };
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean) || qtyMl === null || ratePaise === null) return;

    setBusy(true);
    try {
      await onSubmit({
        name: name.trim(),
        phone: phone.trim() ? phone.trim() : null,
        default_qty_ml: qtyMl,
        rate_per_litre_paise: ratePaise,
        shift,
      });
    } catch {
      setNotice(t('errors.saveFailed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View>
      {notice ? <Notice message={notice} tone="error" /> : null}

      <Field
        label={t('customers.name')}
        value={name}
        onChangeText={setName}
        placeholder={t('customers.namePlaceholder')}
        autoCapitalize="words"
        error={errors.name ? t(errors.name) : null}
        returnKeyType="next"
      />

      <Field
        label={t('customers.phone')}
        value={phone}
        onChangeText={setPhone}
        placeholder={t('customers.phonePlaceholder')}
        keyboardType="phone-pad"
        maxLength={16}
        error={errors.phone ? t(errors.phone) : null}
      />

      <Button
        title={t('customers.importContacts')}
        variant="secondary"
        size="md"
        icon={<Ionicons name="person-add-outline" size={18} color={colors.primary} />}
        onPress={importContact}
        style={styles.importBtn}
      />

      <View style={styles.twoCol}>
        <View style={styles.col}>
          <Field
            label={t('customers.defaultQty')}
            value={qty}
            onChangeText={setQty}
            placeholder={t('customers.qtyPlaceholder')}
            keyboardType="decimal-pad"
            suffix={t('common.litre')}
            error={errors.qty ? t(errors.qty) : null}
          />
        </View>
        <View style={styles.col}>
          <Field
            label={t('customers.rate')}
            value={rate}
            onChangeText={setRate}
            placeholder={t('customers.ratePlaceholder')}
            keyboardType="decimal-pad"
            error={errors.rate ? t(errors.rate) : null}
          />
        </View>
      </View>

      <Text style={styles.label}>{t('customers.shift')}</Text>
      <Segmented
        value={shift}
        onChange={setShift}
        options={[
          { value: 'morning', label: t('shift.morning') },
          { value: 'evening', label: t('shift.evening') },
          { value: 'both', label: t('shift.both') },
        ]}
      />

      <Button title={submitLabel} onPress={submit} loading={busy} style={styles.save} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  importBtn: { marginBottom: spacing.lg },
  twoCol: { flexDirection: 'row', gap: spacing.md },
  col: { flex: 1 },
  label: {
    fontSize: font.sm,
    fontWeight: '700',
    color: colors.textMuted,
    marginBottom: spacing.sm,
    letterSpacing: 0.2,
  },
  save: { marginTop: spacing.xl },
  tag: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primaryTint,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
  },
});
