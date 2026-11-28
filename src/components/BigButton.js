// Botão grande, com variações de cor. Feito para ser tocado com facilidade
// dentro de um caminhão em movimento — área de toque grande, texto grande.

import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, spacing, typography } from '../theme/colors';

const VARIANTS = {
  primary: { background: colors.orange, textColor: '#1A0F00' },
  secondary: { background: colors.backgroundCard, textColor: colors.textPrimary, border: colors.orange },
  success: { background: colors.success, textColor: '#06230F' },
  warning: { background: colors.yellow, textColor: '#2B1E00' },
  danger: { background: colors.danger, textColor: '#2B0000' },
  muted: { background: colors.backgroundCard, textColor: colors.textSecondary, border: colors.border },
};

export default function BigButton({
  label,
  onPress,
  variant = 'primary',
  icon = null,
  disabled = false,
  style,
  testID,
}) {
  const v = VARIANTS[variant] || VARIANTS.primary;

  return (
    <Pressable
      testID={testID}
      onPress={disabled ? undefined : onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: v.background,
          borderColor: v.border || 'transparent',
          borderWidth: v.border ? 2 : 0,
          opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
        },
        style,
      ]}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      {icon ? <Text style={styles.icon}>{icon}</Text> : null}
      <Text style={[styles.label, { color: v.textColor }]} numberOfLines={2}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 68,
    borderRadius: 18,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: spacing.sm,
  },
  icon: {
    fontSize: 26,
    marginRight: spacing.sm,
  },
  label: {
    fontSize: typography.subtitle,
    fontWeight: '800',
    textAlign: 'center',
  },
});
