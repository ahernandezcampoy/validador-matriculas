const CONSONANTES_ES = /^[BCDFGHJKLMNÑPQRSTVWXYZ]{3}$/;
const CONSONANTE_UNICA_ES = /^[BCDFGHJKLMNÑPQRSTVWXYZ]$/;
const VOCALES_ES = /^[aeiouáéíóúü]$/i;

// Combinaciones reales de 3 consonantes con abundantes palabras en español (incluye casos con LL y RR)
const COMBINACIONES_JUGABLES = [
  'MDR', 'CLL', 'LLV', 'PLL', 'CRR', 'PRR', 'TRR', 'BRR',
  'PRT', 'CNT', 'CRD', 'SLD', 'TRN', 'GRN', 'BRZ', 'PLM',
  'CMN', 'FRT', 'VNT', 'CLZ', 'PDR', 'RBL', 'SLV', 'TRB',
  'CBL', 'FNT', 'GLB', 'HRM', 'JRD', 'LBR', 'MRN', 'NBL',
  'PBL', 'RCN', 'SNT', 'TRD', 'VLC', 'MNT', 'PSR', 'CRZ',
];
/**
 * Comprueba si un único carácter es una consonante válida en español.
 */
export function esConsonanteValida(char) {
  return CONSONANTE_UNICA_ES.test((char ?? '').toUpperCase());
}

/**
 * Comprueba si un carácter es vocal.
 */
export function esVocal(char) {
  return VOCALES_ES.test(char ?? '');
}

/**
 * Extrae hasta 3 letras de una cadena pegada (ej. "1234-MDR" -> "MDR").
 */
export function extraerLetrasDePegado(texto) {
  return (texto ?? '')
    .toUpperCase()
    .replace(/[^A-ZÑ]/g, '')
    .slice(0, 3);
}

/**
 * Normaliza y valida la entrada de 3 consonantes de una matrícula.
 */
export function validarLetrasMatricula(entrada) {
  const limpias = (entrada ?? '').trim().toUpperCase();

  if (limpias.length !== 3) {
    return { valida: false, letras: limpias, error: 'Introduce exactamente 3 consonantes.' };
  }

  if (/[AEIOUÁÉÍÓÚÜ]/.test(limpias)) {
    return { valida: false, letras: limpias, error: 'Solo se permiten consonantes (sin vocales).' };
  }

  if (!CONSONANTES_ES.test(limpias)) {
    return { valida: false, letras: limpias, error: 'Usa únicamente consonantes válidas en español.' };
  }

  return { valida: true, letras: limpias, error: null };
}

/**
 * Divide una palabra en segmentos para resaltar las 3 consonantes coincidentes
 * (soporta consonantes consecutivas como LL en "calle" o RR en "perro").
 */
export function segmentarPalabraCoincidente(palabra, letras) {
  const objetivo = (letras ?? '').toUpperCase();
  const segmentos = [];
  let indiceObjetivo = 0;

  for (const char of palabra) {
    const vocal = VOCALES_ES.test(char);

    if (!vocal && indiceObjetivo < 3 && char.toUpperCase() === objetivo[indiceObjetivo]) {
      segmentos.push({ texto: char, coincide: true });
      indiceObjetivo++;
    } else {
      segmentos.push({ texto: char, coincide: false });
    }
  }

  return segmentos;
}

/**
 * Genera un número de 4 dígitos y un trío de consonantes jugable.
 */
export function generarMatriculaAleatoria(letrasActuales = '') {
  const numero = String(Math.floor(1000 + Math.random() * 9000));
  const candidatas = COMBINACIONES_JUGABLES.filter((c) => c !== letrasActuales.toUpperCase());
  const letras = candidatas[Math.floor(Math.random() * candidatas.length)];
  return { numero, letras };
}