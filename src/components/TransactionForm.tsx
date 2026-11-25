import { useMemo, useState } from "react";
import type {
  GroupedTransactionInput,
  NewTransaction,
} from "../hooks/useTransactions";
import type { Chest } from "../hooks/useChests";

interface TransactionFormProps {
  chests: Chest[];
  onSubmit: (input: NewTransaction) => Promise<{ error: string | null }>;
  onSubmitGroup: (
    input: GroupedTransactionInput
  ) => Promise<{ error: string | null }>;
}

function TransactionForm({
  chests,
  onSubmit,
  onSubmitGroup,
}: TransactionFormProps) {
  const [type, setType] = useState<"income" | "expense">("expense");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [selectedChestId, setSelectedChestId] = useState<string | null>(
    chests[0]?.id ?? null
  );
  const [distributeAutomatically, setDistributeAutomatically] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const effectiveChestId =
    selectedChestId && chests.some((c) => c.id === selectedChestId)
      ? selectedChestId
      : chests[0]?.id ?? null;

  const totalPercentage = chests.reduce((acc, c) => acc + c.percentage, 0);
  const percentagesValid = Math.abs(totalPercentage - 100) < 0.01;

  const preview = useMemo(() => {
    const parsedAmount = parseFloat(amount);
    if (
      isNaN(parsedAmount) ||
      parsedAmount <= 0 ||
      type !== "income" ||
      !distributeAutomatically
    ) {
      return [];
    }

    return chests
      .filter((c) => c.percentage > 0)
      .map((chest) => ({
        chest,
        amount: (parsedAmount * chest.percentage) / 100,
      }));
  }, [amount, type, distributeAutomatically, chests]);

  const unassignedAmount = useMemo(() => {
    const parsedAmount = parseFloat(amount);
    if (
      isNaN(parsedAmount) ||
      parsedAmount <= 0 ||
      type !== "income" ||
      !distributeAutomatically
    ) {
      return 0;
    }
    const assigned = preview.reduce((acc, p) => acc + p.amount, 0);
    return parsedAmount - assigned;
  }, [amount, type, distributeAutomatically, preview]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setError("El monto debe ser un número mayor a 0");
      return;
    }

    if (!description.trim()) {
      setError("La descripción es obligatoria");
      return;
    }

    if (type === "expense" && !effectiveChestId) {
      setError("Elegí un cofre de donde sale el gasto");
      return;
    }

    if (
      type === "income" &&
      distributeAutomatically &&
      !percentagesValid
    ) {
      setError(
        `Los porcentajes suman ${totalPercentage}%. Ajustalos a 100% antes de repartir.`
      );
      return;
    }

    if (type === "income" && !distributeAutomatically && !effectiveChestId) {
      setError("Elegí a qué cofre va el ingreso");
      return;
    }

    setLoading(true);

    if (type === "expense") {
      const { error: err } = await onSubmit({
        type: "expense",
        amount: parsedAmount,
        description: description.trim(),
        date,
        chest_id: effectiveChestId,
      });
      setLoading(false);
      if (err) {
        setError(err);
        return;
      }
    } else if (distributeAutomatically) {
      const parts: { amount: number; chest_id: string | null }[] = preview.map(
        (p) => ({
          amount: p.amount,
          chest_id: p.chest.id,
        })
      );

      if (unassignedAmount > 0.01) {
        parts.push({
          amount: unassignedAmount,
          chest_id: null,
        });
      }

      const { error: err } = await onSubmitGroup({
        type: "income",
        description: description.trim(),
        date,
        parts,
      });
      setLoading(false);
      if (err) {
        setError(err);
        return;
      }
    } else {
      const { error: err } = await onSubmit({
        type: "income",
        amount: parsedAmount,
        description: description.trim(),
        date,
        chest_id: effectiveChestId,
      });
      setLoading(false);
      if (err) {
        setError(err);
        return;
      }
    }

    setAmount("");
    setDescription("");
    setDate(new Date().toISOString().split("T")[0]);
  }

  return (
    <section className="bg-surface-container-low border border-outline-variant/60 p-4 lg:p-6 shadow-xl relative">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-primary text-[20px]">
            swap_horiz
          </span>
          <h2 className="font-space font-bold text-lg text-on-surface tracking-wide">
            REGISTRAR MOVIMIENTO
          </h2>
        </div>

        {/* Type Selector Switches */}
        <div className="flex items-center bg-surface-container-lowest border border-outline-variant/50 p-0.5 shadow-inner self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setType("expense")}
            className={`px-4 py-1 font-space font-bold text-xs tracking-wider transition-all cursor-pointer ${
              type === "expense"
                ? "bg-error-container text-on-error-container shadow-[0_0_8px_rgba(255,180,171,0.35)]"
                : "text-outline hover:text-error"
            }`}
          >
            [ - GASTO ]
          </button>
          <button
            type="button"
            onClick={() => setType("income")}
            className={`px-4 py-1 font-space font-bold text-xs tracking-wider transition-all cursor-pointer ${
              type === "income"
                ? "bg-secondary text-on-secondary shadow-[0_0_8px_#5de6ff]"
                : "text-outline hover:text-secondary"
            }`}
          >
            [ + INGRESO ]
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {/* Fields Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="flex flex-col gap-1">
            <label
              className="font-space font-bold text-[10px] tracking-widest text-on-surface-variant"
              htmlFor="tx-amount"
            >
              MONTO EN ORO
            </label>
            <div className="relative flex items-center bg-surface-container-lowest border border-outline-variant/50 shadow-inner focus-within:border-primary">
              <span className="pl-3 font-space font-bold text-xs text-primary">
                $
              </span>
              <input
                id="tx-amount"
                type="number"
                step="0.01"
                min="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                placeholder="0.00"
                className="w-full bg-transparent px-2.5 py-2 font-space font-bold text-xs text-primary placeholder:text-outline focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1 sm:col-span-1 lg:col-span-2">
            <label
              className="font-space font-bold text-[10px] tracking-widest text-on-surface-variant"
              htmlFor="tx-description"
            >
              DESCRIPCIÓN DE LA HAZAÑA
            </label>
            <input
              id="tx-description"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              placeholder="Ej. Compra de pociones en el mercado..."
              className="w-full bg-surface-container-lowest border border-outline-variant/50 px-3 py-2 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-secondary shadow-inner"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              className="font-space font-bold text-[10px] tracking-widest text-on-surface-variant"
              htmlFor="tx-date"
            >
              FECHA REGISTRO
            </label>
            <input
              id="tx-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="w-full bg-surface-container-lowest border border-outline-variant/50 px-3 py-2 font-space font-bold text-xs text-on-surface focus:outline-none focus:border-secondary shadow-inner"
            />
          </div>
        </div>

        {/* Automate Percent Split Toggle (Income only) */}
        {type === "income" && chests.length > 0 && (
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-surface-container border border-outline-variant/40 p-3">
            <label className="flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={distributeAutomatically}
                onChange={(e) => setDistributeAutomatically(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-4 h-4 bg-surface-container-lowest border border-outline-variant peer-checked:bg-primary peer-checked:border-primary flex items-center justify-center shadow-inner shrink-0">
                {distributeAutomatically && (
                  <span className="font-space font-bold text-[10px] text-on-primary">
                    X
                  </span>
                )}
              </div>
              <span className="font-space font-bold text-[10px] tracking-wider text-on-surface">
                REPARTIR AUTOMÁTICAMENTE SEGÚN PORCENTAJES GREMIALES (
                {chests.map((c) => `${c.percentage}%`).join(" / ")})
              </span>
            </label>

            {/* Dynamic Split Projection Preview with user's custom chest sprites */}
            {distributeAutomatically && preview.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 font-space font-bold text-[10px]">
                {preview.map((p) => (
                  <span
                    key={p.chest.id}
                    className="flex items-center gap-1 px-2 py-0.5 bg-surface-container-lowest border"
                    style={{
                      borderColor: p.chest.color,
                      color: p.chest.color,
                    }}
                  >
                    <img
                      src={p.chest.icon}
                      alt={p.chest.name}
                      className="w-3.5 h-3.5 object-contain"
                      style={{ imageRendering: "pixelated" }}
                    />
                    ${p.amount.toFixed(0)} {p.chest.name.slice(0, 4)}
                  </span>
                ))}
                {unassignedAmount > 0.01 && (
                  <span className="px-2 py-0.5 bg-surface-container-lowest border border-outline-variant text-on-surface-variant">
                    ${unassignedAmount.toFixed(0)} Sin asignar
                  </span>
                )}
              </div>
            )}
          </div>
        )}

        {/* Warning if percentages don't sum to 100 */}
        {type === "income" &&
          distributeAutomatically &&
          chests.length > 0 &&
          !percentagesValid && (
            <div className="bg-error-container/60 border border-error px-3 py-2 text-on-error-container text-xs font-space">
              ⚠ Los porcentajes suman {totalPercentage}%. Ajustalos a 100% para poder repartir.
            </div>
          )}

        {/* Chest Selector (for expense OR manual income) preserving custom chest sprites */}
        {(type === "expense" ||
          (type === "income" && !distributeAutomatically)) &&
          chests.length > 0 && (
            <div>
              <label className="block font-space font-bold text-[10px] tracking-widest text-on-surface-variant mb-2">
                {type === "expense"
                  ? "¿DE QUÉ COFRE SALE EL GASTO?"
                  : "¿A QUÉ COFRE ENTRA EL INGRESO?"}
              </label>
              <div className="flex flex-wrap gap-2">
                {chests.map((chest) => {
                  const isSelected = effectiveChestId === chest.id;
                  return (
                    <button
                      key={chest.id}
                      type="button"
                      onClick={() => setSelectedChestId(chest.id)}
                      className={`flex items-center gap-2 px-3 py-2 bg-surface-container-lowest border-2 transition-all cursor-pointer ${
                        isSelected
                          ? "scale-[1.03] shadow-md"
                          : "opacity-60 hover:opacity-100"
                      }`}
                      style={{
                        borderColor: chest.color,
                        boxShadow: isSelected
                          ? `0 0 12px ${chest.color}44`
                          : undefined,
                      }}
                    >
                      <img
                        src={chest.icon}
                        alt={chest.name}
                        className="w-6 h-6 object-contain"
                        style={{ imageRendering: "pixelated" }}
                      />
                      <span
                        className="font-space font-bold text-xs tracking-wider"
                        style={{ color: chest.color }}
                      >
                        {chest.name.toUpperCase()}
                      </span>
                      <span
                        className="font-space text-[10px] opacity-80"
                        style={{ color: chest.color }}
                      >
                        ${chest.balance.toFixed(0)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

        {error && (
          <div className="bg-error-container/70 border border-error px-3 py-2 text-on-error-container text-xs font-space">
            ⚠ {error}
          </div>
        )}

        {/* Confirm Battle Action CTA */}
        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 bg-primary text-on-primary font-space font-bold text-sm sm:text-base tracking-wider flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(255,226,133,0.3)] hover:brightness-110 active:translate-y-0.5 disabled:opacity-50 transition-all cursor-pointer"
        >
          <span
            className="material-symbols-outlined text-[20px]"
            style={{ fontVariationSettings: "'FILL' 1" }}
          >
            play_arrow
          </span>
          <span>
            {loading
              ? "GUARDANDO EN EL LIBRO..."
              : "[ ✦ REGISTRAR MOVIMIENTO EN EL LIBRO ]"}
          </span>
        </button>
      </form>
    </section>
  );
}

export default TransactionForm;