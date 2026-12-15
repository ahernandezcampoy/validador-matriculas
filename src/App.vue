<script setup>
import { ref, onMounted } from 'vue';
import PlateInput from './components/PlateInput.vue';
import WordResultList from './components/WordResultList.vue';
import RulesDrawer from './components/RulesDrawer.vue';
import ReportWordModal from './components/ReportWordModal.vue';
import { useBuscadorMatricula } from './composables/useBuscadorMatricula';
import { generarMatriculaAleatoria } from './utils/matriculas';

const letrasEntrada = ref('MDR');
const numeroDecorativo = ref('1234');
const mostrarReglas = ref(false);
const palabraAReportar = ref(null);

const {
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
} = useBuscadorMatricula();

onMounted(() => {
  buscarPalabras(letrasEntrada.value);
});

function ejecutarBusqueda(letras, opciones = { aleatorio: false }) {
  letrasEntrada.value = letras.toUpperCase();
  buscarPalabras(letrasEntrada.value, opciones);
}

function probarMatriculaAleatoria() {
  const { numero, letras } = generarMatriculaAleatoria(letrasEntrada.value);
  numeroDecorativo.value = numero;
  letrasEntrada.value = letras;
  buscarPalabras(letras, { aleatorio: false });
}

function seleccionarDeHistorial(letras) {
  letrasEntrada.value = letras;
  buscarPalabras(letras, { aleatorio: false });
}

async function manejarEnvioReporte(payload) {
  await enviarReporte(payload);
}
</script>

<template>
  <div class="min-h-screen bg-slate-50 text-slate-900">
    <!-- Cabecera superior -->
    <header class="border-b border-slate-200/80 bg-white">
      <div class="mx-auto flex max-w-xl items-center justify-between px-4 py-3.5">
        <div class="flex items-center gap-2.5">
          <span
            class="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#003399] font-mono text-xs font-extrabold text-white shadow-xs"
            aria-hidden="true"
          >
            E
          </span>
          <div>
            <h1 class="text-base font-bold leading-tight tracking-tight text-slate-900">
              Juego de las Matrículas
            </h1>
            <p class="text-[11px] text-slate-500">Validador de palabras en español</p>
          </div>
        </div>

        <button
          type="button"
          class="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 cursor-pointer"
          @click="mostrarReglas = !mostrarReglas"
        >
          {{ mostrarReglas ? 'Cerrar reglas' : 'Reglas' }}
        </button>
      </div>
    </header>

    <!-- Contenido principal -->
    <main class="mx-auto max-w-xl px-4 py-6 sm:py-8">
      <RulesDrawer :abierto="mostrarReglas" @cerrar="mostrarReglas = false" />

      <!-- Componente matrícula española -->
      <PlateInput
        v-model="letrasEntrada"
        :numero-matricula="numeroDecorativo"
        :cargando="cargando"
        @buscar="(letras) => ejecutarBusqueda(letras, { aleatorio: false })"
        @aleatoria="probarMatriculaAleatoria"
      />

      <!-- Error de validación o RPC -->
      <p
        v-if="errorMsg"
        role="alert"
        class="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-center text-xs font-medium text-red-700"
      >
        {{ errorMsg }}
      </p>

      <!-- Historial reciente -->
      <section v-if="historial.length > 0" class="mt-6">
        <div class="mb-2 flex items-center justify-between">
          <span class="text-xs font-medium text-slate-500">Búsquedas recientes</span>
          <button
            type="button"
            class="text-[11px] text-slate-400 hover:text-slate-600 cursor-pointer"
            @click="limpiarHistorial"
          >
            Borrar historial
          </button>
        </div>
        <div class="flex flex-wrap gap-1.5">
          <button
            v-for="item in historial"
            :key="item"
            type="button"
            class="rounded-lg border px-2.5 py-1 font-mono text-xs font-bold tracking-wider transition cursor-pointer"
            :class="
              letrasBuscadas === item
                ? 'border-blue-600 bg-blue-600 text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
            "
            @click="seleccionarDeHistorial(item)"
          >
            {{ item }}
          </button>
        </div>
      </section>

      <!-- Lista de resultados -->
      <WordResultList
        :resultados="resultados"
        :letras="letrasBuscadas"
        :total-disponibles="totalDisponibles"
        :modo-aleatorio="modoAleatorio"
        :cargando="cargando"
        :ids-reportados="idsReportados"
        @cambiar-modo="(aleatorio) => ejecutarBusqueda(letrasBuscadas, { aleatorio })"
        @reportar="(item) => (palabraAReportar = item)"
      />
    </main>

    <!-- Modal de reporte de palabras -->
    <ReportWordModal
      :palabra-obj="palabraAReportar"
      @cerrar="palabraAReportar = null"
      @enviar="manejarEnvioReporte"
    />
  </div>
</template>