// Primeira tela que o pai vê. Explica o app em poucas palavras e cuida de
// pedir a permissão de localização "o tempo todo" — que no Android 10+
// precisa ser pedida em duas etapas (primeiro "enquanto usa o app", depois
// "o tempo todo", sendo que a segunda abre as configurações do próprio
// Android a partir do Android 11).

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';

import { colors, spacing, typography } from '../theme/colors';
import BigButton from '../components/BigButton';
import RoadBackground from '../components/RoadBackground';
import {
  requestForegroundPermission,
  requestBackgroundPermission,
  getPermissionsStatus,
  syncTrackingWithState,
} from '../services/trackingController';
import { ensureInstallDateSet, setOnboardingDone } from '../db/database';
import { todayDateKey } from '../services/formatters';

const STEP = {
  INTRO: 'intro',
  ASKING_FOREGROUND: 'asking_foreground',
  EXPLAIN_BACKGROUND: 'explain_background',
  WAITING_BACKGROUND: 'waiting_background',
  DENIED: 'denied',
};

export default function OnboardingScreen({ onFinished }) {
  const [step, setStep] = useState(STEP.INTRO);
  const [deniedWhat, setDeniedWhat] = useState(null); // 'foreground' | 'background'
  const appState = useRef(AppState.currentState);

  const finishOnboarding = useCallback(async () => {
    await ensureInstallDateSet(todayDateKey());
    await setOnboardingDone();
    await syncTrackingWithState();
    onFinished();
  }, [onFinished]);

  const checkAfterReturningFromSettings = useCallback(async () => {
    const status = await getPermissionsStatus();
    if (status.foreground && status.background) {
      await finishOnboarding();
    } else if (!status.foreground) {
      setDeniedWhat('foreground');
      setStep(STEP.DENIED);
    } else {
      // Voltou das configurações mas a permissão "o tempo todo" ainda não
      // está ativa — mostra a explicação de novo, sem travar o pai aqui.
      setStep(STEP.EXPLAIN_BACKGROUND);
    }
  }, [finishOnboarding]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      const cameBackToApp = appState.current.match(/inactive|background/) && next === 'active';
      appState.current = next;
      if (cameBackToApp && step === STEP.WAITING_BACKGROUND) {
        checkAfterReturningFromSettings();
      }
    });
    return () => sub.remove();
  }, [step, checkAfterReturningFromSettings]);

  async function handleStart() {
    setStep(STEP.ASKING_FOREGROUND);
    const foregroundResult = await requestForegroundPermission();
    if (foregroundResult !== 'granted') {
      setDeniedWhat('foreground');
      setStep(STEP.DENIED);
      return;
    }
    setStep(STEP.EXPLAIN_BACKGROUND);
  }

  async function handleOpenBackgroundPermission() {
    setStep(STEP.WAITING_BACKGROUND);
    const result = await requestBackgroundPermission();
    // Em muitos aparelhos essa chamada já abre a tela de Configurações do
    // Android e a Promise só resolve quando o usuário volta. Em outros, ela
    // resolve na hora. Os dois casos são tratados: se já resolveu como
    // concedida, seguimos direto; senão, o listener de AppState acima cuida
    // de checar de novo quando o pai voltar para o app.
    if (result === 'granted') {
      await finishOnboarding();
    }
  }

  function handleOpenSettings() {
    Linking.openSettings();
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <RoadBackground opacity={0.18} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.appName}>KM do Pai</Text>
        <Text style={styles.tagline}>Estrada do Pai 🚛</Text>

        {step === STEP.INTRO && (
          <>
            <InfoBlock
              title="O que este app faz"
              text="Ele conta sozinho, pelo GPS, quantos quilômetros você roda a partir de hoje. Não precisa apertar nada enquanto dirige."
            />
            <InfoBlock
              title="Funciona fechado e sem internet"
              text="Continua contando mesmo com a tela bloqueada ou o app fechado, e guarda tudo no celular mesmo sem sinal."
            />
            <InfoBlock
              title="Só precisamos de uma permissão"
              text='Para contar os km em segundo plano, o Android pede a permissão de localização "o tempo todo". Vamos te guiar nisso agora.'
            />
            <BigButton label="Começar a contar meus KM" onPress={handleStart} style={styles.mainButton} />
          </>
        )}

        {step === STEP.ASKING_FOREGROUND && <InfoBlock title="Um instante…" text="Pedindo a permissão de localização." />}

        {step === STEP.EXPLAIN_BACKGROUND && (
          <>
            <InfoBlock
              title="Falta um passo"
              text={
                'Agora vamos abrir as configurações do Android.\n\n' +
                'Toque em "Permissões" (ou "Localização") e escolha a opção "Permitir o tempo todo".\n\n' +
                'Depois, é só voltar para este app — ele continua sozinho.'
              }
            />
            <BigButton label="Abrir permissão de localização" onPress={handleOpenBackgroundPermission} />
          </>
        )}

        {step === STEP.WAITING_BACKGROUND && (
          <InfoBlock
            title="Esperando você voltar…"
            text='Ajuste a permissão para "Permitir o tempo todo" e depois volte para o app (use o botão de voltar do Android).'
          />
        )}

        {step === STEP.DENIED && (
          <>
            <InfoBlock
              title="Precisamos da permissão de localização"
              text={
                deniedWhat === 'foreground'
                  ? 'Sem a localização, o app não consegue contar os quilômetros. Toque abaixo para permitir.'
                  : 'A permissão "o tempo todo" ainda não está ativa. Toque abaixo para abrir as configurações e ativar.'
              }
            />
            <BigButton label="Tentar novamente" onPress={handleStart} variant="primary" />
            <BigButton label="Abrir configurações do Android" onPress={handleOpenSettings} variant="secondary" />
          </>
        )}
      </ScrollView>
    </View>
  );
}

function InfoBlock({ title, text }) {
  return (
    <View style={styles.infoBlock}>
      <Text style={styles.infoTitle}>{title}</Text>
      <Text style={styles.infoText}>{text}</Text>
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
    justifyContent: 'center',
  },
  appName: {
    fontSize: typography.title + 6,
    fontWeight: '900',
    color: colors.orange,
    textAlign: 'center',
  },
  tagline: {
    fontSize: typography.subtitle,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  infoBlock: {
    backgroundColor: colors.backgroundCard,
    borderRadius: 16,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderLeftWidth: 5,
    borderLeftColor: colors.orange,
  },
  infoTitle: {
    fontSize: typography.subtitle,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  infoText: {
    fontSize: typography.body,
    color: colors.textSecondary,
    lineHeight: 26,
  },
  mainButton: {
    marginTop: spacing.lg,
  },
});
