import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { fetchTransaction } from "@/hooks/useTransaction";
import { queryKeys } from "@/lib/api/queryKeys";
import type { Transaction, TransactionId } from "@/lib/api/types";

export type CreateTransactionTagVariables = {
  userId: number;
  transactionId: TransactionId;
  name: string;
};

async function createTransactionTag({
  userId,
  transactionId,
  name,
}: CreateTransactionTagVariables): Promise<Transaction> {
  await apiClient.post(
    `/api/v1/users/${userId}/transactions/${transactionId}/tags`,
    { name } as Record<string, unknown>
  );
  return fetchTransaction(userId, transactionId);
}

export function useCreateTransactionTag() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createTransactionTag,
    onSuccess: (transaction, variables) => {
      queryClient.setQueryData<Transaction>(
        queryKeys.transactions.detail(variables.userId, variables.transactionId),
        transaction
      );
      queryClient.invalidateQueries({ queryKey: queryKeys.tags.list(variables.userId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.transactions.listPrefix(variables.userId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.transactions.spendingByTagPrefix(variables.userId) });
    },
  });
}
