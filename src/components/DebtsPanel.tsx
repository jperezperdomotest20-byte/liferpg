import { useState } from "react";
import {
  getPendingAmount,
  getProgress,
  type Debt,
} from "../hooks/useDebts";
import type { Chest } from "../hooks/useChests";

interface DebtsPanelProps {
  debts: Debt[];
  activeDebts: Debt[];
  settledDebts: Debt[];
  loading: boolean;
  error: string | null;
  totalTheyOweMe: number;
  totalIOweThem: number;
  chests: Chest[];
  onAddClick: () => void;
  onPayClick: (debt: Debt) => void;
}

function DebtsPanel({
  debts,
  activeDebts,
  settledDebts,
  loading,
  error,
  totalTheyOweMe,
  totalIOweThem,
  chests,
  onAddClick,
  onPayClick,
}: DebtsPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [showSettled, setShowSettled] = useState(false);

  function getChestForDebt(debt: Debt): Chest | undefined {
    if (!debt.chest_id) return undefined;
    return chests.find((c) => c.id === debt.chest_id);
  }

  const groupedActive = activeDebts.reduce<Record<string, Debt[]>>(
    (acc, debt) => {
      const key = debt.person_name.toLowerCase();
      if (!acc[key]) acc[key] = [];
      acc[key].push(debt);
      return acc;
    },
    {}
  );

  function formatDate(dateStr: string) {
    const [y, m, d] = dateStr.split("-");
    return `${d}/${m}/${y}`;
  }

  return (
    <section className="bg-surface-container border border-outline-variant/60 shadow-md overflow-hidden">
      {/* Header Quest Bar */}
      <div className="p-3 sm:p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-3 text-left hover:opacity-90 transition-opacity cursor-pointer flex-1"
        >
          <div className="w-9 h-9 bg-surface-container-highest border border-outline-variant/50 flex items-center justify-center text-primary shrink-0">
            <span className="material-symbols-outlined text-[20px]">
              assignment
            </span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-space font-bold text-xs sm:text-sm tracking-wider text-on-surface">
                LIBRO DE DEUDAS (PACTOS & PRÉSTAMOS)
              </h3>
              {activeDebts.length > 0 && (
                <span className="bg-error-container text-on-error-container font-space font-bold text-[10px] px-1.5 py-0.5">
                  {activeDebts.length}
                </span>
              )}
              <span className="font-space text-[10px] text-outline">
                {isOpen ? "▼" : "▶"}
              </span>
            </div>
            <p className="text-xs text-on-surface-variant">
              Compromisos financieros pendientes con camaradas
            </p>
          </div>
        </button>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto justify-end">
          <div className="flex items-center gap-1.5 bg-surface-container-low border border-outline-variant/40 px-2.5 py-1">
            <span className="font-space font-bold text-[10px] text-outline">
              TE DEBEN:
            </span>
            <span className="font-space font-bold text-xs text-secondary">
              ${totalTheyOweMe.toFixed(2)}
            </span>
          </div>
          <div className="flex items-center gap-1.5 bg-surface-container-low border border-outline-variant/40 px-2.5 py-1">
            <span className="font-space font-bold text-[10px] text-outline">
              DEBES:
            </span>
            <span
              className={`font-space font-bold text-xs ${
                totalIOweThem > 0 ? "text-error" : "text-outline"
              }`}
            >
              ${totalIOweThem.toFixed(2)}
            </span>
          </div>
          <button
            type="button"
            onClick={onAddClick}
            className="px-3 py-1.5 bg-surface-container-high border border-primary/50 text-primary hover:bg-primary hover:text-on-primary font-space font-bold text-[11px] tracking-wider transition-colors cursor-pointer"
          >
            + NUEVA DEUDA
          </button>
        </div>
      </div>

      {/* Collapsible Quest Details */}
      {isOpen && (
        <div className="border-t border-outline-variant/50 p-4 bg-surface-container-low">
          {loading && (
            <div className="text-on-surface-variant font-space text-xs text-center py-4">
              Cargando pactos y deudas...
            </div>
          )}

          {error && (
            <div className="bg-error-container/70 border border-error px-3 py-2 text-on-error-container text-xs font-space mb-3">
              ⚠ {error}
            </div>
          )}

          {!loading && activeDebts.length === 0 && debts.length === 0 && (
            <div className="text-on-surface-variant text-sm text-center py-6 font-space">
              📭 No hay deudas registradas todavía.
            </div>
          )}

          {Object.entries(groupedActive).map(([personKey, personDebts]) => {
            const personName = personDebts[0].person_name;
            const totalTheyOwe = personDebts
              .filter((d) => d.direction === "they_owe_me")
              .reduce((acc, d) => acc + getPendingAmount(d), 0);
            const totalIOwe = personDebts
              .filter((d) => d.direction === "i_owe_them")
              .reduce((acc, d) => acc + getPendingAmount(d), 0);

            return (
              <div
                key={personKey}
                className="mb-3 bg-surface-container-lowest border border-outline-variant/50 p-3"
              >
                <div className="flex justify-between items-center mb-2">
                  <div className="font-space font-bold text-xs tracking-wider text-on-surface">
                    👤 {personName.toUpperCase()}
                  </div>
                  <div className="flex items-center gap-3 font-space font-bold text-xs">
                    {totalTheyOwe > 0 && (
                      <span className="text-secondary">
                        +${totalTheyOwe.toFixed(2)}
                      </span>
                    )}
                    {totalIOwe > 0 && (
                      <span className="text-error">
                        -${totalIOwe.toFixed(2)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  {personDebts.map((debt) => {
                    const pending = getPendingAmount(debt);
                    const progress = getProgress(debt);
                    const chest = getChestForDebt(debt);

                    return (
                      <div
                        key={debt.id}
                        className="bg-surface-container border border-outline-variant/40 p-2.5"
                      >
                        <div className="flex justify-between items-start gap-2 mb-1">
                          <div className="flex-1 min-w-0">
                            <div className="text-on-surface text-sm font-medium">
                              {debt.description || "Sin descripción"}
                            </div>
                            <div className="text-on-surface-variant text-xs flex items-center gap-2 flex-wrap mt-0.5">
                              <span>
                                {debt.direction === "they_owe_me"
                                  ? "Te debe"
                                  : "Le debés"}
                              </span>
                              <span>·</span>
                              <span className="font-space text-[11px]">
                                {formatDate(debt.date_started)}
                              </span>
                              {chest && (
                                <>
                                  <span>·</span>
                                  <img
                                    src={chest.icon}
                                    alt={chest.name}
                                    className="w-4 h-4 object-contain"
                                    style={{ imageRendering: "pixelated" }}
                                  />
                                  <span
                                    className="font-space font-bold text-[11px]"
                                    style={{ color: chest.color }}
                                  >
                                    {chest.name}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div
                              className={`font-space font-bold text-sm ${
                                debt.direction === "they_owe_me"
                                  ? "text-secondary"
                                  : "text-error"
                              }`}
                            >
                              ${pending.toFixed(2)}
                            </div>
                            {debt.amount_paid > 0 && (
                              <div className="text-outline text-[11px] font-space">
                                de ${debt.amount_total.toFixed(2)}
                              </div>
                            )}
                          </div>
                        </div>

                        {debt.amount_paid > 0 && (
                          <div className="mt-2">
                            <div className="w-full h-1.5 bg-surface-container-lowest overflow-hidden">
                              <div
                                className="h-full bg-primary transition-all"
                                style={{ width: `${progress}%` }}
                              />
                            </div>
                            <div className="text-outline font-space text-[10px] mt-1 text-right">
                              {progress.toFixed(0)}% pagado
                            </div>
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => onPayClick(debt)}
                          className="mt-2 w-full bg-surface-container-lowest border border-primary/50 text-primary py-1.5 text-xs font-space font-bold tracking-wider hover:bg-primary hover:text-on-primary transition-colors cursor-pointer"
                        >
                          💰 REGISTRAR PAGO
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {settledDebts.length > 0 && (
            <div className="mt-4 pt-3 border-t border-outline-variant/40">
              <button
                type="button"
                onClick={() => setShowSettled(!showSettled)}
                className="w-full flex justify-between items-center text-on-surface-variant font-space text-xs hover:text-primary transition-colors cursor-pointer"
              >
                <span>
                  {showSettled ? "▼" : "▶"} Historial ({settledDebts.length}{" "}
                  saldadas)
                </span>
              </button>

              {showSettled && (
                <div className="mt-3 space-y-2">
                  {settledDebts.map((debt) => (
                    <div
                      key={debt.id}
                      className="flex justify-between items-center bg-surface-container-lowest border border-outline-variant/30 p-2.5 opacity-70"
                    >
                      <div>
                        <div className="text-on-surface text-sm">
                          {debt.person_name} -{" "}
                          {debt.description || "Sin descripción"}
                        </div>
                        <div className="text-outline text-xs font-space">
                          {formatDate(debt.date_started)} · Saldada
                        </div>
                      </div>
                      <div className="font-space font-bold text-xs text-secondary">
                        ✓ ${debt.amount_total.toFixed(2)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export default DebtsPanel;