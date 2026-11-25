import { useState } from "react";
import type { NewDebt } from "../hooks/useDebts";
import type { Chest } from "../hooks/useChests";

interface DebtFormProps {
  chests: Chest[];
  onSubmit: (input: NewDebt) => Promise<{ error: string | null }>;
  onCancel: () => void;
}

function DebtForm({ chests, onSubmit, onCancel }: DebtFormProps) {
  const [direction, setDirection] = useState<"they_owe_me" | "i_owe_them">(
    "they_owe_me"
  );
  const [personName, setPersonName] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [selectedChestId, setSelectedChestId] = useState<string | null>(
    chests[0]?.id ?? null
  );
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!personName.trim()) {
      setError("El nombre de la persona es obligatorio");
      return;
    }

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setError("El monto debe ser un número mayor a 0");
      return;
    }

    if (!selectedChestId) {
      setError("Elegí un cofre para asociar la deuda");
      return;
    }

    setLoading(true);
    const { error: err } = await onSubmit({
      direction,
      person_name: personName.trim(),
      amount_total: parsedAmount,
      description: description.trim() || undefined,
      notes: notes.trim() || undefined,
      date_started: date,
      chest_id: selectedChestId,
    });
    setLoading(false);

    if (err) {
      setError(err);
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
          🤝 NUEVA DEUDA / PACTO
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block font-space font-bold text-[10px] tracking-widest text-on-surface-variant mb-1">
              TIPO
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setDirection("they_owe_me")}
                className={`flex-1 py-2 border text-xs font-space font-bold transition-all cursor-pointer ${
                  direction === "they_owe_me"
                    ? "bg-secondary text-on-secondary border-secondary"
                    : "bg-surface-container border-outline-variant text-outline"
                }`}
              >
                💰 ME DEBEN
              </button>
              <button
                type="button"
                onClick={() => setDirection("i_owe_them")}
                className={`flex-1 py-2 border text-xs font-space font-bold transition-all cursor-pointer ${
                  direction === "i_owe_them"
                    ? "bg-error-container text-on-error-container border-error"
                    : "bg-surface-container border-outline-variant text-outline"
                }`}
              >
                💸 DEBO
              </button>
            </div>
          </div>

          <div>
            <label className="block font-space font-bold text-[10px] tracking-widest text-on-surface-variant mb-1">
              PERSONA
            </label>
            <input
              type="text"
              value={personName}
              onChange={(e) => setPersonName(e.target.value)}
              placeholder="Ej: Juan"
              maxLength={40}
              className="w-full bg-surface-container-high border border-outline-variant px-3 py-2 text-sm text-on-surface focus:border-secondary focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-space font-bold text-[10px] tracking-widest text-on-surface-variant mb-1">
                MONTO
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full bg-surface-container-high border border-outline-variant px-3 py-2 text-sm font-space text-primary focus:border-secondary focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-space font-bold text-[10px] tracking-widest text-on-surface-variant mb-1">
                FECHA
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-surface-container-high border border-outline-variant px-3 py-2 text-xs font-space text-on-surface focus:border-secondary focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-space font-bold text-[10px] tracking-widest text-on-surface-variant mb-1">
              DESCRIPCIÓN <span className="opacity-60">(opcional)</span>
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ej: Almuerzo, cine..."
              maxLength={100}
              className="w-full bg-surface-container-high border border-outline-variant px-3 py-2 text-sm text-on-surface focus:border-secondary focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-space font-bold text-[10px] tracking-widest text-on-surface-variant mb-2">
              {direction === "they_owe_me"
                ? "¿DE QUÉ COFRE SALE EL PRÉSTAMO?"
                : "¿A QUÉ COFRE ENTRA EL PRÉSTAMO?"}
            </label>
            <div className="flex flex-wrap gap-2">
              {chests.map((chest) => {
                const isSelected = selectedChestId === chest.id;
                return (
                  <button
                    key={chest.id}
                    type="button"
                    onClick={() => setSelectedChestId(chest.id)}
                    className={`flex items-center gap-2 px-3 py-2 bg-surface-container border-2 transition-all cursor-pointer ${
                      isSelected ? "scale-[1.03]" : "opacity-60 hover:opacity-100"
                    }`}
                    style={{ borderColor: chest.color }}
                  >
                    <img
                      src={chest.icon}
                      alt={chest.name}
                      className="w-5 h-5 object-contain"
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

          <div>
            <label className="block font-space font-bold text-[10px] tracking-widest text-on-surface-variant mb-1">
              NOTAS <span className="opacity-60">(opcional)</span>
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              maxLength={300}
              placeholder="Cualquier detalle extra..."
              className="w-full bg-surface-container-high border border-outline-variant px-3 py-2 text-sm text-on-surface focus:border-secondary focus:outline-none resize-none"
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
              {loading ? "..." : "CREAR"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default DebtForm;