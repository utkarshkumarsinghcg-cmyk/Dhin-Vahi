import Ionicons from '@expo/vector-icons/Ionicons';
import * as LocalAuthentication from 'expo-local-authentication';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApp } from '@/store/app';
import { verifyPin } from '@/utils/pin';
import { colors, font, radius, spacing } from '@/theme/theme';
import { PinPad } from './PinPad';

/** Full-screen app lock with PIN and optional fingerprint. */
export function UnlockGate() {
  const { t } = useTranslation();
  const pinHash = useApp((s) => s.pinHash);
  const unlock = useApp((s) => s.unlock);
  const [error, setError] = useState<string | null>(null);
  const [token, setToken] = useState(0);
  const [biometricReady, setBiometricReady] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      const [hw, enrolled] = await Promise.all([
        LocalAuthentication.hasHardwareAsync(),
        LocalAuthentication.isEnrolledAsync(),
      ]);
      if (alive) setBiometricReady(hw && enrolled);
    })();
    return () => {
      alive = false;
    };
  }, []);

  const submit = async (pin: string) => {
    if (await verifyPin(pin, pinHash)) {
      setError(null);
      unlock();
    } else {
      setError(t('pin.wrong'));
      setToken((n) => n + 1);
    }
  };

  const useBiometric = async () => {
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: t('pin.biometric'),
        cancelLabel: t('common.cancel'),
      });
      if (result.success) unlock();
    } catch {
      // Cancelled or unavailable: the PIN pad stays usable.
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.top}>
        <View style={styles.iconCircle}>
          <Ionicons name="lock-closed" size={28} color={colors.primary} />
        </View>
        <Text style={styles.title}>{t('pin.title')}</Text>
        <Text style={styles.subtitle}>{t('pin.subtitle')}</Text>
      </View>

      <PinPad
        onComplete={submit}
        error={error}
        clearToken={token}
        footer={
          biometricReady ? (
            <Pressable onPress={useBiometric} style={({ pressed }) => [styles.bio, pressed && styles.pressed]}>
              <Ionicons name="finger-print" size={24} color={colors.primary} />
              <Text style={styles.bioText}>{t('pin.biometric')}</Text>
            </Pressable>
          ) : null
        }
      />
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
    zIndex: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  top: { alignItems: 'center', marginBottom: spacing.md, paddingHorizontal: spacing.xl },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  title: { fontSize: font.xxl, fontWeight: '800', color: colors.text },
  subtitle: { fontSize: font.md, color: colors.textMuted, marginTop: spacing.xs },
  bio: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.xl,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryTint,
  },
  pressed: { opacity: 0.7 },
  bioText: { fontSize: font.md, fontWeight: '700', color: colors.primary },
});
