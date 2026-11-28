// Tela principal: o número grande de KM totais, os três cartões (hoje,
// semana, mês), velocidade atual, status do rastreamento e os botões de
// ação. É a tela que fica aberta o dia inteiro no painel do caminhão.

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';

import { colors, spacing, typography } from '../theme/colors';
import RoadBackground from '../components/RoadBackground';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import BigButton from '../components/BigButton';
import MilestoneModal from '../components/MilestoneModal';
import {
  getTotals,
  getTrackingState,
  getPendingCelebration,
  clearPendingCelebration,
} from '../db/database';
import {
  getPermissionsStatus,
  syncTrackingWithState,
  pauseTracking,
  resumeTracking,
  markTodayAsDayOff,
  cancelDayOff,
} from '../services/trackingController';
import { syncPendingCities } from '../services/geocodingSync';
import {
  todayDateKey,
  weekStartDateKey,
  monthStartDateKey,
  formatKmBig,
  formatKmPrecise,
  formatSpeedKmh,
} from '../services/formatters';

const POLL_INTERVAL_MS = 3000;

function deriveStatus(perm, trackingState) {
  if (!perm.foreground || !perm.background) return 'sem_permissao';
  if (trackingState.dayOffDate === todayDateKey()) return 'folga';
  if (trackingState.paused) return 'pausado';
  return 'rastreando';
}

export default function HomeScreen({ onOpenHistory }) {
  const [totals, setTotals] = useState({ totalMeters: 0, todayMeters: 0, weekMeters: 0, monthMeters: 0 });
  const [status, setStatus] = useState('pausado');
  const [speedKmh, setSpeedKmh] = useState(0);
  const [pendingMilestone, setPendingMilestone] = useState(null);
  const appState = useRef(AppState.currentState);

  const refreshData = useCallback(async () => {
    const [newTotals, trackingState, perm, pendingKm] = await Promise.all([
      getTotals({
        todayKey: todayDateKey(),
        weekStartKey: weekStartDateKey(),
        monthStartKey: monthStartDateKey(),
      }),
      getTrackingState(),
      getPermissionsStatus(),
      getPendingCelebration(),
    ]);

    setTotals(newTotals);
    setStatus(deriveStatus(perm, trackingState));
    setSpeedKmh(trackingState.lastSpeedKmh);
    setPendingMilestone(pendingKm);
  }, []);

  useEffect(() => {
    refreshData();
    const interval = setInterval(refreshData, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [refreshData]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', async (next) => {
      const cameBack = appState.current.match(/inactive|background/) && next === 'active';
      appState.current = next;
      if (cameBack) {
        await syncTrackingWithState();
        await syncPendingCities();
        await refreshData();
      }
    });
    return () => sub.remove();
  }, [refreshData]);

  async function handleTogglePause() {
    if (status === 'rastreando') {
      await pauseTracking();
    } else if (status === 'pausado') {
      await resumeTracking();
    }
    await refreshData();
  }

  async function handleDayOff() {
    await markTodayAsDayOff();
    await refreshData();
  }

  async function handleCancelDayOff() {
    await cancelDayOff();
    await refreshData();
  }

  async function handleShare() {
    const km = formatKmBig(totals.totalMeters);
    const message = `🚛 Já rodei ${km} km desde que comecei a usar o app KM do Pai!`;
    try {
      const canOpenWhatsApp = await Linking.canOpenURL('whatsapp://send');
      if (canOpenWhatsApp) {
        await Linking.openURL(`whatsapp://send?text=${encodeURIComponent(message)}`);
        return;
      }
    } catch {
      // segue para o compartilhamento genérico
    }
    try {
      await Share.share({ message });
    } catch {
      // usuário cancelou ou não há app de compartilhamento — tudo bem
    }
  }

  function handleCloseMilestone() {
    clearPendingCelebration();
    setPendingMilestone(null);
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <RoadBackground opacity={0.14} />

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.appName}>KM do Pai</Text>
        <StatusBadge status={status} />

        <View style={styles.totalBlock}>
          <Text style={styles.totalLabel}>TOTAL DESDE A INSTALAÇÃO</Text>
          <Text style={styles.totalValue} adjustsFontSizeToFit numberOfLines={1}>
            {formatKmBig(totals.totalMeters)}
            <Text style={styles.totalUnit}> km</Text>
          </Text>
        </View>

        <View style={styles.statsRow}>
          <StatCard value={formatKmPrecise(totals.todayMeters)} label="HOJE" accentColor={colors.orange} />
          <StatCard value={formatKmPrecise(totals.weekMeters)} label="ESSA SEMANA" accentColor={colors.yellow} />
          <StatCard value={formatKmPrecise(totals.monthMeters)} label="ESSE MÊS" accentColor={colors.info} />
        </View>

        {status === 'rastreando' && (
          <View style={styles.speedBlock}>
            <Text style={styles.speedValue}>{formatSpeedKmh(speedKmh)}</Text>
            <Text style={styles.speedUnit}>km/h agora</Text>
          </View>
        )}

        <View style={styles.actions}>
          {status === 'sem_permissao' && (
            <BigButton
              label="Abrir configurações do Android"
              variant="danger"
              onPress={() => Linking.openSettings()}
            />
          )}

          {status === 'rastreando' && (
            <>
              <BigButton label="⏸  Pausar contagem" variant="warning" onPress={handleTogglePause} />
              <BigButton label="🏖  Estou de folga hoje" variant="secondary" onPress={handleDayOff} />
            </>
          )}

          {status === 'pausado' && (
            <BigButton label="▶️  Continuar contagem" variant="success" onPress={handleTogglePause} />
          )}

          {status === 'folga' && (
            <BigButton label="Voltar a trabalhar hoje" variant="success" onPress={handleCancelDayOff} />
          )}

          <BigButton label="📋  Ver histórico de viagens" variant="secondary" onPress={onOpenHistory} />
          <BigButton label="📲  Compartilhar meu total de KM" variant="primary" onPress={handleShare} />
        </View>
      </ScrollView>

      <MilestoneModal
        visible={!!pendingMilestone}
        km={pendingMilestone || 0}
        onClose={handleCloseMilestone}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flexGrow: 1,
    padding: spacing.lg,
    alignItems: 'stretch',
  },
  appName: {
    fontSize: typography.title,
    fontWeight: '900',
    color: colors.orange,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  totalBlock: {
    alignItems: 'center',
    marginVertical: spacing.md,
  },
  totalLabel: {
    fontSize: typography.label,
    fontWeight: '700',
    color: colors.textSecondary,
    letterSpacing: 1,
    marginBottom: spacing.xs,
  },
  totalValue: {
    fontSize: typography.huge,
    fontWeight: '900',
    color: colors.textPrimary,
  },
  totalUnit: {
    fontSize: typography.title,
    color: colors.textSecondary,
    fontWeight: '700',
  },
  statsRow: {
    flexDirection: 'row',
    marginVertical: spacing.md,
  },
  speedBlock: {
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  speedValue: {
    fontSize: typography.big,
    fontWeight: '800',
    color: colors.yellow,
  },
  speedUnit: {
    fontSize: typography.label,
    color: colors.textSecondary,
  },
  actions: {
    marginTop: spacing.sm,
  },
});
