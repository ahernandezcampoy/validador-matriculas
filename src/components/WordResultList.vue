<script setup>
import { ref } from 'vue';
import { segmentarPalabraCoincidente } from '../utils/matriculas';

const props = defineProps({
  resultados: {
    type: Array,
    default: () => [],
  },
  letras: {
    type: String,
    default: '',
  },
  totalDisponibles: {
    type: Number,
    default: 0,
  },
  modoAleatorio: {
    type: Boolean,
    default: false,
  },
  cargando: {
    type: Boolean,
    default: false,
  },
  idsReportados: {
    type: Object, // Set<number>
    default: () => new Set(),
  },
});

const emit = defineEmits(['cambiarModo', 'reportar']);

const palabraCopiadaId = ref(null);

async function copiarPalabra(item) {
  try {
    await navigator.clipboard.writeText(item.palabra);
    palabraCopiadaId.value = item.id;
    setTimeout(() => {
      if (palabraCopiadaId.value === item.id) {
        palabraCopiadaId.value = null;
      }
    }, 1500);
  } catch {
    // Fallback silencioso si no hay permisos de portapapeles
  }
}
</script>

<template>
  <section v-if="letras" class="mt-6">
    <!-- Cabecera de resultados -->
    <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
      <div>
        <h2 class="text-sm font-semibold text-slate-800">
          Resultados para
          <span class="rounded bg-slate-200/80 px-1.5 py-0.5 font-mono font-bold text-slate-900">
            {{ letras }}
          </span>
        </h2>
        <p v-if="!cargando" class="text-xs text-slate-500">
          <template v-if="totalDisponibles > 0">
            Mostrando {{ resultados.length }} de {{ totalDisponibles.toLocaleString('es-ES') }} palabras válidas
          </template>
          <template v-else>
            Sin coincidencias en el lemario
          </template>
        </p>
      </div>

      <!-- Alternar entre más comunes y sugerencias aleatorias -->
      <div v-if="totalDisponibles > 10" class="flex items-center gap-1.5">
        <button
          type="button"
          :disabled="cargando"
          class="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition cursor-pointer disabled:opacity-50"
          :class="
            modoAleatorio
              ? 'border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          "
          @click="emit('cambiarModo', true)"
        >
          <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          {{ modoAleatorio ? 'Otras 10 al azar' : 'Mezclar al azar' }}
        </button>

        <button
          v-if="modoAleatorio"
          type="button"
          :disabled="cargando"
          class="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
          @click="emit('cambiarModo', false)"
        >
          Más comunes
        </button>
      </div>
    </div>

    <!-- Estado de carga -->
    <div
      v-if="cargando"
      class="space-y-2 rounded-2xl border border-slate-200 bg-white p-4"
    >
      <div
        v-for="n in 5"
        :key="n"
        class="h-9 animate-pulse rounded-lg bg-slate-100"
      />
    </div>

    <!-- Lista de resultados -->
    <ul
      v-else-if="resultados.length > 0"
      class="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
    >
      <li
        v-for="(item, index) in resultados"
        :key="item.id"
        class="flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-slate-50/80"
        :class="{ 'opacity-60 bg-amber-50/30': idsReportados.has(item.id) }"
      >
        <div class="flex items-baseline gap-3 min-w-0">
          <span class="w-5 shrink-0 text-right font-mono text-xs font-medium text-slate-400">
            {{ index + 1 }}.
          </span>

          <span class="truncate text-lg sm:text-xl tracking-wide text-slate-800">
            <span
              v-for="(seg, sIdx) in segmentarPalabraCoincidente(item.palabra, letras)"
              :key="sIdx"
              :class="
                seg.coincide
                  ? 'font-extrabold text-blue-600 underline decoration-blue-300 decoration-2 underline-offset-4'
                  : 'font-normal text-slate-700'
              "
            >{{ seg.texto }}</span>
          </span>

          <span class="hidden sm:inline-block rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
            {{ item.palabra.length }} letras
          </span>
        </div>

        <!-- Acciones por palabra -->
        <div class="flex shrink-0 items-center gap-1">
          <button
            type="button"
            :title="`Copiar '${item.palabra}'`"
            class="rounded-lg px-2 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
            @click="copiarPalabra(item)"
          >
            <span v-if="palabraCopiadaId === item.id" class="text-emerald-600 font-semibold">
              ¡Copiada!
            </span>
            <span v-else>Copiar</span>
          </button>

          <span
            v-if="idsReportados.has(item.id)"
            class="rounded-md bg-amber-100 px-2 py-1 text-[11px] font-medium text-amber-800"
          >
            Reportada
          </span>
          <button
            v-else
            type="button"
            :title="`Reportar '${item.palabra}' si es una conjugación o error`"
            class="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600 cursor-pointer"
            @click="emit('reportar', item)"
          >
            <svg class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path d="M3.5 2.75a.75.75 0 00-1.5 0v14.5a.75.75 0 001.5 0v-4.392l1.657-.348a6.449 6.449 0 014.271.572 7.948 7.948 0 005.965.524l2.078-.64A.75.75 0 0018 12.25v-8.5a.75.75 0 00-.904-.734l-2.38.501a7.25 7.25 0 01-4.186-.363l-.502-.2a8.75 8.75 0 00-5.053-.439l-1.475.31V2.75z" />
            </svg>
          </button>
        </div>
      </li>
    </ul>

    <!-- Estado vacío -->
    <div
      v-else
      class="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-8 text-center"
    >
      <p class="text-sm font-medium text-slate-700">
        No hemos encontrado palabras en español que empiecen por las consonantes
        <span class="font-mono font-bold">{{ letras }}</span>.
      </p>
      <p class="mt-1 text-xs text-slate-500">
        Prueba con otra combinación o pulsa en <strong>Aleatoria</strong> para generar una matrícula jugable.
      </p>
    </div>
  </section>
</template>