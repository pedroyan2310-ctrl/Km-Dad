// Histórico de viagens: um dia por linha, com data, cidade de saída (quando
// descoberta), km rodados e tempo dirigindo — exatamente como pedido:
// "27/11/2026 - 342 km - 5h 12min dirigindo".

import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';

import { colors, spacing, typography } from '../theme/colors';
import { getHistory } from '../db/database';
import { syncPendingCities } from '../services/geocodingSync';
import { formatDateKeyBR, formatKmPrecise, formatDuration } from '../services/formatters';

export default function HistoryScreen({ onBack }) {
  const [days, setDays] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const rows = await getHistory({ limit: 365 });
    setDays(rows);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
    // Tenta preencher as cidades que ainda faltam, e recarrega a lista
    // quando (e se) alguma for resolvida.
    syncPendingCities().then((result) => {
      if (result.resolved > 0) load();
    });
  }, [load]);

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backButton} accessibilityRole="button">
          <Text style={styles.backText}>‹ Voltar</Text>
        </Pressable>
        <Text style={styles.title}>Histórico de viagens</Text>
        <View style={styles.backButtonSpacer} />
      </View>

      {!loading && days.length === 0 && (
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyText}>Ainda não há viagens registradas.{'\n'}Assim que você rodar, elas aparecem aqui.</Text>
        </View>
      )}

      <FlatList
        data={days}
        keyExtractor={(item) => item.date}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => <DayRow item={item} />}
      />
    </View>
  );
}

function DayRow({ item }) {
  return (
    <View style={styles.row}>
      <View style={styles.rowTop}>
        <Text style={styles.rowDate}>{formatDateKeyBR(item.date)}</Text>
        <Text style={styles.rowKm}>{formatKmPrecise(item.meters)} km</Text>
      </View>
      <View style={styles.rowBottom}>
        <Text style={styles.rowDetail}>⏱ {formatDuration(item.driving_seconds)} dirigindo</Text>
        {item.start_city ? <Text style={styles.rowCity}>📍 {item.start_city}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
  },
  backButton: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    minWidth: 80,
  },
  backButtonSpacer: {
    minWidth: 80,
  },
  backText: {
    color: colors.orange,
    fontSize: typography.subtitle,
    fontWeight: '800',
  },
  title: {
    color: colors.textPrimary,
    fontSize: typography.subtitle,
    fontWeight: '800',
  },
  listContent: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xl,
  },
  row: {
    backgroundColor: colors.backgroundCard,
    borderRadius: 16,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderLeftWidth: 5,
    borderLeftColor: colors.orange,
  },
  rowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rowDate: {
    fontSize: typography.subtitle,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  rowKm: {
    fontSize: typography.subtitle,
    fontWeight: '800',
    color: colors.orange,
  },
  rowBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  rowDetail: {
    fontSize: typography.label,
    color: colors.textSecondary,
  },
  rowCity: {
    fontSize: typography.label,
    color: colors.textSecondary,
  },
  emptyWrap: {
    padding: spacing.xl,
    alignItems: 'center',
  },
  emptyText: {
    color: colors.textSecondary,
    fontSize: typography.body,
    textAlign: 'center',
    lineHeight: 26,
  },
});
