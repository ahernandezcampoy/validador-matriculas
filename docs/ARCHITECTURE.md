# ARCHITECTURE.md — Validador de Matrículas

## 1. Visión general y reglas de dominio

**Validador de Matrículas** es una aplicación web *mobile-first* diseñada para resolver partidas del *juego de las matrículas* en español. A partir de las 3 consonantes de una matrícula española (descartando los 4 dígitos numéricos), la aplicación devuelve hasta 10 palabras válidas en español ordenadas por frecuencia de uso o seleccionadas de forma aleatoria.

### Reglas del juego implementadas
1. **Entrada estricta de consonantes:** Solo se admiten 3 consonantes del alfabeto español (`B, C, D, F, G, H, J, K, L, M, N, Ñ, P, Q, R, S, T, V, W, X, Y, Z`). No se permiten vocales ni caracteres especiales.
2. **Inicio consonántico obligatorio:** Toda palabra válida debe comenzar por la primera consonante introducida.
3. **Intercalado exclusivo de vocales:** Entre la 1.ª y la 2.ª consonante, y entre la 2.ª y la 3.ª, únicamente pueden aparecer vocales (`a, e, i, o, u`, con tilde o diéresis). Tras la 3.ª consonante puede continuar cualquier terminación léxica válida (ej. `MDR` → **m**a**d**e**r**a, **m**a**d**u**r**ación).
4. **Exclusión de conjugaciones verbales:** No se admiten formas verbales conjugadas (*comía*, *saltaron*). Sí son válidos sustantivos, adjetivos, adverbios e infinitivos.
5. **Excepción de los dígrafos `LL` y `RR`:** Si la matrícula contiene dos `L` o dos `R` seguidas (`CLL`, `LLV`, `CRR`, `PRR`), se permite unirlas como dígrafo `LL` o `RR` con cero vocales intermedias (*calle*, *llave*, *carro*, *perro*).

### Equivalencia algorítmica (Esqueleto consonántico)
Matemáticamente, las reglas anteriores equivalen a exigir que una palabra del lemario cumpla simultáneamente:
* Comenzar por consonante, **y**
* Que las **3 primeras consonantes** resultantes de eliminar todas sus vocales coincidan exactamente con las 3 letras de la matrícula.

Esta propiedad incluye de forma natural las excepciones de `LL` y `RR` (dos consonantes iguales consecutivas con cero vocales entre ellas generan prefijos consonánticos como `LL*` o `*RR`).

---

## 2. Stack tecnológico y principios de diseño

La solución está diseñada bajo una arquitectura de **coste cero** reutilizando infraestructura compartida:

* **Frontend:** Vue 3 (`<script setup>`, Composition API) + Vite + Tailwind CSS v4 (integrado mediante `@tailwindcss/vite` y `@import "tailwindcss";`, sin fichero `tailwind.config.js`).
* **Base de datos y API de datos:** PostgreSQL en Supabase (instancia compartida `my-webs` con *keep-alive* activo) expuesto mediante PostgREST y funciones RPC.
* **Despliegue y CI/CD:** Repositorio en GitHub conectado a Vercel con despliegue continuo automático en cada `push`.
* **Backend Serverless (`api/`):** No requerido en la v1. La lógica de búsqueda, filtrado, aleatoriedad y registro de reportes se ejecuta directamente en PostgreSQL bajo políticas *Row Level Security* (RLS), eliminando latencia de funciones *cold-start*.

---

## 3. Estructura del repositorio

```text
validador-matriculas/
├── .env.example                       # Plantilla de variables de entorno
├── .gitignore
├── ARCHITECTURE.md                    # Documentación técnica de arquitectura
├── index.html                         # Punto de entrada HTML (mobile-first)
├── package.json                       # Dependencias y scripts (dev, build, preview, seed)
├── vite.config.js                     # Configuración de Vite + @tailwindcss/vite
├── scripts/
│   └── seed-diccionario.mjs           # Script ETL Node.js para poblar el lemario en Supabase
└── src/
    ├── main.js                        # Inicialización de la app Vue 3
    ├── style.css                      # Entrada de Tailwind CSS v4 (@import "tailwindcss";)
    ├── App.vue                        # Contenedor principal, cabecera, historial y coordinación
    ├── lib/
    │   └── supabase.js                # Cliente Supabase configurado en el esquema "juego-matriculas"
    ├── utils/
    │   └── matriculas.js              # Validación de entrada, pegado de matrículas y segmentación visual
    ├── composables/
    │   └── useBuscadorMatricula.js    # Gestión de estado reactivo, RPC, reportes y localStorage
    └── components/
        ├── PlateInput.vue             # Interfaz visual de matrícula europea española (3 casillas)
        ├── WordResultList.vue         # Listado de resultados con resaltado consonántico y modo azar
        ├── RulesDrawer.vue            # Acordeón informativo con las reglas y ejemplos
        └── ReportWordModal.vue        # Modal para reportar conjugaciones o palabras erróneas
```

---

## 4. Arquitectura de datos (PostgreSQL / Supabase)

### Aislamiento de esquema
Para convivir con otras aplicaciones dentro de la instancia compartida `my-webs` sin contaminar el esquema `public`, todos los objetos de base de datos residen en el esquema dedicado **`"juego-matriculas"`**:

1. Todas las sentencias DDL/DML referencian explícitamente `"juego-matriculas"`.
2. El esquema está habilitado en *Supabase Dashboard → Settings → Data API → Exposed schemas*.
3. El cliente `@supabase/supabase-js` inicializa `{ db: { schema: 'juego-matriculas' } }` tanto en el frontend (`anon` key) como en el script de ingesta (`service_role` key).

### Modelo relacional y funciones

```text
+-------------------------------------------------------+
|             "juego-matriculas".palabras               |
+-------------------------------------------------------+
| id                  BIGINT PK GENERATED IDENTITY      |
| palabra             TEXT UNIQUE NOT NULL              |
| prefijo_consonantes CHAR(3) GENERATED STORED          |
| longitud            SMALLINT GENERATED STORED         |
| categoria           TEXT DEFAULT 'general'            |
| frecuencia          INTEGER DEFAULT 0                 |
| es_valida           BOOLEAN DEFAULT TRUE              |
| created_at          TIMESTAMPTZ DEFAULT NOW()         |
+-------------------------------------------------------+
                          | 1
                          |
                          | N
+-------------------------------------------------------+
|         "juego-matriculas".reportes_palabras          |
+-------------------------------------------------------+
| id                  BIGINT PK GENERATED IDENTITY      |
| palabra_id          BIGINT FK -> palabras(id)         |
| motivo              TEXT CHECK (...)                  |
| comentario          TEXT CHECK (len <= 250)           |
| estado              TEXT DEFAULT 'pendiente'          |
| created_at          TIMESTAMPTZ DEFAULT NOW()         |
+-------------------------------------------------------+
```

#### Componentes clave de PostgreSQL
* **Función inmutable `extraer_prefijo_consonantes(TEXT)`:** Normaliza a minúsculas, elimina todas las vocales (`[aeiouáéíóúü]`) y devuelve en mayúsculas los 3 primeros caracteres restantes. Al ser `IMMUTABLE`, permite definir `prefijo_consonantes` como columna generada y almacenada (`STORED`).
* **Restricciones `CHECK` en `palabras`:** Garantizan a nivel de motor que ninguna fila pueda empezar por vocal (`chk_empieza_por_consonante`), contener caracteres ajenos al español (`chk_palabra_formato`) o tener menos de 3 consonantes (`chk_minimo_tres_consonantes`).
* **Índice compuesto parcial `idx_palabras_busqueda`:**
  ```sql
  CREATE INDEX idx_palabras_busqueda
    ON "juego-matriculas".palabras (prefijo_consonantes, frecuencia DESC, longitud ASC)
    WHERE es_valida = TRUE;
  ```
  Permite resolver búsquedas ordenadas por relevancia mediante un *Index Scan* en menos de 2 ms sin ordenar en memoria.
* **Función RPC `buscar_palabras_matricula(p_letras, p_limite, p_aleatorio)`:**
  * Valida mediante expresión regular que `p_letras` contenga exactamente 3 consonantes.
  * Acota `p_limite` entre `1` y `50` (por defecto `10`).
  * Devuelve el total de coincidencias disponibles en el diccionario mediante la función ventana `COUNT(*) OVER()` en la misma consulta, evitando una segunda petición `COUNT`.
* **Seguridad RLS (*Row Level Security*):**
  * `palabras`: lectura (`SELECT`) pública para `anon` y `authenticated` filtrada a `es_valida = TRUE`; escritura bloqueada salvo `service_role`.
  * `reportes_palabras`: inserción (`INSERT`) y lectura (`SELECT`) habilitadas para `anon` y `authenticated` con límite de longitud en comentarios (`<= 250` caracteres).

---

## 5. Pipeline de ingesta del diccionario (`scripts/seed-diccionario.mjs`)

El diccionario (~60.000 lemas válidos, ~10 MB en PostgreSQL incluyendo índices) se construye mediante un proceso ETL ejecutado bajo demanda desde local:

1. **Corpus de frecuencias (`FrequencyWords` / OpenSubtitles `es_50k.txt`):** Se descarga en memoria un mapa `palabra -> frecuencia` con las 50.000 palabras más habituales del español para priorizar vocabulario cotidiano frente a tecnicismos o arcaísmos.
2. **Lemario morfológico (`LibreOffice / Hunspell es_ES.dic`):**
   * Se toma únicamente la raíz antes de las banderas morfológicas (`madera/S` → `madera`), lo que **descarta automáticamente las conjugaciones verbales** (generadas dinámicamente por `.aff` en Hunspell) manteniendo sustantivos, adjetivos e infinitivos.
   * Se descartan palabras que empiecen por mayúscula (nombres propios y siglas) o contengan espacios/guiones.
   * Se aplican los filtros de inicio consonántico y mínimo de 3 consonantes.
3. **Carga idempotente por lotes:** Se realiza un `upsert` sobre `"juego-matriculas".palabras` en bloques de 1.000 registros usando `SUPABASE_SERVICE_ROLE_KEY`.

---

## 6. Flujo de datos en el Frontend

1. **Entrada y prevalidación (`PlateInput.vue` + `matriculas.js`):**
   * Al teclear en una de las 3 casillas de la matrícula, se bloquean vocales en tiempo real con aviso visual y se avanza el foco automáticamente a la siguiente casilla.
   * Soporta pegado de matrículas completas (ej. `1234-MDR` o `1234 MDR`), extrayendo únicamente las 3 consonantes.
2. **Consulta y caché local (`useBuscadorMatricula.js`):**
   * Al completar la 3.ª consonante o pulsar *Buscar palabras*, se invoca `supabase.rpc('buscar_palabras_matricula', ...)`.
   * Las últimas 8 combinaciones consultadas se persisten en `localStorage` (`validador-matriculas:historial:v1`) para acceso rápido en un toque.
3. **Resaltado consonántico (`segmentarPalabraCoincidente`):**
   * Cada palabra devuelta se descompone carácter a carácter resaltando las 3 primeras consonantes coincidentes en azul subrayado (ej. **m**a**d**e**r**a, **c**a**ll**e, **p**e**rr**o), permitiendo verificar visualmente el cumplimiento de las reglas.
4. **Curación de datos (`ReportWordModal.vue`):**
   * Si el usuario detecta una conjugación verbal o palabra errónea, puede reportarla desde su fila. El reporte se inserta en `"juego-matriculas".reportes_palabras` y el ID se marca en `localStorage` (`validador-matriculas:reportadas:v1`) para feedback inmediato en la interfaz.

---

## 7. Despliegue, variables de entorno y mantenimiento

### Variables de entorno
| Variable | Ámbito | Obligatoria | Descripción |
| :--- | :--- | :--- | :--- |
| `VITE_SUPABASE_URL` | Frontend (Vercel) y Local | Sí | URL del proyecto Supabase (`my-webs`). |
| `VITE_SUPABASE_ANON_KEY` | Frontend (Vercel) y Local | Sí | Clave pública `anon` restringida por RLS. |
| `SUPABASE_SERVICE_ROLE_KEY` | Solo Local (`.env`) | Solo para `seed` | Clave privilegiada para poblar el diccionario. Nunca debe llevar prefijo `VITE_`. |

### Checklist de puesta en marcha
1. Ejecutar el script SQL de creación de esquema, tablas, índices, políticas RLS y función RPC en Supabase.
2. Añadir `juego-matriculas` en **Settings → Data API → Exposed schemas** en Supabase.
3. Configurar `.env` en local y ejecutar `npm run seed` una única vez (~10–15 s).
4. Configurar `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` en el proyecto de Vercel y desplegar desde la rama principal de GitHub.

### Mantenimiento y moderación de reportes
Para revisar las palabras reportadas desde la aplicación y desactivarlas sin eliminarlas del diccionario (evitando que vuelvan a activarse en futuros `seed`), ejecutar periódicamente en el SQL Editor de Supabase:

```sql
-- Consultar reportes pendientes agrupados por palabra
SELECT p.id, p.palabra, r.motivo, r.comentario, r.created_at
FROM "juego-matriculas".reportes_palabras r
JOIN "juego-matriculas".palabras p ON p.id = r.palabra_id
WHERE r.estado = 'pendiente'
ORDER BY r.created_at DESC;

-- Desactivar una palabra confirmada como inválida
UPDATE "juego-matriculas".palabras SET es_valida = FALSE WHERE id = <PALABRA_ID>;
UPDATE "juego-matriculas".reportes_palabras SET estado = 'aceptado' WHERE palabra_id = <PALABRA_ID>;
```

---

## 8. Decisiones de arquitectura (ADR resumidos)

* **ADR-01 — Diccionario propio en PostgreSQL frente a APIs léxicas externas:** Las APIs públicas (Datamuse, Wikcionario) realizan búsquedas por prefijo literal (`mad*`) en lugar de esqueleto consonántico con vocales intercaladas (`M_D_R`), incluyen conjugaciones verbales y están sujetas a *rate limits*. Almacenar el lemario filtrado en PostgreSQL con una columna generada `prefijo_consonantes` indexada resuelve el problema de forma exacta, determinista y en milisegundos.
* **ADR-02 — Uso de RPC frente a consultas PostgREST directas:** Encapsular la consulta en `buscar_palabras_matricula` permite validar las 3 consonantes en servidor, calcular el total de coincidencias (`COUNT(*) OVER()`) en una sola ida y vuelta de red y alternar entre ordenación por frecuencia y muest