-- ============================================================================
-- LifeRPG v1.0.7 — Fase 1: Mapa Vivo, Localidades, Estado del Mundo y Bitácora
-- Migración idempotente para Supabase SQL Editor / CLI
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- Función auxiliar idempotente para updated_at
-- ----------------------------------------------------------------------------
create or replace function public.liferpg_set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 1. Localidades reales del jugador (map_locations)
-- ----------------------------------------------------------------------------
create table if not exists public.map_locations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  location_type text not null check (
    location_type in ('hogar', 'gimnasio', 'parque', 'trabajo', 'cafeteria', 'custom')
  ),
  grid_x integer not null check (grid_x >= 0 and grid_x <= 7),
  grid_y integer not null check (grid_y >= 0 and grid_y <= 7),
  sprite_key text not null default 'loc-hogar',
  description text null,
  is_discovered boolean not null default true,
  visits_count integer not null default 0 check (visits_count >= 0),
  last_visited_at timestamptz null,
  deleted_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.map_locations
  add column if not exists user_id uuid default auth.uid(),
  add column if not exists name text not null default 'Nueva localidad',
  add column if not exists location_type text not null default 'custom',
  add column if not exists grid_x integer not null default 0,
  add column if not exists grid_y integer not null default 0,
  add column if not exists sprite_key text not null default 'loc-hogar',
  add column if not exists description text null,
  add column if not exists is_discovered boolean not null default true,
  add column if not exists visits_count integer not null default 0,
  add column if not exists last_visited_at timestamptz null,
  add column if not exists deleted_at timestamptz null,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

alter table public.map_locations alter column user_id set default auth.uid();

create index if not exists idx_map_locations_user_active
  on public.map_locations (user_id, deleted_at);

create unique index if not exists idx_map_locations_unique_active_tile
  on public.map_locations (user_id, grid_x, grid_y)
  where deleted_at is null;

drop trigger if exists trg_map_locations_updated_at on public.map_locations;
create trigger trg_map_locations_updated_at
  before update on public.map_locations
  for each row
  execute function public.liferpg_set_updated_at();

alter table public.map_locations enable row level security;

drop policy if exists "map_locations_select_own" on public.map_locations;
create policy "map_locations_select_own"
  on public.map_locations for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "map_locations_insert_own" on public.map_locations;
create policy "map_locations_insert_own"
  on public.map_locations for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "map_locations_update_own" on public.map_locations;
create policy "map_locations_update_own"
  on public.map_locations for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "map_locations_delete_own" on public.map_locations;
create policy "map_locations_delete_own"
  on public.map_locations for delete to authenticated
  using (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 2. Losetas / Zonas internas por localidad (location_tiles — preparado Fase 2)
-- ----------------------------------------------------------------------------
create table if not exists public.location_tiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  location_id uuid not null references public.map_locations(id) on delete cascade,
  grid_x integer not null check (grid_x >= 0 and grid_x <= 7),
  grid_y integer not null check (grid_y >= 0 and grid_y <= 7),
  tile_type text not null default 'plain',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.location_tiles
  add column if not exists user_id uuid default auth.uid(),
  add column if not exists location_id uuid,
  add column if not exists grid_x integer not null default 0,
  add column if not exists grid_y integer not null default 0,
  add column if not exists tile_type text not null default 'plain',
  add column if not exists metadata jsonb not null default '{}'::jsonb,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

alter table public.location_tiles alter column user_id set default auth.uid();

create index if not exists idx_location_tiles_user_location
  on public.location_tiles (user_id, location_id);

drop trigger if exists trg_location_tiles_updated_at on public.location_tiles;
create trigger trg_location_tiles_updated_at
  before update on public.location_tiles
  for each row
  execute function public.liferpg_set_updated_at();

alter table public.location_tiles enable row level security;

drop policy if exists "location_tiles_select_own" on public.location_tiles;
create policy "location_tiles_select_own"
  on public.location_tiles for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "location_tiles_insert_own" on public.location_tiles;
create policy "location_tiles_insert_own"
  on public.location_tiles for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "location_tiles_update_own" on public.location_tiles;
create policy "location_tiles_update_own"
  on public.location_tiles for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "location_tiles_delete_own" on public.location_tiles;
create policy "location_tiles_delete_own"
  on public.location_tiles for delete to authenticated
  using (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 3. Estado del jugador en el mundo (player_world_state)
-- ----------------------------------------------------------------------------
create table if not exists public.player_world_state (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  current_location_id uuid null references public.map_locations(id) on delete set null,
  avatar_grid_x integer not null default 0 check (avatar_grid_x >= 0 and avatar_grid_x <= 7),
  avatar_grid_y integer not null default 0 check (avatar_grid_y >= 0 and avatar_grid_y <= 7),
  active_encounter_id uuid null,
  last_travel_at timestamptz null,
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.player_world_state
  add column if not exists current_location_id uuid null,
  add column if not exists avatar_grid_x integer not null default 0,
  add column if not exists avatar_grid_y integer not null default 0,
  add column if not exists active_encounter_id uuid null,
  add column if not exists last_travel_at timestamptz null,
  add column if not exists onboarding_completed boolean not null default false,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

alter table public.player_world_state alter column user_id set default auth.uid();

drop trigger if exists trg_player_world_state_updated_at on public.player_world_state;
create trigger trg_player_world_state_updated_at
  before update on public.player_world_state
  for each row
  execute function public.liferpg_set_updated_at();

alter table public.player_world_state enable row level security;

drop policy if exists "player_world_state_select_own" on public.player_world_state;
create policy "player_world_state_select_own"
  on public.player_world_state for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "player_world_state_insert_own" on public.player_world_state;
create policy "player_world_state_insert_own"
  on public.player_world_state for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "player_world_state_update_own" on public.player_world_state;
create policy "player_world_state_update_own"
  on public.player_world_state for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "player_world_state_delete_own" on public.player_world_state;
create policy "player_world_state_delete_own"
  on public.player_world_state for delete to authenticated
  using (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 4. Bitácora narrativa automática (world_log)
-- ----------------------------------------------------------------------------
create table if not exists public.world_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  event_type text not null check (
    event_type in ('mission', 'training', 'finance', 'travel', 'location', 'system')
  ),
  title text not null,
  narrative text not null,
  location_id uuid null references public.map_locations(id) on delete set null,
  location_name text null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.world_log
  add column if not exists user_id uuid default auth.uid(),
  add column if not exists event_type text not null default 'system',
  add column if not exists title text not null default '',
  add column if not exists narrative text not null default '',
  add column if not exists location_id uuid null,
  add column if not exists location_name text null,
  add column if not exists metadata jsonb not null default '{}'::jsonb,
  add column if not exists created_at timestamptz not null default now();

alter table public.world_log alter column user_id set default auth.uid();

create index if not exists idx_world_log_user_created_at
  on public.world_log (user_id, created_at desc);

create index if not exists idx_world_log_user_event_type
  on public.world_log (user_id, event_type, created_at desc);

alter table public.world_log enable row level security;

drop policy if exists "world_log_select_own" on public.world_log;
create policy "world_log_select_own"
  on public.world_log for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "world_log_insert_own" on public.world_log;
create policy "world_log_insert_own"
  on public.world_log for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "world_log_update_own" on public.world_log;
create policy "world_log_update_own"
  on public.world_log for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "world_log_delete_own" on public.world_log;
create policy "world_log_delete_own"
  on public.world_log for delete to authenticated
  using (user_id = auth.uid());
