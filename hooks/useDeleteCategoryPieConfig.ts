import { apiClient } from "@/lib/api/client";
import { useMutation } from "@tanstack/react-query";

export type DeleteCategoryPieConfigParams = {
  userId: number;
  configId: number;
};

async function deleteCategoryPieConfig({ userId, configId }: DeleteCategoryPieConfigParams): Promise<void> {
  await apiClient.delete(`/api/v1/users/${userId}/analytics/category_pie_configs/${configId}`);
}

export function useDeleteCategoryPieConfig() {
  return useMutation({ mutationFn: deleteCategoryPieConfig });
}
