// Tela de "parabéns" que aparece quando um marco de quilometragem é batido
// (1.000 km, 10.000 km, 50.000 km, e a cada 50.000 km depois disso).

import React from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';

import { colors, spacing, typography } from '../theme/colors';
import { formatMilestoneKm } from '../services/formatters';
import BigButton from './BigButton';

export default function MilestoneModal({ visible, km, onClose }) {
  if (!visible) return null;

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.emoji}>🏆🚛</Text>
          <Text style={styles.title}>PARABÉNS!</Text>
          <Text style={styles.subtitle}>Você já rodou</Text>
          <Text style={styles.km}>{formatMilestoneKm(km)} km</Text>
          <Text style={styles.subtitle}>desde que começou a usar o app!</Text>
          <BigButton label="Continuar na estrada" variant="primary" onPress={onClose} style={styles.button} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  card: {
    width: '100%',
    backgroundColor: colors.backgroundElevated,
    borderRadius: 24,
    borderWidth: 3,
    borderColor: colors.yellow,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
  },
  emoji: {
    fontSize: 56,
    marginBottom: spacing.sm,
  },
  title: {
    fontSize: typography.title,
    fontWeight: '900',
    color: colors.yellow,
    letterSpacing: 1,
  },
  subtitle: {
    fontSize: typography.body,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    textAlign: 'center',
  },
  km: {
    fontSize: typography.huge * 0.55,
    fontWeight: '900',
    color: colors.textPrimary,
    marginVertical: spacing.sm,
  },
  button: {
    marginTop: spacing.lg,
    width: '100%',
  },
});
