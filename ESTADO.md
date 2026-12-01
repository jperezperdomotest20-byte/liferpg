# ESTADO DEL PROYECTO — LifeRPG (`v1.0.7`)

Documento de contexto técnico y funcional para cualquier IA o colaborador que retome el desarrollo. Complementa a `IDEAS.md`: mientras `IDEAS.md` guarda la visión a largo plazo, **`ESTADO.md` describe dónde estamos parados hoy, qué ya funciona en código y qué falta construir.**

---

## 🧭 Resumen rápido (Dónde estamos)

- **Estado general:** **Horizonte 1 (Núcleo) completado ✅**, **Estética Neo-Retro Dark World integrada ✅**, **Fases 2–3 de Aventura (Gremio de Misiones calibrado + Tienda del Aventurero) implementadas ✅**, **Módulo completo de Entrenamiento (Builds, Subclases, Pruebas A/S, Arena Móvil con Alarmas + Wake Lock) implementado ✅**, **Perfil del Aventurero con Avatar WebP en Supabase Storage implementado ✅**, **Fase 0 (Pantalla `HOY` + Quick-Add FAB + PWA instalable + Voz del Mundo + Navegación profunda) implementada ✅**, y **Fase 1 (Mapa Vivo anclado a localidades reales + Viaje animado + Caja de diálogo Undertale + Bitácora automática `world_log`) implementada ✅**.
- **Navegación actual:** **8 pestañas** (`HOY` [inicial por defecto en primera visita, con persistencia de última pestaña en `localStorage`], `MAPA`, `CONTABLE`, `INVENTARIO`, `MISIONES`, `ENTRENAMIENTO`, `TIENDA`, `PERFIL`) + barra superior fija + **Quick-Add FAB global** + **footer de versión en producción** (`LifeRPG vX.Y.Z · build YYYY-MM-DD HH:mm UTC · commit ...`).
- **Stack actual:** React 19 + TypeScript (`~6.0`, `erasableSyntaxOnly` + `verbatimModuleSyntax` + `noUnusedLocals`) + Vite 8 + `vite-plugin-pwa` + Tailwind CSS v4 (`@tailwindcss/vite`) + Oxlint (`npm run lint`) + Supabase JS (`@supabase/supabase-js`).
- **Persistencia:** Funciona tanto con **Supabase real** (si existen `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`) como en **modo local automático** mediante mock/fallback en `localStorage` (`src/supabaseClient.ts` + fallbacks por hook).

---

## ⚠️ Reglas de oro y convenciones que NO deben romperse

1. **Sprites propios de cofres (`/public/chests/cofre-*.png`) y localidades (`/public/locations/`):**
   - Los cofres fueron creados a mano por el usuario (17 colores). **NO reemplazarlos ni eliminarlos**, y mantener siempre `imageRendering: "pixelated"` al renderizarlos.
   - Los sprites en `public/locations/` (`loc-{hogar,gimnasio,parque,trabajo,cafeteria}.png` a `96×96` y `avatar.png` a `48×48`) son placeholders pixel art listos para que el usuario los sustituya siguiendo `public/locations/README.md`.
2. **Estética Neo-Retro Dark World:**
   - Inspirada en *Undertale* / *Deltarune* con acabados modernos (CRT scanlines sutiles, glows suaves, tipografías `Space Mono`, `Press Start 2P` y `Geist`, tokens de color en `src/index.css` como `surface-container-lowest`, `primary: #ffe285`, `secondary: #5de6ff`, `tertiary: #e9dfff`).
3. **Reglas estrictas de TypeScript y Oxlint:**
   - Usar `import type` para tipos (`verbatimModuleSyntax: true`).
   - No usar `enum` ni parameter properties (`erasableSyntaxOnly: true`).
   - **Nunca nombrar funciones no-hook empezando con `use*`** (ej. usar `recordItemUse`, nunca `useItem`), porque `oxlint` aplica `react/rules-of-hooks`.
   - Mantener `.tsx` exportando solo componentes React (`react/only-export-components`), poniendo contextos/hooks auxiliares en `.ts` (`navigationStore.ts`, `worldLogStore.ts`, `uiOverlayStore.ts`).
   - No actualizar `.current` de refs ni disparar `setState` síncrono dentro de `useEffect` (`react(refs)`, `react(set-state-in-effect)`).
4. **Economía sin recompensas arbitrarias:**
   - Las misiones y rutinas no aceptan XP/Oro manual libre: usan rangos calibrados `E → S` (`src/utils/questBalance.ts`) y la tienda usa tiers calibrados (`50 G`, `110 G`, `220 G`, `450 G`).

---

## ✅ Qué tenemos YA hecho

### 🎨 Identidad visual, Audio BGM, PWA y Shell
- [x] **Login Neo-Retro (`src/components/AuthView.tsx`):** Portal de acceso con estilo Dark World, corazón SOUL pixelado, scanlines y soporte tanto para Supabase Auth como para sesión demo local.
- [x] **HUD superior, Navegación profunda y Dashboard (`src/App.tsx`, `src/components/Header.tsx`, `src/components/Tabs.tsx`, `src/context/NavigationContext.tsx`, `src/context/navigationStore.ts`):** Barra fija con emblema SOUL, nivel, XP actual/siguiente, racha diaria, oro disponible, navegación de **8 pestañas** (`HOY`, `MAPA`, `CONTABLE`, `INVENTARIO`, `MISIONES`, `ENTRENAMIENTO`, `TIENDA`, `PERFIL`), acceso rápido al **Perfil**, indicador offline y **BGM chiptune real (`src/utils/bgmAudio.ts`)**.
- [x] **Pantalla `HOY` + Voz del Mundo + Hitos (`src/components/HoyView.tsx`, `src/utils/hoySelectors.ts`, `src/utils/streakMilestones.ts`, `src/utils/worldVoice.ts`):** Puerta de entrada accionable por defecto con saludo reactivo sin culpa ni LLM, botón principal `EMPEZAR`, top 5 misiones con completado inline, bloque **TU MUNDO** con localidad activa + accesos directos a `IR AL MAPA` y `BITÁCORA`, entrenamiento sugerido contextualizado por localidad (`gimnasio` → `con_equipo`, `parque` → `cero_equipo`), alertas del reino y barra de progreso hacia el próximo hito de racha.
- [x] **Quick-Add Global + UIOverlayContext (`src/components/QuickAddFab.tsx`, `src/context/UIOverlayContext.tsx`, `src/context/uiOverlayStore.ts`):** FAB flotante abajo a la derecha respetando `safe-area-inset-bottom`, con 4 acciones ligeras, oculto automáticamente ante modales registrados en `UIOverlayContext` (con `MutationObserver` de respaldo) o durante la Arena activa.
- [x] **PWA Instalable (`vite.config.ts`, `index.html`, `src/main.tsx`, `src/hooks/usePWAInstall.ts`, `src/components/PWAInstallButton.tsx`, `src/hooks/useOnlineStatus.ts`, `src/components/OfflineIndicator.tsx`, `vercel.json`):** `manifest.webmanifest`, iconos pixel-art + favicon SOUL, Service Worker `autoUpdate`, `NetworkOnly` para Supabase y recarga automática en `controllerchange`.
- [x] **Footer de versión desplegada (`src/components/AppFooter.tsx`, `vite.config.ts`):** Muestra `LifeRPG v<version> · build <YYYY-MM-DD HH:mm> UTC · commit <hash>` + modo de persistencia (`SUPABASE` vs `LOCAL`).
- [x] **Feedback inmediato (`src/components/XpFeedback.tsx`):** Toasts flotantes de `+XP / +Oro` y modal de **"¡SUBISTE DE NIVEL!"**.

### 🗺️ Fase 1 — Mapa Vivo anclado a Localidades Reales, Viaje y Bitácora
- [x] **Mapa Isométrico SVG (`src/components/WorldMap.tsx`, `src/utils/mapGeometry.ts`):** Grilla `8×8` isométrica estática en SVG (sin motor externo ni canvas pesado), scanlines CRT, senderos entre localidades descubiertas, zoom/pan táctil en móvil (`+`, `−`, reset, drag), partículas sutiles respetando `prefers-reduced-motion`, sprites pixel art (`96×96` localidades, `48×48` avatar) e indicador `AQUÍ ESTÁS`.
- [x] **Localidades Reales, Asistente y Viaje (`src/components/MapaView.tsx`, `src/hooks/useMapLocations.ts`, `src/hooks/useWorldState.ts`, `src/utils/mapSelectors.ts`):**
  - 6 tipos (`hogar`, `gimnasio`, `parque`, `trabajo`, `cafeteria`, `custom`) con 5 sprites base intercambiables.
  - Asistente inicial **opcional y saltable** con 3 localidades base (`Hogar (2,2)`, `Gimnasio (5,2)`, `Parque (3,5)`) y estado vacío con CTA `CREAR MI PRIMERA LOCALIDAD`.
  - CRUD completo con validación de colisión de losetas y borrado lógico (`deleted_at`), más viaje animado (~1s por interpolación cúbica o instantáneo con `prefers-reduced-motion`) que actualiza `player_world_state.current_location_id` e incrementa `visits_count`.
- [x] **Caja de Diálogo Estilo Undertale (`src/components/WorldDialogueBox.tsx`, `src/utils/worldVoice.ts`):** Efecto typewriter opcional (respeta `prefers-reduced-motion`), soporte de teclado (`Enter`/`Espacio`/`Escape`), speaker contextual y uso al inspeccionar localidad, al llegar tras viajar y en la primera apertura diaria de la bitácora.
- [x] **Bitácora Narrativa Automática (`src/components/WorldLogModal.tsx`, `src/hooks/useWorldLog.ts`, `src/context/WorldLogContext.tsx`, `src/context/worldLogStore.ts`, `src/utils/worldLog.ts`):**
  - Registro automático sin LLM ante: misión completada (`useMissions`), entrenamiento completado (`useTraining`), deuda saldada (`useDebts`), gasto/ingreso relevante ≥ 50 (`useTransactions`), viajes y creación de localidades.
  - Tope FIFO de 200 entradas, filtros por tipo (`Todos`, `Misiones`, `Entreno`, `Finanzas`, `Viajes`, `Localidades`) y anclaje automático a `activeLocation`.
- [x] **Integraciones Contextuales Ligeras:**
  - `HoyView.tsx`: bloque `TU MUNDO` + sugerencia de entreno según localidad activa.
  - `MisionesView.tsx`: chip interactivo `"📍 Sugeridas para: [nombre]"` que filtra misiones afines a la localidad actual.
  - `EntrenamientoView.tsx`: modalidad por defecto (`con_equipo` en `gimnasio`, `cero_equipo` en `parque`) cuando el jugador no guardó una preferencia manual previa.

### 🟢 Horizonte 1 — Núcleo Contable, Inventario, Misiones, Tienda, Entrenamiento y Perfil
- [x] **Contable, Cofres y Deudas (`ChestsView`, `ContableView`, `DebtsPanel`)** con 17 sprites propios y reparto porcentual.
- [x] **Inventario con durabilidad (`InventarioView`, `useInventory`)** y reparación vinculada a cofres.
- [x] **Gremio de Misiones calibrado + Recordatorios locales (`MisionesView`, `useMissions`, `useMissionReminders`)**.
- [x] **Tienda del Aventurero (`ShopView`, `useShop`)** en tiers calibrados.
- [x] **Entrenamiento, Builds, Subclases, Pruebas A/S y Arena Móvil (`EntrenamientoView`, `ExerciseSessionCard`, `useTraining`)**.
- [x] **Perfil del Aventurero + Avatar WebP (`PerfilView`, `useUserProfile`)** con bucket `avatars`.

---

## 🗄️ Tabla de Persistencia Supabase y Storage

Scripts idempotentes listos en **`supabase/migrations/`**:
- `supabase/migrations/001_liferpg_full_schema_and_rls.sql`
- `supabase/migrations/002_verify_schema_and_rls.sql`
- `supabase/migrations/003_map_locations_and_world_state.sql`
- `supabase/migrations/004_verify_map_schema.sql`

| Dominio | Tabla / Bucket | Columnas clave / Notas | RLS |
| --- | --- | --- | --- |
| Catálogo cofres | `chest_colors` | 17 colores/sprites propios (seed idempotente) | `SELECT` público (`anon, authenticated`) |
| Contable | `chests`, `transactions`, `debts`, `debts_payments` | `user_id default auth.uid()`, FK opcional a `chests`/`debts`, `group_id` | CRUD por `user_id = auth.uid()` |
| Jugador | `player_stats` | `level`, `xp`, `total_xp`, `streak_days`, `adventurer_gold` | CRUD por `user_id = auth.uid()` |
| Inventario | `inventory_items` | `category`, `durability (0-100)`, `replacement_cost`, `uses_count` | CRUD por `user_id = auth.uid()` |
| Misiones | `missions` | `rank`, `recurrence jsonb`, `reminder_time`, `subtasks jsonb`, `auto_trigger` | CRUD por `user_id = auth.uid()` |
| Tienda | `shop_rewards` | `tier`, `cost`, `times_redeemed` | CRUD por `user_id = auth.uid()` |
| Entrenamiento | `training_profiles`, `training_routines`, `training_logs`, `training_personal_records`, `training_trial_completions` | `equipped_subclasses jsonb`, `subclass_sessions jsonb`, `exercises jsonb` | CRUD por `user_id = auth.uid()` |
| Perfil + Storage | `user_profiles` + Bucket `avatars` (`public = true`) | PK `user_id`, subida bajo `${auth.uid()}/avatar.webp` | Tabla por `user_id = auth.uid()`; Storage lectura pública y escritura por carpeta |
| **Mapa Vivo (v1.0.7)** | `map_locations`, `location_tiles`, `player_world_state`, `world_log` | Coordenadas `0..7`, índice único parcial en `(user_id, grid_x, grid_y) where deleted_at is null`, `active_encounter_id` preparado para Fase 2, `world_log` indexado por `(user_id, created_at desc)` | CRUD por `user_id = auth.uid()` (`USING` y `WITH CHECK`) |

---

## 🚧 Qué nos falta (Roadmap y Preparación Fase 2)

### ⚫ Fase 2 — Combate, Encuentros y Recompensas (preparado pero NO implementado aún)
- **Ganchos ya listos en v1.0.7:**
  - `player_world_state.active_encounter_id`: columna lista para enlazar encuentros activos.
  - `location_tiles`: tabla con `tile_type` y `metadata jsonb` lista para spawnear casillas especiales/enemigos/drops por localidad.
  - `world_log` (`event_type` + `metadata jsonb`) y `WorldDialogueBox`: listos para narrar combates y eventos.
  - `src/utils/streakMilestones.ts`: catálogo limpio con `rewardHint` listo para otorgar premios/títulos en hitos de racha.
- **Pendiente para Fase 2+:**
  - Combate por turnos / encuentros físicos ligados a builds y fatiga, bestiario, drops y crafting.
  - Geolocalización opcional (GPS / QR / NFC) para auto-detectar llegada a localidades reales.
  - Notificaciones Push en segundo plano (VAPID) y resumen semanal dominical.
