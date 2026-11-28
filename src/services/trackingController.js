// Camada que a INTERFACE usa para controlar o rastreamento: pedir
// permissão, ligar/desligar o GPS em segundo plano, pausar, marcar "dia de
// folga" etc. Quem faz a conta de quilômetros é sempre o locationTask.js —
// este arquivo só liga/desliga e guarda o estado da decisão do usuário.

import * as Location from 'expo-location';

import { LOCATION_TASK_NAME } from '../tasks/locationTask';
import {
  getTrackingState,
  setTrackingPaused,
  setDayOff,
} from '../db/database';
import { todayDateKey } from './formatters';

export const PermissionResult = {
  GRANTED: 'granted',
  DENIED: 'denied',
};

/** Pede a permissão de localização "em uso" (passo obrigatório antes da de segundo plano). */
export async function requestForegroundPermission() {
  const { status } = await Location.requestForegroundPermissionsAsync();
  return status === 'granted' ? PermissionResult.GRANTED : PermissionResult.DENIED;
}

/**
 * Pede a permissão "o tempo todo". No Android 11+ isso abre a tela de
 * configurações do sistema (o Android não permite mais o popup direto) —
 * é o próprio Android quem faz isso, não há como evitar.
 */
export async function requestBackgroundPermission() {
  const { status } = await Location.requestBackgroundPermissionsAsync();
  return status === 'granted' ? PermissionResult.GRANTED : PermissionResult.DENIED;
}

export async function getPermissionsStatus() {
  const [fg, bg] = await Promise.all([
    Location.getForegroundPermissionsAsync(),
    Location.getBackgroundPermissionsAsync(),
  ]);
  return {
    foreground: fg.status === 'granted',
    background: bg.status === 'granted',
    canAskAgainForeground: fg.canAskAgain,
    canAskAgainBackground: bg.canAskAgain,
  };
}

export async function isTrackingRegistered() {
  try {
    return await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME);
  } catch {
    return false;
  }
}

/**
 * Liga o GPS em segundo plano de verdade. Só deve ser chamado depois que as
 * permissões foram concedidas.
 */
export async function startBackgroundTracking() {
  const already = await isTrackingRegistered();
  if (already) return;

  await Location.startLocationUpdatesAsync(LOCATION_TASK_NAME, {
    accuracy: Location.Accuracy.High,
    timeInterval: 15000, // no mínimo a cada 15s
    distanceInterval: 50, // ou a cada 50 metros, o que vier primeiro
    deferredUpdatesInterval: 15000,
    showsBackgroundLocationIndicator: true,
    pausesUpdatesAutomatically: false,
    foregroundService: {
      notificationTitle: 'KM do Pai',
      notificationBody: 'Contando os quilômetros rodados em segundo plano.',
      notificationColor: '#FF8A00',
    },
  });
}

export async function stopBackgroundTracking() {
  const already = await isTrackingRegistered();
  if (!already) return;
  await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
}

/**
 * Decide se o rastreamento DEVERIA estar ligado agora, considerando
 * permissões + pausa manual + dia de folga. Chamar sempre que o app abre ou
 * volta para primeiro plano.
 */
export async function syncTrackingWithState() {
  const [perms, state] = await Promise.all([getPermissionsStatus(), getTrackingState()]);

  if (!perms.foreground || !perms.background) {
    await stopBackgroundTracking();
    return { active: false, reason: 'sem_permissao' };
  }

  // "Dia de folga" vale só para o dia em que foi marcado. Se já virou outro
  // dia, a folga expira sozinha e o rastreamento volta a funcionar.
  if (state.dayOffDate && state.dayOffDate !== todayDateKey()) {
    await setDayOff(null);
  }

  const stillDayOff = state.dayOffDate && state.dayOffDate === todayDateKey();

  if (state.paused) {
    await stopBackgroundTracking();
    return { active: false, reason: 'pausado' };
  }

  if (stillDayOff) {
    await stopBackgroundTracking();
    return { active: false, reason: 'folga' };
  }

  await startBackgroundTracking();
  return { active: true, reason: 'rastreando' };
}

export async function pauseTracking() {
  await setTrackingPaused(true);
  await stopBackgroundTracking();
}

export async function resumeTracking() {
  await setTrackingPaused(false);
  return syncTrackingWithState();
}

export async function markTodayAsDayOff() {
  await setDayOff(todayDateKey());
  await stopBackgroundTracking();
}

/**
 * Cancela a folga do dia de hoje (botão "Voltar a trabalhar hoje"). Diferente
 * da expiração automática em `syncTrackingWithState`, aqui o motorista está
 * pedindo para voltar a contar ANTES do fim do dia, então limpamos a marca
 * de folga mesmo que ainda seja "hoje".
 */
export async function cancelDayOff() {
  await setDayOff(null);
  return syncTrackingWithState();
}

export default {
  requestForegroundPermission,
  requestBackgroundPermission,
  getPermissionsStatus,
  isTrackingRegistered,
  startBackgroundTracking,
  stopBackgroundTracking,
  syncTrackingWithState,
  pauseTracking,
  resumeTracking,
  markTodayAsDayOff,
  cancelDayOff,
};
