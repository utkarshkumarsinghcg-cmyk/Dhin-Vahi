import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { DayEditor } from '@/components/DayEditor';
import { EmptyState } from '@/components/EmptyState';
import { Header } from '@/components/Header';
import { Notice } from '@/components/Notice';
import { PaymentModal } from '@/components/PaymentModal';
import { Screen } from '@/components/Screen';
import { getCustomer } from '@/db/customers';
import { deletePayment } from '@/db/payments';
import { getCustomerPendingPaise, getMonthlyBill, type MonthlyBillResult } from '@/db/reports';
import type { Customer, Delivery } from '@/db/schema';
import { addDays, addMonths, daysInMonth, localeFor, monthLabel, weekdayIndex, weekdayShort } from '@/utils/dates';
import { mlToLitres } from '@/utils/billing';
import { formatRupees } from '@/utils/format';
import { colors, font, radius, spacing } from '@/theme/theme';

const pad = (n: number) => String(n).padStart(2, '0');

function SummaryRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={[styles.summaryRow, strong && styles.summaryRowStrong]}>
      <Text style={[styles.summaryLabel, strong && styles.summaryStrongText]}>{label}</Text>
      <Text style={[styles.summaryValue, strong && styles.summaryStrongText]}>{value}</Text>
    </View>
  );
}

export default function CustomerDetailScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const id = Number(params.id);

  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [data, setData] = useState<MonthlyBillResult | null>(null);
  const [pending, setPending] = useState(0);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [payOpen, setPayOpen] = useState(false);
  const [dayDate, setDayDate] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [found, bill, due] = await Promise.all([
      getCustomer(id),
      getMonthlyBill(id, year, month),
      getCustomerPendingPaise(id),
    ]);
    setCustomer(found);
    setData(bill);
    setPending(due);
  }, [id, year, month]);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      setError(null);
      load()
        .catch(() => {
          if (alive) setError(t('errors.loadFailed'));
        })
        .finally(() => {
          if (alive) setLoading(false);
        });
      return () => {
        alive = false;
      };
    }, [load, t]),
  );

  const byDate = useMemo(() => {
    const map = new Map<string, Delivery[]>();
    for (const delivery of data?.deliveries ?? []) {
      const list = map.get(delivery.date);
      if (list) list.push(delivery);
      else map.set(delivery.date, [delivery]);
    }
    return map;
  }, [data]);

  const firstIso = `${year}-${pad(month)}-01`;
  const total = daysInMonth(year, month);
  const offset = weekdayIndex(firstIso);

  const refresh = () => {
    void load().catch(() => setError(t('errors.loadFailed')));
  };

  const askDeletePayment = (paymentId: number) => {
    Alert.alert(t('common.delete'), t('common.confirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => {
          deletePayment(paymentId)
            .then(refresh)
            .catch(() => setError(t('errors.deleteFailed')));
        },
      },
    ]);
  };

  if (!loading && !customer) {
    return (
      <Screen scroll>
        <Header title={t('detail.title')} onBack={() => router.back()} />
        <EmptyState icon="person-outline" title={t('detail.notFound')} />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <Header
        title={customer?.name ?? t('detail.title')}
        subtitle={customer?.phone ?? (customer ? t(`shift.${customer.shift}`) : undefined)}
        onBack={() => router.back()}
        right={
          customer ? (
            <Pressable
              onPress={() => router.push(`/customer/${customer.id}/edit`)}
              style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
              accessibilityRole="button"
            >
              <Ionicons name="create-outline" size={22} color={colors.primary} />
            </Pressable>
          ) : null
        }
      />

      {error ? <Notice message={error} tone="error" /> : null}
      <Notice message={notice} />

      {loading || !data || !customer ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : (
        <>
          <Card style={styles.pendingCard}>
            <Text style={styles.pendingLabel}>{t('detail.pendingAll')}</Text>
            <Text
              style={[styles.pendingValue, pending <= 0 && styles.pendingClear]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.6}
            >
              {formatRupees(pending)}
            </Text>
          </Card>

          <Card style={styles.summaryCard}>
            <View style={styles.monthRow}>
              <Pressable
                onPress={() => {
                  const m = addMonths(year, month, -1);
                  setYear(m.year);
                  setMonth(m.month);
                }}
                style={({ pressed }) => [styles.monthArrow, pressed && styles.pressed]}
                accessibilityRole="button"
              >
                <Ionicons name="chevron-back" size={20} color={colors.text} />
              </Pressable>
              <Text style={styles.monthText} numberOfLines={1}>
                {monthLabel(t, year, month)}
              </Text>
              <Pressable
                onPress={() => {
                  const m = addMonths(year, month, 1);
                  setYear(m.year);
                  setMonth(m.month);
                }}
                style={({ pressed }) => [styles.monthArrow, pressed && styles.pressed]}
                accessibilityRole="button"
              >
                <Ionicons name="chevron-forward" size={20} color={colors.text} />
              </Pressable>
            </View>

            <SummaryRow
              label={t('bill.totalLitres')}
              value={`${mlToLitres(data.bill.totalMl)} ${t('common.litre')}`}
            />
            <SummaryRow label={t('bill.total')} value={formatRupees(data.bill.totalPaise)} />
            {data.previousBalancePaise !== 0 ? (
              <SummaryRow
                label={t('bill.previousBalance')}
                value={formatRupees(data.previousBalancePaise)}
              />
            ) : null}
            <SummaryRow label={t('bill.paid')} value={formatRupees(data.bill.paidPaise)} />
            <SummaryRow
              label={t('bill.balance')}
              value={formatRupees(data.bill.balancePaise)}
              strong
            />

            <View style={styles.actions}>
              <Button
                title={t('detail.openBill')}
                size="md"
                onPress={() => router.push(`/bill/${customer.id}?year=${year}&month=${month}`)}
                style={styles.actionBtn}
              />
              <Button
                title={t('bill.addPayment')}
                size="md"
                variant="secondary"
                onPress={() => {
                  setNotice(null);
                  setPayOpen(true);
                }}
                style={styles.actionBtn}
              />
            </View>
          </Card>

          <Text style={styles.sectionTitle}>{t('detail.deliveries')}</Text>
          <Card style={styles.calendarCard}>
            <View style={styles.weekRow}>
              {Array.from({ length: 7 }).map((_, i) => {
                const iso = addDays(firstIso, i - offset);
                return (
                  <Text key={i} style={styles.weekday}>
                    {weekdayShort(iso, localeFor(i18n.language))}
                  </Text>
                );
              })}
            </View>

            <View style={styles.grid}>
              {Array.from({ length: offset }).map((_, i) => (
                <View key={`blank-${i}`} style={styles.cell} />
              ))}
              {Array.from({ length: total }).map((_, i) => {
                const day = i + 1;
                const iso = `${year}-${pad(month)}-${pad(day)}`;
                const rows = byDate.get(iso) ?? [];
                const ml = rows.reduce((sum, r) => sum + r.qty_ml, 0);
                const recorded = rows.length > 0;
                const skipped = recorded && ml === 0;
                return (
                  <Pressable
                    key={iso}
                    onPress={() => setDayDate(iso)}
                    style={({ pressed }) => [
                      styles.cell,
                      recorded && !skipped && styles.cellDone,
                      skipped && styles.cellSkip,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text
                      style={[
                        styles.cellDay,
                        recorded && !skipped && styles.cellDayDone,
                        skipped && styles.cellDaySkip,
                      ]}
                    >
                      {day}
                    </Text>
                    {recorded && !skipped ? (
                      <Text style={styles.cellQty} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
                        {mlToLitres(ml)}
                      </Text>
                    ) : skipped ? (
                      <Text style={styles.cellSkipMark}>×</Text>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          </Card>

          <Text style={styles.sectionTitle}>{t('detail.payments')}</Text>
          {data.payments.length === 0 ? (
            <Card muted>
              <Text style={styles.mutedText}>{t('detail.noPayments')}</Text>
            </Card>
          ) : (
            data.payments.map((payment) => (
              <Card key={payment.id} style={styles.payRow}>
                <View style={styles.payInfo}>
                  <Text style={styles.payAmount}>{formatRupees(payment.amount_paise)}</Text>
                  <Text style={styles.payMeta} numberOfLines={1}>
                    {payment.date}
                    {payment.note ? ` · ${payment.note}` : ''}
                  </Text>
                </View>
                <Pressable
                  onPress={() => askDeletePayment(payment.id)}
                  hitSlop={8}
                  style={({ pressed }) => [styles.trash, pressed && styles.pressed]}
                  accessibilityRole="button"
                  accessibilityLabel={t('common.delete')}
                >
                  <Ionicons name="trash-outline" size={18} color={colors.danger} />
                </Pressable>
              </Card>
            ))
          )}
        </>
      )}

      {customer ? (
        <>
          <PaymentModal
            visible={payOpen}
            customerId={customer.id}
            onClose={() => setPayOpen(false)}
            onSaved={(message) => {
              setNotice(message);
              refresh();
            }}
          />
          <DayEditor
            visible={dayDate !== null}
            customer={customer}
            date={dayDate ?? firstIso}
            deliveries={dayDate ? byDate.get(dayDate) ?? [] : []}
            onClose={() => setDayDate(null)}
            onSaved={refresh}
          />
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  loading: { paddingVertical: spacing.xxl * 2, alignItems: 'center' },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.7 },
  pendingCard: { backgroundColor: colors.accentTint, borderColor: 'transparent' },
  pendingLabel: { fontSize: font.sm, fontWeight: '700', color: colors.accent },
  pendingValue: { fontSize: 34, fontWeight: '800', color: colors.accent, marginTop: 2 },
  pendingClear: { color: colors.success },
  summaryCard: { marginTop: spacing.md },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  monthArrow: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthText: { flex: 1, textAlign: 'center', fontSize: font.md, fontWeight: '800', color: colors.text },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
    gap: spacing.sm,
  },
  summaryLabel: { fontSize: font.md, color: colors.textMuted },
  summaryValue: { fontSize: font.md, fontWeight: '700', color: colors.text },
  summaryRowStrong: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
    marginTop: spacing.xs,
  },
  summaryStrongText: { fontSize: font.lg, fontWeight: '800', color: colors.primary },
  actions: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.lg },
  actionBtn: { flex: 1 },
  sectionTitle: {
    fontSize: font.lg,
    fontWeight: '800',
    color: colors.text,
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
  calendarCard: { paddingVertical: spacing.md },
  weekRow: { flexDirection: 'row', marginBottom: spacing.xs },
  weekday: {
    flex: 1,
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '700',
    color: colors.textFaint,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: {
    width: `${100 / 7}%`,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
    paddingHorizontal: 1,
  },
  cellDone: { backgroundColor: colors.primaryTint },
  cellSkip: { backgroundColor: colors.dangerTint },
  cellDay: { fontSize: font.sm, fontWeight: '700', color: colors.textMuted },
  cellDayDone: { color: colors.primary },
  cellDaySkip: { color: colors.danger },
  cellQty: { fontSize: 9, fontWeight: '800', color: colors.primary },
  cellSkipMark: { fontSize: 11, fontWeight: '800', color: colors.danger },
  mutedText: { fontSize: font.sm, color: colors.textMuted },
  payRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    marginBottom: spacing.sm,
  },
  payInfo: { flex: 1 },
  payAmount: { fontSize: font.lg, fontWeight: '800', color: colors.text },
  payMeta: { fontSize: font.xs, color: colors.textMuted, marginTop: 2 },
  trash: { padding: spacing.sm },
});
