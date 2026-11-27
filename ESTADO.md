# ESTADO DEL PROYECTO — LifeRPG

Documento de contexto técnico y funcional para cualquier IA o colaborador que retome el desarrollo. Complementa a `IDEAS.md`: mientras `IDEAS.md` guarda la visión a largo plazo, **`ESTADO.md` describe dónde estamos parados hoy, qué ya funciona en código y qué falta construir.**

---

## 🧭 Resumen rápido (Dónde estamos)

- **Estado general:** **Horizonte 1 (Núcleo) completado ✅**, **Estética Neo-Retro Dark World integrada ✅**, y **Fases 2–3 de Aventura (Gremio de Misiones calibrado + Tienda del Aventurero) implementadas ✅**.
- **Stack actual:** React 19 + TypeScript (`~6.0`, `erasableSyntaxOnly` + `verbatimModuleSyntax` + `noUnusedLocals`) + Vite 8 + Tailwind CSS v4 (`@tailwindcss/vite`) + Oxlint (`npm run lint`) + Supabase JS (`@supabase/supabase-js`).
- **Persistencia:** Funciona tanto con **Supabase real** (si existen `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`) como en **modo local automático** mediante mock/fallback en `localStorage` (`src/supabaseClient.ts` + fallbacks por hook).

---

## ⚠️ Reglas de oro y convenciones que NO deben romperse

1. **Sprites propios de cofres (`/public/chests/cofre-*.png`):**
   - Fueron creados a mano por el usuario (17 colores). **NO reemplazarlos ni eliminarlos**, y mantener siempre `imageRendering: "pixelated"` al renderizarlos. A futuro el usuario agregará más pixel art propio como assets.
2. **Estética Neo-Retro Dark World:**
   - Inspirada en *Undertale* / *Deltarune* con acabados modernos (CRT scanlines sutiles, glows suaves, tipografías `Space Mono`, `Press Start 2P` y `Geist`, tokens de color en `src/index.css` como `surface-container-lowest`, `primary: #ffe285`, `secondary: #5de6ff`, `tertiary: #e9dfff`).
3. **Reglas estrictas de TypeScript y Oxlint:**
   - Usar `import type` para tipos (`verbatimModuleSyntax: true`).
   - No usar `enum` ni parameter properties (`erasableSyntaxOnly: true`).
   - **Nunca nombrar funciones no-hook empezando con `use*`** (ej. usar `recordItemUse`, nunca `useItem`), porque `oxlint` aplica `react/rules-of-hooks`.
   - No actualizar `.current` de refs directamente durante el render (`react(refs)`).
4. **Economía sin recompensas arbitrarias:**
   - Las misiones no aceptan XP/Oro manual libre: usan rangos calibrados `E → S` y la tienda usa tiers calibrados (`src/utils/questBalance.ts`).

---

## ✅ Qué tenemos YA hecho

### 🎨 Identidad visual y Shell
- [x] **Login Neo-Retro (`src/components/AuthView.tsx`):** Portal de acceso con estilo Dark World, corazón SOUL pixelado, scanlines y soporte tanto para Supabase Auth como para sesión demo local.
- [x] **HUD superior y Dashboard (`src/App.tsx`, `src/components/Header.tsx`, `src/components/Tabs.tsx`):** Barra fija con emblema SOUL, nivel, XP actual/siguiente, racha diaria, oro disponible, navegación de 4 pestañas (`CONTABLE`, `INVENTARIO`, `MISIONES`, `TIENDA`) y toggle visual de `BGM: ON/OFF` (pendiente conectar audio real).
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
- [x] **Gremio de Misiones calibrado (`src/utils/questBalance.ts`, `src/hooks/useMissions.ts`, `src/components/MisionesView.tsx`, `src/components/MissionForm.tsx`):**
  - **Rangos calibrados `E, D, C, B, A, S`** con XP y Oro fijos según esfuerzo, más multiplicador por racha de rutina (`+10%` XP cada 3 seguidas, tope `+50%`) y reparto `20% pasos / 80% cierre` en misiones multipaso.
  - **Recurrencia tipo alarma:** `once`, `daily`, `weekdays` (D-L-M-X-J-V-S), `interval` (cada N días) y `monthly_day`, más hora recordatorio opcional (`reminder_time`).
  - **Anti-farmeo y vistas automáticas:** Separa sin botón de reset manual en `PARA HOY`, `PRÓXIMAS` (bloqueadas hasta su día), `POSADA` (pausadas con `is_paused` sin romper racha) y `COMPLETADAS`.
  - **Subtareas interactivas + Plantillas + Auto-triggers:** Checkboxes con avance real y autocompletado automático al registrar en Contable (`contable_any`) o reparar ítems (`inventory_repair`).
- [x] **Tienda del Aventurero (`src/hooks/useShop.ts`, `src/components/ShopView.tsx`):** Creación de recompensas reales en tiers calibrados (`50 G`, `110 G`, `220 G`, `450 G`) y canje descontando Oro del Aventurero con historial de veces canjeadas.

---

## 🚧 Qué nos falta (Roadmap actualizado)

### 🔧 Pendiente técnico inmediato (Base de datos real y pulido)
- [ ] **Esquema SQL / Migraciones reales de Supabase:** Si el usuario conecta un proyecto Supabase nuevo en producción, documentar o crear el SQL para las tablas `player_stats`, `missions` (incluyendo columnas `rank`, `recurrence` jsonb, `reminder_time`, `subtasks` jsonb, `routine_streak`, `last_completed_date`, `is_paused`, `auto_trigger`), `shop_rewards` y `inventory_items` + políticas RLS. *(Hoy, si esas tablas faltan en Supabase, los hooks caen silenciosamente al fallback de `localStorage`.)*
- [ ] **Limpiar warnings preexistentes de Oxlint:** Hay 3 warnings de `react(set-state-in-effect)` en `useChests.ts`, `useTransactions.ts` y `useDebts.ts` (0 errores).
- [ ] **Conectar el botón `BGM: ON/OFF` a audio real:** Actualmente cambia el estado visual en `App.tsx`, pero falta un motor Web Audio / chiptune 8-bit real para música y efectos al ganar XP, subir de nivel o canjear en tienda.
- [ ] **Notificaciones / recordatorios reales para `reminder_time`:** Actualmente `reminder_time` ordena y etiqueta las misiones del día, pero todavía no dispara alertas locales/push a la hora programada.

### 🟡 Horizonte 2 — Identidad y Experiencia
- [ ] **Audio 8-bit (Web Audio API):** Efectos retro al completar misión, subir de nivel, abrir/crear cofre o comprar en la tienda + BGM opcional.
- [ ] **Más pixel art propio del usuario:** Integrar nuevos sprites creados por el usuario para ítems del inventario, iconos de logros y enemigos, reemplazando emojis e iconos genéricos.
- [ ] **Sistema de Logros / Trofeos:** Galería desbloqueable por hitos reales (primer cofre, primera deuda saldada, racha de 7/30 días, 10 reparaciones).
- [ ] **Vistas de resumen y fricción cero:** Vista "Resumen del día" al abrir, "Resumen semanal" los domingos, modo rápido de gasto, onboarding con NPC y modo claro opcional.
- [ ] **PWA instalable + Notificaciones Push.**

### 🔴 Horizonte 3 — Magia (Ubicación, Memoria y AR)
- [ ] Mapa interactivo de lugares visitados y recuerdos/fotos geolocalizadas.
- [ ] Recordatorios por ubicación ("acá compraste X").
- [ ] Códigos QR/NFC en cajones y espacios físicos para abrir el inventario filtrado por ubicación (`location`).

### ⚫ Horizonte 4 — Combate, Exploración y Social
- [ ] **Módulo de Combate físico (inspirado en *Goblin Slayer*):** Bestiario, misiones que disparan exploración + peleas por rondas con cronómetro obligatorio (reps/tiempo), daño binario y sistema de fatiga al día siguiente (ver decisiones ya tomadas en `IDEAS.md`).
- [ ] **Social y multijugador:** Gastos compartidos (pareja/familia), salas/lobbies y minijuegos de mesa para reuniones.

### 🌐 Infraestructura / Producción (de `IDEAS.md`)
- [ ] Dominio propio + Resend SMTP para correos personalizados en Supabase Auth + despliegue final.

---

## 🗂️ Mapa rápido de archivos clave

- **Entrada y estado global:** `src/App.tsx`, `src/supabaseClient.ts`, `src/index.css`
- **Balance RPG y recurrencias:** `src/utils/questBalance.ts`
- **Hooks de dominio:** `src/hooks/useAuth.ts`, `usePlayerStats.ts`, `useChests.ts`, `useTransactions.ts`, `useDebts.ts`, `useInventory.ts`, `useMissions.ts`, `useShop.ts`
- **Vistas y formularios:** `src/components/AuthView.tsx`, `Header.tsx`, `Tabs.tsx`, `XpFeedback.tsx`, `ChestsView.tsx`, `ContableView.tsx`, `DebtsPanel.tsx`, `InventarioView.tsx`, `MisionesView.tsx`, `ShopView.tsx` (+ sus `*Form.tsx`)
- **Assets propios:** `public/chests/cofre-*.png` (17 sprites pixel art)
