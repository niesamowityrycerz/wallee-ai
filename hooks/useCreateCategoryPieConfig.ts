import { apiClient } from "@/lib/api/client";
import type { CategoryPieConfig } from "@/lib/api/types";
import { useMutation } from "@tanstack/react-query";

export type CreateCategoryPieConfigParams = {
  userId: number;
  name: string;
  categories: string[];
};

async function createCategoryPieConfig({
  userId,
  name,
  categories,
}: CreateCategoryPieConfigParams): Promise<CategoryPieConfig> {
  return apiClient.post<CategoryPieConfig>(`/api/v1/users/${userId}/analytics/category_pie_configs`, {
    name,
    categories,
  });
}

export function useCreateCategoryPieConfig() {
  return useMutation({ mutationFn: createCategoryPieConfig });
}
