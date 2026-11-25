import { useState } from "react";
import type { Chest, ChestColor, NewChest } from "../hooks/useChests";

interface ChestFormProps {
  colors: ChestColor[];
  availablePercentage: number;
  chest?: Chest;
  onSubmit: (input: NewChest) => Promise<{ error: string | null }>;
  onDelete?: () => Promise<{ error: string | null }>;
  onCancel: () => void;
}

function ChestForm({
  colors,
  availablePercentage,
  chest,
  onSubmit,
  onDelete,
  onCancel,
}: ChestFormProps) {
  const isEditing = !!chest;

  const [name, setName] = useState(chest?.name ?? "");
  const [percentage, setPercentage] = useState(
    chest ? String(chest.percentage) : ""
  );
  const [selectedColor, setSelectedColor] = useState<ChestColor | null>(
    chest
      ? colors.find((c) => c.icon_path === chest.icon) ?? null
      : null
  );
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const maxPercentage = isEditing
    ? availablePercentage + (chest?.percentage ?? 0)
    : availablePercentage;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError("El nombre es obligatorio");
      return;
    }

    if (!selectedColor) {
      setError("Elegí un color para el cofre");
      return;
    }

    const parsedPercentage = parseFloat(percentage);
    if (isNaN(parsedPercentage) || parsedPercentage <= 0) {
      setError("El porcentaje debe ser mayor a 0");
      return;
    }

    if (parsedPercentage > maxPercentage) {
      setError(
        `Solo podés asignar hasta ${maxPercentage}% a este cofre. Ajustá el porcentaje.`
      );
      return;
    }

    setLoading(true);
    const { error: err } = await onSubmit({
      name: name.trim(),
      icon: selectedColor.icon_path,
      color: selectedColor.border_color,
      percentage: parsedPercentage,
    });
    setLoading(false);

    if (err) {
      setError(err);
    }
  }

  async function handleDelete() {
    if (!onDelete) return;
    setLoading(true);
    const { error: err } = await onDelete();
    setLoading(false);
    if (err) {
      setError(err);
      setConfirmDelete(false);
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
          {isEditing ? "✏️ EDITAR COFRE" : "✨ NUEVO COFRE"}
        </h2>

        {confirmDelete ? (
          <div className="space-y-4">
            <div className="bg-error-container/60 border border-error p-4">
              <div className="font-space font-bold text-error text-xs mb-2">
                ⚠️ ¿MANDAR AL CEMENTERIO?
              </div>
              <div className="text-on-surface-variant text-xs leading-relaxed">
                El cofre <strong className="text-on-surface">{chest?.name}</strong>{" "}
                va a pasar al Cementerio de Cofres. No se va a poder usar más,
                pero conserva su historial.
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="flex-1 bg-surface-container border border-outline-variant text-on-surface-variant py-2 font-space font-bold text-xs hover:border-primary cursor-pointer"
              >
                CANCELAR
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={loading}
                className="flex-1 bg-error-container border border-error text-on-error-container py-2 font-space font-bold text-xs hover:brightness-110 disabled:opacity-50 cursor-pointer"
              >
                {loading ? "..." : "SÍ, MANDAR"}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block font-space font-bold text-[10px] tracking-widest text-on-surface-variant mb-1">
                NOMBRE
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej: Viajes"
                maxLength={30}
                className="w-full bg-surface-container-high border border-outline-variant px-3 py-2 text-sm text-on-surface focus:border-secondary focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-space font-bold text-[10px] tracking-widest text-on-surface-variant mb-1">
                PORCENTAJE DE CADA INGRESO
              </label>
              <input
                type="number"
                step="1"
                min="0"
                max="100"
                value={percentage}
                onChange={(e) => setPercentage(e.target.value)}
                placeholder="0"
                className="w-full bg-surface-container-high border border-outline-variant px-3 py-2 text-sm font-space text-primary focus:border-secondary focus:outline-none"
              />
              <div className="text-on-surface-variant text-xs mt-1">
                Disponible para este cofre:{" "}
                <span className="text-primary font-space font-bold">
                  {maxPercentage}%
                </span>
              </div>
            </div>

            {/* User's custom pixel-art chest sprite selector */}
            <div>
              <label className="block font-space font-bold text-[10px] tracking-widest text-on-surface-variant mb-2">
                SPRITE Y COLOR DEL COFRE
              </label>
              <div className="grid grid-cols-5 md:grid-cols-6 gap-2 max-h-64 overflow-y-auto p-1 bg-surface-container-low border border-outline-variant/40">
                {colors.map((color) => {
                  const isSelected = selectedColor?.id === color.id;
                  return (
                    <button
                      key={color.id}
                      type="button"
                      onClick={() => setSelectedColor(color)}
                      className="aspect-square border-2 p-1.5 transition-all hover:scale-105 bg-surface-container-lowest cursor-pointer"
                      style={{
                        borderColor: isSelected ? "#fff" : color.border_color,
                        boxShadow: isSelected
                          ? `0 0 10px ${color.border_color}`
                          : undefined,
                      }}
                      title={color.name}
                    >
                      <img
                        src={color.icon_path}
                        alt={color.name}
                        className="w-full h-full object-contain"
                        style={{ imageRendering: "pixelated" }}
                      />
                    </button>
                  );
                })}
              </div>
              {selectedColor && (
                <div className="text-on-surface-variant text-xs mt-2">
                  Seleccionado:{" "}
                  <span
                    className="font-space font-bold"
                    style={{ color: selectedColor.border_color }}
                  >
                    {selectedColor.name}
                  </span>
                </div>
              )}
            </div>

            {error && (
              <div className="bg-error-container/70 border border-error px-3 py-2 text-on-error-container text-xs font-space">
                ⚠ {error}
              </div>
            )}

            <div className="flex gap-2 pt-2">
              {isEditing && onDelete && (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="bg-error-container/60 border border-error text-on-error-container py-2 px-4 font-space font-bold text-xs hover:bg-error-container cursor-pointer"
                  title="Mandar al Cementerio"
                >
                  🗑️
                </button>
              )}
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
                {loading ? "..." : isEditing ? "GUARDAR" : "CREAR"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default ChestForm;