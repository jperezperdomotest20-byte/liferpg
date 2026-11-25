import { useState } from "react";
import type {
  Transaction,
  NewTransaction,
  GroupedTransactionInput,
} from "../hooks/useTransactions";
import type { Chest } from "../hooks/useChests";
import type { Debt, NewDebt } from "../hooks/useDebts";
import TransactionForm from "./TransactionForm";
import DebtsPanel from "./DebtsPanel";
import DebtForm from "./DebtForm";
import PaymentForm from "./PaymentForm";

interface UseDebtsReturn {
  debts: Debt[];
  activeDebts: Debt[];
  settledDebts: Debt[];
  cancelledDebts: Debt[];
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
  addDebt: (input: NewDebt) => Promise<{ error: string | null; debtId?: string }>;
  totalTheyOweMe: number;
  totalIOweThem: number;
  addPayment: (
    debtId: string,
    amount: number,
    date: string,
    notes?: string
  ) => Promise<{ error: string | null; isSettled?: boolean }>;
}

interface ContableViewProps {
  transactions: Transaction[];
  chests: Chest[];
  loading: boolean;
  error: string | null;
  addTransaction: (input: NewTransaction) => Promise<{ error: string | null }>;
  addTransactionGroup: (
    input: GroupedTransactionInput
  ) => Promise<{ error: string | null }>;
  deleteTransaction: (id: string) => Promise<{ error: string | null }>;
  debts: UseDebtsReturn;
  reloadTransactions: () => Promise<void>;
}

type TxFilter = "all" | "income" | "expense";

function ContableView({
  transactions,
  chests,
  loading,
  error,
  addTransaction,
  addTransactionGroup,
  deleteTransaction,
  debts,
  reloadTransactions,
}: ContableViewProps) {
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [showDebtForm, setShowDebtForm] = useState(false);
  const [payingDebt, setPayingDebt] = useState<Debt | null>(null);
  const [filter, setFilter] = useState<TxFilter>("all");
  const [showAll, setShowAll] = useState(false);

  async function handleCreateDebt(input: NewDebt) {
    const { error } = await debts.addDebt(input);
    if (!error) {
      setShowDebtForm(false);
      await reloadTransactions();
    }
    return { error };
  }

  async function handleAddPayment(amount: number, date: string, notes?: string) {
    if (!payingDebt) return { error: "No hay deuda seleccionada" };
    const { error } = await debts.addPayment(payingDebt.id, amount, date, notes);
    if (!error) {
      setPayingDebt(null);
      await reloadTransactions();
    }
    return { error };
  }

  function toggleGroup(groupId: string) {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(groupId)) {
        next.delete(groupId);
      } else {
        next.add(groupId);
      }
      return next;
    });
  }

  function formatDate(dateStr: string) {
    const [y, m, d] = dateStr.split("-");
    return `${d}/${m}/${y}`;
  }

  const filteredTransactions =
    filter === "all"
      ? transactions
      : transactions.filter((t) => t.type === filter);

  type ListItem =
    | { kind: "single"; transaction: Transaction }
    | { kind: "group"; groupId: string; transactions: Transaction[] };

  const items: ListItem[] = [];
  const seenGroups = new Set<string>();

  for (const tx of filteredTransactions) {
    if (tx.group_id) {
      if (seenGroups.has(tx.group_id)) continue;
      seenGroups.add(tx.group_id);
      const groupTxs = filteredTransactions.filter(
        (t) => t.group_id === tx.group_id
      );
      items.push({
        kind: "group",
        groupId: tx.group_id,
        transactions: groupTxs,
      });
    } else {
      items.push({ kind: "single", transaction: tx });
    }
  }

  const visibleItems = showAll ? items : items.slice(0, 10);
  const hiddenCount = items.length - visibleItems.length;

  return (
    <div className="flex flex-col gap-6">
      <TransactionForm
        chests={chests}
        onSubmit={addTransaction}
        onSubmitGroup={addTransactionGroup}
      />

      <DebtsPanel
        debts={debts.debts}
        activeDebts={debts.activeDebts}
        settledDebts={debts.settledDebts}
        loading={debts.loading}
        error={debts.error}
        totalTheyOweMe={debts.totalTheyOweMe}
        totalIOweThem={debts.totalIOweThem}
        chests={chests}
        onAddClick={() => setShowDebtForm(true)}
        onPayClick={(debt) => setPayingDebt(debt)}
      />

      {showDebtForm && (
        <DebtForm
          chests={chests}
          onSubmit={handleCreateDebt}
          onCancel={() => setShowDebtForm(false)}
        />
      )}

      {payingDebt && (
        <PaymentForm
          debt={payingDebt}
          onSubmit={handleAddPayment}
          onCancel={() => setPayingDebt(null)}
        />
      )}

      {/* CRÓNICA DE TRANSACCIONES */}
      <section className="bg-surface-container-lowest border border-outline-variant/60 p-4 lg:p-6 shadow-xl flex flex-col gap-4">
        {/* Section Header + Filter Chips */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-outline-variant/40">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-secondary text-[20px]">
              menu_book
            </span>
            <h2 className="font-space font-bold text-lg text-on-surface tracking-wide">
              CRÓNICA DE TRANSACCIONES
            </h2>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFilter("all")}
              className={`px-3 py-1 font-space font-bold text-[10px] tracking-widest transition-colors cursor-pointer ${
                filter === "all"
                  ? "bg-surface-container-high text-primary border border-primary/50"
                  : "bg-surface-container text-outline hover:text-on-surface"
              }`}
            >
              {filter === "all" ? "[ TODOS ]" : "TODOS"}
            </button>
            <button
              type="button"
              onClick={() => setFilter("income")}
              className={`px-3 py-1 font-space font-bold text-[10px] tracking-widest transition-colors cursor-pointer ${
                filter === "income"
                  ? "bg-surface-container-high text-secondary border border-secondary/50"
                  : "bg-surface-container text-outline hover:text-on-surface"
              }`}
            >
              {filter === "income" ? "[ INGRESOS ]" : "INGRESOS"}
            </button>
            <button
              type="button"
              onClick={() => setFilter("expense")}
              className={`px-3 py-1 font-space font-bold text-[10px] tracking-widest transition-colors cursor-pointer ${
                filter === "expense"
                  ? "bg-surface-container-high text-error border border-error/50"
                  : "bg-surface-container text-outline hover:text-on-surface"
              }`}
            >
              {filter === "expense" ? "[ GASTOS ]" : "GASTOS"}
            </button>
          </div>
        </div>

        {loading && (
          <div className="font-space text-xs text-on-surface-variant text-center py-6 animate-pulse">
            Cargando crónicas...
          </div>
        )}

        {error && (
          <div className="bg-error-container/70 border border-error px-3 py-2 text-on-error-container text-xs font-space">
            ⚠ {error}
          </div>
        )}

        {!loading && visibleItems.length === 0 && (
          <div className="text-on-surface-variant text-sm text-center py-8 font-space">
            📭 No hay transacciones registradas en esta vista.
          </div>
        )}

        <div className="flex flex-col gap-1" role="list">
          {visibleItems.map((item, idx) => {
            const rowBg =
              idx % 2 === 0
                ? "bg-surface-container"
                : "bg-surface-container-low";

            if (item.kind === "single") {
              const t = item.transaction;
              const chest = chests.find((c) => c.id === t.chest_id);

              return (
                <div
                  key={t.id}
                  role="listitem"
                  className={`group flex flex-col sm:flex-row sm:items-center justify-between p-3 ${rowBg} hover:bg-surface-container-high transition-colors gap-2 border border-transparent hover:border-outline-variant/50`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="inline-block w-2 h-2 bg-transparent group-hover:bg-error transition-colors rotate-45 transform shrink-0" />
                    <div className="flex flex-col min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        {t.related_debt_id && (
                          <span title="Vinculada a deuda">🤝</span>
                        )}
                        <span className="font-space font-bold text-xs sm:text-sm text-on-surface truncate">
                          {t.description}
                        </span>
                        <span
                          className={`font-space font-bold text-[10px] px-1.5 py-0.5 ${
                            t.type === "income"
                              ? "bg-surface-container-highest text-secondary"
                              : "bg-surface-container-highest text-error"
                          }`}
                        >
                          {t.type === "income" ? "INGRESO" : "GASTO"}
                        </span>
                      </div>

                      <div className="text-xs text-on-surface-variant flex items-center gap-2 mt-0.5">
                        {chest ? (
                          <span className="flex items-center gap-1.5">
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
                          </span>
                        ) : (
                          <span className="text-outline italic">
                            Sin cofre asignado
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 pl-5 sm:pl-0">
                    <span className="font-space font-bold text-[10px] text-outline">
                      {formatDate(t.date)}
                    </span>
                    <span
                      className={`font-space font-bold text-sm ${
                        t.type === "income"
                          ? "text-secondary drop-shadow-[0_0_8px_rgba(93,230,255,0.35)]"
                          : "text-error"
                      }`}
                    >
                      {t.type === "income" ? "+" : "-"}$
                      {t.amount.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}{" "}
                      G
                    </span>
                    <button
                      type="button"
                      onClick={() => deleteTransaction(t.id)}
                      className="text-outline hover:text-error transition-colors opacity-60 sm:opacity-0 sm:group-hover:opacity-100 text-sm font-space cursor-pointer"
                      title="Borrar"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              );
            }

            // Grouped split transaction
            const isExpanded = expandedGroups.has(item.groupId);
            const total = item.transactions.reduce(
              (acc, t) => acc + t.amount,
              0
            );
            const firstTx = item.transactions[0];

            return (
              <div
                key={item.groupId}
                role="listitem"
                className={`${rowBg} border border-outline-variant/40 overflow-hidden`}
              >
                <div className="group flex flex-col sm:flex-row sm:items-center justify-between p-3 hover:bg-surface-container-high transition-colors gap-2">
                  <button
                    type="button"
                    onClick={() => toggleGroup(item.groupId)}
                    className="flex-1 flex items-center gap-3 text-left min-w-0 cursor-pointer"
                  >
                    <span className="inline-block w-2 h-2 bg-secondary rotate-45 transform shrink-0" />
                    <div className="flex flex-col min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-space font-bold text-xs sm:text-sm text-on-surface truncate">
                          {firstTx.description}
                        </span>
                        <span className="font-space font-bold text-[10px] px-1.5 py-0.5 bg-secondary text-on-secondary">
                          MAESTRO
                        </span>
                      </div>
                      <span className="text-xs text-on-surface-variant mt-0.5">
                        {isExpanded ? "▼" : "▶"} Distribución aplicada ·{" "}
                        {item.transactions.length} cofres
                      </span>
                    </div>
                  </button>

                  <div className="flex items-center justify-between sm:justify-end gap-4 pl-5 sm:pl-0">
                    <span className="font-space font-bold text-[10px] text-outline">
                      {formatDate(firstTx.date)}
                    </span>
                    <span className="font-space font-bold text-sm text-secondary drop-shadow-[0_0_8px_rgba(93,230,255,0.4)]">
                      +$
                      {total.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}{" "}
                      G
                    </span>
                    <button
                      type="button"
                      onClick={() => deleteTransaction(firstTx.id)}
                      className="text-outline hover:text-error transition-colors opacity-60 sm:opacity-0 sm:group-hover:opacity-100 text-sm font-space cursor-pointer"
                      title="Borrar grupo"
                    >
                      ✕
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-outline-variant/40 bg-surface-container-lowest p-3 space-y-2">
                    {item.transactions.map((t) => {
                      const chest = chests.find((c) => c.id === t.chest_id);
                      return (
                        <div
                          key={t.id}
                          className="flex justify-between items-center text-xs"
                        >
                          <span className="flex items-center gap-2">
                            {chest ? (
                              <>
                                <img
                                  src={chest.icon}
                                  alt={chest.name}
                                  className="w-5 h-5 object-contain"
                                  style={{ imageRendering: "pixelated" }}
                                />
                                <span
                                  className="font-space font-bold"
                                  style={{ color: chest.color }}
                                >
                                  {chest.name}
                                </span>
                              </>
                            ) : (
                              <span className="text-outline italic font-space">
                                Sin asignar
                              </span>
                            )}
                          </span>
                          <span className="text-on-surface font-space font-bold">
                            +${t.amount.toFixed(2)} G
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Pagination / Show More */}
        {hiddenCount > 0 && (
          <button
            type="button"
            onClick={() => setShowAll(true)}
            className="w-full py-2.5 bg-surface-container hover:bg-surface-container-high border border-outline-variant/50 text-on-surface font-space font-bold text-xs tracking-wider text-center transition-colors shadow-inner flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span>[ MOSTRAR CRÓNICAS ANTERIORES ({hiddenCount} MÁS) ]</span>
            <span className="material-symbols-outlined text-[16px]">
              arrow_forward
            </span>
          </button>
        )}
      </section>
    </div>
  );
}

export default ContableView;