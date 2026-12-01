-- ============================================================================
-- LifeRPG v1.1.1 — Fase 1.5: Separación Mochila vs. Almacén en inventario
-- Migración idempotente para Supabase SQL Editor / CLI
-- ============================================================================

alter table public.inventory_items
  add column if not exists storage_location text not null default 'mochila';

update public.inventory_items
  set storage_location = 'mochila'
  where storage_location is null
     or storage_location not in ('mochila', 'almacen');

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'inventory_items_storage_location_check'
      and conrelid = 'public.inventory_items'::regclass
  ) then
    alter table public.inventory_items
      add constraint inventory_items_storage_location_check
      check (storage_location in ('mochila', 'almacen'));
  end if;
end $$;

create index if not exists idx_inventory_items_user_storage_location
  on public.inventory_items (user_id, storage_location);
