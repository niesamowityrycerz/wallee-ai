import { apiClient } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/queryKeys";
import type { GrossSpendingResponse, TransactionsListFilters } from "@/lib/api/types";
import { useQuery } from "@tanstack/react-query";

function fetchGrossSpending(
  userId: number,
  filters: TransactionsListFilters
): Promise<GrossSpendingResponse> {
  return apiClient.get<GrossSpendingResponse>(`/api/v1/users/${userId}/analytics/gross_spending`, {
    currency: filters.currency,
    start_date: filters.start_date,
    end_date: filters.end_date,
  });
}

/**
 * Daily net / VAT / gross totals (ready transactions with VAT lines only). Requires `show_vat_details` on the server.
 */
export function useGrossSpending(
  userId: number | undefined,
  filters: TransactionsListFilters,
  options?: { enabled?: boolean }
) {
  const enabled = options?.enabled !== false && typeof userId === "number";

  return useQuery({
    queryKey: queryKeys.transactions.grossSpending(userId ?? 0, filters),
    queryFn: () => fetchGrossSpending(userId!, filters),
    enabled,
    staleTime: Number.POSITIVE_INFINITY,
  });
}
