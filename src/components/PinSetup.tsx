import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { hashPin } from '@/utils/pin';
import { colors, font, spacing } from '@/theme/theme';
import { PinPad } from './PinPad';

interface Props {
  visible: boolean;
  onClose: () => void;
  onDone: (hash: string) => Promise<void>;
}

/** Two-step PIN setup: enter once, confirm once. */
export function PinSetup({ visible, onClose, onDone }: Props) {
  const { t } = useTranslation();
  const [step, setStep] = useState<0 | 1>(0);
  const [first, setFirst] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [token, setToken] = useState(0);
  const [busy, setBusy] = useState(false);

  const reset = () => {
    setStep(0);
    setFirst('');
    setError(null);
    setToken((n) => n + 1);
  };

  const close = () => {
    reset();
    onClose();
  };

  const complete = async (pin: string) => {
    if (step === 0) {
      setFirst(pin);
      setError(null);
      setStep(1);
      setToken((n) => n + 1);
      return;
    }
    if (pin !== first) {
      reset();
      setError(t('pin.mismatch'));
      return;
    }
    setBusy(true);
    try {
      await onDone(await hashPin(pin));
      reset();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={close}>
      <SafeAreaView style={styles.root} edges={['top', 'bottom', 'left', 'right']}>
        <View style={styles.content}>
          <Text style={styles.title}>
            {step === 0 ? t('pin.setupTitle') : t('pin.confirmTitle')}
          </Text>
          <Text style={styles.subtitle}>
            {step === 0 ? t('pin.setupSubtitle') : t('pin.confirmSubtitle')}
          </Text>
          <Text style={styles.hint}>{t('pin.weakHint')}</Text>

          <PinPad
            onComplete={complete}
            error={error}
            clearToken={token}
            footer={null}
          />

          <Pressable onPress={close} disabled={busy} style={({ pressed }) => [styles.cancel, pressed && styles.pressed]}>
            <Text style={styles.cancelText}>{t('common.cancel')}</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  title: { fontSize: font.xxl, fontWeight: '800', color: colors.text, textAlign: 'center' },
  subtitle: { fontSize: font.md, color: colors.textMuted, marginTop: spacing.xs, textAlign: 'center' },
  hint: { fontSize: font.sm, color: colors.textFaint, marginTop: spacing.sm, textAlign: 'center' },
  cancel: { marginTop: spacing.xl, padding: spacing.md },
  pressed: { opacity: 0.6 },
  cancelText: { fontSize: font.md, fontWeight: '700', color: colors.textMuted },
});
