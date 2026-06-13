const {
  daysUntil,
  daysClass,
  daysLabel,
  fmtDate,
  itvNacionalProrroga,
  getVehicleDocs,
  getStatus,
  buildAlertMsg,
  PRORROGA_DIAS,
  UMBRAL_WARN,
} = require('../src/vehicleUtils');

// ─── Helpers ────────────────────────────────────────────────────────────────

/**
 * Retorna una fecha ISO relativa a hoy.
 * offsetDias > 0 = en el futuro, < 0 = en el pasado.
 */
function isoRelativo(offsetDias) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + offsetDias);
  return d.toISOString().split('T')[0];
}

// ─── daysUntil ───────────────────────────────────────────────────────────────

describe('daysUntil', () => {
  test('retorna null para string vacío', () => {
    expect(daysUntil('')).toBeNull();
  });

  test('retorna null para null', () => {
    expect(daysUntil(null)).toBeNull();
  });

  test('retorna null para undefined', () => {
    expect(daysUntil(undefined)).toBeNull();
  });

  test('retorna null para fecha inválida', () => {
    expect(daysUntil('no-es-fecha')).toBeNull();
  });

  test('retorna 0 para hoy', () => {
    expect(daysUntil(isoRelativo(0))).toBe(0);
  });

  test('retorna 1 para mañana', () => {
    expect(daysUntil(isoRelativo(1))).toBe(1);
  });

  test('retorna 30 para en 30 días', () => {
    expect(daysUntil(isoRelativo(30))).toBe(30);
  });

  test('retorna -1 para ayer (ya vencido)', () => {
    expect(daysUntil(isoRelativo(-1))).toBe(-1);
  });

  test('retorna -183 para 183 días vencido', () => {
    expect(daysUntil(isoRelativo(-183))).toBe(-183);
  });

  test('retorna número positivo grande para fecha lejana', () => {
    expect(daysUntil(isoRelativo(365))).toBe(365);
  });
});

// ─── daysClass ───────────────────────────────────────────────────────────────

describe('daysClass', () => {
  test('retorna string vacío para null (sin fecha)', () => {
    expect(daysClass(null)).toBe('');
  });

  test('retorna "expired" para días negativos', () => {
    expect(daysClass(-1)).toBe('expired');
    expect(daysClass(-100)).toBe('expired');
  });

  test('retorna "danger" para 0 días (vence hoy)', () => {
    expect(daysClass(0)).toBe('danger');
  });

  test('retorna "danger" para 1 a 30 días', () => {
    expect(daysClass(1)).toBe('danger');
    expect(daysClass(15)).toBe('danger');
    expect(daysClass(30)).toBe('danger');
  });

  test('retorna "warn" para 31 a 60 días', () => {
    expect(daysClass(31)).toBe('warn');
    expect(daysClass(45)).toBe('warn');
    expect(daysClass(60)).toBe('warn');
  });

  test('retorna "ok" para más de 60 días', () => {
    expect(daysClass(61)).toBe('ok');
    expect(daysClass(365)).toBe('ok');
  });
});

// ─── daysLabel ───────────────────────────────────────────────────────────────

describe('daysLabel', () => {
  test('retorna "—" para null', () => {
    expect(daysLabel(null)).toBe('—');
  });

  test('retorna "Vence HOY" para 0', () => {
    expect(daysLabel(0)).toBe('Vence HOY');
  });

  test('retorna singular "1 día"', () => {
    expect(daysLabel(1)).toBe('1 día');
  });

  test('retorna plural para más de 1', () => {
    expect(daysLabel(2)).toBe('2 días');
    expect(daysLabel(30)).toBe('30 días');
    expect(daysLabel(365)).toBe('365 días');
  });

  test('retorna texto de vencido con días absolutos', () => {
    expect(daysLabel(-1)).toBe('Vencido hace 1d');
    expect(daysLabel(-30)).toBe('Vencido hace 30d');
    expect(daysLabel(-183)).toBe('Vencido hace 183d');
  });
});

// ─── fmtDate ─────────────────────────────────────────────────────────────────

describe('fmtDate', () => {
  test('retorna "—" para null', () => {
    expect(fmtDate(null)).toBe('—');
  });

  test('retorna "—" para string vacío', () => {
    expect(fmtDate('')).toBe('—');
  });

  test('convierte YYYY-MM-DD a DD/MM/YYYY', () => {
    expect(fmtDate('2026-06-15')).toBe('15/06/2026');
  });

  test('convierte fecha de enero correctamente', () => {
    expect(fmtDate('2026-01-01')).toBe('01/01/2026');
  });

  test('convierte fecha de diciembre correctamente', () => {
    expect(fmtDate('2025-12-31')).toBe('31/12/2025');
  });
});

// ─── itvNacionalProrroga ──────────────────────────────────────────────────────

describe('itvNacionalProrroga', () => {
  test('retorna null si tipoITV no es NACIONAL', () => {
    const v = { tipoITV: 'Comercial liviano', venc_itv: isoRelativo(-10) };
    expect(itvNacionalProrroga(v)).toBeNull();
  });

  test('retorna null si tipoITV está vacío', () => {
    const v = { tipoITV: '', venc_itv: isoRelativo(-10) };
    expect(itvNacionalProrroga(v)).toBeNull();
  });

  test('retorna null si tipoITV es undefined', () => {
    const v = { venc_itv: isoRelativo(-10) };
    expect(itvNacionalProrroga(v)).toBeNull();
  });

  test('retorna null si venc_itv está ausente', () => {
    const v = { tipoITV: 'NACIONAL' };
    expect(itvNacionalProrroga(v)).toBeNull();
  });

  test('retorna null si ITV aún no venció (días >= 0)', () => {
    const v = { tipoITV: 'NACIONAL', venc_itv: isoRelativo(10) };
    expect(itvNacionalProrroga(v)).toBeNull();
  });

  test('retorna null si ITV vence hoy (día 0)', () => {
    const v = { tipoITV: 'NACIONAL', venc_itv: isoRelativo(0) };
    expect(itvNacionalProrroga(v)).toBeNull();
  });

  test('es case-insensitive: "nacional" minúscula funciona', () => {
    const v = { tipoITV: 'nacional', venc_itv: isoRelativo(-10) };
    const result = itvNacionalProrroga(v);
    expect(result).not.toBeNull();
    expect(result.active).toBe(true);
  });

  test('prórroga activa cuando está dentro de los 183 días', () => {
    const v = { tipoITV: 'NACIONAL', venc_itv: isoRelativo(-1) };
    const result = itvNacionalProrroga(v);
    expect(result.active).toBe(true);
    expect(result.expiredDays).toBe(1);
    expect(result.daysLeft).toBe(PRORROGA_DIAS - 1);
  });

  test('prórroga activa en el límite: día 182 de vencida', () => {
    const v = { tipoITV: 'NACIONAL', venc_itv: isoRelativo(-182) };
    const result = itvNacionalProrroga(v);
    expect(result.active).toBe(true);
    expect(result.daysLeft).toBe(1);
  });

  test('prórroga inactiva exactamente al cumplirse los 183 días', () => {
    const v = { tipoITV: 'NACIONAL', venc_itv: isoRelativo(-183) };
    const result = itvNacionalProrroga(v);
    expect(result.active).toBe(false);
    expect(result.daysLeft).toBe(0);
    expect(result.expiredDays).toBe(183);
  });

  test('prórroga inactiva cuando ya superó los 183 días', () => {
    const v = { tipoITV: 'NACIONAL', venc_itv: isoRelativo(-200) };
    const result = itvNacionalProrroga(v);
    expect(result.active).toBe(false);
    expect(result.daysLeft).toBe(0);
  });

  test('daysLeft nunca es negativo', () => {
    const v = { tipoITV: 'NACIONAL', venc_itv: isoRelativo(-500) };
    const result = itvNacionalProrroga(v);
    expect(result.daysLeft).toBe(0);
  });
});

// ─── getStatus ───────────────────────────────────────────────────────────────

describe('getStatus', () => {
  test('vehículo VENDIDO siempre retorna "ok"', () => {
    const v = {
      estadoVeh: 'VENDIDO',
      venc_soa: isoRelativo(-100),
      venc_pnc: isoRelativo(-100),
      venc_itv: isoRelativo(-100),
    };
    expect(getStatus(v)).toBe('ok');
  });

  test('vehículo sin documentos retorna "ok"', () => {
    const v = { estadoVeh: 'ACTIVO' };
    expect(getStatus(v)).toBe('ok');
  });

  test('todos los documentos al día retorna "ok"', () => {
    const v = {
      estadoVeh: 'ACTIVO',
      venc_soa: isoRelativo(90),
      venc_pnc: isoRelativo(90),
      venc_itv: isoRelativo(90),
    };
    expect(getStatus(v)).toBe('ok');
  });

  test('un documento próximo a vencer (≤30 días) retorna "warn"', () => {
    const v = {
      estadoVeh: 'ACTIVO',
      venc_soa: isoRelativo(20),
      venc_pnc: isoRelativo(90),
      venc_itv: isoRelativo(90),
    };
    expect(getStatus(v)).toBe('warn');
  });

  test('un documento vencido retorna "danger"', () => {
    const v = {
      estadoVeh: 'ACTIVO',
      venc_soa: isoRelativo(-5),
      venc_pnc: isoRelativo(90),
      venc_itv: isoRelativo(90),
    };
    expect(getStatus(v)).toBe('danger');
  });

  test('ITV NACIONAL vencida dentro de prórroga retorna "warn" (no "danger")', () => {
    const v = {
      estadoVeh: 'ACTIVO',
      tipoITV: 'NACIONAL',
      venc_itv: isoRelativo(-10),
      venc_soa: isoRelativo(90),
      venc_pnc: isoRelativo(90),
    };
    expect(getStatus(v)).toBe('warn');
  });

  test('ITV NACIONAL con prórroga vencida retorna "danger"', () => {
    const v = {
      estadoVeh: 'ACTIVO',
      tipoITV: 'NACIONAL',
      venc_itv: isoRelativo(-200),
      venc_soa: isoRelativo(90),
      venc_pnc: isoRelativo(90),
    };
    expect(getStatus(v)).toBe('danger');
  });

  test('ITV NACIONAL en prórroga pero SOA vencido retorna "danger"', () => {
    const v = {
      estadoVeh: 'ACTIVO',
      tipoITV: 'NACIONAL',
      venc_itv: isoRelativo(-10),
      venc_soa: isoRelativo(-5),
      venc_pnc: isoRelativo(90),
    };
    expect(getStatus(v)).toBe('danger');
  });

  test('ITV no NACIONAL vencida retorna "danger"', () => {
    const v = {
      estadoVeh: 'ACTIVO',
      tipoITV: 'Comercial liviano',
      venc_itv: isoRelativo(-10),
      venc_soa: isoRelativo(90),
      venc_pnc: isoRelativo(90),
    };
    expect(getStatus(v)).toBe('danger');
  });

  test('solo tiene SOA (los demás sin fecha) y está al día → "ok"', () => {
    const v = {
      estadoVeh: 'ACTIVO',
      venc_soa: isoRelativo(90),
    };
    expect(getStatus(v)).toBe('ok');
  });

  test('ITV NACIONAL en prórroga con 5 días left y SOA al día → "warn"', () => {
    const v = {
      estadoVeh: 'ACTIVO',
      tipoITV: 'NACIONAL',
      venc_itv: isoRelativo(-(PRORROGA_DIAS - 5)),
      venc_soa: isoRelativo(90),
      venc_pnc: isoRelativo(90),
    };
    expect(getStatus(v)).toBe('warn');
  });
});

// ─── buildAlertMsg ────────────────────────────────────────────────────────────

describe('buildAlertMsg', () => {
  test('retorna null si no hay documentos próximos a vencer', () => {
    const v = {
      matricula: 'ABC 1234',
      venc_soa: isoRelativo(90),
      venc_pnc: isoRelativo(90),
      venc_itv: isoRelativo(90),
    };
    expect(buildAlertMsg(v)).toBeNull();
  });

  test('retorna null si el vehículo no tiene fechas cargadas', () => {
    const v = { matricula: 'ABC 1234' };
    expect(buildAlertMsg(v)).toBeNull();
  });

  test('incluye matrícula en el mensaje', () => {
    const v = { matricula: 'ABC 1234', venc_soa: isoRelativo(10) };
    expect(buildAlertMsg(v)).toContain('ABC 1234');
  });

  test('incluye el nombre del documento en el mensaje', () => {
    const v = { matricula: 'ABC 1234', venc_soa: isoRelativo(10) };
    expect(buildAlertMsg(v)).toContain('SOA');
  });

  test('incluye empresa si está disponible', () => {
    const v = { matricula: 'ABC 1234', empresa: 'Empresa Demo', venc_soa: isoRelativo(5) };
    const msg = buildAlertMsg(v);
    expect(msg).toContain('Empresa Demo');
  });

  test('no incluye empresa si no está disponible', () => {
    const v = { matricula: 'ABC 1234', venc_soa: isoRelativo(5) };
    const msg = buildAlertMsg(v);
    expect(msg).not.toContain('Empresa');
  });

  test('incluye múltiples documentos cuando varios están por vencer', () => {
    const v = {
      matricula: 'XYZ 9999',
      venc_soa: isoRelativo(5),
      venc_pnc: isoRelativo(15),
      venc_itv: isoRelativo(90),
    };
    const msg = buildAlertMsg(v);
    expect(msg).toContain('SOA');
    expect(msg).toContain('PNC');
    expect(msg).not.toContain('ITV');
  });

  test('no incluye documentos con más de 30 días restantes', () => {
    const v = {
      matricula: 'XYZ 9999',
      venc_soa: isoRelativo(31),
      venc_pnc: isoRelativo(10),
    };
    const msg = buildAlertMsg(v);
    expect(msg).not.toContain('SOA');
    expect(msg).toContain('PNC');
  });

  test('termina con la firma _VehiAlert_', () => {
    const v = { matricula: 'ABC 1234', venc_soa: isoRelativo(10) };
    expect(buildAlertMsg(v)).toContain('_VehiAlert_');
  });

  test('incluye "Vence HOY" cuando el documento vence hoy', () => {
    const v = { matricula: 'ABC 1234', venc_soa: isoRelativo(0) };
    expect(buildAlertMsg(v)).toContain('Vence HOY');
  });

  test('incluye texto de vencido para documentos ya vencidos (dentro de alerta ≤30 días no aplica, días negativos sí están ≤30)', () => {
    const v = { matricula: 'ABC 1234', venc_soa: isoRelativo(-5) };
    const msg = buildAlertMsg(v);
    expect(msg).toContain('Vencido hace 5d');
  });
});

// ─── getVehicleDocs ───────────────────────────────────────────────────────────

describe('getVehicleDocs', () => {
  test('retorna siempre 3 documentos (SOA, PNC, ITV)', () => {
    const v = {};
    expect(getVehicleDocs(v)).toHaveLength(3);
  });

  test('retorna date: null para documentos sin fecha', () => {
    const v = {};
    getVehicleDocs(v).forEach(d => expect(d.date).toBeNull());
  });

  test('retorna días correctos para fecha futura', () => {
    const v = { venc_soa: isoRelativo(30) };
    const docs = getVehicleDocs(v);
    const soa = docs.find(d => d.key === 'soa');
    expect(soa.days).toBe(30);
  });

  test('retorna días negativos para fecha pasada', () => {
    const v = { venc_pnc: isoRelativo(-10) };
    const docs = getVehicleDocs(v);
    const pnc = docs.find(d => d.key === 'pnc');
    expect(pnc.days).toBe(-10);
  });
});
