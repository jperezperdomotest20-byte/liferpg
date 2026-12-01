-- ============================================================================
-- LifeRPG v1.0.7 — Verificación de esquema y RLS para Fase 1 (Mapa Vivo)
-- Ejecutar después de 003_map_locations_and_world_state.sql en Supabase SQL Editor
-- ============================================================================

-- 1. Verificar existencia de las 4 tablas nuevas, RLS activo y 4 políticas cada una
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
    'map_locations',
    'location_tiles',
    'player_world_state',
    'world_log'
  )
group by t.tablename, t.rowsecurity
order by t.tablename;

-- 2. Verificar columnas y defaults de las 4 tablas
select
  table_name,
  column_name,
  data_type,
  is_nullable,
  column_default
from information_schema.columns
where table_schema = 'public'
  and table_name in (
    'map_locations',
    'location_tiles',
    'player_world_state',
    'world_log'
  )
order by table_name, ordinal_position;

-- 3. Verificar índices de Mapa Vivo y Bitácora
select
  tablename,
  indexname,
  indexdef
from pg_indexes
where schemaname = 'public'
  and tablename in (
    'map_locations',
    'location_tiles',
    'player_world_state',
    'world_log'
  )
order by tablename, indexname;

-- 4. Verificar triggers de updated_at
select
  event_object_table as table_name,
  trigger_name,
  event_manipulation
from information_schema.triggers
where trigger_schema = 'public'
  and event_object_table in (
    'map_locations',
    'location_tiles',
    'player_world_state'
  )
order by event_object_table, trigger_name;
