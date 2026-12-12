import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { changeAppLanguage } from '@/i18n';
import { readyLanguages } from '@/i18n/languages';
import { useApp } from '@/store/app';
import { colors, font, radius, spacing } from '@/theme/theme';

/** First-launch language picker. Shown as a full-screen overlay until done. */
export function LanguageGate() {
  const { t } = useTranslation();
  const saved = useApp((s) => s.language);
  const completeOnboarding = useApp((s) => s.completeOnboarding);
  const [selected, setSelected] = useState(saved);
  const [busy, setBusy] = useState(false);

  const pick = (code: string) => {
    setSelected(code);
    // Preview immediately: the whole screen re-renders in that language.
    void changeAppLanguage(code);
  };

  const start = async () => {
    setBusy(true);
    try {
      await completeOnboarding(selected);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.mark}>
          <Ionicons name="water" size={30} color={colors.white} />
        </View>
        <Text style={styles.brand}>{t('appName')}</Text>
        <Text style={styles.title}>{t('onboarding.title')}</Text>
        <Text style={styles.subtitle}>{t('onboarding.subtitle')}</Text>

        <View style={styles.list}>
          {readyLanguages().map((lang) => {
            const active = lang.code === selected;
            return (
              <Pressable
                key={lang.code}
                onPress={() => pick(lang.code)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={({ pressed }) => [
                  styles.item,
                  active && styles.itemActive,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={[styles.native, active && styles.nativeActive]}>{lang.nativeName}</Text>
                <Ionicons
                  name={active ? 'checkmark-circle' : 'ellipse-outline'}
                  size={22}
                  color={active ? colors.primary : colors.textFaint}
                />
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <Pressable
        onPress={start}
        disabled={busy}
        accessibilityRole="button"
        style={({ pressed }) => [styles.cta, pressed && styles.pressed, busy && styles.ctaBusy]}
      >
        {busy ? (
          <ActivityIndicator color={colors.white} />
        ) : (
          <Text style={styles.ctaText}>{t('language.continue')}</Text>
        )}
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.bg,
    zIndex: 50,
  },
  content: { padding: spacing.xl, paddingBottom: spacing.xxl },
  mark: {
    width: 64,
    height: 64,
    borderRadius: radius.lg,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  brand: {
    fontSize: font.sm,
    fontWeight: '800',
    letterSpacing: 2,
    color: colors.primary,
    textTransform: 'uppercase',
    marginBottom: spacing.sm,
  },
  title: { fontSize: font.display, fontWeight: '800', color: colors.text, lineHeight: 40 },
  subtitle: {
    fontSize: font.md,
    color: colors.textMuted,
    lineHeight: 24,
    marginTop: spacing.sm,
    marginBottom: spacing.xl,
  },
  list: { gap: spacing.md },
  item: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.border,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  itemActive: { borderColor: colors.primary, backgroundColor: colors.primaryTint },
  pressed: { opacity: 0.85 },
  native: { fontSize: 24, fontWeight: '700', color: colors.text },
  nativeActive: { color: colors.primary },
  code: { fontSize: font.xs, fontWeight: '800', color: colors.textFaint, letterSpacing: 1 },
  cta: {
    margin: spacing.xl,
    minHeight: 64,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaBusy: { opacity: 0.7 },
  ctaText: { fontSize: font.xl, fontWeight: '800', color: colors.white },
});
