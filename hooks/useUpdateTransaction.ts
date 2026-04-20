import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/queryKeys";
import type { Transaction, TransactionId } from "@/lib/api/types";
import type { UpdateTransactionRequest } from "@/lib/schemas/updateTransaction";

export type UpdateTransactionVariables = {
  userId: number;
  transactionId: TransactionId;
  body: UpdateTransactionRequest;
};

async function patchTransaction({
  userId,
  transactionId,
  body,
}: UpdateTransactionVariables): Promise<Transaction> {
  return apiClient.patch<Transaction>(
    `/api/v1/users/${userId}/transactions/${transactionId}`,
    body as Record<string, unknown>
  );
}

export function useUpdateTransaction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: patchTransaction,
    onSuccess: (data, variables) => {
      queryClient.setQueryData<Transaction>(
        queryKeys.transactions.detail(variables.userId, variables.transactionId),
        (old) => (old ? { ...old, ...data } : data)
      );
      queryClient.invalidateQueries({ queryKey: queryKeys.transactions.listPrefix(variables.userId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.transactions.summaryPrefix(variables.userId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.transactions.dailySpendingPrefix(variables.userId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.transactions.grossSpendingPrefix(variables.userId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.transactions.spendingByTagPrefix(variables.userId) });
    },
  });
}
