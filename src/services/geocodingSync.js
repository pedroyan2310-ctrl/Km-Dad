// Resolve o "nome da cidade" de cada dia de viagem, usando a localização de
// início daquele dia — mas só quando houver internet. Os KM em si NUNCA
// dependem disto (são calculados 100% no aparelho, offline); isto aqui serve
// apenas para preencher a cidade na tela de Histórico assim que a conexão
// voltar, como pedido.

import * as Location from 'expo-location';
import * as Network from 'expo-network';

import { getDaysPendingGeocode, setCityForDate, markGeocodeFailed } from '../db/database';

const MAX_DAYS_PER_SYNC = 5;

function buildCityLabel(address) {
  const cityPart = address.city || address.subregion || address.district || address.name || null;
  const statePart = address.region || null;
  if (cityPart && statePart && cityPart !== statePart) return `${cityPart}, ${statePart}`;
  if (cityPart) return cityPart;
  if (statePart) return statePart;
  return null;
}

export async function isOnline() {
  try {
    const state = await Network.getNetworkStateAsync();
    // isInternetReachable pode vir undefined em alguns aparelhos; nesse caso
    // confiamos em isConnected para não travar a sincronização para sempre.
    if (typeof state.isInternetReachable === 'boolean') return state.isInternetReachable;
    return !!state.isConnected;
  } catch {
    return false;
  }
}

/**
 * Tenta resolver a cidade dos dias que ainda não têm. Silencioso: nunca
 * lança erro para quem chamou (o pior que pode acontecer é não preencher a
 * cidade ainda, e tentar de novo na próxima vez).
 */
export async function syncPendingCities() {
  const online = await isOnline();
  if (!online) return { attempted: 0, resolved: 0 };

  const pendingDays = await getDaysPendingGeocode();
  const batch = pendingDays.slice(0, MAX_DAYS_PER_SYNC);

  let resolved = 0;
  for (const day of batch) {
    try {
      const results = await Location.reverseGeocodeAsync({
        latitude: day.start_lat,
        longitude: day.start_lon,
      });
      const label = results && results.length > 0 ? buildCityLabel(results[0]) : null;
      if (label) {
        await setCityForDate(day.date, label);
        resolved += 1;
      } else {
        // Sem endereço disponível (comum em trechos de estrada bem isolados)
        // — não fica tentando para sempre.
        await markGeocodeFailed(day.date);
      }
    } catch {
      // Provável falha de rede/serviço de geocodificação: deixa pendente
      // para tentar de novo na próxima sincronização.
    }
  }

  return { attempted: batch.length, resolved };
}

/**
 * Liga um "ouvinte" que dispara a sincronização automaticamente assim que a
 * internet voltar. Retorna uma função para cancelar o ouvinte.
 */
export function startAutoSyncOnReconnect() {
  let lastWasOnline = null;

  const subscription = Network.addNetworkStateListener((state) => {
    const nowOnline =
      typeof state.isInternetReachable === 'boolean' ? state.isInternetReachable : !!state.isConnected;

    if (nowOnline && lastWasOnline === false) {
      syncPendingCities();
    }
    lastWasOnline = nowOnline;
  });

  return () => subscription.remove();
}

export default { syncPendingCities, startAutoSyncOnReconnect, isOnline };
