import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error('❌ Faltan VITE_SUPABASE_URL y/o SUPABASE_SERVICE_ROLE_KEY en el archivo .env');
  process.exit(1);
}

// Cliente privilegiado aislado en el esquema "juego-matriculas"
const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  db: { schema: 'juego-matriculas' },
  auth: { persistSession: false },
});

const URL_LEMARIO_HUNSPELL =
  'https://raw.githubusercontent.com/LibreOffice/dictionaries/master/es/es_ES.dic';
const URL_FRECUENCIAS =
  'https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/es/es_50k.txt';

const REGEX_PALABRA_VALIDA = /^[a-záéíóúüñ]+$/;
const REGEX_EMPIEZA_VOCAL = /^[aeiouáéíóúü]/;
const REGEX_CONSONANTES_ES = /^[BCDFGHJKLMNÑPQRSTVWXYZ]{3}$/;

function extraerPrefijoConsonantes(palabra) {
  return palabra
    .replace(/[aeiouáéíóúü]/g, '')
    .slice(0, 3)
    .toUpperCase();
}

async function descargarFrecuencias() {
  console.log('⬇️  Descargando índice de frecuencias del español...');
  const res = await fetch(URL_FRECUENCIAS);
  if (!res.ok) throw new Error(`Error descargando frecuencias: ${res.status}`);

  const texto = await res.text();
  const mapaFrecuencias = new Map();

  for (const linea of texto.split(/\r?\n/)) {
    const [palabraRaw, freqRaw] = linea.trim().split(/\s+/);
    if (!palabraRaw || !freqRaw) continue;

    const palabra = palabraRaw.toLowerCase();
    const freq = Number.parseInt(freqRaw, 10);
    if (!Number.isNaN(freq)) {
      mapaFrecuencias.set(palabra, freq);
    }
  }

  console.log(`✅ Frecuencias cargadas: ${mapaFrecuencias.size.toLocaleString()} entradas.`);
  return mapaFrecuencias;
}

async function descargarYFiltrarLemario(mapaFrecuencias) {
  console.log('⬇️  Descargando lemario Hunspell es_ES.dic...');
  const res = await fetch(URL_LEMARIO_HUNSPELL);
  if (!res.ok) throw new Error(`Error descargando lemario: ${res.status}`);

  const texto = await res.text();
  const lineas = texto.split(/\r?\n/);
  const palabrasUnicas = new Map();

  // Saltamos la primera línea (contador de entradas del fichero .dic)
  for (let i = 1; i < lineas.length; i++) {
    const linea = lineas[i].trim();
    if (!linea || linea.startsWith('#')) continue;

    // Eliminar banderas morfológicas de Hunspell (ej: "madera/S" -> "madera")
    const lema = linea.split('/')[0].trim();

    // Descartar nombres propios (empiezan por mayúscula), siglas o palabras compuestas con guion/espacio
    if (!REGEX_PALABRA_VALIDA.test(lema)) continue;

    // Regla 1: debe empezar siempre por consonante
    if (REGEX_EMPIEZA_VOCAL.test(lema)) continue;

    // Regla 2: debe tener al menos 3 consonantes válidas en español
    const prefijo = extraerPrefijoConsonantes(lema);
    if (prefijo.length !== 3 || !REGEX_CONSONANTES_ES.test(prefijo)) continue;

    if (!palabrasUnicas.has(lema)) {
      palabrasUnicas.set(lema, {
        palabra: lema,
        categoria: 'general',
        frecuencia: mapaFrecuencias.get(lema) ?? 0,
        es_valida: true,
      });
    }
  }

  const lista = Array.from(palabrasUnicas.values());
  console.log(`✅ Lemas válidos tras aplicar reglas del juego: ${lista.length.toLocaleString()} palabras.`);
  return lista;
}

async function insertarEnLotes(registros, tamanoLote = 1000) {
  const totalLotes = Math.ceil(registros.length / tamanoLote);
  console.log(`🚀 Subiendo ${registros.length.toLocaleString()} palabras en ${totalLotes} lotes...`);

  for (let i = 0; i < registros.length; i += tamanoLote) {
    const lote = registros.slice(i, i + tamanoLote);
    const numeroLote = Math.floor(i / tamanoLote) + 1;

    const { error } = await supabase
      .from('palabras')
      .upsert(lote, { onConflict: 'palabra', ignoreDuplicates: false });

    if (error) {
      console.error(`❌ Error en el lote ${numeroLote}/${totalLotes}:`, error.message);
      process.exit(1);
    }

    if (numeroLote % 10 === 0 || numeroLote === totalLotes) {
      console.log(`   Progreso: ${numeroLote}/${totalLotes} lotes completados`);
    }
  }
}

async function main() {
  const inicio = Date.now();
  const mapaFrecuencias = await descargarFrecuencias();
  const registros = await descargarYFiltrarLemario(mapaFrecuencias);
  await insertarEnLotes(registros, 1000);

  const segundos = ((Date.now() - inicio) / 1000).toFixed(1);
  console.log(`🎉 Diccionario poblado correctamente en ${segundos}s.`);
}

main().catch((err) => {
  console.error('❌ Error inesperado:', err);
  process.exit(1);
});