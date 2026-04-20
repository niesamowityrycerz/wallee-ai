import { apiClient } from "@/lib/api/client";
import type { CategoryPieConfig } from "@/lib/api/types";
import { useMutation } from "@tanstack/react-query";

export type UpdateCategoryPieConfigParams = {
  userId: number;
  configId: number;
  name: string;
  categories: string[];
};

async function updateCategoryPieConfig({
  userId,
  configId,
  name,
  categories,
}: UpdateCategoryPieConfigParams): Promise<CategoryPieConfig> {
  return apiClient.patch<CategoryPieConfig>(
    `/api/v1/users/${userId}/analytics/category_pie_configs/${configId}`,
    { name, categories }
  );
}

export function useUpdateCategoryPieConfig() {
  return useMutation({ mutationFn: updateCategoryPieConfig });
}
