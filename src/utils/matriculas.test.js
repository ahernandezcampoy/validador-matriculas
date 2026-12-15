import { describe, it, expect } from 'vitest';
import {
  esConsonanteValida,
  esVocal,
  extraerLetrasDePegado,
  validarLetrasMatricula,
  segmentarPalabraCoincidente,
  generarMatriculaAleatoria,
} from './matriculas';

describe('esConsonanteValida y esVocal', () => {
  it('reconoce consonantes válidas en español incluyendo la Ñ', () => {
    expect(esConsonanteValida('m')).toBe(true);
    expect(esConsonanteValida('D')).toBe(true);
    expect(esConsonanteValida('ñ')).toBe(true);
    expect(esConsonanteValida('Ñ')).toBe(true);
    expect(esConsonanteValida('L')).toBe(true);
    expect(esConsonanteValida('R')).toBe(true);
  });

  it('rechaza vocales (con y sin tilde o diéresis), números y símbolos', () => {
    for (const v of ['a', 'E', 'í', 'Ó', 'u', 'ü']) {
      expect(esConsonanteValida(v)).toBe(false);
      expect(esVocal(v)).toBe(true);
    }

    expect(esConsonanteValida('4')).toBe(false);
    expect(esConsonanteValida('-')).toBe(false);
    expect(esConsonanteValida('')).toBe(false);
    expect(esConsonanteValida(null)).toBe(false);
  });
});

describe('validarLetrasMatricula', () => {
  it('valida tríos de consonantes estándar y normaliza a mayúsculas', () => {
    expect(validarLetrasMatricula('mdr')).toEqual({
      valida: true,
      letras: 'MDR',
      error: null,
    });

    expect(validarLetrasMatricula('  mñc  ')).toEqual({
      valida: true,
      letras: 'MÑC',
      error: null,
    });
  });

  it('admite combinaciones con doble LL y doble RR', () => {
    expect(validarLetrasMatricula('CLL')).toEqual({
      valida: true,
      letras: 'CLL',
      error: null,
    });

    expect(validarLetrasMatricula('llv')).toEqual({
      valida: true,
      letras: 'LLV',
      error: null,
    });

    expect(validarLetrasMatricula('PRR')).toEqual({
      valida: true,
      letras: 'PRR',
      error: null,
    });

    expect(validarLetrasMatricula('crr')).toEqual({
      valida: true,
      letras: 'CRR',
      error: null,
    });
  });

  it('rechaza entradas con longitud distinta de 3', () => {
    expect(validarLetrasMatricula('MD').valida).toBe(false);
    expect(validarLetrasMatricula('MDRT').valida).toBe(false);
    expect(validarLetrasMatricula('').valida).toBe(false);
  });

  it('rechaza cualquier entrada que contenga vocales', () => {
    const resVocal = validarLetrasMatricula('MAD');
    expect(resVocal.valida).toBe(false);
    expect(resVocal.error).toMatch(/consonantes/i);

    expect(validarLetrasMatricula('MÁR').valida).toBe(false);
    expect(validarLetrasMatricula('GÜI').valida).toBe(false);
  });

  it('rechaza números y caracteres especiales', () => {
    expect(validarLetrasMatricula('123').valida).toBe(false);
    expect(validarLetrasMatricula('M-R').valida).toBe(false);
    expect(validarLetrasMatricula('M R').valida).toBe(false);
  });
});

describe('extraerLetrasDePegado', () => {
  it('extrae las 3 letras al pegar matrículas completas con números y guiones', () => {
    expect(extraerLetrasDePegado('1234-MDR')).toBe('MDR');
    expect(extraerLetrasDePegado('5678 cll')).toBe('CLL');
    expect(extraerLetrasDePegado('9012PRR')).toBe('PRR');
    expect(extraerLetrasDePegado('E 4321 MÑC')).toBe('EMÑ');
  });

  it('recorta a un máximo de 3 caracteres alfabéticos', () => {
    expect(extraerLetrasDePegado('MDRTSP')).toBe('MDR');
    expect(extraerLetrasDePegado('')).toBe('');
    expect(extraerLetrasDePegado(null)).toBe('');
  });
});

describe('segmentarPalabraCoincidente', () => {
  const resumirSegmentos = (palabra, letras) =>
    segmentarPalabraCoincidente(palabra, letras).map((s) =>
      s.coincide ? `[${s.texto}]` : s.texto
    ).join('');

  it('resalta las 3 primeras consonantes intercaladas por vocales', () => {
    expect(resumirSegmentos('madera', 'MDR')).toBe('[m]a[d]e[r]a');
    expect(resumirSegmentos('maduración', 'MDR')).toBe('[m]a[d]u[r]ación');
    expect(resumirSegmentos('muñeca', 'MÑC')).toBe('[m]u[ñ]e[c]a');
    expect(resumirSegmentos('pingüino', 'PNG')).toBe('[p]i[n][g]üino');
  });

  it('soporta la excepción de doble LL al inicio o en medio de la palabra', () => {
    expect(resumirSegmentos('calle', 'CLL')).toBe('[c]a[l][l]e');
    expect(resumirSegmentos('llave', 'LLV')).toBe('[l][l]a[v]e');
    expect(resumirSegmentos('paella', 'PLL')).toBe('[p]ae[l][l]a');
  });

  it('soporta la excepción de doble RR y no resalta consonantes posteriores al tercer acierto', () => {
    expect(resumirSegmentos('perro', 'PRR')).toBe('[p]e[r][r]o');
    expect(resumirSegmentos('carro', 'CRR')).toBe('[c]a[r][r]o');
    expect(resumirSegmentos('carretera', 'CRR')).toBe('[c]a[r][r]etera');
  });
});

describe('generarMatriculaAleatoria', () => {
  it('genera un número de 4 dígitos y un trío de consonantes válido distinto al actual', () => {
    for (let i = 0; i < 20; i++) {
      const { numero, letras } = generarMatriculaAleatoria('MDR');
      expect(numero).toMatch(/^\d{4}$/);
      expect(letras).not.toBe('MDR');
      expect(validarLetrasMatricula(letras).valida).toBe(true);
    }
  });
});