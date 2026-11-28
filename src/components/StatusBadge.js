// Indicador de status do rastreamento (bolinha colorida + texto), para
// entender em meio segundo o que está acontecendo.

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing, typography } from '../theme/colors';

const STATUS_CONFIG = {
  rastreando: { color: colors.success, label: 'Rastreando sua viagem' },
  pausado: { color: colors.warning, label: 'Pausado' },
  folga: { color: colors.info, label: 'Dia de folga' },
  sem_permissao: { color: colors.danger, label: 'Sem permissão de localização' },
};

export default function StatusBadge({ status }) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.pausado;

  return (
    <View style={styles.wrap}>
      <View style={[styles.dot, { backgroundColor: config.color }]} />
      <Text style={styles.label}>{config.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: colors.backgroundCard,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 999,
    marginBottom: spacing.md,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: spacing.sm,
  },
  label: {
    color: colors.textPrimary,
    fontSize: typography.label,
    fontWeight: '700',
  },
});
