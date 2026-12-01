# ESTADO DEL PROYECTO — LifeRPG (`v1.0.6`)

Documento de contexto técnico y funcional para cualquier IA o colaborador que retome el desarrollo. Complementa a `IDEAS.md`: mientras `IDEAS.md` guarda la visión a largo plazo, **`ESTADO.md` describe dónde estamos parados hoy, qué ya funciona en código y qué falta construir.**

---

## 🧭 Resumen rápido (Dónde estamos)

- **Estado general:** **Horizonte 1 (Núcleo) completado ✅**, **Estética Neo-Retro Dark World integrada ✅**, **Fases 2–3 de Aventura (Gremio de Misiones calibrado + Tienda del Aventurero) implementadas ✅**, **Módulo completo de Entrenamiento (Builds, Subclases, Pruebas A/S, Arena Móvil con Alarmas + Wake Lock) implementado ✅**, **Perfil del Aventurero con Avatar WebP en Supabase Storage implementado ✅**, y **Fase 0 (Pantalla `HOY` + Quick-Add FAB + PWA instalable + Voz del Mundo + Navegación profunda) implementada ✅**.
- **Navegación actual:** **7 pestañas** (`HOY` [inicial por defecto en primera visita, con persistencia de última pestaña en `localStorage`], `CONTABLE`, `INVENTARIO`, `MISIONES`, `ENTRENAMIENTO`, `TIENDA`, `PERFIL`, con ruta `"mapa"` reservada para Fase 1) + barra superior fija + **Quick-Add FAB global** + **footer de versión en producción** (`LifeRPG vX.Y.Z · build YYYY-MM-DD HH:mm UTC · commit ...`).
- **Stack actual:** React 19 + TypeScript (`~6.0`, `erasableSyntaxOnly` + `verbatimModuleSyntax` + `noUnusedLocals`) + Vite 8 + `vite-plugin-pwa` + Tailwind CSS v4 (`@tailwindcss/vite`) + Oxlint (`npm run lint`) + Supabase JS (`@supabase/supabase-js`).
- **Persistencia:** Funciona tanto con **Supabase real** (si existen `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`) como en **modo local automático** mediante mock/fallback en `localStorage` (`src/supabaseClient.ts` + fallbacks por hook).

---

## ⚠️ Reglas de oro y convenciones que NO deben romperse

1. **Sprites propios de cofres (`/public/chests/cofre-*.png`):**
   - Fueron creados a mano por el usuario (17 colores). **NO reemplazarlos ni eliminarlos**, y mantener siempre `imageRendering: "pixelated"` al renderizarlos.
2. **Estética Neo-Retro Dark World:**
   - Inspirada en *Undertale* / *Deltarune* con acabados modernos (CRT scanlines sutiles, glows suaves, tipografías `Space Mono`, `Press Start 2P` y `Geist`, tokens de color en `src/index.css` como `surface-container-lowest`, `primary: #ffe285`, `secondary: #5de6ff`, `tertiary: #e9dfff`).
3. **Reglas estrictas de TypeScript y Oxlint:**
   - Usar `import type` para tipos (`verbatimModuleSyntax: true`).
   - No usar `enum` ni parameter properties (`erasableSyntaxOnly: true`).
   - **Nunca nombrar funciones no-hook empezando con `use*`** (ej. usar `recordItemUse`, nunca `useItem`), porque `oxlint` aplica `react/rules-of-hooks`.
   - No actualizar `.current` de refs ni disparar `setState` síncrono dentro de `useEffect` (`react(refs)`, `react(set-state-in-effect)`).
4. **Economía sin recompensas arbitrarias:**
   - Las misiones y rutinas no aceptan XP/Oro manual libre: usan rangos calibrados `E → S` (`src/utils/questBalance.ts`) y la tienda usa tiers calibrados (`50 G`, `110 G`, `220 G`, `450 G`).

---

## ✅ Qué tenemos YA hecho

### 🎨 Identidad visual, Audio BGM, PWA y Shell
- [x] **Login Neo-Retro (`src/components/AuthView.tsx`):** Portal de acceso con estilo Dark World, corazón SOUL pixelado, scanlines y soporte tanto para Supabase Auth como para sesión demo local.
- [x] **HUD superior, Navegación profunda y Dashboard (`src/App.tsx`, `src/components/Header.tsx`, `src/components/Tabs.tsx`, `src/context/NavigationContext.tsx`, `src/context/navigationStore.ts`):** Barra fija con emblema SOUL, nivel, XP actual/siguiente, racha diaria, oro disponible, navegación de **7 pestañas** (`HOY`, `CONTABLE`, `INVENTARIO`, `MISIONES`, `ENTRENAMIENTO`, `TIENDA`, `PERFIL`) con ruta `"mapa"` reservada, acceso rápido al **Perfil**, indicador offline y **BGM chiptune real (`src/utils/bgmAudio.ts`)** generado con Web Audio API.
- [x] **Pantalla `HOY` + Voz del Mundo (`src/components/HoyView.tsx`, `src/utils/hoySelectors.ts`, `src/utils/worldVoice.ts`):** Puerta de entrada accionable por defecto con saludo reactivo sin culpa ni LLM, botón principal `EMPEZAR` calculado por prioridad estricta (misión de hoy con hora próxima > entrenamiento si no hay sesión hoy y fatiga lo permite > misión sin hora > ítem crítico <= 30% > cofre fuera de 100% > tablero de misiones), top 5 misiones con completado inline, entrenamiento sugerido por build/fatiga/equipo, alertas del reino y barra de progreso hacia el próximo hito de racha.
- [x] **Quick-Add Global (`src/components/QuickAddFab.tsx`):** FAB flotante abajo a la derecha respetando `safe-area-inset-bottom`, con icono pixel-art y 4 acciones ligeras (`Gasto rápido`, `Ingreso rápido` con reparto automático por %, `Completar misión`, `Iniciar entrenamiento` directo a Arena), oculto automáticamente ante cualquier modal abierto o durante la Arena activa.
- [x] **PWA Instalable (`vite.config.ts`, `index.html`, `src/main.tsx`, `src/hooks/usePWAInstall.ts`, `src/components/PWAInstallButton.tsx`, `src/hooks/useOnlineStatus.ts`, `src/components/OfflineIndicator.tsx`, `public/pwa-*.png`):** `manifest.webmanifest`, iconos pixel-art `192x192`, `512x512` y `maskable` + `apple-touch-icon.png`, Service Worker via `vite-plugin-pwa` con precache de assets estáticos, `NetworkFirst` para navegación y exclusión `NetworkOnly` para cualquier petición a Supabase (`*.supabase.co`), botón de instalación Chromium + guía Safari iOS y badge de estado offline.
- [x] **Footer de versión desplegada (`src/components/AppFooter.tsx`, `vite.config.ts`):** Muestra `LifeRPG v<version> · build <YYYY-MM-DD HH:mm> UTC · commit <hash>` leyendo `__APP_VERSION__` directo desde `package.json`, timestamp de build y hash corto (via `VERCEL_GIT_COMMIT_SHA` o `git rev-parse --short HEAD`, con fallback `"dev"`), más indicador del modo de persistencia (`SUPABASE` vs `LOCAL`).
- [x] **Feedback inmediato (`src/components/XpFeedback.tsx`):** Toasts flotantes de `+XP / +Oro` y modal de **"¡SUBISTE DE NIVEL!"**.

### 🟢 Horizonte 1 — Núcleo Contable
- [x] **Cofres de presupuesto (`src/hooks/useChests.ts`, `src/components/ChestsView.tsx`, `src/components/ChestForm.tsx`):** Distribución porcentual de ingresos en cofres con los 17 sprites pixel art propios.
- [x] **Libro Contable (`src/hooks/useTransactions.ts`, `src/components/ContableView.tsx`, `src/components/TransactionForm.tsx`):** Registro de ingresos, gastos, ingresos repartidos automáticamente entre cofres (`group_id`), filtros y eliminación.
- [x] **Deudas y Pactos (`src/hooks/useDebts.ts`, `src/components/DebtsPanel.tsx`, `src/components/DebtForm.tsx`, `src/components/PaymentForm.tsx`):** Control de "me deben / debo", abonos parciales vinculados a movimientos y cierre automático con recompensa de XP/Oro.

### 🟢 Horizonte 1 — Gamificación, Inventario, Misiones y Tienda
- [x] **Progresión del jugador (`src/hooks/usePlayerStats.ts`):** Nivel, XP acumulado, racha diaria por fecha local, títulos de rango y monedero de Oro del Aventurero (`awardXp`, `spendGold`).
- [x] **Inventario con durabilidad (`src/hooks/useInventory.ts`, `src/components/InventarioView.tsx`, `src/components/InventoryForm.tsx`):**
  - Ítems por categoría (`equipamiento`, `herramienta`, `consumible`, `hogar`) y ubicación física.
  - Barra de durabilidad (`0–100%`), contador de usos (`recordItemUse`), filtros de ítems críticos (`<= 30%`) y flujo de reparación/reposición conectado opcionalmente a un cofre de gasto en Contable.
- [x] **Gremio de Misiones calibrado + Alertas reales (`src/utils/questBalance.ts`, `src/hooks/useMissions.ts`, `src/hooks/useMissionReminders.ts`, `src/components/MisionesView.tsx`, `src/components/MissionForm.tsx`):**
  - **Rangos calibrados `E, D, C, B, A, S`** con XP y Oro fijos según esfuerzo, más multiplicador por racha de rutina (`+10%` XP cada 3 seguidas, tope `+50%`) y reparto `20% pasos / 80% cierre` en misiones multipaso.
  - **Recurrencia tipo alarma:** `once`, `daily`, `weekdays` (D–S), `interval` (cada N días) y `monthly_day`, más hora recordatorio (`reminder_time`).
  - **Recordatorios locales reales (`Notification` API):** Hook `useMissionReminders.ts` con solicitud de permiso por gesto explícito, consulta cada 60 s sobre las misiones pendientes del día con `reminder_time`, botón de prueba y deduplicación diaria por misión/fecha/hora en `localStorage` (funciona tanto con Supabase real como con mock local).
  - **Anti-farmeo y vistas automáticas:** `PARA HOY`, `PRÓXIMAS`, `POSADA` (`is_paused` sin romper racha) y `COMPLETADAS`.
  - **Subtareas interactivas + Plantillas + Auto-triggers:** Checkboxes con avance real y autocompletado automático al operar en Contable (`contable_any`), reparar ítems (`inventory_repair`) o entrenar (`training_any`).
- [x] **Tienda del Aventurero (`src/hooks/useShop.ts`, `src/components/ShopView.tsx`):** Creación de recompensas reales en tiers calibrados (`50 G`, `110 G`, `220 G`, `450 G`) y canje descontando Oro del Aventurero con historial de veces canjeadas.

### ⚔️ Módulo de Entrenamiento, Builds y Arena Móvil
- [x] **5 Builds Base + 10 Subclases (`src/utils/trainingBuilds.ts`, `src/utils/trainingDomain.ts`, `src/components/SubclassPanel.tsx`, `src/components/BuildPixelEmblem.tsx`):**
  - Clases: `Guerrero`, `Runner`, `Asesino`, `Monje` y `Paladín`, con atributos reales, maestría progresiva, **20 rutinas base** (`11 con_equipo`, `9 cero_equipo` cuerpo/suelo/pared) y **10 subclases** desbloqueables (8 pts de maestría) con **40 rutinas especializadas** (`22 con_equipo`, `18 cero_equipo`).
  - Rutinas personalizadas (`src/components/TrainingRoutineForm.tsx`) y puente directo **"+ A Misiones"**.
- [x] **Catálogo de 125 ejercicios, Marcas (PRs) y Economía semanal (`src/hooks/useTraining.ts`, `src/components/ExerciseHistoryModal.tsx`):**
  - Métricas tipadas (`reps_weight`, `reps_only`, `time`, `distance_time`), comparación en vivo contra sesión previa, historial y récords personales (`PersonalRecord`) con bonus de XP, tope semanal de sesiones completas y detector de fatiga.
- [x] **15 Pruebas de Ascenso A/S (`src/components/RankTrialsPanel.tsx`):**
  - **10 Pruebas Rango A** (una por subclase) y **5 Pruebas Rango S** (una por build), verificables automáticamente por marca o declarables, que otorgan títulos y desbloquean rutinas endgame.
- [x] **Arena Móvil `staging → active` (`src/components/EntrenamientoView.tsx`, `src/components/ExerciseSessionCard.tsx`, `src/utils/trainingAudio.ts`):**
  - Fase de preparación editable + CTA claro `▶ EMPEZAR ENTRENAMIENTO`.
  - Cronómetro general continuo por timestamps reales, **Screen Wake Lock API** (`navigator.wakeLock`) para mantener la pantalla encendida en móviles, **alarmas Web Audio API + vibración** (fin de serie, fin de descanso, cuenta regresiva 3-2-1), parser de prescripciones (`parsePrescriptionDefaults`), temporizador por serie y descanso recomendado automático al cerrar cada serie.

### 🪪 Perfil del Aventurero y Avatar WebP
- [x] **Vista consolidada y Avatar (`src/components/PerfilView.tsx`, `src/hooks/useUserProfile.ts`):**
  - Resumen unificado de Finanzas/Cofres/Deudas, Inventario, Misiones, Tienda y ficha completa de Entrenamiento (Build activa, atributos, perfil de poder, subclases, PRs, títulos y Pruebas de Ascenso).
  - Edición de `display_name` y `bio`, más subida/reemplazo/borrado de foto de perfil con compresión automática en cliente a **WebP (`máx. 512 px`)**, almacenamiento en el bucket **`avatars`** + tabla `user_profiles` (con fallback local Data URL).

---

## 🗄️ Tabla de Persistencia Supabase y Storage

Scripts idempotentes listos en **`supabase/migrations/`**:
- `supabase/migrations/001_liferpg_full_schema_and_rls.sql`
- `supabase/migrations/002_verify_schema_and_rls.sql`

| Dominio | Tabla / Bucket | Columnas clave / Notas | RLS |
| --- | --- | --- | --- |
| Catálogo cofres | `chest_colors` | 17 colores/sprites propios (seed idempotente) | `SELECT` público (`anon, authenticated`) |
| Contable | `chests`, `transactions`, `debts`, `debts_payments` | `user_id default auth.uid()`, FK opcional a `chests`/`debts`, `group_id` | CRUD por `user_id = auth.uid()` |
| Jugador | `player_stats` | `level`, `xp`, `total_xp`, `streak_days`, `adventurer_gold` | CRUD por `user_id = auth.uid()` |
| Inventario | `inventory_items` | `category`, `durability (0-100)`, `replacement_cost`, `uses_count` | CRUD por `user_id = auth.uid()` |
| Misiones | `missions` | `rank`, `recurrence jsonb`, `reminder_time`, `subtasks jsonb`, `auto_trigger` | CRUD por `user_id = auth.uid()` |
| Tienda | `shop_rewards` | `tier`, `cost`, `times_redeemed` | CRUD por `user_id = auth.uid()` |
| Entrenamiento | `training_profiles`, `training_routines`, `training_logs`, `training_personal_records`, `training_trial_completions` | `equipped_subclasses jsonb`, `subclass_sessions jsonb`, `exercises jsonb`, unique keys en `(user_id)` / `(user_id, exercise_id)` / `(user_id, trial_id)` | CRUD por `user_id = auth.uid()` |
| Perfil + Storage | `user_profiles` + Bucket `avatars` (`public = true`) | PK `user_id`, subida bajo ruta `${auth.uid()}/avatar.webp` | Tabla por `user_id = auth.uid()`; Storage lectura pública y escritura restringida a carpeta del usuario |

### ✅ Checklist manual para Supabase en producción
1. Abrir **Supabase Dashboard → SQL Editor**.
2. Pegar y ejecutar completo **`supabase/migrations/001_liferpg_full_schema_and_rls.sql`**.
3. Ejecutar **`supabase/migrations/002_verify_schema_and_rls.sql`** y validar que:
   - Aparecen las **15 tablas** en `public` con `rls_enabled = true` y 4 políticas cada una (`1` de lectura en `chest_colors`).
   - `chest_colors_count` devuelve `17`.
   - El bucket **`avatars`** figura con `public = true`, límite `5242880` bytes y las **4 políticas `avatars_*`** en `storage.objects`.
4. Confirmar en Vercel que las variables `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` apuntan al proyecto correcto y redesplegar.

---

## 🚧 Qué nos falta (Roadmap futuro)

### 🟡 Horizonte 2 — Identidad y Experiencia
- [ ] **Más pixel art propio del usuario:** Integrar nuevos sprites para ítems del inventario, iconos de logros y enemigos.
- [ ] **Sistema de Logros / Trofeos:** Galería desbloqueable por hitos financieros, de constancia y entrenamiento.
- [x] **Pantalla `HOY` accionable + Quick-Add FAB + PWA instalable** (completado en `v1.0.6`, sin push en segundo plano aún).
- [ ] **Resumen semanal los domingos, onboarding con NPC y modo claro opcional.**
- [ ] **Notificaciones Push en segundo plano** (Web Push / VAPID para alertas incluso con la app cerrada).

### 🔴 Horizonte 3 — Magia (Ubicación, Memoria y AR)
- [ ] Mapa interactivo de lugares visitados y recuerdos/fotos geolocalizadas.
- [ ] Códigos QR/NFC en espacios físicos para abrir el inventario filtrado por `location`.

### ⚫ Horizonte 4 — Combate, Exploración y Social
- [ ] **Módulo de Combate físico (inspirado en *Goblin Slayer*):** Bestiario, exploración narrativa y peleas conectadas a las Builds reales y fatiga.
- [ ] **Social y multijugador:** Gastos compartidos, lobbies y minijuegos de mesa.

### 🌐 Infraestructura / Producción
- [ ] Dominio propio + Resend SMTP para correos personalizados en Supabase Auth.

---

## 🗂️ Mapa rápido de archivos clave

- **Entrada, layout, navegación y PWA:** `src/App.tsx`, `src/main.tsx`, `src/context/NavigationContext.tsx`, `src/context/navigationStore.ts`, `src/supabaseClient.ts`, `src/index.css`, `src/vite-env.d.ts`, `src/components/AppFooter.tsx`, `src/components/PWAInstallButton.tsx`, `src/components/OfflineIndicator.tsx`, `vite.config.ts`, `index.html`
- **Audio y utilidades de dominio:** `src/utils/questBalance.ts`, `src/utils/worldVoice.ts`, `src/utils/hoySelectors.ts`, `src/utils/bgmAudio.ts`, `src/utils/trainingAudio.ts`, `src/utils/trainingBuilds.ts`, `src/utils/trainingDomain.ts`
- **Hooks:** `src/hooks/useAuth.ts`, `usePWAInstall.ts`, `useOnlineStatus.ts`, `usePlayerStats.ts`, `useChests.ts`, `useTransactions.ts`, `useDebts.ts`, `useInventory.ts`, `useMissions.ts`, `useMissionReminders.ts`, `useShop.ts`, `useTraining.ts`, `useUserProfile.ts`
- **Vistas y componentes:** `AuthView.tsx`, `Header.tsx`, `Tabs.tsx`, `HoyView.tsx`, `QuickAddFab.tsx`, `XpFeedback.tsx`, `ChestsView.tsx`, `ContableView.tsx`, `DebtsPanel.tsx`, `InventarioView.tsx`, `MisionesView.tsx`, `EntrenamientoView.tsx`, `ExerciseSessionCard.tsx`, `SubclassPanel.tsx`, `RankTrialsPanel.tsx`, `ExerciseHistoryModal.tsx`, `TrainingRoutineForm.tsx`, `BuildPixelEmblem.tsx`, `ShopView.tsx`, `PerfilView.tsx`
- **Migraciones SQL:** `supabase/migrations/001_liferpg_full_schema_and_rls.sql`, `supabase/migrations/002_verify_schema_and_rls.sql`
- **Assets y PWA:** `public/chests/cofre-*.png` (17 sprites pixel art), `public/pwa-192x192.png`, `public/pwa-512x512.png`, `public/pwa-maskable-512x512.png`, `public/apple-touch-icon.png`
