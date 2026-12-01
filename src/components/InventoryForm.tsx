import { useState } from "react";
import type {
  InventoryItem,
  ItemCategory,
  NewInventoryItem,
  StorageLocation,
} from "../hooks/useInventory";

interface InventoryFormProps {
  item?: InventoryItem;
  onSubmit: (input: NewInventoryItem) => Promise<{ error: string | null }>;
  onCancel: () => void;
}

const CATEGORIES: Array<{ id: ItemCategory; label: string; icon: string }> = [
  { id: "equipamiento", label: "Equipamiento", icon: "checkroom" },
  { id: "herramienta", label: "Herramienta", icon: "construction" },
  { id: "consumible", label: "Consumible", icon: "science" },
  { id: "hogar", label: "Hogar", icon: "chair" },
];

function InventoryForm({ item, onSubmit, onCancel }: InventoryFormProps) {
  const isEditing = !!item;

  const [name, setName] = useState(item?.name ?? "");
  const [location, setLocation] = useState(item?.location ?? "");
  const [category, setCategory] = useState<ItemCategory>(
    item?.category ?? "equipamiento"
  );
  const [storageLocation, setStorageLocation] = useState<StorageLocation>(
    item?.storage_location ?? "mochila"
  );
  const [durability, setDurability] = useState(
    item ? String(item.durability) : "100"
  );
  const [replacementCost, setReplacementCost] = useState(
    item?.replacement_cost != null ? String(item.replacement_cost) : ""
  );
  const [iconPath, setIconPath] = useState(item?.icon_path ?? "");
  const [notes, setNotes] = useState(item?.notes ?? "");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError("El nombre del ítem es obligatorio");
      return;
    }

    if (!location.trim()) {
      setError("La ubicación es obligatoria (ej: Mochila, Placard)");
      return;
    }

    const parsedDurability = parseInt(durability, 10);
    if (
      isNaN(parsedDurability) ||
      parsedDurability < 0 ||
      parsedDurability > 100
    ) {
      setError("La durabilidad debe estar entre 0 y 100");
      return;
    }

    const parsedCost = replacementCost.trim()
      ? parseFloat(replacementCost)
      : null;
    if (parsedCost !== null && (isNaN(parsedCost) || parsedCost < 0)) {
      setError("El costo de reposición debe ser un número válido");
      return;
    }

    setLoading(true);
    const { error: err } = await onSubmit({
      name: name.trim(),
      location: location.trim(),
      category,
      storage_location: storageLocation,
      durability: parsedDurability,
      replacement_cost: parsedCost,
      icon_path: iconPath.trim() || null,
      notes: notes.trim() || undefined,
    });
    setLoading(false);

    if (err) {
      setError(err);
    } else {
      onCancel();
    }
  }

  return (
    <div
      className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto"
      onClick={onCancel}
    >
      <div
        className="bg-surface-container-lowest border-2 border-primary/80 shadow-[0_0_32px_rgba(93,230,255,0.2)] p-6 w-full max-w-lg my-8"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="font-space font-bold text-primary text-sm tracking-wider mb-4">
          {isEditing ? "✏️ EDITAR ÍTEM DEL INVENTARIO" : "🎒 NUEVO ÍTEM"}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block font-space font-bold text-[10px] tracking-widest text-on-surface-variant mb-1">
              CATEGORÍA
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {CATEGORIES.map((cat) => {
                const selected = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`py-2 px-2 border text-[11px] font-space font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                      selected
                        ? "bg-secondary text-on-secondary border-secondary"
                        : "bg-surface-container border-outline-variant text-outline hover:text-on-surface"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[14px]">
                      {cat.icon}
                    </span>
                    <span className="truncate">{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block font-space font-bold text-[10px] tracking-widest text-on-surface-variant mb-1">
              GUARDADO EN
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: "mochila", label: "MOCHILA (USO DIARIO)", icon: "backpack" },
                  { id: "almacen", label: "ALMACÉN (HOGAR)", icon: "home_storage" },
                ] as const
              ).map((opt) => {
                const selected = storageLocation === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setStorageLocation(opt.id)}
                    aria-pressed={selected}
                    className={`py-2 px-2.5 border text-[11px] font-space font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      selected
                        ? "bg-primary text-on-primary border-primary"
                        : "bg-surface-container border-outline-variant text-outline hover:text-on-surface"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[15px]">
                      {opt.icon}
                    </span>
                    <span className="truncate">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-space font-bold text-[10px] tracking-widest text-on-surface-variant mb-1">
                NOMBRE
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej: Auriculares"
                maxLength={50}
                className="w-full bg-surface-container-high border border-outline-variant px-3 py-2 text-sm text-on-surface focus:border-secondary focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-space font-bold text-[10px] tracking-widest text-on-surface-variant mb-1">
                UBICACIÓN
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Ej: Mochila, Placard..."
                maxLength={40}
                className="w-full bg-surface-container-high border border-outline-variant px-3 py-2 text-sm text-on-surface focus:border-secondary focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-space font-bold text-[10px] tracking-widest text-on-surface-variant mb-1">
                DURABILIDAD ({durability}%)
              </label>
              <input
                type="range"
                min="0"
                max="100"
                value={durability}
                onChange={(e) => setDurability(e.target.value)}
                className="w-full accent-secondary mt-2 cursor-pointer"
              />
            </div>

            <div>
              <label className="block font-space font-bold text-[10px] tracking-widest text-on-surface-variant mb-1">
                COSTO REPOSICIÓN <span className="opacity-60">(opcional)</span>
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={replacementCost}
                onChange={(e) => setReplacementCost(e.target.value)}
                placeholder="0.00"
                className="w-full bg-surface-container-high border border-outline-variant px-3 py-2 text-sm font-space text-primary focus:border-secondary focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-space font-bold text-[10px] tracking-widest text-on-surface-variant mb-1">
              RUTA DE SPRITE PIXEL-ART{" "}
              <span className="opacity-60">(opcional, ej: /items/espada.png)</span>
            </label>
            <input
              type="text"
              value={iconPath}
              onChange={(e) => setIconPath(e.target.value)}
              placeholder="/items/mi-sprite.png"
              className="w-full bg-surface-container-high border border-outline-variant px-3 py-2 text-xs font-space text-on-surface focus:border-secondary focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-space font-bold text-[10px] tracking-widest text-on-surface-variant mb-1">
              NOTAS <span className="opacity-60">(opcional)</span>
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Garantía, talla, fecha de compra..."
              maxLength={120}
              className="w-full bg-surface-container-high border border-outline-variant px-3 py-2 text-sm text-on-surface focus:border-secondary focus:outline-none"
            />
          </div>

          {error && (
            <div className="bg-error-container/70 border border-error px-3 py-2 text-on-error-container text-xs font-space">
              ⚠ {error}
            </div>
          )}

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 bg-surface-container border border-outline-variant text-on-surface-variant py-2 font-space font-bold text-xs hover:border-primary cursor-pointer"
            >
              CANCELAR
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-primary text-on-primary py-2 font-space font-bold text-xs tracking-wider hover:brightness-110 disabled:opacity-50 cursor-pointer"
            >
              {loading ? "..." : isEditing ? "GUARDAR" : "AGREGAR ÍTEM"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default InventoryForm;
