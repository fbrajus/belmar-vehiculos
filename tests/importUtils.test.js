const {
  parseExcelDate,
  parseBool,
  buildColumnIndex,
  mapRowToVehicle,
  HEADER_MAP,
} = require('../src/importUtils');

// ─── parseExcelDate ───────────────────────────────────────────────────────────

describe('parseExcelDate', () => {
  test('retorna "" para null', () => {
    expect(parseExcelDate(null)).toBe('');
  });

  test('retorna "" para undefined', () => {
    expect(parseExcelDate(undefined)).toBe('');
  });

  test('retorna "" para string vacío', () => {
    expect(parseExcelDate('')).toBe('');
  });

  test('retorna "" para espacios en blanco', () => {
    expect(parseExcelDate('   ')).toBe('');
  });

  test('acepta formato ISO YYYY-MM-DD sin cambios', () => {
    expect(parseExcelDate('2026-06-15')).toBe('2026-06-15');
    expect(parseExcelDate('2025-01-01')).toBe('2025-01-01');
  });

  test('convierte DD/MM/YYYY a YYYY-MM-DD', () => {
    expect(parseExcelDate('15/06/2026')).toBe('2026-06-15');
    expect(parseExcelDate('01/01/2025')).toBe('2025-01-01');
  });

  test('convierte D/M/YYYY (sin cero inicial) a YYYY-MM-DD', () => {
    expect(parseExcelDate('5/6/2026')).toBe('2026-06-05');
    expect(parseExcelDate('1/1/2025')).toBe('2025-01-01');
  });

  test('convierte código numérico Excel usando función provista', () => {
    // Fecha serial 45678 corresponde a alguna fecha de 2025
    const mockParseDateCode = jest.fn().mockReturnValue({ y: 2025, m: 6, d: 15 });
    const result = parseExcelDate('45678', mockParseDateCode);
    expect(result).toBe('2025-06-15');
    expect(mockParseDateCode).toHaveBeenCalledWith(45678);
  });

  test('retorna "" para código numérico si no hay función de parseo', () => {
    expect(parseExcelDate('45678')).toBe('');
  });

  test('retorna "" si la función de parseo retorna null', () => {
    const mockParseDateCode = jest.fn().mockReturnValue(null);
    expect(parseExcelDate('45678', mockParseDateCode)).toBe('');
  });

  test('retorna el valor original si no coincide con ningún formato conocido', () => {
    expect(parseExcelDate('junio 2026')).toBe('junio 2026');
  });

  test('padea el mes y día con cero en formato DD/MM/YYYY', () => {
    expect(parseExcelDate('5/3/2026')).toBe('2026-03-05');
  });
});

// ─── parseBool ────────────────────────────────────────────────────────────────

describe('parseBool', () => {
  test('retorna false para "NO"', () => {
    expect(parseBool('NO')).toBe(false);
  });

  test('retorna false para "no" (minúscula)', () => {
    expect(parseBool('no')).toBe(false);
  });

  test('retorna false para "FALSE"', () => {
    expect(parseBool('FALSE')).toBe(false);
  });

  test('retorna false para "false" (minúscula)', () => {
    expect(parseBool('false')).toBe(false);
  });

  test('retorna false para "0"', () => {
    expect(parseBool('0')).toBe(false);
  });

  test('retorna true para "SI"', () => {
    expect(parseBool('SI')).toBe(true);
  });

  test('retorna true para "TRUE"', () => {
    expect(parseBool('TRUE')).toBe(true);
  });

  test('retorna true para "1"', () => {
    expect(parseBool('1')).toBe(true);
  });

  test('retorna true para string vacío (interpretado como habilitado)', () => {
    expect(parseBool('')).toBe(true);
  });

  test('retorna true para null (valor ausente = habilitado por defecto)', () => {
    expect(parseBool(null)).toBe(true);
  });

  test('retorna true para undefined', () => {
    expect(parseBool(undefined)).toBe(true);
  });
});

// ─── buildColumnIndex ─────────────────────────────────────────────────────────

describe('buildColumnIndex', () => {
  test('mapea columnas estándar a campos internos', () => {
    const headers = ['Matrícula', 'Empresa', 'Marca', 'Venc. SOA'];
    const ci = buildColumnIndex(headers);
    expect(ci['matricula']).toBe(0);
    expect(ci['empresa']).toBe(1);
    expect(ci['marca']).toBe(2);
    expect(ci['venc_soa']).toBe(3);
  });

  test('maneja variantes de nombres sin tilde', () => {
    const headers = ['Matricula', 'Padron', 'Ano'];
    const ci = buildColumnIndex(headers);
    expect(ci['matricula']).toBe(0);
    expect(ci['padron']).toBe(1);
    expect(ci['anio']).toBe(2);
  });

  test('ignora columnas desconocidas', () => {
    const headers = ['Columna Rara', 'Matrícula'];
    const ci = buildColumnIndex(headers);
    expect(ci['columna_rara']).toBeUndefined();
    expect(ci['matricula']).toBe(1);
  });

  test('retorna objeto vacío para encabezados vacíos', () => {
    expect(buildColumnIndex([])).toEqual({});
  });

  test('maneja celdas vacías o null en encabezados', () => {
    const headers = [null, '', 'Matrícula'];
    const ci = buildColumnIndex(headers);
    expect(ci['matricula']).toBe(2);
  });

  test('mapea variante "Chasis/VIN" correctamente', () => {
    const ci = buildColumnIndex(['Chasis/VIN']);
    expect(ci['chasis']).toBe(0);
  });

  test('mapea variante "Estado Vehiculo" sin tilde', () => {
    const ci = buildColumnIndex(['Estado Vehiculo']);
    expect(ci['estadoVeh']).toBe(0);
  });
});

// ─── mapRowToVehicle ──────────────────────────────────────────────────────────

describe('mapRowToVehicle', () => {
  const headers = [
    'Matrícula', 'Empresa', 'Tipo', 'Marca', 'Modelo', 'Año',
    'Venc. SOA', 'Venc. PNC', 'Venc. ITV',
    'Estado Vehículo', 'Notif. Email', 'Notif. WhatsApp',
  ];
  const ci = buildColumnIndex(headers);

  test('convierte matrícula a mayúsculas', () => {
    const row = ['abc 1234', '', 'Camioneta', '', '', '', '', '', '', '', '', ''];
    const v = mapRowToVehicle(row, ci);
    expect(v.matricula).toBe('ABC 1234');
  });

  test('usa "Auto" como tipo por defecto si la celda está vacía', () => {
    const row = ['ABC 1234', '', '', '', '', '', '', '', '', '', '', ''];
    const v = mapRowToVehicle(row, ci);
    expect(v.tipo).toBe('Auto');
  });

  test('usa "Activo" como estadoVeh por defecto si la celda está vacía', () => {
    const row = ['ABC 1234', '', '', '', '', '', '', '', '', '', '', ''];
    const v = mapRowToVehicle(row, ci);
    expect(v.estadoVeh).toBe('Activo');
  });

  test('parsea fechas en formato DD/MM/YYYY correctamente', () => {
    const row = ['ABC 1234', '', '', '', '', '', '15/06/2026', '', '', '', '', ''];
    const v = mapRowToVehicle(row, ci);
    expect(v.venc_soa).toBe('2026-06-15');
  });

  test('parsea fechas en formato ISO YYYY-MM-DD correctamente', () => {
    const row = ['ABC 1234', '', '', '', '', '', '2026-06-15', '', '', '', '', ''];
    const v = mapRowToVehicle(row, ci);
    expect(v.venc_soa).toBe('2026-06-15');
  });

  test('retorna "" para fecha vacía', () => {
    const row = ['ABC 1234', '', '', '', '', '', '', '', '', '', '', ''];
    const v = mapRowToVehicle(row, ci);
    expect(v.venc_soa).toBe('');
    expect(v.venc_pnc).toBe('');
    expect(v.venc_itv).toBe('');
  });

  test('parsea notifEmail: "NO" → false', () => {
    const row = ['ABC 1234', '', '', '', '', '', '', '', '', '', 'NO', 'SI'];
    const v = mapRowToVehicle(row, ci);
    expect(v.notifEmail).toBe(false);
    expect(v.notifWa).toBe(true);
  });

  test('parsea notifEmail: celda vacía → true (habilitado por defecto)', () => {
    const row = ['ABC 1234', '', '', '', '', '', '', '', '', '', '', ''];
    const v = mapRowToVehicle(row, ci);
    expect(v.notifEmail).toBe(true);
    expect(v.notifWa).toBe(true);
  });

  test('retorna obs como string vacío si no hay observaciones', () => {
    const row = ['ABC 1234', '', '', '', '', '', '', '', '', '', '', ''];
    const v = mapRowToVehicle(row, ci);
    expect(v.obs).toBe('');
  });

  test('maneja fila con celdas undefined sin errores', () => {
    const row = [undefined, undefined, undefined];
    expect(() => mapRowToVehicle(row, ci)).not.toThrow();
  });

  test('el campo matricula tiene precedencia sobre el índice faltante', () => {
    const ciParcial = { matricula: 0 };
    const row = ['XYZ 999'];
    const v = mapRowToVehicle(row, ciParcial);
    expect(v.matricula).toBe('XYZ 999');
    expect(v.tipo).toBe('Auto');
  });
});

// ─── HEADER_MAP ───────────────────────────────────────────────────────────────

describe('HEADER_MAP', () => {
  test('contiene mapeo para todas las columnas críticas', () => {
    expect(HEADER_MAP['Matrícula']).toBe('matricula');
    expect(HEADER_MAP['Venc. SOA']).toBe('venc_soa');
    expect(HEADER_MAP['Venc. PNC']).toBe('venc_pnc');
    expect(HEADER_MAP['Venc. ITV']).toBe('venc_itv');
    expect(HEADER_MAP['Estado Vehículo']).toBe('estadoVeh');
    expect(HEADER_MAP['Notif. Email']).toBe('notifEmail');
    expect(HEADER_MAP['Notif. WhatsApp']).toBe('notifWa');
  });

  test('tiene variantes sin tilde para columnas con caracteres especiales', () => {
    expect(HEADER_MAP['Matricula']).toBe('matricula');
    expect(HEADER_MAP['Padron']).toBe('padron');
    expect(HEADER_MAP['Ano']).toBe('anio');
    expect(HEADER_MAP['Estado Vehiculo']).toBe('estadoVeh');
  });
});
