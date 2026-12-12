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
      accessibilityLabel={shift === 'morning' ? t('home.morning') : t('home.evening')}
      style={({ pressed }) => [styles.shift, saved && styles.shiftDone, pressed && styles.pressed]}
    >
      <View style={styles.shiftTop}>
        <View style={[styles.shiftIcon, saved && styles.shiftIconDone]}>
          <Ionicons
            name={shift === 'morning' ? 'sunny' : 'moon'}
            size={20}
            color={saved ? colors.success : colors.accent}
          />
        </View>
        <Ionicons name="arrow-forward" size={18} color={colors.textFaint} />
      </View>

      <Text style={styles.shiftTitle} numberOfLines={2}>
        {shift === 'morning' ? t('home.morning') : t('home.evening')}
      </Text>

      <View style={[styles.statusPill, saved && styles.statusPillDone]}>
        <Ionicons
          name={saved ? 'checkmark-circle' : 'ellipse-outline'}
          size={14}
          color={saved ? colors.success : colors.textMuted}
        />
        <Text style={[styles.statusText, saved && styles.statusTextDone]} numberOfLines={1}>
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
      <View style={styles.statIcon}>
        <Ionicons name={icon} size={18} color={colors.primary} />
      </View>
      <Text
        style={styles.statValue}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.65}
      >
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
  const storeName = vendorName.trim() || t('appName');

  return (
    <Screen scroll>
      <Header
        eyebrow={storeName}
        title={formatDate(today, localeFor(i18n.language))}
        subtitle={stats ? t('home.customersCount', { count: stats.totalCustomers }) : undefined}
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
          title={t('home.emptyCustomers')}
          actionLabel={t('customers.add')}
          onAction={() => router.push('/customer/new')}
        />
      ) : null}

      {stats && !nothingYet ? (
        <>
          <Card style={styles.hero} onPress={() => router.push('/customers')}>
            <View pointerEvents="none" style={styles.heroOrb} />
            <View pointerEvents="none" style={styles.heroOrbSmall} />

            <View style={styles.heroTop}>
              <Text style={styles.heroLabel}>{t('home.pending')}</Text>
              <View style={styles.heroChevron}>
                <Ionicons name="arrow-forward" size={16} color={colors.white} />
              </View>
            </View>

            <Text
              style={[styles.heroAmount, stats.pendingPaise <= 0 && styles.heroAmountClear]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.55}
            >
              {formatRupees(stats.pendingPaise)}
            </Text>

            <View style={styles.heroDivider} />
            <View style={styles.heroBottom}>
              <Ionicons name="people-outline" size={16} color={colors.onHeroMuted} />
              <Text style={styles.heroSub}>
                {t('home.customersCount', { count: stats.totalCustomers })}
              </Text>
            </View>
          </Card>

          <Card style={styles.statCard}>
            <Stat
              icon="water-outline"
              label={t('home.deliveredToday')}
              value={`${mlToLitres(stats.todayMl)} ${t('common.litre')}`}
            />
            <View style={styles.statDivider} />
            <Stat
              icon="cash-outline"
              label={t('home.today')}
              value={formatRupees(stats.todayAmountPaise)}
            />
          </Card>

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
  loading: { paddingVertical: spacing.xxxl * 2, alignItems: 'center' },

  hero: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
    paddingVertical: spacing.xl,
    overflow: 'hidden',
  },
  heroOrb: {
    position: 'absolute',
    right: -70,
    top: -90,
    width: 210,
    height: 210,
    borderRadius: 105,
    backgroundColor: colors.heroWash,
  },
  heroOrbSmall: {
    position: 'absolute',
    right: 40,
    bottom: -70,
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: colors.heroWash,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.onHeroMuted,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  heroChevron: {
    width: 30,
    height: 30,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroAmount: {
    fontSize: font.hero,
    fontWeight: '800',
    color: colors.white,
    marginTop: spacing.sm,
    letterSpacing: -1.4,
    fontVariant: ['tabular-nums'],
  },
  heroAmountClear: { color: '#D9F4E7' },
  heroDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.18)',
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },
  heroBottom: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  heroSub: { fontSize: font.sm, color: colors.onHeroMuted, fontWeight: '600' },

  statCard: {
    flexDirection: 'row',
    alignItems: 'stretch',
    marginTop: spacing.md,
    paddingVertical: spacing.md,
  },
  stat: { flex: 1, paddingHorizontal: spacing.sm, gap: 4 },
  statIcon: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    backgroundColor: colors.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  statValue: {
    fontSize: font.lg,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.3,
    fontVariant: ['tabular-nums'],
  },
  statLabel: { fontSize: font.xs, color: colors.textMuted, fontWeight: '600', lineHeight: 16 },
  statDivider: { width: 1, backgroundColor: colors.border, marginVertical: 4 },

  shiftRow: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.md },
  shift: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    minHeight: 138,
    justifyContent: 'space-between',
  },
  shiftDone: { borderColor: '#C9E6D7' },
  shiftTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  shiftIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    backgroundColor: colors.accentTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shiftIconDone: { backgroundColor: colors.successTint },
  shiftTitle: {
    fontSize: font.md,
    fontWeight: '800',
    color: colors.text,
    marginTop: spacing.sm,
    lineHeight: 21,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginTop: spacing.sm,
  },
  statusPillDone: { backgroundColor: colors.successTint },
  statusText: { fontSize: 11, fontWeight: '700', color: colors.textMuted },
  statusTextDone: { color: colors.success },

  pressed: { opacity: 0.82, transform: [{ scale: 0.99 }] },
  cta: { marginTop: spacing.lg, marginBottom: spacing.sm },
});
