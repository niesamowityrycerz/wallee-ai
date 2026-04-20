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
    dailySpending: (userId: number, filters: TransactionsListFilters) =>
      [...queryKeys.transactions.all, "dailySpending", userId, filters] as const,
    /** Prefix for all daily-spending analytics queries for a user (invalidate when transactions change). */
    dailySpendingPrefix: (userId: number) =>
      [...queryKeys.transactions.all, "dailySpending", userId] as const,
    grossSpending: (userId: number, filters: TransactionsListFilters) =>
      [...queryKeys.transactions.all, "grossSpending", userId, filters] as const,
    grossSpendingPrefix: (userId: number) =>
      [...queryKeys.transactions.all, "grossSpending", userId] as const,
    spendingByTag: (userId: number, filters: TransactionsListFilters) =>
      [...queryKeys.transactions.all, "spendingByTag", userId, filters] as const,
    spendingByTagPrefix: (userId: number) =>
      [...queryKeys.transactions.all, "spendingByTag", userId] as const,
    categoryPieConfigs: (userId: number) =>
      [...queryKeys.transactions.all, "categoryPieConfigs", userId] as const,
    topCategories: (userId: number) =>
      [...queryKeys.transactions.all, "topCategories", userId] as const,
    spendingByCategory: (userId: number, filters: TransactionsListFilters, categoryPieConfigId: number) =>
      [...queryKeys.transactions.all, "spendingByCategory", userId, filters, categoryPieConfigId] as const,
    spendingByCategoryPrefix: (userId: number) =>
      [...queryKeys.transactions.all, "spendingByCategory", userId] as const,
    pending: (userId: number) =>
      [...queryKeys.transactions.all, "pending", userId] as const,
  },
} as const;
