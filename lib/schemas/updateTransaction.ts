import { z } from "zod";

export const updateTransactionRequestSchema = z.object({
  name: z.string().min(1),
  amount: z.number(),
  currency: z.enum(["pln", "usd", "eur", "gbp"]),
  transaction_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  store_name: z.string().nullable(),
  store_address: z.string().nullable(),
  total_discount: z.number().nullable(),
});

export type UpdateTransactionRequest = z.infer<typeof updateTransactionRequestSchema>;
