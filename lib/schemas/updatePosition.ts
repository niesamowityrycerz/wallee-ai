import { z } from "zod";

export const updatePositionRequestSchema = z.object({
  name: z.string().min(1),
  quantity: z.number().positive(),
  unit_price: z.number().positive(),
  total_discount: z.number().min(0).nullable(),
  category: z.string().min(1),
});

export type UpdatePositionRequest = z.infer<typeof updatePositionRequestSchema>;
