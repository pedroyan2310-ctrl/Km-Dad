// Funções de data/hora e formatação de texto em português (pt-BR).
// Tudo baseado no horário LOCAL do aparelho (nunca UTC), porque o que
// importa é o dia do motorista, não o dia em Greenwich.

function pad2(n) {
  return String(n).padStart(2, '0');
}

/** 'YYYY-MM-DD' a partir de uma Date local. */
export function dateKeyFromDate(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function todayDateKey() {
  return dateKeyFromDate(new Date());
}

/** 'YYYY-MM-DD' da segunda-feira da semana atual (semana começa na segunda). */
export function weekStartDateKey(date = new Date()) {
  const d = new Date(date);
  const day = d.getDay(); // 0 = domingo, 1 = segunda, ...
  const diffToMonday = day === 0 ? 6 : day - 1;
  d.setDate(d.getDate() - diffToMonday);
  return dateKeyFromDate(d);
}

/** 'YYYY-MM-DD' do dia 1º do mês atual. */
export function monthStartDateKey(date = new Date()) {
  const d = new Date(date);
  d.setDate(1);
  return dateKeyFromDate(d);
}

/** 'YYYY-MM-DD' -> 'DD/MM/AAAA' */
export function formatDateKeyBR(dateKey) {
  if (!dateKey) return '';
  const [y, m, d] = dateKey.split('-');
  return `${d}/${m}/${y}`;
}

/** Número de km com separador de milhar brasileiro, com 'casas' decimais. */
export function formatKm(meters, casas = 0) {
  const km = (meters || 0) / 1000;
  return km.toLocaleString('pt-BR', {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  });
}

/** 342 -> "342" | 1234.5 -> "1.234,5" (sempre em km, a partir de metros) */
export function formatKmBig(meters) {
  return formatKm(meters, 0);
}

export function formatKmPrecise(meters) {
  return formatKm(meters, 1);
}

/** segundos -> "5h 12min" (ou só "42min" se for menos de 1h) */
export function formatDuration(totalSeconds) {
  const seconds = Math.max(0, Math.round(totalSeconds || 0));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours <= 0) return `${minutes}min`;
  return `${hours}h ${pad2(minutes)}min`;
}

export function formatSpeedKmh(speedKmh) {
  return `${Math.round(speedKmh || 0)}`;
}

export function formatMilestoneKm(km) {
  return km.toLocaleString('pt-BR');
}

export default {
  dateKeyFromDate,
  todayDateKey,
  weekStartDateKey,
  monthStartDateKey,
  formatDateKeyBR,
  formatKm,
  formatKmBig,
  formatKmPrecise,
  formatDuration,
  formatSpeedKmh,
  formatMilestoneKm,
};
