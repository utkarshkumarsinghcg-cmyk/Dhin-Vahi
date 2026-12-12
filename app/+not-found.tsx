import { Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Screen } from '@/components/Screen';
import { colors, font, spacing } from '@/theme/theme';

export default function NotFound() {
  const { t } = useTranslation();
  return (
    <Screen>
      <View style={styles.wrap}>
        <Text style={styles.title}>{t('errors.generic')}</Text>
        <Link href="/" style={styles.link}>
          {t('common.back')}
        </Link>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: font.lg, fontWeight: '700', color: colors.text, textAlign: 'center' },
  link: { marginTop: spacing.lg, fontSize: font.md, fontWeight: '700', color: colors.primary },
});
