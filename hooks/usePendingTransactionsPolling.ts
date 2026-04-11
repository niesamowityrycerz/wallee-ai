import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/queryKeys";
import type {
  PendingTransactionsResponse,
  Transaction,
  TransactionsListResponse,
} from "@/lib/api/types";

interface UsePendingTransactionsPollingParams {
  userId: number | undefined;
  enabled: boolean;
  onPendingResolved: () => void;
}

function fetchPendingTransactions(userId: number): Promise<PendingTransactionsResponse> {
  return apiClient.get<PendingTransactionsResponse>(
    `/api/v1/users/${userId}/transactions/pending`
  );
}

function buildShellTransaction(id: number, userId: number): Transaction {
  return {
    id,
    user_id: userId,
    name: null,
    amount: null,
    currency: null,
    store_name: null,
    status: "in_progress",
  };
}

export function usePendingTransactionsPolling({
  userId,
  enabled,
  onPendingResolved,
}: UsePendingTransactionsPollingParams) {
  const queryClient = useQueryClient();
  const isEnabled = typeof userId === "number" && enabled;

  const { data } = useQuery({
    queryKey: queryKeys.transactions.pending(userId ?? 0),
    queryFn: () => fetchPendingTransactions(userId!),
    enabled: isEnabled,
    refetchInterval: 5000,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (!isEnabled || typeof userId !== "number" || !data) return;
    if (data.pending_transactions.length === 0) return;

    const shells = data.pending_transactions.map((id) =>
      buildShellTransaction(id, userId)
    );
    const shellIds = new Set(shells.map((s) => String(s.id)));

    queryClient.setQueriesData<TransactionsListResponse | undefined>(
      { queryKey: queryKeys.transactions.listPrefix(userId) },
      (current) => {
        const existing = (current?.transactions ?? []).filter(
          (t) => !shellIds.has(String(t.id))
        );
        return { transactions: [...shells, ...existing] };
      }
    );

    onPendingResolved();
  }, [data, isEnabled, onPendingResolved, queryClient, userId]);
}
