# CLAUDE.md — Ova

Ova es una PWA personal (un solo usuario) para aprender vocabulario en inglés: escribo una palabra, la IA la traduce, la guardo como flashcard y cada día repaso las que me tocan con el algoritmo FSRS.

**Estado:** la v1 está terminada y desplegada en Cloudflare. **Tarea actual: v1.1** (ver la sección "v1.1" más abajo).

## Forma de trabajo (obligatorio)

1. **Antes de escribir código, lee el código actual y arma un plan.** Espera mi aprobación antes de implementarlo. El plan debe incluir:
   - Qué ítem de la v1.1 vas a resolver y cómo.
   - Archivos que vas a crear o modificar.
   - Cambios en Supabase (SQL), si los hay.
   - Dudas o decisiones no cubiertas por este archivo.
2. **Un ítem a la vez.** Al terminar cada uno, dime qué hiciste y cómo probarlo.
3. **Respeta el diseño actual.** Si un ítem necesita algo visual nuevo (un diálogo, un botón), usa los componentes y estilos que ya existen en la app; si no hay ninguno parecido, propón el diseño en el plan.
4. Si algo requiere una librería nueva o un cambio de esquema no descrito aquí, **pregunta primero**.
5. Ejecuta `npm run lint` y `npm run build` antes de dar un ítem por terminado.

## Stack

| Capa | Tecnología |
|---|---|
| Frontend | React + Vite + TypeScript |
| PWA | `vite-plugin-pwa` |
| Estilos | Tailwind CSS v4 |
| Base de datos y login | Supabase (PostgreSQL + Auth) con `@supabase/supabase-js` |
| IA | Groq (`openai/gpt-oss-120b`), solo desde la Edge Function `translate` |
| Repaso | `ts-fsrs` v6 |
| Lint | ESLint |
| Hosting | Cloudflare |

## Lo que ya existe (v1)

- **Auth:** una sola cuenta (email + contraseña), registro desactivado.
- **Tabla `cards`** con RLS: `word`, `translation`, `example` + campos FSRS (`due`, `stability`, `difficulty`, `state`, `reps`, `lapses`, `scheduled_days`, `learning_steps`, `last_review`) que coinciden 1:1 con `Card` de `ts-fsrs`. Índice único `(user_id, lower(word))`.
- **Edge Function `translate`:** recibe `{ word }` y devuelve `{ valid, word, translation, example, suggestion }`. No guarda nada. No la modifiques en la v1.1.
- **`src/lib/review.ts`:** `getDueCards`, `previewIntervals`, `rateCard`, `undoRating`, `requeue`.

Nota: en `ts-fsrs` 6.0.1, `scheduler.next()` y `scheduler.repeat()` están marcados como *deprecated* (la nueva API es `review()` / `preview()`). Siguen funcionando. **No migres en la v1.1**; si algo falla por eso, avísame.

## v1.1 — Pulido

Hazlos en este orden.

### 1. "Deshacer" en la pantalla "Listo por hoy"
- Problema: si la última tarjeta de la sesión se califica mal, la app pasa a "Listo por hoy" y ya no se puede deshacer.
- Esperado: la pantalla "Listo por hoy" muestra el mismo botón "Deshacer" que la sesión, mientras exista una calificación previa en esta sesión. Al deshacer, se restaura la tarjeta con `undoRating` y se vuelve a mostrar para calificarla de nuevo.
- Reutiliza el estado de deshacer que ya usa la sesión; no dupliques la lógica.

### 2. Avisar antes de perder cambios en el detalle de una palabra
- Problema: si edito una palabra (por ejemplo, la traducción) y cambio de pestaña o de pantalla sin guardar, los cambios se pierden sin aviso.
- Esperado:
  - Si hay cambios sin guardar y navego dentro de la app, aparece un diálogo de la app: "Tienes cambios sin guardar" con **Descartar** y **Seguir editando**.
  - Si cierro o recargo la página con cambios sin guardar, usa `beforeunload` (el navegador muestra su propio aviso).
  - Sin cambios, la navegación no se interrumpe.
- Usa el mecanismo de bloqueo del router que ya use la app (por ejemplo, `useBlocker` si es React Router con data router). Si el router actual no lo permite, explícalo en el plan.

### 3. Dividir el JS principal (hoy ~509 kB)
- Objetivo: que `npm run build` no muestre la advertencia de chunks de más de 500 kB.
- Cargar cada pantalla con `React.lazy` + `Suspense` (con un estado de carga discreto acorde al diseño).
- Si después de eso sigue habiendo un chunk grande, separar librerías pesadas (por ejemplo, `@supabase/supabase-js`) con `build.rollupOptions.output.manualChunks`.
- Verifica que la PWA siga funcionando offline después del cambio (los nuevos chunks deben quedar en el precache de `vite-plugin-pwa`).
- En el resumen, muestra los tamaños de los chunks antes y después.

### 4. (Opcional — pregúntame antes de empezarlo) Historial de repasos
Solo si confirmo. Registra cada calificación para tener datos para estadísticas futuras u optimizar FSRS. **No se muestra nada en la interfaz.**

```sql
create table review_logs (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users,
  card_id uuid not null references cards on delete cascade,
  rating smallint not null,
  state smallint not null,
  due timestamptz not null,
  stability real not null,
  difficulty real not null,
  scheduled_days int not null,
  learning_steps int not null,
  review timestamptz not null
);
create index on review_logs (user_id, card_id, review);
alter table review_logs enable row level security;
create policy "solo mis repasos" on review_logs
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
```

- Los campos coinciden con `ReviewLog` de `ts-fsrs` (el `log` que devuelve `scheduler.next()`).
- `rateCard` inserta el log después de actualizar la tarjeta. `undoRating` borra el último log de esa tarjeta.
- Si falla el insert del log, no debe romper el repaso (registrar el error en consola).

## Fuera de alcance (v1.1)

- Notificaciones y estadísticas visibles.
- Cambios en la Edge Function `translate` o en el esquema de `cards`.
- Ova Diario (noticias): es la v2 y tendrá su propio plan.

## Convenciones

- Código (variables, funciones, componentes) en inglés; textos de la interfaz y comentarios en español.
- Nunca uses ni pidas la clave `service_role` en el frontend.

## Comandos

```bash
npm run dev       # servidor local
npm run build     # build de producción
npm run lint      # ESLint
```
