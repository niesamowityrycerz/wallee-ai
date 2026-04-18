import { useMutation } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import type { AccountTag } from "@/lib/api/types";

export type CreateTagParams = {
  userId: number;
  name: string;
};

async function createTag({ userId, name }: CreateTagParams): Promise<AccountTag> {
  return apiClient.post<AccountTag>(`/api/v1/users/${userId}/tags`, { name });
}

export function useCreateTag() {
  return useMutation({ mutationFn: createTag });
}
