import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { Header } from '@/components/Header';
import { Notice } from '@/components/Notice';
import { Screen } from '@/components/Screen';
import { listCustomers } from '@/db/customers';
import { listPendingByCustomer } from '@/db/reports';
import type { Customer } from '@/db/schema';
import { mlToLitres } from '@/utils/billing';
import { formatRupees } from '@/utils/format';
import { colors, font, radius, spacing } from '@/theme/theme';

export default function CustomersScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [showInactive, setShowInactive] = useState(false);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [pending, setPending] = useState<Map<number, number>>(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(search), 180);
    return () => clearTimeout(timer);
  }, [search]);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      setError(null);
      Promise.all([
        listCustomers({ search: debounced, includeInactive: showInactive }),
        listPendingByCustomer(),
      ])
        .then(([list, money]) => {
          if (!alive) return;
          setCustomers(list);
          setPending(money);
          setLoading(false);
        })
        .catch(() => {
          if (!alive) return;
          setError(t('errors.loadFailed'));
          setLoading(false);
        });
      return () => {
        alive = false;
      };
    }, [debounced, showInactive, t]),
  );

  const totalPending = useMemo(
    () => customers.reduce((sum, customer) => sum + Math.max(0, pending.get(customer.id) ?? 0), 0),
    [customers, pending],
  );

  const renderItem = ({ item }: { item: Customer }) => {
    const owes = pending.get(item.id) ?? 0;
    const initial = item.name.trim().charAt(0).toUpperCase() || '?';
    return (
      <Card
        onPress={() => router.push(`/customer/${item.id}`)}
        style={[styles.row, item.active === 0 && styles.rowInactive]}
      >
        <View style={[styles.avatar, item.active === 0 && styles.avatarInactive]}>
          <Text style={styles.avatarText}>{initial}</Text>
        </View>

        <View style={styles.rowMain}>
          <View style={styles.nameRow}>
            <Text style={styles.name} numberOfLines={1}>
              {item.name}
            </Text>
            <View style={styles.qtyPill}>
              <Text style={styles.qtyPillText}>
                {mlToLitres(item.default_qty_ml)} {t('common.litre')}
              </Text>
            </View>
            {item.active === 0 ? (
              <View style={styles.inactiveTag}>
                <Text style={styles.inactiveTagText}>{t('customers.inactive')}</Text>
              </View>
            ) : null}
          </View>

          <Text style={styles.meta} numberOfLines={1}>
            {t('shift.' + item.shift)} · {formatRupees(item.rate_per_litre_paise)}{' '}
            {t('customers.perLitre')}
          </Text>
          {item.phone?.trim() ? (
            <Text style={styles.metaFaint} numberOfLines={1}>
              {item.phone}
            </Text>
          ) : null}
        </View>

        <View style={styles.rowRight}>
          <Text style={[styles.owes, owes <= 0 && styles.settled]} numberOfLines={1}>
            {formatRupees(owes)}
          </Text>
          <Text style={styles.pendingLabel} numberOfLines={1}>
            {t('customers.pending')}
          </Text>
        </View>
      </Card>
    );
  };

  return (
    <Screen padded={false} style={styles.root}>
      <View style={styles.headerWrap}>
        <Header
          title={t('customers.title')}
          subtitle={
            loading
              ? undefined
              : t('customers.countPending', {
                  count: customers.length,
                  amount: formatRupees(totalPending),
                })
          }
        />

        <View style={styles.searchRow}>
          <Ionicons name="search" size={20} color={colors.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder={t('customers.search')}
            placeholderTextColor={colors.textFaint}
            style={styles.searchInput}
            returnKeyType="search"
          />
          {search ? (
            <Pressable
              onPress={() => setSearch('')}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={t('common.close')}
            >
              <Ionicons name="close-circle" size={20} color={colors.textMuted} />
            </Pressable>
          ) : null}
        </View>

        <Pressable
          onPress={() => setShowInactive((v) => !v)}
          style={({ pressed }) => [
            styles.chip,
            showInactive && styles.chipActive,
            pressed && styles.pressed,
          ]}
          accessibilityRole="button"
          accessibilityState={{ selected: showInactive }}
        >
          <Ionicons
            name={showInactive ? 'checkbox' : 'square-outline'}
            size={18}
            color={showInactive ? colors.primary : colors.textMuted}
          />
          <Text style={[styles.chipText, showInactive && styles.chipTextActive]}>
            {t('customers.showInactive')}
          </Text>
        </Pressable>

        {error ? <Notice message={error} tone="error" /> : null}
      </View>

      {loading ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : (
        <FlatList
          data={customers}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          style={styles.listFlex}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          ItemSeparatorComponent={() => <View style={styles.sep} />}
          ListEmptyComponent={
            debounced ? (
              <EmptyState
                icon="search-outline"
                title={t('customers.noResults', { query: debounced })}
              />
            ) : (
              <EmptyState
                icon="people-outline"
                title={t('customers.empty')}
                actionLabel={t('customers.add')}
                onAction={() => router.push('/customer/new')}
              />
            )
          }
        />
      )}

      <View style={styles.footer}>
        <Button
          title={t('customers.add')}
          icon={<Ionicons name="add" size={24} color={colors.white} />}
          onPress={() => router.push('/customer/new')}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  root: { paddingHorizontal: 0 },
  headerWrap: { paddingHorizontal: spacing.lg + 4 },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    minHeight: 54,
  },
  searchInput: {
    flex: 1,
    fontSize: font.md,
    color: colors.text,
    paddingVertical: spacing.md,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    marginTop: spacing.md,
    paddingVertical: 8,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  chipActive: { backgroundColor: colors.primaryTint, borderColor: colors.primaryRing },
  chipText: { fontSize: font.sm, fontWeight: '700', color: colors.textMuted },
  chipTextActive: { color: colors.primary },
  pressed: { opacity: 0.7 },
  list: {
    paddingHorizontal: spacing.lg + 4,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl,
  },
  listFlex: { flex: 1 },
  sep: { height: spacing.sm },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md + 2,
  },
  rowInactive: { opacity: 0.66 },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInactive: { backgroundColor: colors.surfaceMuted },
  avatarText: { fontSize: font.lg, fontWeight: '800', color: colors.primary },
  rowMain: { flex: 1, gap: 3 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { fontSize: 17, fontWeight: '800', color: colors.text, flexShrink: 1, letterSpacing: -0.2 },
  qtyPill: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.pill,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  qtyPillText: { fontSize: 10, fontWeight: '800', color: colors.textMuted },
  inactiveTag: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.pill,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  inactiveTagText: { fontSize: 10, fontWeight: '800', color: colors.textMuted },
  meta: { fontSize: font.xs, color: colors.textMuted, fontWeight: '500' },
  metaFaint: { fontSize: font.xs, color: colors.textFaint, fontWeight: '500' },
  rowRight: { alignItems: 'flex-end', gap: 1, minWidth: 72 },
  owes: {
    fontSize: font.md,
    fontWeight: '800',
    color: colors.accent,
    fontVariant: ['tabular-nums'],
  },
  settled: { color: colors.success },
  pendingLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.textFaint,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },

  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  footer: {
    paddingHorizontal: spacing.lg + 4,
    paddingVertical: spacing.md,
    backgroundColor: colors.bg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
