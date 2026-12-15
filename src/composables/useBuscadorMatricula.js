import { ref } from 'vue';
import { supabase } from '../lib/supabase';
import { validarLetrasMatricula } from '../utils/matriculas';

const STORAGE_HISTORIAL_KEY = 'validador-matriculas:historial:v1';
const STORAGE_REPORTADAS_KEY = 'validador-matriculas:reportadas:v1';
const MAX_HISTORIAL = 8;

function cargarDeStorage(clave, fallback) {
  try {
    const raw = localStorage.getItem(clave);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function useBuscadorMatricula() {
  const resultados = ref([]);
  const totalDisponibles = ref(0);
  const letrasBuscadas = ref('');
  const modoAleatorio = ref(false);
  const cargando = ref(false);
  const errorMsg = ref('');

  const historial = ref(cargarDeStorage(STORAGE_HISTORIAL_KEY, ['MDR', 'CLL', 'LLV']));
  const idsReportados = ref(new Set(cargarDeStorage(STORAGE_REPORTADAS_KEY, [])));

  function guardarHistorial(letras) {
    const limpio = letras.toUpperCase();
    const actualizado = [limpio, ...historial.value.filter((item) => item !== limpio)].slice(
      0,
      MAX_HISTORIAL
    );
    historial.value = actualizado;
    try {
      localStorage.setItem(STORAGE_HISTORIAL_KEY, JSON.stringify(actualizado));
    } catch {
      // Ignorar si el almacenamiento local está bloqueado
    }
  }

  function limpiarHistorial() {
    historial.value = [];
    try {
      localStorage.removeItem(STORAGE_HISTORIAL_KEY);
    } catch {
      // Ignorar
    }
  }

  function marcarComoReportadaLocalmente(palabraId) {
    const nuevoSet = new Set(idsReportados.value);
    nuevoSet.add(palabraId);
    idsReportados.value = nuevoSet;
    try {
      localStorage.setItem(STORAGE_REPORTADAS_KEY, JSON.stringify([...nuevoSet]));
    } catch {
      // Ignorar
    }
  }

  async function buscarPalabras(entrada, { aleatorio = false } = {}) {
    errorMsg.value = '';
    const { valida, letras, error } = validarLetrasMatricula(entrada);

    if (!valida) {
      errorMsg.value = error;
      resultados.value = [];
      totalDisponibles.value = 0;
      return false;
    }

    cargando.value = true;
    modoAleatorio.value = aleatorio;

    const { data, error: rpcError } = await supabase.rpc('buscar_palabras_matricula', {
      p_letras: letras,
      p_limite: 10,
      p_aleatorio: aleatorio,
    });

    cargando.value = false;

    if (rpcError) {
      errorMsg.value = `Error al consultar el diccionario: ${rpcError.message}`;
      return false;
    }

    const filas = data ?? [];
    resultados.value = filas;
    totalDisponibles.value = filas.length > 0 ? Number(filas[0].total_disponibles) : 0;
    letrasBuscadas.value = letras;
    guardarHistorial(letras);
    return true;
  }

  async function enviarReporte({ palabraId, motivo, comentario }) {
    const { error } = await supabase.from('reportes_palabras').insert({
      palabra_id: palabraId,
      motivo,
      comentario: comentario?.trim() ? comentario.trim().slice(0, 250) : null,
    });

    if (error) {
      throw new Error(error.message);
    }

    marcarComoReportadaLocalmente(palabraId);
  }

  return {
    resultados,
    totalDisponibles,
    letrasBuscadas,
    modoAleatorio,
    cargando,
    errorMsg,
    historial,
    idsReportados,
    buscarPalabras,
    limpiarHistorial,
    enviarReporte,
  };
}