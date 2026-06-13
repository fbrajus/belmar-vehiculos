// Documentos de vencimiento que maneja el sistema
const DOCS = [
  { key: 'soa', label: 'SOA' },
  { key: 'pnc', label: 'PNC' },
  { key: 'itv', label: 'ITV' },
];

// Días que dura la prórroga ITV Nacional después del vencimiento
const PRORROGA_DIAS = 183;

// Umbral de días para alertas (warn)
const UMBRAL_WARN = 30;
const UMBRAL_PRECAUCION = 60;

/**
 * Calcula cuántos días faltan (o pasaron) hasta una fecha de vencimiento.
 * Retorna null si la fecha es inválida o ausente.
 * Retorna un número negativo si ya venció.
 */
function daysUntil(ds) {
  if (!ds) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiry = new Date(ds + 'T00:00:00');
  if (isNaN(expiry.getTime())) return null;
  return Math.round((expiry - today) / 86400000);
}

/**
 * Clasifica un número de días en una categoría de estado CSS.
 * null  → '' (sin fecha)
 * < 0   → 'expired'
 * ≤ 30  → 'danger'
 * ≤ 60  → 'warn'
 * > 60  → 'ok'
 */
function daysClass(n) {
  if (n === null) return '';
  if (n < 0) return 'expired';
  if (n <= UMBRAL_WARN) return 'danger';
  if (n <= UMBRAL_PRECAUCION) return 'warn';
  return 'ok';
}

/**
 * Formatea el número de días restantes en texto legible en español.
 */
function daysLabel(n) {
  if (n === null) return '—';
  if (n < 0) return `Vencido hace ${Math.abs(n)}d`;
  if (n === 0) return 'Vence HOY';
  return `${n} día${n !== 1 ? 's' : ''}`;
}

/**
 * Formatea una fecha ISO (YYYY-MM-DD) a DD/MM/YYYY.
 */
function fmtDate(ds) {
  if (!ds) return '—';
  const [y, m, d] = ds.split('-');
  return `${d}/${m}/${y}`;
}

/**
 * Retorna la info de prórroga ITV para vehículos NACIONAL.
 * La prórroga es una extensión de 183 días después del vencimiento.
 * Retorna null si no aplica (no es NACIONAL o no está vencido).
 */
function itvNacionalProrroga(v) {
  if ((v.tipoITV || '').toUpperCase() !== 'NACIONAL') return null;
  if (!v.venc_itv) return null;
  const days = daysUntil(v.venc_itv);
  if (days === null || days >= 0) return null;
  const daysIntoExpiry = Math.abs(days);
  const daysLeft = PRORROGA_DIAS - daysIntoExpiry;
  return {
    active: daysLeft > 0,
    daysLeft: Math.max(0, daysLeft),
    expiredDays: daysIntoExpiry,
  };
}

/**
 * Retorna los documentos del vehículo con sus fechas y días restantes.
 */
function getVehicleDocs(v) {
  return DOCS.map(d => ({
    key: d.key,
    label: d.label,
    date: v['venc_' + d.key] || null,
    days: daysUntil(v['venc_' + d.key]),
  }));
}

/**
 * Retorna el estado general del vehículo: 'ok', 'warn' o 'danger'.
 * Los vehículos VENDIDO siempre retornan 'ok'.
 * La prórroga ITV Nacional activa cuenta como 'warn' (nunca 'danger' por ITV).
 */
function getStatus(v) {
  if (v.estadoVeh === 'VENDIDO') return 'ok';
  const docs = getVehicleDocs(v).filter(d => d.date);
  if (!docs.length) return 'ok';

  const prorrogaInfo = itvNacionalProrroga(v);
  const nonItvDays = docs.filter(d => d.key !== 'itv').map(d => d.days);
  const nonItvMin = nonItvDays.length ? Math.min(...nonItvDays) : Infinity;

  if (prorrogaInfo && prorrogaInfo.active) {
    const eff = Math.min(nonItvMin, prorrogaInfo.daysLeft);
    return eff < 0 ? 'danger' : 'warn';
  }

  const mn = Math.min(...docs.map(d => d.days));
  return mn < 0 ? 'danger' : mn <= UMBRAL_WARN ? 'warn' : 'ok';
}

/**
 * Construye el mensaje de alerta de vencimientos para un vehículo.
 * Retorna null si no hay documentos próximos a vencer (≤ 30 días).
 */
function buildAlertMsg(v) {
  const docs = getVehicleDocs(v).filter(d => d.date && d.days !== null && d.days <= UMBRAL_WARN);
  if (!docs.length) return null;
  let msg = `⚠️ ALERTA DE VENCIMIENTOS\n🚗 Matrícula: ${v.matricula}\n`;
  if (v.empresa) msg += `🏢 Empresa: ${v.empresa}\n`;
  if (v.marca || v.modelo) msg += `📋 ${[v.marca, v.modelo, v.anio].filter(Boolean).join(' ')}\n`;
  msg += '\n';
  docs.forEach(d => { msg += `📄 ${d.label}: ${fmtDate(d.date)} — ${daysLabel(d.days)}\n`; });
  msg += '\n_VehiAlert_';
  return msg;
}

module.exports = {
  DOCS,
  PRORROGA_DIAS,
  UMBRAL_WARN,
  UMBRAL_PRECAUCION,
  daysUntil,
  daysClass,
  daysLabel,
  fmtDate,
  itvNacionalProrroga,
  getVehicleDocs,
  getStatus,
  buildAlertMsg,
};
