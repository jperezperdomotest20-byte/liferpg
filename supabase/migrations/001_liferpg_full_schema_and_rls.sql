-- ============================================================================
-- LifeRPG v1.0.5 — Migración completa e idempotente de esquema, RLS y Storage
-- Compatible con ejecución repetida en Supabase SQL Editor / CLI
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Catálogo público de colores y sprites de cofres (17 sprites propios)
-- ----------------------------------------------------------------------------
create table if not exists public.chest_colors (
  id text primary key,
  name text not null,
  icon_path text not null,
  border_color text not null,
  sort_order integer not null default 0
);

insert into public.chest_colors (id, name, icon_path, border_color, sort_order)
values
  ('color-dorado', 'Dorado', '/chests/cofre-dorado.png', '#e8c547', 1),
  ('color-esmeralda', 'Esmeralda', '/chests/cofre-esmeralda.png', '#4ade80', 2),
  ('color-azul', 'Azul', '/chests/cofre-azul.png', '#60a5fa', 3),
  ('color-rojo', 'Rojo', '/chests/cofre-rojo.png', '#f87171', 4),
  ('color-purpura', 'Púrpura', '/chests/cofre-purpura.png', '#a78bfa', 5),
  ('color-naranja', 'Naranja', '/chests/cofre-naranja.png', '#fb923c', 6),
  ('color-cyan', 'Cyan', '/chests/cofre-cyan.png', '#22d3ee', 7),
  ('color-rosa', 'Rosa', '/chests/cofre-rosa.png', '#f472b6', 8),
  ('color-lima', 'Lima', '/chests/cofre-lima.png', '#a3e635', 9),
  ('color-amarillo', 'Amarillo', '/chests/cofre-amarillo.png', '#facc15', 10),
  ('color-verde', 'Verde', '/chests/cofre-verde.png', '#22c55e', 11),
  ('color-indigo', 'Índigo', '/chests/cofre-indigo.png', '#818cf8', 12),
  ('color-violeta', 'Violeta', '/chests/cofre-violeta.png', '#c084fc', 13),
  ('color-coral', 'Coral', '/chests/cofre-coral.png', '#fb7185', 14),
  ('color-blanco', 'Blanco', '/chests/cofre-blanco.png', '#f0f0f5', 15),
  ('color-gris', 'Gris', '/chests/cofre-gris.png', '#9ca3af', 16),
  ('color-negro', 'Negro', '/chests/cofre-negro.png', '#6b7280', 17)
on conflict (id) do update
set
  name = excluded.name,
  icon_path = excluded.icon_path,
  border_color = excluded.border_color,
  sort_order = excluded.sort_order;

alter table public.chest_colors enable row level security;

drop policy if exists "chest_colors_select_all" on public.chest_colors;
create policy "chest_colors_select_all"
  on public.chest_colors
  for select
  to anon, authenticated
  using (true);

-- ----------------------------------------------------------------------------
-- 2. Cofres de presupuesto (chests)
-- ----------------------------------------------------------------------------
create table if not exists public.chests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  icon text not null,
  color text not null,
  percentage numeric(6,2) not null default 0,
  balance numeric(14,2) not null default 0,
  is_active boolean not null default true,
  deleted_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.chests
  add column if not exists user_id uuid default auth.uid(),
  add column if not exists percentage numeric(6,2) not null default 0,
  add column if not exists balance numeric(14,2) not null default 0,
  add column if not exists is_active boolean not null default true,
  add column if not exists deleted_at timestamptz null,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

alter table public.chests alter column user_id set default auth.uid();

create index if not exists idx_chests_user_active on public.chests (user_id, is_active);

alter table public.chests enable row level security;

drop policy if exists "chests_select_own" on public.chests;
create policy "chests_select_own"
  on public.chests for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "chests_insert_own" on public.chests;
create policy "chests_insert_own"
  on public.chests for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "chests_update_own" on public.chests;
create policy "chests_update_own"
  on public.chests for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "chests_delete_own" on public.chests;
create policy "chests_delete_own"
  on public.chests for delete to authenticated
  using (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 3. Deudas y Pactos (debts & debts_payments)
-- ----------------------------------------------------------------------------
create table if not exists public.debts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  direction text not null check (direction in ('they_owe_me', 'i_owe_them')),
  person_name text not null,
  amount_total numeric(14,2) not null check (amount_total >= 0),
  amount_paid numeric(14,2) not null default 0 check (amount_paid >= 0),
  description text null,
  notes text null,
  date_started date not null,
  date_closed timestamptz null,
  status text not null default 'active' check (status in ('active', 'settled', 'cancelled')),
  chest_id uuid null references public.chests(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.debts
  add column if not exists user_id uuid default auth.uid(),
  add column if not exists amount_paid numeric(14,2) not null default 0,
  add column if not exists description text null,
  add column if not exists notes text null,
  add column if not exists date_closed timestamptz null,
  add column if not exists status text not null default 'active',
  add column if not exists chest_id uuid null,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

alter table public.debts alter column user_id set default auth.uid();

create index if not exists idx_debts_user_status on public.debts (user_id, status);

alter table public.debts enable row level security;

drop policy if exists "debts_select_own" on public.debts;
create policy "debts_select_own"
  on public.debts for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "debts_insert_own" on public.debts;
create policy "debts_insert_own"
  on public.debts for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "debts_update_own" on public.debts;
create policy "debts_update_own"
  on public.debts for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "debts_delete_own" on public.debts;
create policy "debts_delete_own"
  on public.debts for delete to authenticated
  using (user_id = auth.uid());

create table if not exists public.debts_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  debt_id uuid not null references public.debts(id) on delete cascade,
  amount numeric(14,2) not null check (amount > 0),
  date date not null,
  notes text null,
  created_at timestamptz not null default now()
);

alter table public.debts_payments
  add column if not exists user_id uuid default auth.uid(),
  add column if not exists notes text null,
  add column if not exists created_at timestamptz not null default now();

alter table public.debts_payments alter column user_id set default auth.uid();

create index if not exists idx_debts_payments_debt on public.debts_payments (debt_id);

alter table public.debts_payments enable row level security;

drop policy if exists "debts_payments_select_own" on public.debts_payments;
create policy "debts_payments_select_own"
  on public.debts_payments for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "debts_payments_insert_own" on public.debts_payments;
create policy "debts_payments_insert_own"
  on public.debts_payments for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "debts_payments_update_own" on public.debts_payments;
create policy "debts_payments_update_own"
  on public.debts_payments for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "debts_payments_delete_own" on public.debts_payments;
create policy "debts_payments_delete_own"
  on public.debts_payments for delete to authenticated
  using (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 4. Libro Contable (transactions)
-- ----------------------------------------------------------------------------
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  type text not null check (type in ('income', 'expense')),
  amount numeric(14,2) not null check (amount >= 0),
  description text not null,
  category text null,
  date date not null,
  chest_id uuid null references public.chests(id) on delete set null,
  group_id uuid null,
  related_debt_id uuid null references public.debts(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.transactions
  add column if not exists user_id uuid default auth.uid(),
  add column if not exists category text null,
  add column if not exists chest_id uuid null,
  add column if not exists group_id uuid null,
  add column if not exists related_debt_id uuid null,
  add column if not exists created_at timestamptz not null default now();

alter table public.transactions alter column user_id set default auth.uid();

create index if not exists idx_transactions_user_date on public.transactions (user_id, date desc);
create index if not exists idx_transactions_group on public.transactions (group_id);

alter table public.transactions enable row level security;

drop policy if exists "transactions_select_own" on public.transactions;
create policy "transactions_select_own"
  on public.transactions for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "transactions_insert_own" on public.transactions;
create policy "transactions_insert_own"
  on public.transactions for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "transactions_update_own" on public.transactions;
create policy "transactions_update_own"
  on public.transactions for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "transactions_delete_own" on public.transactions;
create policy "transactions_delete_own"
  on public.transactions for delete to authenticated
  using (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 5. Estadísticas del Jugador (player_stats)
-- ----------------------------------------------------------------------------
create table if not exists public.player_stats (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  level integer not null default 1,
  xp integer not null default 0,
  total_xp integer not null default 0,
  streak_days integer not null default 0,
  last_active_date text null,
  adventurer_gold integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.player_stats
  add column if not exists level integer not null default 1,
  add column if not exists xp integer not null default 0,
  add column if not exists total_xp integer not null default 0,
  add column if not exists streak_days integer not null default 0,
  add column if not exists last_active_date text null,
  add column if not exists adventurer_gold integer not null default 0,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

create index if not exists idx_player_stats_user on public.player_stats (user_id);

alter table public.player_stats enable row level security;

drop policy if exists "player_stats_select_own" on public.player_stats;
create policy "player_stats_select_own"
  on public.player_stats for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "player_stats_insert_own" on public.player_stats;
create policy "player_stats_insert_own"
  on public.player_stats for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "player_stats_update_own" on public.player_stats;
create policy "player_stats_update_own"
  on public.player_stats for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "player_stats_delete_own" on public.player_stats;
create policy "player_stats_delete_own"
  on public.player_stats for delete to authenticated
  using (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 6. Inventario con durabilidad (inventory_items)
-- ----------------------------------------------------------------------------
create table if not exists public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  location text not null default '',
  category text not null check (category in ('equipamiento', 'consumible', 'herramienta', 'hogar')),
  durability integer not null default 100 check (durability between 0 and 100),
  replacement_cost numeric(14,2) null,
  uses_count integer not null default 0,
  icon_path text null,
  notes text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.inventory_items
  add column if not exists location text not null default '',
  add column if not exists category text not null default 'equipamiento',
  add column if not exists durability integer not null default 100,
  add column if not exists replacement_cost numeric(14,2) null,
  add column if not exists uses_count integer not null default 0,
  add column if not exists icon_path text null,
  add column if not exists notes text null,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

create index if not exists idx_inventory_items_user_durability on public.inventory_items (user_id, durability);

alter table public.inventory_items enable row level security;

drop policy if exists "inventory_items_select_own" on public.inventory_items;
create policy "inventory_items_select_own"
  on public.inventory_items for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "inventory_items_insert_own" on public.inventory_items;
create policy "inventory_items_insert_own"
  on public.inventory_items for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "inventory_items_update_own" on public.inventory_items;
create policy "inventory_items_update_own"
  on public.inventory_items for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "inventory_items_delete_own" on public.inventory_items;
create policy "inventory_items_delete_own"
  on public.inventory_items for delete to authenticated
  using (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 7. Gremio de Misiones calibrado (missions)
-- ----------------------------------------------------------------------------
create table if not exists public.missions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null,
  description text null,
  mission_type text not null default 'rutina' check (mission_type in ('rutina', 'proyecto', 'epica')),
  rank text not null default 'D' check (rank in ('E', 'D', 'C', 'B', 'A', 'S')),
  recurrence jsonb not null default '{"kind":"daily"}'::jsonb,
  reminder_time text null,
  subtasks jsonb not null default '[]'::jsonb,
  progress integer not null default 0,
  target integer not null default 1,
  xp_reward integer not null default 30,
  gold_reward integer not null default 12,
  routine_streak integer not null default 0,
  last_completed_date text null,
  is_paused boolean not null default false,
  auto_trigger text not null default 'none' check (auto_trigger in ('none', 'contable_any', 'inventory_repair', 'training_any')),
  status text not null default 'active' check (status in ('active', 'completed')),
  completed_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.missions
  add column if not exists description text null,
  add column if not exists mission_type text not null default 'rutina',
  add column if not exists rank text not null default 'D',
  add column if not exists recurrence jsonb not null default '{"kind":"daily"}'::jsonb,
  add column if not exists reminder_time text null,
  add column if not exists subtasks jsonb not null default '[]'::jsonb,
  add column if not exists progress integer not null default 0,
  add column if not exists target integer not null default 1,
  add column if not exists xp_reward integer not null default 30,
  add column if not exists gold_reward integer not null default 12,
  add column if not exists routine_streak integer not null default 0,
  add column if not exists last_completed_date text null,
  add column if not exists is_paused boolean not null default false,
  add column if not exists auto_trigger text not null default 'none',
  add column if not exists status text not null default 'active',
  add column if not exists completed_at timestamptz null,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

create index if not exists idx_missions_user_status on public.missions (user_id, status);

alter table public.missions enable row level security;

drop policy if exists "missions_select_own" on public.missions;
create policy "missions_select_own"
  on public.missions for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "missions_insert_own" on public.missions;
create policy "missions_insert_own"
  on public.missions for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "missions_update_own" on public.missions;
create policy "missions_update_own"
  on public.missions for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "missions_delete_own" on public.missions;
create policy "missions_delete_own"
  on public.missions for delete to authenticated
  using (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 8. Tienda del Aventurero (shop_rewards)
-- ----------------------------------------------------------------------------
create table if not exists public.shop_rewards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null,
  description text null,
  tier text not null check (tier in ('pequena', 'media', 'grande', 'epica')),
  cost integer not null check (cost >= 0),
  times_redeemed integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.shop_rewards
  add column if not exists description text null,
  add column if not exists tier text not null default 'pequena',
  add column if not exists cost integer not null default 50,
  add column if not exists times_redeemed integer not null default 0,
  add column if not exists created_at timestamptz not null default now();

create index if not exists idx_shop_rewards_user on public.shop_rewards (user_id, cost);

alter table public.shop_rewards enable row level security;

drop policy if exists "shop_rewards_select_own" on public.shop_rewards;
create policy "shop_rewards_select_own"
  on public.shop_rewards for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "shop_rewards_insert_own" on public.shop_rewards;
create policy "shop_rewards_insert_own"
  on public.shop_rewards for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "shop_rewards_update_own" on public.shop_rewards;
create policy "shop_rewards_update_own"
  on public.shop_rewards for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "shop_rewards_delete_own" on public.shop_rewards;
create policy "shop_rewards_delete_own"
  on public.shop_rewards for delete to authenticated
  using (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 9. Módulo de Entrenamiento (training_*)
-- ----------------------------------------------------------------------------
create table if not exists public.training_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  active_build text not null default 'guerrero',
  body_weight_kg numeric(5,1) not null default 70.0,
  equipped_subclasses jsonb not null default '{}'::jsonb,
  subclass_sessions jsonb not null default '{}'::jsonb,
  unlocked_titles jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.training_profiles
  add column if not exists active_build text not null default 'guerrero',
  add column if not exists body_weight_kg numeric(5,1) not null default 70.0,
  add column if not exists equipped_subclasses jsonb not null default '{}'::jsonb,
  add column if not exists subclass_sessions jsonb not null default '{}'::jsonb,
  add column if not exists unlocked_titles jsonb not null default '[]'::jsonb,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'training_profiles_user_id_key'
      and conrelid = 'public.training_profiles'::regclass
  ) then
    alter table public.training_profiles
      add constraint training_profiles_user_id_key unique (user_id);
  end if;
end $$;

alter table public.training_profiles enable row level security;

drop policy if exists "training_profiles_select_own" on public.training_profiles;
create policy "training_profiles_select_own"
  on public.training_profiles for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "training_profiles_insert_own" on public.training_profiles;
create policy "training_profiles_insert_own"
  on public.training_profiles for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "training_profiles_update_own" on public.training_profiles;
create policy "training_profiles_update_own"
  on public.training_profiles for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "training_profiles_delete_own" on public.training_profiles;
create policy "training_profiles_delete_own"
  on public.training_profiles for delete to authenticated
  using (user_id = auth.uid());

create table if not exists public.training_routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  build_id text not null,
  title text not null,
  focus text not null default '',
  estimated_minutes integer not null default 30,
  rank text not null default 'C' check (rank in ('E', 'D', 'C', 'B', 'A', 'S')),
  exercises jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.training_routines
  add column if not exists focus text not null default '',
  add column if not exists estimated_minutes integer not null default 30,
  add column if not exists rank text not null default 'C',
  add column if not exists exercises jsonb not null default '[]'::jsonb,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

create index if not exists idx_training_routines_user on public.training_routines (user_id, created_at desc);

alter table public.training_routines enable row level security;

drop policy if exists "training_routines_select_own" on public.training_routines;
create policy "training_routines_select_own"
  on public.training_routines for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "training_routines_insert_own" on public.training_routines;
create policy "training_routines_insert_own"
  on public.training_routines for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "training_routines_update_own" on public.training_routines;
create policy "training_routines_update_own"
  on public.training_routines for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "training_routines_delete_own" on public.training_routines;
create policy "training_routines_delete_own"
  on public.training_routines for delete to authenticated
  using (user_id = auth.uid());

create table if not exists public.training_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  build_id text not null,
  subclass_id text null,
  routine_id text not null,
  routine_title text not null,
  rank text not null default 'C',
  duration_seconds integer not null default 60,
  exercises_completed integer not null default 0,
  exercises_total integer not null default 0,
  body_weight_kg numeric(5,1) null,
  exercises jsonb not null default '[]'::jsonb,
  marks_bonus text not null default 'none',
  bonus_xp_awarded integer not null default 0,
  mastery_points_awarded numeric(4,1) not null default 1,
  economy_note text null,
  xp_awarded integer not null default 0,
  gold_awarded integer not null default 0,
  completed_at timestamptz not null default now()
);

alter table public.training_logs
  add column if not exists subclass_id text null,
  add column if not exists duration_seconds integer not null default 60,
  add column if not exists exercises_completed integer not null default 0,
  add column if not exists exercises_total integer not null default 0,
  add column if not exists body_weight_kg numeric(5,1) null,
  add column if not exists exercises jsonb not null default '[]'::jsonb,
  add column if not exists marks_bonus text not null default 'none',
  add column if not exists bonus_xp_awarded integer not null default 0,
  add column if not exists mastery_points_awarded numeric(4,1) not null default 1,
  add column if not exists economy_note text null,
  add column if not exists xp_awarded integer not null default 0,
  add column if not exists gold_awarded integer not null default 0,
  add column if not exists completed_at timestamptz not null default now();

create index if not exists idx_training_logs_user_date on public.training_logs (user_id, completed_at desc);

alter table public.training_logs enable row level security;

drop policy if exists "training_logs_select_own" on public.training_logs;
create policy "training_logs_select_own"
  on public.training_logs for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "training_logs_insert_own" on public.training_logs;
create policy "training_logs_insert_own"
  on public.training_logs for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "training_logs_update_own" on public.training_logs;
create policy "training_logs_update_own"
  on public.training_logs for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "training_logs_delete_own" on public.training_logs;
create policy "training_logs_delete_own"
  on public.training_logs for delete to authenticated
  using (user_id = auth.uid());

create table if not exists public.training_personal_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  exercise_id text not null,
  exercise_name text not null,
  best_set jsonb not null default '{}'::jsonb,
  best_volume jsonb not null default '{"date":"","total_reps":0,"total_kg":0}'::jsonb,
  last_10 jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.training_personal_records
  add column if not exists exercise_name text not null default '',
  add column if not exists best_set jsonb not null default '{}'::jsonb,
  add column if not exists best_volume jsonb not null default '{"date":"","total_reps":0,"total_kg":0}'::jsonb,
  add column if not exists last_10 jsonb not null default '[]'::jsonb,
  add column if not exists updated_at timestamptz not null default now();

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'training_personal_records_user_exercise_key'
      and conrelid = 'public.training_personal_records'::regclass
  ) then
    alter table public.training_personal_records
      add constraint training_personal_records_user_exercise_key unique (user_id, exercise_id);
  end if;
end $$;

alter table public.training_personal_records enable row level security;

drop policy if exists "training_prs_select_own" on public.training_personal_records;
create policy "training_prs_select_own"
  on public.training_personal_records for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "training_prs_insert_own" on public.training_personal_records;
create policy "training_prs_insert_own"
  on public.training_personal_records for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "training_prs_update_own" on public.training_personal_records;
create policy "training_prs_update_own"
  on public.training_personal_records for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "training_prs_delete_own" on public.training_personal_records;
create policy "training_prs_delete_own"
  on public.training_personal_records for delete to authenticated
  using (user_id = auth.uid());

create table if not exists public.training_trial_completions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  trial_id text not null,
  completed_at timestamptz not null default now(),
  evidence_note text null,
  verified boolean not null default true
);

alter table public.training_trial_completions
  add column if not exists completed_at timestamptz not null default now(),
  add column if not exists evidence_note text null,
  add column if not exists verified boolean not null default true;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'training_trial_completions_user_trial_key'
      and conrelid = 'public.training_trial_completions'::regclass
  ) then
    alter table public.training_trial_completions
      add constraint training_trial_completions_user_trial_key unique (user_id, trial_id);
  end if;
end $$;

alter table public.training_trial_completions enable row level security;

drop policy if exists "training_trials_select_own" on public.training_trial_completions;
create policy "training_trials_select_own"
  on public.training_trial_completions for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "training_trials_insert_own" on public.training_trial_completions;
create policy "training_trials_insert_own"
  on public.training_trial_completions for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "training_trials_update_own" on public.training_trial_completions;
create policy "training_trials_update_own"
  on public.training_trial_completions for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "training_trials_delete_own" on public.training_trial_completions;
create policy "training_trials_delete_own"
  on public.training_trial_completions for delete to authenticated
  using (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 10. Perfil de Usuario y Bucket Storage 'avatars'
-- ----------------------------------------------------------------------------
create table if not exists public.user_profiles (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  display_name text not null default '',
  bio text not null default '',
  avatar_url text null,
  updated_at timestamptz not null default now()
);

alter table public.user_profiles
  add column if not exists display_name text not null default '',
  add column if not exists bio text not null default '',
  add column if not exists avatar_url text null,
  add column if not exists updated_at timestamptz not null default now();

alter table public.user_profiles enable row level security;

drop policy if exists "user_profiles_select_own" on public.user_profiles;
create policy "user_profiles_select_own"
  on public.user_profiles for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "user_profiles_insert_own" on public.user_profiles;
create policy "user_profiles_insert_own"
  on public.user_profiles for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "user_profiles_update_own" on public.user_profiles;
create policy "user_profiles_update_own"
  on public.user_profiles for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "user_profiles_delete_own" on public.user_profiles;
create policy "user_profiles_delete_own"
  on public.user_profiles for delete to authenticated
  using (user_id = auth.uid());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  true,
  5242880,
  array['image/webp', 'image/png', 'image/jpeg', 'image/gif']
)
on conflict (id) do update
set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/webp', 'image/png', 'image/jpeg', 'image/gif'];

drop policy if exists "avatars_public_read" on storage.objects;
create policy "avatars_public_read"
  on storage.objects for select
  using (bucket_id = 'avatars');

drop policy if exists "avatars_user_insert" on storage.objects;
create policy "avatars_user_insert"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "avatars_user_update" on storage.objects;
create policy "avatars_user_update"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "avatars_user_delete" on storage.objects;
create policy "avatars_user_delete"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
