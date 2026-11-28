// O "cérebro" que decide, a cada ponto de GPS novo, se deve somar distância
// ou não. Separado em um arquivo próprio e com constantes nomeadas no topo
// para ficar fácil de ajustar sem precisar entender o resto do app.
//
// Regra de ouro: é MUITO melhor deixar de contar alguns metros reais de vez
// em quando do que inventar quilômetros que não aconteceram. Por isso os
// filtros abaixo são, de propósito, um pouco conservadores.

// Abaixo dessa velocidade, consideramos que ele está parado/andando a pé
// (ex: no posto, numa balança, no pátio) — não conta como "dirigindo".
export const MOVING_SPEED_THRESHOLD_KMH = 10;

// Pontos de GPS com precisão (accuracy) pior que isso, em metros, são
// descartados por completo (nem somam distância, nem viram a nova
// referência) — GPS "pulando" costuma vir junto de accuracy ruim.
export const MAX_ACCURACY_METERS = 35;

// Se o tempo entre um ponto e o próximo for maior que isso (segundos),
// tratamos como um "buraco" no rastreamento (app fechado, celular
// desligado, sem sinal por um bom tempo etc.) — nesses casos, NUNCA
// somamos a distância em linha reta entre os dois pontos (quase certamente
// não é a estrada real percorrida). Só recomeçamos a contar a partir do
// próximo ponto bom.
export const MAX_TIME_GAP_SECONDS = 120;

// Acima dessa velocidade (m/s) um deslocamento é fisicamente implausível
// para um caminhão (180 km/h) — quase sempre é erro de GPS. Descartamos
// o ponto (nem soma, nem vira referência), esperando o próximo.
export const MAX_PLAUSIBLE_SPEED_MPS = 50; // ~180 km/h

// Deslocamentos menores que isso (metros) são ignorados mesmo em
// movimento, para não acumular "tremedeira" do GPS parado no semáforo.
export const MIN_SEGMENT_METERS = 5;

const EARTH_RADIUS_METERS = 6371000;

function toRad(deg) {
  return (deg * Math.PI) / 180;
}

/**
 * Distância em metros entre duas coordenadas (fórmula de Haversine).
 */
export function haversineMeters(lat1, lon1, lat2, lon2) {
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_METERS * c;
}

export function kmhToMs(kmh) {
  return (kmh * 1000) / 3600;
}

export function msToKmh(ms) {
  return (ms * 3600) / 1000;
}

/**
 * Decide o que fazer com um novo ponto de GPS, comparado ao último ponto
 * aceito ("âncora").
 *
 * @param {object|null} anchor  Último ponto aceito: { lat, lon, timestamp, accuracy }
 * @param {object} point        Novo ponto bruto do GPS: { lat, lon, timestamp, accuracy, speed (m/s|null) }
 * @returns {{
 *   action: 'ignore' | 'reset_anchor' | 'add_distance',
 *   meters: number,
 *   seconds: number,
 *   speedKmh: number,
 *   newAnchor: object,
 * }}
 */
export function evaluateLocationPoint(anchor, point) {
  const speedFromGps =
    typeof point.speed === 'number' && point.speed >= 0 ? msToKmh(point.speed) : null;

  // 1) Precisão ruim: descarta completamente, mantém a âncora antiga.
  if (typeof point.accuracy !== 'number' || point.accuracy > MAX_ACCURACY_METERS) {
    return { action: 'ignore', meters: 0, seconds: 0, speedKmh: speedFromGps ?? 0, newAnchor: anchor };
  }

  // 2) Primeiro ponto da vida do app: vira âncora, sem distância ainda.
  if (!anchor) {
    return {
      action: 'reset_anchor',
      meters: 0,
      seconds: 0,
      speedKmh: speedFromGps ?? 0,
      newAnchor: toAnchor(point),
    };
  }

  const seconds = (point.timestamp - anchor.timestamp) / 1000;

  // 3) Relógio voltou no tempo ou não andou o tempo: ignora o ponto.
  if (seconds <= 0) {
    return { action: 'ignore', meters: 0, seconds: 0, speedKmh: speedFromGps ?? 0, newAnchor: anchor };
  }

  // 4) Buraco grande de tempo: reseta a âncora aqui, sem somar distância.
  if (seconds > MAX_TIME_GAP_SECONDS) {
    return {
      action: 'reset_anchor',
      meters: 0,
      seconds: 0,
      speedKmh: speedFromGps ?? 0,
      newAnchor: toAnchor(point),
    };
  }

  const meters = haversineMeters(anchor.lat, anchor.lon, point.lat, point.lon);
  const impliedSpeedMs = meters / seconds;
  const speedKmh = speedFromGps ?? msToKmh(impliedSpeedMs);

  // 5) Salto fisicamente implausível (erro de GPS): descarta o ponto
  // inteiro, SEM mexer na âncora, para não "contaminar" o próximo cálculo.
  if (impliedSpeedMs > MAX_PLAUSIBLE_SPEED_MPS) {
    return { action: 'ignore', meters: 0, seconds: 0, speedKmh, newAnchor: anchor };
  }

  // 6) Abaixo da velocidade mínima: parado/andando a pé. Atualiza a âncora
  // (para não acumular distância comparando com um ponto antigo), mas não
  // soma km nem tempo dirigindo.
  if (speedKmh < MOVING_SPEED_THRESHOLD_KMH) {
    return {
      action: 'reset_anchor',
      meters: 0,
      seconds: 0,
      speedKmh,
      newAnchor: toAnchor(point),
    };
  }

  // 7) Movimento muito pequeno (tremedeira de GPS): ignora o segmento, mas
  // ainda assim atualiza a âncora, já que o tempo passou de forma válida.
  if (meters < MIN_SEGMENT_METERS) {
    return {
      action: 'reset_anchor',
      meters: 0,
      seconds: 0,
      speedKmh,
      newAnchor: toAnchor(point),
    };
  }

  // 8) Tudo certo: soma a distância e o tempo dirigindo, e avança a âncora.
  return {
    action: 'add_distance',
    meters,
    seconds: Math.round(seconds),
    speedKmh,
    newAnchor: toAnchor(point),
  };
}

function toAnchor(point) {
  return {
    lat: point.lat,
    lon: point.lon,
    timestamp: point.timestamp,
    accuracy: point.accuracy,
  };
}

export default {
  haversineMeters,
  evaluateLocationPoint,
  kmhToMs,
  msToKmh,
  MOVING_SPEED_THRESHOLD_KMH,
  MAX_ACCURACY_METERS,
  MAX_TIME_GAP_SECONDS,
  MAX_PLAUSIBLE_SPEED_MPS,
  MIN_SEGMENT_METERS,
};
