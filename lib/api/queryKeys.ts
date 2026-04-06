/**
 * Centralized query key factories. Use stable, serializable values only.
 */

export const queryKeys = {
  transactions: {
    all: ["transactions"] as const,
    list: (userId: number) => [...queryKeys.transactions.all, "list", userId] as const,
    statuses: (userId: number, ids: ReadonlyArray<number | string>) =>
      [...queryKeys.transactions.all, "statuses", userId, ...ids] as const,
    detail: (userId: number, transactionId: number | string) =>
      [...queryKeys.transactions.all, "detail", userId, String(transactionId)] as const,
    summary: (userId: number) =>
      [...queryKeys.transactions.all, "summary", userId] as const,
    pending: (userId: number) =>
      [...queryKeys.transactions.all, "pending", userId] as const,
  },
} as const;
