import { useCallback, useEffect, useRef, useState } from "react";
import { useSupabaseUser } from "@/hooks/use-supabase-user";
import { supabase } from "@/lib/supabase";

export type PaymentRecord = {
  id: string;
  external_id: string;
  provider_transaction_id: string | null;
  billing_interval: string;
  amount_xaf: number;
  status: string;
  checkout_url: string | null;
  created_at: string;
  verified_at: string | null;
};

export function usePaymentHistory() {
  const { user, loaded: userLoaded } = useSupabaseUser();
  const [transactions, setTransactions] = useState<PaymentRecord[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [owner, setOwner] = useState("");
  const [next, setNext] = useState<string | null>(null);
  const current = useRef<AbortController | null>(null);
  const read = useCallback(
    async (before?: string) => {
      current.current?.abort();
      const controller = new AbortController();
      current.current = controller;

      if (!user || !supabase) return;
      setError(null);
      try {
        const { data } = await supabase.auth.getSession();
        const token = data.session?.access_token;
        if (!token || data.session?.user.id !== user.id)
          throw new Error("You must be signed in to view payment history.");
        const response = await fetch(
          "/api/payments/history" + (before ? "?before=" + encodeURIComponent(before) : ""),
          {
            signal: AbortSignal.any([controller.signal, AbortSignal.timeout(12000)]),
            headers: { Authorization: `Bearer ${token}` },
          },
        );
        const payload = (await response.json()) as {
          next?: string;
          transactions?: PaymentRecord[];
          error?: string;
        };
        if (!response.ok) throw new Error(payload.error ?? "Could not load payment history.");
        if (controller.signal.aborted) return;
        setOwner(user.id);
        setNext(payload.next ?? null);
        setTransactions((prev) =>
          before ? [...prev, ...(payload.transactions ?? [])] : (payload.transactions ?? []),
        );
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "Could not load payment history.");
      } finally {
        if (!controller.signal.aborted) setLoaded(true);
      }
    },
    [user],
  );

  const refresh = useCallback(() => read(), [read]);
  useEffect(() => {
    setOwner("");
    setLoaded(false);
    setNext(null);
    setTransactions([]);
    setError(null);

    if (!userLoaded) return;
    if (!user) {
      setTransactions([]);
      setLoaded(true);
      return;
    }
    void refresh();
    return () => current.current?.abort();
  }, [user, userLoaded, refresh]);

  return {
    transactions: owner === user?.id ? transactions : [],
    loaded,
    error,
    refresh,
    more: owner === user?.id && next ? () => read(next) : null,
  };
}
