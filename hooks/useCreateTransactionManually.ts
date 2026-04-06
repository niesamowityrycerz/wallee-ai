import { useMutation } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import type { TransactionCategory } from "@/constants/categories";

interface CreateTransactionPosition {
  name: string;
  quantity: number;
  price: number;
  /** Line discount (0 when none). */
  total_discount: number;
  category: TransactionCategory;
}

export interface CreateTransactionManuallyParams {
  userId: number;
  title: string;
  store_name?: string;
  total_price: number;
  currency: string;
  transaction_date: string;
  positions: CreateTransactionPosition[];
}

export interface CreateTransactionManuallyResponse {
  id: number;
  title: string;
  store_name: string | null;
  transaction_date: string;
  status: string;
  price: number;
  currency: string;
}

async function createTransactionManually({
  userId,
  ...body
}: CreateTransactionManuallyParams): Promise<CreateTransactionManuallyResponse> {
  return apiClient.post<CreateTransactionManuallyResponse>(
    `/api/v1/users/${userId}/transactions/create_by_hand`,
    body as Record<string, unknown>
  );
}

export function useCreateTransactionManually() {
  return useMutation({ mutationFn: createTransactionManually });
}
