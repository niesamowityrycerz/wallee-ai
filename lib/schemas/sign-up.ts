import { z } from "zod";

const emailPattern =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

export const signUpSchema = z.object({
  email: z
    .string()
    .min(1, "Email is required")
    .regex(emailPattern, "Please enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  newsletter: z.boolean().optional(),
});

export type SignUpFormValues = z.infer<typeof signUpSchema>;
