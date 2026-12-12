import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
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

  const renderItem = ({ item }: { item: Customer }) => {
    const owes = pending.get(item.id) ?? 0;
    return (
      <Card
        onPress={() => router.push(`/customer/${item.id}`)}
        style={[styles.row, item.active === 0 && styles.rowInactive]}
      >
        <View style={styles.rowMain}>
          <View style={styles.nameRow}>
            <Text style={styles.name} numberOfLines={1}>
              {item.name}
            </Text>
            {item.active === 0 ? (
              <View style={styles.inactiveTag}>
                <Text style={styles.inactiveTagText}>{t('customers.inactive')}</Text>
              </View>
            ) : null}
          </View>
          <Text style={styles.meta} numberOfLines={1}>
            {item.phone?.trim()
              ? item.phone
              : `${t('shift.' + item.shift)} · ${t('customers.perLitre')} ${formatRupees(
                  item.rate_per_litre_paise,
                )}`}
          </Text>
          {item.phone?.trim() ? (
            <Text style={styles.meta} numberOfLines={1}>
              {t('shift.' + item.shift)} · {t('customers.perLitre')}{' '}
              {formatRupees(item.rate_per_litre_paise)}
            </Text>
          ) : null}
        </View>

        <View style={styles.rowRight}>
          <Text style={styles.qty}>
            {mlToLitres(item.default_qty_ml)} {t('common.litre')}
          </Text>
          {owes > 0 ? (
            <Text style={styles.owes} numberOfLines={1}>
              {formatRupees(owes)}
            </Text>
          ) : (
            <Text style={styles.settled} numberOfLines={1}>
              {formatRupees(0)}
            </Text>
          )}
        </View>
      </Card>
    );
  };

  return (
    <Screen padded={false} style={styles.root}>
      <View style={styles.headerWrap}>
        <Header title={t('customers.title')} subtitle={t('home.customersCount', { count: customers.length })} />

        <View style={styles.searchRow}>
          <Ionicons name="search" size={20} color={colors.textFaint} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder={t('customers.search')}
            placeholderTextColor={colors.textFaint}
            style={styles.searchInput}
            returnKeyType="search"
          />
          {search ? (
            <Pressable onPress={() => setSearch('')} hitSlop={10}>
              <Ionicons name="close-circle" size={20} color={colors.textFaint} />
            </Pressable>
          ) : null}
        </View>

        <Pressable
          onPress={() => setShowInactive((v) => !v)}
          style={({ pressed }) => [styles.chip, showInactive && styles.chipActive, pressed && styles.pressed]}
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
  headerWrap: { paddingHorizontal: spacing.lg },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    minHeight: 52,
  },
  searchInput: { flex: 1, fontSize: font.md, color: colors.text, paddingVertical: spacing.sm },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    marginTop: spacing.md,
    paddingVertical: 6,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
  },
  chipActive: { backgroundColor: colors.primaryTint },
  chipText: { fontSize: font.sm, fontWeight: '700', color: colors.textMuted },
  chipTextActive: { color: colors.primary },
  pressed: { opacity: 0.7 },
  list: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xxl },
  listFlex: { flex: 1 },
  sep: { height: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.md },
  rowInactive: { opacity: 0.7 },
  rowMain: { flex: 1, gap: 2 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { fontSize: font.lg, fontWeight: '800', color: colors.text, flexShrink: 1 },
  inactiveTag: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  inactiveTagText: { fontSize: 10, fontWeight: '800', color: colors.textMuted },
  meta: { fontSize: font.xs, color: colors.textMuted },
  rowRight: { alignItems: 'flex-end', gap: 2 },
  qty: { fontSize: font.md, fontWeight: '800', color: colors.text },
  owes: { fontSize: font.sm, fontWeight: '800', color: colors.accent },
  settled: { fontSize: font.xs, color: colors.success, fontWeight: '700' },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.bg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
