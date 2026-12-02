# ESTADO DEL PROYECTO — LifeRPG (`v1.1.1`)

Documento de contexto técnico y funcional para cualquier IA o colaborador que retome el desarrollo. Complementa a `IDEAS.md`: mientras `IDEAS.md` guarda la visión a largo plazo, **`ESTADO.md` describe dónde estamos parados hoy, qué ya funciona en código y qué falta construir.**

---

## 🧭 Resumen rápido (Dónde estamos)

- **Estado general:** **Horizonte 1 (Núcleo) ✅**, **Estética Neo-Retro Dark World ✅**, **Fases 2–3 (Gremio + Tienda) ✅**, **Módulo completo de Entrenamiento ✅**, **Perfil con Avatar WebP ✅**, **Fase 0 (`HOY` + Quick-Add + PWA) ✅**, **Fase 1 (Mapa Vivo `8×8` + Viaje + Bitácora) ✅**, **Fase 2A (Motor puro de Combate, Vitalidad, Tablón y Drops) ✅**, y **Fase 1.5 (Selector de modo Gestión vs. Aventura, Menú de Sistema, Quick-Add ampliado con Mochila/Historial, `storage_location` en inventario y catálogo de topología Nivel 2) ✅**.
- **Navegación actual:** **8 pestañas implementadas** (`HOY`, `MAPA`, `CONTABLE`, `INVENTARIO`, `MISIONES`, `ENTRENAMIENTO`, `TIENDA`, `PERFIL`) + `React.lazy` code-splitting en `MapaView`, `EntrenamientoView` y `PerfilView` + **dos modos de HUD** (`gestion` vs `aventura`) + **Menú de Sistema (`SystemMenu.tsx`)** + **Quick-Add FAB global** + **footer de versión en producción**.
- **Stack actual:** React 19 + TypeScript estricto (`erasableSyntaxOnly` + `verbatimModuleSyntax` + `noUnusedLocals`) + Vite 8 + `vite-plugin-pwa` + Tailwind CSS v4 + Oxlint (`npm run lint`) + Supabase JS.
- **Persistencia:** Dual automática (**Supabase real** o **mock en `localStorage`** vía `src/supabaseClient.ts` y fallbacks por hook).

---

## 🎮 Modos de Uso (`gestion` vs. `aventura`) — Fase 1.5 (`v1.1.1`)

- **Persistencia local:** `localStorage` bajo la clave `liferpg_usage_mode_v1` (`src/context/usageModeStore.ts` + `UsageModeContext.tsx`).
- **Selector inicial (`UsageModeWelcomeModal.tsx`):** aparece una sola vez si no existe preferencia previa (puede saltarse; el valor por defecto es `gestion`). Cambiable en caliente desde `Menú de Sistema → Ajustes` sin recargar la página.
- **Modo `gestion` (por defecto):** mantiene intacta la experiencia completa de tablero: barra superior fija con enlaces de navegación, `<Header />` financiero/RPG y `<Tabs />` con las 8 pestañas visibles.
- **Modo `aventura`:**
  - **Pantalla inicial elegida: `MAPA`** (`NavigationProvider` arranca en `"mapa"` al entrar o al activar `aventura`), porque en este modo el mapa `8×8` funciona como hub físico principal desde el que el jugador viaja y consulta contexto sin distracciones de gestión.
  - **HUD minimalista:** oculta `<Header />`, `<Tabs />` y la barra `<nav>` superior, mostrando únicamente logo `LIFERPG`, `LV`, `XP`, `Oro`, `Racha`, indicadores de red/PWA, botón del **Menú de Sistema** y el **Quick-Add FAB** flotante.
  - **Acceso a módulos existentes:** dentro de `SystemMenu.tsx` se habilita un bloque compacto de acceso directo a las 8 pestañas para no perder ninguna funcionalidad mientras no exista Nivel 2.
- **Menú de Sistema (`SystemMenu.tsx`):** botón fijo en la **esquina superior derecha del `<header>`** (siempre visible en ambos modos; evita colisionar con `QuickAddFab` en `bottom-6 right-6` y con el HUD sticky de la Arena en `EntrenamientoView`), accesible por teclado (`Escape` para cerrar y *focus trap* con `Tab`), con **Bitácora del mundo**, **Perfil**, **Ajustes** (cambio de modo en caliente, BGM on/off, preferencia de equipamiento de entreno, cierre de sesión) y **Versión** (`__APP_VERSION__`, `__BUILD_TIME__`, `__COMMIT_HASH__`).

### ⚡ Quick-Add FAB Ampliado (`QuickAddFab.tsx`)
Además de las 4 acciones previas (**Registrar gasto**, **Registrar ingreso**, **Completar misión**, **Entrenar ahora**), incorpora:
- **Mochila rápida (`backpack`):** lista ítems de `inventory_items` filtrados por `storage_location === "mochila"` con su durabilidad actual y acción directa `USAR (-10%)` sin salir de la pantalla activa.
- **Historial corto (`history`):** muestra las últimas 5 transacciones (descripción, fecha, cofre y monto) más un botón directo `"VER TODO EN CONTABLE →"`.
- Se oculta automáticamente durante la Arena de Entrenamiento o cuando hay otro modal abierto.

### 🎒 Separación Mochila vs. Almacén (`storage_location`)
- Nueva columna `storage_location TEXT NOT NULL DEFAULT 'mochila'` (`'mochila' | 'almacen'`) en `inventory_items` con constraint `inventory_items_storage_location_check` e índice `(user_id, storage_location)`.
- **`mochila`:** objetos de uso diario visibles desde el **Quick-Add FAB** y en `InventarioView`.
- **`almacen`:** equipamiento o reservas guardadas en el hogar (base para el Almacén físico del **Hogar en Nivel 2**).
- `InventoryForm.tsx` permite elegir destino al crear/editar (default `mochila`), e `InventarioView.tsx` incluye filtro segmentado **Todo / Mochila / Almacén** (default `Todo`).

---

## 🗺️ Topología del Mundo y Contrato Preparado para Nivel 2

> **Nota de producto:** El rediseño completo a Nivel 2 (sitios físicos navegables con interiores propios) **espera datos de uso real del modo `aventura`** antes de construirse. Por ahora solo está reservado el contrato de rutas y el catálogo puro en `src/utils/worldSites.ts` y `src/context/navigationStore.ts` (los sitios reservados resuelven de forma segura a `"mapa"` mientras tanto; en dev se muestra un bloque `TODO` informativo dentro de `MapaView.tsx`).

| `NavRouteId` (reservado) | Nombre | Tipo (`WorldSiteCategory`) | Sprite (`sprite_key`) | Agruparía en Nivel 2 | Estado |
| --- | --- | --- | --- | --- | --- |
| `hogar` | Hogar | `hogar` | `loc-hogar` | `inventario` (almacén), actividades cozy, ajustes hogar | pendiente Nivel 2 |
| `banco` | Banco | `banco` | `loc-trabajo` | `contable` (cofres, deudas, historial completo) | pendiente Nivel 2 |
| `mercado` | Mercado | `mercado` | `loc-cafeteria` | `tienda` (canje de recompensas y mercado) | pendiente Nivel 2 |
| `gremio` | Gremio | `gremio` | `loc-trabajo` | `misiones` + Tablón del Gremio (combate) | pendiente Nivel 2 |
| `gimnasio` | Gimnasio | `gimnasio` | `loc-gimnasio` | `entrenamiento` (con equipo / récords) | pendiente Nivel 2 |
| `parque` | Parque | `parque` | `loc-parque` | `entrenamiento` (cero equipo / aire libre) | pendiente Nivel 2 |
| `trabajo` | Trabajo | `trabajo` | `loc-trabajo` | Por definir en Nivel 2 | pendiente Nivel 2 |
| `cafeteria` | Cafetería | `cafeteria` | `loc-cafeteria` | Por definir en Nivel 2 | pendiente Nivel 2 |

---

## ⚠️ Reglas de oro y convenciones que NO deben romperse

1. **Sprites propios (`/public/chests/` y `/public/locations/`):** mantener intactos los 17 cofres con `imageRendering: "pixelated"` y los sprites pixel art de localidades (`96×96`) y avatar (`48×48`).
2. **Estética Neo-Retro Dark World:** tokens en `src/index.css` (`surface-container-lowest`, `primary: #ffe285`, `secondary: #5de6ff`, `tertiary: #e9dfff`, `error`), tipografías `Space Mono`, `Press Start 2P`, `Geist`, cero pills estáticos en metadatos.
3. **Reglas estrictas de TypeScript y Oxlint:**
   - `import type` obligatorio para tipos.
   - Sin `enum` ni parameter properties.
   - Nunca nombrar funciones no-hook empezando con `use*`.
   - Mantener lógica pura de combate en `src/utils/combat/` sin React, sin Supabase y sin `Date.now()` interno.
   - Nunca disparar `setState` síncrono dentro de `useEffect`.

---

## ✅ Qué tenemos YA hecho (Módulos anteriores)

### ⚔️ Fase 2A — Motor de Combate, Vitalidad y Tablón del Gremio (`v1.1.0`)
- **Motor puro (`src/utils/combat/`):** `monstersCatalog.ts` (5 monstruos base), `rankScaling.ts` (`E`..`S`), `tactics.ts` (5 tácticas), `vitalityModel.ts` (pool semanal `100`, recuperación `+15/día`), `fatigueModel.ts`, `damageResolver.ts`, `roundPlanner.ts`, `lootResolver.ts` (drops + pity cada 10 victorias), `guildBoard.ts`, `combatSelectors.ts`.
- **Hooks:** `usePlayerVitality.ts`, `useGuildMissions.ts`, `useInventoryMaterials.ts`, `useCombatSession.ts`.
- **UI Tablón mínimo:** `GuildBoardModal.tsx` accesible desde `MapaView` y resumen en `HoyView`.

### 🗺️ Fase 1 + Fase 0 + Horizonte 1 (Completados y Estables)
- `HoyView`, `QuickAddFab`, `PWA` instalable, `MapaView`, `WorldMap`, `WorldDialogueBox`, `WorldLogModal`, `ContableView`, `ChestsView`, `DebtsPanel`, `InventarioView`, `MisionesView`, `EntrenamientoView`, `ShopView`, `PerfilView`.
- **Micro-ajuste visual mapa (`v1.1.1`):** claro `8×8` enmarcado por bosque pixel art SVG en dos capas (`WorldForest.tsx`), halo radial central y bases elípticas de terreno bajo cada localidad (`LocationBase.tsx`).

---

## 🗄️ Migraciones Supabase (`supabase/migrations/`)

1. `001_liferpg_full_schema_and_rls.sql` + `002_verify_schema_and_rls.sql`: núcleo Horizonte 1 + Storage `avatars`.
2. `003_map_locations_and_world_state.sql` + `004_verify_map_schema.sql`: `map_locations`, `location_tiles`, `player_world_state`, `world_log`.
3. `005_combat_vitality_and_guild_missions.sql` + `006_verify_combat_schema.sql`: `player_vitality`, `monsters`, `guild_missions`, `inventory_materials`, `combat_logs`, `material_pity`.
4. **`007_inventory_storage_location.sql` + `008_verify_inventory_storage.sql` (v1.1.1):**
   - Añade `inventory_items.storage_location` (`'mochila' | 'almacen'`, default `'mochila'`), constraint `inventory_items_storage_location_check` e índice `idx_inventory_items_user_storage_location`.
   - `008` verifica columna, check constraint, índice y políticas RLS de `inventory_items`.

---

## 🚧 Qué sigue

- **Fase 2B (Arena Visual de Combate):** UI interactiva de combate consumiendo `useCombatSession.preparedSummary`, selector de táctica por ronda, cronómetro/reps con alarmas, sprites de monstruos, SFX y uso de `inventory_materials`.
- **Nivel 2 (Mundo físico navegable, tras validar uso del modo Aventura):** implementar rutas de `WORLD_SITES_CATALOG` (`hogar`, `banco`, `mercado`, `gremio`, `gimnasio`, `parque`, `trabajo`, `cafeteria`) con vistas propias e integración con el mapa.
