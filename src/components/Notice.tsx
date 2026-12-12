import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View } from 'react-native';
import { colors, font, radius, spacing } from '@/theme/theme';

interface Props {
  message: string | null;
  tone?: 'success' | 'error';
}

/** Small inline confirmation / error strip. Renders nothing when message is empty. */
export function Notice({ message, tone = 'success' }: Props) {
  if (!message) return null;
  const isError = tone === 'error';
  return (
    <View style={[styles.wrap, isError ? styles.error : styles.success]}>
      <Ionicons
        name={isError ? 'alert-circle' : 'checkmark-circle'}
        size={20}
        color={isError ? colors.danger : colors.success}
      />
      <Text style={[styles.text, { color: isError ? colors.danger : colors.success }]}>
        {message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: radius.sm,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  success: { backgroundColor: colors.successTint, borderColor: '#C9E6D7' },
  error: { backgroundColor: colors.dangerTint, borderColor: '#F0CFCB' },
  text: { flex: 1, fontSize: font.sm, fontWeight: '600', lineHeight: 20 },
});
