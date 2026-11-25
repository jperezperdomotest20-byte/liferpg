import { useState } from "react";
import type { Debt } from "../hooks/useDebts";
import { getPendingAmount } from "../hooks/useDebts";

interface PaymentFormProps {
  debt: Debt;
  onSubmit: (
    amount: number,
    date: string,
    notes?: string
  ) => Promise<{ error: string | null; isSettled?: boolean }>;
  onCancel: () => void;
}

function PaymentForm({ debt, onSubmit, onCancel }: PaymentFormProps) {
  const pending = getPendingAmount(debt);

  const [amount, setAmount] = useState(pending.toFixed(2));
  const [date, setDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const parsed = parseFloat(amount);
    if (isNaN(parsed) || parsed <= 0) {
      setError("El monto debe ser mayor a 0");
      return;
    }

    if (parsed > pending + 0.01) {
      setError(`No podés pagar más de $${pending.toFixed(2)}`);
      return;
    }

    setLoading(true);
    const { error: err } = await onSubmit(parsed, date, notes.trim() || undefined);
    setLoading(false);

    if (err) {
      setError(err);
    } else {
      onCancel();
    }
  }

  const isReceiving = debt.direction === "they_owe_me";

  return (
    <div
      className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto"
      onClick={onCancel}
    >
      <div
        className="bg-surface-container-lowest border-2 border-primary/80 shadow-[0_0_32px_rgba(93,230,255,0.2)] p-6 w-full max-w-md my-8"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="font-space font-bold text-primary text-sm tracking-wider mb-1">
          💰 REGISTRAR PAGO
        </h2>
        <p className="text-on-surface-variant text-xs mb-4">
          {isReceiving
            ? `${debt.person_name} te devuelve`
            : `Le pagás a ${debt.person_name}`}
        </p>

        <div className="bg-surface-container border border-outline-variant/50 p-3 mb-4">
          <div className="flex justify-between text-xs mb-1">
            <span className="text-on-surface-variant">Total</span>
            <span className="text-on-surface font-space font-bold">
              ${debt.amount_total.toFixed(2)}
            </span>
          </div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-on-surface-variant">Ya pagado</span>
            <span className="text-on-surface font-space font-bold">
              ${debt.amount_paid.toFixed(2)}
            </span>
          </div>
          <div className="flex justify-between text-xs border-t border-outline-variant/50 pt-1 mt-1">
            <span className="text-on-surface-variant">Pendiente</span>
            <span className="text-primary font-space font-bold">
              ${pending.toFixed(2)}
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-space font-bold text-[10px] tracking-widest text-on-surface-variant mb-1">
                MONTO
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                max={pending}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                autoFocus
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
              NOTAS <span className="opacity-60">(opcional)</span>
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ej: pago parcial"
              maxLength={100}
              className="w-full bg-surface-container-high border border-outline-variant px-3 py-2 text-sm text-on-surface focus:border-secondary focus:outline-none"
            />
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setAmount(pending.toFixed(2))}
              className="flex-1 bg-surface-container border border-outline-variant text-on-surface-variant px-2 py-1.5 text-xs font-space hover:border-primary cursor-pointer"
            >
              Pagar todo
            </button>
            <button
              type="button"
              onClick={() => setAmount((pending / 2).toFixed(2))}
              className="flex-1 bg-surface-container border border-outline-variant text-on-surface-variant px-2 py-1.5 text-xs font-space hover:border-primary cursor-pointer"
            >
              Mitad
            </button>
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
              {loading ? "..." : "REGISTRAR"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default PaymentForm;