/**
 * Centralized query key factories. Use stable, serializable values only.
 */

import type { TransactionsListFilters, TransactionsSummaryFilters } from "@/lib/api/types";

export const queryKeys = {
  userSettings: {
    detail: (userId: number) => ["userSettings", "detail", userId] as const,
  },
  tags: {
    all: ["tags"] as const,
    /** Tags list fetched with `include_tagged_transactions_count` (see `useTags` / `fetchTags`). */
    list: (userId: number) => [...queryKeys.tags.all, "list", userId, "withTaggedCounts"] as const,
    tagTransactions: (userId: number, tagId: number) =>
      [...queryKeys.tags.all, "tagTransactions", userId, tagId] as const,
  },
  transactions: {
    all: ["transactions"] as const,
    list: (userId: number, filters: TransactionsListFilters) =>
      [...queryKeys.transactions.all, "list", userId, filters] as const,
    /** Prefix for all list queries for a user (any currency/date filters). */
    listPrefix: (userId: number) => [...queryKeys.transactions.all, "list", userId] as const,
    statuses: (userId: number, ids: ReadonlyArray<number | string>) =>
      [...queryKeys.transactions.all, "statuses", userId, ...ids] as const,
    detail: (userId: number, transactionId: number | string) =>
      [...queryKeys.transactions.all, "detail", userId, String(transactionId)] as const,
    summary: (userId: number, filters: TransactionsSummaryFilters) =>
      [...queryKeys.transactions.all, "summary", userId, filters] as const,
    /** Prefix for all summary queries for a user (any currency/date filters). */
    summaryPrefix: (userId: number) => [...queryKeys.transactions.all, "summary", userId] as const,
    pending: (userId: number) =>
      [...queryKeys.transactions.all, "pending", userId] as const,
  },
} as const;
