import { createClient, type AuthChangeEvent, type Session, type SupabaseClient, type User } from "@supabase/supabase-js";
import { MONSTER_CATALOG } from "./utils/combat/monstersCatalog";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

type Row = Record<string, unknown>;

interface QueryResult<T = unknown> {
  data: T;
  error: { message: string } | null;
}

const STORAGE_KEY = "liferpg_mock_db_v1";
const AUTH_STORAGE_KEY = "liferpg_mock_auth_v1";
const DEMO_USER_ID = "00000000-0000-0000-0000-000000000001";

const DEFAULT_CHEST_COLORS: Row[] = [
  { id: "color-dorado", name: "Dorado", icon_path: "/chests/cofre-dorado.png", border_color: "#e8c547", sort_order: 1 },
  { id: "color-esmeralda", name: "Esmeralda", icon_path: "/chests/cofre-esmeralda.png", border_color: "#4ade80", sort_order: 2 },
  { id: "color-azul", name: "Azul", icon_path: "/chests/cofre-azul.png", border_color: "#60a5fa", sort_order: 3 },
  { id: "color-rojo", name: "Rojo", icon_path: "/chests/cofre-rojo.png", border_color: "#f87171", sort_order: 4 },
  { id: "color-purpura", name: "Púrpura", icon_path: "/chests/cofre-purpura.png", border_color: "#a78bfa", sort_order: 5 },
  { id: "color-naranja", name: "Naranja", icon_path: "/chests/cofre-naranja.png", border_color: "#fb923c", sort_order: 6 },
  { id: "color-cyan", name: "Cyan", icon_path: "/chests/cofre-cyan.png", border_color: "#22d3ee", sort_order: 7 },
  { id: "color-rosa", name: "Rosa", icon_path: "/chests/cofre-rosa.png", border_color: "#f472b6", sort_order: 8 },
  { id: "color-lima", name: "Lima", icon_path: "/chests/cofre-lima.png", border_color: "#a3e635", sort_order: 9 },
  { id: "color-amarillo", name: "Amarillo", icon_path: "/chests/cofre-amarillo.png", border_color: "#facc15", sort_order: 10 },
  { id: "color-verde", name: "Verde", icon_path: "/chests/cofre-verde.png", border_color: "#22c55e", sort_order: 11 },
  { id: "color-indigo", name: "Índigo", icon_path: "/chests/cofre-indigo.png", border_color: "#818cf8", sort_order: 12 },
  { id: "color-violeta", name: "Violeta", icon_path: "/chests/cofre-violeta.png", border_color: "#c084fc", sort_order: 13 },
  { id: "color-coral", name: "Coral", icon_path: "/chests/cofre-coral.png", border_color: "#fb7185", sort_order: 14 },
  { id: "color-blanco", name: "Blanco", icon_path: "/chests/cofre-blanco.png", border_color: "#f0f0f5", sort_order: 15 },
  { id: "color-gris", name: "Gris", icon_path: "/chests/cofre-gris.png", border_color: "#9ca3af", sort_order: 16 },
  { id: "color-negro", name: "Negro", icon_path: "/chests/cofre-negro.png", border_color: "#6b7280", sort_order: 17 },
];

function createDefaultDb(): Record<string, Row[]> {
  const now = new Date().toISOString();
  const today = now.split("T")[0];
  return {
    chest_colors: DEFAULT_CHEST_COLORS,
    chests: [
      {
        id: "chest-necesidades",
        user_id: DEMO_USER_ID,
        name: "Necesidades",
        icon: "/chests/cofre-azul.png",
        color: "#60a5fa",
        percentage: 50,
        balance: 0,
        is_active: true,
        deleted_at: null,
        created_at: now,
        updated_at: now,
      },
      {
        id: "chest-ahorro",
        user_id: DEMO_USER_ID,
        name: "Ahorro",
        icon: "/chests/cofre-dorado.png",
        color: "#e8c547",
        percentage: 30,
        balance: 0,
        is_active: true,
        deleted_at: null,
        created_at: now,
        updated_at: now,
      },
      {
        id: "chest-ocio",
        user_id: DEMO_USER_ID,
        name: "Ocio",
        icon: "/chests/cofre-esmeralda.png",
        color: "#4ade80",
        percentage: 20,
        balance: 0,
        is_active: true,
        deleted_at: null,
        created_at: now,
        updated_at: now,
      },
    ],
    transactions: [
      {
        id: "tx-demo-1",
        user_id: DEMO_USER_ID,
        type: "income",
        amount: 1000,
        description: "Salario inicial",
        category: null,
        date: today,
        chest_id: "chest-necesidades",
        group_id: "group-demo-1",
        related_debt_id: null,
        created_at: now,
      },
      {
        id: "tx-demo-2",
        user_id: DEMO_USER_ID,
        type: "income",
        amount: 600,
        description: "Salario inicial",
        category: null,
        date: today,
        chest_id: "chest-ahorro",
        group_id: "group-demo-1",
        related_debt_id: null,
        created_at: now,
      },
      {
        id: "tx-demo-3",
        user_id: DEMO_USER_ID,
        type: "income",
        amount: 400,
        description: "Salario inicial",
        category: null,
        date: today,
        chest_id: "chest-ocio",
        group_id: "group-demo-1",
        related_debt_id: null,
        created_at: now,
      },
    ],
    debts: [],
    debts_payments: [],
    player_stats: [
      {
        id: "stats-demo-1",
        user_id: DEMO_USER_ID,
        level: 1,
        xp: 25,
        total_xp: 25,
        streak_days: 1,
        last_active_date: today,
        adventurer_gold: 10,
        created_at: now,
        updated_at: now,
      },
    ],
    missions: [
      {
        id: "mission-demo-1",
        user_id: DEMO_USER_ID,
        title: "Registrar movimientos del día",
        description: "Se autocompleta al registrar cualquier ingreso o gasto en el Libro Contable.",
        mission_type: "rutina",
        rank: "D",
        recurrence: { kind: "daily" },
        reminder_time: "20:00",
        subtasks: [],
        progress: 0,
        target: 1,
        xp_reward: 30,
        gold_reward: 12,
        routine_streak: 2,
        last_completed_date: null,
        is_paused: false,
        auto_trigger: "contable_any",
        status: "active",
        completed_at: null,
        created_at: now,
        updated_at: now,
      },
      {
        id: "mission-demo-2",
        user_id: DEMO_USER_ID,
        title: "Fortalecer la Cámara Reliquia",
        description: "Plan de ahorro en 3 pasos concretos para el mes.",
        mission_type: "proyecto",
        rank: "B",
        recurrence: { kind: "once" },
        reminder_time: null,
        subtasks: [
          { id: "sub-1", title: "Definir porcentaje de ahorro", done: true },
          { id: "sub-2", title: "Registrar primer ingreso repartido", done: false },
          { id: "sub-3", title: "Revisar balance sin deudas pendientes", done: false },
        ],
        progress: 1,
        target: 3,
        xp_reward: 90,
        gold_reward: 40,
        routine_streak: 0,
        last_completed_date: null,
        is_paused: false,
        auto_trigger: "none",
        status: "active",
        completed_at: null,
        created_at: now,
        updated_at: now,
      },
      {
        id: "mission-demo-3",
        user_id: DEMO_USER_ID,
        title: "Mantenimiento de equipamiento",
        description: "Revisá tu Inventario los lunes, miércoles y viernes.",
        mission_type: "rutina",
        rank: "C",
        recurrence: { kind: "weekdays", days: [1, 3, 5] },
        reminder_time: "09:00",
        subtasks: [],
        progress: 0,
        target: 1,
        xp_reward: 50,
        gold_reward: 22,
        routine_streak: 0,
        last_completed_date: null,
        is_paused: false,
        auto_trigger: "inventory_repair",
        status: "active",
        completed_at: null,
        created_at: now,
        updated_at: now,
      },
    ],
    shop_rewards: [
      {
        id: "shop-demo-1",
        user_id: DEMO_USER_ID,
        title: "1 hora libre de videojuegos / serie",
        description: "Tiempo sin culpa después de cumplir tus misiones.",
        tier: "pequena",
        cost: 50,
        times_redeemed: 0,
        created_at: now,
      },
      {
        id: "shop-demo-2",
        user_id: DEMO_USER_ID,
        title: "Pedir comida / café favorito",
        description: "Un gusto gastronómico pagado con tu constancia.",
        tier: "media",
        cost: 110,
        times_redeemed: 0,
        created_at: now,
      },
      {
        id: "shop-demo-3",
        user_id: DEMO_USER_ID,
        title: "Salida o compra recreativa del fin de semana",
        description: "Recompensa mayor para cerrar una buena semana.",
        tier: "grande",
        cost: 220,
        times_redeemed: 0,
        created_at: now,
      },
    ],
    inventory_items: [
      {
        id: "inv-demo-1",
        user_id: DEMO_USER_ID,
        name: "Pegamento en barra",
        location: "Cajón escritorio",
        category: "consumible",
        storage_location: "almacen",
        durability: 80,
        replacement_cost: 4,
        uses_count: 5,
        icon_path: null,
        notes: "Para manualidades y notas",
        created_at: now,
        updated_at: now,
      },
      {
        id: "inv-demo-2",
        user_id: DEMO_USER_ID,
        name: "Campera de invierno",
        location: "Placard",
        category: "equipamiento",
        storage_location: "almacen",
        durability: 45,
        replacement_cost: 90,
        uses_count: 32,
        icon_path: null,
        notes: "Revisar cierre antes de la próxima temporada",
        created_at: now,
        updated_at: now,
      },
      {
        id: "inv-demo-3",
        user_id: DEMO_USER_ID,
        name: "Auriculares",
        location: "Mochila",
        category: "herramienta",
        storage_location: "mochila",
        durability: 95,
        replacement_cost: 60,
        uses_count: 14,
        icon_path: null,
        notes: null,
        created_at: now,
        updated_at: now,
      },
    ],
    training_profiles: [
      {
        id: "training-profile-demo-1",
        user_id: DEMO_USER_ID,
        active_build: "guerrero",
        body_weight_kg: 70,
        equipped_subclasses: {},
        subclass_sessions: {},
        unlocked_titles: [],
        created_at: now,
        updated_at: now,
      },
    ],
    training_routines: [],
    training_logs: [],
    training_personal_records: [],
    training_trial_completions: [],
    user_profiles: [],
    map_locations: [],
    location_tiles: [],
    player_world_state: [],
    world_log: [],
    monsters: MONSTER_CATALOG.map((m) => ({
      id: m.id,
      key: m.key,
      name: m.name,
      location_type: m.location_type,
      sprite_key: m.sprite_key,
      base_hp: m.base_hp,
      base_strength: m.base_strength,
      base_speed: m.base_speed,
      base_defense: m.base_defense,
      physical_profile: m.physical_profile,
      weakness_tactic: m.weakness_tactic,
      is_boss: m.is_boss,
      variant_of: m.variant_of,
      phase_count: m.phase_count,
      dialogue_entry: m.dialogue_entry,
      dialogue_attack: m.dialogue_attack,
      dialogue_defeat: m.dialogue_defeat,
      created_at: now,
    })),
    player_vitality: [],
    guild_missions: [],
    inventory_materials: [],
    combat_logs: [],
    material_pity: [],
  };
}

function loadDb(): Record<string, Row[]> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, Row[]>;
      if (!parsed.chest_colors || parsed.chest_colors.length === 0) {
        parsed.chest_colors = DEFAULT_CHEST_COLORS;
      }
      if (!Array.isArray(parsed.map_locations)) parsed.map_locations = [];
      if (!Array.isArray(parsed.location_tiles)) parsed.location_tiles = [];
      if (!Array.isArray(parsed.player_world_state)) parsed.player_world_state = [];
      if (!Array.isArray(parsed.world_log)) parsed.world_log = [];
      if (!Array.isArray(parsed.monsters) || parsed.monsters.length === 0) {
        const now = new Date().toISOString();
        parsed.monsters = MONSTER_CATALOG.map((m) => ({
          id: m.id,
          key: m.key,
          name: m.name,
          location_type: m.location_type,
          sprite_key: m.sprite_key,
          base_hp: m.base_hp,
          base_strength: m.base_strength,
          base_speed: m.base_speed,
          base_defense: m.base_defense,
          physical_profile: m.physical_profile,
          weakness_tactic: m.weakness_tactic,
          is_boss: m.is_boss,
          variant_of: m.variant_of,
          phase_count: m.phase_count,
          dialogue_entry: m.dialogue_entry,
          dialogue_attack: m.dialogue_attack,
          dialogue_defeat: m.dialogue_defeat,
          created_at: now,
        }));
      }
      if (!Array.isArray(parsed.inventory_items)) {
        parsed.inventory_items = [];
      } else {
        parsed.inventory_items = parsed.inventory_items.map((item) => ({
          ...item,
          storage_location: item.storage_location === "almacen" ? "almacen" : "mochila",
        }));
      }
      if (!Array.isArray(parsed.player_vitality)) parsed.player_vitality = [];
      if (!Array.isArray(parsed.guild_missions)) parsed.guild_missions = [];
      if (!Array.isArray(parsed.inventory_materials)) parsed.inventory_materials = [];
      if (!Array.isArray(parsed.combat_logs)) parsed.combat_logs = [];
      if (!Array.isArray(parsed.material_pity)) parsed.material_pity = [];
      return parsed;
    }
  } catch {
    // Fallback to fresh in-memory seed
  }
  const initial = createDefaultDb();
  saveDb(initial);
  return initial;
}

function saveDb(db: Record<string, Row[]>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota/availability errors
  }
}

function buildMockUser(email: string): User {
  return {
    id: DEMO_USER_ID,
    app_metadata: {},
    user_metadata: {},
    aud: "authenticated",
    created_at: new Date().toISOString(),
    email,
  } as User;
}

function buildMockSession(email: string): Session {
  return {
    access_token: "mock-access-token",
    refresh_token: "mock-refresh-token",
    expires_in: 3600,
    token_type: "bearer",
    user: buildMockUser(email),
  } as Session;
}

function getInitialSession(): Session | null {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (raw === "signed_out") return null;
    if (raw) {
      const parsed = JSON.parse(raw) as { email: string };
      if (parsed.email) return buildMockSession(parsed.email);
    }
  } catch {
    // Fallback to demo user
  }
  const demoSession = buildMockSession("aventurero@liferpg.local");
  try {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ email: "aventurero@liferpg.local" }));
  } catch {
    // Ignore
  }
  return demoSession;
}

class MockQueryBuilder implements PromiseLike<QueryResult<any>> {
  private table: string;
  private db: Record<string, Row[]>;
  private getUserId: () => string;
  private op: "select" | "insert" | "upsert" | "update" | "delete" = "select";
  private payload: Row | Row[] | null = null;
  private conflictCols: string[] = [];
  private filters: Array<{ col: string; val: unknown }> = [];
  private orders: Array<{ col: string; ascending: boolean }> = [];
  private maxLimit: number | null = null;
  private wantSingle = false;
  private wantMaybeSingle = false;
  private wantReturn = false;

  constructor(table: string, db: Record<string, Row[]>, getUserId: () => string) {
    this.table = table;
    this.db = db;
    this.getUserId = getUserId;
  }

  select(_columns?: string): this {
    if (this.op === "select") {
      this.op = "select";
    }
    this.wantReturn = true;
    return this;
  }

  insert(values: Row | Row[]): this {
    this.op = "insert";
    this.payload = values;
    return this;
  }

  upsert(values: Row | Row[], opts?: { onConflict?: string }): this {
    this.op = "upsert";
    this.payload = values;
    this.conflictCols = opts?.onConflict
      ? opts.onConflict.split(",").map((c) => c.trim()).filter(Boolean)
      : ["id"];
    return this;
  }

  update(values: Row): this {
    this.op = "update";
    this.payload = values;
    return this;
  }

  delete(): this {
    this.op = "delete";
    return this;
  }

  eq(col: string, val: unknown): this {
    this.filters.push({ col, val });
    return this;
  }

  is(col: string, val: unknown): this {
    this.filters.push({ col, val });
    return this;
  }

  order(col: string, opts?: { ascending?: boolean }): this {
    this.orders.push({ col, ascending: opts?.ascending ?? true });
    return this;
  }

  limit(count: number): this {
    this.maxLimit = count;
    return this;
  }

  single(): this {
    this.wantSingle = true;
    return this;
  }

  maybeSingle(): this {
    this.wantMaybeSingle = true;
    return this;
  }

  private matches(row: Row): boolean {
    return this.filters.every((f) => {
      if (f.val === null) {
        return row[f.col] === null || row[f.col] === undefined;
      }
      return row[f.col] === f.val;
    });
  }

  private execute(): QueryResult<any> {
    if (!this.db[this.table]) {
      this.db[this.table] = [];
    }
    const tableRows = this.db[this.table];
    const now = new Date().toISOString();

    if (this.op === "insert" && this.payload) {
      const inputs = Array.isArray(this.payload) ? this.payload : [this.payload];
      const inserted = inputs.map((item) => {
        const base: Row = {
          id: crypto.randomUUID(),
          user_id: this.getUserId(),
          created_at: now,
          updated_at: now,
          ...(this.table === "chests" ? { balance: 0, is_active: true, deleted_at: null } : {}),
          ...(this.table === "debts" ? { amount_paid: 0, status: "active", date_closed: null, description: null, notes: null } : {}),
          ...(this.table === "transactions" ? { category: null, group_id: null, related_debt_id: null, chest_id: null } : {}),
          ...(this.table === "map_locations" ? { is_discovered: true, visits_count: 0, last_visited_at: null, deleted_at: null, description: null } : {}),
          ...(this.table === "world_log" ? { location_id: null, location_name: null, metadata: {} } : {}),
          ...(this.table === "guild_missions" ? { accepted_at: null, completed_at: null, failed_at: null } : {}),
          ...(this.table === "combat_logs" ? { drops: [], tactics_used: [] } : {}),
          ...(this.table === "inventory_items" ? { storage_location: "mochila" } : {}),
          ...item,
        };
        return base;
      });
      this.db[this.table] = [...inserted, ...tableRows];
      saveDb(this.db);
      if (this.wantSingle || this.wantMaybeSingle) {
        return { data: inserted[0] ?? null, error: null };
      }
      return { data: this.wantReturn ? inserted : null, error: null };
    }

    if (this.op === "upsert" && this.payload) {
      const inputs = Array.isArray(this.payload) ? this.payload : [this.payload];
      const nextRows = [...tableRows];
      const upserted: Row[] = [];

      for (const item of inputs) {
        const matchIdx = nextRows.findIndex((existing) =>
          this.conflictCols.every((col) => existing[col] === item[col])
        );
        if (matchIdx >= 0) {
          const merged: Row = {
            ...nextRows[matchIdx],
            ...item,
            updated_at: now,
          };
          nextRows[matchIdx] = merged;
          upserted.push(merged);
        } else {
          const created: Row = {
            id: crypto.randomUUID(),
            user_id: this.getUserId(),
            created_at: now,
            updated_at: now,
            ...item,
          };
          nextRows.unshift(created);
          upserted.push(created);
        }
      }

      this.db[this.table] = nextRows;
      saveDb(this.db);
      if (this.wantSingle || this.wantMaybeSingle) {
        return { data: upserted[0] ?? null, error: null };
      }
      return { data: this.wantReturn ? upserted : null, error: null };
    }

    if (this.op === "update" && this.payload && !Array.isArray(this.payload)) {
      const updates = this.payload;
      const updatedRows: Row[] = [];
      this.db[this.table] = tableRows.map((row) => {
        if (this.matches(row)) {
          const next = { ...row, ...updates, updated_at: now };
          updatedRows.push(next);
          return next;
        }
        return row;
      });
      saveDb(this.db);
      if (this.wantSingle) {
        return updatedRows[0]
          ? { data: updatedRows[0], error: null }
          : { data: null, error: { message: "Registro no encontrado" } };
      }
      if (this.wantMaybeSingle) {
        return { data: updatedRows[0] ?? null, error: null };
      }
      return { data: this.wantReturn ? updatedRows : null, error: null };
    }

    if (this.op === "delete") {
      this.db[this.table] = tableRows.filter((row) => !this.matches(row));
      saveDb(this.db);
      return { data: null, error: null };
    }

    // select
    let results = tableRows.filter((row) => this.matches(row));
    if (this.orders.length > 0) {
      results = [...results].sort((a, b) => {
        for (const ord of this.orders) {
          const va = a[ord.col];
          const vb = b[ord.col];
          if (va === vb) continue;
          if (va == null) return 1;
          if (vb == null) return -1;
          const cmp =
            typeof va === "number" && typeof vb === "number"
              ? va - vb
              : String(va).localeCompare(String(vb));
          if (cmp !== 0) return ord.ascending ? cmp : -cmp;
        }
        return 0;
      });
    }

    if (this.maxLimit !== null) {
      results = results.slice(0, this.maxLimit);
    }

    if (this.wantMaybeSingle) {
      return { data: results[0] ?? null, error: null };
    }

    if (this.wantSingle) {
      return results[0]
        ? { data: results[0], error: null }
        : { data: null, error: { message: "Registro no encontrado" } };
    }

    return { data: results, error: null };
  }

  then<TResult1 = QueryResult<any>, TResult2 = never>(
    onfulfilled?: ((value: QueryResult<any>) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
  ): PromiseLike<TResult1 | TResult2> {
    return Promise.resolve(this.execute()).then(onfulfilled, onrejected);
  }
}

function createMockSupabase(): SupabaseClient {
  console.warn("[AI Studio] Supabase credentials not configured — using localStorage mock");
  const db = loadDb();
  let currentSession: Session | null = getInitialSession();
  const listeners = new Set<(event: AuthChangeEvent, session: Session | null) => void>();

  const notify = (event: AuthChangeEvent, session: Session | null) => {
    for (const cb of listeners) {
      cb(event, session);
    }
  };

  const mockClient = {
    from: (table: string) =>
      new MockQueryBuilder(table, db, () => currentSession?.user?.id ?? DEMO_USER_ID),
    auth: {
      getSession: async () => ({
        data: { session: currentSession },
        error: null,
      }),
      onAuthStateChange: (
        callback: (event: AuthChangeEvent, session: Session | null) => void
      ) => {
        listeners.add(callback);
        return {
          data: {
            subscription: {
              unsubscribe: () => {
                listeners.delete(callback);
              },
            },
          },
        };
      },
      signUp: async ({ email }: { email: string; password: string }) => {
        const session = buildMockSession(email);
        currentSession = session;
        try {
          localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ email }));
        } catch {
          // Ignore
        }
        notify("SIGNED_IN", session);
        return { data: { user: session.user, session }, error: null };
      },
      signInWithPassword: async ({ email }: { email: string; password: string }) => {
        const session = buildMockSession(email);
        currentSession = session;
        try {
          localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ email }));
        } catch {
          // Ignore
        }
        notify("SIGNED_IN", session);
        return { data: { user: session.user, session }, error: null };
      },
      signOut: async () => {
        currentSession = null;
        try {
          localStorage.setItem(AUTH_STORAGE_KEY, "signed_out");
        } catch {
          // Ignore
        }
        notify("SIGNED_OUT", null);
        return { error: null };
      },
    },
  };

  return mockClient as unknown as SupabaseClient;
}

export const supabase: SupabaseClient =
  supabaseUrl && supabaseKey
    ? createClient(supabaseUrl, supabaseKey)
    : createMockSupabase();