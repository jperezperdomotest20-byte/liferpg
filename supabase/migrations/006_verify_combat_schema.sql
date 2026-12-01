-- ============================================================================
-- LifeRPG v1.1.0 — Verificación de esquema, RLS y seed de Fase 2A (Combate)
-- Ejecutar después de 005_combat_vitality_and_guild_missions.sql
-- ============================================================================

-- 1. Verificar existencia de las 6 tablas, RLS activo y conteo de políticas
select
  t.tablename as table_name,
  t.rowsecurity as rls_enabled,
  count(p.policyname) as policy_count
from pg_tables t
left join pg_policies p
  on p.schemaname = t.schemaname
 and p.tablename = t.tablename
where t.schemaname = 'public'
  and t.tablename in (
    'player_vitality',
    'monsters',
    'guild_missions',
    'inventory_materials',
    'combat_logs',
    'material_pity'
  )
group by t.tablename, t.rowsecurity
order by t.tablename;

-- 2. Verificar seed de los 5 monstruos base
select
  key,
  name,
  location_type,
  base_hp,
  base_strength,
  base_speed,
  base_defense,
  physical_profile,
  weakness_tactic,
  is_boss
from public.monsters
order by location_type, key;

-- 3. Verificar índices de guild_missions, combat_logs e inventory_materials
select
  tablename,
  indexname,
  indexdef
from pg_indexes
where schemaname = 'public'
  and tablename in (
    'player_vitality',
    'monsters',
    'guild_missions',
    'inventory_materials',
    'combat_logs',
    'material_pity'
  )
order by tablename, indexname;

-- 4. Verificar trigger updated_at en player_vitality y constraint de world_log
select
  event_object_table as table_name,
  trigger_name,
  event_manipulation
from information_schema.triggers
where trigger_schema = 'public'
  and event_object_table = 'player_vitality';

select
  conname,
  pg_get_constraintdef(oid) as definition
from pg_constraint
where conrelid = 'public.world_log'::regclass
  and contype = 'c';
