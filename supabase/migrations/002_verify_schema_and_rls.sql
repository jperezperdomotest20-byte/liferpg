-- ============================================================================
-- LifeRPG — Consultas de verificación de esquema, columnas, RLS y Storage
-- Ejecutar después de 001_liferpg_full_schema_and_rls.sql en Supabase SQL Editor
-- ============================================================================

-- 1. Verificar existencia de las 15 tablas y estado de RLS activo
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
    'chest_colors',
    'chests',
    'transactions',
    'debts',
    'debts_payments',
    'player_stats',
    'inventory_items',
    'missions',
    'shop_rewards',
    'training_profiles',
    'training_routines',
    'training_logs',
    'training_personal_records',
    'training_trial_completions',
    'user_profiles'
  )
group by t.tablename, t.rowsecurity
order by t.tablename;

-- 2. Verificar columnas críticas (jsonb, defaults y claves)
select
  table_name,
  column_name,
  data_type,
  is_nullable,
  column_default
from information_schema.columns
where table_schema = 'public'
  and table_name in (
    'chests',
    'transactions',
    'debts',
    'debts_payments',
    'player_stats',
    'inventory_items',
    'missions',
    'shop_rewards',
    'training_profiles',
    'training_routines',
    'training_logs',
    'training_personal_records',
    'training_trial_completions',
    'user_profiles'
  )
order by table_name, ordinal_position;

-- 3. Verificar catálogo de 17 colores de cofres
select count(*) as chest_colors_count from public.chest_colors;

-- 4. Verificar bucket 'avatars' y políticas en storage.objects
select
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
from storage.buckets
where id = 'avatars';

select
  policyname,
  cmd,
  roles
from pg_policies
where schemaname = 'storage'
  and tablename = 'objects'
  and policyname like 'avatars_%'
order by policyname;
