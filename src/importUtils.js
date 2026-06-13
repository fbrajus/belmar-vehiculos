/**
 * Parsea una celda de fecha del Excel a formato ISO YYYY-MM-DD.
 * Soporta:
 *   - Código numérico de Excel (ej: 45678)
 *   - Formato ISO: YYYY-MM-DD
 *   - Formato local: DD/MM/YYYY o D/M/YYYY
 * Retorna '' si el valor está vacío o no se puede parsear.
 */
function parseExcelDate(value, xlsxSsfParseDateCode) {
  if (value === null || value === undefined) return '';
  const v = value.toString().trim();
  if (!v) return '';

  // Código numérico de Excel (fecha serial)
  if (/^\d{4,5}$/.test(v)) {
    if (typeof xlsxSsfParseDateCode === 'function') {
      const d = xlsxSsfParseDateCode(parseInt(v));
      if (d) return `${d.y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`;
    }
    return '';
  }

  // ISO: YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v;

  // Local: DD/MM/YYYY o D/M/YYYY
  const m = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;

  return v;
}

/**
 * Parsea una celda booleana del Excel.
 * 'NO', 'FALSE', '0' → false. Cualquier otro valor → true.
 */
function parseBool(value) {
  if (value === null || value === undefined) return true;
  const v = value.toString().trim().toUpperCase();
  return v !== 'NO' && v !== 'FALSE' && v !== '0';
}

/**
 * Mapeo de nombres de columna del Excel al campo interno del sistema.
 */
const HEADER_MAP = {
  'ID': 'id',
  'Matrícula': 'matricula',
  'Matricula': 'matricula',
  'Empresa': 'empresa',
  'Tipo': 'tipo',
  'Marca': 'marca',
  'Modelo': 'modelo',
  'Año': 'anio',
  'Ano': 'anio',
  'Chasis/VIN': 'chasis',
  'Chasis': 'chasis',
  'Motor': 'motor',
  'Padrón': 'padron',
  'Padron': 'padron',
  'Departamento': 'depto',
  'Registro': 'registro',
  'Póliza': 'poliza',
  'Poliza': 'poliza',
  'Venc. SOA': 'venc_soa',
  'Venc. PNC': 'venc_pnc',
  'Venc. ITV': 'venc_itv',
  'Tipo ITV': 'tipoITV',
  'Estado ITV': 'estadoITV',
  'Estado Vehículo': 'estadoVeh',
  'Estado Vehiculo': 'estadoVeh',
  'Email': 'email',
  'WhatsApp': 'phone',
  'Notif. Email': 'notifEmail',
  'Notif. WhatsApp': 'notifWa',
  'Observaciones': 'obs',
};

/**
 * Construye el índice de columnas a partir de la fila de encabezados.
 * Retorna un objeto { fieldName: columnIndex }.
 */
function buildColumnIndex(headerRow) {
  const ci = {};
  headerRow.forEach((h, i) => {
    const clean = (h || '').toString().trim();
    if (HEADER_MAP[clean]) ci[HEADER_MAP[clean]] = i;
  });
  return ci;
}

/**
 * Mapea una fila del Excel a un objeto de vehículo.
 * @param {Array} row - Fila del Excel
 * @param {Object} ci - Índice de columnas
 * @param {Function} xlsxSsfParseDateCode - Función XLSX.SSF.parse_date_code (opcional)
 */
function mapRowToVehicle(row, ci, xlsxSsfParseDateCode) {
  const get = k => {
    const i = ci[k];
    if (i === undefined) return '';
    const v = row[i];
    if (v === null || v === undefined) return '';
    return v.toString().trim();
  };

  const parseD = k => parseExcelDate(get(k), xlsxSsfParseDateCode);
  const pB = k => parseBool(get(k));

  return {
    matricula: get('matricula').toUpperCase(),
    tipo: get('tipo') || 'Auto',
    marca: get('marca'),
    modelo: get('modelo'),
    anio: get('anio'),
    chasis: get('chasis').toUpperCase(),
    motor: get('motor').toUpperCase(),
    empresa: get('empresa'),
    depto: get('depto'),
    padron: get('padron'),
    registro: get('registro'),
    poliza: get('poliza'),
    venc_soa: parseD('venc_soa'),
    venc_pnc: parseD('venc_pnc'),
    venc_itv: parseD('venc_itv'),
    tipoITV: get('tipoITV'),
    estadoITV: get('estadoITV'),
    estadoVeh: get('estadoVeh') || 'Activo',
    email: get('email'),
    phone: get('phone'),
    notifEmail: pB('notifEmail'),
    notifWa: pB('notifWa'),
    obs: get('obs') || '',
  };
}

module.exports = {
  parseExcelDate,
  parseBool,
  HEADER_MAP,
  buildColumnIndex,
  mapRowToVehicle,
};
