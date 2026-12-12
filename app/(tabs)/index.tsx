import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { Header } from '@/components/Header';
import { Notice } from '@/components/Notice';
import { Screen } from '@/components/Screen';
import { getDashboardStats, type DashboardStats } from '@/db/reports';
import { useApp } from '@/store/app';
import { mlToLitres } from '@/utils/billing';
import { formatDate, localeFor, todayISO } from '@/utils/dates';
import { formatRupees } from '@/utils/format';
import { colors, font, radius, spacing } from '@/theme/theme';

type Shift = 'morning' | 'evening';

function ShiftCard({
  shift,
  saved,
  onPress,
}: {
  shift: Shift;
  saved: boolean;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.shift, pressed && styles.pressed]}
    >
      <View style={[styles.shiftIcon, saved && styles.shiftIconDone]}>
        <Ionicons
          name={shift === 'morning' ? 'sunny-outline' : 'moon-outline'}
          size={22}
          color={saved ? colors.success : colors.accent}
        />
      </View>
      <Text style={styles.shiftTitle} numberOfLines={1}>
        {shift === 'morning' ? t('home.morning') : t('home.evening')}
      </Text>
      <View style={styles.shiftStatus}>
        <Ionicons
          name={saved ? 'checkmark-circle' : 'ellipse-outline'}
          size={15}
          color={saved ? colors.success : colors.textFaint}
        />
        <Text style={[styles.shiftStatusText, saved && styles.shiftStatusDone]} numberOfLines={1}>
          {saved ? t('entry.saved') : t('home.entryPending')}
        </Text>
      </View>
    </Pressable>
  );
}

function Stat({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.stat}>
      <Ionicons name={icon} size={20} color={colors.primary} />
      <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
        {value}
      </Text>
      <Text style={styles.statLabel} numberOfLines={2}>
        {label}
      </Text>
    </View>
  );
}

export default function HomeScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const vendorName = useApp((s) => s.vendorName);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [today, setToday] = useState(todayISO());

  useFocusEffect(
    useCallback(() => {
      // Recompute on focus so an app left open overnight shows the new date.
      const current = todayISO();
      if (current !== today) {
        setToday(current);
        return;
      }
      let alive = true;
      setError(null);
      getDashboardStats(current)
        .then((result) => {
          if (alive) setStats(result);
        })
        .catch(() => {
          if (alive) setError(t('errors.loadFailed'));
        });
      return () => {
        alive = false;
      };
    }, [today, t]),
  );

  const nothingYet = stats !== null && stats.totalCustomers === 0;

  return (
    <Screen scroll>
      <Header
        title={formatDate(today, localeFor(i18n.language))}
        subtitle={vendorName.trim() || t('appName')}
      />

      {error ? <Notice message={error} tone="error" /> : null}

      {stats === null && !error ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : null}

      {nothingYet ? (
        <EmptyState
          icon="people-outline"
          title={t('customers.empty')}
          body={t('home.emptyCustomers')}
          actionLabel={t('customers.add')}
          onAction={() => router.push('/customer/new')}
        />
      ) : null}

      {stats && !nothingYet ? (
        <>
          <Card style={styles.hero} onPress={() => router.push('/customers')}>
            <View style={styles.heroTop}>
              <Text style={styles.heroLabel}>{t('home.pending')}</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.textFaint} />
            </View>
            <Text
              style={[styles.heroAmount, stats.pendingPaise <= 0 && styles.heroAmountClear]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.6}
            >
              {formatRupees(stats.pendingPaise)}
            </Text>
            <Text style={styles.heroSub}>
              {t('home.customersCount', { count: stats.totalCustomers })}
            </Text>
          </Card>

          <View style={styles.statsRow}>
            <Stat
              icon="water-outline"
              label={t('home.deliveredToday')}
              value={`${mlToLitres(stats.todayMl)} ${t('common.litre')}`}
            />
            <Stat
              icon="cash-outline"
              label={t('home.today')}
              value={formatRupees(stats.todayAmountPaise)}
            />
          </View>

          <View style={styles.shiftRow}>
            <ShiftCard
              shift="morning"
              saved={stats.morningSaved}
              onPress={() => router.push('/entry?shift=morning')}
            />
            <ShiftCard
              shift="evening"
              saved={stats.eveningSaved}
              onPress={() => router.push('/entry?shift=evening')}
            />
          </View>

          <Button
            title={t('home.dailyEntry')}
            size="xl"
            icon={<Ionicons name="create-outline" size={24} color={colors.white} />}
            onPress={() => router.push('/entry')}
            style={styles.cta}
          />
          <Button
            title={t('home.openCustomers')}
            variant="secondary"
            onPress={() => router.push('/customers')}
          />
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  loading: { paddingVertical: spacing.xxl * 2, alignItems: 'center' },
  hero: { backgroundColor: colors.primary, borderColor: colors.primary, paddingVertical: spacing.xl },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroLabel: {
    fontSize: font.sm,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.82)',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  heroAmount: {
    fontSize: 42,
    fontWeight: '800',
    color: colors.white,
    marginTop: spacing.xs,
    letterSpacing: -1,
  },
  heroAmountClear: { color: '#D7F5E6' },
  heroSub: { fontSize: font.sm, color: 'rgba(255,255,255,0.8)', marginTop: spacing.xs },
  statsRow: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.md },
  stat: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 4,
  },
  statValue: { fontSize: font.lg, fontWeight: '800', color: colors.text },
  statLabel: { fontSize: font.xs, color: colors.textMuted, fontWeight: '600' },
  shiftRow: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.md },
  shift: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    minHeight: 116,
  },
  pressed: { opacity: 0.8 },
  shiftIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    backgroundColor: colors.accentTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  shiftIconDone: { backgroundColor: colors.successTint },
  shiftTitle: { fontSize: font.md, fontWeight: '800', color: colors.text },
  shiftStatus: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  shiftStatusText: { fontSize: font.xs, color: colors.textFaint, flex: 1, fontWeight: '600' },
  shiftStatusDone: { color: colors.success },
  cta: { marginTop: spacing.lg, marginBottom: spacing.sm },
});
