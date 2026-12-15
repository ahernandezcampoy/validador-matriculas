<script setup>
import { ref } from 'vue';
import { supabase } from './lib/supabase';
import { validarLetrasMatricula, segmentarPalabraCoincidente } from './utils/matriculas';

const entrada = ref('MDR');
const resultados = ref([]);
const cargando = ref(false);
const errorMsg = ref('');

async function probarBusqueda() {
  errorMsg.value = '';
  const { valida, letras, error } = validarLetrasMatricula(entrada.value);

  if (!valida) {
    errorMsg.value = error;
    resultados.value = [];
    return;
  }

  cargando.value = true;
  const { data, error: rpcError } = await supabase.rpc('buscar_palabras_matricula', {
    p_letras: letras,
    p_limite: 10,
    p_aleatorio: false,
  });
  cargando.value = false;

  if (rpcError) {
    errorMsg.value = rpcError.message;
    return;
  }

  resultados.value = data ?? [];
}
</script>

<template>
  <main class="mx-auto max-w-md px-4 py-10">
    <h1 class="text-xl font-bold tracking-tight text-slate-900">
      Validador de Matrículas
    </h1>
    <p class="mt-1 text-sm text-slate-600">
      Prueba de conexión con el esquema <code class="font-mono text-xs">juego-matriculas</code>.
    </p>

    <form class="mt-6 flex gap-2" @submit.prevent="probarBusqueda">
      <input
        v-model="entrada"
        maxlength="3"
        placeholder="MDR"
        class="w-28 rounded-lg border border-slate-300 bg-white px-3 py-2 text-center font-mono text-lg font-bold uppercase tracking-widest focus:border-blue-600 focus:outline-none"
      />
      <button
        type="submit"
        :disabled="cargando"
        class="flex-1 rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {{ cargando ? 'Buscando...' : 'Buscar palabras' }}
      </button>
    </form>

    <p v-if="errorMsg" class="mt-3 text-sm text-red-600">{{ errorMsg }}</p>

    <ul v-if="resultados.length" class="mt-6 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
      <li v-for="item in resultados" :key="item.id" class="px-4 py-3 text-lg">
        <span
          v-for="(seg, idx) in segmentarPalabraCoincidente(item.palabra, entrada)"
          :key="idx"
          :class="seg.coincide ? 'font-bold text-blue-600 underline decoration-blue-300' : 'text-slate-800'"
        >{{ seg.texto }}</span>
      </li>
    </ul>
  </main>
</template>