import type { PropsWithChildren } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, radius, shadow, spacing } from '@/theme/theme';

interface Props {
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  muted?: boolean;
}

export function Card({ children, style, onPress, muted = false }: PropsWithChildren<Props>) {
  const content = (
    <View style={[styles.card, muted && styles.muted, style]}>{children}</View>
  );
  if (!onPress) return content;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      android_ripple={{ color: 'rgba(11,107,99,0.08)' }}
      style={({ pressed }) => [pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  muted: { backgroundColor: colors.surfaceMuted, borderColor: 'transparent', elevation: 0 },
  pressed: { opacity: 0.92 },
});
