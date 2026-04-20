import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/queryKeys";
import type { PatchPositionResponse, Transaction, TransactionId } from "@/lib/api/types";
import type { UpdatePositionRequest } from "@/lib/schemas/updatePosition";

export type UpdateTransactionPositionVariables = {
  userId: number;
  transactionId: TransactionId;
  positionId: number;
  body: UpdatePositionRequest;
};

function patchPosition({
  userId,
  transactionId,
  positionId,
  body,
}: UpdateTransactionPositionVariables): Promise<PatchPositionResponse> {
  return apiClient.patch<PatchPositionResponse>(
    `/api/v1/users/${userId}/transactions/${transactionId}/positions/${positionId}`,
    {
      name: body.name,
      quantity: body.quantity,
      unit_price: body.unit_price,
      total_discount: body.total_discount,
      category: body.category,
    } as Record<string, unknown>
  );
}

export function useUpdateTransactionPosition() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: patchPosition,
    onSuccess: (data, variables) => {
      const { transaction: totals, ...position } = data;
      queryClient.setQueryData<Transaction>(
        queryKeys.transactions.detail(variables.userId, variables.transactionId),
        (old) => {
          if (!old) return old;
          const products = old.products?.map((p) =>
            p.id === variables.positionId ? { ...position } : p
          );
          return {
            ...old,
            amount: totals.total_price,
            total_discount: totals.total_discount,
            products,
          };
        }
      );
      queryClient.invalidateQueries({ queryKey: queryKeys.transactions.listPrefix(variables.userId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.transactions.summaryPrefix(variables.userId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.transactions.dailySpendingPrefix(variables.userId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.transactions.grossSpendingPrefix(variables.userId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.transactions.spendingByTagPrefix(variables.userId) });
    },
  });
}
