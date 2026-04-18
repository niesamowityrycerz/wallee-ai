import { useMutation } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import type { AccountTag } from "@/lib/api/types";

export type UpdateTagParams = {
  userId: number;
  tagId: number;
  name: string;
};

async function updateTag({ userId, tagId, name }: UpdateTagParams): Promise<AccountTag> {
  return apiClient.patch<AccountTag>(`/api/v1/users/${userId}/tags/${tagId}`, { name });
}

export function useUpdateTag() {
  return useMutation({ mutationFn: updateTag });
}
