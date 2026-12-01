import { useState } from "react";
import type {
  InventoryItem,
  ItemCategory,
  NewInventoryItem,
  StorageLocation,
} from "../hooks/useInventory";
import type { Chest } from "../hooks/useChests";
import InventoryForm from "./InventoryForm";

interface InventarioViewProps {
  items: InventoryItem[];
  criticalCount: number;
  averageDurability: number;
  chests: Chest[];
  loading: boolean;
  error: string | null;
  onAddItem: (input: NewInventoryItem) => Promise<{ error: string | null }>;
  onUpdateItem: (
    id: string,
    input: NewInventoryItem
  ) => Promise<{ error: string | null }>;
  onUseItem: (id: string) => Promise<void>;
  onRepairItem: (
    item: InventoryItem,
    chestId: string | null,
    cost: number
  ) => Promise<void>;
  onDeleteItem: (id: string) => Promise<void>;
}

type InventoryFilter = "all" | "critical" | ItemCategory;
type StorageFilter = "all" | StorageLocation;

const CATEGORY_META: Record<
  ItemCategory,
  { label: string; icon: string; badgeClass: string }
> = {
  equipamiento: {
    label: "EQUIPAMIENTO",
    icon: "checkroom",
    badgeClass: "bg-primary/20 text-primary border border-primary/40",
  },
  herramienta: {
    label: "HERRAMIENTA",
    icon: "construction",
    badgeClass: "bg-secondary/20 text-secondary border border-secondary/40",
  },
  consumible: {
    label: "CONSUMIBLE",
    icon: "science",
    badgeClass:
      "bg-tertiary-container/25 text-tertiary border border-tertiary/40",
  },
  hogar: {
    label: "HOGAR",
    icon: "chair",
    badgeClass:
      "bg-surface-container-highest text-on-surface-variant border border-outline-variant",
  },
};

function InventarioView({
  items,
  criticalCount,
  averageDurability,
  chests,
  loading,
  error,
  onAddItem,
  onUpdateItem,
  onUseItem,
  onRepairItem,
  onDeleteItem,
}: InventarioViewProps) {
  const [filter, setFilter] = useState<InventoryFilter>("all");
  const [storageFilter, setStorageFilter] = useState<StorageFilter>("all");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [repairingItem, setRepairingItem] = useState<InventoryItem | null>(
    null
  );
  const [repairCost, setRepairCost] = useState("0");
  const [repairChestId, setRepairChestId] = useState<string | null>(
    chests[0]?.id ?? null
  );
  const [repairingBusy, setRepairingBusy] = useState(false);

  const colorDurabilidad = (valor: number) => {
    if (valor > 70) return "bg-secondary shadow-[0_0_8px_#5de6ff]";
    if (valor > 30) return "bg-primary shadow-[0_0_8px_#ffe285]";
    return "bg-error shadow-[0_0_8px_#ffb4ab]";
  };

  function openCreate() {
    setEditingItem(null);
    setShowForm(true);
  }

  function openEdit(item: InventoryItem) {
    setEditingItem(item);
    setShowForm(true);
  }

  function openRepair(item: InventoryItem) {
    setRepairingItem(item);
    setRepairCost(
      item.replacement_cost != null ? String(item.replacement_cost) : "0"
    );
    setRepairChestId(chests[0]?.id ?? null);
  }

  async function handleConfirmRepair(e: React.FormEvent) {
    e.preventDefault();
    if (!repairingItem) return;
    const parsedCost = parseFloat(repairCost);
    const validCost = isNaN(parsedCost) || parsedCost < 0 ? 0 : parsedCost;

    setRepairingBusy(true);
    await onRepairItem(
      repairingItem,
      validCost > 0 ? repairChestId : null,
      validCost
    );
    setRepairingBusy(false);
    setRepairingItem(null);
  }

  const mochilaCount = items.filter(
    (item) => (item.storage_location ?? "mochila") === "mochila"
  ).length;
  const almacenCount = items.filter(
    (item) => item.storage_location === "almacen"
  ).length;

  const filteredItems = items.filter((item) => {
    const itemStorage = item.storage_location ?? "mochila";
    if (storageFilter !== "all" && itemStorage !== storageFilter) return false;
    if (filter === "critical" && item.durability > 30) return false;
    if (
      filter !== "all" &&
      filter !== "critical" &&
      item.category !== filter
    ) {
      return false;
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        item.name.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <>
      <section className="bg-surface-container-lowest border border-outline-variant/60 p-4 lg:p-6 shadow-xl flex flex-col gap-4">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-outline-variant/40">
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-secondary text-[22px]">
              inventory_2
            </span>
            <div>
              <h2 className="font-space font-bold text-lg text-primary tracking-wide">
                INVENTARIO DEL AVENTURERO
              </h2>
              <p className="font-space font-bold text-[10px] tracking-widest text-on-surface-variant">
                ÍTEMS: <span className="text-on-surface">{items.length}</span> ·
                ESTADO MEDIO:{" "}
                <span className="text-secondary">{averageDurability}%</span> ·
                CRÍTICOS:{" "}
                <span className={criticalCount > 0 ? "text-error" : "text-outline"}>
                  {criticalCount}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openCreate}
            className="self-start sm:self-auto flex items-center gap-1.5 px-3 py-1.5 bg-surface-container border border-secondary/50 text-secondary hover:bg-surface-container-high hover:border-secondary transition-colors font-space font-bold text-xs tracking-wider cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">add</span>
            NUEVO ÍTEM
          </button>
        </div>

        {/* Storage Location Filter (Mochila / Almacén / Todo) */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-outline-variant/30">
          <div
            role="group"
            aria-label="Filtrar por guardado"
            className="inline-flex items-center gap-1 p-1 bg-surface-container border border-outline-variant/40"
          >
            {(
              [
                { id: "all", label: `Todo (${items.length})` },
                { id: "mochila", label: `Mochila (${mochilaCount})` },
                { id: "almacen", label: `Almacén (${almacenCount})` },
              ] as const
            ).map((opt) => {
              const selected = storageFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setStorageFilter(opt.id)}
                  aria-pressed={selected}
                  className={`px-3 py-1.5 font-space font-bold text-[11px] tracking-wider whitespace-nowrap transition-colors cursor-pointer ${
                    selected
                      ? "bg-primary text-on-primary"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          <span className="font-geist text-xs text-on-surface-variant">
            {storageFilter === "mochila"
              ? "Uso diario accesible desde Quick-Add"
              : storageFilter === "almacen"
              ? "Objetos guardados en Hogar"
              : "Mostrando mochila y almacén"}
          </span>
        </div>

        {/* Filter Chips + Search */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "all", label: `TODOS (${items.length})` },
                { id: "critical", label: `CRÍTICOS (${criticalCount})` },
                { id: "equipamiento", label: "EQUIPAMIENTO" },
                { id: "herramienta", label: "HERRAMIENTAS" },
                { id: "consumible", label: "CONSUMIBLES" },
                { id: "hogar", label: "HOGAR" },
              ] as const
            ).map((f) => {
              const selected = filter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={`px-2.5 py-1 font-space font-bold text-[10px] tracking-widest transition-colors cursor-pointer ${
                    selected
                      ? "bg-surface-container-high text-primary border border-primary/50"
                      : "bg-surface-container text-outline hover:text-on-surface"
                  }`}
                >
                  {selected ? `[ ${f.label} ]` : f.label}
                </button>
              );
            })}
          </div>

          <div className="relative bg-surface-container border border-outline-variant/50 focus-within:border-secondary">
            <span className="material-symbols-outlined text-[16px] text-outline absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
              search
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar ítem o ubicación..."
              className="bg-transparent pl-8 pr-3 py-1.5 text-xs text-on-surface placeholder:text-outline focus:outline-none w-full md:w-56"
            />
          </div>
        </div>

        {loading && (
          <div className="font-space text-xs text-on-surface-variant text-center py-6 animate-pulse">
            Revisando mochilas y baúles...
          </div>
        )}

        {error && (
          <div className="bg-error-container/70 border border-error px-3 py-2 text-on-error-container text-xs font-space">
            ⚠ {error}
          </div>
        )}

        {!loading && filteredItems.length === 0 && (
          <div className="text-on-surface-variant text-sm text-center py-8 font-space bg-surface-container border border-outline-variant/30">
            🎒 No hay ítems en esta vista. Agregá el primero con el botón superior.
          </div>
        )}

        {/* Inventory Items List */}
        <ul className="space-y-2.5">
          {filteredItems.map((item) => {
            const meta = CATEGORY_META[item.category] ?? CATEGORY_META.hogar;
            const isCritical = item.durability <= 30;
            const costPerUse =
              item.replacement_cost != null &&
              item.replacement_cost > 0 &&
              item.uses_count > 0
                ? item.replacement_cost / item.uses_count
                : null;

            return (
              <li
                key={item.id}
                className={`bg-surface-container border p-3.5 hover:bg-surface-container-high transition-colors ${
                  isCritical
                    ? "border-error/60 shadow-[0_0_12px_rgba(255,180,171,0.12)]"
                    : "border-outline-variant/40"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-2.5">
                  <div className="flex items-start gap-3 min-w-0">
                    {/* Sprite or Category Icon Slot */}
                    <div className="w-11 h-11 bg-surface-container-lowest border border-outline-variant/60 flex items-center justify-center shrink-0 p-1">
                      {item.icon_path ? (
                        <img
                          src={item.icon_path}
                          alt={item.name}
                          className="w-8 h-8 object-contain"
                          style={{ imageRendering: "pixelated" }}
                        />
                      ) : (
                        <span className="material-symbols-outlined text-secondary text-[22px]">
                          {meta.icon}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-space font-bold text-sm text-on-surface">
                          {item.name}
                        </span>
                        <span
                          className={`font-space font-bold text-[10px] tracking-widest px-1.5 py-0.5 ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                        {isCritical && (
                          <span className="font-space font-bold text-[10px] tracking-widest px-1.5 py-0.5 bg-error-container text-on-error-container animate-pulse">
                            ⚠ DESGASTADO
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs text-on-surface-variant mt-1">
                        <span className="font-space font-bold text-[11px] text-secondary">
                          {item.storage_location === "almacen" ? "Almacén" : "Mochila"}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="flex items-center gap-1">
                          <span className="material-symbols-outlined text-[13px] text-primary">
                            location_on
                          </span>
                          {item.location}
                        </span>
                        <span>·</span>
                        <span className="font-space text-[11px]">
                          Usos: {item.uses_count}
                        </span>
                        {costPerUse !== null && (
                          <>
                            <span>·</span>
                            <span className="font-space text-[11px] text-primary">
                              ~${costPerUse.toFixed(2)}/uso
                            </span>
                          </>
                        )}
                      </div>
                      {item.notes && (
                        <p className="text-xs text-outline mt-1">{item.notes}</p>
                      )}
                    </div>
                  </div>

                  {/* Edit / Delete */}
                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-start">
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="px-2 py-1 bg-surface-container-lowest border border-outline-variant/50 text-on-surface-variant hover:border-primary hover:text-primary font-space text-xs cursor-pointer"
                      title="Editar ítem"
                    >
                      ✏️
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteItem(item.id)}
                      className="px-2 py-1 bg-surface-container-lowest border border-outline-variant/50 text-outline hover:border-error hover:text-error font-space text-xs cursor-pointer"
                      title="Eliminar ítem"
                    >
                      ✕
                    </button>
                  </div>
                </div>

                {/* Durability Bar */}
                <div className="flex items-center gap-3 mb-3">
                  <div className="flex-1 h-2.5 bg-surface-container-lowest border border-outline-variant/40 overflow-hidden p-0.5">
                    <div
                      className={`h-full transition-all duration-300 ${colorDurabilidad(
                        item.durability
                      )}`}
                      style={{ width: `${item.durability}%` }}
                    />
                  </div>
                  <span
                    className={`text-xs font-space font-bold shrink-0 ${
                      isCritical ? "text-error" : "text-primary"
                    }`}
                  >
                    {item.durability}%
                  </span>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={item.durability === 0}
                    onClick={() => onUseItem(item.id)}
                    className="px-3 py-1.5 bg-surface-container-lowest border border-secondary/60 text-secondary hover:bg-secondary hover:text-on-secondary disabled:opacity-40 disabled:cursor-not-allowed font-space font-bold text-[11px] tracking-wider transition-colors cursor-pointer"
                  >
                    ⚡ USAR (-10%)
                  </button>
                  {item.durability < 100 && (
                    <button
                      type="button"
                      onClick={() => openRepair(item)}
                      className="px-3 py-1.5 bg-primary text-on-primary font-space font-bold text-[11px] tracking-wider hover:brightness-110 transition-all cursor-pointer"
                    >
                      🔧 REPARAR / REPONER
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {showForm && (
        <InventoryForm
          item={editingItem ?? undefined}
          onSubmit={(input) =>
            editingItem ? onUpdateItem(editingItem.id, input) : onAddItem(input)
          }
          onCancel={() => {
            setShowForm(false);
            setEditingItem(null);
          }}
        />
      )}

      {/* Repair / Restock Modal (optionally logs chest expense) */}
      {repairingItem && (
        <div
          className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setRepairingItem(null)}
        >
          <div
            className="bg-surface-container-lowest border-2 border-primary/80 shadow-[0_0_32px_rgba(93,230,255,0.2)] p-6 w-full max-w-md"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-space font-bold text-primary text-sm tracking-wider mb-1">
              🔧 REPARAR / REPONER ÍTEM
            </h3>
            <p className="text-xs text-on-surface-variant mb-4">
              Restaura <strong className="text-on-surface">{repairingItem.name}</strong> al 100% de durabilidad.
            </p>

            <form onSubmit={handleConfirmRepair} className="space-y-4">
              <div>
                <label className="block font-space font-bold text-[10px] tracking-widest text-on-surface-variant mb-1">
                  COSTO DEL GASTO (0 SI FUE GRATIS)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={repairCost}
                  onChange={(e) => setRepairCost(e.target.value)}
                  className="w-full bg-surface-container-high border border-outline-variant px-3 py-2 text-sm font-space text-primary focus:border-secondary focus:outline-none"
                />
              </div>

              {parseFloat(repairCost) > 0 && chests.length > 0 && (
                <div>
                  <label className="block font-space font-bold text-[10px] tracking-widest text-on-surface-variant mb-2">
                    ¿DE QUÉ COFRE SALE EL GASTO?
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {chests.map((chest) => {
                      const isSelected = repairChestId === chest.id;
                      return (
                        <button
                          key={chest.id}
                          type="button"
                          onClick={() => setRepairChestId(chest.id)}
                          className={`flex items-center gap-2 px-3 py-1.5 bg-surface-container border-2 transition-all cursor-pointer ${
                            isSelected
                              ? "scale-[1.03]"
                              : "opacity-60 hover:opacity-100"
                          }`}
                          style={{ borderColor: chest.color }}
                        >
                          <img
                            src={chest.icon}
                            alt={chest.name}
                            className="w-4 h-4 object-contain"
                            style={{ imageRendering: "pixelated" }}
                          />
                          <span
                            className="font-space font-bold text-xs"
                            style={{ color: chest.color }}
                          >
                            {chest.name.toUpperCase()}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRepairingItem(null)}
                  className="flex-1 bg-surface-container border border-outline-variant text-on-surface-variant py-2 font-space font-bold text-xs hover:border-primary cursor-pointer"
                >
                  CANCELAR
                </button>
                <button
                  type="submit"
                  disabled={repairingBusy}
                  className="flex-1 bg-primary text-on-primary py-2 font-space font-bold text-xs tracking-wider hover:brightness-110 disabled:opacity-50 cursor-pointer"
                >
                  {repairingBusy ? "..." : "CONFIRMAR 100%"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export default InventarioView;