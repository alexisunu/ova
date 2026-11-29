# CLAUDE.md — Ova

Ova es una PWA personal (un solo usuario) para aprender vocabulario en inglés: escribo una palabra, la IA la traduce, la guardo como flashcard y cada día repaso las que me tocan con el algoritmo FSRS.

## Forma de trabajo (obligatorio)

1. **Antes de escribir código, arma un plan** y espera mi aprobación. El plan debe incluir:
   - Qué vas a construir y qué mockup(s) de `docs/mockups/` sigues.
   - Archivos que vas a crear o modificar.
   - Componentes, estado y llamadas a Supabase / Edge Functions involucradas.
   - Dudas o decisiones que no estén cubiertas por este archivo o por los mockups.
2. **Trabaja por pasos pequeños**: una pantalla o funcionalidad a la vez. Al terminar cada paso, dime qué hiciste y cómo probarlo.
3. **Los mockups mandan en lo visual.** Respeta su diseño, colores, tipografía, espaciado y textos. Si un mockup no cubre un estado (carga, error, vacío), propón cómo resolverlo en el plan antes de inventarlo.
4. **Las decisiones de este archivo mandan en lo técnico.** Si algo de un mockup contradice el stack, el modelo de datos o la lógica de FSRS, pregúntame; no cambies la arquitectura por tu cuenta.
5. Si una tarea requiere algo no definido aquí (una librería nueva, una tabla, un cambio de esquema), **pregunta primero**.
6. Ejecuta `npm run lint` y `npm run build` antes de dar un paso por terminado.

## Stack

| Capa | Tecnología |
|---|---|
| Frontend | React + Vite + TypeScript |
| PWA | `vite-plugin-pwa` (`registerType: "autoUpdate"`, `lang: "es"`, nombre "Ova") |
| Estilos | Tailwind CSS v4 (`@tailwindcss/vite`) |
| Base de datos y login | Supabase (PostgreSQL + Auth) con `@supabase/supabase-js` |
| IA | Groq (`openai/gpt-oss-120b`), solo desde la Edge Function `translate` |
| Repaso | `ts-fsrs` v6 |
| Lint | ESLint |
| Hosting | Cloudflare Pages |

## Estructura

```
ova/
├── docs/mockups/                      # Mockups de diseño (fuente de verdad visual)
├── supabase/functions/translate/      # Edge Function (ya implementada)
├── src/
│   ├── lib/
│   │   ├── supabase.ts                # Cliente de Supabase
│   │   └── review.ts                  # Lógica FSRS (ya implementada)
│   ├── components/
│   ├── pages/
│   └── main.tsx
└── .env.local                         # VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY
```

## Autenticación

- Una sola cuenta (email + contraseña) creada a mano en Supabase. El registro está desactivado.
- La app solo necesita una pantalla de inicio de sesión; no hay registro ni recuperación de contraseña.
- La sesión se mantiene con supabase-js (persistida en el navegador).

## Modelo de datos

Una sola tabla `cards` (ya creada en Supabase, con RLS: cada usuario solo ve sus filas).

| Campo | Tipo | Notas |
|---|---|---|
| `id` | uuid | PK |
| `user_id` | uuid | `default auth.uid()`; no enviarlo desde el cliente |
| `word` | text | Palabra o expresión en inglés |
| `translation` | text | Hasta 3 significados en español, separados por ", " |
| `example` | text \| null | Una frase en inglés |
| `due`, `stability`, `difficulty`, `state`, `reps`, `lapses`, `scheduled_days`, `learning_steps`, `last_review` | — | Estado FSRS; coinciden 1:1 con `Card` de `ts-fsrs` v6 |
| `created_at` | timestamptz | |

- Índice único `(user_id, lower(word))`: insertar una palabra repetida devuelve el error de Postgres `23505` → mostrar "Ya tienes esta palabra".
- **No cambies el esquema** sin preguntarme.

## Agregar una palabra

1. El usuario escribe la palabra (validar: no vacía, máx. 60 caracteres).
2. Llamar a la Edge Function: `supabase.functions.invoke("translate", { body: { word } })`.
3. Respuesta: `{ valid, word, translation, example, suggestion }`.
   - `valid: true` → mostrar vista previa; el usuario puede editar la traducción y luego guardar.
   - `valid: false` con `suggestion` → "¿Quisiste decir *X*?" con opción de usarla.
   - `valid: false` sin `suggestion` → "No encontré esa palabra".
   - Error `429` → "Intenta en un minuto". Error `502` → "No se pudo traducir, intenta de nuevo".
4. Guardar con `supabase.from("cards").insert({ word, translation, example })`. Los campos FSRS usan los valores por defecto de la tabla (la tarjeta entra al repaso de hoy).

La Edge Function **no guarda nada** y la API key de Groq **nunca** va en el frontend.

## Repaso diario (`src/lib/review.ts`)

Usa las funciones ya implementadas; no reimplementes FSRS.

- `getDueCards(db)`: tarjetas con `due <= now()`, las más atrasadas primero.
- `previewIntervals(row)`: texto del intervalo de cada botón ("1 min", "10 min", "8 d"...).
- `rateCard(db, row, grade)`: aplica la calificación y actualiza la fila.
- `undoRating(db, previous)`: deshace la última calificación.
- `requeue(queue, rated)`: reinserta la tarjeta si vuelve a vencer en la misma sesión (pasos de 1 y 10 min).

Flujo: frente = palabra en inglés + botón de pronunciar (`speechSynthesis`, `lang: "en-US"`); reverso = traducción + ejemplo; cuatro botones **Otra vez / Difícil / Bien / Fácil** (`Rating.Again/Hard/Good/Easy`) con su intervalo. Cuando la cola queda vacía, mostrar que terminó el repaso del día.

## Fuera de alcance (v1)

- Notificaciones.
- Repaso sin conexión (la PWA debe cargar offline, pero calificar requiere internet).
- Historial de repasos, estadísticas y rachas.
- Varios usuarios.

## Convenciones

- Código (variables, funciones, componentes) en inglés; textos de la interfaz y comentarios en español.
- Componentes funcionales con hooks; sin librerías de estado global salvo que el plan lo justifique.
- Nunca uses ni pidas la clave `service_role` en el frontend.
- No modifiques `supabase/functions/translate/index.ts` ni `src/lib/review.ts` sin decirlo en el plan.

## Comandos

```bash
npm run dev                            # servidor local
npm run build                          # build de producción
npm run lint                           # ESLint
supabase functions deploy translate    # desplegar la Edge Function
```
