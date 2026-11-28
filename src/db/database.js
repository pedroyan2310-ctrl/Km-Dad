// Banco de dados local (SQLite) do app.
//
// MUITO IMPORTANTE: este arquivo é usado tanto pela interface (telas) quanto
// pela tarefa de localização que roda em segundo plano (src/tasks/locationTask.js).
// Por isso, TUDO aqui é função pura/assíncrona, sem depender de hooks do React
// nem de nenhuma variável guardada "só na memória" — quando o Android executa
// a tarefa em segundo plano, o JavaScript pode iniciar do zero a qualquer
// momento, então a ÚNICA fonte de verdade confiável é o que está gravado
// no banco (arquivo em disco), nunca uma variável em memória.
//
// Todas as distâncias são guardadas em METROS internamente (mais preciso para
// somar aos poucos) e convertidas para KM só na hora de mostrar na tela.

import * as SQLite from 'expo-sqlite';

const DB_NAME = 'km_do_pai.db';

let dbPromise = null;

/**
 * Abre (ou reaproveita) a conexão com o banco. Pode ser chamada quantas vezes
 * for preciso, de qualquer lugar do código (tela ou tarefa em segundo plano).
 */
function getDb() {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync(DB_NAME).then(async (db) => {
      // WAL = melhor comportamento quando a tela e a tarefa em segundo plano
      // tentam ler/escrever quase ao mesmo tempo.
      await db.execAsync('PRAGMA journal_mode = WAL;');
      await db.execAsync('PRAGMA foreign_keys = ON;');
      return db;
    });
  }
  return dbPromise;
}

/**
 * Cria as tabelas (se ainda não existirem) e aplica migrações futuras.
 * Chamar sempre no início do app (e também no início da tarefa em segundo
 * plano, por segurança — é uma operação barata e idempotente).
 */
export async function initDatabase() {
  const db = await getDb();

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT
    );

    CREATE TABLE IF NOT EXISTS daily_stats (
      date TEXT PRIMARY KEY NOT NULL,        -- 'YYYY-MM-DD' (data local do dispositivo)
      meters REAL NOT NULL DEFAULT 0,
      driving_seconds INTEGER NOT NULL DEFAULT 0,
      start_lat REAL,
      start_lon REAL,
      start_city TEXT,
      pending_geocode INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS milestones_reached (
      km INTEGER PRIMARY KEY NOT NULL,
      reached_at TEXT NOT NULL
    );
  `);

  // Reserva de espaço para futuras migrações de esquema.
  const versionRow = await db.getFirstAsync('PRAGMA user_version;');
  const currentVersion = versionRow ? versionRow.user_version : 0;
  if (currentVersion < 1) {
    await db.execAsync('PRAGMA user_version = 1;');
  }

  return db;
}

// ---------------------------------------------------------------------------
// Settings (chave/valor) — usado para: flags de configuração, o "ponto-âncora"
// do GPS (último ponto confiável) e o estado de pausa/folga.
// ---------------------------------------------------------------------------

export async function getSetting(key, defaultValue = null) {
  const db = await getDb();
  const row = await db.getFirstAsync('SELECT value FROM settings WHERE key = ?;', [key]);
  if (!row || row.value === null || row.value === undefined) return defaultValue;
  return row.value;
}

export async function setSetting(key, value) {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value;`,
    [key, String(value)]
  );
}

export async function getSettingJSON(key, defaultValue = null) {
  const raw = await getSetting(key, null);
  if (raw === null) return defaultValue;
  try {
    return JSON.parse(raw);
  } catch {
    return defaultValue;
  }
}

export async function setSettingJSON(key, value) {
  await setSetting(key, JSON.stringify(value));
}

// --- Ponto-âncora do GPS (último ponto aceito para cálculo de distância) ---

export async function getLastAnchor() {
  return getSettingJSON('last_anchor', null);
  // formato: { lat, lon, timestamp, accuracy, speed }
}

export async function setLastAnchor(anchor) {
  await setSettingJSON('last_anchor', anchor);
}

// --- Estado de rastreamento (pausado manualmente / dia de folga) ---

export async function getTrackingState() {
  const [paused, dayOff, lastSpeed] = await Promise.all([
    getSetting('tracking_paused', '0'),
    getSetting('day_off_date', null),
    getSetting('last_speed_kmh', '0'),
  ]);
  return {
    paused: paused === '1',
    dayOffDate: dayOff,
    lastSpeedKmh: Number(lastSpeed) || 0,
  };
}

export async function setTrackingPaused(paused) {
  await setSetting('tracking_paused', paused ? '1' : '0');
}

export async function setDayOff(dateString) {
  await setSetting('day_off_date', dateString || '');
}

export async function setLastSpeedKmh(speedKmh) {
  await setSetting('last_speed_kmh', Math.max(0, Math.round(speedKmh)));
}

// --- Instalação / primeira abertura ---

export async function getInstallDate() {
  return getSetting('install_date', null);
}

export async function ensureInstallDateSet(todayDateString) {
  const existing = await getInstallDate();
  if (!existing) {
    await setSetting('install_date', todayDateString);
  }
}

export async function isOnboardingDone() {
  const v = await getSetting('onboarding_done', '0');
  return v === '1';
}

export async function setOnboardingDone() {
  await setSetting('onboarding_done', '1');
}

// ---------------------------------------------------------------------------
// daily_stats — onde os KM realmente vivem.
// ---------------------------------------------------------------------------

/**
 * Adiciona uma distância percorrida (em metros) e um tempo dirigindo
 * (em segundos) ao dia informado. Cria a linha do dia se ainda não existir,
 * guardando a localização de início do dia (para geocodificar depois).
 */
export async function addDistanceToDay({ dateKey, meters, drivingSeconds, lat, lon }) {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO daily_stats (date, meters, driving_seconds, start_lat, start_lon, pending_geocode)
     VALUES (?, ?, ?, ?, ?, 1)
     ON CONFLICT(date) DO UPDATE SET
       meters = meters + excluded.meters,
       driving_seconds = driving_seconds + excluded.driving_seconds;`,
    [dateKey, meters, drivingSeconds, lat, lon]
  );
}

export async function getTotals({ todayKey, weekStartKey, monthStartKey }) {
  const db = await getDb();

  const [totalRow, todayRow, weekRow, monthRow] = await Promise.all([
    db.getFirstAsync('SELECT COALESCE(SUM(meters), 0) AS meters FROM daily_stats;'),
    db.getFirstAsync('SELECT COALESCE(meters, 0) AS meters FROM daily_stats WHERE date = ?;', [todayKey]),
    db.getFirstAsync(
      'SELECT COALESCE(SUM(meters), 0) AS meters FROM daily_stats WHERE date >= ? AND date <= ?;',
      [weekStartKey, todayKey]
    ),
    db.getFirstAsync(
      'SELECT COALESCE(SUM(meters), 0) AS meters FROM daily_stats WHERE date >= ? AND date <= ?;',
      [monthStartKey, todayKey]
    ),
  ]);

  return {
    totalMeters: totalRow?.meters ?? 0,
    todayMeters: todayRow?.meters ?? 0,
    weekMeters: weekRow?.meters ?? 0,
    monthMeters: monthRow?.meters ?? 0,
  };
}

export async function getTotalMeters() {
  const db = await getDb();
  const row = await db.getFirstAsync('SELECT COALESCE(SUM(meters), 0) AS meters FROM daily_stats;');
  return row?.meters ?? 0;
}

export async function getHistory({ limit = 365 } = {}) {
  const db = await getDb();
  return db.getAllAsync(
    `SELECT date, meters, driving_seconds, start_city, pending_geocode
     FROM daily_stats
     ORDER BY date DESC
     LIMIT ?;`,
    [limit]
  );
}

// --- Geocodificação (nome da cidade de saída) ---

export async function getDaysPendingGeocode() {
  const db = await getDb();
  return db.getAllAsync(
    `SELECT date, start_lat, start_lon FROM daily_stats
     WHERE pending_geocode = 1 AND start_lat IS NOT NULL AND start_lon IS NOT NULL
     ORDER BY date DESC
     LIMIT 30;`
  );
}

export async function setCityForDate(dateKey, cityName) {
  const db = await getDb();
  await db.runAsync(
    'UPDATE daily_stats SET start_city = ?, pending_geocode = 0 WHERE date = ?;',
    [cityName, dateKey]
  );
}

export async function markGeocodeFailed(dateKey) {
  // Evita tentar de novo a cada sincronização; ainda pode tentar manualmente depois.
  const db = await getDb();
  await db.runAsync('UPDATE daily_stats SET pending_geocode = 0 WHERE date = ?;', [dateKey]);
}

// ---------------------------------------------------------------------------
// Marcos (1.000 km, 10.000 km, ...)
// ---------------------------------------------------------------------------

export async function getReachedMilestones() {
  const db = await getDb();
  const rows = await db.getAllAsync('SELECT km FROM milestones_reached ORDER BY km ASC;');
  return rows.map((r) => r.km);
}

export async function addReachedMilestone(km, reachedAtISO) {
  const db = await getDb();
  await db.runAsync(
    'INSERT OR IGNORE INTO milestones_reached (km, reached_at) VALUES (?, ?);',
    [km, reachedAtISO]
  );
}

export async function getPendingCelebration() {
  const v = await getSetting('pending_celebration_km', null);
  return v ? Number(v) : null;
}

export async function setPendingCelebration(km) {
  await setSetting('pending_celebration_km', km);
}

export async function clearPendingCelebration() {
  await setSetting('pending_celebration_km', '');
}

export default {
  initDatabase,
  getSetting,
  setSetting,
  getLastAnchor,
  setLastAnchor,
  getTrackingState,
  setTrackingPaused,
  setDayOff,
  setLastSpeedKmh,
  getInstallDate,
  ensureInstallDateSet,
  isOnboardingDone,
  setOnboardingDone,
  addDistanceToDay,
  getTotals,
  getTotalMeters,
  getHistory,
  getDaysPendingGeocode,
  setCityForDate,
  markGeocodeFailed,
  getReachedMilestones,
  addReachedMilestone,
  getPendingCelebration,
  setPendingCelebration,
  clearPendingCelebration,
};
