<script setup>
defineProps({
  abierto: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(['cerrar']);
</script>

<template>
  <section
    v-if="abierto"
    aria-label="Reglas del juego de las matrículas"
    class="mb-6 rounded-2xl border border-blue-100 bg-blue-50/70 p-4 text-sm text-slate-700"
  >
    <div class="flex items-center justify-between">
      <h2 class="font-bold text-slate-900">Reglas del juego de las matrículas</h2>
      <button
        type="button"
        class="rounded-lg px-2 py-0.5 text-xs font-medium text-slate-500 hover:bg-blue-100/70 hover:text-slate-800 cursor-pointer"
        @click="emit('cerrar')"
      >
        Ocultar
      </button>
    </div>

    <ul class="mt-2.5 space-y-1.5 text-xs sm:text-sm text-slate-700 list-disc pl-5">
      <li>
        Toma las <strong>3 consonantes</strong> de una matrícula española (descartando los 4 números).
      </li>
      <li>
        La palabra debe <strong>empezar por la 1.ª consonante</strong> e intercalar únicamente vocales hasta completar las 3 consonantes en orden (ej. <code>MDR</code> → <strong>m</strong>a<strong>d</strong>e<strong>r</strong>a, <strong>m</strong>a<strong>d</strong>u<strong>r</strong>ación).
      </li>
      <li>
        <strong>No valen conjugaciones verbales</strong> (sí se admiten infinitivos, sustantivos y adjetivos).
      </li>
      <li>
        <strong>Excepción LL y RR:</strong> si hay dos <code>L</code> o dos <code>R</code> seguidas, pueden formar los dígrafos <code>LL</code> o <code>RR</code> sin vocales entre ellas (ej. <code>CLL</code> → <strong>c</strong>a<strong>ll</strong>e, <code>PRR</code> → <strong>p</strong>e<strong>rr</strong>o).
      </li>
    </ul>
  </section>
</template>