import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { Header } from '@/components/Header';
import { Notice } from '@/components/Notice';
import { QtyStepper } from '@/components/QtyStepper';
import { Screen } from '@/components/Screen';
import { Segmented } from '@/components/Segmented';
import { saveDeliveries, type DeliveryInput } from '@/db/deliveries';
import { getEntryRows, type EntryRow } from '@/db/reports';
import type { Shift } from '@/db/schema';
import { mlToLitres } from '@/utils/billing';
import { addDays, formatDate, localeFor, todayISO } from '@/utils/dates';
import { formatRupees } from '@/utils/format';
import { colors, font, layout, radius, spacing } from '@/theme/theme';

const EntryRowView = memo(function EntryRowView({
  row,
  qty,
  onChange,
}: {
  row: EntryRow;
  qty: number;
  onChange: (id: number, ml: number) => void;
}) {
  const { t } = useTranslation();
  const skipped = qty === 0;
  const rate = row.saved_rate_per_litre_paise ?? row.rate_per_litre_paise;
  const linePaise = Math.round((qty * rate) / 1000);

  return (
    <View style={[styles.row, skipped && styles.rowSkipped]}>
      <View style={styles.rowTop}>
        <View style={styles.rowInfo}>
          <Text style={styles.name} numberOfLines={1}>
            {row.name}
          </Text>
          <Text style={styles.meta} numberOfLines={1}>
            {formatRupees(row.rate_per_litre_paise)} {t('customers.perLitre')} ·{' '}
            {mlToLitres(row.default_qty_ml)} {t('common.litre')}
          </Text>
        </View>

        <Pressable
          onPress={() => onChange(row.id, skipped ? row.default_qty_ml : 0)}
          accessibilityRole="button"
          accessibilityState={{ selected: skipped }}
          style={({ pressed }) => [
            styles.skip,
            skipped && styles.skipActive,
            pressed && styles.pressed,
          ]}
          hitSlop={4}
        >
          <Ionicons
            name={skipped ? 'checkmark-circle' : 'remove-circle-outline'}
            size={16}
            color={skipped ? colors.accent : colors.textMuted}
          />
          <Text style={[styles.skipText, skipped && styles.skipTextActive]} numberOfLines={1}>
            {t('entry.noMilk')}
          </Text>
        </Pressable>
      </View>

      <View style={styles.rowBottom}>
        <View style={styles.stepperWrap}>
          <QtyStepper valueMl={qty} onChange={(ml) => onChange(row.id, ml)} />
        </View>

        <View style={styles.lineAmount}>
          <Text style={[styles.amountText, skipped && styles.amountMuted]} numberOfLines={1}>
            {skipped ? '—' : formatRupees(linePaise)}
          </Text>
          {row.saved_qty_ml !== null ? (
            <View style={styles.savedTag}>
              <Ionicons name="checkmark-circle" size={12} color={colors.success} />
              <Text style={styles.savedText}>{t('entry.saved')}</Text>
            </View>
          ) : (
            <Text style={styles.amountHint} numberOfLines={1}>
              {t('entry.changeQty')}
            </Text>
          )}
        </View>
      </View>
    </View>
  );
});

export default function EntryScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams<{ shift?: string; date?: string }>();

  const [date, setDate] = useState(
    params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date) ? params.date : todayISO(),
  );
  const [shift, setShift] = useState<Shift>(
    params.shift === 'evening'
      ? 'evening'
      : params.shift === 'morning'
        ? 'morning'
        : new Date().getHours() < 13
          ? 'morning'
          : 'evening',
  );
  const [rows, setRows] = useState<EntryRow[]>([]);
  const [quantities, setQuantities] = useState<Map<number, number>>(new Map());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);

  const loadRows = useCallback(async () => {
    const list = await getEntryRows(date, shift);
    const next = new Map<number, number>();
    for (const row of list) {
      next.set(row.id, row.saved_qty_ml ?? row.default_qty_ml);
    }
    setRows(list);
    setQuantities(next);
    setDirty(false);
  }, [date, shift]);

  // Reload on focus too: a customer may have been added from the empty state.
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      setLoading(true);
      setError(null);
      loadRows()
        .catch(() => {
          if (alive) setError(t('errors.loadFailed'));
        })
        .finally(() => {
          if (alive) setLoading(false);
        });
      return () => {
        alive = false;
      };
    }, [loadRows, t]),
  );

  const setQty = useCallback((id: number, ml: number) => {
    setNotice(null);
    setDirty(true);
    setQuantities((prev) => {
      const next = new Map(prev);
      next.set(id, ml);
      return next;
    });
  }, []);

  /** Ask before throwing away a shift the vendor has edited but not saved. */
  const confirmDiscard = useCallback(
    (action: () => void) => {
      if (!dirty) {
        action();
        return;
      }
      Alert.alert(t('entry.unsavedTitle'), t('entry.unsavedMessage'), [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('entry.discard'), style: 'destructive', onPress: action },
      ]);
    },
    [dirty, t],
  );

  // Android hardware back must not silently drop the entry.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!dirty) return false;
      confirmDiscard(() => router.back());
      return true;
    });
    return () => sub.remove();
  }, [confirmDiscard, dirty, router]);

  const totals = useMemo(() => {
    let ml = 0;
    let rawPaise = 0;
    for (const row of rows) {
      const qty = quantities.get(row.id) ?? 0;
      const rate = row.saved_rate_per_litre_paise ?? row.rate_per_litre_paise;
      ml += qty;
      rawPaise += qty * rate;
    }
    return { ml, amountPaise: Math.round(rawPaise / 1000) };
  }, [rows, quantities]);

  const saveAll = async () => {
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const payload: DeliveryInput[] = rows.map((row) => ({
        customer_id: row.id,
        date,
        shift,
        qty_ml: quantities.get(row.id) ?? 0,
        // Keep an already-saved rate so editing today never rewrites an old price.
        rate_per_litre_paise: row.saved_rate_per_litre_paise ?? row.rate_per_litre_paise,
      }));
      await saveDeliveries(payload);

      await loadRows();
      setDirty(false);
      setNotice(t('entry.savedToastCount', { count: payload.length }));
    } catch {
      setError(t('entry.saveError'));
    } finally {
      setSaving(false);
    }
  };

  const isToday = date === todayISO();

  return (
    <Screen padded={false} style={styles.root}>
      <View style={styles.headerWrap}>
        <Header
          title={t('entry.title')}
          subtitle={formatDate(date, localeFor(i18n.language))}
          onBack={() => confirmDiscard(() => router.back())}
        />

        <View style={styles.dateRow}>
          <Pressable
            onPress={() => confirmDiscard(() => setDate((d) => addDays(d, -1)))}
            style={({ pressed }) => [styles.arrow, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={t('entry.yesterday')}
          >
            <Ionicons name="chevron-back" size={22} color={colors.text} />
          </Pressable>

          <Pressable
            onPress={() => confirmDiscard(() => setDate(todayISO()))}
            style={({ pressed }) => [styles.dateField, pressed && styles.pressed]}
          >
            <Ionicons name="calendar-outline" size={18} color={colors.primary} />
            <Text style={styles.dateText} numberOfLines={1}>
              {isToday ? t('home.today') : formatDate(date, localeFor(i18n.language))}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => confirmDiscard(() => setDate((d) => addDays(d, 1)))}
            style={({ pressed }) => [styles.arrow, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={t('entry.tomorrow')}
          >
            <Ionicons name="chevron-forward" size={22} color={colors.text} />
          </Pressable>
        </View>

        <Segmented
          value={shift}
          onChange={(value) => {
            confirmDiscard(() => {
              setShift(value);
              setNotice(null);
            });
          }}
          options={[
            { value: 'morning', label: t('shift.morning') },
            { value: 'evening', label: t('shift.evening') },
          ]}
        />

        <Text style={styles.hint}>{t('entry.hint')}</Text>
        {error ? <Notice message={error} tone="error" /> : null}
        <Notice message={notice} />
      </View>

      {loading ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(item) => String(item.id)}
          extraData={quantities}
          style={styles.listFlex}
          contentContainerStyle={styles.list}
          ItemSeparatorComponent={() => <View style={styles.sep} />}
          renderItem={({ item }) => (
            <EntryRowView row={item} qty={quantities.get(item.id) ?? 0} onChange={setQty} />
          )}
          ListEmptyComponent={
            <EmptyState
              icon="people-outline"
              title={t('entry.nothing')}
              actionLabel={t('customers.add')}
              onAction={() => router.push('/customer/new')}
            />
          }
        />
      )}

      {rows.length > 0 ? (
        <View style={styles.footer}>
          <View style={styles.totals}>
            <View style={styles.totalBlock}>
              <Text style={styles.totalLabel}>{t('entry.totalQty')}</Text>
              <Text style={styles.totalValue}>
                {mlToLitres(totals.ml)} {t('common.litre')}
              </Text>
            </View>
            <Text
              style={styles.totalAmount}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.6}
            >
              {formatRupees(totals.amountPaise)}
            </Text>
          </View>
          <Button
            title={t('entry.saveAll')}
            size="lg"
            loading={saving}
            disabled={saving}
            icon={<Ionicons name="save-outline" size={22} color={colors.white} />}
            onPress={saveAll}
          />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  root: { paddingHorizontal: 0 },
  headerWrap: { paddingHorizontal: layout.screenPad },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  arrow: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateField: {
    flex: 1,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
  },
  dateText: { fontSize: font.md, fontWeight: '800', color: colors.text },
  pressed: { opacity: 0.7 },
  hint: {
    fontSize: font.xs,
    color: colors.textMuted,
    marginTop: spacing.md,
    lineHeight: 18,
  },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: {
    paddingHorizontal: layout.screenPad,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
  },
  listFlex: { flex: 1 },
  sep: { height: spacing.sm },

  row: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm,
  },
  rowSkipped: { backgroundColor: colors.surfaceMuted, borderColor: 'transparent' },
  rowTop: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  rowInfo: { flex: 1 },
  name: { fontSize: font.lg, fontWeight: '800', color: colors.text, letterSpacing: -0.2 },
  meta: { fontSize: font.xs, color: colors.textMuted, marginTop: 2, fontWeight: '500' },
  skip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 40,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  skipActive: { backgroundColor: colors.accentTint, borderColor: '#EFD3AD' },
  skipText: { fontSize: font.xs, fontWeight: '800', color: colors.textMuted },
  skipTextActive: { color: colors.accent },

  rowBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: 2,
  },
  stepperWrap: { flex: 1 },
  lineAmount: { width: 66, alignItems: 'flex-end', gap: 2 },
  amountText: {
    fontSize: font.md,
    fontWeight: '800',
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  amountMuted: { color: colors.textFaint },
  amountHint: { fontSize: 9, color: colors.textFaint, fontWeight: '700' },
  savedTag: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  savedText: { fontSize: 10, fontWeight: '700', color: colors.success },

  footer: {
    paddingHorizontal: layout.screenPad,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: spacing.sm,
  },
  totals: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  totalBlock: { gap: 1 },
  totalLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  totalValue: {
    fontSize: font.lg,
    fontWeight: '800',
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  totalAmount: {
    fontSize: font.xxl,
    fontWeight: '800',
    color: colors.primary,
    marginLeft: spacing.sm,
    letterSpacing: -0.8,
    fontVariant: ['tabular-nums'],
  },
});
