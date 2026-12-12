import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { Header } from '@/components/Header';
import { Notice } from '@/components/Notice';
import { Screen } from '@/components/Screen';
import { getCustomer } from '@/db/customers';
import { getMonthlyBill, type MonthlyBillResult } from '@/db/reports';
import type { Customer } from '@/db/schema';
import { useApp } from '@/store/app';
import { mlToLitres } from '@/utils/billing';
import { buildBillHtml } from '@/utils/billHtml';
import { buildBillMessage } from '@/utils/billMessage';
import { monthLabel } from '@/utils/dates';
import { formatRupees, toIndianE164 } from '@/utils/format';
import { sendWhatsApp, sharePdfFromHtml } from '@/utils/share';
import { colors, font, radius, spacing } from '@/theme/theme';

export default function BillScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string; year?: string; month?: string }>();
  const id = Number(params.id);
  const now = new Date();
  const year = Number(params.year) || now.getFullYear();
  const month = Number(params.month) || now.getMonth() + 1;
  const vendorName = useApp((s) => s.vendorName);

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [data, setData] = useState<MonthlyBillResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      Promise.all([getCustomer(id), getMonthlyBill(id, year, month)])
        .then(([found, bill]) => {
          if (!alive) return;
          setCustomer(found);
          setData(bill);
        })
        .catch(() => {
          if (alive) setError(t('errors.loadFailed'));
        })
        .finally(() => {
          if (alive) setLoading(false);
        });
      return () => {
        alive = false;
      };
    }, [id, year, month, t]),
  );

  const onWhatsApp = async () => {
    if (!customer || !data) return;
    if (!customer.phone?.trim()) {
      setNotice(t('bill.noPhone'));
      return;
    }
    setNotice(null);
    const rates = new Set(data.deliveries.map((d) => d.rate_per_litre_paise));
    const singleRate = rates.size === 1 ? [...rates][0] : undefined;
    const message = buildBillMessage(t, {
      customerName: customer.name,
      vendorName,
      year,
      month,
      totalMl: data.bill.totalMl,
      totalPaise: data.bill.totalPaise,
      paidPaise: data.bill.paidPaise,
      balancePaise: data.bill.balancePaise,
      ratePerLitrePaise: singleRate,
    });
    const ok = await sendWhatsApp(toIndianE164(customer.phone), message);
    if (!ok) Alert.alert(t('bill.whatsappError'));
  };

  const onPdf = async () => {
    if (!customer || !data) return;
    setNotice(null);
    setSharing(true);
    try {
      const html = buildBillHtml(t, {
        customerName: customer.name,
        customerPhone: customer.phone,
        vendorName,
        year,
        month,
        deliveries: data.deliveries,
        totalMl: data.bill.totalMl,
        totalPaise: data.bill.totalPaise,
        paidPaise: data.bill.paidPaise,
        balancePaise: data.bill.balancePaise,
        previousBalancePaise: data.previousBalancePaise,
      });
      await sharePdfFromHtml(html, t('bill.title'));
    } catch {
      Alert.alert(t('bill.pdfError'));
    } finally {
      setSharing(false);
    }
  };

  if (!loading && !customer) {
    return (
      <Screen scroll>
        <Header title={t('bill.title')} onBack={() => router.back()} />
        <EmptyState icon="document-outline" title={t('detail.notFound')} />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <Header
        title={t('bill.title')}
        subtitle={customer ? `${customer.name} · ${monthLabel(t, year, month)}` : undefined}
        onBack={() => router.back()}
      />

      {error ? <Notice message={error} tone="error" /> : null}
      <Notice message={notice} tone="error" />

      {loading || !data || !customer ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : (
        <>
          <Card style={styles.summary}>
            <View style={styles.summaryTop}>
              <View>
                <Text style={styles.customerName}>{customer.name}</Text>
                <Text style={styles.period}>{monthLabel(t, year, month)}</Text>
              </View>
              <View style={styles.daysPill}>
                <Text style={styles.daysPillText}>
                  {data.daysDelivered} · {t('bill.daysDelivered')}
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.lineRow}>
              <Text style={styles.lineLabel}>{t('bill.totalLitres')}</Text>
              <Text style={styles.lineValue}>
                {mlToLitres(data.bill.totalMl)} {t('common.litre')}
              </Text>
            </View>
            <View style={styles.lineRow}>
              <Text style={styles.lineLabel}>{t('bill.total')}</Text>
              <Text style={styles.lineValue}>{formatRupees(data.bill.totalPaise)}</Text>
            </View>
            {data.previousBalancePaise !== 0 ? (
              <View style={styles.lineRow}>
                <Text style={styles.lineLabel}>{t('bill.previousBalance')}</Text>
                <Text style={styles.lineValue}>{formatRupees(data.previousBalancePaise)}</Text>
              </View>
            ) : null}
            <View style={styles.lineRow}>
              <Text style={styles.lineLabel}>{t('bill.paid')}</Text>
              <Text style={styles.lineValue}>{formatRupees(data.bill.paidPaise)}</Text>
            </View>

            <View style={styles.dueRow}>
              <Text style={styles.dueLabel}>{t('bill.balance')}</Text>
              <Text
                style={styles.dueValue}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.6}
              >
                {formatRupees(data.bill.balancePaise)}
              </Text>
            </View>
          </Card>

          <Button
            title={t('bill.sendWhatsapp')}
            variant="whatsapp"
            size="xl"
            icon={<Ionicons name="logo-whatsapp" size={22} color={colors.white} />}
            onPress={onWhatsApp}
            style={styles.whatsapp}
          />
          <Button
            title={t('bill.sharePdf')}
            variant="secondary"
            icon={<Ionicons name="document-text-outline" size={20} color={colors.primary} />}
            onPress={onPdf}
            loading={sharing}
          />

          <Text style={styles.sectionTitle}>{t('detail.deliveries')}</Text>
          {data.deliveries.length === 0 ? (
            <Card muted>
              <Text style={styles.muted}>{t('bill.noDeliveries')}</Text>
            </Card>
          ) : (
            <Card style={styles.tableCard}>
              <View style={styles.tableHead}>
                <Text style={[styles.th, styles.colDate]}>{t('bill.date')}</Text>
                <Text style={[styles.th, styles.colShift]}>{t('customers.shift')}</Text>
                <Text style={[styles.th, styles.colNum]}>{t('common.litre')}</Text>
                <Text style={[styles.th, styles.colNum]}>{t('bill.amount')}</Text>
              </View>
              {data.deliveries.map((delivery) => (
                <View key={delivery.id} style={styles.tableRow}>
                  <Text style={[styles.td, styles.colDate]}>{delivery.date.slice(8, 10)}</Text>
                  <Text style={[styles.td, styles.colShift]} numberOfLines={1}>
                    {t(`shift.${delivery.shift}`)}
                  </Text>
                  <Text style={[styles.td, styles.colNum]}>
                    {delivery.qty_ml === 0 ? t('common.unknown') : mlToLitres(delivery.qty_ml)}
                  </Text>
                  <Text style={[styles.td, styles.colNum]}>
                    {formatRupees(Math.round((delivery.qty_ml * delivery.rate_per_litre_paise) / 1000))}
                  </Text>
                </View>
              ))}
            </Card>
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  loading: { paddingVertical: spacing.xxl * 2, alignItems: 'center' },
  summary: { gap: 2 },
  summaryTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: spacing.sm },
  customerName: { fontSize: font.xl, fontWeight: '800', color: colors.text },
  period: { fontSize: font.sm, color: colors.textMuted, marginTop: 2 },
  daysPill: {
    backgroundColor: colors.primaryTint,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
  },
  daysPillText: { fontSize: 11, fontWeight: '800', color: colors.primary },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.md },
  lineRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5 },
  lineLabel: { fontSize: font.md, color: colors.textMuted },
  lineValue: { fontSize: font.md, fontWeight: '700', color: colors.text },
  dueRow: {
    marginTop: spacing.md,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  dueLabel: { fontSize: font.md, fontWeight: '700', color: 'rgba(255,255,255,0.9)' },
  dueValue: { fontSize: font.xl, fontWeight: '800', color: colors.white, flexShrink: 1 },
  whatsapp: { marginTop: spacing.lg, marginBottom: spacing.sm },
  sectionTitle: {
    fontSize: font.lg,
    fontWeight: '800',
    color: colors.text,
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
  muted: { fontSize: font.sm, color: colors.textMuted },
  tableCard: { paddingVertical: spacing.sm, paddingHorizontal: spacing.md },
  tableHead: {
    flexDirection: 'row',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  th: { fontSize: font.xs, fontWeight: '800', color: colors.textFaint, textTransform: 'uppercase' },
  tableRow: { flexDirection: 'row', paddingVertical: 8, alignItems: 'center' },
  td: { fontSize: font.sm, color: colors.text },
  colDate: { width: 42 },
  colShift: { flex: 1 },
  colNum: { width: 78, textAlign: 'right' },
});
