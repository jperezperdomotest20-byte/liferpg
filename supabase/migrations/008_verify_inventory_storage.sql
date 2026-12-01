-- ============================================================================
-- LifeRPG v1.1.1 — Verificación de storage_location en inventory_items
-- Ejecutar después de 007_inventory_storage_location.sql
-- ============================================================================

-- 1. Verificar columna y valor por defecto
select
  column_name,
  data_type,
  is_nullable,
  column_default
from information_schema.columns
where table_schema = 'public'
  and table_name = 'inventory_items'
  and column_name = 'storage_location';

-- 2. Verificar constraint CHECK en storage_location
select
  conname,
  pg_get_constraintdef(oid) as definition
from pg_constraint
where conrelid = 'public.inventory_items'::regclass
  and conname = 'inventory_items_storage_location_check';

-- 3. Verificar índice (user_id, storage_location)
select
  tablename,
  indexname,
  indexdef
from pg_indexes
where schemaname = 'public'
  and tablename = 'inventory_items'
  and indexname = 'idx_inventory_items_user_storage_location';

-- 4. Verificar RLS vigente en inventory_items
select
  t.tablename as table_name,
  t.rowsecurity as rls_enabled,
  count(p.policyname) as policy_count
from pg_tables t
left join pg_policies p
  on p.schemaname = t.schemaname
 and p.tablename = t.tablename
where t.schemaname = 'public'
  and t.tablename = 'inventory_items'
group by t.tablename, t.rowsecurity;
