// A tarefa que roda em segundo plano, mesmo com o app fechado ou a tela
// bloqueada. É o único lugar do app que GRAVA quilômetros no banco — todo o
// resto (telas) apenas LÊ o que está aqui.
//
// IMPORTANTE (regra do Expo): este arquivo precisa ser importado logo no
// início do app (em index.js, antes de qualquer outra coisa), porque
// `TaskManager.defineTask` precisa rodar no escopo global do JavaScript.
// Quando o Android acorda o app só para processar localização em segundo
// plano, nenhuma tela chega a abrir — só este arquivo é executado. Por isso
// ele não pode depender de nada que exista apenas dentro de um componente.

import * as TaskManager from 'expo-task-manager';

import {
  initDatabase,
  getLastAnchor,
  setLastAnchor,
  addDistanceToDay,
  getTrackingState,
  setLastSpeedKmh,
  getTotalMeters,
  setPendingCelebration,
  addReachedMilestone,
} from '../db/database';
import { evaluateLocationPoint } from '../services/distanceCalculator';
import { findCrossedMilestoneKm } from '../services/milestones';
import { todayDateKey } from '../services/formatters';

export const LOCATION_TASK_NAME = 'estrada-do-pai-location-task';

TaskManager.defineTask(LOCATION_TASK_NAME, async ({ data, error }) => {
  if (error) {
    console.warn('[KM do Pai] Erro na tarefa de localização:', error.message);
    return;
  }
  if (!data || !Array.isArray(data.locations) || data.locations.length === 0) {
    return;
  }

  try {
    await initDatabase();

    // Camada extra de segurança: se por acaso uma atualização chegar bem no
    // instante em que o app foi pausado (ou é dia de folga), não processa.
    // O caminho normal é parar o GPS de verdade (ver trackingController.js);
    // isto aqui só cobre a corrida rara entre "pausar" e "GPS já estava a
    // caminho".
    const trackingState = await getTrackingState();
    if (trackingState.paused || trackingState.dayOffDate === todayDateKey()) {
      return;
    }

    const totalBefore = await getTotalMeters();

    let anchor = await getLastAnchor();

    // Processa os pontos em ORDEM, um de cada vez, gravando no banco a cada
    // passo (não só no final). Isso garante que, se o app for encerrado no
    // meio do processamento, nunca sobra um km "duplicado" da próxima vez —
    // na pior das hipóteses, perdemos uma fração de segundo de GPS, nunca
    // contamos duas vezes o mesmo pedaço de estrada.
    for (const rawLocation of data.locations) {
      const point = {
        lat: rawLocation.coords.latitude,
        lon: rawLocation.coords.longitude,
        timestamp: rawLocation.timestamp,
        accuracy: rawLocation.coords.accuracy,
        speed: rawLocation.coords.speed,
      };

      const result = evaluateLocationPoint(anchor, point);

      if (result.action === 'add_distance') {
        await addDistanceToDay({
          dateKey: todayDateKey(),
          meters: result.meters,
          drivingSeconds: result.seconds,
          lat: point.lat,
          lon: point.lon,
        });
        await setLastAnchor(result.newAnchor);
        await setLastSpeedKmh(result.speedKmh);
      } else if (result.action === 'reset_anchor') {
        await setLastAnchor(result.newAnchor);
        await setLastSpeedKmh(result.speedKmh);
      }
      // 'ignore' -> não grava nada, mantém tudo como estava.

      anchor = result.newAnchor;
    }

    const totalAfter = await getTotalMeters();
    const crossedKm = findCrossedMilestoneKm(totalBefore, totalAfter);
    if (crossedKm) {
      await addReachedMilestone(crossedKm, new Date().toISOString());
      await setPendingCelebration(crossedKm);
    }
  } catch (err) {
    console.warn('[KM do Pai] Falha ao processar localização em segundo plano:', err);
  }
});

export default LOCATION_TASK_NAME;
