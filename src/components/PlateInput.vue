<script setup>
import { ref, watch, nextTick } from 'vue';
import {
  esConsonanteValida,
  esVocal,
  extraerLetrasDePegado,
} from '../utils/matriculas';

const props = defineProps({
  modelValue: {
    type: String,
    default: 'MDR',
  },
  numeroMatricula: {
    type: String,
    default: '2026',
  },
  cargando: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(['update:modelValue', 'buscar', 'aleatoria']);

const casillas = ref(['', '', '']);
const avisoTecla = ref('');
const inputsRef = ref([]);

function sincronizarDesdeProp(valor) {
  const limpio = (valor ?? '').toUpperCase().slice(0, 3);
  casillas.value = [limpio[0] ?? '', limpio[1] ?? '', limpio[2] ?? ''];
}

sincronizarDesdeProp(props.modelValue);

watch(
  () => props.modelValue,
  (nuevo) => {
    if (nuevo.toUpperCase() !== casillas.value.join('')) {
      sincronizarDesdeProp(nuevo);
    }
  }
);

function emitirCambio() {
  emit('update:modelValue', casillas.value.join(''));
}

function enfocarCasilla(indice) {
  nextTick(() => {
    const el = inputsRef.value[indice];
    if (el) {
      el.focus();
      el.select();
    }
  });
}

function manejarInput(indice, event) {
  avisoTecla.value = '';
  const valorCrudo = event.target.value.toUpperCase();
  const ultimoCaracter = valorCrudo.slice(-1);

  if (!ultimoCaracter) {
    casillas.value[indice] = '';
    emitirCambio();
    return;
  }

  if (esVocal(ultimoCaracter)) {
    event.target.value = casillas.value[indice];
    avisoTecla.value = `La "${ultimoCaracter}" es vocal: solo se admiten consonantes.`;
    return;
  }

  if (!esConsonanteValida(ultimoCaracter)) {
    event.target.value = casillas.value[indice];
    avisoTecla.value = 'Introduce únicamente consonantes válidas.';
    return;
  }

  casillas.value[indice] = ultimoCaracter;
  event.target.value = ultimoCaracter;
  emitirCambio();

  if (indice < 2) {
    enfocarCasilla(indice + 1);
  } else if (casillas.value.every((c) => c.length === 1)) {
    emit('buscar', casillas.value.join(''));
  }
}

function manejarKeydown(indice, event) {
  if (event.key === 'Backspace') {
    avisoTecla.value = '';
    if (casillas.value[indice]) {
      casillas.value[indice] = '';
      emitirCambio();
    } else if (indice > 0) {
      casillas.value[indice - 1] = '';
      emitirCambio();
      enfocarCasilla(indice - 1);
    }
    event.preventDefault();
  } else if (event.key === 'ArrowLeft' && indice > 0) {
    enfocarCasilla(indice - 1);
    event.preventDefault();
  } else if (event.key === 'ArrowRight' && indice < 2) {
    enfocarCasilla(indice + 1);
    event.preventDefault();
  } else if (event.key === 'Enter') {
    emit('buscar', casillas.value.join(''));
  }
}

function manejarPegado(event) {
  event.preventDefault();
  avisoTecla.value = '';
  const textoPegado = event.clipboardData?.getData('text') ?? '';
  const extraidas = extraerLetrasDePegado(textoPegado);

  if (!extraidas) return;

  for (let i = 0; i < 3; i++) {
    const ch = extraidas[i] ?? '';
    casillas.value[i] = esConsonanteValida(ch) ? ch : '';
  }

  emitirCambio();

  const siguienteVacia = casillas.value.findIndex((c) => !c);
  if (siguienteVacia !== -1) {
    enfocarCasilla(siguienteVacia);
  } else {
    emit('buscar', casillas.value.join(''));
  }
}

function limpiar() {
  avisoTecla.value = '';
  casillas.value = ['', '', ''];
  emitirCambio();
  enfocarCasilla(0);
}
</script>

<template>
  <section aria-label="Matrícula española" class="w-full">
    <!-- Placa de matrícula europea (España) -->
    <form
      class="mx-auto max-w-md"
      @submit.prevent="emit('buscar', casillas.join(''))"
    >
      <div
        class="relative flex h-24 sm:h-28 w-full overflow-hidden rounded-xl border-[3px] border-slate-900 bg-white shadow-lg ring-1 ring-slate-900/10"
      >
        <!-- Banda azul izquierda UE + E -->
        <div
          class="flex w-11 sm:w-13 shrink-0 flex-col items-center justify-between bg-[#003399] py-2 text-white select-none"
          aria-hidden="true"
        >
          <!-- Corona de 12 estrellas UE -->
          <svg viewBox="0 0 36 36" class="h-6 w-6 sm:h-7 sm:w-7 text-[#FFCC00]">
            <g fill="currentColor">
              <circle cx="18" cy="5" r="1.3" />
              <circle cx="24.5" cy="6.7" r="1.3" />
              <circle cx="29.3" cy="11.5" r="1.3" />
              <circle cx="31" cy="18" r="1.3" />
              <circle cx="29.3" cy="24.5" r="1.3" />
              <circle cx="24.5" cy="29.3" r="1.3" />
              <circle cx="18" cy="31" r="1.3" />
              <circle cx="11.5" cy="29.3" r="1.3" />
              <circle cx="6.7" cy="24.5" r="1.3" />
              <circle cx="5" cy="18" r="1.3" />
              <circle cx="6.7" cy="11.5" r="1.3" />
              <circle cx="11.5" cy="6.7" r="1.3" />
            </g>
          </svg>
          <span class="text-lg sm:text-xl font-extrabold leading-none tracking-tight">
            E
          </span>
        </div>

        <!-- Zona blanca troquelada: 4 números + 3 consonantes -->
        <div class="flex flex-1 items-center justify-between px-3 sm:px-5">
          <!-- 4 dígitos decorativos -->
          <div
            class="flex items-center font-mono text-3xl sm:text-4xl font-black tracking-wider text-slate-400 select-none"
            title="Números de referencia de la matrícula"
          >
            {{ numeroMatricula }}
          </div>

          <!-- Separador -->
          <span class="text-2xl font-bold text-slate-300 select-none" aria-hidden="true">-</span>

          <!-- 3 casillas interactivas de consonantes -->
          <div class="flex items-center gap-1.5 sm:gap-2" @paste="manejarPegado">
            <input
              v-for="(letra, idx) in casillas"
              :key="idx"
              :ref="(el) => (inputsRef[idx] = el)"
              :value="letra"
              type="text"
              inputmode="text"
              autocapitalize="characters"
              autocomplete="off"
              autocorrect="off"
              spellcheck="false"
              maxlength="2"
              :aria-label="`Consonante ${idx + 1} de 3`"
              placeholder="·"
              class="h-14 w-11 sm:h-16 sm:w-13 rounded-lg border-2 border-slate-300 bg-slate-50/80 text-center font-mono text-3xl sm:text-4xl font-black uppercase text-slate-950 transition focus:border-blue-600 focus:bg-blue-50/40 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
              @input="manejarInput(idx, $event)"
              @keydown="manejarKeydown(idx, $event)"
              @focus="$event.target.select()"
            />
          </div>
        </div>
      </div>

      <!-- Aviso instantáneo si se pulsa una vocal -->
      <p
        v-if="avisoTecla"
        role="status"
        class="mt-2 text-center text-xs font-medium text-amber-700"
      >
        {{ avisoTecla }}
      </p>

      <!-- Botonera principal -->
      <div class="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="submit"
          :disabled="cargando"
          class="flex-1 min-w-[150px] inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 active:scale-[0.99] disabled:opacity-50 cursor-pointer"
        >
          <svg class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path
              fill-rule="evenodd"
              d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z"
              clip-rule="evenodd"
            />
          </svg>
          {{ cargando ? 'Buscando...' : 'Buscar palabras' }}
        </button>

        <button
          type="button"
          :disabled="cargando"
          title="Generar una matrícula aleatoria"
          class="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 active:scale-[0.99] disabled:opacity-50 cursor-pointer"
          @click="emit('aleatoria')"
        >
          <svg class="h-4 w-4 text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5" />
          </svg>
          <span>Aleatoria</span>
        </button>

        <button
          type="button"
          title="Limpiar letras"
          class="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-500 transition hover:bg-slate-50 hover:text-slate-700 cursor-pointer"
          @click="limpiar"
        >
          Limpiar
        </button>
      </div>
    </form>
  </section>
</template>