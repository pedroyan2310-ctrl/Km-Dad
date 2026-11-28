// Cartão pequeno para "KM de hoje / semana / mês" — número grande, legenda
// abaixo, alto contraste.

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing, typography } from '../theme/colors';

export default function StatCard({ value, unit = 'km', label, accentColor = colors.orange }) {
  return (
    <View style={[styles.card, { borderColor: accentColor }]}>
      <Text style={[styles.value, { color: accentColor }]} numberOfLines={1} adjustsFontSizeToFit>
        {value}
        <Text style={styles.unit}> {unit}</Text>
      </Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: colors.backgroundCard,
    borderRadius: 16,
    borderWidth: 2,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
    marginHorizontal: spacing.xs,
  },
  value: {
    fontSize: typography.big,
    fontWeight: '800',
  },
  unit: {
    fontSize: typography.label,
    fontWeight: '600',
  },
  label: {
    marginTop: spacing.xs,
    fontSize: typography.label,
    color: colors.textSecondary,
    textAlign: 'center',
    fontWeight: '600',
  },
});
