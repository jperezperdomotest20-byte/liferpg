# ESTADO DEL PROYECTO — LifeRPG (`v1.1.0`)

Documento de contexto técnico y funcional para cualquier IA o colaborador que retome el desarrollo. Complementa a `IDEAS.md`: mientras `IDEAS.md` guarda la visión a largo plazo, **`ESTADO.md` describe dónde estamos parados hoy, qué ya funciona en código y qué falta construir.**

---

## 🧭 Resumen rápido (Dónde estamos)

- **Estado general:** **Horizonte 1 (Núcleo) completado ✅**, **Estética Neo-Retro Dark World integrada ✅**, **Fases 2–3 de Aventura (Gremio + Tienda) implementadas ✅**, **Módulo completo de Entrenamiento (Builds, Subclases, Pruebas A/S, Arena Móvil) implementado ✅**, **Perfil con Avatar WebP ✅**, **Fase 0 (`HOY` + Quick-Add + PWA) ✅**, **Fase 1 (Mapa Vivo `8×8` + Viaje + Bitácora) ✅**, y **Fase 2A (Motor puro de Combate, Vitalidad Semanal, Tablón del Gremio, Tácticas, Drops con Pity y Penalizaciones) implementada ✅**.
- **Navegación actual:** **8 pestañas** (`HOY`, `MAPA`, `CONTABLE`, `INVENTARIO`, `MISIONES`, `ENTRENAMIENTO`, `TIENDA`, `PERFIL`) + `React.lazy` code-splitting en `MapaView`, `EntrenamientoView` y `PerfilView` + barra superior fija + **Quick-Add FAB global** + **footer de versión en producción**.
- **Stack actual:** React 19 + TypeScript estricto (`erasableSyntaxOnly` + `verbatimModuleSyntax` + `noUnusedLocals`) + Vite 8 + `vite-plugin-pwa` + Tailwind CSS v4 + Oxlint (`npm run lint`) + Supabase JS.
- **Persistencia:** Dual automática (**Supabase real** o **mock en `localStorage`** vía `src/supabaseClient.ts` y fallbacks por hook).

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

## ✅ Qué tenemos YA hecho

### ⚔️ Fase 2A — Motor de Combate, Vitalidad y Tablón del Gremio (`v1.1.0`)
- **Motor puro sin efectos secundarios (`src/utils/combat/`):**
  - `monstersCatalog.ts`: 5 monstruos base (fuente única compartida cliente/SQL).
  - `rankScaling.ts`: escalado puro por **rango de misión** (`E`..`S`), independiente de la build del jugador.
  - `tactics.ts`: 5 tácticas (`brute`, `speed`, `endurance`, `tactical`, `defensive`) con counter de debilidad (~20% menos exigencia física y +15% daño).
  - `vitalityModel.ts`: pool semanal (`max_vitality = 100`), recuperación diaria fija (`daily_recovery = 15`), déficit acumulable (hasta +30 fatiga inicial y daño al 70%), tope duro a `< min_vitality_to_fight` (`20`) / `0`, coste por victoria (`8..26`), penalización extra por fallo (`+10` vitalidad) y abandono voluntario sin daño real (`0`).
  - `fatigueModel.ts` & `damageResolver.ts`: vitalidad de sesión (`0..100`), fatiga por reps fallidas / descanso insuficiente / ritmo lento, interrupciones tácticas y guardia defensiva.
  - `roundPlanner.ts`: encuentro dividido en bloques de `2–3` rondas con pausas narrativas y **puzzle de secuencia para jefes** (`buildBossSequencePuzzle` / `evaluateBossPuzzle`).
  - `lootResolver.ts`: drops híbridos (material principal determinista ±20%, `20%` secundario, `5%` raro y **pity system** garantizado tras `10` victorias sin raro).
  - `guildBoard.ts`: generación diaria de `3–5` contratos ponderados (`E/D 50%`, `C/B 35%`, `A/S 15%`), expiración a los `3 días` si no se aceptan, sin duplicar `monster_key + rank` activos.
  - `combatSelectors.ts`: selector puro `buildCombatViewModel` listo para la UI de Fase 2B.
- **Hooks de orquestación (`src/hooks/`):**
  - `usePlayerVitality.ts`, `useGuildMissions.ts`, `useInventoryMaterials.ts`, `useCombatSession.ts` (estados `idle | staging | active | paused | resolved`, persistencia en `combat_logs` y `player_world_state.active_encounter_id`).
- **Tablón mínimo y Code-Splitting:**
  - `GuildBoardModal.tsx` accesible desde `MapaView` (botón `TABLÓN DEL GREMIO`) y desde el bloque resumen en `HoyView`, dejando el encuentro preparado en `active_encounter_id` con aviso de Fase 2B.
  - `App.tsx`: `React.lazy` + `<Suspense>` en `MapaView`, `EntrenamientoView` y `PerfilView`.

#### 📊 Catálogo base de Monstruos y Escalado por Rango
| Key | Nombre | Localidad | HP / FUE / VEL / DEF | Perfil físico | Debilidad |
| --- | --- | --- | --- | --- | --- |
| `polvo_sedentario` | Espectro de Sofá | `hogar` | `90 / 11 / 6 / 7` | `mixed` | `speed` |
| `golem_hierro` | Gólem de Hierro Frío | `gimnasio` | `145 / 19 / 6 / 15` | `explosive` | `tactical` |
| `ciervo_bruma` | Ciervo de Bruma | `parque` | `115 / 13 / 15 / 8` | `endurance` | `endurance` |
| `escriba_burocracia` | Escriba del Plazo | `trabajo` | `110 / 14 / 10 / 12` | `mixed` | `brute` |
| `sirena_cafeina` | Autómata de Vigilia | `cafeteria` | `95 / 12 / 13 / 9` | `explosive` | `defensive` |

**Fórmula de escalado (`rankScaling.ts`):**
- **Rango E / D:** 1 monstruo tier `low` (`0.85×` HP/FUE/DEF, `0.90×` VEL), ajuste fino `0.90×` (E) / `1.00×` (D). Coste vitalidad: `8` (E) / `10` (D).
- **Rango C / B:** 2–3 monstruos tier `low` + 1 tier `medium` (`1.25×` HP, `1.20×` FUE/DEF, `1.10×` VEL), ajuste fino `1.00×` (C) / `1.12×` (B). Coste vitalidad: `14` (C) / `18` (B).
- **Rango A / S:** 2–3 monstruos tier `medium` + 1 tier `high` (`1.65×` HP, `1.55×` FUE, `1.25×` VEL, `1.50×` DEF), ajuste fino `1.05×` (A) / `1.22×` (S, último enemigo marcado como jefe). Coste vitalidad: `22` (A) / `26` (S).

### 🗺️ Fase 1 + Fase 0 + Horizonte 1 (Completados y Estables)
- `HoyView`, `QuickAddFab`, `PWA` instalable, `MapaView`, `WorldMap`, `WorldDialogueBox`, `WorldLogModal`, `ContableView`, `ChestsView`, `DebtsPanel`, `InventarioView`, `MisionesView`, `EntrenamientoView`, `ShopView`, `PerfilView`.

---

## 🗄️ Migraciones Supabase (`supabase/migrations/`)

1. `001_liferpg_full_schema_and_rls.sql` + `002_verify_schema_and_rls.sql`: núcleo Horizonte 1 + Storage `avatars`.
2. `003_map_locations_and_world_state.sql` + `004_verify_map_schema.sql`: `map_locations`, `location_tiles`, `player_world_state`, `world_log`.
3. **`005_combat_vitality_and_guild_missions.sql` + `006_verify_combat_schema.sql` (v1.1.0):**
   - Tablas: `player_vitality`, `monsters` (catálogo público `SELECT` + seed de 5 monstruos), `guild_missions`, `inventory_materials`, `combat_logs`, `material_pity`.
   - Extiende `world_log_event_type_check` con los 9 eventos de combate, gremio, materiales y vitalidad.
   - RLS `user_id = auth.uid()` en todas las tablas de usuario.

---

## 🚧 Qué sigue — Fase 2B (Arena Visual de Combate)

- **Pendiente para Fase 2B:**
  - Pantalla visual de encuentro interactivo consumiendo `useCombatSession.preparedSummary` (`CombatViewModel`), selector de táctica por ronda, cronómetro/contador de reps y descanso con alarmas/Wake Lock, sprites de monstruos y SFX de combate.
  - Visualización de `inventory_materials` y crafting/mejora en inventario/tienda.
  - Jefes variantes dedicados y encuentros ligados a `location_tiles`.
