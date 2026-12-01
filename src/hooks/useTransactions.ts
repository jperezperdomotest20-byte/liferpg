import { useCallback, useEffect, useState } from "react";
import { useOptionalWorldLog } from "../context/worldLogStore";
import { supabase } from "../supabaseClient";
import { buildTransactionLogInput } from "../utils/worldLog";

export interface Transaction {
  id: string;
  user_id: string;
  type: "income" | "expense";
  amount: number;
  description: string;
  category: string | null;
  date: string;
  chest_id: string | null;
  group_id: string | null;
  related_debt_id: string | null;   // ← NUEVO
  created_at: string;
}

export interface NewTransaction {
  type: "income" | "expense";
  amount: number;
  description: string;
  category?: string;
  date: string;
  chest_id?: string | null;
}

export interface GroupedTransactionInput {
  description: string;
  date: string;
  type: "income";
  parts: { amount: number; chest_id: string | null }[];
}

export function useTransactions() {
  const { logWorldEvent } = useOptionalWorldLog();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTransactionsData = useCallback(async () => {
    return supabase
      .from("transactions")
      .select("*")
      .order("date", { ascending: false })
      .order("created_at", { ascending: false });
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error } = await fetchTransactionsData();

    if (error) {
      setError(error.message);
    } else {
      setTransactions(data ?? []);
    }
    setLoading(false);
  }, [fetchTransactionsData]);

  useEffect(() => {
    let active = true;

    void fetchTransactionsData().then(({ data, error }) => {
      if (!active) return;

      if (error) {
        setError(error.message);
      } else {
        setTransactions(data ?? []);
      }
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [fetchTransactionsData]);

  async function addTransaction(input: NewTransaction) {
    const { data, error } = await supabase
      .from("transactions")
      .insert(input)
      .select()
      .single();

    if (error) {
      setError(error.message);
      return { error: error.message };
    }

    setTransactions((prev) => [data, ...prev]);
    const logInput = buildTransactionLogInput({
      type: input.type,
      amount: input.amount,
      description: input.description,
    });
    if (logInput) {
      void logWorldEvent(logInput);
    }
    return { error: null };
  }

  async function addTransactionGroup(input: GroupedTransactionInput) {
    // Generamos un group_id compartido (uuid v4)
    const groupId = crypto.randomUUID();

    // Armamos todas las transacciones
    const rows = input.parts.map((part) => ({
      type: input.type,
      amount: part.amount,
      description: input.description,
      date: input.date,
      chest_id: part.chest_id,
      group_id: groupId,
    }));

    const { data, error } = await supabase
      .from("transactions")
      .insert(rows)
      .select();

    if (error) {
      setError(error.message);
      return { error: error.message };
    }

    setTransactions((prev) => [...(data ?? []), ...prev]);
    const totalAmount = input.parts.reduce((acc, part) => acc + part.amount, 0);
    const logInput = buildTransactionLogInput({
      type: input.type,
      amount: totalAmount,
      description: input.description,
    });
    if (logInput) {
      void logWorldEvent(logInput);
    }
    return { error: null };
  }

  async function deleteTransaction(id: string) {
    const { data: tx } = await supabase
      .from("transactions")
      .select("group_id")
      .eq("id", id)
      .single();

    if (tx?.group_id) {
      const { error } = await supabase
        .from("transactions")
        .delete()
        .eq("group_id", tx.group_id);

      if (error) {
        setError(error.message);
        return { error: error.message };
      }

      setTransactions((prev) =>
        prev.filter((t) => t.group_id !== tx.group_id)
      );
    } else {
      const { error } = await supabase
        .from("transactions")
        .delete()
        .eq("id", id);

      if (error) {
        setError(error.message);
        return { error: error.message };
      }

      setTransactions((prev) => prev.filter((t) => t.id !== id));
    }

    return { error: null };
  }

  const balance = transactions.reduce((acc, t) => {
    return t.type === "income" ? acc + t.amount : acc - t.amount;
  }, 0);

  const totalIncome = transactions
    .filter((t) => t.type === "income")
    .reduce((acc, t) => acc + t.amount, 0);

  const totalExpenses = transactions
    .filter((t) => t.type === "expense")
    .reduce((acc, t) => acc + t.amount, 0);

  return {
    transactions,
    loading,
    error,
    addTransaction,
    addTransactionGroup,
    deleteTransaction,
    reload: load,
    balance,
    totalIncome,
    totalExpenses,
  };
}