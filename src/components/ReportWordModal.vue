<script setup>
import { ref, watch } from 'vue';

const props = defineProps({
  palabraObj: {
    type: Object, // { id, palabra } | null
    default: null,
  },
});

const emit = defineEmits(['cerrar', 'enviar']);

const MOTIVOS = [
  { id: 'conjugacion_verbal', etiqueta: 'Es una conjugación verbal' },
  { id: 'no_existe', etiqueta: 'La palabra no existe o tiene errata' },
  { id: 'nombre_propio', etiqueta: 'Es un nombre propio o sigla' },
  { id: 'otro', etiqueta: 'Otro motivo' },
];

const motivoSeleccionado = ref('conjugacion_verbal');
const comentario = ref('');
const enviando = ref(false);
const errorReporte = ref('');
const enviadoOk = ref(false);

watch(
  () => props.palabraObj,
  (nuevo) => {
    if (nuevo) {
      motivoSeleccionado.value = 'conjugacion_verbal';
      comentario.value = '';
      errorReporte.value = '';
      enviadoOk.value = false;
    }
  }
);

async function manejarEnvio() {
  if (!props.palabraObj || enviando.value) return;
  errorReporte.value = '';
  enviando.value = true;

  try {
    await emit('enviar', {
      palabraId: props.palabraObj.id,
      motivo: motivoSeleccionado.value,
      comentario: comentario.value,
    });
    enviadoOk.value = true;
    setTimeout(() => {
      emit('cerrar');
    }, 900);
  } catch (err) {
    errorReporte.value = err?.message || 'No se pudo enviar el reporte.';
  } finally {
    enviando.value = false;
  }
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="palabraObj"
      class="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-modal-reporte"
      @click.self="emit('cerrar')"
      @keydown.esc="emit('cerrar')"
    >
      <div class="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl ring-1 ring-slate-900/10">
        <div class="flex items-start justify-between gap-3">
          <div>
            <h3 id="titulo-modal-reporte" class="text-base font-bold text-slate-900">
              Reportar palabra
            </h3>
            <p class="mt-0.5 text-xs text-slate-500">
              Palabra seleccionada:
              <span class="font-semibold text-slate-800">{{ palabraObj.palabra }}</span>
            </p>
          </div>
          <button
            type="button"
            class="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
            aria-label="Cerrar"
            @click="emit('cerrar')"
          >
            ✕
          </button>
        </div>

        <div v-if="enviadoOk" class="my-6 rounded-xl bg-emerald-50 p-4 text-center text-sm font-medium text-emerald-800">
          Reporte guardado en el diccionario. ¡Gracias!
        </div>

        <form v-else class="mt-4 space-y-4" @submit.prevent="manejarEnvio">
          <fieldset class="space-y-2">
            <legend class="text-xs font-semibold uppercase tracking-wider text-slate-500">
              ¿Por qué no es válida?
            </legend>
            <label
              v-for="m in MOTIVOS"
              :key="m.id"
              class="flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2.5 text-sm transition"
              :class="
                motivoSeleccionado === m.id
                  ? 'border-blue-600 bg-blue-50/50 text-slate-900 font-medium'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-50'
              "
            >
              <input
                v-model="motivoSeleccionado"
                type="radio"
                name="motivo"
                :value="m.id"
                class="accent-blue-600"
              />
              <span>{{ m.etiqueta }}</span>
            </label>
          </fieldset>

          <div>
            <div class="flex items-center justify-between">
              <label for="comentario-reporte" class="text-xs font-medium text-slate-600">
                Comentario opcional
              </label>
              <span class="text-[11px] text-slate-400">{{ comentario.length }}/250</span>
            </div>
            <textarea
              id="comentario-reporte"
              v-model="comentario"
              rows="2"
              maxlength="250"
              placeholder="Ej. Es el pretérito del verbo..."
              class="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <p v-if="errorReporte" class="text-xs text-red-600">
            {{ errorReporte }}
          </p>

          <div class="flex justify-end gap-2 pt-1">
            <button
              type="button"
              class="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
              @click="emit('cerrar')"
            >
              Cancelar
            </button>
            <button
              type="submit"
              :disabled="enviando"
              class="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50 cursor-pointer"
            >
              {{ enviando ? 'Enviando...' : 'Enviar reporte' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>