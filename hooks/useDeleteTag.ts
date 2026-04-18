import { useMutation } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";

export type DeleteTagParams = {
  userId: number;
  tagId: number;
};

async function deleteTag({ userId, tagId }: DeleteTagParams): Promise<void> {
  await apiClient.delete(`/api/v1/users/${userId}/tags/${tagId}`);
}

export function useDeleteTag() {
  return useMutation({ mutationFn: deleteTag });
}
