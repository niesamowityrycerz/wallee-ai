import { useEffect, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/queryKeys";
import type {
  TagTransactionsResponse,
  Transaction,
  TransactionId,
  TransactionStatusesResponse,
  TransactionsListResponse,
} from "@/lib/api/types";

interface UseTransactionStatusPollingParams {
  userId: number | undefined;
  transactions: Transaction[];
  /** When set, status merges also update this tag’s transaction detail query. */
  syncTagTransactionDetailForTagId?: number;
}

function fetchTransactionStatuses(
  userId: number,
  ids: TransactionId[]
): Promise<TransactionStatusesResponse> {
  return apiClient.get<TransactionStatusesResponse>(
    `/api/v1/users/${userId}/transactions/check_statuses`,
    { "ids[]": ids }
  );
}

export function useTransactionStatusPolling({
  userId,
  transactions,
  syncTagTransactionDetailForTagId,
}: UseTransactionStatusPollingParams) {
  const queryClient = useQueryClient();

  const pendingIds = useMemo(
    () =>
      Array.from(
        new Set(
          transactions
            .filter((transaction) => transaction.status === "in_progress")
            .map((transaction) => transaction.id)
        )
      ).sort((left, right) => String(left).localeCompare(String(right))),
    [transactions]
  );

  const isEnabled = typeof userId === "number" && pendingIds.length > 0;

  const statusQuery = useQuery({
    queryKey: queryKeys.transactions.statuses(userId ?? 0, pendingIds),
    queryFn: () => fetchTransactionStatuses(userId!, pendingIds),
    enabled: isEnabled,
    refetchInterval: 5000,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (typeof userId !== "number" || !statusQuery.data) {
      return;
    }

    const transactionsById = new Map(
      statusQuery.data.transactions.map((transaction) => [String(transaction.id), transaction])
    );

    if (transactionsById.size === 0) {
      return;
    }

    let hasNewReadyTransactions = false;

    queryClient.setQueriesData<TransactionsListResponse | undefined>(
      { queryKey: queryKeys.transactions.listPrefix(userId) },
      (current) => {
        if (!current) {
          return current;
        }

        let hasChanges = false;
        const nextTransactions = current.transactions.map((transaction) => {
          const nextTransaction = transactionsById.get(String(transaction.id));

          if (!nextTransaction) {
            return transaction;
          }

          const mergedTransaction = { ...transaction, ...nextTransaction };

          if (JSON.stringify(mergedTransaction) === JSON.stringify(transaction)) {
            return transaction;
          }

          if (transaction.status === "in_progress" && nextTransaction.status === "ready") {
            hasNewReadyTransactions = true;
          }

          hasChanges = true;
          return mergedTransaction;
        });

        if (!hasChanges) {
          return current;
        }

        return { transactions: nextTransactions };
      }
    );

    if (hasNewReadyTransactions) {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.transactions.summaryPrefix(userId),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.transactions.dailySpendingPrefix(userId),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.transactions.grossSpendingPrefix(userId),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.transactions.spendingByTagPrefix(userId),
      });
    }

    if (typeof syncTagTransactionDetailForTagId === "number") {
      queryClient.setQueryData<TagTransactionsResponse | undefined>(
        queryKeys.tags.tagTransactions(userId, syncTagTransactionDetailForTagId),
        (current) => {
          if (!current) {
            return current;
          }

          let hasTagDetailChanges = false;
          const nextTransactions = current.transactions.map((transaction) => {
            const nextTransaction = transactionsById.get(String(transaction.id));
            if (!nextTransaction) {
              return transaction;
            }
            const mergedTransaction = { ...transaction, ...nextTransaction };
            if (JSON.stringify(mergedTransaction) === JSON.stringify(transaction)) {
              return transaction;
            }
            hasTagDetailChanges = true;
            return mergedTransaction;
          });

          if (!hasTagDetailChanges) {
            return current;
          }

          return { ...current, transactions: nextTransactions };
        }
      );
    }
  }, [queryClient, statusQuery.data, syncTagTransactionDetailForTagId, userId]);
}
