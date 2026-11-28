// Raiz do app. Não usa nenhuma biblioteca de navegação de propósito — são só
// 3 telas, numa única sequência, e manter isso simples (sem Expo Router /
// React Navigation) significa menos peças nativas que podem dar problema na
// hora de gerar o APK. A "navegação" aqui é só: qual tela mostrar agora.

import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';

import { colors, typography } from './src/theme/colors';
import { initDatabase, isOnboardingDone } from './src/db/database';
import { syncTrackingWithState } from './src/services/trackingController';
import { startAutoSyncOnReconnect, syncPendingCities } from './src/services/geocodingSync';
import OnboardingScreen from './src/screens/OnboardingScreen';
import HomeScreen from './src/screens/HomeScreen';
import HistoryScreen from './src/screens/HistoryScreen';

const SCREEN = {
  LOADING: 'loading',
  ONBOARDING: 'onboarding',
  HOME: 'home',
  HISTORY: 'history',
};

export default function App() {
  const [screen, setScreen] = useState(SCREEN.LOADING);

  useEffect(() => {
    (async () => {
      await initDatabase();
      const done = await isOnboardingDone();

      if (done) {
        await syncTrackingWithState();
        syncPendingCities();
        setScreen(SCREEN.HOME);
      } else {
        setScreen(SCREEN.ONBOARDING);
      }

      startAutoSyncOnReconnect();
    })();
  }, []);

  if (screen === SCREEN.LOADING) {
    return (
      <View style={styles.loading}>
        <StatusBar style="light" />
        <Text style={styles.loadingText}>KM do Pai</Text>
      </View>
    );
  }

  if (screen === SCREEN.ONBOARDING) {
    return <OnboardingScreen onFinished={() => setScreen(SCREEN.HOME)} />;
  }

  if (screen === SCREEN.HISTORY) {
    return <HistoryScreen onBack={() => setScreen(SCREEN.HOME)} />;
  }

  return <HomeScreen onOpenHistory={() => setScreen(SCREEN.HISTORY)} />;
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    color: colors.orange,
    fontSize: typography.title,
    fontWeight: '900',
  },
});
