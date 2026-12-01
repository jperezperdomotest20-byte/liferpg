-- ============================================================================
-- LifeRPG v1.1.0 — Fase 2A: Motor de Combate, Vitalidad, Gremio y Materiales
-- Migración idempotente para Supabase SQL Editor / CLI
-- ============================================================================

create extension if not exists pgcrypto;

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
-- 0. Ampliar event_type de world_log para eventos de combate, vitalidad y gremio
-- ----------------------------------------------------------------------------
do $$
declare
  c_name text;
begin
  if to_regclass('public.world_log') is not null then
    for c_name in
      select conname
      from pg_constraint
      where conrelid = 'public.world_log'::regclass
        and contype = 'c'
        and pg_get_constraintdef(oid) ilike '%event_type%'
    loop
      execute format('alter table public.world_log drop constraint if exists %I', c_name);
    end loop;

    alter table public.world_log
      add constraint world_log_event_type_check check (
        event_type in (
          'mission',
          'training',
          'finance',
          'travel',
          'location',
          'system',
          'guild_mission_accepted',
          'guild_mission_completed',
          'guild_mission_failed',
          'guild_mission_expired',
          'combat_victory',
          'combat_defeat',
          'combat_abandon',
          'material_dropped',
          'vitality_spent'
        )
      );
  end if;
end $$;

-- ----------------------------------------------------------------------------
-- 1. Vitalidad semanal del jugador (player_vitality)
-- ----------------------------------------------------------------------------
create table if not exists public.player_vitality (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  current_vitality integer not null default 100 check (current_vitality >= 0),
  max_vitality integer not null default 100 check (max_vitality >= 1),
  daily_recovery integer not null default 15 check (daily_recovery >= 0),
  min_vitality_to_fight integer not null default 20 check (min_vitality_to_fight >= 1),
  last_vitality_update date not null default current_date,
  total_combats integer not null default 0 check (total_combats >= 0),
  total_victories integer not null default 0 check (total_victories >= 0),
  total_defeats integer not null default 0 check (total_defeats >= 0),
  updated_at timestamptz not null default now()
);

alter table public.player_vitality
  add column if not exists current_vitality integer not null default 100,
  add column if not exists max_vitality integer not null default 100,
  add column if not exists daily_recovery integer not null default 15,
  add column if not exists min_vitality_to_fight integer not null default 20,
  add column if not exists last_vitality_update date not null default current_date,
  add column if not exists total_combats integer not null default 0,
  add column if not exists total_victories integer not null default 0,
  add column if not exists total_defeats integer not null default 0,
  add column if not exists updated_at timestamptz not null default now();

alter table public.player_vitality alter column user_id set default auth.uid();

drop trigger if exists trg_player_vitality_updated_at on public.player_vitality;
create trigger trg_player_vitality_updated_at
  before update on public.player_vitality
  for each row
  execute function public.liferpg_set_updated_at();

alter table public.player_vitality enable row level security;

drop policy if exists "player_vitality_select_own" on public.player_vitality;
create policy "player_vitality_select_own"
  on public.player_vitality for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "player_vitality_insert_own" on public.player_vitality;
create policy "player_vitality_insert_own"
  on public.player_vitality for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "player_vitality_update_own" on public.player_vitality;
create policy "player_vitality_update_own"
  on public.player_vitality for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "player_vitality_delete_own" on public.player_vitality;
create policy "player_vitality_delete_own"
  on public.player_vitality for delete to authenticated
  using (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 2. Catálogo global de monstruos (monsters)
-- ----------------------------------------------------------------------------
create table if not exists public.monsters (
  id uuid primary key,
  key text unique not null,
  name text not null,
  location_type text not null check (
    location_type in ('hogar', 'gimnasio', 'parque', 'trabajo', 'cafeteria')
  ),
  sprite_key text not null,
  base_hp integer not null check (base_hp > 0),
  base_strength integer not null check (base_strength > 0),
  base_speed integer not null check (base_speed > 0),
  base_defense integer not null check (base_defense >= 0),
  physical_profile text not null check (
    physical_profile in ('explosive', 'endurance', 'mixed')
  ),
  weakness_tactic text not null check (
    weakness_tactic in ('brute', 'speed', 'endurance', 'tactical', 'defensive')
  ),
  is_boss boolean not null default false,
  variant_of uuid null references public.monsters(id) on delete set null,
  phase_count integer not null default 1 check (phase_count >= 1),
  dialogue_entry jsonb not null default '[]'::jsonb,
  dialogue_attack jsonb not null default '[]'::jsonb,
  dialogue_defeat jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.monsters
  add column if not exists key text not null default '',
  add column if not exists name text not null default '',
  add column if not exists location_type text not null default 'hogar',
  add column if not exists sprite_key text not null default 'mon-hogar',
  add column if not exists base_hp integer not null default 100,
  add column if not exists base_strength integer not null default 10,
  add column if not exists base_speed integer not null default 10,
  add column if not exists base_defense integer not null default 8,
  add column if not exists physical_profile text not null default 'mixed',
  add column if not exists weakness_tactic text not null default 'brute',
  add column if not exists is_boss boolean not null default false,
  add column if not exists variant_of uuid null,
  add column if not exists phase_count integer not null default 1,
  add column if not exists dialogue_entry jsonb not null default '[]'::jsonb,
  add column if not exists dialogue_attack jsonb not null default '[]'::jsonb,
  add column if not exists dialogue_defeat jsonb not null default '[]'::jsonb,
  add column if not exists created_at timestamptz not null default now();

alter table public.monsters enable row level security;

drop policy if exists "monsters_select_public" on public.monsters;
create policy "monsters_select_public"
  on public.monsters for select to anon, authenticated
  using (true);

-- Seed idempotente de los 5 monstruos base (sincronizado con src/utils/combat/monstersCatalog.ts)
insert into public.monsters (
  id, key, name, location_type, sprite_key,
  base_hp, base_strength, base_speed, base_defense,
  physical_profile, weakness_tactic, is_boss, variant_of, phase_count,
  dialogue_entry, dialogue_attack, dialogue_defeat
)
values
  (
    '11111111-1111-4111-8111-000000000001',
    'polvo_sedentario',
    'Espectro de Sofá',
    'hogar',
    'mon-hogar',
    90, 11, 6, 7,
    'mixed', 'speed', false, null, 1,
    '["* El cojín del salón cruje sin que nadie se siente.", "* \"Solo cinco minutos más de inercia...\" susurra el Espectro."]'::jsonb,
    '["* El Espectro proyecta una ola de pesadez sobre tus hombros.", "* El aire tibio intenta convencerte de postergar la siguiente serie."]'::jsonb,
    '["* La bruma del salón se disipa bajo el ritmo de tu respiración.", "* Recuperaste el dominio del santuario."]'::jsonb
  ),
  (
    '11111111-1111-4111-8111-000000000002',
    'golem_hierro',
    'Gólem de Hierro Frío',
    'gimnasio',
    'mon-gimnasio',
    145, 19, 6, 15,
    'explosive', 'tactical', false, null, 1,
    '["* Placas de acero oxidado chocan con eco metálico en la sala.", "* El Gólem levanta una barra imposible y te desafía sin palabras."]'::jsonb,
    '["* El Gólem descarga un impacto sísmico contra el suelo.", "* Su coraza de hierro cruje buscando romper tu postura."]'::jsonb,
    '["* Las placas del Gólem caen ordenadas en el rack.", "* El acero respondió a tu técnica."]'::jsonb
  ),
  (
    '11111111-1111-4111-8111-000000000003',
    'ciervo_bruma',
    'Ciervo de Bruma',
    'parque',
    'mon-parque',
    115, 13, 15, 8,
    'endurance', 'endurance', false, null, 1,
    '["* Entre los árboles del Dark World brillan astas color cian.", "* El Ciervo golpea el sendero con una pezuña antes de acelerar."]'::jsonb,
    '["* Una ráfaga de viento helado corta tu aliento en plena zancada.", "* El Ciervo cambia de ritmo buscando agotarte antes del final."]'::jsonb,
    '["* El Ciervo inclina la cornamenta y se desvanece entre las hojas.", "* El sendero entero late a tu paso."]'::jsonb
  ),
  (
    '11111111-1111-4111-8111-000000000004',
    'escriba_burocracia',
    'Escriba del Plazo',
    'trabajo',
    'mon-trabajo',
    110, 14, 10, 12,
    'mixed', 'brute', false, null, 1,
    '["* Hojas suspendidas en el aire forman un muro frente al escritorio.", "* \"Falta un sello más\", anuncia el Escriba sin levantar la vista."]'::jsonb,
    '["* Una cascada de pendientes intenta doblar tu espalda.", "* El reloj del archivo marca segundos con golpes secos."]'::jsonb,
    '["* Los expedientes caen sellados y en silencio.", "* La torre vuelve a ser espacio limpio para pensar."]'::jsonb
  ),
  (
    '11111111-1111-4111-8111-000000000005',
    'sirena_cafeina',
    'Autómata de Vigilia',
    'cafeteria',
    'mon-cafeteria',
    95, 12, 13, 9,
    'explosive', 'defensive', false, null, 1,
    '["* La máquina de vapor silba en la esquina más silenciosa de la posada.", "* Sus engranajes giran demasiado rápido: pide calma o precisión."]'::jsonb,
    '["* Un chispazo eléctrico acelera el pulso del aire a tu alrededor.", "* El Autómata libera presión intentando desordenar tu respiración."]'::jsonb,
    '["* El vapor se asienta en una nube tibia e inofensiva.", "* La calma regresa a la mesa."]'::jsonb
  )
on conflict (key) do update set
  name = excluded.name,
  location_type = excluded.location_type,
  sprite_key = excluded.sprite_key,
  base_hp = excluded.base_hp,
  base_strength = excluded.base_strength,
  base_speed = excluded.base_speed,
  base_defense = excluded.base_defense,
  physical_profile = excluded.physical_profile,
  weakness_tactic = excluded.weakness_tactic,
  is_boss = excluded.is_boss,
  variant_of = excluded.variant_of,
  phase_count = excluded.phase_count,
  dialogue_entry = excluded.dialogue_entry,
  dialogue_attack = excluded.dialogue_attack,
  dialogue_defeat = excluded.dialogue_defeat;

-- ----------------------------------------------------------------------------
-- 3. Tablón de misiones del gremio (guild_missions)
-- ----------------------------------------------------------------------------
create table if not exists public.guild_missions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  rank text not null check (rank in ('E', 'D', 'C', 'B', 'A', 'S')),
  location_type text not null check (
    location_type in ('hogar', 'gimnasio', 'parque', 'trabajo', 'cafeteria')
  ),
  monster_key text not null references public.monsters(key),
  encounter_config jsonb not null default '{}'::jsonb,
  expires_at timestamptz not null,
  accepted_at timestamptz null,
  completed_at timestamptz null,
  failed_at timestamptz null,
  created_at timestamptz not null default now()
);

alter table public.guild_missions
  add column if not exists user_id uuid default auth.uid(),
  add column if not exists rank text not null default 'D',
  add column if not exists location_type text not null default 'hogar',
  add column if not exists monster_key text not null default 'polvo_sedentario',
  add column if not exists encounter_config jsonb not null default '{}'::jsonb,
  add column if not exists expires_at timestamptz not null default (now() + interval '3 days'),
  add column if not exists accepted_at timestamptz null,
  add column if not exists completed_at timestamptz null,
  add column if not exists failed_at timestamptz null,
  add column if not exists created_at timestamptz not null default now();

alter table public.guild_missions alter column user_id set default auth.uid();

create index if not exists idx_guild_missions_user_expires
  on public.guild_missions (user_id, expires_at);

alter table public.guild_missions enable row level security;

drop policy if exists "guild_missions_select_own" on public.guild_missions;
create policy "guild_missions_select_own"
  on public.guild_missions for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "guild_missions_insert_own" on public.guild_missions;
create policy "guild_missions_insert_own"
  on public.guild_missions for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "guild_missions_update_own" on public.guild_missions;
create policy "guild_missions_update_own"
  on public.guild_missions for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "guild_missions_delete_own" on public.guild_missions;
create policy "guild_missions_delete_own"
  on public.guild_missions for delete to authenticated
  using (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 4. Inventario de materiales de combate (inventory_materials)
-- ----------------------------------------------------------------------------
create table if not exists public.inventory_materials (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  material_key text not null,
  quantity integer not null default 0 check (quantity >= 0),
  last_drop_at timestamptz null,
  primary key (user_id, material_key)
);

alter table public.inventory_materials
  add column if not exists user_id uuid default auth.uid(),
  add column if not exists material_key text not null default 'fibra',
  add column if not exists quantity integer not null default 0,
  add column if not exists last_drop_at timestamptz null;

alter table public.inventory_materials alter column user_id set default auth.uid();

create index if not exists idx_inventory_materials_user_key
  on public.inventory_materials (user_id, material_key);

alter table public.inventory_materials enable row level security;

drop policy if exists "inventory_materials_select_own" on public.inventory_materials;
create policy "inventory_materials_select_own"
  on public.inventory_materials for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "inventory_materials_insert_own" on public.inventory_materials;
create policy "inventory_materials_insert_own"
  on public.inventory_materials for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "inventory_materials_update_own" on public.inventory_materials;
create policy "inventory_materials_update_own"
  on public.inventory_materials for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "inventory_materials_delete_own" on public.inventory_materials;
create policy "inventory_materials_delete_own"
  on public.inventory_materials for delete to authenticated
  using (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 5. Registro de combates resueltos (combat_logs)
-- ----------------------------------------------------------------------------
create table if not exists public.combat_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  mission_id uuid null references public.guild_missions(id) on delete set null,
  monster_key text not null,
  location_type text not null,
  result text not null check (result in ('victory', 'defeat', 'abandon')),
  rounds_completed integer not null check (rounds_completed >= 0),
  reps_total integer not null default 0 check (reps_total >= 0),
  fatigue_peak integer not null default 0 check (fatigue_peak >= 0),
  vitality_spent integer not null default 0 check (vitality_spent >= 0),
  drops jsonb not null default '[]'::jsonb,
  tactics_used jsonb not null default '[]'::jsonb,
  duration_seconds integer not null default 0 check (duration_seconds >= 0),
  started_at timestamptz not null,
  ended_at timestamptz not null,
  created_at timestamptz not null default now()
);

alter table public.combat_logs
  add column if not exists user_id uuid default auth.uid(),
  add column if not exists mission_id uuid null,
  add column if not exists monster_key text not null default '',
  add column if not exists location_type text not null default 'hogar',
  add column if not exists result text not null default 'victory',
  add column if not exists rounds_completed integer not null default 0,
  add column if not exists reps_total integer not null default 0,
  add column if not exists fatigue_peak integer not null default 0,
  add column if not exists vitality_spent integer not null default 0,
  add column if not exists drops jsonb not null default '[]'::jsonb,
  add column if not exists tactics_used jsonb not null default '[]'::jsonb,
  add column if not exists duration_seconds integer not null default 0,
  add column if not exists started_at timestamptz not null default now(),
  add column if not exists ended_at timestamptz not null default now(),
  add column if not exists created_at timestamptz not null default now();

alter table public.combat_logs alter column user_id set default auth.uid();

create index if not exists idx_combat_logs_user_created_at
  on public.combat_logs (user_id, created_at desc);

alter table public.combat_logs enable row level security;

drop policy if exists "combat_logs_select_own" on public.combat_logs;
create policy "combat_logs_select_own"
  on public.combat_logs for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "combat_logs_insert_own" on public.combat_logs;
create policy "combat_logs_insert_own"
  on public.combat_logs for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "combat_logs_update_own" on public.combat_logs;
create policy "combat_logs_update_own"
  on public.combat_logs for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "combat_logs_delete_own" on public.combat_logs;
create policy "combat_logs_delete_own"
  on public.combat_logs for delete to authenticated
  using (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 6. Contador de pity para drops raros (material_pity)
-- ----------------------------------------------------------------------------
create table if not exists public.material_pity (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  material_key text not null,
  misses_since_rare integer not null default 0 check (misses_since_rare >= 0),
  primary key (user_id, material_key)
);

alter table public.material_pity
  add column if not exists user_id uuid default auth.uid(),
  add column if not exists material_key text not null default 'fibra',
  add column if not exists misses_since_rare integer not null default 0;

alter table public.material_pity alter column user_id set default auth.uid();

alter table public.material_pity enable row level security;

drop policy if exists "material_pity_select_own" on public.material_pity;
create policy "material_pity_select_own"
  on public.material_pity for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "material_pity_insert_own" on public.material_pity;
create policy "material_pity_insert_own"
  on public.material_pity for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "material_pity_update_own" on public.material_pity;
create policy "material_pity_update_own"
  on public.material_pity for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "material_pity_delete_own" on public.material_pity;
create policy "material_pity_delete_own"
  on public.material_pity for delete to authenticated
  using (user_id = auth.uid());
