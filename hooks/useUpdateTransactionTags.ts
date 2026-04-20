import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/queryKeys";
import type { Transaction, TransactionId, TransactionTag, UpdateTransactionTagsResponse } from "@/lib/api/types";

export type UpdateTransactionTagsVariables = {
  userId: number;
  transactionId: TransactionId;
  add_tag_ids: number[];
  remove_tag_ids: number[];
};

async function patchTransactionTags({
  userId,
  transactionId,
  add_tag_ids,
  remove_tag_ids,
}: UpdateTransactionTagsVariables): Promise<UpdateTransactionTagsResponse> {
  return apiClient.patch<UpdateTransactionTagsResponse>(
    `/api/v1/users/${userId}/transactions/${transactionId}/tags`,
    { add_tag_ids, remove_tag_ids } as Record<string, unknown>
  );
}

export function useUpdateTransactionTags() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: patchTransactionTags,
    onSuccess: (data, variables) => {
      queryClient.setQueryData<Transaction>(
        queryKeys.transactions.detail(variables.userId, variables.transactionId),
        (old) => (old ? { ...old, tags: data.tags } : old)
      );
      queryClient.invalidateQueries({ queryKey: queryKeys.transactions.listPrefix(variables.userId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.transactions.spendingByTagPrefix(variables.userId) });
    },
  });
}

export function buildTransactionTagDeltas(
  initial: TransactionTag[],
  draft: TransactionTag[]
): Pick<UpdateTransactionTagsVariables, "add_tag_ids" | "remove_tag_ids"> {
   const initialIds = new Set(initial.map((t) => t.id));
  const draftIds = new Set(draft.map((t) => t.id));

  const add_tag_ids = [...draftIds].filter((id) => !initialIds.has(id));
  /** Backend removes links for both `user` and `llm` assignments (see update_transaction_tags.md). */
  const remove_tag_ids = [...initialIds].filter((id) => !draftIds.has(id));

  return { add_tag_ids, remove_tag_ids };
}
