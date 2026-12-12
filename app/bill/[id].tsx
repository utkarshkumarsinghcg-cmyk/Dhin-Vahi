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
              <View style={styles.summaryHeading}>
                {vendorName.trim() ? (
                  <Text style={styles.vendor} numberOfLines={1}>
                    {vendorName.trim()}
                  </Text>
                ) : null}
                <Text style={styles.customerName} numberOfLines={1}>
                  {customer.name}
                </Text>
                <Text style={styles.period}>{monthLabel(t, year, month)}</Text>
              </View>
              <View style={styles.daysPill}>
                <Text style={styles.daysNumber}>{data.daysDelivered}</Text>
                <Text style={styles.daysLabel} numberOfLines={1}>
                  {t('bill.daysDelivered')}
                </Text>
              </View>
            </View>

            <View style={styles.dashed} />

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
              <Text style={[styles.lineValue, styles.paidValue]}>
                {formatRupees(data.bill.paidPaise)}
              </Text>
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

          <View style={styles.tableTitleRow}>
            <Text style={styles.sectionTitle}>{t('detail.deliveries')}</Text>
            <Text style={styles.tableHint}>
              {mlToLitres(data.bill.totalMl)} {t('common.litre')}
            </Text>
          </View>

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
              {data.deliveries.map((delivery, index) => (
                <View
                  key={delivery.id}
                  style={[styles.tableRow, index % 2 === 1 && styles.tableRowAlt]}
                >
                  <Text style={[styles.td, styles.colDate]}>{delivery.date.slice(8, 10)}</Text>
                  <Text style={[styles.td, styles.colShift]} numberOfLines={1}>
                    {t(`shift.${delivery.shift}`)}
                  </Text>
                  <Text style={[styles.td, styles.colNum]}>
                    {delivery.qty_ml === 0 ? t('common.unknown') : mlToLitres(delivery.qty_ml)}
                  </Text>
                  <Text style={[styles.td, styles.colNum, styles.tdAmount]}>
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
  loading: { paddingVertical: spacing.xxxl * 2, alignItems: 'center' },

  summary: { paddingVertical: spacing.xl },
  summaryTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  summaryHeading: { flex: 1 },
  vendor: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 4,
  },
  customerName: {
    fontSize: font.xl,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.4,
  },
  period: { fontSize: font.sm, color: colors.textMuted, marginTop: 3 },
  daysPill: {
    backgroundColor: colors.primaryTint,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    alignItems: 'center',
    maxWidth: 108,
  },
  daysNumber: {
    fontSize: font.lg,
    fontWeight: '800',
    color: colors.primary,
    fontVariant: ['tabular-nums'],
  },
  daysLabel: { fontSize: 9, fontWeight: '700', color: colors.primary },

  dashed: {
    borderBottomWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.borderStrong,
    marginVertical: spacing.md,
  },
  lineRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
    gap: spacing.sm,
  },
  lineLabel: { fontSize: font.md, color: colors.textMuted },
  lineValue: {
    fontSize: font.md,
    fontWeight: '700',
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  paidValue: { color: colors.success },
  dueRow: {
    marginTop: spacing.md,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  dueLabel: { fontSize: font.sm, fontWeight: '700', color: colors.onHeroMuted },
  dueValue: {
    fontSize: font.xl,
    fontWeight: '800',
    color: colors.white,
    flexShrink: 1,
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'],
  },

  whatsapp: { marginTop: spacing.lg, marginBottom: spacing.sm },

  tableTitleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
  sectionTitle: {
    fontSize: font.lg,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.3,
  },
  tableHint: {
    fontSize: font.sm,
    fontWeight: '700',
    color: colors.textMuted,
    fontVariant: ['tabular-nums'],
  },
  muted: { fontSize: font.sm, color: colors.textMuted },

  tableCard: { paddingVertical: spacing.sm, paddingHorizontal: spacing.md },
  tableHead: {
    flexDirection: 'row',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  th: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 9,
    alignItems: 'center',
    borderRadius: 6,
  },
  tableRowAlt: { backgroundColor: colors.surfaceMuted },
  td: { fontSize: font.sm, color: colors.text, fontVariant: ['tabular-nums'] },
  tdAmount: { fontWeight: '700' },
  colDate: { width: 44 },
  colShift: { flex: 1 },
  colNum: { width: 76, textAlign: 'right' },
});
