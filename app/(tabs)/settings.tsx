import Ionicons from '@expo/vector-icons/Ionicons';
import Constants from 'expo-constants';
import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Field } from '@/components/Field';
import { Header } from '@/components/Header';
import { Notice } from '@/components/Notice';
import { PinSetup } from '@/components/PinSetup';
import { Screen } from '@/components/Screen';
import { Segmented } from '@/components/Segmented';
import { resetDatabase } from '@/db';
import { SETTING_KEYS } from '@/db/settings';
import { readyLanguages } from '@/i18n/languages';
import { useApp } from '@/store/app';
import { mlToLitres } from '@/utils/billing';
import { cancelDailyReminder, scheduleDailyReminder } from '@/utils/reminders';
import { parseQuantityMl, parseRatePaise } from '@/utils/validation';
import { colors, font, radius, spacing } from '@/theme/theme';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

export default function SettingsScreen() {
  const { t } = useTranslation();
  const language = useApp((s) => s.language);
  const vendorName = useApp((s) => s.vendorName);
  const defaultQtyMl = useApp((s) => s.defaultQtyMl);
  const defaultRatePaise = useApp((s) => s.defaultRatePaise);
  const pinEnabled = useApp((s) => s.pinEnabled);
  const reminderEnabled = useApp((s) => s.reminderEnabled);
  const reminderHour = useApp((s) => s.reminderHour);
  const updateSettings = useApp((s) => s.updateSettings);
  const unlock = useApp((s) => s.unlock);

  const [vendorDraft, setVendorDraft] = useState(vendorName);
  const [qtyDraft, setQtyDraft] = useState(mlToLitres(defaultQtyMl));
  const [rateDraft, setRateDraft] = useState(String(defaultRatePaise / 100));
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pinModal, setPinModal] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setVendorDraft(vendorName);
    setQtyDraft(mlToLitres(defaultQtyMl));
    setRateDraft(String(defaultRatePaise / 100));
  }, [vendorName, defaultQtyMl, defaultRatePaise]);

  const saveDefaults = async () => {
    setNotice(null);
    setError(null);
    const qty = parseQuantityMl(qtyDraft);
    const rate = parseRatePaise(rateDraft);
    if (qty === null) {
      setError(t('errors.qtyInvalid'));
      return;
    }
    if (rate === null) {
      setError(t('errors.rateInvalid'));
      return;
    }
    try {
      await updateSettings({
        [SETTING_KEYS.vendorName]: vendorDraft.trim(),
        [SETTING_KEYS.defaultQtyMl]: String(qty),
        [SETTING_KEYS.defaultRatePaise]: String(rate),
      });
      setNotice(t('settings.saved'));
    } catch {
      setError(t('settings.saveError'));
    }
  };

  const changeLanguage = async (code: string) => {
    setNotice(null);
    try {
      await updateSettings({ [SETTING_KEYS.language]: code });
    } catch {
      setError(t('settings.saveError'));
    }
  };

  const toggleReminder = async (on: boolean) => {
    setNotice(null);
    setError(null);
    try {
      if (on) {
        const ok = await scheduleDailyReminder(
          reminderHour,
          t('notifications.reminderTitle'),
          t('notifications.reminderBody'),
        );
        if (!ok) {
          Alert.alert(t('errors.permissionDenied'));
          return;
        }
      } else {
        await cancelDailyReminder();
      }
      await updateSettings({
        [SETTING_KEYS.reminderEnabled]: on ? '1' : '0',
        [SETTING_KEYS.reminderHour]: String(reminderHour),
      });
    } catch {
      setError(t('settings.saveError'));
    }
  };

  const changeReminderHour = async (hour: string) => {
    const value = Number(hour);
    try {
      await updateSettings({ [SETTING_KEYS.reminderHour]: String(value) });
      if (reminderEnabled) {
        const ok = await scheduleDailyReminder(
          value,
          t('notifications.reminderTitle'),
          t('notifications.reminderBody'),
        );
        if (!ok) {
          await updateSettings({ [SETTING_KEYS.reminderEnabled]: '0' });
          Alert.alert(t('errors.permissionDenied'));
        }
      }
    } catch {
      setError(t('settings.saveError'));
    }
  };

  const savePin = async (hash: string) => {
    try {
      await updateSettings({
        [SETTING_KEYS.pinEnabled]: '1',
        [SETTING_KEYS.pinHash]: hash,
      });
      unlock();
      setPinModal(false);
      setNotice(t('pin.enabled'));
    } catch {
      setError(t('pin.setupError'));
    }
  };

  const turnOffPin = () => {
    Alert.alert(t('pin.turnOff'), t('common.confirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('pin.turnOff'),
        style: 'destructive',
        onPress: () => {
          updateSettings({
            [SETTING_KEYS.pinEnabled]: '0',
            [SETTING_KEYS.pinHash]: '',
          })
            .then(() => setNotice(t('pin.disabled')))
            .catch(() => setError(t('settings.saveError')));
        },
      },
    ]);
  };

  const resetAll = () => {
    Alert.alert(t('settings.reset'), t('settings.resetConfirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('settings.reset'),
        style: 'destructive',
        onPress: () => {
          setBusy(true);
          resetDatabase()
            .then(() => setNotice(t('settings.saved')))
            .catch(() => setError(t('errors.deleteFailed')))
            .finally(() => setBusy(false));
        },
      },
    ]);
  };

  return (
    <Screen padded={false}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Header title={t('tabs.settings')} />

        {error ? <Notice message={error} tone="error" /> : null}
        <Notice message={notice} />

        <Section title={t('settings.language')}>
          <View style={styles.langWrap}>
            {readyLanguages().map((lang) => {
              const active = lang.code === language;
              return (
                <Pressable
                  key={lang.code}
                  onPress={() => {
                    void changeLanguage(lang.code);
                  }}
                  style={({ pressed }) => [
                    styles.langChip,
                    active && styles.langChipActive,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={[styles.langChipText, active && styles.langChipTextActive]}>
                    {lang.nativeName}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Section>

        <Section title={t('settings.defaults')}>
          <Card style={styles.card}>
            <Field
              label={t('settings.vendorName')}
              value={vendorDraft}
              onChangeText={setVendorDraft}
              placeholder={t('settings.vendorNamePlaceholder')}
            />
            <View style={styles.twoCol}>
              <View style={styles.col}>
                <Field
                  label={t('settings.defaultQty')}
                  value={qtyDraft}
                  onChangeText={setQtyDraft}
                  keyboardType="decimal-pad"
                  suffix={t('common.litre')}
                />
              </View>
              <View style={styles.col}>
                <Field
                  label={t('settings.defaultRate')}
                  value={rateDraft}
                  onChangeText={setRateDraft}
                  keyboardType="decimal-pad"
                />
              </View>
            </View>
            <Button title={t('common.save')} onPress={saveDefaults} />
          </Card>
        </Section>

        <Section title={t('settings.reminder')}>
          <Card style={styles.card}>
            <View style={styles.switchRow}>
              <View style={styles.switchLabel}>
                <Text style={styles.rowTitle}>{t('settings.reminder')}</Text>
                <Text style={styles.rowMeta}>{t('settings.reminderTime', { hour: reminderHour })}</Text>
              </View>
              <Switch
                value={reminderEnabled}
                onValueChange={(value) => {
                  void toggleReminder(value);
                }}
                trackColor={{ true: colors.primary, false: colors.border }}
                thumbColor={colors.white}
              />
            </View>
            <Segmented
              value={String(reminderHour)}
              onChange={(hour) => {
                void changeReminderHour(hour);
              }}
              options={['5', '6', '7', '8'].map((h) => ({ value: h, label: `${h}:00` }))}
            />
          </Card>
        </Section>

        <Section title={t('settings.pin')}>
          <Card style={styles.card}>
            <View style={styles.switchRow}>
              <View style={styles.switchLabel}>
                <Text style={styles.rowTitle}>{t('settings.pin')}</Text>
                <Text style={styles.rowMeta}>
                  {pinEnabled ? t('pin.enabled') : t('pin.disabled')}
                </Text>
              </View>
              <View style={[styles.dot, pinEnabled && styles.dotOn]} />
            </View>
            {pinEnabled ? (
              <View style={styles.pinActions}>
                <Button
                  title={t('pin.change')}
                  variant="secondary"
                  size="md"
                  onPress={() => setPinModal(true)}
                  style={styles.flexBtn}
                />
                <Button title={t('pin.turnOff')} variant="danger" size="md" onPress={turnOffPin} style={styles.flexBtn} />
              </View>
            ) : (
              <Button
                title={t('pin.turnOn')}
                variant="secondary"
                size="md"
                icon={<Ionicons name="lock-closed-outline" size={18} color={colors.primary} />}
                onPress={() => setPinModal(true)}
              />
            )}
          </Card>
        </Section>

        <Section title={t('settings.backup')}>
          <Card muted>
            <View style={styles.backupRow}>
              <Ionicons name="cloud-upload-outline" size={22} color={colors.textFaint} />
              <Text style={styles.rowMeta}>{t('settings.backupSoon')}</Text>
            </View>
          </Card>
        </Section>

        <Section title={t('settings.about')}>
          <Card style={styles.card}>
            <Text style={styles.aboutName}>{t('appName')}</Text>
            <Text style={styles.rowMeta}>
              {t('settings.version', { version: Constants.expoConfig?.version ?? '1.0.0' })}
            </Text>
            <Text style={[styles.rowMeta, styles.dataNote]}>{t('settings.dataNote')}</Text>
          </Card>
        </Section>

        <Button
          title={t('settings.reset')}
          variant="danger"
          size="md"
          loading={busy}
          onPress={resetAll}
          style={styles.reset}
        />
      </ScrollView>

      <PinSetup visible={pinModal} onClose={() => setPinModal(false)} onDone={savePin} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl * 2 },
  section: { marginTop: spacing.xl },
  sectionTitle: {
    fontSize: font.sm,
    fontWeight: '800',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: spacing.sm,
  },
  card: { gap: spacing.sm },
  twoCol: { flexDirection: 'row', gap: spacing.md },
  col: { flex: 1 },
  langWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  langChip: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    minHeight: 52,
    justifyContent: 'center',
  },
  langChipActive: { backgroundColor: colors.primaryTint, borderColor: colors.primary },
  langChipText: { fontSize: font.md, fontWeight: '700', color: colors.text },
  langChipTextActive: { color: colors.primary },
  pressed: { opacity: 0.7 },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  switchLabel: { flex: 1 },
  rowTitle: { fontSize: font.md, fontWeight: '800', color: colors.text },
  rowMeta: { fontSize: font.sm, color: colors.textMuted, marginTop: 2 },
  dot: { width: 14, height: 14, borderRadius: radius.pill, backgroundColor: colors.border },
  dotOn: { backgroundColor: colors.success },
  pinActions: { flexDirection: 'row', gap: spacing.md },
  flexBtn: { flex: 1 },
  backupRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  aboutName: { fontSize: font.lg, fontWeight: '800', color: colors.text },
  dataNote: { lineHeight: 20 },
  reset: { marginTop: spacing.xxl },
});
